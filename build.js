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
 * The dev page loads math.js with the <script> line copied from src/shell.html, so the math.js version stays
 * pinned in three places only (package.json, src/shell.html, test/e2e.js).
 */
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');

let html = src('shell.html');
// Skill names for the teacher view ({ id: name }) and each skill's prerequisites (V4's "did it click" rows), generated
// from data/skills.json so the map stays the one source.
const skills = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'skills.json'), 'utf8'));
const skillNames = '(function (root) { root.StepCheckSkills = ' + JSON.stringify(Object.fromEntries(skills.map((s) => [s.id, s.name])), null, 0) +
  '; root.StepCheckSkillPrereqs = ' + JSON.stringify(Object.fromEntries(skills.filter((s) => (s.prerequisites || []).length).map((s) => [s.id, s.prerequisites])), null, 0) +
  // The skill tree (T1) draws every skill with the fields its boxes and details panel show
  '; root.StepCheckSkillMap = ' + JSON.stringify(skills.map((s) => ({ id: s.id, name: s.name, unit: s.unit, order: s.order, standards: s.standards,
    studentDescription: s.studentDescription, prerequisites: s.prerequisites || [], commonMistakes: s.commonMistakes || [], engineSupport: s.engineSupport,
    reviewNotes: s.reviewNotes || '', moves: s.moves || [] })), null, 0) +
  // the skill names and student descriptions in Spanish (T6), from data/skills-es.json
  '; root.StepCheckSkillMapEs = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'skills-es.json'), 'utf8')), null, 0) +
  // the moves (small steps, part 1): one name for each kind of change from one line to the next, from data/moves.json;
  // each skill's moves are in the skill map above (`moves`)
  '; root.StepCheckMoves = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'moves.json'), 'utf8')), null, 0) +
  // the warm-up questions for each mistake type (section 1d), from data/warmups.json
  '; root.StepCheckWarmups = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'warmups.json'), 'utf8')), null, 0) +
  // the skill → visual map (section 3), from data/skill-visuals.json
  '; root.StepCheckSkillVisuals = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'skill-visuals.json'), 'utf8')), null, 0) +
  // the worked examples (section 4), from data/examples.json
  '; root.StepCheckExamplesData = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'examples.json'), 'utf8')), null, 0) +
  // the generated examples (part 2, section 5), from data/examples-pool.json
  '; root.StepCheckExamplesPool = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'examples-pool.json'), 'utf8')), null, 0) +
  // the glossary behind "math words you can tap" (six improvements, Part 1, item 2), from data/glossary.json: the skip
  // phrases and the terms; the file's note to its readers (`about`) stays out of the page
  '; root.StepCheckGlossaryData = ' + JSON.stringify((function (g) { return { version: g.version, skip: g.skip, terms: g.terms }; }(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'glossary.json'), 'utf8')))), null, 0) +
  // the sort items of "Which move comes first?" (Algebra 1 plan, part 2, item 2), from data/which-move.json: the ids,
  // equations and bins only; the example first lines and the solutions are for test/which.js and never reach the page
  '; root.StepCheckWhichItems = ' + JSON.stringify((function (w) { return { bins: w.bins, items: w.items.map((it) => ({ id: it.id, text: it.text, bins: it.bins })) }; }(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'which-move.json'), 'utf8')))), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));';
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
// the engine, the skill data above, which carries data/glossary.json, and src/steps-config.js), the "Quick review"
// (src/review.js: which done skills are due, the questions and the flow; after src/tree-config.js, the engine,
// src/diagnostic.js and src/steps.js, which it reads), "Today's session" (src/session.js: the plan of one session and
// its flow; right after src/steps-config.js, which holds its numbers and is all it reads), "Regents practice"
// (src/regents.js with its items and the reference sheet, below), then the page logic.
// the generated practice pool and the check-up items (section 5), in front of src/problems.js, which appends the pool
const poolScript = '(function (root) { root.StepCheckProblemPool = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'problems-pool.json'), 'utf8')), null, 0) +
  '; root.StepCheckDiagnosticItems = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'diagnostic-items.json'), 'utf8')), null, 0) + '; }(typeof self !== \'undefined\' ? self : this));\n';
// "Regents practice" (six improvements, Part 3, item 6): the items (data/regents-items.json, minified; each item's
// `template` and `seed` are the generator's and stay out of the page, like the file's note) and our own layout of
// NYSED's reference sheet (data/regents-reference.json), in front of the rules (src/regents.js, which reads
// src/tree-config.js, the engine, src/problems.js and src/game.js)
const regentsData = '(function (root) { root.StepCheckRegentsItems = ' + JSON.stringify((function (f) {
  return { version: f.version, items: f.items.map((it) => { const o = Object.assign({}, it); delete o.template; delete o.seed; return o; }) };
}(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'regents-items.json'), 'utf8')))), null, 0) +
  '; root.StepCheckRegentsReference = ' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'regents-reference.json'), 'utf8')), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));\n';
html = fill(html, { '/*@@CSS@@*/': src('style.css'), '/*@@PICTURES_CSS@@*/': src('pictures.css'), '/*@@EXPLORER_CSS@@*/': src('tree-explorer.css'), '/*@@ENGINE@@*/': src('engine.js'),
  '/*@@PROBLEMS@@*/': poolScript + src('problems.js'), '/*@@STRINGS@@*/': src('strings.js'), '/*@@SKILLS@@*/': skillNames,
  '/*@@PICTURES_CONFIG@@*/': src('pictures-config.js'), '/*@@PICTURES@@*/': src('pictures.js'), '/*@@VISUALS@@*/': src('visuals.js'), '/*@@EXAMPLES@@*/': src('examples.js'), '/*@@EXPLORE@@*/': src('explore.js'),
  '/*@@TREE_CONFIG@@*/': src('tree-config.js'), '/*@@PROGRESS@@*/': src('progress.js'), '/*@@DIAGNOSTIC@@*/': src('diagnostic.js'), '/*@@UNLOCK@@*/': src('unlock.js'), '/*@@SAVECODE@@*/': src('savecode.js'), '/*@@GAME@@*/': src('game.js'), '/*@@EXPLORER_CONFIG@@*/': src('tree-explorer-config.js'), '/*@@EXPLORER@@*/': src('tree-explorer.js'), '/*@@STEPS_CONFIG@@*/': src('steps-config.js'), '/*@@STEPS@@*/': src('steps.js'), '/*@@SESSION@@*/': src('session.js'), '/*@@SPEAK@@*/': src('speak.js'), '/*@@GLOSSARY@@*/': src('glossary.js'), '/*@@FADING@@*/': src('fading.js'), '/*@@CLICKED@@*/': src('clicked.js'), '/*@@WHICH@@*/': src('which.js'), '/*@@FIND@@*/': src('find.js'), '/*@@REVIEW@@*/': src('review.js'),
  '/*@@REGENTS@@*/': regentsData + src('regents.js'), '/*@@APP@@*/': src('app.js') });
const teacher = fill(src('teacher.html'), { '/*@@CSS@@*/': src('style.css'), '/*@@TEACHER_CSS@@*/': src('teacher.css'), '/*@@PROBLEMS@@*/': src('problems.js'), '/*@@TEACHER@@*/': src('teacher.js') });

// The dev page: the math.js line from shell.html, then the same engine and strings as the student page plus the pictures.
const mathjsTag = (src('shell.html').match(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/mathjs@[0-9.]+\/lib\/browser\/math\.js"><\/script>/) || [])[0];
if (!mathjsTag) throw new Error('math.js <script> line not found in shell.html');
const devTemplate = src('pictures-dev.html');
if (!devTemplate.includes('<!--@@MATHJS@@-->')) throw new Error('placeholder <!--@@MATHJS@@--> missing');
const dev = fill(devTemplate.replace('<!--@@MATHJS@@-->', () => mathjsTag), { '/*@@CSS@@*/': src('style.css'), '/*@@PICTURES_CSS@@*/': src('pictures.css'),
  '/*@@ENGINE@@*/': src('engine.js'), '/*@@STRINGS@@*/': src('strings.js'), '/*@@PICTURES_CONFIG@@*/': src('pictures-config.js'),
  '/*@@PICTURES@@*/': src('pictures.js'), '/*@@DEV@@*/': src('pictures-dev.js') });

// The skill tree explorer: its data built from the real files once, here (the engine names each hand-written problem's
// planted mistake now, so the page needs no math.js), then the real progress rules (src/tree-config.js,
// src/progress.js, src/game.js) for the student preview, the explorer's config and the explorer.
const explorerData = '(function (root) { root.StepCheckTreeExplorerData = ' + JSON.stringify(require('./scripts/tree-explorer-data.js').build(), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));';
const explorer = fill(src('tree-explorer.html'), { '/*@@CSS@@*/': src('style.css'), '/*@@EXPLORER_CSS@@*/': src('tree-explorer.css'),
  '/*@@TREE_CONFIG@@*/': src('tree-config.js'), '/*@@PROGRESS@@*/': src('progress.js'), '/*@@GAME@@*/': src('game.js'),
  '/*@@EXPLORER_CONFIG@@*/': src('tree-explorer-config.js'), '/*@@DATA@@*/': explorerData, '/*@@EXPLORER@@*/': src('tree-explorer.js') });

const split = html.indexOf('<div class="page">');
if (split < 0) throw new Error('page wrapper not found in shell.html');
const standalone = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
  html.slice(0, split) + '</head>\n<body>\n' + html.slice(split) + '</body>\n</html>\n';

fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'algebra-step-checker.html'), html);
fs.writeFileSync(path.join(__dirname, 'dist', 'standalone.html'), standalone);
fs.writeFileSync(path.join(__dirname, 'dist', 'teacher.html'), teacher);
fs.writeFileSync(path.join(__dirname, 'dist', 'pictures-dev.html'), dev);
fs.writeFileSync(path.join(__dirname, 'dist', 'tree-explorer.html'), explorer);
// sizes in bytes as written (UTF-8), not characters: the math signs and the Spanish words take more than one byte
const kb = (text) => (Buffer.byteLength(text, 'utf8') / 1024).toFixed(1) + ' KB';
console.log('built dist/algebra-step-checker.html (' + kb(html) + '), dist/standalone.html (' + kb(standalone) + '), dist/teacher.html (' + kb(teacher) + '), dist/pictures-dev.html (' + kb(dev) + ') and dist/tree-explorer.html (' + kb(explorer) + ')');
