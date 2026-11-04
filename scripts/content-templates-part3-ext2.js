/*
 * Part 3, extension 2 (expressions from words): templates for found-write-expression. The problem text IS the words
 * ("Write an expression for …"); the engine reads them with its words grammar (readWords in src/engine.js), checks
 * line 1 against the target the words build and every later line against the line before. See
 * scripts/content-templates-part2.js for the template shape.
 *
 * found-write-expression is one of the "fill" skills scripts/content-gen.js draws last, from its own random stream
 * (FILL there), so `r` here never shifts a draw of the skills before it.
 *
 * The slips the engine names on these problems: less-than-order (a "less than / fewer than / subtracted from"
 * subtraction written in the order it is said, planted on line 1) and, on a grouped phrase written in two lines, the
 * ordinary distribute-partial on line 2 (found-distribute, listed in `also`). Any other first line that doesn't match
 * the words is flagged but named 'other', so no template plants one.
 *
 * `textEs` is the same problem in Spanish (the engine reads both): scripts/content-gen.js keeps it on a worked example
 * as `problemEs`, so the Spanish page shows the words in Spanish. The grammar reads "de el" but not "del", so the
 * Spanish avoids "restado de" before "el …" ("menos que el producto …" reads the same).
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { M, ri, pick, story } = H;
const T = {};
const W = 'Write an expression for ', WE = 'Escribe una expresión para ';
// texts the warm-ups of less-than-order use (data/warmups.json): never drawn as practice
const WARM = ['4 less than a number', '6 less than twice a number', '10 subtracted from three times a number', '9 fewer than the product of 5 and a number'];
const words = (en, es) => (WARM.indexOf(en) >= 0 ? null : { text: W + en, textEs: WE + es });
const LET = ['n', 'x', 't', 'm'];   // a letter the words may name (a, e, i, o, u and y never count as letters)

T['found-write-expression'] = [
  // ------------------------------------------------------------------ easy: one operation
  { name: 'less than a number', level: 1, topic: 'expression', moves: ['write-equation'], make(r) {
    const k = ri(r, 2, 20);
    const w = words(`${k} less than a number`, `${k} menos que un número`);
    return w && Object.assign(w, { solution: [`n ${M} ${k}`], sample: [`${k} ${M} n`], mistake: 'less-than-order', plant: 0 });
  } },
  { name: 'subtracted from a number', level: 1, topic: 'expression', moves: ['write-equation'], make(r) {
    const k = ri(r, 2, 20), v = pick(r, LET);
    return Object.assign(words(`${k} subtracted from a number ${v}`, `${k} restado de un número ${v}`), { solution: [`${v} ${M} ${k}`], sample: [`${k} ${M} ${v}`], mistake: 'less-than-order', plant: 0 });
  } },
  { name: 'fewer than a number', level: 1, topic: 'expression', moves: ['write-equation'], make(r) {
    const k = ri(r, 2, 15), v = pick(r, LET);
    return Object.assign(words(`${k} fewer than a number ${v}`, `${k} menos que un número ${v}`), { solution: [`${v} ${M} ${k}`], sample: [`${k} ${M} ${v}`], mistake: 'less-than-order', plant: 0 });
  } },
  { name: 'stickers', level: 1, topic: 'word', word: true, moves: ['write-equation'], make(r) {
    const k = ri(r, 2, 9), who = pick(r, [['Rosa', 'Leo'], ['Omar', 'Kim'], ['Tess', 'Raj']]);
    return Object.assign(story('Sticker books', 'Álbumes de calcomanías',
      `${who[0]} has ${k} fewer stickers than ${who[1]}. ${who[1]} has s stickers. Write an expression for the number of stickers ${who[0]} has.`,
      `${who[0]} tiene ${k} calcomanías menos que ${who[1]}. ${who[1]} tiene s calcomanías. Escribe una expresión para el número de calcomanías que tiene ${who[0]}.`,
      `${W}${k} fewer than a number s`), { solution: [`s ${M} ${k}`], sample: [`${k} ${M} s`], mistake: 'less-than-order', plant: 0 });
  } },
  // ------------------------------------------------------------------ typical: two operations
  { name: 'less than a multiple', level: 2, topic: 'expression', moves: ['write-equation'], make(r) {
    const m = ri(r, 3, 9), k = ri(r, 2, 15);
    if (k === m) return null;
    return Object.assign(words(`${k} less than ${m} times a number`, `${k} menos que ${m} veces un número`), { solution: [`${m}n ${M} ${k}`], sample: [`${k} ${M} ${m}n`], mistake: 'less-than-order', plant: 0 });
  } },
  { name: 'subtracted from a product', level: 2, topic: 'expression', moves: ['write-equation'], make(r) {
    const m = ri(r, 2, 9), k = ri(r, 2, 15), v = pick(r, LET);
    if (k === m) return null;
    const w = words(`${k} subtracted from the product of ${m} and a number ${v}`, `${k} menos que el producto de ${m} y un número ${v}`);
    return w && Object.assign(w, { solution: [`${m}${v} ${M} ${k}`], sample: [`${k} ${M} ${m}${v}`], mistake: 'less-than-order', plant: 0 });
  } },
  { name: 'fewer than half', level: 2, topic: 'expression', moves: ['write-equation'], make(r) {
    const k = ri(r, 2, 12);
    return Object.assign(words(`${k} fewer than half of a number`, `${k} menos que la mitad de un número`), { solution: [`n/2 ${M} ${k}`], sample: [`${k} ${M} n/2`], mistake: 'less-than-order', plant: 0 });
  } },
  { name: 'movie ticket', level: 2, topic: 'word', word: true, moves: ['write-equation'], make(r) {
    const m = ri(r, 2, 4), k = ri(r, 1, 3);
    return Object.assign(story('Movie snacks', 'Meriendas en el cine',
      `A movie ticket costs $${k} less than ${m} times the price of a snack. A snack costs s dollars. Write an expression for the price of the ticket.`,
      `Una entrada de cine cuesta $${k} menos que ${m} veces el precio de una merienda. Una merienda cuesta s dólares. Escribe una expresión para el precio de la entrada.`,
      `${W}${k} less than ${m} times a number s`), { solution: [`${m}s ${M} ${k}`], sample: [`${k} ${M} ${m}s`], mistake: 'less-than-order', plant: 0 });
  } },
  // ------------------------------------------------------------------ harder: a grouped phrase
  { name: 'times a sum', level: 3, topic: 'expression', also: ['found-distribute'], moves: ['write-equation', 'distribute'], make(r) {
    const m = ri(r, 2, 6), k = ri(r, 2, 9);
    if (k === m) return null;
    const en = m === 2 ? `twice the sum of a number and ${k}` : `${m} times the sum of a number and ${k}`;
    const es = m === 2 ? `el doble de la suma de un número y ${k}` : `${m} veces la suma de un número y ${k}`;
    return Object.assign(words(en, es), { solution: [`${m}(n + ${k})`, `${m}n + ${m * k}`], sample: [`${m}(n + ${k})`, `${m}n + ${k}`], mistake: 'distribute-partial', plant: 1 });
  } },
  { name: 'times a difference', level: 3, topic: 'expression', also: ['found-distribute'], moves: ['write-equation', 'distribute'], make(r) {
    const m = ri(r, 3, 6), k = ri(r, 2, 9), v = pick(r, LET);
    if (k === m) return null;
    return Object.assign(words(`${m} times the difference of a number ${v} and ${k}`, `${m} veces la diferencia de un número ${v} y ${k}`), { solution: [`${m}(${v} ${M} ${k})`, `${m}${v} ${M} ${m * k}`], sample: [`${m}(${v} ${M} ${k})`, `${m}${v} ${M} ${k}`], mistake: 'distribute-partial', plant: 1 });
  } },
  { name: 'less than a quotient', level: 3, topic: 'expression', moves: ['write-equation'], make(r) {
    const m = ri(r, 2, 8), k = ri(r, 2, 12);
    if (k === m) return null;
    return Object.assign(words(`${k} less than the quotient of a number and ${m}`, `${k} menos que el cociente de un número y ${m}`), { solution: [`n/${m} ${M} ${k}`], sample: [`${k} ${M} n/${m}`], mistake: 'less-than-order', plant: 0 });
  } },
  { name: 'snack and drink', level: 3, topic: 'word', word: true, also: ['found-distribute'], moves: ['write-equation', 'distribute'], make(r) {
    const m = ri(r, 3, 6), k = ri(r, 2, 4);
    if (k === m) return null;
    return Object.assign(story('Lunch for friends', 'Almuerzo para amigos',
      `Each of ${m} friends buys a sandwich for s dollars and a drink for $${k}. Write an expression for the total cost.`,
      `Cada uno de ${m} amigos compra un sándwich por s dólares y una bebida por $${k}. Escribe una expresión para el costo total.`,
      `${W}${m} times the sum of a number s and ${k}`), { solution: [`${m}(s + ${k})`, `${m}s + ${m * k}`], sample: [`${m}(s + ${k})`, `${m}s + ${k}`], mistake: 'distribute-partial', plant: 1 });
  } }
];

module.exports = { T };
