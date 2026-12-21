/*
 * The design tokens (Friendly look, step 1; docs/design-system.md). Parses the token blocks out of src/style.css,
 * src/pictures.css and src/tree-explorer.css (light, the dark media block, the dark attribute block, each accent in light
 * and dark, prefers-contrast: more, prefers-reduced-motion) through scripts/design-tokens.js and checks, with WCAG
 * relative-luminance math:
 *  - every text pair the doc lists at 4.5:1 and every border / icon pair at 3:1, in all ten accent x theme combinations;
 *    under prefers-contrast: more the softer inks at 7:1 and the hairline at 3:1;
 *  - an accent block changes only --pen, --pen-ink, --pen-soft (and --focus); the dark media and dark attribute blocks
 *    are the same, file by file and accent by accent;
 *  - "look again" (--warn) is at least 30 degrees of hue from the coral (--celebrate), in HSL and in OKLCH, light and dark;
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
need.forEach((k) => ok(!!T.merged[k], 'blocks: the ' + k + ' token block is there'));
ok(!Object.keys(T.merged).some((k) => /^accent-teal/.test(k)), 'blocks: teal is the default, with no block of its own');
K.darkPairs(T).forEach((d) => ok(d.same, 'blocks: ' + d.file + ' ' + d.block + ': the dark media block and the [data-theme="dark"] block hold the same values in the same order'));
ok(K.darkPairs(T).length >= 8, 'blocks: the dark pairs were found (' + K.darkPairs(T).length + ')');
// an accent changes only the pen (and the focus ring, which is the pen)
Object.keys(T.merged).filter((k) => /^accent-/.test(k)).forEach((k) => {
  const names = T.merged[k].order;
  ok(names.every((n) => ['pen', 'pen-ink', 'pen-soft', 'focus'].indexOf(n) >= 0) && ['pen', 'pen-ink', 'pen-soft'].every((n) => names.indexOf(n) >= 0), 'accents: ' + k + ' sets --pen, --pen-ink and --pen-soft and nothing else (' + names.join(', ') + ')');
});
['src/pictures.css', 'src/tree-explorer.css'].forEach((f) => ok(!Object.keys(T.perFile[f]).some((k) => /^accent-/.test(k)), 'accents: ' + f + ' has no accent block (picture and region colors never change with the accent)'));
// every token the doc lists resolves to a color in every theme and accent
K.ROLES.forEach(([n]) => ['light', 'dark'].forEach((mode) => K.ACCENTS.forEach((a) => {
  const v = K.theme(T, mode, a)[n];
  if (!K.isHex(v)) ok(false, 'tokens: --' + n + ' is a 6-digit color in ' + mode + ' / ' + a + ' (got ' + v + ')');
})));
ok(K.ACCENTS.every((a) => ['light', 'dark'].every((m) => { const t = K.theme(T, m, a); return t.focus === t.pen; })), 'tokens: --focus is the pen in every accent and theme');
// the Display panel's dots (step 5): each accent's dot is that accent's own pen, in light and in dark
ok(K.ACCENTS.every((a) => ['light', 'dark'].every((m) => K.theme(T, m, 'teal')['swatch-' + a] === K.theme(T, m, a).pen)), 'tokens: --swatch-<accent> is that accent\'s --pen in light and dark (the dot shows the color it gives)');
// status, mark, celebrate, region and tile colors are the same in every accent
const fixed = Object.keys(K.theme(T, 'light', 'teal')).filter((n) => ['pen', 'pen-ink', 'pen-soft', 'focus'].indexOf(n) < 0);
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
ok(rows.filter((r) => r.group === 'text').length >= 30 && rows.filter((r) => r.group === 'ui').length >= 10, 'contrast: the doc\'s pairs were all checked (' + rows.length + ')');

// ------------------------------------------------------------------ look again vs coral
K.hues(T).forEach((h) => {
  console.log('Hue, ' + h.mode + ': --warn ' + h.warn + ' vs --celebrate ' + h.celebrate + ': ' + h.hsl.toFixed(1) + '° apart in HSL, ' + h.oklch.toFixed(1) + '° in OKLCH');
  ok(h.hsl >= 30 && h.oklch >= 30, 'hue, ' + h.mode + ': "look again" is at least 30° from the coral (' + h.hsl.toFixed(1) + '° HSL, ' + h.oklch.toFixed(1) + '° OKLCH)');
});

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
const steps = ['step--1', 'step-0', 'step-1', 'step-2', 'step-3', 'step-4'].map((n) => rem(L[n]));
ok(steps.every((x, i) => isFinite(x) && (i === 0 || x > steps[i - 1])) && steps[1] === 1, 'type: --step--1 to --step-4 are rem sizes that grow, --step-0 is 1rem (' + steps.join(', ') + ')');
const space = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => rem(L['space-' + i]));
ok(space.every((x, i) => isFinite(x) && (i === 0 || x > space[i - 1])), 'space: --space-1 to --space-8 are rem sizes that grow (' + space.join(', ') + ')');
// "Marked Work" (docs/design-direction.md, December 2026): 4 px corners for controls, nothing rounder; no pills
ok(L.radius === '4px' && L['radius-pill'] === '4px' && /^\d+px$/.test(L['radius-sm']) && parseInt(L['radius-sm'], 10) <= 4, 'shape: --radius 4px (controls), --radius-sm no rounder, --radius-pill 4px (no pills)');
ok(/Literata/.test(T.merged.light.map['font-heading'] || '') && !!T.merged.light.map['font-math'], 'type: --font-heading (Literata) and --font-math are named');
// step 2: the faces and the three text sizes
const FM = T.merged.light.map, css0 = T.files['src/style.css'];
// two families: Literata (the printed book: problems, headings, the coach's notes) and Atkinson Hyperlegible Next (the
// student's hand: their lines, all math, the interface), each with a size-matched fallback and device faces after it
ok(/^'Literata', 'Literata Fallback', Georgia, .*serif$/.test(FM['font-heading'] || '') && /^'Atkinson Hyperlegible Next', 'Atkinson Fallback', /.test(FM['font-body'] || '') &&
  /^'Atkinson Hyperlegible Next', 'Atkinson Hyperlegible', Verdana, /.test(FM['font-math'] || '') && /sans-serif$/.test(FM['font-math'] || '') && !FM['font-hand'] && !FM['font-display'],
  'type: Literata headings, Atkinson Hyperlegible Next words and math, each with device faces after it; no handwriting face');
['Literata Fallback', 'Atkinson Fallback'].forEach((f) => ok(new RegExp("@font-face\\s*\\{\\s*font-family:\\s*'" + f + "';[^}]*size-adjust:\\s*[\\d.]+%").test(css0), 'type: the ' + f + ' face is a device face with size-adjust'));
ok(!/Nunito|Lexend/.test(css0), 'type: Nunito and Lexend are gone from src/style.css');
const css = T.files['src/style.css'], pctOf = (v) => { const m = new RegExp(':root\\[data-text="' + v + '"\\]\\s*\\{\\s*font-size:\\s*([\\d.]+)%;\\s*\\}').exec(css); return m ? parseFloat(m[1]) : NaN; };
const large = pctOf('large'), xl = pctOf('xl');
ok(large > 100 && xl > large && xl <= 150, 'type: data-text="large" and "xl" scale the root font size (' + large + '%, ' + xl + '%)', large + ' ' + xl);
ok(!/(^|[\s,{};])(html|:root)\s*\{[^}]*font-size/.test(css), 'type: the default root font size is the browser\'s own (no rule sets it)');
// words scale with the root: no font size in px in the page's stylesheets. SVG text is in the picture's own units
// (src/pictures.css and the skill tree's mini map, .te-mini__): the whole picture is drawn bigger instead (picZoom).
const pxFont = (f, allow) => (T.files[f] || fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).split('\n').filter((l) => /font-size:\s*[\d.]+px/.test(l) && !(allow && allow.test(l)));
const pxLeft = pxFont('src/style.css').concat(pxFont('src/teacher.css'), pxFont('src/tree-explorer.css', /^\s*\.te-mini__/));
ok(pxLeft.length === 0, 'type: no font size in px outside the SVG pictures (src/style.css, src/teacher.css, src/tree-explorer.css)', pxLeft.slice(0, 3).join(' | '));
ok(ms(L['dur-quick']) > 0 && ms(L['dur-solve']) > 0 && ms(L['dur-solve']) <= 600 && ms(L['dur-skill']) > 0 && ms(L['dur-skill']) <= 1500 && /cubic-bezier|ease/.test(L['ease-out'] || ''), 'motion: --dur-solve at most 600 ms, --dur-skill at most 1500 ms, an --ease-out curve');
const reduce = T.merged.reduce ? T.merged.reduce.map : {};
const durs = Object.keys(T.merged.light.map).filter((n) => /^dur-/.test(n));
ok(durs.length >= 3 && durs.every((n) => ms(reduce[n]) === 0), 'motion: prefers-reduced-motion: reduce sets every duration to 0 (' + durs.join(', ') + ')');
// shadows only on things that float: --shadow-1 (what used to lift every card) is none; --shadow-2, the float, is soft
// and warm-tinted (more red than blue in every rgba), never grey-blue
ok(T.merged.light.map['shadow-1'] === 'none' && T.merged.darkMedia.map['shadow-1'] === 'none', 'shadows: --shadow-1 is none in light and dark (cards don\'t float)');
['shadow-2'].forEach((n) => {
  const parts = [...String(T.merged.light.map[n] || '').matchAll(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/g)];
  ok(parts.length > 0 && parts.every((p) => +p[1] > +p[3] && +p[4] <= 0.2), 'shadows: --' + n + ' is soft and warm-tinted, not grey-blue');
});
// the focus ring: 3 px or more in the page-wide rule, in the focus color
ok(/(^|\n)\s*:focus-visible\s*\{\s*outline:\s*([3-9])px solid var\(--focus\)/.test(T.files['src/style.css']), 'focus: the page-wide ring is 3 px in --focus');
ok(/\.btn\s*\{[^}]*border-radius:\s*var\(--radius\)/.test(T.files['src/style.css']) && !/\.btn\s*\{[^}]*border-radius:\s*var\(--radius-pill\)/.test(T.files['src/style.css']), 'shape: buttons take --radius (4 px), never a pill');
// the pens (the Display panel's colours) stay clearly apart from the teacher's green and the amber highlighter: at
// least 30 degrees of OKLCH hue from --ok and from --warn, in light and dark (docs/design-direction.md, "accent picker")
K.ACCENTS.forEach((a) => ['light', 'dark'].forEach((m) => {
  const t = K.theme(T, m, a), hp = K.oklch(t.pen).h;
  // (second pass of the redesign: the margin rule too, so no pen reads as the teacher's red)
  ['ok', 'warn', 'mark', 'margin-rule'].forEach((n) => { const d = K.hueDiff(hp, K.oklch(t[n]).h); ok(d >= 30, 'pens, ' + m + ': the ' + a + ' pen ' + t.pen + ' is ' + d.toFixed(1) + '° of hue from --' + n + ' ' + t[n] + ' (needs 30°)'); });
}));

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
