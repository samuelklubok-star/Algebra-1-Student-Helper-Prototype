/*
 * `npm run check` runs the tests in parts, several at a time (test/check.js, test/e2e-part.js). This file proves that the
 * parts are the whole: every section test/e2e.js calls is in exactly one part, everything else is in "main", every file of
 * test/all.js is there once, and a part that fails, or stops before its total, makes the run fail.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const E = require('./e2e-part.js'), C = require('./check.js'), ALL = require('./all.js').FILES;
let n = 0, bad = 0;
const ok = (cond, what) => { n++; if (!cond) { bad++; console.log('FAIL check-selftest: ' + what); } };

// ---- the real browser file
const text = fs.readFileSync(path.join(__dirname, 'e2e.js'), 'utf8'), P = E.read(text);
// counted a second way, without e2e-part.js: every `await name(browser)` after the last E2E_ONLY line, up to the end of the run
const tail = text.slice(text.lastIndexOf("process.env.E2E_ONLY === '")), body = tail.slice(tail.indexOf('\n'), tail.search(/\n\}\)\(\)/));
const called = (body.match(/await (\w+)\(browser\)/g) || []).map((s) => /await (\w+)/.exec(s)[1]).filter((f) => new RegExp('^(async )?function ' + f + '\\(', 'm').test(text));
ok(called.length >= 80, 'test/e2e.js calls ' + called.length + ' sections (at least 80 when this was written)');
ok(JSON.stringify(called.slice().sort()) === JSON.stringify(P.calls.map((c) => c.name).sort()), 'every section the whole run calls is found, once: missing ' + called.filter((f) => !P.calls.some((c) => c.name === f)).join(', '));
// a group (a section that only calls sections) is replaced by its own ones; counted a second way: the names in its body
const bodyOf = (f) => { const at = text.search(new RegExp('^(async )?function ' + f + '\\(', 'm')); return text.slice(at, text.indexOf('\n}\n', at)); };
const groups = called.filter((f) => P.names.indexOf(f) < 0), inGroups = [].concat.apply([], groups.map((f) => (bodyOf(f).match(/await (\w+)\(browser\);/g) || []).map((s) => /await (\w+)/.exec(s)[1])));
ok(groups.indexOf('fixes2026Checks') >= 0 && groups.every((f) => /\{(\s*(await \w+\(browser\);|\/\/[^\n]*))+\s*$/.test(bodyOf(f))), 'a group holds nothing but calls: ' + groups.join(', '));
ok(JSON.stringify(called.filter((f) => groups.indexOf(f) < 0).concat(inGroups).sort()) === JSON.stringify(P.names.slice().sort()), 'every section, and every section of a group, is a part, once');
const mainText = E.textOf(P, 'main'), mainTail = mainText.slice(mainText.lastIndexOf("process.env.E2E_ONLY === '"));
ok(called.every((f) => !new RegExp('^\\s*await ' + f + '\\(browser\\);', 'm').test(mainTail.slice(mainTail.indexOf('\n')))), '"main" runs no section that is a part of its own');
ok(mainText.split('\n').length === P.lines.length && mainText.split('\n').filter((l, i) => l !== P.lines[i]).length === called.length, '"main" differs from the file only in those ' + called.length + ' lines');
[P.names[0], P.names[P.names.length - 1]].forEach((f) => { const a = E.textOf(P, f).split('\n'); ok(a.filter((l, i) => l !== P.lines[i]).length === 1 && a[P.start].indexOf('await ' + f + '(browser); await finish(); return;') > 0, f + ': one line differs, the one that runs it and ends'); });
['main', P.names[0]].forEach((f) => { let e = null; try { new vm.Script(vmWrap(E.textOf(P, f)), { filename: f }); } catch (x) { e = x; } ok(!e, 'the text of "' + f + '" is a program: ' + e); });
function vmWrap(t) { return '(function (exports, require, module, __filename, __dirname) {' + t.replace(/^#!.*/, '') + '\n})'; }

// ---- small made-up files: what counts as a part
const toy = (lines) => ['async function aChecks(b) {}', 'async function bChecks(b) {}', 'let browser;', '(async () => {', "  if (process.env.E2E_ONLY === 'a') { await aChecks(browser); await finish(); return; }"].concat(lines, ['})().catch(() => {});', '  await bChecks(browser);']).join('\n');
ok(JSON.stringify(E.read(toy(['  await aChecks(browser);', '  // a note', '  await bChecks(browser);   // why'])).names) === '["aChecks","bChecks"]', 'a call on a line of its own is a part, a note after it or not; a line after the end is not');
const kept = E.read(toy(['  await aChecks(browser);', '  if (x) await bChecks(browser);', '  await other(browser);']));
ok(JSON.stringify(kept.names) === '["aChecks"]' && /if \(x\) await bChecks\(browser\);\n {2}await other\(browser\);/.test(E.textOf(kept, 'main')), 'a call it does not recognise stays in "main"');
let threw = ''; try { E.read(toy(['  await aChecks(browser);', '  await aChecks(browser);'])); } catch (e) { threw = e.message; }
ok(/twice: aChecks/.test(threw), 'a section called twice stops the run');
threw = ''; try { E.textOf(kept, 'nope'); } catch (e) { threw = e.message; }
ok(/no part called nope/.test(threw), 'a name that is no part stops the run');

const grp = E.read(['async function gChecks(browser) {', '  await aChecks(browser);', '  // a note', '  await cChecks(browser);', '}', 'async function hChecks(browser) {', '  await cChecks(browser);', '  ok(1);', '}', 'async function cChecks(b) {}', toy(['  await gChecks(browser);', '  await bChecks(browser);', '  await hChecks(browser);'])].join('\n'));
ok(JSON.stringify(grp.names) === '["aChecks","cChecks","bChecks","hChecks"]', 'a group gives its own sections; a section that calls one and does more stays whole: ' + JSON.stringify(grp.names));

// ---- the list test/check.js runs
const U = C.units(), names = U.map((u) => u.kind + ' ' + u.name);
ok(new Set(names).size === U.length, 'nothing is listed twice');
ok(ALL.every((f) => names.indexOf('node ' + f) >= 0) && ['main'].concat(P.names).every((f) => names.indexOf('browser ' + f) >= 0) && U.length === ALL.length + P.names.length + 1, 'every file of test/all.js and every browser part, and nothing else (' + U.length + ')');
ok(C.workersOf() >= 1, 'at least one at a time');
const pkg = require('../package.json').scripts;
ok(pkg.check === 'npm run build && node test/check.js', '`npm run check` builds, then runs test/check.js');

// ---- the day never changes while a part runs
{
  const at = (h, m) => Date.UTC(2026, 11, 24, h, m), hourIn = (now, zone) => +new Date(now).toLocaleString('en-GB', { timeZone: zone, hour: '2-digit', hour12: false });
  ok(C.zoneFor(at(12, 0), 0) === null && C.zoneFor(at(0, 0), 0) === null && C.zoneFor(at(23, 0), 0) === null, 'a part that ends long before midnight keeps the computer\'s own time zone');
  ok(C.zoneFor(at(23, 20), 0) === 'Etc/GMT+11' && C.zoneFor(at(23, 59), 0) === 'Etc/GMT+11', 'shortly before midnight it runs where it is about noon: ' + C.zoneFor(at(23, 59), 0));
  ok(C.zoneFor(at(4, 30), 300) === 'Etc/GMT-8' && C.zoneFor(at(9, 0), 300) === null, 'and so on a computer in New York (04:30 UTC is 23:30 there): ' + C.zoneFor(at(4, 30), 300));
  let all = true;
  for (let h = 0; h < 24; h++) { const now = at(h, 45), off = ((h + 1) % 24) * 60, z = C.zoneFor(now, off); if (z === null || hourIn(now, z) !== 12) all = false; }
  ok(all, 'wherever its midnight is, the part gets a time zone that exists and where it is 12:45');
}

// ---- a failure is a failure
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'check-')), file = (name, js) => { const f = path.join(dir, name); fs.writeFileSync(f, js); return f; };
  const one = (kind, js) => C.run({ name: 'toy', kind, args: [file('toy.js', js)] });
  ok((await one('node', 'console.log("fine")')).ok, 'a Node file that ends with 0 passes');
  ok(!(await one('node', 'process.exitCode = 1')).ok, 'one that ends with 1 fails');
  let r = await one('browser', 'console.log("PASS a\\n\\n1/1 browser checks passed")');
  ok(r.ok && r.pass === 1 && r.all === 1, 'a browser part with its total passes');
  r = await one('browser', 'console.log("FAIL a\\n\\n1/2 browser checks passed"); process.exitCode = 1');
  ok(!r.ok && r.pass === 1 && r.all === 2, 'one with a missed check fails');
  r = await one('browser', 'console.log("PASS a")');
  ok(!r.ok && r.noTotal, 'one that stops before its total fails, whatever its exit code');
  r = await one('node', 'process.kill(process.pid, "SIGKILL")');
  ok(!r.ok && r.code === 'SIGKILL', 'one that is stopped fails');
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('npm run check in parts: ' + n + ' checks: ' + (bad ? bad + ' failed' : 'all pass') + ' (' + P.names.length + ' browser sections and "main", ' + ALL.length + ' Node files)');
  process.exitCode = bad ? 1 : 0;
})();
