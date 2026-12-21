'use strict';
// Trial step 1, no third party (scripts/self-host.js, build.js, server/index.js): the static-host folder dist/school/,
// the teacher's copy dist/school-teacher.html and the pages the server sends load their fonts and math.js from the host
// itself (or from inside the file), never from Google Fonts or the jsDelivr CDN. Run after npm run build.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SH = require('../scripts/self-host.js');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
let pass = 0, fail = 0;
function ok(cond, label, extra) {
  if (cond) pass++; else { fail++; console.log('FAIL ' + label + (extra ? '  -- ' + extra : '')); }
}
const read = (f) => fs.readFileSync(path.join(DIST, f), 'utf8');
const teacherHtml = () => read('teacher.html');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

// every address a page loads from outside itself: a <script src>, a <link href> (stylesheet or preconnect), a CSS url(),
// an @import; links a person clicks (<a href>) are not loads
function loads(html) {
  const out = [];
  html.replace(/<script\b[^>]*\bsrc="([^"]+)"/gi, (m, u) => { out.push(u); return m; });
  html.replace(/<link\b[^>]*\bhref="([^"]+)"/gi, (m, u) => { out.push(u); return m; });
  // CSS: only inside <style> blocks (math.js and the page's own code hold the letters "url(" in strings)
  (html.match(/<style\b[^>]*>[\s\S]*?<\/style>/gi) || []).forEach((block) => {
    block.replace(/url\(\s*['"]?([^'")]+)/gi, (m, u) => { if (!/^data:/.test(u)) out.push(u); return m; });
    block.replace(/@import\s+['"]([^'"]+)/gi, (m, u) => { out.push(u); return m; });
  });
  return out;
}
const outside = (list) => list.filter((u) => /^(https?:)?\/\//i.test(u));

// 1. the faces: the same families and weights as the Google Fonts line of src/shell.html, every file in its package
const shell = fs.readFileSync(path.join(ROOT, 'src', 'shell.html'), 'utf8');
const want = SH.googleFaces((shell.match(SH.FONT_LINES) || [])[1] || '');
ok(Object.keys(want).length === SH.FACES.length && SH.FACES.every((f) => String(want[f.family]) === String(f.weights)), 'faces: the same families and weights as src/shell.html', JSON.stringify(want));
const rules = SH.rules();
// (an optional face whose package is not installed, Literata until the owner adds @fontsource/literata, has no rule: the
// page falls back to its size-adjusted device face)
ok(rules.length === SH.FACES.filter(SH.available).reduce((n, f) => n + f.weights.length + (f.italic || []).length, 0) * SH.SUBSETS.length, 'faces: one rule per installed face, weight, style and subset', String(rules.length));
ok(SH.FACES.every((f) => SH.available(f) || f.optional), 'faces: every face that is not optional has its package installed');
ok(rules.every((r) => fs.existsSync(r.path) && /^U\+[0-9A-F]/.test(r.range)), 'faces: every file is in its package, every rule has its unicode-range');
ok(rules.some((r) => /U\+0000-00FF/.test(r.range)), 'faces: the latin subset covers U+0000-00FF (Spanish letters, ¿ ¡)');

// 2. page(): the Google Fonts lines and the CDN line are gone, in both forms
const standalone = read('standalone.html');
ok(outside(loads(standalone)).some((u) => /fonts\.googleapis\.com/.test(u)) && outside(loads(standalone)).some((u) => /cdn\.jsdelivr\.net/.test(u)), 'the built standalone still loads Google Fonts and jsDelivr (so the checks below mean something)');
const beside = SH.page(standalone, { fonts: 'fonts/', mathjs: 'math.js' });
ok(outside(loads(beside)).length === 0, 'page(beside): loads nothing from another host', outside(loads(beside)).join(' '));
ok(beside.indexOf('<script src="math.js"></script>') >= 0 && /url\(fonts\/atkinson-hyperlegible-next-latin-400-normal\.woff2\)/.test(beside), 'page(beside): math.js and the fonts beside the page');
const inline = SH.page(standalone, { inline: true });
ok(loads(inline).length === 0, 'page(inline): loads nothing at all', loads(inline).slice(0, 3).join(' '));
ok((inline.match(/data:font\/woff2;base64,/g) || []).length === rules.length, 'page(inline): every font rule inside the page');
let threw = '';
try { SH.page('<html></html>'); } catch (e) { threw = e.message; }
ok(/Google Fonts/.test(threw), 'page(): a page without the lines is refused, never sent half done', threw);

// 3. dist/school/: index.html, math.js, the fonts, fonts.css, nothing else
const school = path.join(DIST, 'school');
const files = [];
(function walk(d, pre) { fs.readdirSync(d).forEach((f) => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p, pre + f + '/'); else files.push(pre + f); }); }(school, ''));
const assets = SH.assets();
const expected = ['index.html', 'fonts.css'].concat(Object.keys(assets)).sort();
ok(JSON.stringify(files.sort()) === JSON.stringify(expected), 'dist/school/ holds only its page, math.js, fonts.css and the font files', files.join(', '));
ok(Object.keys(assets).every((f) => sha(fs.readFileSync(path.join(school, f))) === sha(assets[f])), 'dist/school/: math.js and every font file are the packages\' own bytes');
const mathPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', 'mathjs', 'package.json'), 'utf8')).version;
const pinned = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).dependencies.mathjs;
ok(mathPkg === pinned && mathPkg === '15.2.0', 'math.js beside the page is the pinned 15.2.0', mathPkg + ' ' + pinned);
const index = read('school/index.html');
ok(outside(loads(index)).length === 0, 'dist/school/index.html loads nothing from another host', outside(loads(index)).join(' '));
ok(/<meta name="stepcheck-school" content="on">/.test(index) && index.indexOf(SH.TEACHER_COPY_META) < 0, 'dist/school/index.html: school mode on, no teacher copy line');
ok(index === require('../server/index.js').schoolHtml(SH.page(standalone, { fonts: 'fonts/', mathjs: 'math.js' })), 'dist/school/index.html is the built standalone, self-hosted, in school mode (up to date)');
ok(read('school/fonts.css') === SH.fontCss({ fonts: 'fonts/' }), 'dist/school/fonts.css is the rules with urls beside the page (up to date)');

// 4. the teacher's copy: one file, nothing loaded, school mode and the teacher-copy line
const copy = read('school-teacher.html');
ok(loads(copy).length === 0, 'dist/school-teacher.html loads nothing at all (fonts and math.js inside)', loads(copy).slice(0, 3).join(' '));
ok(/<meta name="stepcheck-school" content="on">/.test(copy) && copy.indexOf(SH.TEACHER_COPY_META) >= 0 && /<meta name="robots" content="noindex">/.test(copy), 'dist/school-teacher.html: school mode, the teacher-copy line and noindex');
ok(copy === SH.teacherCopy(require('../server/index.js').schoolHtml(SH.page(standalone, { inline: true }))), 'dist/school-teacher.html is up to date');
ok([standalone, read('full.html'), read('algebra-step-checker.html'), index, teacherHtml()].every((h) => h.indexOf(SH.TEACHER_COPY_META) < 0), 'no other page carries the teacher-copy line');

// 5. served(): the server's pages
const css = read('school/fonts.css');
const sentPage = SH.served(standalone, css);
ok(outside(loads(sentPage)).length === 0 && sentPage.indexOf('<script src="math.js"></script>') >= 0, 'served(standalone): no outside load, math.js from the server', outside(loads(sentPage)).join(' '));
const teacher = read('teacher.html');
ok(/"src":"https:\/\/cdn\.jsdelivr\.net\/npm\/mathjs@15\.2\.0\/lib\/browser\/math\.js"/.test(teacher), 'the built teacher page names the CDN for its worksheet engine (so the next check means something)');
const sentTeacher = SH.served(teacher, css);
ok(outside(loads(sentTeacher)).length === 0 && sentTeacher.indexOf('"src":"math.js"') >= 0 && sentTeacher.indexOf('cdn.jsdelivr.net') < 0, 'served(teacher): no outside load, the worksheet engine\'s math.js from the server');
ok(/"integrity":"sha384-[A-Za-z0-9+/=]+"/.test(sentTeacher), 'served(teacher): the SRI hash stays (the same file)');

console.log('Self-hosting: ' + pass + '/' + (pass + fail) + ' checks; ' + rules.length + ' font files, ' + (fs.statSync(path.join(school, 'math.js')).size / 1024).toFixed(0) + ' KB of math.js beside the page');
process.exit(fail ? 1 : 0);
