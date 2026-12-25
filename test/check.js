/*
 * `npm run check` (after the build): every file of test/all.js and every part of test/e2e.js, several at a time, the
 * longest first. The same files and the same checks as `npm test` and `node test/e2e.js`, each once: only the waiting is
 * shorter. One after another they had grown past the 60 minutes GitHub gives a run (December 23, 2026: every check had
 * passed when the run was cut off).
 *
 * A file or part that fails is run once more alone at the end, and both results are printed: that helps to find the cause.
 * It still counts as a failure.
 *
 *   node test/check.js                    one less than the computer's cores at a time (at most 4)
 *   CHECK_WORKERS=1 node test/check.js    one after another
 *   node test/check.js --out <folder>     every part's whole output in that folder too
 */
'use strict';
const os = require('os'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), PART = path.join('test', 'e2e-part.js');
const LIMIT = 45 * 60000;   // a part that hangs is stopped; none takes a third of this

// The day must not change while a part runs. A save code "made today" is yesterday's one minute after midnight, and then a
// Quick review is due that the check did not expect (found on December 25, 2026, at 00:00 UTC). So a part that starts with
// less than LIMIT left of the day runs in a time zone where it is about noon: the same clock, another "today". The app and
// its checks use the device's own day everywhere, so nothing else changes. null: the day is long enough, nothing is set.
function zoneFor(now, offsetMinutes) {
  const DAY = 24 * 60 * 60000, local = now - offsetMinutes * 60000, left = DAY - ((local % DAY) + DAY) % DAY;
  if (left > LIMIT) return null;
  const west = new Date(now).getUTCHours() - 12;   // "Etc/GMT+11" is 11 hours behind UTC
  return west === 0 ? 'Etc/GMT' : 'Etc/GMT' + (west > 0 ? '+' : '-') + Math.abs(west);
}

// The longest ones start first, so the run does not end waiting for one of them. A name that is not here takes its turn.
const LONG = ['main', 'test/core.js', 'trailChecks', 'usedChecks', 'selfhostChecks', 'sessionChecks', 'test/examples.js', 'fixes2026Look', 'fixes2026Words',
  'treeReviewChecks', 'test/steps.js', 'lookSizesChecks', 'quickChecks', 'test/glossary.js'];

function units() {
  const E = require('./e2e-part.js'), all = require('./all.js').FILES;
  const parts = ['main'].concat(E.read(fs.readFileSync(path.join(__dirname, 'e2e.js'), 'utf8')).names);
  const list = all.map((f) => ({ name: f, kind: 'node', args: [f] })).concat(parts.map((p) => ({ name: p, kind: 'browser', args: [PART, p] })));
  const at = (u) => { const i = LONG.indexOf(u.name); return i < 0 ? LONG.length : i; };
  return list.map((u, i) => [u, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map((x) => x[0]);
}

function workersOf() {
  const asked = parseInt(process.env.CHECK_WORKERS, 10), cores = os.availableParallelism ? os.availableParallelism() : os.cpus().length;
  return asked > 0 ? asked : Math.max(1, Math.min(4, cores - 1));
}

function run(u, out, tag) {
  return new Promise((done) => {
    const t0 = Date.now(), text = [], env = Object.assign({}, process.env); delete env.E2E_ONLY;
    const zone = zoneFor(t0, new Date(t0).getTimezoneOffset()); if (zone) env.TZ = zone;
    const child = spawn(process.execPath, u.args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    const stop = setTimeout(() => child.kill('SIGKILL'), LIMIT);
    child.stdout.on('data', (d) => text.push(d)); child.stderr.on('data', (d) => text.push(d));
    child.on('close', (code, signal) => {
      clearTimeout(stop);
      const all = Buffer.concat(text).toString('utf8'), m = /(\d+)\/(\d+) browser checks passed/.exec(all);
      if (out) fs.writeFileSync(path.join(out, u.name.replace(/[^\w.-]+/g, '_') + (tag || '') + '.log'), all);
      // a browser part with no total stopped before its end: that is a failure whatever its exit code
      done({ u, ok: code === 0 && (u.kind === 'node' || !!m), code: code === null ? signal || 'stopped' : code, s: (Date.now() - t0) / 1000, pass: m ? +m[1] : 0, all: m ? +m[2] : 0, noTotal: u.kind === 'browser' && !m, text: all });
    });
  });
}

// what a failed one said: a browser part its FAIL lines (all of it when it stopped early), a Node file its last lines
function said(r) {
  const lines = r.text.split('\n'), fails = lines.filter((l) => /^\s*FAIL\b/.test(l));
  const tail = lines.filter((l) => !/^PASS /.test(l)).slice(-40);
  return (r.u.kind === 'browser' && fails.length && !r.noTotal ? fails : fails.slice(0, 40).concat(tail)).map((l) => '    ' + l.slice(0, 700)).join('\n');
}

async function main(argv) {
  const i = argv.indexOf('--out'), out = i > 0 && argv[i + 1] ? path.resolve(argv[i + 1]) : null, list = units(), workers = workersOf(), t0 = Date.now(), rows = [];
  if (out) fs.mkdirSync(out, { recursive: true });
  const mins = () => ((Date.now() - t0) / 60000).toFixed(1) + ' min';
  console.log('npm run check: ' + list.filter((u) => u.kind === 'node').length + ' Node files and ' + list.filter((u) => u.kind === 'browser').length + ' browser parts, ' + workers + ' at a time');
  const queue = list.slice();
  await Promise.all(Array.from({ length: workers }, async () => {
    while (queue.length) {
      const r = await run(queue.shift(), out); rows.push(r);
      console.log('[' + rows.length + '/' + list.length + ', ' + mins() + '] ' + (r.ok ? 'ok      ' : 'FAILED  ') + r.u.name + (r.u.kind === 'browser' ? ' ' + r.pass + '/' + r.all : '') + ', ' + r.s.toFixed(0) + ' s' +
        (r.ok ? '' : ' (exit ' + r.code + (r.noTotal ? ', stopped before its total' : '') + ')\n' + said(r)));
      r.text = r.ok ? '' : r.text;
    }
  }));
  const bad = rows.filter((r) => !r.ok), node = rows.filter((r) => r.u.kind === 'node'), web = rows.filter((r) => r.u.kind === 'browser');
  for (const r of bad) { const again = await run(r.u, out, '--alone'); console.log('again, alone: ' + r.u.name + ': ' + (again.ok ? 'passes (it still counts as a failure: something in it does not hold on a busy computer)' : 'fails\n' + said(again))); }
  const sum = (k) => web.reduce((a, r) => a + r[k], 0);
  console.log('\n=== npm test summary: ' + node.filter((r) => r.ok).length + ' of ' + node.length + ' files passed');
  console.log(sum('pass') + '/' + sum('all') + ' browser checks passed, in ' + web.length + ' parts' + (web.some((r) => r.noTotal) ? ' (some parts stopped before their total)' : ''));
  bad.forEach((r) => console.log('  FAILED  ' + r.u.name));
  console.log((bad.length ? 'NOT GREEN' : 'ALL GREEN') + ' in ' + mins());
  return bad.length || rows.length !== list.length ? 1 : 0;
}

module.exports = { units, workersOf, run, zoneFor };
if (require.main === module) main(process.argv).then((code) => { process.exitCode = code; }, (e) => { console.error(e); process.exitCode = 1; });
