/*
 * The size budget: the student page (dist/standalone.html) must not grow by accident.
 * Usage: node test/size.js            prints the page's size as built and compares it with the recorded size
 *        node test/size.js --record   writes today's sizes into test/size-budget.json
 *
 * The test reads dist/standalone.html, prints its raw size and its gzipped size (Node's own zlib; gzipped is about what
 * a phone downloads from a server that compresses), and fails when the raw size is more than `allowKB` kilobytes over the
 * size recorded in test/size-budget.json. A smaller page always passes. The gzipped size is printed and recorded for the
 * reports, never compared (it can differ a little between Node versions).
 *
 * A commit that grows the page on purpose (a new feature, new problems) re-records the budget with
 * `node test/size.js --record` after `npm run build`, commits test/size-budget.json with it, and says so in its
 * message with the sizes before and after. Nobody re-records to make a surprise go away: find what grew first.
 *
 * The numbers people read: docs/page-size.md (the owner's report) and the README's line on page size quote the recorded
 * sizes. The test fails when either no longer does, so a re-record cannot leave the report behind: after --record, put
 * the new sizes in both (docs/page-size.md says how; its table of pieces is `node scripts/size-report.js --md`).
 *
 * `allowKB` lives in test/size-budget.json (1 KB = 1024 bytes, like build.js prints). In `npm test`.
 *
 * The target (page size and speed, item 7a): `targetKB` in the same file is the size the page should come down to
 * (1,800 KB). The test prints whether it is met and by how much it is missed; it never fails on it, because the way
 * there (compressing or minifying the page's code) is the owner's decision. docs/page-size.md has the numbers, and
 * `node scripts/size-report.js` shows what the page is made of.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BUDGET = path.join(__dirname, 'size-budget.json');
const DEFAULT_ALLOW_KB = 50;
const DEFAULT_TARGET_KB = 1800;
const kb = (bytes) => (bytes / 1024).toFixed(1) + ' KB';

// the sizes of one built file: raw bytes, and gzipped bytes at zlib's default level
function measure(file) {
  const buf = fs.readFileSync(file);
  return { rawBytes: buf.length, gzipBytes: zlib.gzipSync(buf).length };
}
// the verdict as plain data: { ok, over (bytes past the recorded size; negative when smaller), limit (bytes) }
function compare(now, budget) {
  const limit = budget.rawBytes + budget.allowKB * 1024;
  return { ok: now.rawBytes <= limit, over: now.rawBytes - budget.rawBytes, limit: limit };
}
// the target as a sentence: "target 1,800 KB: met" or "target 1,800 KB: not met by N KB" (N rounded up to a whole KB)
function targetLine(now, targetKB) {
  const over = now.rawBytes - targetKB * 1024;
  return 'target ' + String(targetKB).replace(/\B(?=(\d{3})+$)/g, ',') + ' KB: ' + (over <= 0 ? 'met' : 'not met by ' + String(Math.ceil(over / 1024)).replace(/\B(?=(\d{3})+$)/g, ',') + ' KB');
}
// "2,694.7 KB": a size the way the report and the README write it
function words(bytes) { return (bytes / 1024).toFixed(1).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' KB'; }
// What the report and the README must quote for a recorded size, and what is missing from the texts given:
// quoted(budget, { 'docs/page-size.md': text, 'README.md': text }) -> [ 'docs/page-size.md: "2,694.7 KB"', … ] (empty: all there)
function quoted(budget, texts) {
  const raw = words(budget.rawBytes), gz = words(budget.gzipBytes), target = targetLine(budget, typeof budget.targetKB === 'number' ? budget.targetKB : DEFAULT_TARGET_KB);
  const want = {
    'docs/page-size.md': [raw, gz, target.replace(/^target [\d,]+ KB: /, ''), '(' + budget.rawBytes + ' bytes)', '(' + budget.gzipBytes + ' bytes)'],
    'README.md': [raw + ' raw', gz + ' gzipped', target.replace(/^target [\d,]+ KB: /, '')]
  };
  const missing = [];
  Object.keys(want).forEach((f) => want[f].forEach((w) => { if (String(texts[f] || '').indexOf(w) < 0) missing.push(f + ': "' + w + '"'); }));
  return missing;
}
function readBudget() {
  try { return JSON.parse(fs.readFileSync(BUDGET, 'utf8')); } catch (e) { return null; }
}

function main(argv) {
  const old = readBudget();
  const rel = (old && old.file) || 'dist/standalone.html';
  const file = path.join(__dirname, '..', rel);
  if (!fs.existsSync(file)) { console.log('FAIL size: ' + rel + ' is not built (run npm run build first)'); return 1; }
  const now = measure(file);

  if (argv.indexOf('--record') >= 0) {
    const next = { file: rel, allowKB: old && typeof old.allowKB === 'number' ? old.allowKB : DEFAULT_ALLOW_KB, targetKB: old && typeof old.targetKB === 'number' ? old.targetKB : DEFAULT_TARGET_KB,
      rawBytes: now.rawBytes, gzipBytes: now.gzipBytes };
    fs.writeFileSync(BUDGET, JSON.stringify(next, null, 2) + '\n');
    console.log('Size: recorded ' + rel + ' at ' + kb(now.rawBytes) + ' raw, ' + kb(now.gzipBytes) + ' gzipped' +
      (old && typeof old.rawBytes === 'number' ? ' (was ' + kb(old.rawBytes) + ' raw, ' + kb(old.gzipBytes) + ' gzipped)' : '') + '. Say so in the commit message.');
    return 0;
  }

  // the comparison itself, on made-up numbers: exactly at the limit passes, one byte past it does not, smaller passes
  let checks = 0;
  const fails = [];
  const ok = (cond, what) => { checks++; if (!cond) fails.push(what); return !!cond; };
  const B = { rawBytes: 1000000, allowKB: 50 };
  ok(compare({ rawBytes: 1000000 + 50 * 1024 }, B).ok, 'a page exactly allowKB over the recorded size still passes');
  ok(!compare({ rawBytes: 1000000 + 50 * 1024 + 1 }, B).ok, 'a page one byte past the allowance does not pass');
  ok(compare({ rawBytes: 900000 }, B).ok && compare({ rawBytes: 900000 }, B).over === -100000, 'a smaller page passes');

  ok(targetLine({ rawBytes: 1800 * 1024 }, 1800) === 'target 1,800 KB: met' && targetLine({ rawBytes: 1800 * 1024 + 1 }, 1800) === 'target 1,800 KB: not met by 1 KB' &&
    targetLine({ rawBytes: 2748309 }, 1800) === 'target 1,800 KB: not met by 884 KB' && targetLine({ rawBytes: 5 }, 1800) === 'target 1,800 KB: met', 'the target line says met, or not met by how many KB');

  if (!ok(old && typeof old.rawBytes === 'number' && typeof old.gzipBytes === 'number' && typeof old.allowKB === 'number' && old.allowKB >= 0,
    'test/size-budget.json holds file, allowKB, rawBytes and gzipBytes (run node test/size.js --record)')) {
    fails.forEach((f) => console.log('FAIL size: ' + f));
    return 1;
  }
  // the report and the README quote the recorded sizes (made-up numbers first, then the real files)
  const Q = { rawBytes: 2759368, gzipBytes: 911065, targetKB: 1800 };
  const full = { 'docs/page-size.md': 'is 2,694.7 KB raw (2759368 bytes), 889.7 KB gzipped (911065 bytes): not met by 895 KB', 'README.md': 'to 2,694.7 KB raw and 889.7 KB gzipped; not met by 895 KB' };
  ok(words(2759368) === '2,694.7 KB' && words(911065) === '889.7 KB' && words(1024) === '1.0 KB' && quoted(Q, full).length === 0, 'a report and a README that quote the recorded sizes pass');
  ok(quoted(Q, { 'docs/page-size.md': full['docs/page-size.md'].replace('2,694.7', '2,683.9'), 'README.md': full['README.md'] }).join() === 'docs/page-size.md: "2,694.7 KB"' &&
    quoted(Q, { 'docs/page-size.md': full['docs/page-size.md'], 'README.md': '' }).length === 3 && quoted({ rawBytes: 1000, gzipBytes: 500, targetKB: 1800 }, { 'docs/page-size.md': '1.0 KB 0.5 KB met (1000 bytes) (500 bytes)', 'README.md': '1.0 KB raw 0.5 KB gzipped met' }).length === 0,
    'a report left at an older size is named, with the words it should quote');
  const read = (f) => { try { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); } catch (e) { return ''; } };
  const stale = quoted(old, { 'docs/page-size.md': read('docs/page-size.md'), 'README.md': read('README.md') });
  ok(stale.length === 0, 'the size report and the README quote the recorded size (' + words(old.rawBytes) + ' raw, ' + words(old.gzipBytes) + ' gzipped). Not found: ' + stale.join('; ') +
    '. After a re-record, put the new sizes in docs/page-size.md (its table of pieces: node scripts/size-report.js --md) and in the README\'s line on page size.');

  const v = compare(now, old);
  const moved = v.over === 0 ? 'the same as recorded' : (v.over > 0 ? kb(v.over) + ' over' : kb(-v.over) + ' under') + ' the recorded ' + kb(old.rawBytes);
  ok(v.ok, rel + ' is ' + kb(now.rawBytes) + ', ' + kb(v.over) + ' over the recorded ' + kb(old.rawBytes) + ': more than the ' + old.allowKB + ' KB allowed. ' +
    'Find what grew. If the growth is on purpose, run node test/size.js --record and say so in the commit message.');
  fails.forEach((f) => console.log('FAIL size: ' + f));
  console.log('Size: ' + rel + ' is ' + kb(now.rawBytes) + ' raw (' + now.rawBytes + ' bytes), ' + kb(now.gzipBytes) + ' gzipped (' + now.gzipBytes + ' bytes; recorded ' + kb(old.gzipBytes) + '); ' +
    moved + ', at most ' + old.allowKB + ' KB over allowed; ' + checks + ' checks: ' + (fails.length ? fails.length + ' failed' : 'all pass'));
  // the target is printed, never a failure (see the top of this file)
  console.log('Size: ' + targetLine(now, typeof old.targetKB === 'number' ? old.targetKB : DEFAULT_TARGET_KB) + ' (the page is ' + kb(now.rawBytes) + '; what it is made of: node scripts/size-report.js)');
  return fails.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { measure: measure, compare: compare, targetLine: targetLine, words: words, quoted: quoted };
