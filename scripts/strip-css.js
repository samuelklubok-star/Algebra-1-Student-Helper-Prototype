/*
 * Takes the comments out of a stylesheet for the built pages (build.js). A small tokenizer, never a regular
 * expression over the whole text: it walks the CSS once and knows when it is inside a quoted string ('…' or "…",
 * with backslash escapes) or an unquoted url(…), where a slash and a star are text, not a comment. Outside those, a
 * comment is dropped; where dropping it would join two words (`a/* x *\/b`), one space takes its place. Lines left
 * with nothing but spaces are dropped, so the page does not grow blank lines. Nothing else changes: test/build.js
 * checks that the stripped stylesheet has the very same tokens as the source, and the same text as an independent
 * plain removal of the comments.
 */
'use strict';

// the tokens of a stylesheet, comments and runs of white space left out (they separate tokens only): strings,
// url(…), and every other run of characters up to a space, a quote or a comment. Used by the stripper and its test.
function tokens(css) {
  const out = [];
  let i = 0, cur = '';
  const flush = () => { if (cur) { out.push(cur); cur = ''; } };
  while (i < css.length) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      flush();
      i = end < 0 ? css.length : end + 2;
      continue;
    }
    if (c === '"' || c === "'") {
      flush();
      let j = i + 1;
      while (j < css.length && css[j] !== c) { if (css[j] === '\\') j++; j++; }
      out.push(css.slice(i, j + 1));
      i = j + 1;
      continue;
    }
    if (c === '(' && /(^|[^\w-])url$/i.test(cur)) {
      // an unquoted url(…): everything up to the closing parenthesis is one token (a quoted one is a string above)
      let j = i + 1;
      while (j < css.length && /\s/.test(css[j])) j++;
      if (css[j] !== '"' && css[j] !== "'") {
        let k = j;
        while (k < css.length && css[k] !== ')') { if (css[k] === '\\') k++; k++; }
        cur += css.slice(i, k + 1);
        flush();
        i = k + 1;
        continue;
      }
    }
    if (/\s/.test(c)) { flush(); i++; continue; }
    cur += c;
    i++;
  }
  flush();
  return out;
}

function strip(css) {
  let out = '', i = 0;
  const word = (ch) => !!ch && !/[\s{};:,>+~()[\]]/.test(ch);
  while (i < css.length) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2), next = end < 0 ? css.length : end + 2;
      if (word(out[out.length - 1]) && word(css[next])) out += ' ';
      i = next;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c) { if (css[j] === '\\') j++; j++; }
      out += css.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === '(' && /(^|[^\w-])url$/i.test(out.slice(-4))) {
      let j = i + 1;
      while (j < css.length && /\s/.test(css[j])) j++;
      if (css[j] !== '"' && css[j] !== "'") {
        let k = j;
        while (k < css.length && css[k] !== ')') { if (css[k] === '\\') k++; k++; }
        out += css.slice(i, k + 1);
        i = k + 1;
        continue;
      }
    }
    out += c;
    i++;
  }
  // lines left with only spaces go; trailing spaces on a line go
  return out.split('\n').map((l) => l.replace(/[ \t]+$/, '')).filter((l) => l.trim() !== '').join('\n') + '\n';
}

module.exports = { strip, tokens };
