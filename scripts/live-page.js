#!/usr/bin/env node
/*
 * The page to publish at the live link: dist/algebra-step-checker.html with the outer HTML around it.
 *
 * The build leaves the outer HTML out (build.js: "the host adds <html>, <head>, <body>"), and the tool that publishes the
 * live page serves the file exactly as it is given. So the wrapper goes on here: the doctype, the character set, the
 * viewport (with the safe areas of a phone with rounded corners), and the few base styles the older tool added.
 *
 *   node scripts/live-page.js <where to write it, a file outside the repository>
 *
 * Node only, nothing sent or published. Check that exact file at 390 px in English and Spanish before it goes up
 * (docs/handoff.md, "How the live page is published"). Tested by test/build.js.
 */
'use strict';
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'dist', 'algebra-step-checker.html');
const HEAD = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}' +
  'html{scroll-padding-top:env(safe-area-inset-top,0px)}' +
  'body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}' +
  'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n';
const TAIL = '\n</body></html>\n';

// the built page with the wrapper around it; throws when the page has one already, or does not start as the build writes it
function wrap(page) {
  const s = String(page);
  if (!s.startsWith('<meta name="referrer"')) throw new Error('not the page build.js writes: it should start with its referrer line');
  if (/<!doctype/i.test(s.slice(0, 2000))) throw new Error('this page has its outer HTML already');
  return HEAD + s + TAIL;
}

if (require.main === module) {
  const out = process.argv[2] ? path.resolve(process.argv[2]) : null;
  if (!out) { console.error('Say where to write it: node scripts/live-page.js <file>'); process.exit(1); }
  if (!path.relative(path.join(__dirname, '..'), out).startsWith('..')) { console.error('Write it outside the repository: it is a copy to publish, not a file to commit.'); process.exit(1); }
  const page = wrap(fs.readFileSync(SRC, 'utf8'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page);
  console.log('wrote ' + out + ' (' + (Buffer.byteLength(page) / 1024).toFixed(1) + ' KB)');
}
module.exports = { wrap, HEAD, TAIL };
