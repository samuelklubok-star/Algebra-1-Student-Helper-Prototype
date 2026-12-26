/*
 * The design tokens (Friendly look, step 1; docs/design-system.md). Parses the token blocks out of src/style.css,
 * src/pictures.css and src/tree-explorer.css (light, the dark media block, the dark attribute block, each accent in light
 * and dark, prefers-contrast: more, prefers-reduced-motion) through scripts/design-tokens.js and checks, with WCAG
 * relative-luminance math:
 *  - every text pair the doc lists at 4.5:1 and every border / icon pair at 3:1, in all ten accent x theme combinations;
 *    under prefers-contrast: more the softer inks at 7:1 and the hairline at 3:1 (the winter looks, step B, add no
 *    combination of their own: they change none of these tokens);
 *  - an accent block changes only --pen, --pen-ink, --pen-soft (and --focus); the dark media and dark attribute blocks
 *    are the same, file by file and accent by accent;
 *  - "look again" (--warn) is at least 30 degrees of hue from the coral (--celebrate), in HSL and in OKLCH, light and dark;
 *  - a winter look (data-season) sets its four --season-* picture colors and nothing else: 3:1 on the desk, 30 degrees of
 *    hue from "look again" and "you are here", apart from the status colors in every simulated vision, and the words on
 *    the desk keep 4.5:1 where its snow whitens it;
 *  - region colors (strong) and tile kinds (faces and edges) stay apart (CIEDE2000) with typical color vision and simulated
 *    protanopia, deuteranopia and tritanopia (Machado 2009, severity 1); region and tile contrast;
 *  - no hex / rgb / hsl color literal in the three stylesheets outside a custom property declaration;
 *  - the type, space, radius and motion tokens; reduced motion zeroes every duration; the faces (step 2), the text
 *    sizes (data-text="large" / "xl" scale the root), no px font size outside the SVG pictures;
 *  - docs/design-system.md's generated part is up to date (`node scripts/design-tokens.js --md` rewrites it).
 * Prints the table it checks. In `npm test`.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const K = require('../scripts/design-tokens.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const f2 = (x) => (isFinite(x) ? x.toFixed(2) : 'n/a');

// ------------------------------------------------------------------ the math itself
ok(Math.abs(K.contrast('#000000', '#ffffff') - 21) < 1e-9 && Math.abs(K.contrast('#777777', '#777777') - 1) < 1e-9, 'math: black on white is 21:1, a color on itself 1:1');
ok(Math.abs(K.contrast('#767676', '#ffffff') - 4.54) < 0.01, 'math: #767676 on white is 4.54:1 (the usual reference)');
ok(K.de2000('#336699', '#336699') === 0 && K.de2000('#000000', '#ffffff') > 99, 'math: CIEDE2000 is 0 for one color and about 100 for black and white');
ok(K.VISION.every((v) => K.simulate('#ffffff', v) === '#ffffff' && K.simulate('#000000', v) === '#000000'), 'math: the color vision simulations keep black and white');
ok(K.de2000(K.simulate('#ff0000', 'deuteranopia'), K.simulate('#00a000', 'deuteranopia')) < K.de2000('#ff0000', '#00a000') / 3, 'math: red and green come close together under simulated deuteranopia');
ok(Math.round(K.hslHue('#ff0000')) === 0 && Math.round(K.hslHue('#00ff00')) === 120 && K.hueDiff(350, 10) === 20, 'math: HSL hue and hue difference');

// ------------------------------------------------------------------ the blocks are there
const T = K.load();
const need = ['light', 'darkMedia', 'darkAttr', 'more-light', 'more-darkMedia', 'more-darkAttr', 'reduce'];
K.ACCENTS.filter((a) => a !== 'teal').forEach((a) => ['light', 'darkMedia', 'darkAttr'].forEach((m) => need.push('accent-' + a + '-' + m)));
K.SEASONS.forEach((s) => ['light', 'darkMedia', 'darkAttr'].forEach((m) => need.push('season-' + s + '-' + m)));
need.forEach((k) => ok(!!T.merged[k], 'blocks: the ' + k + ' token block is there'));
ok(!Object.keys(T.merged).some((k) => /^accent-teal/.test(k)), 'blocks: teal is the default, with no block of its own');
K.darkPairs(T).forEach((d) => ok(d.same, 'blocks: ' + d.file + ' ' + d.block + ': the dark media block and the [data-theme="dark"] block hold the same values in the same order'));
ok(K.darkPairs(T).length >= 8, 'blocks: the dark pairs were found (' + K.darkPairs(T).length + ')');
// an accent changes only the pen ("Trail": the pen colours the student's own lines; the focus ring is the fixed pink of position)
Object.keys(T.merged).filter((k) => /^accent-/.test(k)).forEach((k) => {
  const names = T.merged[k].order;
  ok(names.every((n) => ['pen', 'pen-ink', 'pen-soft'].indexOf(n) >= 0) && ['pen', 'pen-ink', 'pen-soft'].every((n) => names.indexOf(n) >= 0), 'accents: ' + k + ' sets --pen, --pen-ink and --pen-soft and nothing else (' + names.join(', ') + ')');
});
['src/pictures.css', 'src/tree-explorer.css'].forEach((f) => ok(!Object.keys(T.perFile[f]).some((k) => /^accent-/.test(k)), 'accents: ' + f + ' has no accent block (picture and region colors never change with the accent)'));
// every token the doc lists resolves to a color in every theme and accent
K.ROLES.forEach(([n]) => ['light', 'dark'].forEach((mode) => K.ACCENTS.forEach((a) => {
  const v = K.theme(T, mode, a)[n];
  if (!K.isHex(v)) ok(false, 'tokens: --' + n + ' is a 6-digit color in ' + mode + ' / ' + a + ' (got ' + v + ')');
})));
ok(K.ACCENTS.every((a) => ['light', 'dark'].every((m) => { const t = K.theme(T, m, a); return t.focus === t.here && t.focus !== t.pen && t.focus !== t.go; })), 'tokens: --focus is --here (the pink of position) in every accent and theme, never the pen or the go violet');
// the Display panel's dots (step 5): each accent's dot is that accent's own pen, in light and in dark
ok(K.ACCENTS.every((a) => ['light', 'dark'].every((m) => K.theme(T, m, 'teal')['swatch-' + a] === K.theme(T, m, a).pen)), 'tokens: --swatch-<accent> is that accent\'s --pen in light and dark (the dot shows the color it gives)');
// status, mark, celebrate, region and tile colors are the same in every accent
const fixed = Object.keys(K.theme(T, 'light', 'teal')).filter((n) => ['pen', 'pen-ink', 'pen-soft'].indexOf(n) < 0);
ok(K.ACCENTS.every((a) => ['light', 'dark'].every((m) => { const t = K.theme(T, m, a), base = K.theme(T, m, 'teal'); return fixed.every((n) => t[n] === base[n]); })), 'accents: every other token (' + fixed.length + ') is the same in every accent');

// ------------------------------------------------------------------ contrast
const rows = K.pairRows(T);
const head = ['kind', 'pair', 'needs'].concat(['light', 'dark'].reduce((a, m) => a.concat(K.ACCENTS.map((x) => m[0].toUpperCase() + ':' + x)), []));
console.log('Token contrast (WCAG 2), every accent x theme:');
console.log(head.map((h, i) => (i === 1 ? h.padEnd(26) : h.padEnd(i < 3 ? 6 : 9))).join(''));
rows.forEach((r) => {
  console.log([r.group.padEnd(6), ('--' + r.fg + ' on --' + r.bg).padEnd(26), (r.min + ':1').padEnd(6)].concat(r.cells.map((c) => (f2(c.ratio) + (c.ratio >= r.min ? '' : '!')).padEnd(9))).join(''));
  r.cells.forEach((c) => ok(c.ratio >= r.min, 'contrast (' + r.group + '): --' + r.fg + ' on --' + r.bg + ' in ' + c.mode + ' / ' + c.accent + ' is ' + f2(c.ratio) + ':1, needs ' + r.min + ':1 (' + c.a + ' on ' + c.b + ')'));
});
ok(rows.filter((r) => r.group === 'text').length >= 70 && rows.filter((r) => r.group === 'ui').length >= 25, 'contrast: the doc\'s pairs were all checked (' + rows.length + ')');

// ------------------------------------------------------------------ look again vs coral
K.hues(T).forEach((h) => {
  console.log('Hue, ' + h.mode + ': --warn ' + h.warn + ' vs --celebrate ' + h.celebrate + ': ' + h.hsl.toFixed(1) + '° apart in HSL, ' + h.oklch.toFixed(1) + '° in OKLCH');
  ok(h.hsl >= 30 && h.oklch >= 30, 'hue, ' + h.mode + ': "look again" is at least 30° from the coral (' + h.hsl.toFixed(1) + '° HSL, ' + h.oklch.toFixed(1) + '° OKLCH)');
});

// ------------------------------------------------------------------ the winter looks (step B)
{
  const css = T.files['src/style.css'];
  const keys = Object.keys(T.merged).filter((k) => /^season-/.test(k));
  ok(keys.length === K.SEASONS.length * 3, 'winter looks: a light, a dark media and a dark attribute block each, and no other (' + keys.join(', ') + ')');
  keys.forEach((k) => ok(JSON.stringify(T.merged[k].order) === JSON.stringify(K.SEASON_TOKENS), 'winter looks: ' + k + ' sets the four --season-* colors and nothing else (' + T.merged[k].order.join(', ') + ')'));
  // no block is dropped unread: every declaration of a season color in the stylesheets is in one of the blocks above
  ok((css.match(/--season-(?:a|b|c|snow)\s*:/g) || []).length === keys.length * 4 && ['src/pictures.css', 'src/tree-explorer.css'].every((f) => !/--season-/.test(T.files[f])), 'winter looks: every --season-* color in the stylesheets was read here');
  // no token of the page changes with a winter look, in any accent and theme
  const base = Object.keys(K.theme(T, 'light', 'teal'));
  ok(K.SEASONS.every((s) => K.ACCENTS.every((a) => ['light', 'dark'].every((m) => { const t = K.theme(T, m, a, { season: s }), b = K.theme(T, m, a); return base.every((n) => t[n] === b[n]); }))), 'winter looks: not one of the ' + base.length + ' tokens of the page changes, the pen included');
  console.log('Winter looks: contrast, nearest warned hue, nearest status color (CIEDE2000):');
  K.seasonRows(T).forEach((r) => {
    const at = r.season + ', ' + r.mode + ': --' + r.token + ' ' + r.color;
    console.log('  ' + at.padEnd(46) + f2(r.ratio) + ' on ' + r.on.join('/') + (r.on[0] === 'desk' ? '' : ' (' + f2(r.onDesk) + ' on the desk)') + ', ' + (isFinite(r.hue) ? r.hue.toFixed(0) + '°' : 'no hue') + ', ' + r.apart.de.toFixed(1) + ' (' + r.apart.token + ', ' + r.apart.vision + ')');
    ok(K.isHex(r.color) && r.ratio >= 3, 'winter looks, ' + at + ' clears 3:1 on ' + r.on.join(', ') + ' (' + f2(r.ratio) + ')');
    ok(r.hue >= 30, 'winter looks, ' + at + ' is at least 30° of hue from --warn, --mark and --here (' + r.hue.toFixed(1) + '°)');
    ok(r.apart.de >= K.MIN_DE.regions, 'winter looks, ' + at + ' stays apart from every status color in every vision (' + r.apart.de.toFixed(1) + ' from --' + r.apart.token + ', ' + r.apart.vision + ', needs ' + K.MIN_DE.regions + ')');
  });
  // the snow on the desk (a wash of --season-snow, --season-white percent at its strongest): the words that sit on the desk keep 4.5:1
  const wash = (css.match(/--season-white:\s*(\d+)%/g) || []).map((x) => parseInt(/(\d+)%/.exec(x)[1], 10));
  ok(wash.length === 3 && wash[1] === wash[2], 'winter looks: the desk\'s snow has a light strength and one dark strength, the same in both dark rules (' + wash.join(', ') + ')');
  K.SEASONS.forEach((s) => ['light', 'dark'].forEach((m) => {
    const t = K.theme(T, m, 'teal', { season: s }), desk = K.mix(t['season-snow'], m === 'light' ? wash[0] : wash[1], t.desk);
    ['ink', 'ink-2', 'ink-3', 'go-ink'].forEach((n) => ok(K.contrast(t[n], desk) >= 4.5, 'winter looks, ' + s + ', ' + m + ': --' + n + ' clears 4.5:1 on the whitest desk ' + desk + ' (' + f2(K.contrast(t[n], desk)) + ')'));
  }));
}

// ------------------------------------------------------------------ regions and tiles
K.regionRows(T).forEach((r) => r.cells.forEach((c) => {
  ok(c.onSheet >= 3 && c.onDesk >= 3 && c.onSoft >= 3, 'regions, ' + c.mode + ': --r-' + r.id + ' clears 3:1 on the sheet, the desk and its soft fill (' + [c.onSheet, c.onDesk, c.onSoft].map(f2).join(' / ') + ')');
  ok(c.ink >= 4.5 && c.ink2 >= 4.5 && c.ink3 >= 4.5, 'regions, ' + c.mode + ': ink, ink-2 and ink-3 clear 4.5:1 on --r-' + r.id + '-soft (' + [c.ink, c.ink2, c.ink3].map(f2).join(' / ') + ')');
  // a region icon's words (".te-icon__text": "±", "1,2,3", bold .85rem) are text: 4.5:1 on the icon's soft fill (review: the strong color gave 3.58 and 3.74)
  ok(c.iconText >= 4.5, 'regions, ' + c.mode + ': the words of the --r-' + r.id + ' icon (.te-icon__text, --' + K.iconTextToken(T) + ') clear 4.5:1 on --r-' + r.id + '-soft (' + f2(c.iconText) + ')');
}));
ok(['light', 'dark'].every((m) => { const t = K.theme(T, m, 'teal'); return new Set(K.REGIONS.map((id) => t['r-' + id])).size === K.REGIONS.length; }), 'regions: 11 different colors in light and dark');
K.tileRows(T).forEach((r) => r.cells.forEach((c) => {
  ok(c.edgeSheet >= 3 && c.edgeFace >= 3, 'tiles, ' + c.mode + ': the ' + r.kind + ' edge (and its stripes) clears 3:1 on the sheet and on its face (' + f2(c.edgeSheet) + ' / ' + f2(c.edgeFace) + ')');
  ok(c.inkFace >= 4.5, 'tiles, ' + c.mode + ': the letter clears 4.5:1 on the ' + r.kind + ' face (' + f2(c.inkFace) + ')');
}));
const D = K.distinctness(T);
console.log('Closest two colors (CIEDE2000), typical / protanopia / deuteranopia / tritanopia:');
['light', 'dark'].forEach((mode) => [['regions', K.MIN_DE.regions], ['tileFaces', K.MIN_DE.tiles], ['tileEdges', K.MIN_DE.tiles], ['regionsSoft', 0]].forEach(([set, min]) => {
  const d = D[mode][set];
  console.log('  ' + mode + ' ' + set.padEnd(12) + K.VISION.map((v) => d[v].de.toFixed(1) + ' (' + d[v].a + '/' + d[v].b + ')').join('  ') + (min ? '  needs ' + min : '  reported'));
  if (min) K.VISION.forEach((v) => ok(d[v].de >= min, 'apart, ' + mode + ' ' + set + ' (' + v + '): the closest two (' + d[v].a + ', ' + d[v].b + ') are ' + d[v].de.toFixed(1) + ' apart, needs ' + min));
}));

// ------------------------------------------------------------------ no stray literals, forced colors still there
const stray = K.strayLiterals(T);
ok(stray.length === 0, 'literals: no color literal outside a token declaration (' + stray.slice(0, 5).join(' | ') + ')');
K.FILES.forEach((f) => ok(/@media \(forced-colors: active\)/.test(T.files[f]), 'forced colors: ' + f + ' still maps its parts to system colors'));
ok((T.files['src/style.css'].match(/@media \(forced-colors: active\)/g) || []).length >= 19, 'forced colors: src/style.css keeps its forced-colors blocks (19 when the tokens were set up)');

// ------------------------------------------------------------------ type, space, shape, motion
const L = K.theme(T, 'light', 'teal');
const rem = (v) => { const m = /^([\d.]+)rem$/.exec(String(v || '')); return m ? parseFloat(m[1]) : NaN; };
const ms = (v) => { const m = /^([\d.]+)(ms|s)$/.exec(String(v || '')); return m ? parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1) : NaN; };
// "Trail" (docs/design-direction.md, December 2026): five sizes by role, 14 / 16 / 18 / 22 / 30 px at the browser's
// usual size, and the problem statement's own 26
const sizes = ['t-xs', 't-sm', 't-md', 't-lg', 't-xl'].map((n) => rem(L[n]));
ok(JSON.stringify(sizes) === JSON.stringify([0.875, 1, 1.125, 1.375, 1.875]), 'type: five sizes by role, --t-xs to --t-xl, are .875 / 1 / 1.125 / 1.375 / 1.875 rem (' + sizes.join(', ') + ')');
ok(rem(L['t-problem']) > rem(L['t-lg']) && rem(L['t-problem']) < rem(L['t-xl']), 'type: --t-problem (the problem statement) sits between --t-lg and --t-xl (' + L['t-problem'] + ')');
ok(!Object.keys(T.merged.light.map).some((n) => /^step-/.test(n)), 'type: the old --step-* scale is gone');
const space = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => rem(L['space-' + i]));
ok(space.every((x, i) => isFinite(x) && (i === 0 || x > space[i - 1])), 'space: --space-1 to --space-8 are rem sizes that grow (' + space.join(', ') + ')');
// three vertical gaps, each one of the space steps
const gaps = [1, 2, 3].map((i) => rem(L['gap-' + i]));
ok(gaps.every((x, i) => isFinite(x) && space.indexOf(x) >= 0 && (i === 0 || x > gaps[i - 1])) && [1, 2, 3].every((i) => /^var\(--space-\d\)$/.test(T.merged.light.map['gap-' + i])),
  'space: three vertical gaps, --gap-1 to --gap-3, each a --space-* step, growing (' + gaps.join(', ') + ')');
ok(/gap:\s*var\(--gap-3\)/.test(T.files['src/style.css']) && /gap:\s*var\(--gap-2\)/.test(T.files['src/style.css']) && /gap:\s*var\(--gap-1\)/.test(T.files['src/style.css']), 'space: the three gaps are used by the page');
// "Trail": 8 px small things, 14 px controls and boxes, 22 px the sheet and cards, a pill for buttons
ok(L['radius-sm'] === '8px' && L.radius === '14px' && L['radius-lg'] === '22px' && L['radius-pill'] === '999px', 'shape: --radius-sm 8px, --radius 14px, --radius-lg 22px, --radius-pill a pill');
ok(/Bricolage Grotesque/.test(T.merged.light.map['font-heading'] || '') && !!T.merged.light.map['font-math'], 'type: --font-heading (Bricolage Grotesque) and --font-math are named');
// step 2: the faces and the three text sizes
const FM = T.merged.light.map, css0 = T.files['src/style.css'];
// two families: Bricolage Grotesque (headings and names only) and Atkinson Hyperlegible Next (everything else: reading
// text, buttons, all math, the student's lines), each with a size-matched fallback and device faces after it
ok(/^'Bricolage Grotesque', 'Bricolage Fallback', 'Atkinson Hyperlegible Next', .*sans-serif$/.test(FM['font-heading'] || '') && /^'Atkinson Hyperlegible Next', 'Atkinson Fallback', /.test(FM['font-body'] || '') &&
  /^'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', Verdana, /.test(FM['font-math'] || '') && /sans-serif$/.test(FM['font-math'] || '') && !FM['font-hand'] && !FM['font-display'],
  'type: Bricolage Grotesque headings, Atkinson Hyperlegible Next words and math, each with device faces after it; no handwriting face');
['Bricolage Fallback', 'Atkinson Fallback'].forEach((f) => ok(new RegExp("@font-face\\s*\\{\\s*font-family:\\s*'" + f + "';[^}]*size-adjust:\\s*[\\d.]+%").test(css0), 'type: the ' + f + ' face is a device face with size-adjust'));
ok(!/Nunito|Lexend|Literata|Georgia/.test(K.rules(css0).map((r) => r.body).join('\n')), 'type: Nunito, Lexend and the serif (Literata, Georgia) are gone from src/style.css');
// the serif went, and with it the italic voice (Bricolage Grotesque has no italic; Atkinson's is not loaded)
['src/style.css', 'src/teacher.css', 'src/tree-explorer.css'].forEach((f) => { const css1 = T.files[f] || fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); ok(!K.rules(css1).some((r) => /font-style:\s*italic/.test(r.body)), 'type: no italic in ' + f); });
// the slashed-zero setting is kept only where a code is read and typed (the save code, the class code); math and counts
// do not ask for it (finding first-run-12; the web face still draws its one zero with a slash)
ok(/font-family:\s*var\(--font-math\);\s*font-variant-numeric:\s*tabular-nums;/.test(css0), 'type: math is in --font-math with lined-up digits');
const slashed = K.rules(css0).filter((r) => /slashed-zero/.test(r.body)).map((r) => r.selector);
ok(slashed.length >= 3 && slashed.every((x) => /save-code|save-input|ho-code__code|cc-input|save-line__code|class-form input/.test(x)), 'type: slashed-zero only in the save-code and class-code boxes (' + slashed.join(' | ') + ')');
// every font-size is a token: var(--t-...) or inherit. The exceptions: the two root sizes of data-text, pt in print, and
// SVG text in the picture's own units (src/pictures.css, the skill tree's mini map)
const sizeDecls = (f) => { const css1 = T.files[f] || fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), out = []; K.rules(css1).forEach((r) => r.body.split(';').forEach((d) => { const m = /^\s*font-size\s*:\s*(.+?)\s*$/.exec(d); if (m) out.push({ f, sel: r.selector, media: r.media.join(' & '), v: m[1] }); })); return out; };
const allSizes = sizeDecls('src/style.css').concat(sizeDecls('src/teacher.css'), sizeDecls('src/tree-explorer.css'));
const offToken = allSizes.filter((d) => !/^var\(--t-[\w-]+\)$/.test(d.v) && d.v !== 'inherit' && !(/^:root\[data-text="(large|xl)"\]$/.test(d.sel) && /^[\d.]+%$/.test(d.v)) && !(/print/.test(d.media) && /^[\d.]+pt$/.test(d.v)) && !(/^\.te-mini__/.test(d.sel) && /^[\d.]+px$/.test(d.v)));
ok(allSizes.length >= 380 && offToken.length === 0, 'type: every font-size is a --t-* token (' + allSizes.length + ' declarations in src/style.css, src/teacher.css and src/tree-explorer.css; off a token: ' + offToken.slice(0, 4).map((d) => d.f + ' ' + d.sel + ' ' + d.v).join(' | ') + ')');
ok(allSizes.every((d) => !/^var\(--t-/.test(d.v) || (d.v.slice(6, -1) in T.merged.light.map)), 'type: every --t-* token a font-size uses is declared');
ok(/(^|\n)body\s*\{[^}]*font-size:\s*var\(--t-md\)/.test(css0), 'type: reading text (body) is --t-md, 18 px');
ok(/font:\s*(?!inherit|\s)/.test(K.rules(css0).map((r) => r.body.split(';').filter((d) => /^\s*font\s*:/.test(d)).join(';')).join(';')) === false, 'type: no font shorthand sets a size off the tokens (only font: inherit)');
const css = T.files['src/style.css'], pctOf = (v) => { const m = new RegExp(':root\\[data-text="' + v + '"\\]\\s*\\{\\s*font-size:\\s*([\\d.]+)%;\\s*\\}').exec(css); return m ? parseFloat(m[1]) : NaN; };
const large = pctOf('large'), xl = pctOf('xl');
ok(large > 100 && xl > large && xl <= 150, 'type: data-text="large" and "xl" scale the root font size (' + large + '%, ' + xl + '%)', large + ' ' + xl);
// with reading text at 18 px, Extra large reads at 22 px or more (what it gave at the old 16 px reading size)
ok(1.125 * 16 * xl / 100 >= 22 && 1.125 * 16 * large / 100 >= 20, 'type: reading text is 20 px or more at Large and 22 px or more at Extra large');
ok(!/(^|[\s,{};])(html|:root)\s*\{[^}]*font-size/.test(css), 'type: the default root font size is the browser\'s own (no rule sets it)');
// words scale with the root: no font size in px in the page's stylesheets. SVG text is in the picture's own units
// (src/pictures.css and the skill tree's mini map, .te-mini__): the whole picture is drawn bigger instead (picZoom).
const pxFont = (f, allow) => (T.files[f] || fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).split('\n').filter((l) => /font-size:\s*[\d.]+px/.test(l) && !(allow && allow.test(l)));
const pxLeft = pxFont('src/style.css').concat(pxFont('src/teacher.css'), pxFont('src/tree-explorer.css', /^\s*\.te-mini__/));
ok(pxLeft.length === 0, 'type: no font size in px outside the SVG pictures (src/style.css, src/teacher.css, src/tree-explorer.css)', pxLeft.slice(0, 3).join(' | '));
ok(ms(L['dur-quick']) > 0 && ms(L['dur-solve']) > 0 && ms(L['dur-solve']) <= 600 && ms(L['dur-skill']) > 0 && ms(L['dur-skill']) <= 1500 && /cubic-bezier|ease/.test(L['ease-out'] || ''), 'motion: --dur-solve at most 600 ms, --dur-skill at most 1500 ms, an --ease-out curve');
ok(ms(L['dur-snow']) >= 12000, 'motion: --dur-snow, the quickest fall of a snowflake, is 12 s or longer (' + L['dur-snow'] + ')');
const reduce = T.merged.reduce ? T.merged.reduce.map : {};
const durs = Object.keys(T.merged.light.map).filter((n) => /^dur-/.test(n));
ok(durs.length >= 3 && durs.every((n) => ms(reduce[n]) === 0), 'motion: prefers-reduced-motion: reduce sets every duration to 0 (' + durs.join(', ') + ')');
// shadows: --shadow-1 is the sheet's and the cards' (with their edge), --shadow-2 is for things that float. Both are soft
// and tinted with the night violet in light (more blue than red in every rgba), never grey or warm
['shadow-1', 'shadow-2'].forEach((n) => {
  const parts = [...String(T.merged.light.map[n] || '').matchAll(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/g)];
  ok(parts.length > 0 && parts.every((p) => +p[3] > +p[1] && +p[4] <= 0.35), 'shadows: --' + n + ' is soft and violet-tinted');
  ok(!!T.merged.darkMedia.map[n] && T.merged.darkMedia.map[n] !== 'none', 'shadows: --' + n + ' has a dark value');
});
// the sheet on the desk: at least 1.25:1 apart, with an edge that shows on both; dividers stronger than the old hairline
['light', 'dark'].forEach((m) => {
  const t = K.theme(T, m, 'teal');
  ok(K.contrast(t.sheet, t.desk) >= 1.25, 'surfaces, ' + m + ': the sheet and the desk are at least 1.25:1 apart (' + f2(K.contrast(t.sheet, t.desk)) + ')');
  ok(K.contrast(t.edge, t.sheet) >= 1.5 && K.contrast(t.edge, t.desk) >= 1.2, 'surfaces, ' + m + ': the sheet\'s edge shows on the sheet and on the desk (' + f2(K.contrast(t.edge, t.sheet)) + ' / ' + f2(K.contrast(t.edge, t.desk)) + ')');
  ok(K.contrast(t.rule, t.sheet) >= 1.3, 'surfaces, ' + m + ': a divider shows on the sheet (' + f2(K.contrast(t.rule, t.sheet)) + ')');
  ok(K.de2000(t['teacher-soft'], t.sheet) >= 4 && K.de2000(t['teacher-soft'], t.desk) >= 4 && K.hueDiff(K.oklch(t['teacher-soft']).h, K.oklch(t.desk).h) >= 40, 'surfaces, ' + m + ': the teacher\'s tint is told from the sheet and from the desk');
});
// the focus ring: 3 px or more in the page-wide rule, in the focus color
ok(/(^|\n)\s*:focus-visible\s*\{\s*outline:\s*([3-9])px solid var\(--focus\)/.test(T.files['src/style.css']), 'focus: the page-wide ring is 3 px in --focus');
ok(/(^|\n)\.btn\s*\{[^}]*border-radius:\s*var\(--radius-pill\)/.test(T.files['src/style.css']), 'shape: buttons are pills (--radius-pill)');
// the pens (the Display panel's colours) stay clearly apart from the green of "follows" and the amber of "look again":
// at least 30 degrees of OKLCH hue from --ok, --warn and --mark, in light and dark. A pen reads as a colour, not as the
// ink of the reading text: its lightness differs from --ink's and it has real chroma. No two pens are alike.
K.ACCENTS.forEach((a) => ['light', 'dark'].forEach((m) => {
  const t = K.theme(T, m, a), P = K.oklch(t.pen), I = K.oklch(t.ink);
  ['ok', 'warn', 'mark', 'here'].forEach((n) => { const d = K.hueDiff(P.h, K.oklch(t[n]).h); ok(d >= 30, 'pens, ' + m + ': the ' + a + ' pen ' + t.pen + ' is ' + d.toFixed(1) + '° of hue from --' + n + ' ' + t[n] + ' (needs 30°)'); });
  ok(Math.abs(P.L - I.L) >= 0.1, 'pens, ' + m + ': the ' + a + ' pen ' + t.pen + ' differs from --ink in lightness (' + P.L.toFixed(2) + ' vs ' + I.L.toFixed(2) + ', needs 0.10)');
  ok(P.C >= 0.06, 'pens, ' + m + ': the ' + a + ' pen ' + t.pen + ' reads as a colour (chroma ' + P.C.toFixed(3) + ', needs 0.06)');
}));
['light', 'dark'].forEach((m) => { const pens = K.ACCENTS.map((a) => ({ id: a, hex: K.theme(T, m, a).pen })), c = K.closest(pens).normal; ok(c.de >= 8, 'pens, ' + m + ': the closest two pens (' + c.a + ', ' + c.b + ') are ' + c.de.toFixed(1) + ' apart (CIEDE2000, needs 8)'); });
// the pink of "you are here" stays apart from the amber of "look again" and from every pen, with typical color vision and
// under simulated protanopia, deuteranopia and tritanopia (the mockup did not check this)
['light', 'dark'].forEach((m) => { const t0 = K.theme(T, m, 'teal');
  const others = [{ id: 'mark', hex: t0.mark }, { id: 'warn', hex: t0.warn }].concat(K.ACCENTS.map((a) => ({ id: a + ' pen', hex: K.theme(T, m, a).pen })));
  // 8 is four times a just-noticeable difference. (The teal pen cannot do better than about 8 against this pink under
  // protanopia at any lightness; pink is also never the only sign of position: it comes with a pin, a ring or the words.)
  K.VISION.forEach((v) => others.forEach((o) => { const de = K.de2000(K.simulate(t0.here, v), K.simulate(o.hex, v)); ok(de >= 8, 'here, ' + m + ' (' + v + '): the pink ' + t0.here + ' is ' + de.toFixed(1) + ' from ' + o.id + ' ' + o.hex + ' (CIEDE2000, needs 8)'); }));
  // reported, not required: the green and the go violet always carry their own icon and word
  console.log('Pink "you are here" vs --ok and --go, ' + m + ' (CIEDE2000, ' + K.VISION.join(' / ') + '): ' + ['ok', 'go'].map((n) => n + ' ' + K.VISION.map((v) => K.de2000(K.simulate(t0.here, v), K.simulate(t0[n], v)).toFixed(1)).join(' / ')).join('; ')); });
// the tiles of the pictures stay off the "look again" amber: no tile face or edge is within 30 degrees of hue of --mark
// or --mark-soft (a tile with almost no colour of its own is fine)
['light', 'dark'].forEach((m) => { const t = K.theme(T, m, 'teal'); K.TILES.forEach((k) => ['tile-' + k, 'tile-' + k + '-edge'].forEach((n) => { const c = K.oklch(t[n]);
  ['mark', 'mark-soft', 'warn'].forEach((w) => { const d = K.hueDiff(c.h, K.oklch(t[w]).h); ok(c.C < 0.03 || d >= 30, 'tiles, ' + m + ': --' + n + ' ' + t[n] + ' is ' + d.toFixed(1) + '° of hue from --' + w + ' (needs 30°: a tile is never the "look again" amber)'); }); })); });
// the go violet is the one action colour: it is not a pen's, and "you are here" is not it
['light', 'dark'].forEach((m) => { const t = K.theme(T, m, 'teal'); ok(t.go !== t.pen && K.de2000(t.go, t.here) >= 20 && K.de2000(t.go, t.ok) >= 20 && K.de2000(t.here, t.mark) >= 20, 'roles, ' + m + ': go, here, ok and mark are four different colours'); });

// ------------------------------------------------------------------ the doc
const doc = fs.existsSync(K.DOC) ? fs.readFileSync(K.DOC, 'utf8') : '';
ok(doc.indexOf(K.START) >= 0 && doc.indexOf(K.END) > doc.indexOf(K.START), 'doc: docs/design-system.md has its generated part');
ok(K.docUpToDate(), 'doc: docs/design-system.md is up to date (run node scripts/design-tokens.js --md)');
['## Components', 'Buttons', 'Line marks', 'Coach box', 'Illustrations', 'Icons', 'Celebrations', 'Display settings', 'Forced colors', 'Reduced motion'].forEach((w) => ok(doc.indexOf(w) >= 0, 'doc: docs/design-system.md has "' + w + '"'));
ok(path.basename(K.DOC) === 'design-system.md', 'doc: the path');

fails.slice(0, 40).forEach((f) => console.log('FAIL tokens: ' + f));
console.log('Design tokens: ' + rows.length + ' pairs x 10 accent/theme combinations, the dark blocks, hues, ' + K.REGIONS.length + ' region colors and ' + K.TILES.length +
  ' tile kinds under 4 visions; ' + checks + ' checks: ' + (fails.length ? fails.length + ' failed' : 'all pass'));
process.exitCode = fails.length ? 1 : 0;
