/*
 * Regents practice: the item templates (six improvements, Part 3, item 6). scripts/regents-gen.js draws them, checks
 * every candidate with the math engine and writes data/regents-items.json; test/regents-items.js checks the result.
 *
 * ORIGINAL items only, in the format of the Regents Examination in Algebra I (Part I multiple choice, Parts II to IV
 * shown work). Nothing here is taken from a released exam: no wording, numbers, names or contexts.
 *
 * A template: { id, part, skills: [main, ...], count, make(r) }. make(r) gets the item's own random stream and
 * returns a candidate, or null when the numbers drawn do not suit it.
 *   Part 1 (multiple choice): { text, story, storyEs, right: { text, line?, textEs? }, wrong: [{ text, line?, mistake, textEs? }] }
 *     text      the problem the ENGINE checks; story / storyEs are the words the student reads instead (the stem).
 *     wrong     MORE than three when the template can: each is the answer a real common mistake leads to, with the
 *               catalog id of that mistake (or two ids, when a slip has two fair names: the engine's is stored).
 *               `line` is the line of work where the slip happens when the choice shown is the answer that line leads
 *               to. The generator keeps a wrong choice only when the engine flags its line as line 1 and names that
 *               very mistake; with fewer than three kept the candidate is dropped. Never a random number.
 *     ask()     a question in words with four options, in the markup the engine reads as a meaning question; it
 *               needs exactly three wrong options, each with the mistake behind it (pick one whose guiding question
 *               makes sense for that option: the page shows it after the pick; or mark the option `plain: true`
 *               when no catalog question fits, and the page names the slip and asks nothing).
 *     proof     for an ask() question: an ordinary engine problem behind it, which the right choice must finish and
 *               every wrong one must be flagged on (scripts/regents-gen.js says how). Leave it out only for a pure
 *               meaning question, where nothing can be worked out.
 *   Parts 2 to 4 (shown work): { text, story?, storyEs?, tasks?, tasksEs?, word?, solution, calculator, teacherChecks,
 *     rubric, slips: [{ lines, earned, key }] }. `slips` are planted slips: work with a real mistake in it and the
 *     credit this item's rubric gives it; the generator keeps the candidate only when credit() agrees.
 * The parts of this file: helpers, then the templates by category. The other regents-templates-*.js files add theirs.
 */
'use strict';

// ---------------------------------------------------------------- helpers
const M = '−';
const SUPS = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];
// a whole number from lo to hi that is not 0 and not in `not`
const nz = (r, lo, hi, not) => { for (let i = 0; i < 60; i++) { const v = ri(r, lo, hi); if (v !== 0 && !(not || []).includes(v)) return v; } return hi; };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a || 1; };
// a number as the bank writes it: a real minus sign, no trailing zeros
const n = (v) => { const t = String(Math.round(v * 10000) / 10000); return t.charAt(0) === '-' ? M + t.slice(1) : t; };
// p/q in lowest terms ("7/2", "−7/2", "3")
const fr = (p, q) => { if (q < 0) { p = -p; q = -q; } const g = gcd(p, q); p /= g; q /= g; return q === 1 ? n(p) : (p < 0 ? M : '') + Math.abs(p) + '/' + q; };
const sup = (k) => SUPS[k] || '^' + k;
const pw = (v, k) => (k === 0 ? '' : k === 1 ? v : v + sup(k));
// a sum of terms, each [coefficient, what follows it]: sum([[3, 'x²'], [-4, 'x'], [5, '']]) is "3x² − 4x + 5"
const sum = (terms) => {
  let out = '';
  terms.forEach(([c, s]) => {
    if (!c) return;
    const a = Math.abs(c), body = (a === 1 && s ? '' : n(a)) + s;
    out += out ? (c < 0 ? ' ' + M + ' ' : ' + ') + body : (c < 0 ? M : '') + body;
  });
  return out || '0';
};
const lin = (a, v, b) => sum([[a, v], [b, '']]);
const quad = (a, b, c, v) => sum([[a, (v || 'x') + '²'], [b, v || 'x'], [c, '']]);
// (x − k) as a factor: fac('x', 3) is "(x − 3)", fac('x', -2) is "(x + 2)"; with a: (2x − 3)
const fac = (v, k, a) => '(' + lin(a || 1, v, -k) + ')';
const xs = (a, b) => (a === b ? 'x = ' + n(a) : 'x = ' + n(a) + ' or x = ' + n(b));
const pt = (x, y) => '(' + n(x) + ', ' + n(y) + ')';
const shuffle = (r, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// a wrong choice: the answer `text` a mistake leads to (and, when it helps the engine name it, the line where it happens)
const w = (text, mistake, line) => (line ? { text, mistake, line } : { text, mistake });
const wEs = (text, textEs, mistake, line) => Object.assign(w(text, mistake, line), { textEs });
// a line of math with a few English words in it, in Spanish (for a choice's textEs; the engine reads the English line)
const ES_WORDS = [[/\bno solution\b/g, 'no tiene solución'], [/\ball real numbers\b/g, 'todos los números reales'], [/\binfinitely many solutions\b/g, 'infinitas soluciones'],
  [/\bdomain\b/g, 'dominio'], [/\brange\b/g, 'rango'], [/\bzeros\b/g, 'ceros'], [/\by-intercept\b/g, 'intercepto con el eje y'], [/\bx-intercept\b/g, 'intercepto con el eje x'],
  [/\bvertex\b/g, 'vértice'], [/\bmedian\b/g, 'mediana'], [/\bmean\b/g, 'media'], [/\bmode\b/g, 'moda'],
  [/ or /g, ' o '], [/ and /g, ' y ']];
const esMath = (t) => ES_WORDS.reduce((s, [re, to]) => s.replace(re, to), String(t));
// A question in words with four options, in the markup the engine reads as a meaning question (src/engine.js
// "interpret": the stem and the options in both languages, the key, and for each other option the mistake that leads
// to it). o: { stem, stemEs, skill, key: { en, es? }, wrong: [{ en, es?, tag }] (exactly three), proof? }.
const TAG_OF = { 'sign-slip': 'sign', 'exponent-rules': 'exponent', 'inequality-endpoint': 'endpoint', 'combine-unlike': 'combined-unlike', 'square-binomial': 'missing-middle-term',
  'setup-reversed-order': 'subtract-order', 'special-case-mixup': 'special-mixup', 'rounding-precision': 'rounding-place', 'elimination-alignment': 'misaligned-terms',
  'add-across-fractions': 'added-across', 'fraction-divide-flip': 'no-reciprocal' };   // the engine's tag for a mistake whose id is not its own tag
const ask = (r, o) => {
  const L = 'ABCD', opts = shuffle(r, [{ en: o.key.en, es: o.key.es || esMath(o.key.en), tag: null }].concat(o.wrong.map((x) => ({ en: x.en, es: x.es || esMath(x.en), tag: x.tag, plain: !!x.plain }))));
  if (opts.length !== 4) return null;
  const k = opts.findIndex((x) => x.tag === null);
  let text = o.stem + opts.map((x, i) => ' (' + L[i] + ') ' + x.en).join('') + ' [es] ' + o.stemEs + opts.map((x, i) => ' (' + L[i] + ') ' + x.es).join('') + ' [key ' + L[k] + '] [skill ' + o.skill + ']';
  opts.forEach((x, i) => { if (x.tag) text += ' [tag ' + L[i] + ' ' + (TAG_OF[x.tag] || x.tag) + ']'; });
  const ch = (x, i) => Object.assign({ text: x.en, line: L[i] }, x.es !== x.en ? { textEs: x.es } : {}, x.tag ? { mistake: x.tag } : {}, x.plain ? { plain: true } : {});
  return { text, story: o.stem, storyEs: o.stemEs, right: ch(opts[k], k), wrong: opts.map(ch).filter((x, i) => i !== k), proof: o.proof };
};
// everyday names and things for the stories (ours; none from an exam)
const NAMES = ['Imani', 'Mateo', 'Priya', 'Dario', 'Lucía', 'Kwame', 'Noor', 'Tomás', 'Aiko', 'Renata', 'Jalen', 'Soraya'];

const list = [];
const add = (t) => { list.push(t); };
const helpers = { M, ri, pick, nz, gcd, n, fr, sup, pw, sum, lin, quad, fac, xs, pt, shuffle, cap, w, wEs, esMath, ask, NAMES, add };

module.exports = { list, helpers };

// the templates, by category (each file adds to `list` in a fixed order)
require('./regents-templates-algebra.js');
require('./regents-templates-functions.js');
require('./regents-templates-number-stats.js');
require('./regents-templates-work.js');
