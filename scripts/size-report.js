/*
 * What the student page is made of (page size and speed, item 7a).
 * Usage: node scripts/size-report.js [file] [--md]
 *   file   the built page to read (default dist/standalone.html)
 *   --md   print the table as Markdown (for docs/page-size.md)
 *
 * It reads the built page and prints every piece of it, largest first: each module of src/ that is inlined, each piece of
 * data, the styles and the page's own HTML. For each piece: its size in the file ("raw") and its size gzipped on its own
 * (Node's zlib, the default level), which is about what it adds to the download from a web server that compresses. A
 * packed data piece (gzip in base64 text, see scripts/page-data.js) also shows its size unpacked. Then the totals: the
 * whole file raw, and the whole file gzipped (a little less than the sum of the pieces, which share one dictionary).
 *
 * It reads two layouts of the page: the one build.js writes now (modules as StepCheckBoot.add("name", ...), data as
 * StepCheckBoot.data({...})) and the one before it (a <script> per module, data as root.StepCheckX = {...}), so the
 * same command gives the "before" and the "after" table. No dependency; nothing is written.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const ROOT = path.join(__dirname, '..');

const bytes = (text) => Buffer.byteLength(text, 'utf8');
const gz = (text) => zlib.gzipSync(Buffer.from(text, 'utf8')).length;
const kb = (n) => (n / 1024).toFixed(1);

// The pieces of one built page: [{ name, kind: 'code'|'data'|'styles'|'html', text, unpacked (bytes, packed data only) }]
function pieces(html) {
  const out = [];
  let rest = '';       // everything that is not inside a <script> or <style> block, and the tags themselves
  let at = 0;
  const block = /<(script|style)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g;
  // the modules of src/, to name the blocks of the layout before StepCheckBoot: a block holds a file when it holds the
  // file's first line of code
  const srcHeads = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => /\.js$/.test(f)).map((f) => {
    const code = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');
    // the lines that tell one module from another: from "(function (root, factory) {" to the line that names its global
    const m = /\n\(function \((?:root, factory)?\) \{\n/.exec(code);
    if (!m) return { name: f, head: null };
    const from = m.index + 1, to = code.indexOf('\n}(typeof self', from);
    return { name: f, head: to > 0 && to - from < 2000 ? code.slice(from, to) : code.slice(from, from + 200) };
  }).filter((x) => x.head);
  const cssFiles = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => /\.css$/.test(f)).map((f) => ({ name: f, text: fs.readFileSync(path.join(ROOT, 'src', f), 'utf8') }));
  let m;
  let unnamed = 0;
  while ((m = block.exec(html))) {
    rest += html.slice(at, m.index) + m[0].slice(0, m[0].indexOf('>') + 1) + '</' + m[1] + '>';
    at = m.index + m[0].length;
    let body = m[2];
    if (m[1] === 'style') {
      // the style sheets as they are in src/, when they are there unchanged; whatever is left over is counted with them
      for (const c of cssFiles) {
        const i = body.indexOf(c.text);
        if (i >= 0) { out.push({ name: c.name, kind: 'styles', text: c.text }); body = body.slice(0, i) + body.slice(i + c.text.length); }
      }
      if (body.trim()) out.push({ name: 'styles (other)', kind: 'styles', text: body });
      continue;
    }
    if (!body.trim()) { rest += body; continue; }   // <script src=...>: math.js is not part of the file
    // packed data: StepCheckBoot.data({ "name": "base64", ... });
    const packed = /StepCheckBoot\.data\((\{[\s\S]*?\})\);/.exec(body);
    if (packed) {
      const blobs = JSON.parse(packed[1]);
      Object.keys(blobs).forEach((k) => out.push({ name: k + ' (packed)', kind: 'data', text: JSON.stringify(blobs[k]), unpacked: zlib.gunzipSync(Buffer.from(blobs[k], 'base64')).length }));
      body = body.replace(packed[0], '');
    }
    // plain data, the layout before: (function (root) { root.StepCheckX = <json>; root.StepCheckY = <json>; }(...));
    const plain = /\(function \(root\) \{ (root\.StepCheck\w+ = [\s\S]*?); \}\(typeof self !== 'undefined' \? self : this\)\);/g;
    body = body.replace(plain, (whole, inner) => {
      const parts = inner.split(/(?:^|; )root\.(StepCheck\w+) = /).slice(1);
      if (parts.length < 2 || parts.some((p, i) => i % 2 === 1 && !/^[\[{"]/.test(p))) return whole;   // code, not data: leave it
      for (let i = 0; i < parts.length; i += 2) out.push({ name: parts[i], kind: 'data', text: 'root.' + parts[i] + ' = ' + parts[i + 1] + '; ' });
      return '';
    });
    if (!body.trim()) continue;
    const added = /^\s*StepCheckBoot\.add\("([^"]+)"/.exec(body);
    let name = added ? added[1] : null;
    if (!name && /root\.StepCheckBoot = factory/.test(body)) name = 'boot.js';
    if (!name) { const hit = srcHeads.filter((h) => body.includes(h.head)); if (hit.length === 1) name = hit[0].name; }
    if (!name) name = /^\s*StepCheckBoot\.start\(\);\s*$/.test(body) ? 'start (one line)' : 'script ' + (++unnamed);
    out.push({ name: name, kind: 'code', text: body });
  }
  rest += html.slice(at);
  out.push({ name: 'the page\'s own HTML (frame, tags)', kind: 'html', text: rest });
  return out;
}

function report(file) {
  const html = fs.readFileSync(file, 'utf8');
  const list = pieces(html).map((p) => ({ name: p.name, kind: p.kind, raw: bytes(p.text), gzip: gz(p.text), unpacked: p.unpacked || 0 }));
  list.sort((a, b) => b.raw - a.raw);
  const total = { raw: bytes(html), gzip: zlib.gzipSync(Buffer.from(html, 'utf8')).length };
  const kinds = {};
  list.forEach((p) => { const k = kinds[p.kind] || (kinds[p.kind] = { raw: 0, gzip: 0, n: 0 }); k.raw += p.raw; k.gzip += p.gzip; k.n++; });
  return { file: file, list: list, total: total, kinds: kinds, counted: list.reduce((n, p) => n + p.raw, 0) };
}

function print(r, md) {
  const L = [];
  const rel = path.relative(ROOT, r.file) || r.file;
  const row = (cells) => (md ? '| ' + cells.join(' | ') + ' |' : cells[0].padEnd(44) + cells[1].padEnd(8) + cells.slice(2).map((c) => String(c).padStart(12)).join(''));
  L.push((md ? '' : 'Size report: ') + rel + (md ? '' : ' (KB = 1024 bytes)'));
  if (md) { L.push(''); L.push(row(['Piece', 'Kind', 'In the file (KB)', 'Gzipped alone (KB)', 'Unpacked (KB)', 'Share of the file'])); L.push('|---|---|---:|---:|---:|---:|'); }
  else L.push(row(['piece', 'kind', 'raw KB', 'gzipped KB', 'unpacked KB', 'share']));
  r.list.forEach((p) => L.push(row([p.name, p.kind, kb(p.raw), kb(p.gzip), p.unpacked ? kb(p.unpacked) : (md ? '' : '-'), (100 * p.raw / r.total.raw).toFixed(1) + '%'])));
  L.push('');
  ['code', 'data', 'styles', 'html'].filter((k) => r.kinds[k]).forEach((k) => L.push((md ? '- ' : '') + k + ': ' + kb(r.kinds[k].raw) + ' KB in the file in ' + r.kinds[k].n + ' piece' + (r.kinds[k].n === 1 ? '' : 's') +
    ' (' + (100 * r.kinds[k].raw / r.total.raw).toFixed(1) + '%), ' + kb(r.kinds[k].gzip) + ' KB gzipped piece by piece'));
  L.push((md ? '- ' : '') + 'total: ' + kb(r.total.raw) + ' KB raw (' + r.total.raw + ' bytes), ' + kb(r.total.gzip) + ' KB gzipped as one file (' + r.total.gzip + ' bytes)');
  if (r.counted !== r.total.raw) L.push((md ? '- ' : '') + 'not counted in a piece: ' + (r.total.raw - r.counted) + ' bytes');
  return L.join('\n');
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const file = path.resolve(args.find((a) => !/^--/.test(a)) || path.join(ROOT, 'dist', 'standalone.html'));
  if (!fs.existsSync(file)) { console.error('size-report: ' + file + ' is missing. Run npm run build first.'); process.exitCode = 2; } else console.log(print(report(file), args.indexOf('--md') >= 0));
}
module.exports = { pieces: pieces, report: report, print: print };
