/*
 * Part 2 templates (small steps, part 2, section 5): the units after foundations and linear equations. Same shape as
 * scripts/content-templates.js (which merges this file in): T[skill] is a list of templates, each make(r) returns a
 * candidate { text | story+title+target(+Es), solution, sample, mistake } or null, and the generator verifies every one
 * with the engine. Where the engine reads only the arithmetic of a skill (slope, a mean, a term of a sequence, an
 * intercept), the problem is a story whose hidden target is that arithmetic: the student writes the setup and every
 * line after it is checked (docs/content-prompts.md, "stories with a numeric target"). Skills the engine cannot check
 * at all are in `dropped` with the reason and the engine extension that would unblock each (docs/content-report.md).
 * Original problems only; no answer in a story.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { M, n, ri, pick, nz, gcd, fr, tm, lin, dec, story, SUP } = H;
const T = {};
const dropped = {
  'num-accuracy': 'Rounding and "about" answers are what the skill is, and the engine compares values exactly (proposed extension 8).',
  'num-classify-sum-product': 'A classification (rational or irrational) has no line the engine can check (proposed extension 7).',
  'expr-interpret-context': 'The answer is a sentence about what a part of an expression means; nothing the engine can read (proposed extension 9).',
  'quad-vertex-form-read': 'Reading the vertex from vertex form has no step; a point like (3, 5) is not read as an answer (proposed extension 10).',
  'quad-vertex-form-convert': 'The engine marks the vertex form "keep going" (it wants the parentheses multiplied out), so a right answer is never finished (proposed extension 10).',
  'quad-graph-features': 'A graph cannot be entered or checked (proposed extension 6).',
  'quad-interpret-context': 'The answer is an interpretation in words; the engine also requires every root, while the skill drops the one that makes no sense (proposed extension 9).',
  'sys-graph-solve': 'The graph cannot be entered; only the final point could be checked, and that is not the skill (proposed extension 6).',
  'sys-create-ineq': 'An inequality in two letters is refused (proposed extension 1).',
  'sys-ineq-graph': 'Two-letter inequalities and graphs cannot be entered (proposed extensions 1 and 6).',
  'sys-ineq-system-graph': 'A system of inequalities and its region cannot be entered (proposed extensions 1 and 6).',
  'sys-intersect-solve': 'Reading an intersection from a graph or a table has no line the engine can check (proposed extension 6).',
  'exp-linear-or-exp-table': 'The answer is a classification (proposed extension 7).',
  'exp-linear-or-exp-context': 'The answer is a classification (proposed extension 7).',
  'exp-graph': 'A graph cannot be entered (proposed extension 6).',
  'exp-write-points': 'The engine never marks an exponential expression like 6(3)^x as finished, so the written function is never accepted (proposed extension 11).',
  'exp-compare-growth': 'The answer is a comparison in words or a graph (proposed extensions 6 and 9).',
  'seq-geom-write': 'The written formula a(r)^(n − 1) is never marked finished by the engine (proposed extension 11).',
  'linf-slope-graph': 'A graph cannot be entered (proposed extension 6).',
  'linf-graph-slope-intercept': 'A graph cannot be entered, and y = 2x + 1 has two letters (proposed extensions 1 and 6).',
  'linf-interpret': 'The answer is a sentence in context (proposed extension 9).',
  'func-is-function': 'A relation given as pairs, a table or a graph cannot be entered, and yes / no is not read (proposed extensions 6 and 7).',
  'func-interpret-notation': 'The answer is a sentence in context (proposed extension 9).',
  'func-domain-range': 'Graphs, tables and interval notation cannot be entered (proposed extension 6).',
  'func-domain-context': 'The answer is a set chosen from the story (proposed extension 9).',
  'func-intercepts-sign': 'Graphs and interval notation cannot be entered (proposed extension 6).',
  'func-increase-decrease': 'Graphs and interval notation cannot be entered (proposed extension 6).',
  'func-graph-story': 'A graph cannot be entered (proposed extension 6).',
  'func-compare': 'Two functions shown in different ways cannot be entered together (proposed extension 6).',
  'func-graph-abs-sqrt': 'A graph cannot be entered (proposed extension 6).',
  'func-piecewise-graph': 'A graph cannot be entered (proposed extension 6).',
  'func-transform-vertical': 'f(x) + k is refused as two letters; the effect on a graph is a sentence (proposed extensions 6 and 12).',
  'func-transform-horizontal': 'f(x + k) is refused; the effect on a graph is a sentence (proposed extensions 6 and 12).',
  'func-transform-stretch': 'k·f(x) is refused; the effect on a graph is a sentence (proposed extensions 6 and 12).',
  'stat-dot-plot-histogram': 'A plot cannot be entered or read (proposed extension 13).',
  'stat-five-number-iqr': 'The engine has no list input, no median and no quartiles (proposed extension 13).',
  'stat-box-plot': 'A plot cannot be entered or read (proposed extension 13).',
  'stat-std-dev': 'The standard deviation comes out rounded, and the engine compares values exactly (proposed extensions 8 and 13).',
  'stat-shape-center': 'The answer is a choice in words (proposed extension 7).',
  'stat-compare-distributions': 'The answer is a sentence in context (proposed extension 9).',
  'stat-scatter-association': 'A plot cannot be entered, and the answer is a description (proposed extensions 7 and 13).',
  'stat-interpret-slope-intercept': 'The answer is a sentence in context (proposed extension 9).',
  'stat-correlation-r': 'The engine has no correlation function, and the answer is a judgment in words (proposed extensions 7 and 13).',
  'stat-correlation-causation': 'The answer is a judgment in words (proposed extension 9).'
};
const num = (x) => n(String(Math.round(x * 1000) / 1000));
// a story whose hidden target is arithmetic: the setup line is the target's body, then the lines given
// a story must name its letter on its own ("x", not only "12x⁵"): when it does not, the first sentence says what x is
const nameLetter = (text, v, es) => (!v || new RegExp('\\b' + v + '\\b').test(text)) ? text : text.replace(/\. /, (es ? ', donde ' + v + ' es un número. ' : ', where ' + v + ' is a number. '));
const numStory = (title, titleEs, s, sEs, target, lines, sampleLines, mistake) => {
  // an "Evaluate … for x = …" target has no setup line of its own: the lines given start at the substitution
  const body = /^Evaluate/.test(target) ? null : target.replace(/^\S+\s*/, '');
  const head = body ? [body] : [];
  const v = (target.replace(/^\S+\s*/, '').replace(/ for [a-z] = .*$/, '').match(/[a-z]/) || [null])[0];
  return Object.assign(story(title, titleEs, nameLetter(s, v, false), nameLetter(sEs, v, true), target), { solution: head.concat(lines), sample: head.concat(sampleLines), mistake });
};
const sq = (c) => c === 1 ? 'x²' : c === -1 ? M + 'x²' : n(c) + 'x²';
// a polynomial a x² + b x + c written in order, skipping zero terms
const poly = (a, b, c, v) => {
  v = v || 'x';
  const parts = [];
  if (a) parts.push(a === 1 ? v + '²' : a === -1 ? M + v + '²' : n(a) + v + '²');
  if (b) parts.push(parts.length ? (b > 0 ? '+ ' + tm(b, v) : M + ' ' + tm(-b, v)) : tm(b, v));
  if (c) parts.push(parts.length ? (c > 0 ? '+ ' + c : M + ' ' + (-c)) : n(c));
  return parts.join(' ') || '0';
};
const bin = (p, v) => `(${v || 'x'} ${p >= 0 ? '+ ' + p : M + ' ' + (-p)})`;   // (x + p)
const binA = (a, p, v) => `(${tm(a, v || 'x')} ${p >= 0 ? '+ ' + p : M + ' ' + (-p)})`;   // (ax + p)
const sqrtOf = (k) => `√${k}`;
const rad = (c, k) => c === 1 ? sqrtOf(k) : n(c) + sqrtOf(k);   // c√k

// ======================================================================= number: radicals and conversions
T['num-unit-conversion'] = [
  { name: 'feet to inches', level: 1, topic: 'number', moves: ['multiply-signed', 'unit-rate'], make(r) {
    const f = ri(r, 2, 9);
    return { text: `Simplify ${f} · 12`, solution: [n(f * 12)], sample: [n(f + 12)], mistake: 'arithmetic' };
  } },
  { name: 'minutes to hours', level: 2, topic: 'number', moves: ['unit-rate'], make(r) {
    const h = pick(r, [2, 3, 4, 5, 6, 7, 8]);
    return { text: `Simplify ${h * 60}/60`, solution: [n(h)], sample: [n(h * 60 * 60)], mistake: 'arithmetic' };
  } },
  { name: 'two factors', level: 3, topic: 'number', moves: ['unit-rate', 'multiply-signed'], make(r) {
    const h = ri(r, 2, 5), mph = pick(r, [30, 40, 50, 60]);
    return { text: `Simplify ${h} · ${mph} · 5280`, solution: [`${h * mph} · 5280`, n(h * mph * 5280)], sample: [`${h * mph} · 5280`, n(h * mph * 528)], mistake: 'arithmetic' };
  } },
  { name: 'yards to feet', level: 1, topic: 'word', word: true, moves: ['unit-rate'], make(r) {
    const y = ri(r, 3, 12);
    return numStory('A field in feet', 'Un campo en pies', `A field is ${y} yards long. There are 3 feet in a yard. How long is the field in feet?`, `Un campo mide ${y} yardas de largo. Una yarda tiene 3 pies. ¿Cuánto mide el campo en pies?`, `Simplify ${y} · 3`, [n(y * 3)], [num(y / 3)], 'arithmetic');
  } },
  { name: 'cm to meters', level: 2, topic: 'word', word: true, moves: ['unit-rate'], make(r) {
    const m = pick(r, [2, 3, 4, 5, 6, 8, 9]), cm = m * 100 + pick(r, [0, 50]);
    return numStory('A rope in meters', 'Una cuerda en metros', `A rope is ${cm} centimeters long. There are 100 centimeters in a meter. How long is the rope in meters?`, `Una cuerda mide ${cm} centímetros. Un metro tiene 100 centímetros. ¿Cuánto mide la cuerda en metros?`, `Simplify ${cm}/100`, [num(cm / 100)], [n(cm * 100)], 'arithmetic');
  } },
  { name: 'hours to seconds', level: 3, topic: 'word', word: true, moves: ['unit-rate', 'multiply-signed'], make(r) {
    const h = ri(r, 2, 4);
    return numStory('A movie in seconds', 'Una película en segundos', `A movie lasts ${h} hours. An hour has 60 minutes and a minute has 60 seconds. How many seconds is that?`, `Una película dura ${h} horas. Una hora tiene 60 minutos y un minuto tiene 60 segundos. ¿Cuántos segundos son?`, `Simplify ${h} · 60 · 60`, [`${h * 60} · 60`, n(h * 3600)], [`${h * 60} · 60`, n(h * 60 + 60)], 'arithmetic');
  } }
];

T['num-simplify-sqrt'] = [
  { name: 'one square factor', level: 1, topic: 'number', moves: ['factor', 'square-root'], make(r) {
    const s = pick(r, [2, 3, 4, 5]), k = pick(r, [2, 3, 5, 6, 7]);
    return { text: `Simplify √${s * s * k}`, solution: [`√(${s * s} · ${k})`, rad(s, k)], sample: [`√(${s * s} · ${k})`, rad(s * s, k)], mistake: 'arithmetic' };
  } },
  { name: 'straight to the answer', level: 2, topic: 'number', moves: ['square-root'], make(r) {
    const s = pick(r, [2, 3, 5, 6]), k = pick(r, [2, 3, 5, 7, 10]);
    return { text: `Simplify √${s * s * k}`, solution: [rad(s, k)], sample: [rad(s, s * k)], mistake: 'arithmetic' };
  } },
  { name: 'number in front', level: 3, topic: 'number', moves: ['factor', 'square-root', 'multiply-signed'], make(r) {
    const c = ri(r, 2, 5), s = pick(r, [2, 3, 4]), k = pick(r, [2, 3, 5, 7]); if (c + s === c * s) return null;
    return { text: `Simplify ${c}√${s * s * k}`, solution: [`${c} · ${s}√${k}`, rad(c * s, k)], sample: [`${c} · ${s}√${k}`, rad(c + s, k)], mistake: 'arithmetic' };
  } },
  { name: 'square garden', level: 1, topic: 'word', word: true, moves: ['factor', 'square-root'], make(r) {
    const s = pick(r, [2, 3, 4, 5]), k = pick(r, [2, 3, 5]);
    return numStory('A square patio', 'Un patio cuadrado', `A square patio has an area of ${s * s * k} square meters. Write the length of one side in simplest radical form.`, `Un patio cuadrado tiene un área de ${s * s * k} metros cuadrados. Escribe la longitud de un lado en su forma radical más simple.`, `Simplify √${s * s * k}`, [`√(${s * s} · ${k})`, rad(s, k)], [`√(${s * s} · ${k})`, rad(s * s, k)], 'arithmetic');
  } },
  { name: 'diagonal', level: 2, topic: 'word', word: true, moves: ['square-root'], make(r) {
    const s = pick(r, [2, 3, 5, 6]), k = pick(r, [2, 3, 5]);
    return numStory('A diagonal', 'Una diagonal', `The diagonal of a screen is √${s * s * k} inches long. Write that length in simplest radical form.`, `La diagonal de una pantalla mide √${s * s * k} pulgadas. Escribe esa longitud en su forma radical más simple.`, `Simplify √${s * s * k}`, [rad(s, k)], [rad(s, s * k)], 'arithmetic');
  } },
  { name: 'cube side', level: 3, topic: 'word', word: true, moves: ['factor', 'square-root', 'multiply-signed'], make(r) {
    const c = ri(r, 2, 4), s = pick(r, [2, 3, 4]), k = pick(r, [2, 3, 5]); if (c + s === c * s) return null;
    return numStory('Four square tiles', 'Cuatro losetas cuadradas', `${c} square tiles each have an area of ${s * s * k} square inches. Write the total length of their sides laid in a row in simplest radical form.`, `${c} losetas cuadradas tienen cada una un área de ${s * s * k} pulgadas cuadradas. Escribe la longitud total de sus lados puestos en fila en su forma radical más simple.`, `Simplify ${c}√${s * s * k}`, [`${c} · ${s}√${k}`, rad(c * s, k)], [`${c} · ${s}√${k}`, rad(c + s, k)], 'arithmetic');
  } }
];

T['num-add-sub-radicals'] = [
  { name: 'same root', level: 1, topic: 'number', moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 2, 7), b = ri(r, 1, 6), k = pick(r, [2, 3, 5, 7]);
    return { text: `Simplify ${a}√${k} + ${b}√${k}`, solution: [rad(a + b, k)], sample: [rad(a + b, 2 * k)], mistake: 'combine-unlike' };
  } },
  { name: 'subtract same root', level: 1, topic: 'number', moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 4, 9), b = ri(r, 1, a - 2), k = pick(r, [2, 3, 5, 6]);
    return { text: `Simplify ${a}√${k} ${M} ${b}√${k}`, solution: [rad(a - b, k)], sample: [rad(b - a, k)], mistake: 'sign-slip' };
  } },
  { name: 'simplify one first', level: 2, topic: 'number', moves: ['square-root', 'combine-like-terms'], make(r) {
    const s = pick(r, [2, 3]), k = pick(r, [2, 3, 5]), b = ri(r, 1, 5);
    return { text: `Simplify √${s * s * k} + ${b}√${k}`, solution: [`${s}√${k} + ${b}√${k}`, rad(s + b, k)], sample: [`${s}√${k} + ${b}√${k}`, rad(s + b, 2 * k)], mistake: 'combine-unlike' };
  } },
  { name: 'simplify both', level: 3, topic: 'number', moves: ['square-root', 'combine-like-terms'], make(r) {
    const s1 = pick(r, [2, 3]), s2 = pick(r, [2, 3, 4].filter((x) => x !== s1)), k = pick(r, [2, 3, 5]);
    return { text: `Simplify √${s1 * s1 * k} + √${s2 * s2 * k}`, solution: [`${s1}√${k} + ${s2}√${k}`, rad(s1 + s2, k)], sample: [`√${s1 * s1 * k + s2 * s2 * k}`], mistake: 'arithmetic' };
  } },
  { name: 'nothing to combine', level: 3, topic: 'number', moves: ['square-root', 'combine-like-terms'], make(r) {
    const s = pick(r, [2, 3]), k = pick(r, [2, 3]), j = pick(r, [5, 7]), b = ri(r, 1, 4);
    return { text: `Simplify √${s * s * k} + ${b}√${j}`, solution: [`${s}√${k} + ${b}√${j}`], sample: [rad(s + b, k * j)], mistake: 'combine-unlike' };
  } },
  { name: 'two boards', level: 1, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 1, 5), k = pick(r, [2, 3, 5]);
    return numStory('Two boards end to end', 'Dos tablas una tras otra', `One board is ${a}√${k} feet long and another is ${b}√${k} feet long. How long are they end to end, in simplest radical form?`, `Una tabla mide ${a}√${k} pies y otra mide ${b}√${k} pies. ¿Cuánto miden una tras otra, en su forma radical más simple?`, `Simplify ${a}√${k} + ${b}√${k}`, [rad(a + b, k)], [rad(a + b, 2 * k)], 'combine-unlike');
  } },
  { name: 'ribbon cut', level: 2, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 5, 9), b = ri(r, 1, a - 2), k = pick(r, [2, 3, 5]);
    return numStory('Ribbon cut off', 'Cinta cortada', `A ribbon is ${a}√${k} inches long. Lee cuts off ${b}√${k} inches. How much is left, in simplest radical form?`, `Una cinta mide ${a}√${k} pulgadas. Lee corta ${b}√${k} pulgadas. ¿Cuánto queda, en su forma radical más simple?`, `Simplify ${a}√${k} ${M} ${b}√${k}`, [rad(a - b, k)], [rad(b - a, k)], 'sign-slip');
  } },
  { name: 'two square rugs', level: 3, topic: 'word', word: true, moves: ['square-root', 'combine-like-terms'], make(r) {
    const s1 = 2, s2 = 3, k = pick(r, [2, 3, 5]);
    return numStory('Two square rugs', 'Dos tapetes cuadrados', `Two square rugs have areas of ${s1 * s1 * k} and ${s2 * s2 * k} square feet. Side by side, how long are they together, in simplest radical form?`, `Dos tapetes cuadrados tienen áreas de ${s1 * s1 * k} y ${s2 * s2 * k} pies cuadrados. Uno junto al otro, ¿cuánto miden juntos, en su forma radical más simple?`, `Simplify √${s1 * s1 * k} + √${s2 * s2 * k}`, [`${s1}√${k} + ${s2}√${k}`, rad(s1 + s2, k)], [`√${s1 * s1 * k + s2 * s2 * k}`], 'arithmetic');
  } }
];

T['num-mult-div-radicals'] = [
  { name: 'root times root', level: 1, topic: 'number', moves: ['square-root', 'multiply-signed'], make(r) {
    const a = pick(r, [2, 3, 5]), b = pick(r, [2, 3, 5, 6, 8]); if (a === b) return null;
    const p = a * b, s = [2, 3, 4, 5].filter((x) => p % (x * x) === 0).pop() || 1;
    return { text: `Simplify √${a} · √${b}`, solution: s === 1 ? [`√${p}`] : [`√${p}`, p === s * s ? n(s) : rad(s, p / (s * s))], sample: [`√${a + b}`], mistake: 'arithmetic' };
  } },
  { name: 'numbers in front', level: 2, topic: 'number', moves: ['multiply-signed', 'square-root'], make(r) {
    const c = ri(r, 2, 4), d = ri(r, 2, 4), a = pick(r, [2, 3]), b = pick(r, [6, 10, 15].filter((x) => x % a === 0)); if (c + d === c * d) return null;
    const p = a * b;   // a·b = a²·(b/a)
    return { text: `Simplify ${c}√${a} · ${d}√${b}`, solution: [`${c * d}√${p}`, rad(c * d * a, b / a)], sample: [`${c + d}√${p}`, rad((c + d) * a, b / a)], mistake: 'arithmetic' };
  } },
  { name: 'divide roots', level: 2, topic: 'number', moves: ['square-root'], make(r) {
    const s = pick(r, [2, 3, 4, 5]), b = pick(r, [2, 3, 5]);
    return { text: `Simplify √${s * s * b}/√${b}`, solution: [`√${s * s}`, n(s)], sample: [`√${s * s}`, n(s * s)], mistake: 'arithmetic' };
  } },
  { name: 'root times a sum', level: 3, topic: 'number', moves: ['distribute', 'square-root'], make(r) {
    const a = pick(r, [2, 3, 5]), k = ri(r, 1, 4), s = pick(r, [2, 3]);
    return { text: `Simplify √${a}(√${a * s * s} + ${k})`, solution: [`√${a * a * s * s} + ${k}√${a}`, `${a * s} + ${k}√${a}`], sample: [`√${a * a * s * s} + ${k}`], mistake: 'distribute-partial' };
  } },
  { name: 'quotient with numbers', level: 3, topic: 'number', moves: ['multiply-signed', 'square-root'], make(r) {
    const q = ri(r, 2, 5), d = ri(r, 2, 4), s = pick(r, [2, 3]), b = pick(r, [2, 3, 5]);
    return { text: `Simplify ${q * d}√${s * s * b}/(${d}√${b})`, solution: [`${q}√${s * s}`, n(q * s)], sample: [`${q}√${s * s}`, n(q * s * s)], mistake: 'arithmetic' };
  } },
  { name: 'rectangle area', level: 1, topic: 'word', word: true, moves: ['square-root', 'multiply-signed'], make(r) {
    const a = pick(r, [2, 3]), s = pick(r, [2, 3]);
    return numStory('Area of a rectangle', 'Área de un rectángulo', `A rectangle is √${a} inches wide and √${a * s * s} inches long. Write its area in simplest radical form.`, `Un rectángulo mide √${a} pulgadas de ancho y √${a * s * s} pulgadas de largo. Escribe su área en su forma radical más simple.`, `Simplify √${a} · √${a * s * s}`, [`√${a * a * s * s}`, n(a * s)], [`√${a + a * s * s}`], 'arithmetic');
  } },
  { name: 'tiles across', level: 2, topic: 'word', word: true, moves: ['square-root'], make(r) {
    const s = pick(r, [2, 3, 4, 5]), b = pick(r, [2, 3, 5]);
    return numStory('Tiles across a floor', 'Losetas a lo ancho', `A floor is √${s * s * b} feet across and each tile is √${b} feet wide. How many tiles fit across?`, `Un piso mide √${s * s * b} pies de ancho y cada loseta mide √${b} pies. ¿Cuántas losetas caben a lo ancho?`, `Simplify √${s * s * b}/√${b}`, [`√${s * s}`, n(s)], [`√${s * s}`, n(s * s)], 'arithmetic');
  } },
  { name: 'fence around', level: 3, topic: 'word', word: true, moves: ['multiply-signed', 'square-root'], make(r) {
    const c = ri(r, 2, 4), a = pick(r, [2, 3]), s = pick(r, [2, 3]);
    return numStory('Rows of a garden', 'Filas de un jardín', `A garden has ${c} rows, each √${a} meters wide and √${a * s * s} meters long. Write its total area in simplest form.`, `Un jardín tiene ${c} filas, cada una de √${a} metros de ancho y √${a * s * s} metros de largo. Escribe su área total en su forma más simple.`, `Simplify ${c} · √${a} · √${a * s * s}`, [`${c}√${a * a * s * s}`, n(c * a * s)], [`${c}√${a + a * s * s}`], 'arithmetic');
  } }
];

T['num-rationalize'] = [
  { name: 'number over root', level: 1, topic: 'number', moves: ['multiply-signed', 'square-root'], make(r) {
    const b = pick(r, [2, 3, 5, 7]), a = b * ri(r, 1, 3);
    return { text: `Simplify ${a}/√${b}`, solution: [`${a}√${b}/${b}`, rad(a / b, b)], sample: [`${a}√${b}/${b * b}`], mistake: 'arithmetic' };
  } },
  { name: 'does not cancel', level: 2, topic: 'number', moves: ['multiply-signed', 'square-root'], make(r) {
    const b = pick(r, [2, 3, 5]), a = pick(r, [1, 4, 7].filter((x) => x % b));
    return { text: `Simplify ${a}/√${b}`, solution: [`${a}√${b}/${b}`], sample: [`${a}√${b}/${b * b}`], mistake: 'arithmetic' };
  } },
  { name: 'root over root', level: 3, topic: 'number', moves: ['multiply-signed', 'square-root'], make(r) {
    const a = pick(r, [2, 3, 5]), b = pick(r, [2, 3, 5, 7].filter((x) => x !== a));
    return { text: `Simplify √${a}/√${b}`, solution: [`√${a * b}/${b}`], sample: [`√${a * b}/√${b * b}`.replace('/√' + b * b, '/' + b * b)], mistake: 'arithmetic' };
  } },
  { name: 'height of a triangle', level: 1, topic: 'word', word: true, moves: ['multiply-signed', 'square-root'], make(r) {
    const b = pick(r, [2, 3, 5]), a = b * ri(r, 1, 3);
    return numStory('A height', 'Una altura', `A triangle's height works out to ${a}/√${b} centimeters. Write it with no root in the denominator.`, `La altura de un triángulo resulta ${a}/√${b} centímetros. Escríbela sin raíz en el denominador.`, `Simplify ${a}/√${b}`, [`${a}√${b}/${b}`, rad(a / b, b)], [`${a}√${b}/${b * b}`], 'arithmetic');
  } },
  { name: 'speed', level: 2, topic: 'word', word: true, moves: ['multiply-signed', 'square-root'], make(r) {
    const b = pick(r, [2, 3, 5]), a = pick(r, [1, 4, 7].filter((x) => x % b));
    return numStory('A speed', 'Una velocidad', `A formula gives a speed of ${a}/√${b} meters per second. Write it with no root in the denominator.`, `Una fórmula da una velocidad de ${a}/√${b} metros por segundo. Escríbela sin raíz en el denominador.`, `Simplify ${a}/√${b}`, [`${a}√${b}/${b}`], [`${a}√${b}/${b * b}`], 'arithmetic');
  } },
  { name: 'ratio of sides', level: 3, topic: 'word', word: true, moves: ['multiply-signed', 'square-root'], make(r) {
    const a = pick(r, [2, 3, 5]), b = pick(r, [2, 3, 5, 7].filter((x) => x !== a));
    return numStory('A ratio of sides', 'Una razón de lados', `Two sides of a triangle measure √${a} and √${b}. Write the ratio √${a}/√${b} with no root in the denominator.`, `Dos lados de un triángulo miden √${a} y √${b}. Escribe la razón √${a}/√${b} sin raíz en el denominador.`, `Simplify √${a}/√${b}`, [`√${a * b}/${b}`], [`√${a * b}/${b * b}`], 'arithmetic');
  } }
];

// ======================================================================= expressions: polynomials
T['expr-poly-standard-form'] = [
  { name: 'reorder two kinds', level: 1, topic: 'expression', moves: ['combine-like-terms', 'rewrite-form'], make(r) {
    // two x terms to put together (so there is a move to make), then the order
    const b1 = ri(r, 2, 6), b2 = ri(r, 1, 6), a = nz(r, 2, 5), c = nz(r, -9, 9); if (b1 === b2) return null;
    return { text: `Simplify ${b1}x + ${c > 0 ? c : '(' + n(c) + ')'} + ${a}x² + ${b2}x`.replace('+ (' + n(c) + ')', M + ' ' + (-c)), solution: [poly(a, b1 + b2, c)], sample: [poly(a, -(b1 + b2), c)], mistake: 'sign-slip' };
  } },
  { name: 'combine then order', level: 2, topic: 'expression', moves: ['combine-like-terms', 'rewrite-form'], make(r) {
    const a1 = ri(r, 1, 4), a2 = ri(r, 1, 4), b1 = ri(r, 2, 7), b2 = ri(r, 1, b1 - 1), c = nz(r, -8, 8);
    return { text: `Simplify ${b1}x ${c > 0 ? '+ ' + c : M + ' ' + (-c)} + ${sq(a1)} ${M} ${tm(b2, 'x')} + ${sq(a2)}`, solution: [poly(a1 + a2, b1 - b2, c)], sample: [poly(a1 + a2, b1 + b2, c)], mistake: 'sign-slip' };
  } },
  { name: 'three kinds mixed', level: 3, topic: 'expression', moves: ['combine-like-terms', 'rewrite-form'], make(r) {
    const a = ri(r, 2, 5), b = nz(r, -6, 6), c1 = ri(r, 1, 9), c2 = ri(r, 1, 9), d = ri(r, 1, 4);
    return { text: `Simplify ${c1} + ${tm(b, 'x')} ${M} ${sq(d)} + ${sq(a)} ${M} ${c2}`, solution: [`${sq(a - d)} ${b > 0 ? '+ ' + tm(b, 'x') : M + ' ' + tm(-b, 'x')} ${c1 - c2 >= 0 ? '+ ' + (c1 - c2) : M + ' ' + (c2 - c1)}`.replace(/ \+ 0$/, ''), poly(a - d, b, c1 - c2)].filter((x, i, arr) => arr.indexOf(x) === i), sample: [poly(a + d, b, c1 - c2)], mistake: 'sign-slip' };
  } },
  { name: 'ball height', level: 1, topic: 'word', word: true, moves: ['rewrite-form'], make(r) {
    const v = pick(r, [20, 30, 40]), h = ri(r, 2, 6);
    return numStory('A tossed ball', 'Una pelota lanzada', `A ball's height is ${h} + ${v}t ${M} 16t² feet after t seconds. Write the expression in standard form, highest power first.`, `La altura de una pelota es ${h} + ${v}t ${M} 16t² pies después de t segundos. Escribe la expresión en forma estándar, con la potencia más alta primero.`, `Simplify ${h} + ${v}t ${M} 16t²`, [`${M}16t² + ${v}t + ${h}`], [`16t² + ${v}t + ${h}`], 'sign-slip');
  } },
  { name: 'two parts of a cost', level: 2, topic: 'word', word: true, moves: ['combine-like-terms', 'rewrite-form'], make(r) {
    const a = ri(r, 2, 4), b1 = ri(r, 3, 8), b2 = ri(r, 1, b1 - 1), c = ri(r, 5, 20);
    return numStory('Two parts of a cost', 'Dos partes de un costo', `A cost has two parts: ${b1}x + ${c} dollars and ${a}x² ${M} ${b2}x dollars. Write the total in standard form.`, `Un costo tiene dos partes: ${b1}x + ${c} dólares y ${a}x² ${M} ${b2}x dólares. Escribe el total en forma estándar.`, `Simplify ${b1}x + ${c} + ${a}x² ${M} ${b2}x`, [poly(a, b1 - b2, c)], [poly(a, b1 + b2, c)], 'sign-slip');
  } },
  { name: 'area pieces', level: 3, topic: 'word', word: true, moves: ['combine-like-terms', 'rewrite-form'], make(r) {
    const a1 = ri(r, 1, 3), a2 = ri(r, 1, 3), b = ri(r, 2, 6), c = ri(r, 1, 9);
    return numStory('Pieces of a floor plan', 'Piezas de un plano', `A floor plan has areas of ${b}x + ${c}, ${sq(a1)} and ${sq(a2)} ${M} ${c} square feet. Write the total area in standard form.`, `Un plano tiene áreas de ${b}x + ${c}, ${sq(a1)} y ${sq(a2)} ${M} ${c} pies cuadrados. Escribe el área total en forma estándar.`, `Simplify ${b}x + ${c} + ${sq(a1)} + ${sq(a2)} ${M} ${c}`, [poly(a1 + a2, b, 0)], [poly(a1 + a2, b, 2 * c)], 'sign-slip');
  } }
];

T['expr-add-sub-poly'] = [
  { name: 'add two', level: 1, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const a1 = ri(r, 1, 4), b1 = nz(r, -6, 6), c1 = nz(r, -9, 9), a2 = ri(r, 1, 4), b2 = nz(r, -6, 6), c2 = nz(r, -9, 9); if (b1 + b2 === 0 || c1 + c2 === 0) return null;
    return { text: `Simplify (${poly(a1, b1, c1)}) + (${poly(a2, b2, c2)})`, solution: [poly(a1 + a2, b1 + b2, c1 + c2)], sample: [poly(a1 + a2, b1 + b2 + c1 + c2, 0)], mistake: 'combine-unlike' };
  } },
  { name: 'subtract two', level: 2, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const a1 = ri(r, 2, 6), b1 = nz(r, -6, 6), c1 = nz(r, -9, 9), a2 = ri(r, 1, a1 - 1), b2 = nz(r, -6, 6), c2 = nz(r, -9, 9); if (b1 - b2 === 0 || c1 - c2 === 0) return null;
    return { text: `Simplify (${poly(a1, b1, c1)}) ${M} (${poly(a2, b2, c2)})`, solution: [`${poly(a1, b1, c1)} ${poly(-a2, -b2, -c2).replace(/^−/, M + ' ').replace(/^(\d)/, '+ $1')}`, poly(a1 - a2, b1 - b2, c1 - c2)], sample: [`${poly(a1, b1, c1)} ${M} ${poly(a2, b2, c2)}`, poly(a1 - a2, b1 + b2, c1 + c2)], mistake: 'distribute-negative' };
  } },
  { name: 'subtract from', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const a1 = ri(r, 2, 6), b1 = nz(r, -6, 6), a2 = ri(r, 1, a1 - 1), b2 = nz(r, -6, 6), c2 = nz(r, -5, 5); if (b1 - b2 === 0) return null;
    return { text: `Subtract ${poly(a2, b2, c2)} from ${poly(a1, b1, 0)}`, solution: [`${poly(a1, b1, 0)} ${M} (${poly(a2, b2, c2)})`, poly(a1 - a2, b1 - b2, -c2)], sample: [`${poly(a2, b2, c2)} ${M} (${poly(a1, b1, 0)})`, poly(a2 - a1, b2 - b1, c2)], mistake: 'setup-reversed-order' };
  } },
  { name: 'two gardens', level: 1, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const a1 = ri(r, 1, 3), b1 = ri(r, 1, 6), a2 = ri(r, 1, 3), b2 = ri(r, 1, 6), c = ri(r, 2, 9);
    return numStory('Two gardens', 'Dos jardines', `One garden has an area of ${poly(a1, b1, 0)} square meters and another ${poly(a2, b2, c)}. Write their total area as one polynomial.`, `Un jardín tiene un área de ${poly(a1, b1, 0)} metros cuadrados y otro de ${poly(a2, b2, c)}. Escribe el área total como un solo polinomio.`, `Simplify (${poly(a1, b1, 0)}) + (${poly(a2, b2, c)})`, [poly(a1 + a2, b1 + b2, c)], [poly(a1 + a2, b1 + b2 + c, 0)], 'combine-unlike');
  } },
  { name: 'profit', level: 2, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 2, 5), b1 = ri(r, 3, 9), c1 = ri(r, 1, 9), b2 = ri(r, 1, b1 - 1), c2 = ri(r, 1, 9); if (c1 === c2) return null;
    return numStory('Profit', 'Ganancia', `A shop's income is ${poly(a, b1, c1)} dollars and its costs are ${poly(0, b2, c2)} dollars. Write the profit, income minus costs, as one polynomial.`, `Los ingresos de una tienda son ${poly(a, b1, c1)} dólares y sus costos son ${poly(0, b2, c2)} dólares. Escribe la ganancia, ingresos menos costos, como un solo polinomio.`, `Simplify (${poly(a, b1, c1)}) ${M} (${poly(0, b2, c2)})`, [`${poly(a, b1, c1)} ${M} ${b2}x ${M} ${c2}`, poly(a, b1 - b2, c1 - c2)], [`${poly(a, b1, c1)} ${M} ${b2}x + ${c2}`, poly(a, b1 - b2, c1 + c2)], 'distribute-negative');
  } },
  { name: 'leftover material', level: 3, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const a1 = ri(r, 3, 6), b1 = ri(r, 1, 6), a2 = ri(r, 1, a1 - 1), b2 = ri(r, 1, 6), c2 = ri(r, 1, 9); if (b1 === b2) return null;
    return numStory('Leftover fabric', 'Tela sobrante', `A sheet of fabric has an area of ${poly(a1, b1, 0)}. A piece of ${poly(a2, b2, c2)} is cut out. Write the area that is left as one polynomial.`, `Una pieza de tela tiene un área de ${poly(a1, b1, 0)}. Se corta un trozo de ${poly(a2, b2, c2)}. Escribe el área que queda como un solo polinomio.`, `Simplify (${poly(a1, b1, 0)}) ${M} (${poly(a2, b2, c2)})`, [`${poly(a1, b1, 0)} ${M} ${sq(a2)} ${M} ${b2}x ${M} ${c2}`, poly(a1 - a2, b1 - b2, -c2)], [`${poly(a1, b1, 0)} ${M} ${sq(a2)} + ${b2}x + ${c2}`, poly(a1 - a2, b1 + b2, c2)], 'distribute-negative');
  } }
];

const POW = (e) => SUP[e] || ('^' + e);
const mono = (c, e, v) => (c === 1 ? '' : c === -1 ? M : n(c)) + (v || 'x') + (e === 1 ? '' : POW(e));
T['expr-mult-monomials'] = [
  { name: 'two monomials', level: 1, topic: 'expression', moves: ['exponent-rule'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 5), e1 = ri(r, 1, 3), e2 = ri(r, 2, 4); if (e1 + e2 === e1 * e2 || e1 + e2 > 6 || (e1 * e2 > 6 && Math.max(e1, e2) === e1 + e2)) return null;
    return { text: `Simplify (${mono(a, e1)})(${mono(b, e2)})`, solution: [mono(a * b, e1 + e2)], sample: [mono(a * b, e1 * e2 <= 6 ? e1 * e2 : Math.max(e1, e2))], mistake: 'exponent-rules' };
  } },
  { name: 'with a dot', level: 2, topic: 'expression', moves: ['exponent-rule'], make(r) {
    const a = ri(r, 2, 6), b = -ri(r, 2, 5), e1 = ri(r, 2, 4), e2 = ri(r, 1, 3); if (e1 + e2 > 6) return null;
    return { text: `Simplify ${mono(a, e1)} · ${mono(b, e2)}`, solution: [mono(a * b, e1 + e2)], sample: [mono(-a * b, e1 + e2)], mistake: 'sign-slip' };
  } },
  { name: 'three monomials', level: 3, topic: 'expression', moves: ['exponent-rule'], make(r) {
    const a = ri(r, 2, 3), b = ri(r, 2, 4), c = -ri(r, 1, 3), e1 = ri(r, 1, 2), e2 = ri(r, 1, 3), e3 = ri(r, 1, 2); if (e1 + e2 + e3 === Math.min((e1 + e2) * e3, 6) || e1 + e2 + e3 > 6) return null;
    return { text: `Simplify (${mono(a, e1)})(${mono(b, e2)})(${mono(c, e3)})`, solution: [`(${mono(a * b, e1 + e2)})(${mono(c, e3)})`, mono(a * b * c, e1 + e2 + e3)], sample: [`(${mono(a * b, e1 + e2)})(${mono(c, e3)})`, mono(a * b * c, Math.min((e1 + e2) * e3, 6))], mistake: 'exponent-rules' };
  } },
  { name: 'box volume', level: 1, topic: 'word', word: true, moves: ['exponent-rule'], make(r) {
    const a = ri(r, 2, 4), b = ri(r, 2, 5), e = ri(r, 1, 2); if (2 + e === 2 * e) return null;
    return numStory('Volume of a box', 'Volumen de una caja', `A box has a base area of ${mono(a, 2)} square inches and a height of ${mono(b, e)} inches. Write its volume as one term.`, `Una caja tiene una base de ${mono(a, 2)} pulgadas cuadradas y una altura de ${mono(b, e)} pulgadas. Escribe su volumen como un solo término.`, `Simplify ${mono(a, 2)} · ${mono(b, e)}`, [mono(a * b, 2 + e)], [mono(a * b, 2 * e)], 'exponent-rules');   // e ≤ 2: degree ≤ 4
  } },
  { name: 'cells doubling', level: 2, topic: 'word', word: true, moves: ['exponent-rule'], make(r) {
    const a = ri(r, 2, 5), e1 = ri(r, 2, 3), e2 = ri(r, 2, 4); if (e1 + e2 === Math.min(e1 * e2, 6) || e1 + e2 > 6) return null;
    return numStory('Rows of pixels', 'Filas de píxeles', `A screen has ${mono(a, e1)} rows with ${mono(1, e2)} pixels in each row. Write the number of pixels as one term.`, `Una pantalla tiene ${mono(a, e1)} filas con ${mono(1, e2)} píxeles en cada fila. Escribe el número de píxeles como un solo término.`, `Simplify ${mono(a, e1)} · ${mono(1, e2)}`, [mono(a, e1 + e2)], [mono(a, Math.min(e1 * e2, 6))], 'exponent-rules');
  } },
  { name: 'three factors of a prism', level: 3, topic: 'word', word: true, moves: ['exponent-rule'], make(r) {
    const a = ri(r, 2, 3), b = ri(r, 2, 4), e2 = ri(r, 2, 3);
    return numStory('A prism', 'Un prisma', `A prism is ${mono(a, 1)} by ${mono(b, e2)} by x units. Write its volume as one term.`, `Un prisma mide ${mono(a, 1)} por ${mono(b, e2)} por x unidades. Escribe su volumen como un solo término.`, `Simplify ${mono(a, 1)} · ${mono(b, e2)} · x`, [`${mono(a * b, 1 + e2)} · x`, mono(a * b, 2 + e2)], [`${mono(a * b, 1 + e2)} · x`, mono(a * b, 1 + e2)], 'exponent-rules');
  } }
];

T['expr-power-monomial'] = [
  { name: 'square a monomial', level: 1, topic: 'expression', moves: ['power', 'exponent-rule'], make(r) {
    const a = ri(r, 2, 5), e = ri(r, 2, 3);
    return { text: `Simplify (${mono(a, e)})²`, solution: [mono(a * a, 2 * e)], sample: [mono(a, 2 * e)], mistake: 'exponent-rules' };
  } },
  { name: 'cube', level: 2, topic: 'expression', moves: ['power', 'exponent-rule'], make(r) {
    const a = ri(r, 2, 3), e = ri(r, 1, 2);
    return { text: `Simplify (${mono(a, e)})³`, solution: [mono(a * a * a, 3 * e)], sample: [mono(a * a * a, e + 3)], mistake: 'exponent-rules' };
  } },
  { name: 'negative inside', level: 3, topic: 'expression', moves: ['power', 'exponent-rule'], make(r) {
    const a = -ri(r, 2, 4), e = ri(r, 2, 3), p = pick(r, [2, 3]); if (e * p > 6) return null;
    return { text: `Simplify (${mono(a, e)})${POW(p)}`, solution: [mono(Math.pow(a, p), e * p)], sample: [mono(-Math.pow(a, p), e * p)], mistake: 'sign-slip' };
  } },
  { name: 'square tile side', level: 1, topic: 'word', word: true, moves: ['power', 'exponent-rule'], make(r) {
    const a = ri(r, 2, 5), e = ri(r, 1, 3);   // 2e ≤ 6
    return numStory('A square with a side of a term', 'Un cuadrado con lado de un término', `A square has sides of ${mono(a, e)} centimeters. Write its area as one term.`, `Un cuadrado tiene lados de ${mono(a, e)} centímetros. Escribe su área como un solo término.`, `Simplify (${mono(a, e)})²`, [mono(a * a, 2 * e)], [mono(a, 2 * e)], 'exponent-rules');
  } },
  { name: 'cube edge', level: 2, topic: 'word', word: true, moves: ['power', 'exponent-rule'], make(r) {
    const a = ri(r, 2, 3), e = ri(r, 1, 2);
    return numStory('A cube', 'Un cubo', `A cube has edges of ${mono(a, e)} inches. Write its volume as one term.`, `Un cubo tiene aristas de ${mono(a, e)} pulgadas. Escribe su volumen como un solo término.`, `Simplify (${mono(a, e)})³`, [mono(a * a * a, 3 * e)], [mono(a * a * a, e + 3)], 'exponent-rules');
  } },
  { name: 'negative edge formula', level: 3, topic: 'word', word: true, moves: ['power', 'exponent-rule'], make(r) {
    const a = -ri(r, 2, 4), e = ri(r, 2, 3);
    return numStory('A squared term', 'Un término al cuadrado', `A formula squares the term ${mono(a, e)}. Write (${mono(a, e)})² as one term.`, `Una fórmula eleva al cuadrado el término ${mono(a, e)}. Escribe (${mono(a, e)})² como un solo término.`, `Simplify (${mono(a, e)})²`, [mono(a * a, 2 * e)], [mono(-a * a, 2 * e)], 'sign-slip');
  } }
];

T['expr-divide-monomials'] = [
  { name: 'divide', level: 1, topic: 'expression', moves: ['exponent-rule'], make(r) {
    const q = ri(r, 2, 6), b = ri(r, 2, 5), e2 = ri(r, 1, 3), e1 = e2 + ri(r, 1, 3);
    // each monomial in parentheses, "(18x⁴) ÷ (3x²)", so the student sees two whole terms divided (the engine reads
    // both forms the same way)
    return { text: `Simplify (${mono(q * b, e1)}) ÷ (${mono(b, e2)})`, solution: [mono(q, e1 - e2)], sample: [mono(q, e1 + e2 <= 6 ? e1 + e2 : e1)], mistake: 'exponent-rules' };
  } },
  { name: 'fraction bar', level: 2, topic: 'expression', moves: ['exponent-rule'], make(r) {
    const q = ri(r, 2, 6), b = ri(r, 2, 4), e2 = ri(r, 2, 4), e1 = e2 + ri(r, 1, 2); if (e1 > 6) return null;
    return { text: `Simplify ${mono(q * b, e1)}/(${mono(b, e2)})`, solution: [mono(q, e1 - e2)], sample: [mono(q, e1 + e2 <= 6 ? e1 + e2 : e1)], mistake: 'exponent-rules' };
  } },
  { name: 'zero exponent', level: 3, topic: 'expression', moves: ['exponent-rule'], make(r) {
    const q = ri(r, 2, 5), b = ri(r, 2, 4), e = ri(r, 2, 5);
    return { text: `Simplify (${mono(q * b, e)}) ÷ (${mono(b, e)})`, solution: [n(q)], sample: [mono(q, 1)], mistake: 'exponent-rules' };
  } },
  { name: 'rows of seats', level: 1, topic: 'word', word: true, moves: ['exponent-rule'], make(r) {
    const q = ri(r, 2, 6), b = ri(r, 2, 4), e2 = ri(r, 1, 2), e1 = e2 + ri(r, 1, 2);
    return numStory('Seats per row', 'Asientos por fila', `A hall has ${mono(q * b, e1)} seats in ${mono(b, e2)} equal rows. Write the number of seats per row as one term.`, `Una sala tiene ${mono(q * b, e1)} asientos en ${mono(b, e2)} filas iguales. Escribe el número de asientos por fila como un solo término.`, `Simplify ${mono(q * b, e1)} ÷ ${mono(b, e2)}`, [mono(q, e1 - e2)], [mono(q, e1 + e2 <= 6 ? e1 + e2 : e1)], 'exponent-rules');
  } },
  { name: 'height of a box', level: 2, topic: 'word', word: true, moves: ['exponent-rule'], make(r) {
    const q = ri(r, 2, 5), b = ri(r, 2, 4), e2 = 2, e1 = e2 + ri(r, 1, 3);
    return numStory('Height of a box', 'Altura de una caja', `A box has a volume of ${mono(q * b, e1)} and a base area of ${mono(b, e2)}. Write its height as one term.`, `Una caja tiene un volumen de ${mono(q * b, e1)} y una base de ${mono(b, e2)}. Escribe su altura como un solo término.`, `Simplify ${mono(q * b, e1)}/(${mono(b, e2)})`, [mono(q, e1 - e2)], [mono(q, e1 - 1)], 'exponent-rules');
  } },
  { name: 'same power', level: 3, topic: 'word', word: true, moves: ['exponent-rule'], make(r) {
    const q = ri(r, 2, 5), b = ri(r, 2, 4), e = ri(r, 2, 4);
    return numStory('Boxes of the same size', 'Cajas del mismo tamaño', `${mono(q * b, e)} marbles are packed into boxes that hold ${mono(b, e)} each. Write the number of boxes as simply as you can.`, `${mono(q * b, e)} canicas se guardan en cajas de ${mono(b, e)} cada una. Escribe el número de cajas lo más simple que puedas.`, `Simplify ${mono(q * b, e)} ÷ ${mono(b, e)}`, [n(q)], [mono(q, 1)], 'exponent-rules');
  } }
];

T['expr-mono-times-poly'] = [
  { name: 'x times binomial', level: 1, topic: 'expression', moves: ['distribute', 'exponent-rule'], make(r) {
    const a = ri(r, 2, 5), b = nz(r, -7, 7);
    return { text: `Simplify x(${lin(a, b, 'x')})`, solution: [poly(a, b, 0)], sample: [`${sq(a)} ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`], mistake: 'distribute-partial' };
  } },
  { name: 'kx times binomial', level: 2, topic: 'expression', moves: ['distribute', 'exponent-rule'], make(r) {
    const k = ri(r, 2, 5), a = ri(r, 2, 5), b = nz(r, -6, 6);
    return { text: `Simplify ${k}x(${lin(a, b, 'x')})`, solution: [poly(k * a, k * b, 0)], sample: [poly(k * a, b, 0)], mistake: 'distribute-partial' };
  } },
  { name: 'negative monomial', level: 2, topic: 'expression', moves: ['distribute', 'exponent-rule'], make(r) {
    const k = -ri(r, 2, 4), a = ri(r, 1, 4), b = ri(r, 1, 6);
    return { text: `Simplify ${tm(k, 'x')}(${lin(a, -b, 'x')})`, solution: [poly(k * a, -k * b, 0)], sample: [poly(k * a, k * b, 0)], mistake: 'distribute-negative' };
  } },
  { name: 'trinomial', level: 3, topic: 'expression', moves: ['distribute', 'exponent-rule'], make(r) {
    const k = ri(r, 2, 4), a = ri(r, 1, 3), b = nz(r, -5, 5), c = nz(r, -6, 6);
    return { text: `Simplify ${k}x(${poly(a, b, c)})`, solution: [`${mono(k * a, 3)} ${k * b > 0 ? '+ ' + mono(k * b, 2) : M + ' ' + mono(-k * b, 2)} ${k * c > 0 ? '+ ' + tm(k * c, 'x') : M + ' ' + tm(-k * c, 'x')}`], sample: [`${mono(k * a, 3)} ${k * b > 0 ? '+ ' + mono(k * b, 2) : M + ' ' + mono(-k * b, 2)} ${c > 0 ? '+ ' + tm(c, 'x') : M + ' ' + tm(-c, 'x')}`], mistake: 'distribute-partial' };
  } },
  { name: 'rectangle area', level: 1, topic: 'word', word: true, moves: ['distribute', 'exponent-rule'], make(r) {
    const a = ri(r, 1, 4), b = ri(r, 1, 7);
    return numStory('Area of a long rectangle', 'Área de un rectángulo largo', `A rectangle is x meters wide and ${lin(a, b, 'x')} meters long. Write its area with no parentheses.`, `Un rectángulo mide x metros de ancho y ${lin(a, b, 'x')} metros de largo. Escribe su área sin paréntesis.`, `Simplify x(${lin(a, b, 'x')})`, [poly(a, b, 0)], [`${sq(a)} + ${b}`], 'distribute-partial');
  } },
  { name: 'rows of tiles', level: 2, topic: 'word', word: true, moves: ['distribute', 'exponent-rule'], make(r) {
    const k = ri(r, 2, 5), a = ri(r, 2, 4), b = ri(r, 1, 6);
    return numStory('Tiles in rows', 'Losetas en filas', `A floor has ${k}x rows of tiles with ${lin(a, b, 'x')} tiles in each row. Write the number of tiles with no parentheses.`, `Un piso tiene ${k}x filas de losetas con ${lin(a, b, 'x')} losetas en cada fila. Escribe el número de losetas sin paréntesis.`, `Simplify ${k}x(${lin(a, b, 'x')})`, [poly(k * a, k * b, 0)], [poly(k * a, b, 0)], 'distribute-partial');
  } },
  { name: 'cost taken away', level: 3, topic: 'word', word: true, moves: ['distribute', 'exponent-rule'], make(r) {
    const k = ri(r, 2, 4), a = ri(r, 1, 4), b = ri(r, 1, 6);
    return numStory('A loss per box', 'Una pérdida por caja', `Each of ${k}x boxes loses ${lin(a, -b, 'x')} dollars. Write the total change as ${M}${k}x(${lin(a, -b, 'x')}) with no parentheses.`, `Cada una de ${k}x cajas pierde ${lin(a, -b, 'x')} dólares. Escribe el cambio total como ${M}${k}x(${lin(a, -b, 'x')}) sin paréntesis.`, `Simplify ${M}${k}x(${lin(a, -b, 'x')})`, [poly(-k * a, k * b, 0)], [poly(-k * a, -k * b, 0)], 'distribute-negative');
  } }
];

// (x + p)(x + q) with its expansion
const prodLines = (p, q, a, b) => {
  a = a || 1; b = b || 1;
  const t2 = a * q, t3 = b * p, mid = t2 + t3;
  const four = `${sq(a * b)} ${t2 >= 0 ? '+ ' + tm(t2, 'x') : M + ' ' + tm(-t2, 'x')} ${t3 >= 0 ? '+ ' + tm(t3, 'x') : M + ' ' + tm(-t3, 'x')} ${p * q >= 0 ? '+ ' + p * q : M + ' ' + (-p * q)}`;
  return { four, done: poly(a * b, mid, p * q), mid };
};
T['expr-binomial-product'] = [
  { name: 'both plus', level: 1, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 6), q = ri(r, 1, 6), L = prodLines(p, q);
    return { text: `Simplify ${bin(p)}${bin(q)}`, solution: [L.four, L.done], sample: [poly(1, 0, p * q)], mistake: 'square-binomial' };
  } },
  { name: 'one minus', level: 2, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 7), q = -ri(r, 1, 7), L = prodLines(p, q); if (L.mid === 0) return null;
    return { text: `Simplify ${bin(p)}${bin(q)}`, solution: [L.four, L.done], sample: [L.four, poly(1, -L.mid, p * q)], mistake: 'sign-slip' };
  } },
  { name: 'leading coefficient', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 2, 4), p = nz(r, -5, 5), q = nz(r, -5, 5), L = prodLines(p, q, a, 1); if (L.mid === 0) return null;
    return { text: `Simplify ${binA(a, p)}${bin(q)}`, solution: [L.four, L.done], sample: [`${sq(a)} ${a * q >= 0 ? '+ ' + tm(a * q, 'x') : M + ' ' + tm(-a * q, 'x')} ${p * q >= 0 ? '+ ' + p * q : M + ' ' + (-p * q)}`], mistake: 'distribute-partial' };
  } },
  { name: 'both negative', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = -ri(r, 1, 6), q = -ri(r, 1, 6), L = prodLines(p, q);
    return { text: `Simplify ${bin(p)}${bin(q)}`, solution: [L.four, L.done], sample: [L.four, poly(1, L.mid, -p * q)], mistake: 'sign-slip' };
  } },
  { name: 'garden with a path', level: 1, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 5), q = ri(r, 1, 5), L = prodLines(p, q); if (p === q) return null;
    return numStory('A garden with a border', 'Un jardín con borde', `A square garden x meters on a side gets a border, so it is ${bin(p)} by ${bin(q)} meters. Write the new area with no parentheses.`, `Un jardín cuadrado de x metros de lado recibe un borde, y queda de ${bin(p)} por ${bin(q)} metros. Escribe el área nueva sin paréntesis.`, `Simplify ${bin(p)}${bin(q)}`, [L.four, L.done], [poly(1, 0, p * q)], 'square-binomial');
  } },
  { name: 'photo frame', level: 2, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 2, 7), q = -ri(r, 1, 6), L = prodLines(p, q); if (L.mid === 0) return null;
    return numStory('A photo', 'Una foto', `A photo is ${bin(p)} inches wide and ${bin(q)} inches tall. Write its area with no parentheses.`, `Una foto mide ${bin(p)} pulgadas de ancho y ${bin(q)} pulgadas de alto. Escribe su área sin paréntesis.`, `Simplify ${bin(p)}${bin(q)}`, [L.four, L.done], [L.four, poly(1, -L.mid, p * q)], 'sign-slip');
  } },
  { name: 'room', level: 3, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 2, 3), p = ri(r, 1, 4), q = ri(r, 1, 5), L = prodLines(p, q, a, 1);
    return numStory('A room', 'Una habitación', `A room is ${binA(a, p)} feet long and ${bin(q)} feet wide. Write its area with no parentheses.`, `Una habitación mide ${binA(a, p)} pies de largo y ${bin(q)} pies de ancho. Escribe su área sin paréntesis.`, `Simplify ${binA(a, p)}${bin(q)}`, [L.four, L.done], [`${sq(a)} + ${tm(a * q, 'x')} + ${p * q}`], 'distribute-partial');
  } }
];

T['expr-square-binomial'] = [
  { name: 'plus squared', level: 1, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 7);
    return { text: `Simplify ${bin(p)}²`, solution: [`${bin(p)}${bin(p)}`, poly(1, 2 * p, p * p)], sample: [poly(1, 0, p * p)], mistake: 'square-binomial' };
  } },
  { name: 'minus squared', level: 2, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 8);
    return { text: `Simplify ${bin(-p)}²`, solution: [`${bin(-p)}${bin(-p)}`, poly(1, -2 * p, p * p)], sample: [`${bin(-p)}${bin(-p)}`, poly(1, -2 * p, -p * p)], mistake: 'sign-slip' };
  } },
  { name: 'coefficient squared', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms', 'exponent-rule'], make(r) {
    const a = ri(r, 2, 4), p = nz(r, -5, 5);
    return { text: `Simplify ${binA(a, p)}²`, solution: [`${binA(a, p)}${binA(a, p)}`, poly(a * a, 2 * a * p, p * p)], sample: [`${binA(a, p)}${binA(a, p)}`, poly(a, 2 * a * p, p * p)], mistake: 'exponent-rules' };
  } },
  { name: 'bigger square', level: 1, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 6);
    return numStory('A bigger square', 'Un cuadrado más grande', `A square rug x feet on a side is replaced by one ${bin(p)} feet on a side. Write the new rug's area with no parentheses.`, `Un tapete cuadrado de x pies de lado se cambia por uno de ${bin(p)} pies de lado. Escribe el área del tapete nuevo sin paréntesis.`, `Simplify ${bin(p)}²`, [`${bin(p)}${bin(p)}`, poly(1, 2 * p, p * p)], [poly(1, 0, p * p)], 'square-binomial');
  } },
  { name: 'trimmed square', level: 2, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 6);
    return numStory('A trimmed square', 'Un cuadrado recortado', `A square sheet x inches on a side is trimmed to ${bin(-p)} inches on a side. Write its new area with no parentheses.`, `Una hoja cuadrada de x pulgadas de lado se recorta a ${bin(-p)} pulgadas de lado. Escribe su área nueva sin paréntesis.`, `Simplify ${bin(-p)}²`, [`${bin(-p)}${bin(-p)}`, poly(1, -2 * p, p * p)], [`${bin(-p)}${bin(-p)}`, poly(1, -2 * p, -p * p)], 'sign-slip');
  } },
  { name: 'doubled side', level: 3, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms', 'exponent-rule'], make(r) {
    const a = ri(r, 2, 3), p = ri(r, 1, 5);
    return numStory('A square of a doubled side', 'Un cuadrado de lado doble', `A square has sides of ${binA(a, p)} meters. Write its area with no parentheses.`, `Un cuadrado tiene lados de ${binA(a, p)} metros. Escribe su área sin paréntesis.`, `Simplify ${binA(a, p)}²`, [`${binA(a, p)}${binA(a, p)}`, poly(a * a, 2 * a * p, p * p)], [`${binA(a, p)}${binA(a, p)}`, poly(a, 2 * a * p, p * p)], 'exponent-rules');
  } }
];

// (x + p)(x² + bx + c): the six-term line and the result
const signed = (pairs) => pairs.map(([k, e], i) => {   // [[coef, power], ...] joined with signs; power 0 is a number
  const body = e === 0 ? String(Math.abs(k)) : mono(Math.abs(k), e);
  return i === 0 ? (k < 0 ? M + body : body) : (k < 0 ? M + ' ' + body : '+ ' + body);
}).join(' ');
const cube = (p, a, b, c) => {
  const t = [1 * a, b, c, p * a, p * b, p * c];   // x³, x², x, x², x, 1 (coefficients)
  const six = `${mono(t[0], 3)} ${t[1] >= 0 ? '+ ' + mono(t[1], 2) : M + ' ' + mono(-t[1], 2)} ${t[2] >= 0 ? '+ ' + tm(t[2], 'x') : M + ' ' + tm(-t[2], 'x')} ${t[3] >= 0 ? '+ ' + mono(t[3], 2) : M + ' ' + mono(-t[3], 2)} ${t[4] >= 0 ? '+ ' + tm(t[4], 'x') : M + ' ' + tm(-t[4], 'x')} ${t[5] >= 0 ? '+ ' + t[5] : M + ' ' + (-t[5])}`;
  const x2 = t[1] + t[3], x1 = t[2] + t[4];
  const done = `${mono(t[0], 3)}${x2 ? ' ' + (x2 > 0 ? '+ ' + mono(x2, 2) : M + ' ' + mono(-x2, 2)) : ''}${x1 ? ' ' + (x1 > 0 ? '+ ' + tm(x1, 'x') : M + ' ' + tm(-x1, 'x')) : ''} ${t[5] >= 0 ? '+ ' + t[5] : M + ' ' + (-t[5])}`;
  return { six, done, x2, x1 };
};
T['expr-poly-product'] = [
  { name: 'all plus', level: 1, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 4), b = ri(r, 1, 5), c = ri(r, 1, 6), L = cube(p, 1, b, c);
    return { text: `Simplify ${bin(p)}(${poly(1, b, c)})`, solution: [L.six, L.done], sample: [`${mono(1, 3)} + ${mono(b, 2)} + ${tm(c, 'x')} + ${p}`], mistake: 'distribute-partial' };
  } },
  { name: 'a minus inside', level: 2, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 4), b = -ri(r, 1, 5), c = ri(r, 1, 6), L = cube(p, 1, b, c); if (!L.x1) return null;
    return { text: `Simplify ${bin(p)}(${poly(1, b, c)})`, solution: [L.six, L.done], sample: [L.six, `${mono(1, 3)} ${L.x2 >= 0 ? '+ ' + mono(L.x2, 2) : M + ' ' + mono(-L.x2, 2)} ${L.x1 >= 0 ? M + ' ' + tm(L.x1, 'x') : '+ ' + tm(-L.x1, 'x')} + ${p * c}`], mistake: 'sign-slip' };
  } },
  { name: 'minus in front', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = -ri(r, 1, 4), b = ri(r, 1, 4), c = -ri(r, 1, 6), L = cube(p, 1, b, c); if (!L.x1 || !L.x2) return null;
    return { text: `Simplify ${bin(p)}(${poly(1, b, c)})`, solution: [L.six, L.done], sample: [signed([[1, 3], [b, 2], [c, 1], [-p, 2], [-p * b, 1], [-p * c, 0]])], mistake: 'distribute-negative' };
  } },
  { name: 'volume', level: 1, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 3), b = ri(r, 1, 4), c = ri(r, 1, 5), L = cube(p, 1, b, c);
    return numStory('Volume of a box', 'Volumen de una caja', `A box has a height of ${bin(p)} and a base area of ${poly(1, b, c)}. Write its volume with no parentheses.`, `Una caja tiene una altura de ${bin(p)} y una base de ${poly(1, b, c)}. Escribe su volumen sin paréntesis.`, `Simplify ${bin(p)}(${poly(1, b, c)})`, [L.six, L.done], [`${mono(1, 3)} + ${mono(b, 2)} + ${tm(c, 'x')} + ${p}`], 'distribute-partial');
  } },
  { name: 'volume with a minus', level: 2, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = ri(r, 1, 3), b = -ri(r, 1, 4), c = ri(r, 2, 6), L = cube(p, 1, b, c); if (!L.x1) return null;
    return numStory('A tank', 'Un tanque', `A tank is ${bin(p)} meters tall with a base area of ${poly(1, b, c)} square meters. Write its volume with no parentheses.`, `Un tanque mide ${bin(p)} metros de alto con una base de ${poly(1, b, c)} metros cuadrados. Escribe su volumen sin paréntesis.`, `Simplify ${bin(p)}(${poly(1, b, c)})`, [L.six, L.done], [L.six, `${mono(1, 3)} ${L.x2 >= 0 ? '+ ' + mono(L.x2, 2) : M + ' ' + mono(-L.x2, 2)} ${L.x1 >= 0 ? M + ' ' + tm(L.x1, 'x') : '+ ' + tm(-L.x1, 'x')} + ${p * c}`], 'sign-slip');
  } },
  { name: 'shrinking box', level: 3, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const p = -ri(r, 1, 3), b = ri(r, 2, 4), c = -ri(r, 1, 5), L = cube(p, 1, b, c); if (!L.x1 || !L.x2) return null;
    return numStory('A shorter box', 'Una caja más baja', `A box is ${bin(p)} inches tall with a base area of ${poly(1, b, c)} square inches. Write its volume with no parentheses.`, `Una caja mide ${bin(p)} pulgadas de alto con una base de ${poly(1, b, c)} pulgadas cuadradas. Escribe su volumen sin paréntesis.`, `Simplify ${bin(p)}(${poly(1, b, c)})`, [L.six, L.done], [signed([[1, 3], [b, 2], [c, 1], [-p, 2], [-p * b, 1], [-p * c, 0]])], 'distribute-negative');
  } }
];

// ======================================================================= expressions: factoring and exponents
// A Factor answer is finished only when it is factored completely: no factor in parentheses can be factored again over
// the integers (src/engine.js, finished()). So a difference of squares a²x² − k² with a common factor g = gcd(a, k)
// takes g² out first (16x² − 16 → 16(x² − 1) → 16(x + 1)(x − 1), never (4x + 4)(4x − 4)); a trinomial left in
// parentheses that factors is factored too (2x(2x² + 3x + 1) → 2x(2x + 1)(x + 1)); and a difference of squares left
// after a quadratic in form is opened ((x + 3)(x − 3)(x² − 4) → (x + 3)(x − 3)(x + 2)(x − 2)).
const dosLines = (a, k) => {
  const g = gcd(a, k);
  if (g === 1) return [`${binA(a, k)}${binA(a, -k)}`];
  const a1 = a / g, k1 = k / g;
  return [`${g * g}(${sq(a1 * a1)} ${M} ${k1 * k1})`, `${g * g}${binA(a1, k1)}${binA(a1, -k1)}`];
};
// the factors (p₁x + q₁)(p₂x + q₂) of ax² + bx + c with a, b, c > 0, the bigger x-coefficient first, or null when it is
// prime over the integers
const triFactors = (a, b, c) => {
  for (let p1 = a; p1 >= 1; p1--) {
    if (a % p1) continue;
    const p2 = a / p1;
    if (p1 < p2) break;
    for (let q1 = 1; q1 <= c; q1++) {
      if (c % q1) continue;
      const q2 = c / q1;
      if (p1 * q2 + p2 * q1 === b && (p1 > p2 || q1 <= q2)) return `${binA(p1, q1)}${binA(p2, q2)}`;
    }
  }
  return null;
};
// gx(ax² + bx + c), then the trinomial factored when it can be
const gcfCubicLines = (g, a, b, c) => {
  const f = triFactors(a, b, c);
  return [`${g}x(${poly(a, b, c)})`].concat(f ? [`${g}x${f}`] : []);
};
// x⁴ − (k² + q)x² + k²q as (x² − k²)(x² − q), the first difference of squares opened, then the second when q is a square
const quarticLines = (k, q) => {
  const m = Math.round(Math.sqrt(q)), lines = [`(x² ${M} ${k * k})(x² ${M} ${q})`, `${bin(k)}${bin(-k)}(x² ${M} ${q})`];
  return m * m === q ? lines.concat([`${bin(k)}${bin(-k)}${bin(m)}${bin(-m)}`]) : lines;
};
// the ending of a difference-of-squares story: with a common factor it asks for the whole factoring
const dosAsk = (a, k, es) => gcd(a, k) === 1
  ? (es ? 'Escribe esa área como el producto de dos binomios.' : 'Write that area as a product of two binomials.')
  : (es ? 'Factoriza esa área por completo: saca primero el factor común.' : 'Factor that area completely: take out the common factor first.');

T['expr-factor-gcf'] = [
  { name: 'number gcf', level: 1, topic: 'expression', moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 4, 5]), a = ri(r, 1, 4), b = ri(r, 1, 5); if (gcd(a, b) !== 1) return null;
    return { text: `Factor ${g * a}x + ${g * b}`, solution: [`${g}(${lin(a, b, 'x')})`], sample: [`${g}(${lin(a, g * b, 'x')})`], mistake: 'factoring' };
  } },
  { name: 'x gcf', level: 2, topic: 'expression', moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 4, 5]), a = ri(r, 1, 4), b = ri(r, 1, 5); if (gcd(a, b) !== 1) return null;
    return { text: `Factor ${sq(g * a)} + ${g * b}x`, solution: [`${g}x(${lin(a, b, 'x')})`], sample: [`${g}x(${lin(a, g * b, 'x')})`], mistake: 'factoring' };
  } },
  { name: 'negative gcf', level: 3, topic: 'expression', moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 4]), a = ri(r, 1, 4), b = ri(r, 1, 5); if (gcd(a, b) !== 1) return null;
    return { text: `Factor ${M}${g * a}x ${M} ${g * b}`, solution: [`${M}${g}(${lin(a, b, 'x')})`], sample: [`${M}${g}(${lin(a, -b, 'x')})`], mistake: 'sign-slip' };
  } },
  { name: 'three terms', level: 3, topic: 'expression', moves: ['factor'], make(r) {
    const g = pick(r, [2, 3]), a = ri(r, 1, 3), b = ri(r, 1, 4), c = ri(r, 1, 5); if (gcd(gcd(a, b), c) !== 1) return null;
    return { text: `Factor ${mono(g * a, 3)} + ${mono(g * b, 2)} + ${g * c}x`, solution: gcfCubicLines(g, a, b, c), sample: [`${g}x(${poly(a, b, g * c)})`], mistake: 'factoring' };
  } },
  { name: 'equal rows', level: 1, topic: 'word', word: true, moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 4, 5]), a = ri(r, 1, 4), b = ri(r, 1, 5); if (gcd(a, b) !== 1) return null;
    return numStory('Equal rows', 'Filas iguales', `A garden with ${g * a}x + ${g * b} plants is planted in ${g} equal rows. Write ${g * a}x + ${g * b} as ${g} times the plants in one row.`, `Un jardín con ${g * a}x + ${g * b} plantas se siembra en ${g} filas iguales. Escribe ${g * a}x + ${g * b} como ${g} por las plantas de una fila.`, `Factor ${g * a}x + ${g * b}`, [`${g}(${lin(a, b, 'x')})`], [`${g}(${lin(a, g * b, 'x')})`], 'factoring');
  } },
  { name: 'width of a rectangle', level: 2, topic: 'word', word: true, moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 4]), a = ri(r, 1, 3), b = ri(r, 1, 5); if (gcd(a, b) !== 1) return null;
    return numStory('Sides from an area', 'Lados a partir del área', `A rectangle has an area of ${sq(g * a)} + ${g * b}x. Write the area as its greatest common factor times what is left.`, `Un rectángulo tiene un área de ${sq(g * a)} + ${g * b}x. Escribe el área como su máximo factor común por lo que queda.`, `Factor ${sq(g * a)} + ${g * b}x`, [`${g}x(${lin(a, b, 'x')})`], [`${g}x(${lin(a, g * b, 'x')})`], 'factoring');
  } },
  { name: 'shared cost', level: 3, topic: 'word', word: true, moves: ['factor'], make(r) {
    const g = pick(r, [2, 3]), a = ri(r, 1, 3), b = ri(r, 1, 4), c = ri(r, 1, 5); if (gcd(gcd(a, b), c) !== 1) return null;
    return numStory('A volume factored', 'Un volumen factorizado', `A box's volume is ${mono(g * a, 3)} + ${mono(g * b, 2)} + ${g * c}x. Write it as its greatest common factor times what is left.`, `El volumen de una caja es ${mono(g * a, 3)} + ${mono(g * b, 2)} + ${g * c}x. Escríbelo como su máximo factor común por lo que queda.`, `Factor ${mono(g * a, 3)} + ${mono(g * b, 2)} + ${g * c}x`, gcfCubicLines(g, a, b, c), [`${g}x(${poly(a, b, g * c)})`], 'factoring');
  } }
];

T['expr-factor-trinomial'] = [
  { name: 'both plus', level: 1, topic: 'expression', moves: ['factor'], make(r) {
    const p = ri(r, 1, 6), q = ri(r, p + 1, 8);
    return { text: `Factor ${poly(1, p + q, p * q)}`, solution: [`${bin(p)}${bin(q)}`], sample: [`${bin(p + q)}${bin(1)}`.replace(bin(1), '(x + 1)')], mistake: 'factoring' };
  } },
  { name: 'both minus', level: 2, topic: 'expression', moves: ['factor'], make(r) {
    const p = ri(r, 1, 6), q = ri(r, p + 1, 8);
    return { text: `Factor ${poly(1, -(p + q), p * q)}`, solution: [`${bin(-p)}${bin(-q)}`], sample: [`${bin(p)}${bin(q)}`], mistake: 'sign-slip' };
  } },
  { name: 'mixed signs', level: 2, topic: 'expression', moves: ['factor'], make(r) {
    const p = ri(r, 1, 6), q = -ri(r, 1, 7); if (p + q === 0) return null;
    return { text: `Factor ${poly(1, p + q, p * q)}`, solution: [`${bin(p)}${bin(q)}`], sample: [`${bin(-p)}${bin(-q)}`], mistake: 'sign-slip' };
  } },
  { name: 'prime', level: 3, topic: 'expression', moves: ['factor'], make(r) {
    const b = pick(r, [1, 3, 5]), c = pick(r, [1, 2, 3, 7]); if ([1, 3, 5].some((p) => [1, 2, 3, 7].some((q) => p * q === c && p + q === b))) return null;
    const ok = !Array.from({ length: 20 }, (_, i) => i - 10).some((p) => p && c % p === 0 && p + c / p === b); if (!ok) return null;
    return { text: `Factor ${poly(1, b, c)}`, solution: ['prime'], sample: [`${bin(1)}${bin(c)}`], mistake: 'factoring' };
  } },
  { name: 'bigger numbers', level: 3, topic: 'expression', moves: ['factor'], make(r) {
    const p = ri(r, 2, 6), q = -ri(r, 7, 12);
    return { text: `Factor ${poly(1, p + q, p * q)}`, solution: [`${bin(p)}${bin(q)}`], sample: [`${bin(-p)}${bin(q)}`], mistake: 'sign-slip' };
  } },
  { name: 'rectangle sides', level: 1, topic: 'word', word: true, moves: ['factor'], make(r) {
    const p = ri(r, 1, 5), q = ri(r, p + 1, 7);
    return numStory('Sides of a rectangle', 'Lados de un rectángulo', `A rectangle has an area of ${poly(1, p + q, p * q)} square feet. Write the area as a product of its two side lengths.`, `Un rectángulo tiene un área de ${poly(1, p + q, p * q)} pies cuadrados. Escribe el área como el producto de sus dos lados.`, `Factor ${poly(1, p + q, p * q)}`, [`${bin(p)}${bin(q)}`], [`${bin(p + q)}(x + 1)`], 'factoring');
  } },
  { name: 'rectangle with shorter sides', level: 2, topic: 'word', word: true, moves: ['factor'], make(r) {
    const p = ri(r, 1, 5), q = ri(r, p + 1, 7);
    return numStory('A smaller rectangle', 'Un rectángulo más pequeño', `A rectangle has an area of ${poly(1, -(p + q), p * q)} square inches. Write the area as a product of its two side lengths.`, `Un rectángulo tiene un área de ${poly(1, -(p + q), p * q)} pulgadas cuadradas. Escribe el área como el producto de sus dos lados.`, `Factor ${poly(1, -(p + q), p * q)}`, [`${bin(-p)}${bin(-q)}`], [`${bin(p)}${bin(q)}`], 'sign-slip');
  } },
  { name: 'mixed sides', level: 3, topic: 'word', word: true, moves: ['factor'], make(r) {
    const p = ri(r, 2, 6), q = -ri(r, 1, 7); if (p + q === 0) return null;
    return numStory('A frame', 'Un marco', `A frame has an area of ${poly(1, p + q, p * q)} square centimeters. Write the area as a product of its two side lengths.`, `Un marco tiene un área de ${poly(1, p + q, p * q)} centímetros cuadrados. Escribe el área como el producto de sus dos lados.`, `Factor ${poly(1, p + q, p * q)}`, [`${bin(p)}${bin(q)}`], [`${bin(-p)}${bin(-q)}`], 'sign-slip');
  } }
];

T['expr-factor-dos'] = [
  { name: 'x² − k²', level: 1, topic: 'expression', moves: ['factor'], make(r) {
    const k = ri(r, 2, 10);
    return { text: `Factor x² ${M} ${k * k}`, solution: [`${bin(k)}${bin(-k)}`], sample: [`${bin(-k)}${bin(-k)}`], mistake: 'sign-slip' };
  } },
  { name: 'a²x² − k²', level: 2, topic: 'expression', moves: ['factor'], make(r) {
    const a = ri(r, 2, 5), k = ri(r, 1, 7);
    return { text: `Factor ${sq(a * a)} ${M} ${k * k}`, solution: dosLines(a, k), sample: [`${binA(a * a, k)}${bin(-k)}`], mistake: 'factoring' };
  } },
  { name: 'sum of squares', level: 3, topic: 'expression', moves: ['factor'], make(r) {
    const k = ri(r, 2, 9);
    return { text: `Factor x² + ${k * k}`, solution: ['prime'], sample: [`${bin(k)}${bin(k)}`], mistake: 'factoring' };
  } },
  { name: 'reversed order', level: 3, topic: 'expression', moves: ['factor'], make(r) {
    const k = ri(r, 2, 9);
    return { text: `Factor ${k * k} ${M} x²`, solution: [`(${k} + x)(${k} ${M} x)`], sample: [`(x + ${k})(x ${M} ${k})`], mistake: 'sign-slip' };
  } },
  { name: 'square with a hole', level: 1, topic: 'word', word: true, moves: ['factor'], make(r) {
    const k = ri(r, 2, 9);
    return numStory('A square with a square cut out', 'Un cuadrado con un cuadrado recortado', `A square x inches on a side has a ${k}-inch square cut out, leaving an area of x² ${M} ${k * k}. Write that area as a product of two binomials.`, `A un cuadrado de x pulgadas de lado se le recorta un cuadrado de ${k} pulgadas, y queda un área de x² ${M} ${k * k}. Escribe esa área como el producto de dos binomios.`, `Factor x² ${M} ${k * k}`, [`${bin(k)}${bin(-k)}`], [`${bin(-k)}${bin(-k)}`], 'sign-slip');
  } },
  { name: 'two square fields', level: 2, topic: 'word', word: true, moves: ['factor'], make(r) {
    const a = ri(r, 2, 4), k = ri(r, 1, 6);
    return numStory('Two square fields', 'Dos campos cuadrados', `A field ${a}x meters on a side loses a square plot ${k} meters on a side, leaving ${sq(a * a)} ${M} ${k * k} square meters. ${dosAsk(a, k, false)}`, `Un campo de ${a}x metros de lado pierde una parcela cuadrada de ${k} metros de lado, y quedan ${sq(a * a)} ${M} ${k * k} metros cuadrados. ${dosAsk(a, k, true)}`, `Factor ${sq(a * a)} ${M} ${k * k}`, dosLines(a, k), [`${binA(a * a, k)}${bin(-k)}`], 'factoring');
  } },
  { name: 'cannot be done', level: 3, topic: 'word', word: true, moves: ['factor'], make(r) {
    const k = ri(r, 2, 8);
    return numStory('A square plus a square', 'Un cuadrado más un cuadrado', `Two squares, x and ${k} on a side, have a total area of x² + ${k * k}. Can that be written as a product of two binomials with whole numbers? Write the product or "prime".`, `Dos cuadrados, de x y ${k} de lado, tienen un área total de x² + ${k * k}. ¿Se puede escribir como el producto de dos binomios con números enteros? Escribe el producto o "primo".`, `Factor x² + ${k * k}`, ['prime'], [`${bin(k)}${bin(k)}`], 'factoring');
  } }
];

T['expr-factor-completely'] = [
  { name: 'gcf then dos', level: 1, topic: 'expression', moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 5]), k = ri(r, 1, 6);
    return { text: `Factor ${sq(g)} ${M} ${g * k * k}`, solution: [`${g}(x² ${M} ${k * k})`, `${g}${bin(k)}${bin(-k)}`], sample: [`${g}(x² ${M} ${k * k})`, `${g}${bin(-k)}${bin(-k)}`], mistake: 'sign-slip' };
  } },
  { name: 'gcf then trinomial', level: 2, topic: 'expression', moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 4]), p = ri(r, 1, 5), q = -ri(r, 1, 6); if (p + q === 0) return null;
    return { text: `Factor ${poly(g, g * (p + q), g * p * q)}`, solution: [`${g}(${poly(1, p + q, p * q)})`, `${g}${bin(p)}${bin(q)}`], sample: [`${g}(${poly(1, p + q, p * q)})`, `${g}${bin(-p)}${bin(-q)}`], mistake: 'sign-slip' };
  } },
  { name: 'x gcf then trinomial', level: 3, topic: 'expression', moves: ['factor'], make(r) {
    const p = ri(r, 2, 5), q = ri(r, 2, 6); if (p === q) return null;
    return { text: `Factor ${mono(1, 3)} + ${mono(p + q, 2)} + ${p * q}x`, solution: [`x(${poly(1, p + q, p * q)})`, `x${bin(p)}${bin(q)}`], sample: [`x(${poly(1, p + q, p * q)})`, `x${bin(p * q)}${bin(1)}`.replace(bin(1), '(x + 1)')], mistake: 'factoring' };
  } },
  { name: 'negative gcf', level: 3, topic: 'expression', moves: ['factor'], make(r) {
    const g = pick(r, [2, 3]), p = ri(r, 1, 4), q = ri(r, 1, 5); if (p === q) return null;
    return { text: `Factor ${poly(-g, -g * (p + q), -g * p * q)}`, solution: [`${M}${g}(${poly(1, p + q, p * q)})`, `${M}${g}${bin(p)}${bin(q)}`], sample: [`${M}${g}(${poly(1, -(p + q), -p * q)})`], mistake: 'distribute-negative' };
  } },
  { name: 'three plots', level: 1, topic: 'word', word: true, moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 5]), k = ri(r, 1, 6);
    return numStory('Equal plots', 'Parcelas iguales', `${g} equal plots have a total area of ${sq(g)} ${M} ${g * k * k} square meters. Factor the total completely.`, `${g} parcelas iguales tienen un área total de ${sq(g)} ${M} ${g * k * k} metros cuadrados. Factoriza el total por completo.`, `Factor ${sq(g)} ${M} ${g * k * k}`, [`${g}(x² ${M} ${k * k})`, `${g}${bin(k)}${bin(-k)}`], [`${g}(x² ${M} ${k * k})`, `${g}${bin(-k)}${bin(-k)}`], 'sign-slip');
  } },
  { name: 'stacked boxes', level: 2, topic: 'word', word: true, moves: ['factor'], make(r) {
    const g = pick(r, [2, 3, 4]), p = ri(r, 1, 5), q = ri(r, 1, 6); if (p === q) return null;
    return numStory('Stacked boxes', 'Cajas apiladas', `${g} boxes of the same size have a total base area of ${poly(g, g * (p + q), g * p * q)}. Factor the total completely.`, `${g} cajas del mismo tamaño tienen una base total de ${poly(g, g * (p + q), g * p * q)}. Factoriza el total por completo.`, `Factor ${poly(g, g * (p + q), g * p * q)}`, [`${g}(${poly(1, p + q, p * q)})`, `${g}${bin(p)}${bin(q)}`], [`${g}(${poly(1, p + q, p * q)})`, `${g}${bin(p + q)}(x + 1)`], 'factoring');
  } },
  { name: 'volume factored', level: 3, topic: 'word', word: true, moves: ['factor'], make(r) {
    const p = ri(r, 2, 5), q = ri(r, 2, 6); if (p === q) return null;
    return numStory('A box from its volume', 'Una caja a partir de su volumen', `A box has a volume of ${mono(1, 3)} + ${mono(p + q, 2)} + ${p * q}x. Factor the volume completely to find its three dimensions.`, `Una caja tiene un volumen de ${mono(1, 3)} + ${mono(p + q, 2)} + ${p * q}x. Factoriza el volumen por completo para hallar sus tres dimensiones.`, `Factor ${mono(1, 3)} + ${mono(p + q, 2)} + ${p * q}x`, [`x(${poly(1, p + q, p * q)})`, `x${bin(p)}${bin(q)}`], [`x(${poly(1, p + q, p * q)})`, `x${bin(p * q)}(x + 1)`], 'factoring');
  } }
];

T['expr-factor-structure'] = [
  { name: 'x⁴ as a square', level: 1, topic: 'expression', moves: ['factor', 'substitute'], make(r) {
    const p = ri(r, 1, 4), q = ri(r, p + 1, 6);
    return { text: `Factor x⁴ + ${p + q}x² + ${p * q}`, solution: [`(x² + ${p})(x² + ${q})`], sample: [`(x + ${p})(x + ${q})`], mistake: 'exponent-rules' };
  } },
  { name: 'then difference of squares', level: 2, topic: 'expression', moves: ['factor', 'substitute'], make(r) {
    const k = ri(r, 1, 3), q = ri(r, 2, 6); if (q === k * k) return null;
    return { text: `Factor x⁴ ${M} ${k * k + q}x² + ${k * k * q}`, solution: quarticLines(k, q), sample: [`(x² ${M} ${k * k})(x² ${M} ${q})`, `${bin(-k)}${bin(-k)}(x² ${M} ${q})`], mistake: 'factoring' };
  } },
  { name: 'group as a unit', level: 3, topic: 'expression', moves: ['factor', 'substitute'], make(r) {
    const p = ri(r, 1, 4), q = ri(r, p + 1, 6), a = ri(r, 1, 5);
    return { text: `Factor (x + ${a})² + ${p + q}(x + ${a}) + ${p * q}`, solution: [`(x + ${a} + ${p})(x + ${a} + ${q})`, `${bin(a + p)}${bin(a + q)}`], sample: [`(x + ${a} + ${p + q})(x + ${a} + 1)`], mistake: 'factoring' };
  } },
  { name: 'fourth power area', level: 1, topic: 'word', word: true, moves: ['factor', 'substitute'], make(r) {
    const p = ri(r, 1, 4), q = ri(r, p + 1, 6);
    return numStory('An area in x²', 'Un área en x²', `An area is x⁴ + ${p + q}x² + ${p * q}. Treat x² as one quantity and write the area as a product of two factors.`, `Un área es x⁴ + ${p + q}x² + ${p * q}. Trata x² como una sola cantidad y escribe el área como el producto de dos factores.`, `Factor x⁴ + ${p + q}x² + ${p * q}`, [`(x² + ${p})(x² + ${q})`], [`(x + ${p})(x + ${q})`], 'exponent-rules');
  } },
  { name: 'all four factors', level: 2, topic: 'word', word: true, moves: ['factor', 'substitute'], make(r) {
    const k = ri(r, 1, 3), q = ri(r, 2, 6); if (q === k * k) return null;
    return numStory('Factor it all the way', 'Factoriza hasta el final', `A volume is x⁴ ${M} ${k * k + q}x² + ${k * k * q}. Treat x² as one quantity, then factor every piece you can.`, `Un volumen es x⁴ ${M} ${k * k + q}x² + ${k * k * q}. Trata x² como una sola cantidad y luego factoriza cada pieza que puedas.`, `Factor x⁴ ${M} ${k * k + q}x² + ${k * k * q}`, quarticLines(k, q), [`(x² ${M} ${k * k})(x² ${M} ${q})`, `${bin(-k)}${bin(-k)}(x² ${M} ${q})`], 'factoring');
  } },
  { name: 'a group as the unit', level: 3, topic: 'word', word: true, moves: ['factor', 'substitute'], make(r) {
    const p = ri(r, 1, 4), q = ri(r, p + 1, 6), a = ri(r, 1, 5);
    return numStory('A repeated group', 'Un grupo repetido', `An expression is (x + ${a})² + ${p + q}(x + ${a}) + ${p * q}. Treat x + ${a} as one quantity and factor it.`, `Una expresión es (x + ${a})² + ${p + q}(x + ${a}) + ${p * q}. Trata x + ${a} como una sola cantidad y factorízala.`, `Factor (x + ${a})² + ${p + q}(x + ${a}) + ${p * q}`, [`(x + ${a} + ${p})(x + ${a} + ${q})`, `${bin(a + p)}${bin(a + q)}`], [`(x + ${a} + ${p + q})(x + ${a} + 1)`], 'factoring');
  } }
];

T['expr-exp-rewrite'] = [
  { name: 'product rule', level: 1, topic: 'number', moves: ['exponent-rule', 'power'], make(r) {
    const b = pick(r, [2, 3, 5]), e1 = ri(r, 1, 3), e2 = ri(r, 1, 3); if (Math.pow(b, e1 + e2) > 800 || e1 + e2 === e1 * e2) return null;
    return { text: `Simplify ${b}${POW(e1)} · ${b}${POW(e2)}`, solution: [`${b}${POW(e1 + e2)}`, n(Math.pow(b, e1 + e2))], sample: [`${b}${POW(e1 * e2)}`, n(Math.pow(b, e1 * e2))], mistake: 'exponent-rules' };
  } },
  { name: 'power of a power', level: 2, topic: 'number', moves: ['exponent-rule', 'power'], make(r) {
    const b = pick(r, [2, 3]), e1 = ri(r, 2, 3), e2 = 2; if (Math.pow(b, e1 * e2) > 800 || e1 * e2 === e1 + e2) return null;
    return { text: `Simplify (${b}${POW(e1)})${POW(e2)}`, solution: [`${b}${POW(e1 * e2)}`, n(Math.pow(b, e1 * e2))], sample: [`${b}${POW(e1 + e2)}`, n(Math.pow(b, e1 + e2))], mistake: 'exponent-rules' };
  } },
  { name: 'three factors', level: 2, topic: 'number', moves: ['exponent-rule', 'power'], make(r) {
    const b = pick(r, [2, 3, 5, 10]), e1 = ri(r, 1, 2), e2 = ri(r, 1, 2), e3 = ri(r, 1, 2); if (Math.pow(b, e1 + e2 + e3) > 2000) return null;
    return { text: `Simplify ${b}${POW(e1)} · ${b}${POW(e2)} · ${b}${POW(e3)}`, solution: [`${b}${POW(e1 + e2 + e3)}`, n(Math.pow(b, e1 + e2 + e3))], sample: [`${b}${POW(e1 * e2 * e3)}`, n(Math.pow(b, e1 * e2 * e3))], mistake: 'exponent-rules' };
  } },
  { name: 'quotient rule', level: 3, topic: 'number', moves: ['exponent-rule', 'power'], make(r) {
    const b = pick(r, [2, 3, 5]), e2 = ri(r, 1, 3), e1 = e2 + ri(r, 1, 3); if (Math.pow(b, e1) > 800) return null;
    return { text: `Simplify ${b}${POW(e1)}/${b}${POW(e2)}`, solution: [`${b}${POW(e1 - e2)}`, n(Math.pow(b, e1 - e2))], sample: [`${b}${POW(e1 + e2)}`, n(Math.pow(b, e1 + e2))], mistake: 'exponent-rules' };
  } },
  { name: 'doubling twice', level: 1, topic: 'word', word: true, moves: ['exponent-rule', 'power'], make(r) {
    const e1 = ri(r, 2, 4), e2 = ri(r, 1, 3); if (e1 + e2 === e1 * e2) return null;
    return numStory('Doubling', 'Duplicar', `A number of cells doubles ${e1} times, then ${e2} more times. Write 2${POW(e1)} · 2${POW(e2)} as one power, then as a number.`, `Una cantidad de células se duplica ${e1} veces y luego ${e2} veces más. Escribe 2${POW(e1)} · 2${POW(e2)} como una sola potencia y luego como número.`, `Simplify 2${POW(e1)} · 2${POW(e2)}`, [`2${POW(e1 + e2)}`, n(Math.pow(2, e1 + e2))], [`2${POW(e1 * e2)}`, n(Math.pow(2, e1 * e2))], 'exponent-rules');
  } },
  { name: 'tripling rounds', level: 2, topic: 'word', word: true, moves: ['exponent-rule', 'power'], make(r) {
    const e1 = ri(r, 3, 4);
    return numStory('Rounds of doubling', 'Rondas de duplicar', `A rumor doubles ${e1} times each day for 2 days. Write (2${POW(e1)})² as one power, then as a number.`, `Un rumor se duplica ${e1} veces cada día durante 2 días. Escribe (2${POW(e1)})² como una sola potencia y luego como número.`, `Simplify (2${POW(e1)})²`, [`2${POW(2 * e1)}`, n(Math.pow(2, 2 * e1))], [`2${POW(e1 + 2)}`, n(Math.pow(2, e1 + 2))], 'exponent-rules');
  } },
  { name: 'halving back', level: 3, topic: 'word', word: true, moves: ['exponent-rule', 'power'], make(r) {
    const e2 = ri(r, 1, 3), e1 = e2 + ri(r, 2, 4);
    return numStory('Undoing some doublings', 'Deshacer algunas duplicaciones', `A count reached 2${POW(e1)} by doubling, then was halved ${e2} times. Write 2${POW(e1)}/2${POW(e2)} as one power, then as a number.`, `Una cantidad llegó a 2${POW(e1)} duplicándose y luego se redujo a la mitad ${e2} veces. Escribe 2${POW(e1)}/2${POW(e2)} como una sola potencia y luego como número.`, `Simplify 2${POW(e1)}/2${POW(e2)}`, [`2${POW(e1 - e2)}`, n(Math.pow(2, e1 - e2))], [`2${POW(e1 + e2)}`, n(Math.pow(2, e1 + e2))], 'exponent-rules');
  } }
];

module.exports = { T, dropped, helpers: { num, numStory, sq, poly, bin, binA, rad, mono, POW, prodLines, cube, signed } };
