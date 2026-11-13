/*
 * Takes the comments out of the page's own code at build time (build.js), so the student page is smaller. No dependency.
 * Usage (build.js, test/build.js):
 *   const strip = require('./scripts/strip-comments.js');
 *   const out = strip.safeStripAll([code, ...]);   // [{ code, stripped: true|false, why, saved }] : never a changed program
 *
 * How it stays safe. Finding comments in JavaScript by hand is easy to get wrong: "//" inside a string, a URL, a regular
 * expression such as /\/\*x/ or template text is not a comment. So this file does not trust its own reader:
 *  1. `spans(code)` reads the code token by token (strings, template text with ${ }, regular expressions, comments) and
 *     lists the comments it found.
 *  2. `blank(code, spans)` writes a copy with every character of those comments turned into a space: the same length,
 *     every other character in the same place.
 *  3. `samePrograms(codes, blanked)` asks V8 (the JavaScript engine Node and Chrome share) to compile both copies in
 *     full, every function, and compares what it compiled byte for byte: the instructions, every string, every regular expression,
 *     every piece of template text, every position. If the reader took anything that was not a comment (part of a string,
 *     of a regular expression, of template text, or code), the two differ, and `safeStrip` gives the code back untouched.
 *  4. Only then `squeeze(code, spans)` drops what was blanked: a line that held only comments goes, the blanks in front
 *     of a comment at the end of a line go, a comment between two pieces of code on one line becomes one space. A line
 *     break is never taken from between two pieces of code, so where a statement ends cannot change. The result must
 *     be the blanked copy with only blanks and line breaks taken away, and must compile, or the file stays as it was.
 * So a mistake in the reader costs bytes (a file stays as it was), never a changed program. test/build.js checks the hard
 * cases and that step 3 notices a changed string, regular expression and template text in the real source files.
 *
 * What changes for a reader of the built page: the code has no comments (the source in src/ keeps them all), and a
 * function turned into text (fn.toString()) has none either; the page's code never does that.
 */
'use strict';
const vm = require('vm');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

// a regular expression may start after these words (after any other word or a number, "/" divides)
const REGEX_AFTER_WORD = { 'return': 1, 'typeof': 1, 'instanceof': 1, 'in': 1, 'of': 1, 'new': 1, 'delete': 1, 'void': 1, 'throw': 1, 'case': 1, 'do': 1, 'else': 1, 'yield': 1, 'await': 1 };
const ID_START = /[A-Za-z_$\u0080-\uffff]/;
const ID_PART = /[A-Za-z0-9_$\u0080-\uffff]/;

// The comments of `code` as [start, end) pairs (the line break after a // comment is not part of it).
// Throws on code it cannot read to the end (a string or a comment that never closes): the caller leaves the file alone.
function spans(code) {
  const out = [];
  const n = code.length;
  let i = 0;
  let regexOk = true;        // would a "/" here start a regular expression (true) or divide (false)?
  const stack = [];          // one entry per open template text's ${ : the count of { still open inside it
  let depth = 0;             // { open inside the current ${ }
  function fail(what, at) { throw new Error('strip-comments: ' + what + ' at ' + at); }
  function readString(q) {
    i++;
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === q) { i++; return; }
      if (c === '\n') fail('a string that does not close on its line', i);
      i++;
    }
    fail('a string that never closes', n);
  }
  // template text from just after ` or } up to the closing ` (returns false) or the next ${ (returns true)
  function readTemplateText() {
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { i++; return false; }
      if (c === '$' && code[i + 1] === '{') { i += 2; return true; }
      i++;
    }
    fail('template text that never closes', n);
  }
  function readRegex() {
    i++;
    let inClass = false;
    while (i < n) {
      const c = code[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '\n') fail('a regular expression that does not close on its line', i);
      if (inClass) { if (c === ']') inClass = false; }
      else if (c === '[') inClass = true;
      else if (c === '/') { i++; while (i < n && ID_PART.test(code[i])) i++; return; }
      i++;
    }
    fail('a regular expression that never closes', n);
  }
  while (i < n) {
    const c = code[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; continue; }
    if (c === '/' && code[i + 1] === '/') {
      const s = i;
      while (i < n && code[i] !== '\n' && code[i] !== '\r' && code[i] !== '\u2028' && code[i] !== '\u2029') i++;
      out.push([s, i]);
      continue;
    }
    if (c === '/' && code[i + 1] === '*') {
      const e = code.indexOf('*/', i + 2);
      if (e < 0) fail('a comment that never closes', i);
      out.push([i, e + 2]);
      i = e + 2;
      continue;
    }
    if (c === '"' || c === '\'') { readString(c); regexOk = false; continue; }
    if (c === '`') {
      i++;
      if (readTemplateText()) { stack.push(depth); depth = 0; regexOk = true; } else regexOk = false;
      continue;
    }
    if (c === '/') {
      if (regexOk) { readRegex(); regexOk = false; } else { i++; if (code[i] === '=') i++; regexOk = true; }
      continue;
    }
    if (c === '{') { depth++; i++; regexOk = true; continue; }
    if (c === '}') {
      if (stack.length && depth === 0) {   // the } that closes a ${ : back in template text
        i++;
        if (readTemplateText()) { regexOk = true; } else { depth = stack.pop(); regexOk = false; }
        continue;
      }
      depth--; i++; regexOk = true;   // after a block a "/" starts a regular expression (after an object it would divide: rare, and step 3 catches a miss)
      continue;
    }
    if (ID_START.test(c)) {
      const s = i;
      while (i < n && ID_PART.test(code[i])) i++;
      regexOk = Object.prototype.hasOwnProperty.call(REGEX_AFTER_WORD, code.slice(s, i));
      continue;
    }
    if (c >= '0' && c <= '9') {
      while (i < n && /[0-9A-Za-z_.]/.test(code[i])) i++;
      regexOk = false;
      continue;
    }
    if (c === ')' || c === ']') { i++; regexOk = false; continue; }
    if ((c === '+' && code[i + 1] === '+') || (c === '-' && code[i + 1] === '-')) { i += 2; continue; }   // x++ / y divides, ++ /re/ does not happen: keep what was
    i++;
    regexOk = true;   // every other sign: ( , = : [ ! & | ? ; + - * % < > ~ ^ .
  }
  if (stack.length) fail('template text that never closes', n);
  return out;
}

// The same code with every comment character turned into a space (line breaks stay): same length, same positions.
function blank(code, list) {
  let out = '';
  let at = 0;
  for (const [s, e] of list) {
    out += code.slice(at, s) + code.slice(s, e).replace(/[^\n\r\u2028\u2029]/g, ' ');
    at = e;
  }
  return out + code.slice(at);
}

// What V8 compiled for each source, every function included (--no-lazy), as one fingerprint per source: a hash of the
// instructions with their strings, regular expressions, template text and positions. V8 numbers scripts and functions
// as it goes and salts its string hashes per run, so the sources are compiled in a fresh Node of their own with a fixed
// salt: two lists of sources then give the same fingerprints exactly when V8 read the same programs at the same places.
// A source that does not compile gives 'error: ...'.
function fingerprints(sources) {
  const r = spawnSync(process.execPath, ['--no-lazy', '--hash-seed=1', __filename, '--fingerprint'], { input: JSON.stringify(sources), maxBuffer: 1 << 26, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('strip-comments: the compile check did not run: ' + (r.stderr || r.error || 'status ' + r.status));
  return JSON.parse(r.stdout);
}
// For each pair (code, the same code with its comments blanked): did V8 compile the same program? One wrong pair shifts
// V8's numbering for the pairs after it, so the check runs again with that pair taken out until the rest agree.
function samePrograms(originals, blanked) {
  const ok = originals.map((a, i) => a.length === blanked[i].length);
  const want = fingerprints(originals);
  for (let round = 0; round <= originals.length; round++) {
    const got = fingerprints(originals.map((a, i) => (ok[i] ? blanked[i] : a)));
    const bad = got.findIndex((g, i) => ok[i] && (g !== want[i] || /^error/.test(g)));
    if (bad < 0) return ok;
    ok[bad] = false;
  }
  return ok.map(() => false);
}
function sameProgram(a, b) { return samePrograms([a], [b])[0]; }

// The code without the blanked comments. Only ever called once step 3 has shown the spans are comments.
function squeeze(code, list) {
  const blanked = blank(code, list);
  const a = code.split('\n');
  const b = blanked.split('\n');
  // which characters of each line were comment characters
  const touched = [];
  let pos = 0;
  let k = 0;
  for (let ln = 0; ln < a.length; ln++) {
    const start = pos, end = pos + a[ln].length;
    const parts = [];
    while (k < list.length && list[k][1] <= start) k++;
    for (let j = k; j < list.length && list[j][0] < end; j++) parts.push([Math.max(list[j][0], start) - start, Math.min(list[j][1], end) - start]);
    touched.push(parts);
    pos = end + 1;
  }
  const out = [];
  for (let ln = 0; ln < a.length; ln++) {
    const parts = touched[ln];
    if (!parts.length) { out.push(a[ln]); continue; }
    if (!/\S/.test(b[ln])) continue;                      // only comments (and blanks) on this line: the line goes
    let line = '';
    let at = 0;
    for (const [s, e] of parts) {
      line += b[ln].slice(at, s);
      const restHasCode = /\S/.test(b[ln].slice(e));
      if (restHasCode) line += (/\s$/.test(line) || /^\s/.test(b[ln].slice(e)) || !line.length) ? '' : ' ';   // one space where a comment sat between code
      else line = line.replace(/[ \t]+$/, '');            // the comment ended the line: the blanks in front of it go too
      at = e;
    }
    out.push(line + b[ln].slice(at));
  }
  return out.join('\n');
}

// The safe way in, for a list of sources: each one without its comments, or as it was when anything at all is in doubt.
// Returns [{ code, stripped, why, saved }] in the same order.
function safeStripAll(codes) {
  const lists = codes.map((code) => { try { return spans(code); } catch (e) { return e; } });
  const blanked = codes.map((code, i) => (Array.isArray(lists[i]) ? blank(code, lists[i]) : code));
  let same;
  try { same = samePrograms(codes, blanked); } catch (e) { return codes.map((code) => ({ code: code, stripped: false, why: e.message, saved: 0 })); }   // no check, no stripping
  return codes.map((code, i) => {
    if (!Array.isArray(lists[i])) return { code: code, stripped: false, why: lists[i].message, saved: 0 };
    if (!same[i]) return { code: code, stripped: false, why: 'V8 compiled a different program with the comments blanked, so something that is not a comment was taken', saved: 0 };
    const small = squeeze(code, lists[i]);
    // dropping the blanked comments may only ever take blanks and line breaks away
    if (small.replace(/\s+/g, '') !== blanked[i].replace(/\s+/g, '')) return { code: code, stripped: false, why: 'dropping the blanked comments changed more than blanks', saved: 0 };
    try { new vm.Script(small, { filename: 'page.js' }); } catch (e) { return { code: code, stripped: false, why: 'the code without its comments does not compile: ' + e.message, saved: 0 }; }
    return { code: small, stripped: true, why: '', saved: Buffer.byteLength(code, 'utf8') - Buffer.byteLength(small, 'utf8') };
  });
}
function safeStrip(code) { return safeStripAll([code])[0]; }

// the fresh Node of `fingerprints`: sources in on stdin (a JSON list), fingerprints out
if (require.main === module && process.argv[2] === '--fingerprint') {
  const sources = JSON.parse(require('fs').readFileSync(0, 'utf8'));
  process.stdout.write(JSON.stringify(sources.map((code) => {
    try { return crypto.createHash('sha256').update(new vm.Script(code, { filename: 'page.js' }).createCachedData()).digest('hex'); } catch (e) { return 'error: ' + e.message; }
  })));
}

module.exports = { spans: spans, blank: blank, squeeze: squeeze, fingerprints: fingerprints, samePrograms: samePrograms, sameProgram: sameProgram, safeStripAll: safeStripAll, safeStrip: safeStrip };
