/*
 * Runs ONE part of test/e2e.js, exactly as the whole run would: "main" is the body with no section of its own, any other
 * name is one section function the whole run calls (`await usedChecks(browser);`). The parts come from reading the file
 * itself, so a new section is a part by itself and nothing has to be listed twice; a call this file does not recognise
 * stays in "main", so no check can fall between two parts. A section that only calls other sections (`fixes2026Checks`) is
 * a group: each of its sections is a part. test/e2e.js is read and compiled in memory under its own path;
 * nothing is written.
 *
 *   node test/e2e-part.js --list          the parts, as JSON
 *   node test/e2e-part.js usedChecks      one part (after a build)
 *
 * test/check.js (`npm run check`) runs every part, several at a time. Tested by test/check-selftest.js.
 */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const FILE = path.join(__dirname, 'e2e.js');
const CALL = /^\s*await (\w+)\(browser\);\s*(\/\/.*)?$/;   // a section's call on a line of its own

// a section whose body is nothing but calls of other sections, one a line: their names; else null
function group(lines, defined, name) {
  const at = lines.findIndex((l) => new RegExp('^(async )?function ' + name + '\\(').test(l)), names = [];
  if (at < 0 || !/\{\s*$/.test(lines[at])) return null;
  for (let i = at + 1; i < lines.length; i++) {
    if (lines[i] === '}') return names.length ? names : null;
    const m = CALL.exec(lines[i]);
    if (m && defined.has(m[1])) names.push(m[1]);
    else if (!/^\s*(\/\/.*)?$/.test(lines[i])) return null;
  }
  return null;
}

/** The parts of a browser test file: { lines, start (the last `E2E_ONLY ===` line), calls: [{ line, name }] (what the whole
 *  run calls), names (the parts: a group's own sections in its place) }. */
function read(text) {
  const lines = text.split('\n');
  let start = -1;
  lines.forEach((l, i) => { if (/process\.env\.E2E_ONLY === '/.test(l)) start = i; });
  if (start < 0) throw new Error('test/e2e.js: no E2E_ONLY line found');
  const defined = new Set((text.match(/^(?:async )?function (\w+)\(/gm) || []).map((d) => /function (\w+)\(/.exec(d)[1]));
  const calls = [];
  for (let i = start + 1; i < lines.length; i++) {
    const m = CALL.exec(lines[i]);
    if (m && defined.has(m[1]) && inMain(lines, start, i)) calls.push({ line: i, name: m[1] });
  }
  const names = [].concat.apply([], calls.map((c) => group(lines, defined, c.name) || [c.name])), twice = names.filter((n, k) => names.indexOf(n) !== k);
  if (twice.length) throw new Error('test/e2e.js calls a section twice: ' + twice.join(', '));
  return { lines, start, calls, names };
}

// the whole run's body ends at the first line that closes it: `})();` or `})().catch(…` at the left edge
function inMain(lines, start, i) {
  for (let k = start + 1; k < i; k++) if (/^\}\)\(\)/.test(lines[k])) return false;
  return true;
}

/** The text to run for one part. */
function textOf(parts, name) {
  const lines = parts.lines.slice();
  if (name === 'main') parts.calls.forEach((c) => { lines[c.line] = '  /* ' + c.name + ': another part */'; });
  else {
    if (parts.names.indexOf(name) < 0) throw new Error('test/e2e.js has no part called ' + name);
    lines[parts.start] += ' if (true) { await ' + name + '(browser); await finish(); return; }';
  }
  return lines.join('\n');
}

function main(argv) {
  const parts = read(fs.readFileSync(FILE, 'utf8')), name = argv[2];
  if (!name || name === '--list') { console.log(JSON.stringify(['main'].concat(parts.names))); return; }
  delete process.env.E2E_ONLY;
  const m = new Module(FILE, null);
  m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE));
  process.mainModule = m; process.argv = [process.argv[0], FILE];
  m._compile(textOf(parts, name), FILE);
}

module.exports = { read, textOf };
if (require.main === module) main(process.argv);
