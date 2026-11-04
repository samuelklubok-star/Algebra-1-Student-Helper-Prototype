/*
 * Part 3 templates, extension 7: one-word classifications (src/engine.js readClassify). See
 * scripts/content-templates-part2.js for the shape. A classify problem is finished by one word the engine judges from
 * the numbers in the problem ("Is √50 rational or irrational?" → irrational); the sample plants the other word, which
 * the engine flags with its kind reason sentence ('other', or 'add-vs-multiply' for linear / exponential).
 * This file: found-classify-rational, num-classify-sum-product and func-is-function (pairs and tables; the graph form
 * waits for Part 4), three templates per level each. The other three classify skills are in
 * scripts/content-templates-part3-ext7b.js. Original problems only.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { M, ri, pick, gcd, story } = H;
const T = {};
// Every skill here is one of the "fill" skills of scripts/content-gen.js (its FILL list): the generator hands each of
// them its own random stream `r`, seeded by the skill's id, so these draws never shift a problem of another skill.

// ======================================================================= foundations
// The planted mistake on every sample is the other word on line 1 (a wrong classification), which the engine flags
// with its kind question about the number. The engine names it 'other' for these types (no catalog id).
const RQ = (x) => `Is ${x} rational or irrational?`;
const RC = (x) => `Classify ${x} as rational or irrational`;
const RS = (x) => `Classify ${x}`;
// ("Classify 0.333..." alone is not read: the reader takes the last dot as the sentence's end, so "..." asks in full)
const ask = (r, x) => pick(r, /\.\.\.$/.test(x) ? [RQ, RC] : [RQ, RQ, RC, RS])(x);
const word = (rational) => (rational ? 'rational' : 'irrational');
const other = (rational) => (rational ? 'irrational' : 'rational');
const SQUARES = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];
const NON_SQUARES = [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15, 17, 18, 20, 24, 27, 28, 32, 40, 45, 48, 50, 60, 72, 75, 80, 99];
const rat = (x, rational, r) => ({ text: ask(r, x), solution: [word(rational)], sample: [other(rational)], mistake: 'other' });
T['found-classify-rational'] = [
  // easy: perfect squares, fractions, decimals that stop (all rational: the slip calls them irrational)
  { name: 'square root', level: 1, topic: 'number', moves: ['classify'], make(r) {
    return rat(`${r() < 0.25 ? M : ''}√${pick(r, SQUARES)}`, true, r);
  } },
  { name: 'fraction', level: 1, topic: 'number', moves: ['classify'], make(r) {
    const b = ri(r, 2, 12), a = ri(r, 1, 3 * b);
    if (a % b === 0 || gcd(a, b) !== 1) return null;
    return rat(`${r() < 0.3 ? M : ''}${a}/${b}`, true, r);
  } },
  { name: 'decimal that stops', level: 1, topic: 'number', moves: ['classify'], make(r) {
    const places = ri(r, 1, 3), k = ri(r, 1, Math.pow(10, places) * 4);
    if (k % 10 === 0) return null;
    return rat(`${r() < 0.3 ? M : ''}${(k / Math.pow(10, places)).toFixed(places)}`, true, r);
  } },
  // typical: repeating decimals (rational), square roots of numbers that are not perfect squares (irrational), a mix
  { name: 'repeating decimal', level: 2, topic: 'number', moves: ['classify'], make(r) {
    const style = ri(r, 0, 2), d = ri(r, 1, 9), dd = ri(r, 10, 98);
    if (dd % 11 === 0) return null;
    const x = style === 0 ? `0.${String(d).repeat(3)}...` : style === 1 ? `0.(${dd})` : `${ri(r, 1, 5)}.${String(dd).repeat(3)}...`;
    return rat(x, true, r);
  } },
  { name: 'root not a square', level: 2, topic: 'number', moves: ['classify'], make(r) {
    return rat(`√${pick(r, NON_SQUARES)}`, false, r);
  } },
  { name: 'root either way', level: 2, topic: 'number', moves: ['classify'], make(r) {
    const perfect = r() < 0.5;
    return rat(`√${perfect ? pick(r, SQUARES) : pick(r, NON_SQUARES)}`, perfect, r);
  } },
  // a story: the side of a square from its area (a perfect square or not)
  { name: 'square tile', level: 2, topic: 'word', word: true, moves: ['classify'], make(r) {
    const perfect = r() < 0.5, a = perfect ? pick(r, SQUARES.concat([169, 196, 225])) : pick(r, NON_SQUARES.concat([90, 110, 150]));
    const thing = pick(r, [['tile', 'inches', 'Una baldosa cuadrada', 'pulgadas', 'A square tile'], ['garden', 'feet', 'Un jardín cuadrado', 'pies', 'A square garden'], ['poster', 'inches', 'Un afiche cuadrado', 'pulgadas', 'A square poster']]);
    return Object.assign(story(thing[4], thing[2],
      `${thing[4]} has an area of ${a} square ${thing[1]}, so each side is √${a} ${thing[1]} long. Is √${a} rational or irrational?`,
      `${thing[2]} tiene un área de ${a} ${thing[3]} cuadradas, así que cada lado mide √${a} ${thing[3]}. ¿Es √${a} racional o irracional?`.replace('pies cuadradas', 'pies cuadrados'),
      `Is √${a} rational or irrational?`), { solution: [word(perfect)], sample: [other(perfect)], mistake: 'other' });
  } },
  // harder: roots of fractions and of big numbers, and π next to the fractions and decimals that look like it
  { name: 'root of a fraction', level: 3, topic: 'number', moves: ['classify'], make(r) {
    const perfect = r() < 0.5, a = ri(r, 1, 9), b = ri(r, 2, 10);
    if (gcd(a, b) !== 1) return null;
    const top = perfect ? a * a : pick(r, [2, 3, 5, 6, 7, 8, 10, 11]), bottom = b * b;
    if (!perfect && gcd(top, bottom) !== 1) return null;
    return rat(`√(${top}/${bottom})`, perfect, r);
  } },
  { name: 'root of a big number', level: 3, topic: 'number', moves: ['classify'], make(r) {
    const perfect = r() < 0.5, k = ri(r, 13, 25), m = perfect ? k * k : k * k + pick(r, [1, 2, 3, 5, -1, -2, -3]);
    return rat(`√${m}`, perfect, r);
  } },
  { name: 'pi or close to it', level: 3, topic: 'number', moves: ['classify'], make(r) {
    const c = pick(r, [['π', false], [M + 'π', false], ['22/7', true], ['3.14', true], ['3.1416', true], ['355/113', true], ['−22/7', true]]);
    return rat(c[0], c[1], r);
  } }
];

// ======================================================================= number: sums and products
T['num-classify-sum-product'] = [
  // easy: rational with rational (a fraction, a decimal, a whole number), sums and products
  { name: 'fraction plus decimal', level: 1, topic: 'number', moves: ['classify'], make(r) {
    const b = ri(r, 2, 9), a = ri(r, 1, b - 1), d = pick(r, ['0.5', '0.25', '0.75', '0.2', '1.5', '2.4']);
    if (gcd(a, b) !== 1) return null;
    return rat(`${a}/${b} ${pick(r, ['+', M])} ${d}`, true, r);
  } },
  { name: 'whole and fraction', level: 1, topic: 'number', moves: ['classify'], make(r) {
    const b = ri(r, 2, 9), a = ri(r, 1, b - 1), k = ri(r, 2, 12);
    if (gcd(a, b) !== 1) return null;
    return rat(r() < 0.5 ? `${k} · ${a}/${b}` : `${a}/${b} + ${k}`, true, r);
  } },
  { name: 'two decimals', level: 1, topic: 'number', moves: ['classify'], make(r) {
    const p = (ri(r, 1, 99) / 10).toFixed(1), q = (ri(r, 1, 999) / 100).toFixed(2);
    if (/0$/.test(p) || /0$/.test(q)) return null;
    return rat(`${p} ${pick(r, ['+', M, '·'])} ${q}`, true, r);
  } },
  // typical: rational with irrational (a sum, a difference, a product with a number that is not 0)
  { name: 'whole and root', level: 2, topic: 'number', moves: ['classify'], make(r) {
    const k = ri(r, 1, 12), m = pick(r, NON_SQUARES);
    return rat(r() < 0.5 ? `${k} + √${m}` : `√${m} ${M} ${k}`, false, r);
  } },
  { name: 'number times root or pi', level: 2, topic: 'number', moves: ['classify'], make(r) {
    const k = ri(r, 2, 9), m = pick(r, NON_SQUARES);
    return rat(pick(r, [`${k}√${m}`, `${k} · √${m}`, `${k}π`, `π + ${k}`]), false, r);
  } },
  { name: 'fraction and root', level: 2, topic: 'number', moves: ['classify'], make(r) {
    const b = ri(r, 2, 9), a = ri(r, 1, b - 1), m = pick(r, NON_SQUARES), j = ri(r, 2, 5);
    if (gcd(a, b) !== 1) return null;
    return rat(r() < 0.5 ? `${a}/${b} + √${m}` : `${j}√${m} + ${a}/${b}`, false, r);
  } },
  // harder: products and powers of roots that come out rational (√2 · √8, 2√9, (√7)²), next to ones that do not
  { name: 'root times root', level: 3, topic: 'number', moves: ['classify'], make(r) {
    const a = pick(r, [2, 3, 5, 6, 7]), rational = r() < 0.6;
    const b = rational ? a * pick(r, [2, 3, 4]) ** 2 : a * pick(r, [2, 3, 5, 7].filter((p) => p !== a));
    if (!rational && Number.isInteger(Math.sqrt(a * b))) return null;
    return rat(`√${a} · √${b}`, rational, r);
  } },
  { name: 'number and a square root', level: 3, topic: 'number', moves: ['classify'], make(r) {
    const k = ri(r, 2, 6), rational = r() < 0.6, m = rational ? pick(r, SQUARES) : pick(r, NON_SQUARES);
    return rat(r() < 0.5 ? `${k}√${m}` : `√${m} + ${ri(r, 1, 9)}`, rational, r);
  } },
  { name: 'root over root or squared', level: 3, topic: 'number', moves: ['classify'], make(r) {
    const a = pick(r, [2, 3, 5, 6, 7]), style = ri(r, 0, 2);
    if (style === 0) return rat(`√${a * pick(r, [2, 3, 4]) ** 2} / √${a}`, true, r);
    if (style === 1) return rat(`(√${pick(r, NON_SQUARES)})^2`, true, r);
    const b = pick(r, [2, 3, 5, 7].filter((p) => p !== a)), c = b === 2 ? 3 : 2;
    return rat(`√${a * b} / √${a * c}`, false, r);
  } },
  // a story: the area of a rectangle with root sides (a product), or its length plus a whole number (a sum)
  { name: 'rectangle', level: 3, topic: 'word', word: true, moves: ['classify'], make(r) {
    const a = pick(r, [2, 3, 5, 6, 7]), area = r() < 0.5;
    if (area) {
      const rational = r() < 0.6, b = rational ? a * pick(r, [2, 3, 4]) ** 2 : a * pick(r, [2, 3, 5, 7].filter((p) => p !== a));
      return Object.assign(story('A rectangle\'s area', 'El área de un rectángulo',
        `A rectangle is √${a} meters wide and √${b} meters long. Its area is √${a} · √${b} square meters. Is that area rational or irrational?`,
        `Un rectángulo mide √${a} metros de ancho y √${b} metros de largo. Su área es √${a} · √${b} metros cuadrados. ¿Esa área es racional o irracional?`,
        `Is √${a} · √${b} rational or irrational?`), { solution: [word(rational)], sample: [other(rational)], mistake: 'other' });
    }
    const k = ri(r, 2, 9), perfect = r() < 0.4, m = perfect ? pick(r, SQUARES) : pick(r, NON_SQUARES);
    return Object.assign(story('A longer board', 'Una tabla más larga',
      `A board is √${m} feet long. Ana glues on a piece ${k} feet long, so it is now √${m} + ${k} feet long. Is that length rational or irrational?`,
      `Una tabla mide √${m} pies de largo. Ana le pega un pedazo de ${k} pies, así que ahora mide √${m} + ${k} pies. ¿Ese largo es racional o irracional?`,
      `Is √${m} + ${k} rational or irrational?`), { solution: [word(perfect)], sample: [other(perfect)], mistake: 'other' });
  } }
];

// ======================================================================= functions: is it a function?
// Relations with whole-number inputs and outputs only (the reader takes "−" in pairs and tables as no sign at all, so
// negatives stay out). Not a function: one input comes back with a different output. The trap the typical and harder
// ones carry: an output used twice (the test turned around), which is still a function.
function relation(r, count, isFunction, outputTwice) {
  const xs = [], used = {};
  while (xs.length < count) { const x = ri(r, 0, 12); if (!used[x]) { used[x] = true; xs.push(x); } }
  const ys = xs.map(() => ri(r, 1, 20));
  if (outputTwice) ys[count - 1] = ys[0];
  const pairs = xs.map((x, i) => [x, ys[i]]);
  if (!isFunction) {
    const j = ri(r, 0, count - 2);
    let y = ri(r, 1, 20);
    while (y === pairs[j][1]) y = ri(r, 1, 20);
    pairs.splice(ri(r, j + 1, count), 0, [pairs[j][0], y]);
  }
  return pairs;
}
const setOf = (pairs) => '{' + pairs.map((p) => `(${p[0]}, ${p[1]})`).join(', ') + '}';
const listOf = (pairs) => pairs.map((p) => `(${p[0]}, ${p[1]})`).join(', ');
// a table lists the inputs from least to greatest, the way a textbook table does (a repeated input then sits next to itself)
const tableOf = (list) => { const pairs = list.slice().sort((a, b) => a[0] - b[0]); return `x: ${pairs.map((p) => p[0]).join(', ')}; y: ${pairs.map((p) => p[1]).join(', ')}`; };
const fnWord = (f) => (f ? 'a function' : 'not a function');
const yesNo = (f) => (f ? 'yes' : 'no');
const classWord = (f) => (f ? 'function' : 'not a function');
const fn = (text, f, w) => ({ text, solution: [w(f)], sample: [w(!f)], mistake: 'other' });
T['func-is-function'] = [
  // easy: a short list of pairs
  { name: 'pairs', level: 1, topic: 'expression', moves: ['classify'], make(r) {
    const f = r() < 0.5;
    return fn(`Is this relation a function? ${setOf(relation(r, ri(r, 3, 4), f, false))}`, f, fnWord);
  } },
  { name: 'pairs one output', level: 1, topic: 'expression', moves: ['classify'], make(r) {
    const f = r() < 0.5;
    return fn(`Does each input have just one output? ${setOf(relation(r, ri(r, 3, 4), f, false))}`, f, yesNo);
  } },
  { name: 'classify pairs', level: 1, topic: 'expression', moves: ['classify'], make(r) {
    const f = r() < 0.5;
    return fn(`Classify the relation ${setOf(relation(r, 4, f, false))} as a function or not a function`, f, classWord);
  } },
  // typical: a table (x above, y below), sometimes with an output used twice
  { name: 'table', level: 2, topic: 'expression', moves: ['classify'], make(r) {
    const f = r() < 0.5;
    return fn(`Is this relation a function? ${tableOf(relation(r, ri(r, 4, 5), f, r() < 0.4))}`, f, fnWord);
  } },
  { name: 'table one output', level: 2, topic: 'expression', moves: ['classify'], make(r) {
    const f = r() < 0.5;
    return fn(`Does each input have just one output? ${tableOf(relation(r, ri(r, 4, 5), f, r() < 0.4))}`, f, yesNo);
  } },
  { name: 'classify table', level: 2, topic: 'expression', moves: ['classify'], make(r) {
    const f = r() < 0.5;
    return fn(`Classify the relation ${tableOf(relation(r, 5, f, r() < 0.4))} as a function or not a function`, f, classWord);
  } },
  // harder: a story whose pairs repeat an input (not a function) or only an output (still a function)
  { name: 'lockers', level: 3, topic: 'word', word: true, moves: ['classify'], make(r) {
    const f = r() < 0.5, pairs = relation(r, 4, f, f).map((p) => [p[0] + 10, p[1] + 300]);
    return Object.assign(story('Locker list', 'Lista de casilleros',
      `The office lists pairs (locker number, student ID): ${listOf(pairs)}. Is this relation a function?`,
      `La oficina anota pares (número de casillero, número de estudiante): ${listOf(pairs)}. ¿Esta relación es una función?`,
      `Is this relation a function? ${setOf(pairs)}`), { solution: [fnWord(f)], sample: [fnWord(!f)], mistake: 'other' });
  } },
  { name: 'lap times', level: 3, topic: 'word', word: true, moves: ['classify'], make(r) {
    const f = r() < 0.5, pairs = relation(r, 4, f, f).map((p) => [p[0] + 1, p[1] + 50]);
    return Object.assign(story('Lap times', 'Tiempos por vuelta',
      `A coach writes pairs (runner number, seconds for one lap): ${listOf(pairs)}. Does each input have just one output?`,
      `Una entrenadora escribe pares (número de corredor, segundos en una vuelta): ${listOf(pairs)}. ¿Cada entrada tiene una sola salida?`,
      `Does each input have just one output? ${setOf(pairs)}`), { solution: [yesNo(f)], sample: [yesNo(!f)], mistake: 'other' });
  } },
  { name: 'snack machine', level: 3, topic: 'word', word: true, moves: ['classify'], make(r) {
    const f = r() < 0.5, pairs = relation(r, 4, f, f).map((p) => [p[0] + 1, p[1] + 100]);
    return Object.assign(story('Snack machine', 'Máquina de meriendas',
      `A snack machine log shows pairs (button pressed, snack code): ${listOf(pairs)}. Is this relation a function?`,
      `El registro de una máquina de meriendas muestra pares (botón que se oprime, código de merienda): ${listOf(pairs)}. ¿Esta relación es una función?`,
      `Is this relation a function? ${setOf(pairs)}`), { solution: [fnWord(f)], sample: [fnWord(!f)], mistake: 'other' });
  } }
];

module.exports = { T };
