/*
 * Part 2 templates, the quadratics unit (small steps, part 2, section 5). See scripts/content-templates-part2.js for
 * the shape. The engine checks every line of a quadratic equation (factoring, the zero product rule, square roots,
 * completing the square, the quadratic formula with numbers); the discriminant, the axis of symmetry and the vertex are
 * stories with a numeric target. Original problems only.
 * `warmOnly: true` (step A2): the problem is arithmetic a skill leans on, or its story hands over the procedure, so it is
 * a warm-up that counts toward nothing and writes no check-up item; the skill's own questions are
 * scripts/content-templates-a2.js.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const H2 = require('./content-templates-part2.js').helpers;
const { M, n, ri, pick, nz, fr, tm, story } = H;
const { numStory, sq, poly, bin, binA } = H2;
const T = {};
const roots = (a, b) => `x = ${a} or x = ${b}`;
const squarefree = [2, 3, 5, 6, 7, 10];
// A story that calls x a length or a time and has a negative solution ends by asking which value makes sense (the
// review of October 2026): scripts/content-gen.js drops such a story without this sentence.
const SENSE = {
  length: ' Then decide which value makes sense: a length can’t be negative.',
  lengthEs: ' Luego decide qué valor tiene sentido: una longitud no puede ser negativa.',
  time: ' Then decide which value makes sense: a time can’t be negative.',
  timeEs: ' Luego decide qué valor tiene sentido: un tiempo no puede ser negativo.',
  count: ' Then decide which value makes sense: a count can’t be negative.',
  countEs: ' Luego decide qué valor tiene sentido: una cantidad no puede ser negativa.'
};
// the sentence only when a root is negative (a story whose roots are both positive has nothing to decide)
const ifNeg = (neg, s) => (neg ? s : '');
// (ax + p)(x + q) multiplied out
const expand = (a, p, q) => poly(a, a * q + p, p * q);

T['quad-zero-product'] = [
  { name: 'two factors', level: 1, topic: 'quadratic', moves: ['zero-product', 'undo-add-sub'], make(r) {
    const p = ri(r, 1, 8), q = ri(r, 1, 8); if (p === q) return null;
    return { text: `Solve ${bin(-p)}${bin(q)} = 0`, solution: [`x ${M} ${p} = 0 or x + ${q} = 0`, roots(p, n(-q))], sample: [`x ${M} ${p} = 0 or x + ${q} = 0`, roots(n(-p), q)], mistake: 'zero-product' };
  } },
  { name: 'zero on the left', level: 1, topic: 'quadratic', moves: ['zero-product', 'undo-add-sub'], make(r) {
    const p = ri(r, 1, 9), q = ri(r, 1, 9); if (p === q) return null;
    return { text: `Solve 0 = ${bin(p)}${bin(-q)}`, solution: [roots(n(-p), q)], sample: [roots(p, n(-q))], mistake: 'zero-product' };
  } },
  { name: 'coefficient in a factor', level: 2, topic: 'quadratic', moves: ['zero-product', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), p = ri(r, 1, 9), q = ri(r, 1, 7); if (p % a === 0) return null;
    return { text: `Solve ${binA(a, -p)}${bin(q)} = 0`, solution: [`${a}x ${M} ${p} = 0 or x + ${q} = 0`, `${a}x = ${p} or x = ${n(-q)}`, roots(fr(p, a), n(-q))], sample: [`${a}x ${M} ${p} = 0 or x + ${q} = 0`, roots(p, n(-q))], mistake: 'inverse-operation' };
  } },
  { name: 'x times a factor', level: 2, topic: 'quadratic', moves: ['zero-product', 'undo-add-sub'], make(r) {
    const q = nz(r, -9, 9);
    return { text: `Solve x${bin(q)} = 0`, solution: [`x = 0 or x + ${n(q)} = 0`.replace('+ −', M + ' '), roots(0, n(-q))], sample: [`x = ${n(-q)}`], mistake: 'lost-solution' };
  } },
  { name: 'two coefficients', level: 3, topic: 'quadratic', moves: ['zero-product', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 4), p = ri(r, 1, 7), b = ri(r, 2, 5), q = ri(r, 1, 7); if (p % a === 0 || q % b === 0 || p * b === q * a) return null;
    return { text: `Solve ${binA(a, p)}${binA(b, -q)} = 0`, solution: [`${a}x + ${p} = 0 or ${b}x ${M} ${q} = 0`, `${a}x = ${n(-p)} or ${b}x = ${q}`, roots(fr(-p, a), fr(q, b))], sample: [`${a}x + ${p} = 0 or ${b}x ${M} ${q} = 0`, `${a}x = ${n(-p)} or ${b}x = ${q}`, roots(fr(p, a), fr(-q, b))], mistake: 'zero-product' };
  } },
  { name: 'ball on the ground', level: 1, topic: 'word', word: true, moves: ['zero-product', 'undo-add-sub'], make(r) {
    const p = ri(r, 2, 8), q = ri(r, 1, 5); if (p === q) return null;
    return Object.assign(story('When the ball lands', 'Cuándo cae la pelota', `A ball is thrown, and its height is 0 when ${bin(-p)}${bin(q)} = 0, where x is the time in seconds. Find both values of x.${SENSE.time}`, `Lanzan una pelota, y su altura es 0 cuando ${bin(-p)}${bin(q)} = 0, donde x es el tiempo en segundos. Halla los dos valores de x.${SENSE.timeEs}`, `Solve ${bin(-p)}${bin(q)} = 0`),
      { solution: [`${bin(-p)}${bin(q)} = 0`, `x ${M} ${p} = 0 or x + ${q} = 0`, roots(p, n(-q))], sample: [`${bin(-p)}${bin(q)} = 0`, `x ${M} ${p} = 0 or x + ${q} = 0`, roots(n(-p), q)], mistake: 'zero-product' });
  } },
  { name: 'two prices', level: 2, topic: 'word', word: true, moves: ['zero-product', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 4), p = ri(r, 1, 7), q = ri(r, 1, 6); if (p % a === 0) return null;
    return Object.assign(story('A profit of zero', 'Una ganancia de cero', `A stand's profit is zero when ${binA(a, -p)}${bin(q)} = 0, where x is the price in dollars. Find both values of x.`, `La ganancia de un puesto es cero cuando ${binA(a, -p)}${bin(q)} = 0, donde x es el precio en dólares. Halla los dos valores de x.`, `Solve ${binA(a, -p)}${bin(q)} = 0`),
      { solution: [`${binA(a, -p)}${bin(q)} = 0`, `${a}x ${M} ${p} = 0 or x + ${q} = 0`, `${a}x = ${p} or x = ${n(-q)}`, roots(fr(p, a), n(-q))], sample: [`${binA(a, -p)}${bin(q)} = 0`, `${a}x ${M} ${p} = 0 or x + ${q} = 0`, roots(p, n(-q))], mistake: 'inverse-operation' });
  } },
  { name: 'rocket', level: 3, topic: 'word', word: true, moves: ['zero-product', 'undo-add-sub'], make(r) {
    const q = ri(r, 2, 9);
    return Object.assign(story('A model rocket', 'Un cohete de juguete', `A model rocket is on the ground when x${bin(-q)} = 0, where x is the time in seconds. Find both values of x.`, `Un cohete de juguete está en el suelo cuando x${bin(-q)} = 0, donde x es el tiempo en segundos. Halla los dos valores de x.`, `Solve x${bin(-q)} = 0`),
      { solution: [`x${bin(-q)} = 0`, `x = 0 or x ${M} ${q} = 0`, roots(0, q)], sample: [`x${bin(-q)} = 0`, `x = ${q}`], mistake: 'lost-solution' });
  } }
];

T['quad-factor-solve'] = [
  { name: 'both plus', level: 1, topic: 'quadratic', moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 6), q = ri(r, p + 1, 8);
    return { text: `Solve ${poly(1, p + q, p * q)} = 0`, solution: [`${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${bin(p)}${bin(q)} = 0`, roots(p, q)], mistake: 'zero-product' };
  } },
  { name: 'both minus', level: 2, topic: 'quadratic', moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 6), q = ri(r, p + 1, 8);
    return { text: `Solve ${poly(1, -(p + q), p * q)} = 0`, solution: [`${bin(-p)}${bin(-q)} = 0`, roots(p, q)], sample: [`${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], mistake: 'factoring' };
  } },
  { name: 'mixed signs', level: 2, topic: 'quadratic', moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 6), q = -ri(r, 1, 8); if (p + q === 0) return null;
    return { text: `Solve ${poly(1, p + q, p * q)} = 0`, solution: [`${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${bin(p)}${bin(q)} = 0`, `x = ${n(-p)}`], mistake: 'lost-solution' };
  } },
  { name: 'repeated root', level: 3, topic: 'quadratic', moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 8);
    return { text: `Solve ${poly(1, 2 * p, p * p)} = 0`, solution: [`${bin(p)}${bin(p)} = 0`, `x = ${n(-p)}`], sample: [`${bin(p)}${bin(p)} = 0`, `x = ${p}`], mistake: 'zero-product' };
  } },
  { name: 'bigger numbers', level: 3, topic: 'quadratic', moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 2, 5), q = -ri(r, 6, 12);
    return { text: `Solve ${poly(1, p + q, p * q)} = 0`, solution: [`${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${bin(-p)}${bin(-q)} = 0`, roots(p, q)], mistake: 'factoring' };
  } },
  { name: 'ball height zero', level: 1, topic: 'word', word: true, moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 5), q = ri(r, p + 1, 7);
    return Object.assign(story('Both times on the ground', 'Las dos veces en el suelo', `A path crosses the ground where ${poly(1, -(p + q), p * q)} = 0, with x in meters. Find both values of x.`, `Una trayectoria cruza el suelo donde ${poly(1, -(p + q), p * q)} = 0, con x en metros. Halla los dos valores de x.`, `Solve ${poly(1, -(p + q), p * q)} = 0`),
      { solution: [`${poly(1, -(p + q), p * q)} = 0`, `${bin(-p)}${bin(-q)} = 0`, roots(p, q)], sample: [`${poly(1, -(p + q), p * q)} = 0`, `${bin(-p)}${bin(-q)} = 0`, roots(n(-p), n(-q))], mistake: 'zero-product' });
  } },
  { name: 'break-even', level: 2, topic: 'word', word: true, moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 6), q = -ri(r, 1, 8); if (p + q === 0) return null;
    return Object.assign(story('Breaking even', 'Sin ganar ni perder', `A club breaks even when ${poly(1, p + q, p * q)} = 0, where x is the number of boxes. Find both values of x.${SENSE.count}`, `Un club no gana ni pierde cuando ${poly(1, p + q, p * q)} = 0, donde x es el número de cajas. Halla los dos valores de x.${SENSE.countEs}`, `Solve ${poly(1, p + q, p * q)} = 0`),
      { solution: [`${poly(1, p + q, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${poly(1, p + q, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, `x = ${n(-q)}`], mistake: 'lost-solution' });
  } },
  { name: 'area equation', level: 3, topic: 'word', word: true, moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 2, 5), q = -ri(r, 6, 11);
    return Object.assign(story('A garden equation', 'La ecuación de un jardín', `A garden's design leads to ${poly(1, p + q, p * q)} = 0, where x is a length in feet. Find both values of x.${SENSE.length}`, `El diseño de un jardín lleva a ${poly(1, p + q, p * q)} = 0, donde x es una longitud en pies. Halla los dos valores de x.${SENSE.lengthEs}`, `Solve ${poly(1, p + q, p * q)} = 0`),
      { solution: [`${poly(1, p + q, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${poly(1, p + q, p * q)} = 0`, `${bin(-p)}${bin(-q)} = 0`, roots(p, q)], mistake: 'factoring' });
  } }
];

T['quad-factor-rearrange'] = [
  { name: 'number on the right', level: 1, topic: 'quadratic', moves: ['undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 5), q = -ri(r, 1, 7); if (p + q === 0) return null;
    return { text: `Solve ${poly(1, p + q, 0)} = ${n(-p * q)}`, solution: [`${poly(1, p + q, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${poly(1, p + q, -p * q)} = 0`], mistake: 'move-term-sign' };
  } },
  { name: 'x² = kx', level: 2, topic: 'quadratic', moves: ['undo-add-sub', 'factor', 'zero-product'], make(r) {
    const k = ri(r, 2, 9);
    return { text: `Solve x² = ${k}x`, solution: [`x² ${M} ${k}x = 0`, `x${bin(-k)} = 0`, roots(0, k)], sample: [`x = ${k}`], mistake: 'lost-solution' };
  } },
  { name: 'x terms on both sides', level: 2, topic: 'quadratic', moves: ['undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 5), q = ri(r, 1, 6), k = ri(r, 1, 4); if (p === q) return null;
    return { text: `Solve ${poly(1, p + q + k, p * q)} = ${k}x`, solution: [`${poly(1, p + q, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${poly(1, p + q + 2 * k, p * q)} = 0`], mistake: 'move-term-sign' };
  } },
  { name: 'product equals a number', level: 3, topic: 'quadratic', moves: ['distribute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 6), q = -ri(r, 1, 8), k = p + q; if (k === 0) return null;
    return { text: `Solve x${bin(k)} = ${n(-p * q)}`, solution: [`${poly(1, k, 0)} = ${n(-p * q)}`, `${poly(1, k, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`x = ${n(-p * q)} or x + ${n(k)} = ${n(-p * q)}`.replace('+ −', M + ' ')], mistake: 'zero-product' };
  } },
  { name: 'everything on the right', level: 3, topic: 'quadratic', moves: ['undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 6), q = -ri(r, 1, 8); if (p + q === 0) return null;
    return { text: `Solve ${n(-p * q)} = x² + ${tm(p + q, 'x')}`.replace('+ −', M + ' '), solution: [`0 = ${poly(1, p + q, p * q)}`, `0 = ${bin(p)}${bin(q)}`, roots(n(-p), n(-q))], sample: [`0 = ${poly(1, p + q, -p * q)}`], mistake: 'move-term-sign' };
  } },
  { name: 'rectangle area', level: 1, topic: 'word', word: true, moves: ['undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 2, 6), q = -ri(r, 7, 12), k = p + q;
    return Object.assign(story('A rectangle from its area', 'Un rectángulo a partir de su área', `A rectangle x feet long and x ${M} ${-k} feet wide has an area of ${-p * q} square feet, so x² ${M} ${-k}x = ${-p * q}. Find both values of x.${SENSE.length}`, `Un rectángulo de x pies de largo y x ${M} ${-k} pies de ancho tiene un área de ${-p * q} pies cuadrados, así que x² ${M} ${-k}x = ${-p * q}. Halla los dos valores de x.${SENSE.lengthEs}`, `Solve x² ${M} ${-k}x = ${-p * q}`),
      { solution: [`x² ${M} ${-k}x = ${-p * q}`, `${poly(1, k, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`x² ${M} ${-k}x = ${-p * q}`, `${poly(1, k, -p * q)} = 0`], mistake: 'move-term-sign' });
  } },
  { name: 'number squared equals multiple', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'factor', 'zero-product'], make(r) {
    const k = ri(r, 3, 9);
    return Object.assign(story('A number and its square', 'Un número y su cuadrado', `The square of a number x equals ${k} times the number, so x² = ${k}x. Find both values of x.`, `El cuadrado de un número x es igual a ${k} veces el número, así que x² = ${k}x. Halla los dos valores de x.`, `Solve x² = ${k}x`),
      { solution: [`x² = ${k}x`, `x² ${M} ${k}x = 0`, `x${bin(-k)} = 0`, roots(0, k)], sample: [`x² = ${k}x`, `x = ${k}`], mistake: 'lost-solution' });
  } },
  { name: 'frame', level: 3, topic: 'word', word: true, moves: ['distribute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 5), q = -ri(r, 6, 10), k = p + q;
    return Object.assign(story('A photo in a frame', 'Una foto en un marco', `A photo x inches wide and x ${M} ${-k} inches tall covers ${-p * q} square inches, so x(x ${M} ${-k}) = ${-p * q}. Find both values of x.${SENSE.length}`, `Una foto de x pulgadas de ancho y x ${M} ${-k} pulgadas de alto cubre ${-p * q} pulgadas cuadradas, así que x(x ${M} ${-k}) = ${-p * q}. Halla los dos valores de x.${SENSE.lengthEs}`, `Solve x(x ${M} ${-k}) = ${-p * q}`),
      { solution: [`x(x ${M} ${-k}) = ${-p * q}`, `x² ${M} ${-k}x = ${-p * q}`, `${poly(1, k, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`x(x ${M} ${-k}) = ${-p * q}`, `x = ${-p * q} or x ${M} ${-k} = ${-p * q}`], mistake: 'zero-product' });
  } }
];

T['quad-factor-gcf'] = [
  { name: 'x common', level: 1, topic: 'quadratic', moves: ['factor', 'zero-product'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 1, 7);
    return { text: `Solve ${sq(a)} + ${a * b}x = 0`, solution: [`${a}x(x + ${b}) = 0`, roots(0, n(-b))], sample: [`${a}x + ${a * b} = 0`, `x = ${n(-b)}`], mistake: 'lost-solution' };
  } },
  { name: 'number common', level: 2, topic: 'quadratic', moves: ['factor', 'zero-product'], make(r) {
    const g = pick(r, [2, 3, 4]), p = ri(r, 1, 5), q = -ri(r, 1, 6); if (p + q === 0 || -q === g || -p === g) return null;
    return { text: `Solve ${poly(g, g * (p + q), g * p * q)} = 0`, solution: [`${g}(${poly(1, p + q, p * q)}) = 0`, `${g}${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${g}(${poly(1, p + q, p * q)}) = 0`, `${g}${bin(p)}${bin(q)} = 0`, `x = ${g} or x = ${n(-p)} or x = ${n(-q)}`], mistake: 'extra-solution' };
  } },
  { name: 'divide out first', level: 2, topic: 'quadratic', moves: ['undo-mult-div', 'factor', 'zero-product'], make(r) {
    const g = pick(r, [2, 3, 5]), p = ri(r, 1, 5), q = ri(r, p + 1, 7);
    return { text: `Solve ${poly(g, -g * (p + q), g * p * q)} = 0`, solution: [`${poly(1, -(p + q), p * q)} = 0`, `${bin(-p)}${bin(-q)} = 0`, roots(p, q)], sample: [`${poly(1, -g * (p + q), g * p * q)} = 0`], mistake: 'divide-one-term' };
  } },
  { name: 'negative common', level: 3, topic: 'quadratic', moves: ['factor', 'zero-product'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 1, 8);
    return { text: `Solve ${M}${a}x² + ${a * b}x = 0`, solution: [`${M}${a}x(x ${M} ${b}) = 0`, roots(0, b)], sample: [`${M}${a}x(x + ${b}) = 0`, roots(0, n(-b))], mistake: 'factoring' };
  } },
  { name: 'x common with a coefficient', level: 3, topic: 'quadratic', moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const g = ri(r, 2, 4), a = ri(r, 2, 5), b = ri(r, 1, 7); if (b % a === 0) return null;
    return { text: `Solve ${sq(g * a)} ${M} ${g * b}x = 0`, solution: [`${g}x(${a}x ${M} ${b}) = 0`, `x = 0 or ${a}x = ${b}`, roots(0, fr(b, a))], sample: [`${g}x(${a}x ${M} ${b}) = 0`, roots(0, b)], mistake: 'inverse-operation' };
  } },
  { name: 'thrown ball', level: 1, topic: 'word', word: true, moves: ['factor', 'zero-product'], make(r) {
    const a = pick(r, [4, 5]), b = ri(r, 2, 8);
    return Object.assign(story('A ball thrown up', 'Una pelota lanzada hacia arriba', `A ball is on the ground when ${M}${a}x² + ${a * b}x = 0, where x is the time in seconds. Find both values of x.`, `Una pelota está en el suelo cuando ${M}${a}x² + ${a * b}x = 0, donde x es el tiempo en segundos. Halla los dos valores de x.`, `Solve ${M}${a}x² + ${a * b}x = 0`),
      { solution: [`${M}${a}x² + ${a * b}x = 0`, `${M}${a}x(x ${M} ${b}) = 0`, roots(0, b)], sample: [`${M}${a}x² + ${a * b}x = 0`, `${M}${a}x + ${a * b} = 0`, `x = ${b}`], mistake: 'lost-solution' });
  } },
  { name: 'doubled equation', level: 2, topic: 'word', word: true, moves: ['factor', 'zero-product'], make(r) {
    const g = pick(r, [2, 3]), p = ri(r, 1, 5), q = -ri(r, 1, 6); if (p + q === 0 || -q === g || -p === g) return null;
    return Object.assign(story('Twice the area', 'El doble del área', `A garden plan gives ${poly(g, g * (p + q), g * p * q)} = 0, where x is a length in meters. Find both values of x.${SENSE.length}`, `El plano de un jardín da ${poly(g, g * (p + q), g * p * q)} = 0, donde x es una longitud en metros. Halla los dos valores de x.${SENSE.lengthEs}`, `Solve ${poly(g, g * (p + q), g * p * q)} = 0`),
      { solution: [`${poly(g, g * (p + q), g * p * q)} = 0`, `${g}(${poly(1, p + q, p * q)}) = 0`, `${g}${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${poly(g, g * (p + q), g * p * q)} = 0`, `${g}(${poly(1, p + q, p * q)}) = 0`, `${g}${bin(p)}${bin(q)} = 0`, `x = ${g} or x = ${n(-p)} or x = ${n(-q)}`], mistake: 'extra-solution' });
  } },
  { name: 'tripled', level: 3, topic: 'word', word: true, moves: ['undo-mult-div', 'factor', 'zero-product'], make(r) {
    const g = pick(r, [3, 4, 5]), p = ri(r, 1, 4), q = ri(r, p + 1, 7);
    return Object.assign(story('A scaled-up plan', 'Un plano ampliado', `A plan scaled by ${g} gives ${poly(g, -g * (p + q), g * p * q)} = 0, where x is a length in feet. Find both values of x.`, `Un plano ampliado por ${g} da ${poly(g, -g * (p + q), g * p * q)} = 0, donde x es una longitud en pies. Halla los dos valores de x.`, `Solve ${poly(g, -g * (p + q), g * p * q)} = 0`),
      { solution: [`${poly(g, -g * (p + q), g * p * q)} = 0`, `${poly(1, -(p + q), p * q)} = 0`, `${bin(-p)}${bin(-q)} = 0`, roots(p, q)], sample: [`${poly(g, -g * (p + q), g * p * q)} = 0`, `${poly(1, -g * (p + q), g * p * q)} = 0`], mistake: 'divide-one-term' });
  } }
];

T['quad-factor-a-not-1'] = [
  { name: 'a = 2', level: 1, topic: 'quadratic', moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const p = pick(r, [1, 3, 5]), q = nz(r, -6, 6); if (2 * q + p === 0) return null;
    return { text: `Solve ${expand(2, p, q)} = 0`, solution: [`${binA(2, p)}${bin(q)} = 0`, roots(fr(-p, 2), n(-q))], sample: [`${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], mistake: 'factoring' };
  } },
  { name: 'a = 3', level: 2, topic: 'quadratic', moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const p = pick(r, [1, 2, 4, 5]), q = nz(r, -6, 6); if (3 * q + p === 0) return null;
    return { text: `Solve ${expand(3, p, q)} = 0`, solution: [`${binA(3, p)}${bin(q)} = 0`, `3x = ${n(-p)} or x = ${n(-q)}`, roots(fr(-p, 3), n(-q))], sample: [`${binA(3, p)}${bin(q)} = 0`, roots(n(-p), n(-q))], mistake: 'inverse-operation' };
  } },
  { name: 'negative a-root', level: 2, topic: 'quadratic', moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const a = pick(r, [2, 5]), p = -ri(r, 1, 7), q = ri(r, 1, 6); if (p % a === 0 || a * q + p === 0) return null;
    return { text: `Solve ${expand(a, p, q)} = 0`, solution: [`${binA(a, p)}${bin(q)} = 0`, roots(fr(-p, a), n(-q))], sample: [`${binA(a, p)}${bin(q)} = 0`, roots(fr(p, a), q)], mistake: 'zero-product' };
  } },
  { name: 'both factors with coefficients', level: 3, topic: 'quadratic', moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const a = 2, p = pick(r, [1, 3, 5]), b = 3, q = pick(r, [-2, -1, 1, 2, 4]); const B = a * q + b * p; if (B === 0 || p === q) return null;
    return { text: `Solve ${poly(a * b, B, p * q)} = 0`, solution: [`${binA(a, p)}${binA(b, q)} = 0`, roots(fr(-p, a), fr(-q, b))], sample: [`${binA(a, p)}${binA(b, q)} = 0`, roots(fr(-p, b), fr(-q, a))], mistake: 'inverse-operation' };
  } },
  { name: 'a = 4', level: 3, topic: 'quadratic', moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const p = pick(r, [1, 3, 5, 7]), q = nz(r, -5, 5); if (4 * q + p === 0) return null;
    return { text: `Solve ${expand(4, p, q)} = 0`, solution: [`${binA(4, p)}${bin(q)} = 0`, roots(fr(-p, 4), n(-q))], sample: [`${binA(2, p)}${binA(2, q)} = 0`], mistake: 'factoring' };
  } },
  { name: 'frame with a = 2', level: 1, topic: 'word', word: true, moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const p = pick(r, [1, 3, 5]), q = -ri(r, 1, 6);
    return Object.assign(story('A poster', 'Un cartel', `A poster's size leads to ${expand(2, p, q)} = 0, where x is a length in inches. Find both values of x.${SENSE.length}`, `El tamaño de un cartel lleva a ${expand(2, p, q)} = 0, donde x es una longitud en pulgadas. Halla los dos valores de x.${SENSE.lengthEs}`, `Solve ${expand(2, p, q)} = 0`),
      { solution: [`${expand(2, p, q)} = 0`, `${binA(2, p)}${bin(q)} = 0`, roots(fr(-p, 2), n(-q))], sample: [`${expand(2, p, q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], mistake: 'factoring' });
  } },
  { name: 'ticket price', level: 2, topic: 'word', word: true, moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const p = pick(r, [1, 2, 4, 5]), q = -ri(r, 1, 6);
    return Object.assign(story('A ticket price', 'El precio de un boleto', `A fundraiser's math gives ${expand(3, p, q)} = 0, where x is the price in dollars. Find both values of x.`, `Las cuentas de una colecta dan ${expand(3, p, q)} = 0, donde x es el precio en dólares. Halla los dos valores de x.`, `Solve ${expand(3, p, q)} = 0`),
      { solution: [`${expand(3, p, q)} = 0`, `${binA(3, p)}${bin(q)} = 0`, `3x = ${n(-p)} or x = ${n(-q)}`, roots(fr(-p, 3), n(-q))], sample: [`${expand(3, p, q)} = 0`, `${binA(3, p)}${bin(q)} = 0`, roots(n(-p), n(-q))], mistake: 'inverse-operation' });
  } },
  { name: 'launch', level: 3, topic: 'word', word: true, moves: ['factor', 'zero-product', 'undo-mult-div'], make(r) {
    const a = pick(r, [2, 5]), p = -ri(r, 1, 7), q = ri(r, 1, 6); if (p % a === 0 || a * q + p === 0) return null;
    return Object.assign(story('A launch', 'Un lanzamiento', `A launch model gives ${expand(a, p, q)} = 0, where x is the time in seconds. Find both values of x.${SENSE.time}`, `Un modelo de lanzamiento da ${expand(a, p, q)} = 0, donde x es el tiempo en segundos. Halla los dos valores de x.${SENSE.timeEs}`, `Solve ${expand(a, p, q)} = 0`),
      { solution: [`${expand(a, p, q)} = 0`, `${binA(a, p)}${bin(q)} = 0`, roots(fr(-p, a), n(-q))], sample: [`${expand(a, p, q)} = 0`, `${binA(a, p)}${bin(q)} = 0`, roots(fr(p, a), q)], mistake: 'zero-product' });
  } }
];

T['quad-zeros-factors'] = [
  { name: 'zeros from factors', level: 1, topic: 'word', word: true, moves: ['zero-product', 'undo-add-sub'], make(r) {
    const p = ri(r, 1, 8), q = ri(r, 1, 8); if (p === q) return null;
    return Object.assign(story('Zeros of a function', 'Ceros de una función', `A function is y = ${bin(-p)}${bin(q)}. Its zeros are the x values where y is 0. Find both.`, `Una función es y = ${bin(-p)}${bin(q)}. Sus ceros son los valores de x donde y es 0. Halla los dos.`, `Solve ${bin(-p)}${bin(q)} = 0`),
      { solution: [`${bin(-p)}${bin(q)} = 0`, roots(p, n(-q))], sample: [`${bin(-p)}${bin(q)} = 0`, roots(n(-p), q)], mistake: 'zero-product' });
  } },
  { name: 'x-intercepts', level: 1, topic: 'word', word: true, moves: ['zero-product', 'undo-add-sub'], make(r) {
    const p = ri(r, 1, 7), q = ri(r, 1, 7); if (p === q) return null;
    return Object.assign(story('Where a graph crosses', 'Dónde cruza una gráfica', `The graph of y = ${bin(p)}${bin(-q)} crosses the x-axis where y = 0. Find both x values.`, `La gráfica de y = ${bin(p)}${bin(-q)} cruza el eje x donde y = 0. Halla los dos valores de x.`, `Solve ${bin(p)}${bin(-q)} = 0`),
      { solution: [`${bin(p)}${bin(-q)} = 0`, roots(n(-p), q)], sample: [`${bin(p)}${bin(-q)} = 0`, `x = ${q}`], mistake: 'lost-solution' });
  } },
  { name: 'zeros from standard form', level: 2, topic: 'word', word: true, moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 6), q = -ri(r, 1, 8); if (p + q === 0) return null;
    return Object.assign(story('Zeros from standard form', 'Ceros desde la forma estándar', `A function is y = ${poly(1, p + q, p * q)}. Find its zeros, the x values where y is 0.`, `Una función es y = ${poly(1, p + q, p * q)}. Halla sus ceros, los valores de x donde y es 0.`, `Solve ${poly(1, p + q, p * q)} = 0`),
      { solution: [`${poly(1, p + q, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], sample: [`${poly(1, p + q, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(p, q)], mistake: 'zero-product' });
  } },
  { name: 'intercepts from standard form', level: 2, topic: 'word', word: true, moves: ['factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 5), q = ri(r, p + 1, 8);
    return Object.assign(story('Intercepts of a parabola', 'Intersecciones de una parábola', `The parabola y = ${poly(1, -(p + q), p * q)} crosses the x-axis where y = 0. Find both x values.`, `La parábola y = ${poly(1, -(p + q), p * q)} cruza el eje x donde y = 0. Halla los dos valores de x.`, `Solve ${poly(1, -(p + q), p * q)} = 0`),
      { solution: [`${poly(1, -(p + q), p * q)} = 0`, `${bin(-p)}${bin(-q)} = 0`, roots(p, q)], sample: [`${poly(1, -(p + q), p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, roots(n(-p), n(-q))], mistake: 'factoring' });
  } },
  { name: 'coefficient factor', level: 3, topic: 'word', word: true, moves: ['zero-product', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), p = ri(r, 1, 7), q = ri(r, 1, 7); if (p % a === 0) return null;
    return Object.assign(story('Zeros with a coefficient', 'Ceros con un coeficiente', `A function is y = ${binA(a, -p)}${bin(q)}. Find its zeros, the x values where y is 0.`, `Una función es y = ${binA(a, -p)}${bin(q)}. Halla sus ceros, los valores de x donde y es 0.`, `Solve ${binA(a, -p)}${bin(q)} = 0`),
      { solution: [`${binA(a, -p)}${bin(q)} = 0`, `${a}x ${M} ${p} = 0 or x + ${q} = 0`, roots(fr(p, a), n(-q))], sample: [`${binA(a, -p)}${bin(q)} = 0`, `${a}x ${M} ${p} = 0 or x + ${q} = 0`, roots(p, n(-q))], mistake: 'inverse-operation' });
  } },
  { name: 'x times a factor', level: 3, topic: 'word', word: true, moves: ['factor', 'zero-product'], make(r) {
    const k = ri(r, 2, 9);
    return Object.assign(story('A parabola through the origin', 'Una parábola por el origen', `The graph of y = x² ${M} ${k}x crosses the x-axis where y = 0. Find both x values.`, `La gráfica de y = x² ${M} ${k}x cruza el eje x donde y = 0. Halla los dos valores de x.`, `Solve x² ${M} ${k}x = 0`),
      { solution: [`x² ${M} ${k}x = 0`, `x${bin(-k)} = 0`, roots(0, k)], sample: [`x² ${M} ${k}x = 0`, `x = ${k}`], mistake: 'lost-solution' });
  } }
];

T['quad-sqrt-solve'] = [
  { name: 'x² = k²', level: 1, topic: 'quadratic', moves: ['square-root'], make(r) {
    const k = ri(r, 2, 12);
    return { text: `Solve x² = ${k * k}`, solution: [`x = ±${k}`], sample: [`x = ${k}`], mistake: 'forgot-plus-minus' };
  } },
  { name: 'ax² = c', level: 2, topic: 'quadratic', moves: ['undo-mult-div', 'square-root'], make(r) {
    const a = ri(r, 2, 6), k = ri(r, 2, 9);
    return { text: `Solve ${a}x² = ${a * k * k}`, solution: [`x² = ${k * k}`, `x = ±${k}`], sample: [`x² = ${k * k}`, `x = ${k}`], mistake: 'forgot-plus-minus' };
  } },
  { name: 'x² + c = d', level: 2, topic: 'quadratic', moves: ['undo-add-sub', 'square-root'], make(r) {
    const k = ri(r, 2, 9), c = ri(r, 1, 20);
    return { text: `Solve x² + ${c} = ${k * k + c}`, solution: [`x² = ${k * k}`, `x = ±${k}`], sample: [`x² = ${k * k + 2 * c}`], mistake: 'move-term-sign' };
  } },
  { name: 'not a perfect square', level: 3, topic: 'quadratic', moves: ['square-root'], make(r) {
    const s = pick(r, [2, 3, 4, 5]), m = pick(r, squarefree);
    return { text: `Solve x² = ${s * s * m}`, solution: [`x = ±√${s * s * m}`, `x = ±${s}√${m}`], sample: [`x = ±√${s * s * m}`, `x = ±${s * s}√${m}`], mistake: 'arithmetic' };
  } },
  { name: 'no real solution', level: 3, topic: 'quadratic', moves: ['undo-add-sub', 'square-root', 'classify'], make(r) {
    const k = ri(r, 2, 9), c = ri(r, 1, 9);
    return { text: `Solve x² + ${k * k + c} = ${c}`, solution: [`x² = ${n(-k * k)}`, 'no real solution'], sample: [`x² = ${n(-k * k)}`, `x = ±${k}`], mistake: 'sign-slip' };
  } },
  { name: 'square tile', level: 1, topic: 'word', word: true, moves: ['square-root'], make(r) {
    const k = ri(r, 3, 12);
    return Object.assign(story('A square tile', 'Una loseta cuadrada', `A square tile has an area of ${k * k} square inches, so x² = ${k * k} for its side x. Find every value of x that solves it.${SENSE.length}`, `Una loseta cuadrada tiene un área de ${k * k} pulgadas cuadradas, así que x² = ${k * k} para su lado x. Halla todos los valores de x que la resuelven.${SENSE.lengthEs}`, `Solve x² = ${k * k}`),
      { solution: [`x² = ${k * k}`, `x = ±${k}`], sample: [`x² = ${k * k}`, `x = ${k}`], mistake: 'forgot-plus-minus' });
  } },
  { name: 'falling time', level: 2, topic: 'word', word: true, moves: ['undo-mult-div', 'square-root'], make(r) {
    const k = ri(r, 2, 5);
    return Object.assign(story('Time to fall', 'Tiempo de caída', `An object falls ${16 * k * k} feet, and 16x² = ${16 * k * k} where x is the time in seconds. Find every value of x that solves it.${SENSE.time}`, `Un objeto cae ${16 * k * k} pies, y 16x² = ${16 * k * k} donde x es el tiempo en segundos. Halla todos los valores de x que la resuelven.${SENSE.timeEs}`, `Solve 16x² = ${16 * k * k}`),
      { solution: [`16x² = ${16 * k * k}`, `x² = ${k * k}`, `x = ±${k}`], sample: [`16x² = ${16 * k * k}`, `x² = ${k * k}`, `x = ${k}`], mistake: 'forgot-plus-minus' });
  } },
  { name: 'radius squared', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'square-root'], make(r) {
    const k = ri(r, 2, 8), c = ri(r, 1, 15);
    return Object.assign(story('A distance formula', 'Una fórmula de distancia', `A distance formula gives x² + ${c} = ${k * k + c}. Find every value of x that solves it.`, `Una fórmula de distancia da x² + ${c} = ${k * k + c}. Halla todos los valores de x que la resuelven.`, `Solve x² + ${c} = ${k * k + c}`),
      { solution: [`x² + ${c} = ${k * k + c}`, `x² = ${k * k}`, `x = ±${k}`], sample: [`x² + ${c} = ${k * k + c}`, `x² = ${k * k + 2 * c}`], mistake: 'move-term-sign' });
  } }
];

T['quad-sqrt-binomial'] = [
  { name: '(x − h)² = k²', level: 1, topic: 'quadratic', moves: ['square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 7), k = ri(r, 2, 8);
    return { text: `Solve ${bin(-h)}² = ${k * k}`, solution: [`x ${M} ${h} = ±${k}`, roots(h + k, n(h - k))], sample: [`x ${M} ${h} = ${k}`, `x = ${h + k}`], mistake: 'forgot-plus-minus' };
  } },
  { name: '(x + h)² = k²', level: 2, topic: 'quadratic', moves: ['square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 7), k = ri(r, 2, 8);
    return { text: `Solve ${bin(h)}² = ${k * k}`, solution: [`x + ${h} = ±${k}`, roots(n(k - h), n(-k - h))], sample: [`x + ${h} = ±${k}`, roots(k + h, n(h - k))], mistake: 'zero-product' };
  } },
  { name: 'number to move first', level: 2, topic: 'quadratic', moves: ['undo-add-sub', 'square-root'], steps: ['undo-add-sub', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 6), k = ri(r, 2, 7), c = ri(r, 1, 9);
    return { text: `Solve ${bin(-h)}² ${M} ${c} = ${k * k - c}`, solution: [`${bin(-h)}² = ${k * k}`, `x ${M} ${h} = ±${k}`, roots(h + k, n(h - k))], sample: [`${bin(-h)}² = ${k * k - 2 * c}`], mistake: 'move-term-sign' };
  } },
  { name: 'irrational', level: 3, topic: 'quadratic', moves: ['square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 6), m = pick(r, [2, 3, 5, 7]);
    return { text: `Solve ${bin(h)}² = ${m}`, solution: [`x + ${h} = ±√${m}`, `x = ${n(-h)} ± √${m}`], sample: [`x + ${h} = √${m}`, `x = ${n(-h)} + √${m}`], mistake: 'forgot-plus-minus' };
  } },
  { name: 'simplify the root', level: 3, topic: 'quadratic', moves: ['square-root', 'undo-add-sub'], steps: ['square-root', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 6), s = pick(r, [2, 3]), m = pick(r, [2, 3, 5]);
    return { text: `Solve ${bin(-h)}² = ${s * s * m}`, solution: [`x ${M} ${h} = ±√${s * s * m}`, `x ${M} ${h} = ±${s}√${m}`, `x = ${h} ± ${s}√${m}`], sample: [`x ${M} ${h} = ±√${s * s * m}`, `x ${M} ${h} = ±${s * s}√${m}`], mistake: 'arithmetic' };
  } },
  { name: 'shifted square', level: 1, topic: 'word', word: true, moves: ['square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 6), k = ri(r, 3, 9), neg = h - k < 0;   // x = h − k is a side: when it is negative, the story asks which value makes sense
    return Object.assign(story('A square with a border', 'Un cuadrado con borde', `A square's side is x ${M} ${h} and its area is ${k * k}, so ${bin(-h)}² = ${k * k}. Find every value of x that solves it.${ifNeg(neg, SENSE.length)}`, `El lado de un cuadrado es x ${M} ${h} y su área es ${k * k}, así que ${bin(-h)}² = ${k * k}. Halla todos los valores de x que la resuelven.${ifNeg(neg, SENSE.lengthEs)}`, `Solve ${bin(-h)}² = ${k * k}`),
      { solution: [`${bin(-h)}² = ${k * k}`, `x ${M} ${h} = ±${k}`, roots(h + k, n(h - k))], sample: [`${bin(-h)}² = ${k * k}`, `x ${M} ${h} = ${k}`, `x = ${h + k}`], mistake: 'forgot-plus-minus' });
  } },
  { name: 'target distance', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'square-root'], steps: ['undo-add-sub', 'undo-add-sub', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 5), k = ri(r, 2, 6), c = ri(r, 1, 8);
    return Object.assign(story('A target', 'Un blanco', `A game's rule gives ${bin(-h)}² ${M} ${c} = ${k * k - c}, where x is a position in meters. Find every value of x that solves it.`, `La regla de un juego da ${bin(-h)}² ${M} ${c} = ${k * k - c}, donde x es una posición en metros. Halla todos los valores de x que la resuelven.`, `Solve ${bin(-h)}² ${M} ${c} = ${k * k - c}`),
      { solution: [`${bin(-h)}² ${M} ${c} = ${k * k - c}`, `${bin(-h)}² = ${k * k}`, `x ${M} ${h} = ±${k}`, roots(h + k, n(h - k))], sample: [`${bin(-h)}² ${M} ${c} = ${k * k - c}`, `${bin(-h)}² = ${k * k - 2 * c}`], mistake: 'move-term-sign' });
  } },
  { name: 'exact answer', level: 3, topic: 'word', word: true, moves: ['square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 6), m = pick(r, [2, 3, 5, 7]);
    // both values are negative (−h ± √m with √m < h for most draws), so x is a number, not a length
    return Object.assign(story('A number puzzle', 'Un acertijo de números', `A number puzzle gives ${bin(h)}² = ${m}. Find every value of x that solves it, in simplest radical form.`, `Un acertijo de números da ${bin(h)}² = ${m}. Halla todos los valores de x que la resuelven, en su forma radical más simple.`, `Solve ${bin(h)}² = ${m}`),
      { solution: [`${bin(h)}² = ${m}`, `x + ${h} = ±√${m}`, `x = ${n(-h)} ± √${m}`], sample: [`${bin(h)}² = ${m}`, `x + ${h} = √${m}`, `x = ${n(-h)} + √${m}`], mistake: 'forgot-plus-minus' });
  } }
];

T['quad-complete-square'] = [
  { name: 'x² + 2hx = c', level: 1, topic: 'quadratic', moves: ['complete-square', 'square-root', 'undo-add-sub'], steps: ['complete-square', 'factor', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 5), k = ri(r, h + 1, 9), c = k * k - h * h;
    return { text: `Solve x² + ${2 * h}x = ${c}`, solution: [`x² + ${2 * h}x + ${h * h} = ${k * k}`, `${bin(h)}² = ${k * k}`, `x + ${h} = ±${k}`, roots(k - h, n(-k - h))], sample: [`x² + ${2 * h}x + ${h * h} = ${c}`], mistake: 'complete-square-unbalanced' };
  } },
  { name: 'x² − 2hx = c', level: 2, topic: 'quadratic', moves: ['complete-square', 'square-root', 'undo-add-sub'], steps: ['complete-square', 'factor', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 5), k = ri(r, h + 1, 9), c = k * k - h * h;
    return { text: `Solve x² ${M} ${2 * h}x = ${c}`, solution: [`x² ${M} ${2 * h}x + ${h * h} = ${k * k}`, `${bin(-h)}² = ${k * k}`, `x ${M} ${h} = ±${k}`, roots(h + k, n(h - k))], sample: [`x² ${M} ${2 * h}x + ${h * h} = ${k * k}`, `${bin(-h)}² = ${k * k}`, `x ${M} ${h} = ${k}`, `x = ${h + k}`], mistake: 'forgot-plus-minus' };
  } },
  { name: 'constant to move', level: 2, topic: 'quadratic', moves: ['undo-add-sub', 'complete-square', 'square-root'], steps: ['undo-add-sub', 'complete-square', 'factor', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 4), k = ri(r, h + 1, 8), c = k * k - h * h;
    return { text: `Solve x² + ${2 * h}x ${M} ${c} = 0`, solution: [`x² + ${2 * h}x = ${c}`, `x² + ${2 * h}x + ${h * h} = ${k * k}`, `${bin(h)}² = ${k * k}`, `x + ${h} = ±${k}`, roots(k - h, n(-k - h))], sample: [`x² + ${2 * h}x = ${n(-c)}`], mistake: 'move-term-sign' };
  } },
  { name: 'irrational answer', level: 3, topic: 'quadratic', moves: ['complete-square', 'square-root', 'undo-add-sub'], steps: ['complete-square', 'factor', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 5), m = pick(r, [2, 3, 5, 7]), c = m - h * h;
    return { text: `Solve x² + ${2 * h}x = ${n(c)}`, solution: [`x² + ${2 * h}x + ${h * h} = ${m}`, `${bin(h)}² = ${m}`, `x + ${h} = ±√${m}`, `x = ${n(-h)} ± √${m}`], sample: [`x² + ${2 * h}x + ${h * h} = ${m}`, `${bin(h)}² = ${m}`, `x + ${h} = ±√${m}`, `x = ${h} ± √${m}`], mistake: 'neg-b-dropped' };
  } },
  { name: 'odd middle', level: 3, topic: 'quadratic', moves: ['complete-square', 'square-root', 'undo-add-sub'], steps: ['complete-square', 'factor', 'square-root', 'undo-add-sub'], make(r) {
    const b = pick(r, [2, 4, 6]) + 1, k2 = pick(r, [1, 3, 5, 7]);   // (x + b/2)² = (k2/2)²
    const c = (k2 * k2 - b * b) / 4; if (c === 0) return null;
    const r1 = fr(k2 - b, 2), r2 = fr(-k2 - b, 2);
    return { text: `Solve x² + ${b}x = ${fr(k2 * k2 - b * b, 4)}`, solution: [`x² + ${b}x + ${b * b}/4 = ${k2 * k2}/4`, `(x + ${b}/2)² = ${k2 * k2}/4`, `x + ${b}/2 = ±${k2}/2`, roots(r1, r2)], sample: [`x² + ${b}x + ${b * b}/4 = ${fr(k2 * k2 - b * b, 4)}`], mistake: 'complete-square-unbalanced' };
  } },
  { name: 'garden plus path', level: 1, topic: 'word', word: true, moves: ['complete-square', 'square-root', 'undo-add-sub'], steps: ['complete-square', 'complete-square', 'factor', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 5), k = ri(r, h + 1, 9), c = k * k - h * h;
    return Object.assign(story('A square plus a strip', 'Un cuadrado más una franja', `A square x meters on a side plus a strip of ${2 * h}x square meters covers ${c} square meters, so x² + ${2 * h}x = ${c}. Solve by completing the square.${SENSE.length}`, `Un cuadrado de x metros de lado más una franja de ${2 * h}x metros cuadrados cubre ${c} metros cuadrados, así que x² + ${2 * h}x = ${c}. Resuelve completando el cuadrado.${SENSE.lengthEs}`, `Solve x² + ${2 * h}x = ${c}`),
      { solution: [`x² + ${2 * h}x = ${c}`, `x² + ${2 * h}x + ${h * h} = ${k * k}`, `${bin(h)}² = ${k * k}`, `x + ${h} = ±${k}`, roots(k - h, n(-k - h))], sample: [`x² + ${2 * h}x = ${c}`, `x² + ${2 * h}x + ${h * h} = ${c}`], mistake: 'complete-square-unbalanced' });
  } },
  { name: 'drop', level: 2, topic: 'word', word: true, moves: ['complete-square', 'square-root', 'undo-add-sub'], steps: ['complete-square', 'complete-square', 'factor', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 5), k = ri(r, h + 1, 9), c = k * k - h * h;
    return Object.assign(story('A thrown stone', 'Una piedra lanzada', `A stone's path gives x² ${M} ${2 * h}x = ${c}, where x is the time in seconds. Solve by completing the square.${SENSE.time}`, `La trayectoria de una piedra da x² ${M} ${2 * h}x = ${c}, donde x es el tiempo en segundos. Resuelve completando el cuadrado.${SENSE.timeEs}`, `Solve x² ${M} ${2 * h}x = ${c}`),
      { solution: [`x² ${M} ${2 * h}x = ${c}`, `x² ${M} ${2 * h}x + ${h * h} = ${k * k}`, `${bin(-h)}² = ${k * k}`, `x ${M} ${h} = ±${k}`, roots(h + k, n(h - k))], sample: [`x² ${M} ${2 * h}x = ${c}`, `x² ${M} ${2 * h}x + ${h * h} = ${k * k}`, `${bin(-h)}² = ${k * k}`, `x ${M} ${h} = ${k}`, `x = ${h + k}`], mistake: 'forgot-plus-minus' });
  } },
  { name: 'exact root', level: 3, topic: 'word', word: true, moves: ['complete-square', 'square-root', 'undo-add-sub'], steps: ['complete-square', 'complete-square', 'factor', 'square-root', 'undo-add-sub'], make(r) {
    const h = ri(r, 1, 5), m = pick(r, [2, 3, 5, 7]), c = m - h * h;
    return Object.assign(story('An exact solution', 'Una solución exacta', `A model gives x² + ${2 * h}x = ${n(c)}. Solve by completing the square and leave the answer in simplest radical form.`, `Un modelo da x² + ${2 * h}x = ${n(c)}. Resuelve completando el cuadrado y deja la respuesta en su forma radical más simple.`, `Solve x² + ${2 * h}x = ${n(c)}`),
      { solution: [`x² + ${2 * h}x = ${n(c)}`, `x² + ${2 * h}x + ${h * h} = ${m}`, `${bin(h)}² = ${m}`, `x + ${h} = ±√${m}`, `x = ${n(-h)} ± √${m}`], sample: [`x² + ${2 * h}x = ${n(c)}`, `x² + ${2 * h}x + ${h * h} = ${m}`, `${bin(h)}² = ${m}`, `x + ${h} = ±√${m}`, `x = ${h} ± √${m}`], mistake: 'neg-b-dropped' });
  } }
];

// the formula with numbers for ax² + bx + c = 0; D = b² − 4ac
const formula = (a, b, c) => {
  const D = b * b - 4 * a * c;
  const bb = b < 0 ? `(${n(b)})²` : `${b}²`, cc = c < 0 ? `(${n(c)})` : `(${c})`;
  return { D, line1: `x = (${n(-b)} ± √(${bb} ${M} 4(${a})${cc}))/(2(${a}))`, line2: `x = (${n(-b)} ± √${D})/${2 * a}`, wrong1: `x = (${n(b)} ± √(${bb} ${M} 4(${a})${cc}))/(2(${a}))` };
};
T['quad-formula-rational'] = [
  { name: 'a = 1', level: 1, topic: 'quadratic', moves: ['quadratic-formula', 'simplify-number'], make(r) {
    const p = ri(r, 1, 6), q = -ri(r, 1, 7), b = p + q, c = p * q; if (!b) return null;
    const F = formula(1, b, c), s = Math.round(Math.sqrt(F.D));
    return { text: `Solve ${poly(1, b, c)} = 0`, solution: [F.line1, F.line2, `x = (${n(-b)} ± ${s})/2`, roots(n(-q), n(-p))], sample: [F.wrong1], mistake: 'neg-b-dropped' };
  } },
  { name: 'a = 2', level: 2, topic: 'quadratic', moves: ['quadratic-formula', 'simplify-number'], make(r) {
    const p = pick(r, [1, 3, 5]), q = nz(r, -5, 5), a = 2, b = a * q + p, c = p * q; if (!b) return null;
    const F = formula(a, b, c), s = Math.round(Math.sqrt(F.D));
    return { text: `Solve ${poly(a, b, c)} = 0`, solution: [F.line1, F.line2, `x = (${n(-b)} ± ${s})/${2 * a}`, roots(fr(-p, a), n(-q))], sample: [F.line1, F.line2, `x = ${n(-b)} ± ${s}/${2 * a}`], mistake: 'divide-one-term' };
  } },
  { name: 'a = 3', level: 2, topic: 'quadratic', moves: ['quadratic-formula', 'simplify-number'], make(r) {
    const p = pick(r, [1, 2, 4]), q = nz(r, -4, 4), a = 3, b = a * q + p, c = p * q; if (!b) return null;
    const F = formula(a, b, c), s = Math.round(Math.sqrt(F.D));
    return { text: `Solve ${poly(a, b, c)} = 0`, solution: [F.line1, F.line2, `x = (${n(-b)} ± ${s})/${2 * a}`, roots(fr(-p, a), n(-q))], sample: [F.line1, F.line2, `x = (${n(-b)} ± ${s})/${2 * a}`, `x = ${fr(-p, a)}`], mistake: 'lost-solution' };
  } },
  { name: 'one root', level: 3, topic: 'quadratic', moves: ['quadratic-formula', 'simplify-number'], make(r) {
    const p = pick(r, [1, 3]), q = nz(r, -5, 5), a = 2, b = a * q + p, c = p * q; if (!b) return null;
    const F = formula(a, b, c), s = Math.round(Math.sqrt(F.D));
    return { text: `Solve ${poly(a, b, c)} = 0`, solution: [F.line1, F.line2, `x = (${n(-b)} ± ${s})/${2 * a}`, roots(fr(-p, a), n(-q))], sample: [`x = (${n(-b)} ± √(${b < 0 ? '(' + n(b) + ')²' : b + '²'} + 4(${a})${c < 0 ? '(' + n(c) + ')' : '(' + c + ')'}))/(2(${a}))`], mistake: 'discriminant-sign' };
  } },
  { name: 'number on the right first', level: 3, topic: 'quadratic', moves: ['undo-add-sub', 'quadratic-formula', 'simplify-number'], make(r) {
    const p = ri(r, 1, 5), q = -ri(r, 1, 6), b = p + q, c = p * q; if (!b) return null;
    const F = formula(1, b, c), s = Math.round(Math.sqrt(F.D));
    return { text: `Solve ${poly(1, b, 0)} = ${n(-c)}`, solution: [`${poly(1, b, c)} = 0`, F.line1, F.line2, `x = (${n(-b)} ± ${s})/2`, roots(n(-q), n(-p))], sample: [`${poly(1, b, -c)} = 0`], mistake: 'move-term-sign' };
  } },
  { name: 'rocket by formula', level: 1, topic: 'word', word: true, moves: ['quadratic-formula', 'simplify-number'], make(r) {
    const p = ri(r, 1, 6), q = -ri(r, 1, 7), b = p + q, c = p * q; if (!b) return null;
    const F = formula(1, b, c), s = Math.round(Math.sqrt(F.D));
    return Object.assign(story('A rocket by the formula', 'Un cohete con la fórmula', `A rocket's path gives ${poly(1, b, c)} = 0, where x is the time in seconds. Solve with the quadratic formula.${SENSE.time}`, `La trayectoria de un cohete da ${poly(1, b, c)} = 0, donde x es el tiempo en segundos. Resuelve con la fórmula cuadrática.${SENSE.timeEs}`, `Solve ${poly(1, b, c)} = 0`),
      { solution: [`${poly(1, b, c)} = 0`, F.line1, F.line2, `x = (${n(-b)} ± ${s})/2`, roots(n(-q), n(-p))], sample: [`${poly(1, b, c)} = 0`, F.wrong1], mistake: 'neg-b-dropped' });
  } },
  { name: 'price by formula', level: 2, topic: 'word', word: true, moves: ['quadratic-formula', 'simplify-number'], make(r) {
    const p = pick(r, [1, 3, 5]), q = -ri(r, 1, 5), a = 2, b = a * q + p, c = p * q; if (!b) return null;
    const F = formula(a, b, c), s = Math.round(Math.sqrt(F.D));
    return Object.assign(story('A price by the formula', 'Un precio con la fórmula', `A sales model gives ${poly(a, b, c)} = 0, where x is a price in dollars. Solve with the quadratic formula.`, `Un modelo de ventas da ${poly(a, b, c)} = 0, donde x es un precio en dólares. Resuelve con la fórmula cuadrática.`, `Solve ${poly(a, b, c)} = 0`),
      { solution: [`${poly(a, b, c)} = 0`, F.line1, F.line2, `x = (${n(-b)} ± ${s})/${2 * a}`, roots(fr(-p, a), n(-q))], sample: [`${poly(a, b, c)} = 0`, F.line1, F.line2, `x = ${n(-b)} ± ${s}/${2 * a}`], mistake: 'divide-one-term' });
  } },
  { name: 'field by formula', level: 3, topic: 'word', word: true, moves: ['quadratic-formula', 'simplify-number'], make(r) {
    const p = pick(r, [1, 2, 4]), q = -ri(r, 1, 4), a = 3, b = a * q + p, c = p * q; if (!b) return null;
    const F = formula(a, b, c), s = Math.round(Math.sqrt(F.D));
    return Object.assign(story('A field by the formula', 'Un campo con la fórmula', `A field's plan gives ${poly(a, b, c)} = 0, where x is a length in meters. Solve with the quadratic formula.${SENSE.length}`, `El plano de un campo da ${poly(a, b, c)} = 0, donde x es una longitud en metros. Resuelve con la fórmula cuadrática.${SENSE.lengthEs}`, `Solve ${poly(a, b, c)} = 0`),
      { solution: [`${poly(a, b, c)} = 0`, F.line1, F.line2, `x = (${n(-b)} ± ${s})/${2 * a}`, roots(fr(-p, a), n(-q))], sample: [`${poly(a, b, c)} = 0`, F.line1, F.line2, `x = (${n(-b)} ± ${s})/${2 * a}`, `x = ${fr(-p, a)}`], mistake: 'lost-solution' });
  } }
];

T['quad-formula-irrational'] = [
  { name: 'odd b, squarefree', level: 1, topic: 'quadratic', moves: ['quadratic-formula', 'square-root'], make(r) {
    const b = pick(r, [1, 3, 5]), c = -pick(r, [1, 2, 3, 5]), D = b * b - 4 * c; if ([5, 13, 17, 21, 29, 33, 37, 41, 45, 49, 53].indexOf(D) < 0 || D === 49 || D === 45) return null;
    const F = formula(1, b, c);
    return { text: `Solve ${poly(1, b, c)} = 0`, solution: [F.line1, F.line2], sample: [F.wrong1], mistake: 'neg-b-dropped' };
  } },
  { name: 'even b, simplify', level: 2, topic: 'quadratic', moves: ['quadratic-formula', 'square-root', 'simplify-number'], make(r) {
    const h = ri(r, 1, 5), m = pick(r, [2, 3, 5, 6, 7]), b = -2 * h, c = h * h - m;
    const F = formula(1, b, c);
    return { text: `Solve ${poly(1, b, c)} = 0`, solution: [F.line1, F.line2, `x = (${2 * h} ± 2√${m})/2`, `x = ${h} ± √${m}`], sample: [F.line1, F.line2, `x = (${2 * h} ± 2√${m})/2`, `x = ${h} ± 2√${m}`], mistake: 'divide-one-term' };
  } },
  { name: 'a = 2, squarefree', level: 2, topic: 'quadratic', moves: ['quadratic-formula', 'square-root'], make(r) {
    const b = pick(r, [1, 3, 5]), c = -pick(r, [1, 2, 3]), D = b * b + 8 * (-c); if ([17, 33, 41, 57].indexOf(D) < 0) return null;
    const F = formula(2, b, c);
    return { text: `Solve ${poly(2, b, c)} = 0`, solution: [F.line1, F.line2], sample: [F.line1, `x = (${n(-b)} ± √${D})/2`], mistake: 'divide-one-term' };
  } },
  { name: 'negative even b', level: 3, topic: 'quadratic', moves: ['quadratic-formula', 'square-root', 'simplify-number'], make(r) {
    const h = ri(r, 1, 4), m = pick(r, [2, 3, 5]), b = 2 * h, c = h * h - m;
    const F = formula(1, b, c);
    return { text: `Solve ${poly(1, b, c)} = 0`, solution: [F.line1, F.line2, `x = (${n(-2 * h)} ± 2√${m})/2`, `x = ${n(-h)} ± √${m}`], sample: [F.line1, F.line2, `x = (${n(-2 * h)} ± 2√${m})/2`, `x = ${h} ± √${m}`], mistake: 'sign-slip' };
  } },
  { name: 'a = 2, simplify', level: 3, topic: 'quadratic', moves: ['quadratic-formula', 'square-root', 'simplify-number'], make(r) {
    const h = ri(r, 1, 3), m = pick(r, [2, 3, 5]), a = 2, b = -4 * h, c = 2 * (h * h - m) ;   // D = 16h² − 16(h² − m) = 16m
    const F = formula(a, b, c);
    return { text: `Solve ${poly(a, b, c)} = 0`, solution: [F.line1, F.line2, `x = (${4 * h} ± 4√${m})/4`, `x = ${h} ± √${m}`], sample: [F.line1, F.line2, `x = (${4 * h} ± 4√${m})/4`, `x = ${h} ± 4√${m}`], mistake: 'divide-one-term' };
  } },
  { name: 'exact time', level: 1, topic: 'word', word: true, moves: ['quadratic-formula', 'square-root'], make(r) {
    const b = pick(r, [1, 3, 5]), c = -pick(r, [1, 2, 3, 5]), D = b * b - 4 * c; if ([5, 13, 17, 21, 29, 33, 37, 41, 53].indexOf(D) < 0) return null;
    const F = formula(1, b, c);
    return Object.assign(story('An exact time', 'Un tiempo exacto', `A model gives ${poly(1, b, c)} = 0, where x is a time in seconds. Solve with the quadratic formula and keep the answer exact.${SENSE.time}`, `Un modelo da ${poly(1, b, c)} = 0, donde x es un tiempo en segundos. Resuelve con la fórmula cuadrática y deja la respuesta exacta.${SENSE.timeEs}`, `Solve ${poly(1, b, c)} = 0`),
      { solution: [`${poly(1, b, c)} = 0`, F.line1, F.line2], sample: [`${poly(1, b, c)} = 0`, F.wrong1], mistake: 'neg-b-dropped' });
  } },
  { name: 'exact length', level: 2, topic: 'word', word: true, moves: ['quadratic-formula', 'square-root', 'simplify-number'], make(r) {
    const h = ri(r, 1, 5), m = pick(r, [2, 3, 5, 6, 7]), b = -2 * h, c = h * h - m, neg = h * h < m;   // h − √m < 0
    const F = formula(1, b, c);
    return Object.assign(story('An exact length', 'Una longitud exacta', `A design gives ${poly(1, b, c)} = 0, where x is a length in meters. Solve with the quadratic formula, in simplest radical form.${ifNeg(neg, SENSE.length)}`, `Un diseño da ${poly(1, b, c)} = 0, donde x es una longitud en metros. Resuelve con la fórmula cuadrática, en su forma radical más simple.${ifNeg(neg, SENSE.lengthEs)}`, `Solve ${poly(1, b, c)} = 0`),
      { solution: [`${poly(1, b, c)} = 0`, F.line1, F.line2, `x = (${2 * h} ± 2√${m})/2`, `x = ${h} ± √${m}`], sample: [`${poly(1, b, c)} = 0`, F.line1, F.line2, `x = (${2 * h} ± 2√${m})/2`, `x = ${h} ± 2√${m}`], mistake: 'divide-one-term' });
  } },
  { name: 'exact with a = 2', level: 3, topic: 'word', word: true, moves: ['quadratic-formula', 'square-root', 'simplify-number'], make(r) {
    const h = ri(r, 1, 3), m = pick(r, [2, 3, 5]), a = 2, b = -4 * h, c = 2 * (h * h - m), neg = h * h < m;   // h − √m < 0
    const F = formula(a, b, c);
    return Object.assign(story('A doubled design', 'Un diseño duplicado', `A doubled design gives ${poly(a, b, c)} = 0, where x is a length in feet. Solve with the quadratic formula, in simplest radical form.${ifNeg(neg, SENSE.length)}`, `Un diseño duplicado da ${poly(a, b, c)} = 0, donde x es una longitud en pies. Resuelve con la fórmula cuadrática, en su forma radical más simple.${ifNeg(neg, SENSE.lengthEs)}`, `Solve ${poly(a, b, c)} = 0`),
      { solution: [`${poly(a, b, c)} = 0`, F.line1, F.line2, `x = (${4 * h} ± 4√${m})/4`, `x = ${h} ± √${m}`], sample: [`${poly(a, b, c)} = 0`, F.line1, F.line2, `x = (${4 * h} ± 4√${m})/4`, `x = ${h} ± 4√${m}`], mistake: 'divide-one-term' });
  } }
];

const discText = (a, b, c) => `(${n(b)})² ${M} 4(${a})(${n(c)})`;
T['quad-discriminant'] = [
  { name: 'discriminant', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = nz(r, -7, 7), c = nz(r, -6, 6), D = b * b - 4 * a * c;
    return numStory('How many real solutions', 'Cuántas soluciones reales', `For ${poly(a, b, c)} = 0, find the discriminant b² ${M} 4ac. Its sign tells how many real solutions there are.`, `Para ${poly(a, b, c)} = 0, halla el discriminante b² ${M} 4ac. Su signo dice cuántas soluciones reales hay.`, `Simplify ${discText(a, b, c)}`, [`${b * b} ${M} ${n(4 * a * c)}`.replace(M + ' ' + M, '+ '), n(D)], [`${n(-b * b)} ${M} ${n(4 * a * c)}`.replace(M + ' ' + M, '+ '), n(-b * b - 4 * a * c)], 'negative-square');
  } },
  { name: 'discriminant, c negative', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = nz(r, -7, 7), c = -ri(r, 1, 6), D = b * b - 4 * a * c;
    return numStory('A discriminant with a minus', 'Un discriminante con un menos', `For ${poly(a, b, c)} = 0, find the discriminant b² ${M} 4ac. Then say how many real solutions the equation has.`, `Para ${poly(a, b, c)} = 0, halla el discriminante b² ${M} 4ac. Luego di cuántas soluciones reales tiene la ecuación.`, `Simplify ${discText(a, b, c)}`, [`${b * b} + ${-4 * a * c}`, n(D)], [`${b * b} ${M} ${-4 * a * c}`, n(b * b + 4 * a * c)], 'discriminant-sign');
  } },
  { name: 'no real solutions', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = nz(r, -4, 4), c = ri(r, 2, 6), D = b * b - 4 * a * c; if (D >= 0) return null;
    return numStory('Below zero', 'Por debajo de cero', `For ${poly(a, b, c)} = 0, find the discriminant b² ${M} 4ac. What does its sign tell you about the real solutions?`, `Para ${poly(a, b, c)} = 0, halla el discriminante b² ${M} 4ac. ¿Qué te dice su signo sobre las soluciones reales?`, `Simplify ${discText(a, b, c)}`, [`${b * b} ${M} ${4 * a * c}`, n(D)], [`${b * b} ${M} ${4 * a * c}`, n(-D)], 'sign-slip');
  } },
  { name: 'discriminant plain', level: 1, warmOnly: true, topic: 'number', moves: ['substitute', 'power', 'simplify-number'], steps: ['power', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = nz(r, -7, 7), c = nz(r, -6, 6), D = b * b - 4 * a * c;
    return { text: `Simplify ${discText(a, b, c)}`, solution: [`${b * b} ${M} ${n(4 * a * c)}`.replace(M + ' ' + M, '+ '), n(D)], sample: [`${n(-b * b)} ${M} ${n(4 * a * c)}`.replace(M + ' ' + M, '+ '), n(-b * b - 4 * a * c)], mistake: 'negative-square' };
  } },
  { name: 'discriminant plain 2', level: 2, warmOnly: true, topic: 'number', moves: ['substitute', 'power', 'simplify-number'], steps: ['power', 'simplify-number'], make(r) {
    const a = ri(r, 2, 4), b = nz(r, -8, 8), c = -ri(r, 1, 6), D = b * b - 4 * a * c;
    return { text: `Simplify ${discText(a, b, c)}`, solution: [`${b * b} + ${-4 * a * c}`, n(D)], sample: [`${b * b} ${M} ${-4 * a * c}`, n(b * b + 4 * a * c)], mistake: 'discriminant-sign' };
  } },
  { name: 'discriminant plain 3', level: 3, warmOnly: true, topic: 'number', moves: ['substitute', 'power', 'simplify-number'], steps: ['power', 'simplify-number'], make(r) {
    const a = ri(r, 2, 4), b = nz(r, -5, 5), c = ri(r, 3, 7), D = b * b - 4 * a * c; if (D >= 0) return null;
    return { text: `Simplify ${discText(a, b, c)}`, solution: [`${b * b} ${M} ${4 * a * c}`, n(D)], sample: [`${b * b} ${M} ${4 * a * c}`, n(-D)], mistake: 'sign-slip' };
  } }
];

T['quad-axis-vertex'] = [
  { name: 'axis', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = 1, h = nz(r, -5, 5), b = -2 * a * h, c = ri(r, -9, 9);
    return numStory('The axis of symmetry', 'El eje de simetría', `For y = ${poly(a, b, c)}, find the axis of symmetry: the x value ${M}b/(2a).`, `Para y = ${poly(a, b, c)}, halla el eje de simetría: el valor de x ${M}b/(2a).`, `Simplify ${M}(${n(b)})/(2 · ${a})`, [`${n(-b)}/${2 * a}`, n(h)], [`${n(b)}/${2 * a}`, n(-h)], 'sign-slip');
  } },
  { name: 'axis with a', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 2, 3), h = nz(r, -4, 4), b = -2 * a * h, c = ri(r, -9, 9);
    return numStory('The axis with a coefficient', 'El eje con un coeficiente', `For y = ${poly(a, b, c)}, find the axis of symmetry: the x value ${M}b/(2a).`, `Para y = ${poly(a, b, c)}, halla el eje de simetría: el valor de x ${M}b/(2a).`, `Simplify ${M}(${n(b)})/(2 · ${a})`, [`${n(-b)}/${2 * a}`, n(h)], [`${n(-b)}/${a}`, n(2 * h)], 'arithmetic');
  } },
  { name: 'vertex y', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const h = nz(r, -4, 4), b = -2 * h, c = ri(r, -6, 9), k = h * h + b * h + c;
    return numStory('The vertex', 'El vértice', `The axis of y = ${poly(1, b, c)} is x = ${n(h)}. Find the y value of the vertex by putting x = ${n(h)} into the function.`, `El eje de y = ${poly(1, b, c)} es x = ${n(h)}. Halla el valor de y del vértice poniendo x = ${n(h)} en la función.`, `Evaluate ${poly(1, b, c)} for x = ${n(h)}`, [`(${n(h)})² ${b >= 0 ? '+ ' + b : M + ' ' + (-b)}(${n(h)}) ${c >= 0 ? '+ ' + c : M + ' ' + (-c)}`, `${h * h} ${b * h >= 0 ? '+ ' + b * h : M + ' ' + (-b * h)} ${c >= 0 ? '+ ' + c : M + ' ' + (-c)}`, n(k)], [`(${n(h)})² ${b >= 0 ? '+ ' + b : M + ' ' + (-b)}(${n(h)}) ${c >= 0 ? '+ ' + c : M + ' ' + (-c)}`, `${n(-h * h)} ${b * h >= 0 ? '+ ' + b * h : M + ' ' + (-b * h)} ${c >= 0 ? '+ ' + c : M + ' ' + (-c)}`, n(k - 2 * h * h)], 'negative-square');
  } },
  { name: 'axis plain', level: 1, warmOnly: true, topic: 'number', moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), h = nz(r, -5, 5), b = -2 * a * h;
    return { text: `Simplify ${M}(${n(b)})/(2 · ${a})`, solution: [`${n(-b)}/${2 * a}`, n(h)], sample: [`${n(b)}/${2 * a}`, n(-h)], mistake: 'sign-slip' };
  } },
  { name: 'axis plain, fraction', level: 2, warmOnly: true, topic: 'number', moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 2, 4), b = nz(r, -7, 7); if (b % (2 * a) === 0) return null;
    return { text: `Simplify ${M}(${n(b)})/(2 · ${a})`, solution: [`${n(-b)}/${2 * a}`, fr(-b, 2 * a)], sample: [`${n(-b)}/${a}`, fr(-b, a)], mistake: 'arithmetic' };
  } },
  { name: 'vertex y plain', level: 3, warmOnly: true, topic: 'expression', moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const h = nz(r, -4, 4), b = -2 * h, c = ri(r, -6, 9), k = h * h + b * h + c;
    return { text: `Evaluate ${poly(1, b, c)} for x = ${n(h)}`, solution: [`(${n(h)})² ${b >= 0 ? '+ ' + b : M + ' ' + (-b)}(${n(h)}) ${c >= 0 ? '+ ' + c : M + ' ' + (-c)}`, `${h * h} ${b * h >= 0 ? '+ ' + b * h : M + ' ' + (-b * h)} ${c >= 0 ? '+ ' + c : M + ' ' + (-c)}`, n(k)], sample: [`(${n(h)})² ${b >= 0 ? '+ ' + b : M + ' ' + (-b)}(${n(h)}) ${c >= 0 ? '+ ' + c : M + ' ' + (-c)}`, `${n(-h * h)} ${b * h >= 0 ? '+ ' + b * h : M + ' ' + (-b * h)} ${c >= 0 ? '+ ' + c : M + ' ' + (-c)}`, n(k - 2 * h * h)], mistake: 'negative-square' };
  } }
];

T['quad-create-equation'] = [
  { name: 'rectangle', level: 1, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 2, 7), k = ri(r, 1, 6), A = p * (p + k);
    return Object.assign(story('A rectangle', 'Un rectángulo', `A rectangle is x meters wide and ${k} meters longer than it is wide. Its area is ${A} square meters. Write an equation and solve it for every x.${SENSE.length}`, `Un rectángulo mide x metros de ancho y ${k} metros más de largo que de ancho. Su área es de ${A} metros cuadrados. Escribe una ecuación y resuélvela para cada x.${SENSE.lengthEs}`, `Solve x(x + ${k}) = ${A}`),
      { solution: [`x(x + ${k}) = ${A}`, `x² + ${k}x = ${A}`, `x² + ${k}x ${M} ${A} = 0`, `${bin(p + k)}${bin(-p)} = 0`, roots(p, n(-p - k))], sample: [`x + x + ${k} = ${A}`], mistake: 'word-setup' });
  } },
  { name: 'consecutive numbers', level: 2, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 3, 9), P = p * (p + 1);
    return Object.assign(story('Two numbers in a row', 'Dos números seguidos', `The product of a whole number x and the next whole number is ${P}. Write an equation and solve it for every x.`, `El producto de un número entero x y el siguiente es ${P}. Escribe una ecuación y resuélvela para cada x.`, `Solve x(x + 1) = ${P}`),
      { solution: [`x(x + 1) = ${P}`, `x² + x = ${P}`, `x² + x ${M} ${P} = 0`, `${bin(p + 1)}${bin(-p)} = 0`, roots(p, n(-p - 1))], sample: [`x + x + 1 = ${P}`], mistake: 'word-setup' });
  } },
  { name: 'square plus strip', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 2, 8), k = ri(r, 2, 6), A = p * p + k * p;
    return Object.assign(story('A square and a strip', 'Un cuadrado y una franja', `A square x feet on a side and a strip ${k} feet by x feet together cover ${A} square feet. Write an equation and solve it for every x.${SENSE.length}`, `Un cuadrado de x pies de lado y una franja de ${k} pies por x pies cubren juntos ${A} pies cuadrados. Escribe una ecuación y resuélvela para cada x.${SENSE.lengthEs}`, `Solve x² + ${k}x = ${A}`),
      { solution: [`x² + ${k}x = ${A}`, `x² + ${k}x ${M} ${A} = 0`, `${bin(p + k)}${bin(-p)} = 0`, roots(p, n(-p - k))], sample: [`x² + ${k} = ${A}`], mistake: 'word-setup' });
  } },
  { name: 'ball height', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 4), q = ri(r, p + 1, 6), b = p + q, c = p * q;   // −x² + bx − c = 0 ⇔ x² − bx + c = 0, roots p, q
    return Object.assign(story('A ball at a height', 'Una pelota a cierta altura', `A ball's height after x seconds is ${b}x ${M} x² meters. When is it ${c} meters high? Write an equation and solve it for every x.`, `La altura de una pelota después de x segundos es ${b}x ${M} x² metros. ¿Cuándo está a ${c} metros de altura? Escribe una ecuación y resuélvela para cada x.`, `Solve ${b}x ${M} x² = ${c}`),
      { solution: [`${b}x ${M} x² = ${c}`, `x² ${M} ${b}x + ${c} = 0`, `${bin(-p)}${bin(-q)} = 0`, roots(p, q)], sample: [`${b}x ${M} x² = ${c}`, `x² ${M} ${b}x ${M} ${c} = 0`], mistake: 'move-term-sign' });
  } },
  { name: 'frame width', level: 3, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 2, 6), k = ri(r, 2, 5), A = p * (p + k);
    return Object.assign(story('A poster', 'Un cartel', `A poster is x inches tall and ${k} inches wider than it is tall. Its area is ${A} square inches. Write an equation and solve it for every x.${SENSE.length}`, `Un cartel mide x pulgadas de alto y ${k} pulgadas más de ancho que de alto. Su área es de ${A} pulgadas cuadradas. Escribe una ecuación y resuélvela para cada x.${SENSE.lengthEs}`, `Solve x(x + ${k}) = ${A}`),
      { solution: [`x(x + ${k}) = ${A}`, `x² + ${k}x = ${A}`, `x² + ${k}x ${M} ${A} = 0`, `${bin(p + k)}${bin(-p)} = 0`, roots(p, n(-p - k))], sample: [`x(x + ${k}) = ${A}`, `x² + ${k} = ${A}`], mistake: 'distribute-partial' });
  } },
  { name: 'number and its square', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 2, 8), k = ri(r, 1, 5), S = p * p + k * p;
    return Object.assign(story('A number and its square', 'Un número y su cuadrado', `The square of a number x plus ${k} times the number is ${S}. Write an equation and solve it for every x.`, `El cuadrado de un número x más ${k} veces el número es ${S}. Escribe una ecuación y resuélvela para cada x.`, `Solve x² + ${k}x = ${S}`),
      { solution: [`x² + ${k}x = ${S}`, `x² + ${k}x ${M} ${S} = 0`, `${bin(p + k)}${bin(-p)} = 0`, roots(p, n(-p - k))], sample: [`2x + ${k}x = ${S}`], mistake: 'word-setup' });
  } }
];

module.exports = { T, helpers: { roots, formula, expand } };
