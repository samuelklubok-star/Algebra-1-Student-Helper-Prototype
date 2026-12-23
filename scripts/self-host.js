'use strict';
// Self-hosting (trial step 1): the student page with no third party. The pages build.js writes load their fonts from
// Google Fonts and math.js from the jsDelivr CDN, so every page load tells both hosts the student's IP address, a school
// web filter can block either, and a request that hangs leaves the page blank. Here the same page gets the same faces
// and weights from the @fontsource packages (Atkinson Hyperlegible Next and Bricolage Grotesque;
// latin and latin-ext, each a woff2 file) and math.js 15.2.0 from node_modules, either beside the page or inside it:
//   page(html, { fonts: 'fonts/', mathjs: 'math.js' })   the font files and math.js are served next to the page
//   page(html, { inline: true })                         both inside the page (one file that needs nothing else)
// assets() lists the files a page made the first way needs: { 'fonts/<file>.woff2': Buffer, 'math.js': Buffer }.
// Nothing here runs in a browser; build.js and server/index.js call it.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const NM = path.join(ROOT, 'node_modules');

// the faces and weights src/shell.html's Google Fonts <link> asks for (build.js checks the two agree)
// ("Trail", December 2026: Atkinson Hyperlegible Next for words and math, Bricolage Grotesque for headings and names;
// both packages are devDependencies. A face marked `optional` whose package is not installed gets no rule, and the page
// falls back to its size-adjusted device face (the '... Fallback' faces in src/style.css). `italic` lists the weights
// that also have an italic file.)
const FACES = [
  { family: 'Atkinson Hyperlegible Next', pkg: 'atkinson-hyperlegible-next', weights: [400, 600, 700] },
  { family: 'Bricolage Grotesque', pkg: 'bricolage-grotesque', weights: [600, 700] }
];
// a face whose package is installed (an optional one may not be)
function available(f) { return fs.existsSync(path.join(NM, '@fontsource', f.pkg, 'package.json')); }
const SUBSETS = ['latin-ext', 'latin'];   // in the packages' own order: a later rule wins where two ranges overlap

// the Google Fonts address src/shell.html loads, as build.js finds it: the families and weights it names
// (both forms: "Name:wght@400;600" and "Name:ital,opsz,wght@0,7..72,400;1,7..72,400", whose upright weights count)
function googleFaces(href) {
  const out = {};
  String(href).replace(/family=([^&:]+):([a-z,]+)@([0-9.;,]+)/g, (m, fam, axes, vals) => {
    const names = axes.split(','), wi = names.indexOf('wght'), ii = names.indexOf('ital');
    const ws = [];
    vals.split(';').forEach((v) => { const parts = v.split(','); if (ii >= 0 && parts[ii] === '1') return; const w = Number(parts[wi]); if (ws.indexOf(w) < 0) ws.push(w); });
    out[decodeURIComponent(fam).replace(/\+/g, ' ')] = ws;
    return m;
  });
  return out;
}

// one @font-face rule per face, weight and subset, read from the package's own CSS (for its unicode-range)
function rules() {
  const list = [];
  FACES.forEach((f) => {
    if (!available(f)) { if (f.optional) return; throw new Error('self-host: @fontsource/' + f.pkg + ' is not installed: run npm ci'); }
    const styles = f.weights.map((w) => ['normal', w]).concat((f.italic || []).map((w) => ['italic', w]));
    styles.forEach(([style, w]) => {
      const css = fs.readFileSync(path.join(NM, '@fontsource', f.pkg, w + (style === 'italic' ? '-italic' : '') + '.css'), 'utf8');
      SUBSETS.forEach((sub) => {
        const file = f.pkg + '-' + sub + '-' + w + '-' + style + '.woff2';
        const block = css.split('@font-face').find((b) => b.indexOf('/files/' + file) >= 0);
        if (!block) throw new Error('no @font-face for ' + file + ' in @fontsource/' + f.pkg);
        const range = (block.match(/unicode-range:\s*([^;]+);/) || [])[1];
        if (!range) throw new Error('no unicode-range for ' + file);
        list.push({ family: f.family, weight: w, style, file, range: range.trim(), path: path.join(NM, '@fontsource', f.pkg, 'files', file) });
      });
    });
  });
  return list;
}

// the <style> that stands in for the Google Fonts lines: each rule's url is beside the page (base) or a data: URI
function fontCss(opts) {
  opts = opts || {};
  return rules().map((r) => {
    const url = opts.inline ? 'data:font/woff2;base64,' + fs.readFileSync(r.path).toString('base64') : (opts.fonts || 'fonts/') + r.file;
    return "@font-face{font-family:'" + r.family + "';font-style:" + r.style + ";font-display:swap;font-weight:" + r.weight +
      ";src:url(" + url + ") format('woff2');unicode-range:" + r.range + '}';
  }).join('\n') + '\n';
}
function fontStyle(opts) { return '<style>\n' + fontCss(opts) + '</style>'; }

// (step Q10: the sheet of font rules is fetched as a print style and switched on when it has arrived, so a slow or blocked
// font host never holds the page back; the words show in the device's faces until then)
const FONT_LINES = /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n<link rel="stylesheet" media="print" onload="this\.media='all'" href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)">/;
const MATHJS_LINE = /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/mathjs@([0-9.]+)\/lib\/browser\/math\.js"><\/script>/;
const MATHJS_FILE = path.join(NM, 'mathjs', 'lib', 'browser', 'math.js');

function mathjsVersion() { return JSON.parse(fs.readFileSync(path.join(NM, 'mathjs', 'package.json'), 'utf8')).version; }

// the page with its fonts and math.js from no third party; throws when a line is not there exactly once
function page(html, opts) {
  opts = opts || {};
  const f = html.match(FONT_LINES), m = html.match(MATHJS_LINE);
  if (!f || html.split(f[0]).length !== 2) throw new Error('self-host: the Google Fonts lines are not in the page exactly once');
  if (!m || html.split(m[0]).length !== 2) throw new Error('self-host: the math.js <script> line is not in the page exactly once');
  if (m[1] !== mathjsVersion()) throw new Error('self-host: the page loads mathjs ' + m[1] + ', node_modules has ' + mathjsVersion() + ': run npm ci');
  let js = '<script src="' + (opts.mathjs || 'math.js') + '"></script>';
  if (opts.inline) {
    const code = fs.readFileSync(MATHJS_FILE, 'utf8');
    if (/<\/script/i.test(code) || /<!--/.test(code)) throw new Error('self-host: math.js holds text that would end an inline <script>');
    js = '<script>\n' + code + '\n</script>';
  }
  return html.replace(f[0], () => fontStyle(opts)).replace(m[0], () => js);
}

// the files a page made with page(html, { fonts: 'fonts/', mathjs: 'math.js' }) needs beside it
function assets() {
  const out = { 'math.js': fs.readFileSync(MATHJS_FILE) };
  rules().forEach((r) => { out['fonts/' + r.file] = fs.readFileSync(r.path); });
  return out;
}

// The teacher's copy (trial step 1): one file the teacher keeps on her own device, never on the class's host. Its head
// carries <meta name="stepcheck-teacher-page" content="on">: with school mode on (no AI coach, no photo reader) the page
// still offers the teacher view's switch, which shows answers (src/app.js TEACHER_PAGE). Nothing a student can type in an
// address adds the line, so the student page in dist/school/ never has the switch.
const TEACHER_COPY_META = '<meta name="stepcheck-teacher-page" content="on">';
function teacherCopy(html) {
  const m = /<head[^>]*>/i.exec(html);
  if (!m) throw new Error('teacherCopy: no <head>');
  const at = m.index + m[0].length;
  return (html.slice(0, at) + TEACHER_COPY_META + '<meta name="robots" content="noindex">' + html.slice(at))
    .replace(/<title>([^<]*)<\/title>/, (all, title) => '<title>' + title + ' (teacher\u2019s copy)</title>');
}

// the page server/index.js sends, from the page build.js writes: the Google Fonts lines become a <style> of the rules in
// css (dist/school/fonts.css, whose urls are fonts/... beside the page) and the jsDelivr line, or the teacher page's
// StepCheckMathJs address, becomes math.js beside the page. A plain string change: the server needs no font package.
function served(html, css) {
  let out = String(html).replace(FONT_LINES, () => '<style>\n' + css + '</style>').replace(MATHJS_LINE, () => '<script src="math.js"></script>');
  out = out.replace(/"src":"https:\/\/cdn\.jsdelivr\.net\/npm\/mathjs@[0-9.]+\/lib\/browser\/math\.js"/, '"src":"math.js"');
  return out;
}

module.exports = { FACES, SUBSETS, available, googleFaces, rules, fontCss, fontStyle, page, assets, teacherCopy, served, TEACHER_COPY_META, FONT_LINES, MATHJS_LINE };
