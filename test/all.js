/*
 * `npm test`: runs every Node test file, one child process each, in this order, and keeps going after a
 * failure, so one run says which files pass and which do not. The order matters: test/run.js writes
 * test/REPORT.md, and test/size.js and test/build.js read dist/ (run `npm run build` first).
 * Not in the list: test/cases.js, test/terms-check.js and test/quick-sim.js (helpers the tests load) and
 * test/e2e.js (the browser suite, `npm run check`), test/check.js and test/e2e-part.js (they run both, in parts).
 * Prints one line per file (its time and exit code) and a summary with the first failure on top; exits 1
 * when any file failed. `node test/all.js find steps` runs only the files whose path holds one of the words.
 */
'use strict';
var path = require('path');
var spawnSync = require('child_process').spawnSync;

var FILES = [
  'test/run.js', 'test/trust.js', 'test/slip-families.js', 'test/real/selftest.js', 'test/real/run.js', 'test/skills-selftest.js', 'scripts/check-skills.js',
  'test/strings-selftest.js', 'test/pictures.js', 'test/explore.js', 'test/fading.js', 'test/clicked.js',
  'test/typed-skills.js', 'test/tree-explorer.js', 'test/progress.js', 'test/core.js', 'test/diagnostic.js', 'test/asking.js', 'test/unlock.js',
  'test/savecode.js', 'test/cardcode.js', 'test/game.js', 'test/regents.js', 'test/regents-items.js', 'test/pilot.js', 'test/locate.js', 'test/messy.js', 'test/answer-only.js',
  'test/warmups.js', 'test/steps.js', 'test/celebrate-move.js', 'test/which.js', 'test/find.js', 'test/lost.js', 'test/review.js', 'test/session.js', 'test/learn.js',
  'test/speak.js', 'test/links.js', 'test/printpack.js', 'test/reteach.js', 'test/teacher-progress.js', 'test/study.js', 'test/teacher-plan.js', 'test/brief.js', 'test/readability.js', 'test/glossary.js', 'test/visuals.js', 'test/examples.js', 'test/content.js', 'test/wording.js', 'test/hint-words.js',
  'test/look-pieces.js', 'test/tokens.js', 'test/size.js', 'test/build.js', 'test/selfhost.js', 'test/coach-eval.js', 'test/server.js', 'test/warmup.js', 'test/check-selftest.js'
];

function secs(ms) { return (ms / 1000).toFixed(1) + ' s'; }

function main(argv) {
  var root = path.join(__dirname, '..');
  var only = argv.slice(2);
  var files = only.length ? FILES.filter(function (f) {
    return only.some(function (w) { return f.indexOf(w) !== -1; });
  }) : FILES;
  if (!files.length) { console.log('npm test: no test file matches ' + only.join(' ')); return 1; }
  var rows = [];
  var start = Date.now();
  files.forEach(function (f, i) {
    console.log('\n=== [' + (i + 1) + '/' + files.length + '] node ' + f);
    var t0 = Date.now();
    var r = spawnSync(process.execPath, [f], { cwd: root, stdio: 'inherit' });
    var code = r.status === null ? (r.signal || 'killed') : r.status;
    var row = { file: f, code: code, ms: Date.now() - t0 };
    rows.push(row);
    console.log('=== ' + f + ': ' + (code === 0 ? 'ok' : 'FAILED (exit ' + code + ')') + ', ' + secs(row.ms));
  });
  var failed = rows.filter(function (r) { return r.code !== 0; });
  console.log('\n=== npm test summary: ' + (rows.length - failed.length) + ' of ' + rows.length + ' files passed in ' +
    secs(Date.now() - start));
  if (failed.length) {
    console.log('First failure: ' + failed[0].file + ' (exit ' + failed[0].code + ')');
    failed.forEach(function (r) { console.log('  FAILED  ' + r.file + ' (exit ' + r.code + ', ' + secs(r.ms) + ')'); });
  }
  rows.forEach(function (r) {
    console.log('  ' + (r.code === 0 ? 'ok    ' : 'FAILED') + '  ' + secs(r.ms).padStart(8) + '  ' + r.file);
  });
  return failed.length ? 1 : 0;
}

if (require.main === module) process.exit(main(process.argv));
module.exports = { FILES: FILES };
