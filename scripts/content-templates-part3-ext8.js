/*
 * Part 3 templates, extension 8 (rounding): problems that say "round to the nearest …". Same shape as
 * scripts/content-templates-part2.js (which scripts/content-templates.js merges in). The engine reads the rounding
 * phrase at the end of a problem (src/engine.js, rounding()): every line is checked exactly, and only the last line may
 * be a rounded number, accepted within half of that place. A story's hidden target carries the phrase ("Simplify
 * 2.5 ÷ 3. Round to the nearest hundredth."); its setup line is the arithmetic alone ("2.5 ÷ 3"), never the phrase.
 * The place is always named the way the engine reads it (tenth, hundredth, whole number, "to 2 decimal places"); a
 * story may say "the nearest cent", its target says hundredth.
 * The planted slip is rounding-precision (the last line cut off instead of rounded, rounded up when the next digit is
 * under 5, rounded to a bigger place, or a decimal rounded on a line before the end): the engine flags the last line
 * with the reason 'rounding' and an early rounded line with the tag rounded-early. One template plants an arithmetic
 * slip in its product. Original problems only; no answer in a story.
 * num-accuracy is a "fill" skill: scripts/content-gen.js gives it its own random stream (FILL), so these draws never
 * shift another skill's problems, items or examples.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { M, n, ri, pick, story } = H;
const T = {};

const P10 = (d) => Math.pow(10, d);
// a positive value to `d` decimal places, rounded ("0.83" for 0.8333)
const fixed = (v, d) => n((Math.round(v * P10(d)) / P10(d)).toFixed(d));
// the part of v past the place, as a share of one unit of that place (0.33 for 0.8333 at the hundredth)
const past = (v, d) => { const s = v * P10(d); return s - Math.floor(s + 1e-9); };
// a value that is fair to round at `d` places: not already exact there and not on a half (no tie to argue about)
const roundable = (v, d) => { const f = past(v, d); return v > 0 && f > 0.02 && f < 0.98 && Math.abs(f - 0.5) > 0.02; };
// the slip on the last line: cut off when the next digit is 5 or more, rounded up when it is under 5, and now and then
// rounded to the place one bigger than the problem asks for (when that is a different number)
function slip(r, v, d) {
  const f = past(v, d), s = Math.floor(v * P10(d) + 1e-9);
  if (d >= 1 && r() < 0.3 && Math.abs(Number(fixed(v, d - 1)) - Number(fixed(v, d))) > 1e-9) return fixed(v, d - 1);
  return f > 0.5 ? n((s / P10(d)).toFixed(d)) : n(((s + 1) / P10(d)).toFixed(d));
}
const PLACE = { 0: 'Round to the nearest whole number.', 1: 'Round to the nearest tenth.', 2: 'Round to the nearest hundredth.' };

T['num-accuracy'] = [
  // ------------------------------------------------------------ level 1: divide to a decimal, round to the tenth or the whole
  { name: 'cut a board', level: 1, topic: 'word', word: true, moves: ['unit-rate', 'simplify-number'], make(r) {
    const L = pick(r, [1.6, 2.2, 2.9, 3.4, 4.1, 4.7, 5.3]), k = pick(r, [3, 6, 7, 9]), v = L / k;
    if (!roundable(v, 2)) return null;
    return Object.assign(story('Cutting a board', 'Cortar una tabla',
      `A board is ${n(L)} m long. It is cut into ${k} equal pieces. How long is each piece in meters, rounded to the nearest hundredth?`,
      `Una tabla mide ${n(L)} m de largo. Se corta en ${k} partes iguales. ¿Cuánto mide cada parte en metros, redondeado a la centésima?`,
      `Simplify ${n(L)} ÷ ${k}. ${PLACE[2]}`),
    { solution: [`${n(L)} ÷ ${k}`, fixed(v, 2)], sample: [`${n(L)} ÷ ${k}`, slip(r, v, 2)], mistake: 'rounding-precision' });
  } },
  { name: 'add then share, to the tenth', level: 1, topic: 'number', moves: ['add-signed', 'simplify-number'], make(r) {
    const a = ri(r, 6, 39), b = ri(r, 4, 29), c = pick(r, [3, 6, 7, 9]), s = a + b, v = s / c;
    if (!roundable(v, 1)) return null;
    return { text: `Simplify (${a} + ${b}) ÷ ${c}. ${PLACE[1]}`, solution: [`${s} ÷ ${c}`, fixed(v, 1)], sample: [`${s} ÷ ${c}`, slip(r, v, 1)], mistake: 'rounding-precision' };
  } },
  { name: 'multiply then share, to the whole', level: 1, topic: 'number', moves: ['multiply-signed', 'simplify-number'], make(r) {
    // the product slips by ten (a carried digit dropped); the division and the rounding after it are carried out right
    const a = ri(r, 3, 9), b = ri(r, 12, 48), c = pick(r, [6, 7, 8, 9]), p = a * b, v = p / c, bad = p + pick(r, [10, -10]);
    if (!roundable(v, 0) || !roundable(bad / c, 0)) return null;
    return { text: `Simplify ${a} · ${b} ÷ ${c}. ${PLACE[0]}`, solution: [`${p} ÷ ${c}`, fixed(v, 0)], sample: [`${bad} ÷ ${c}`, fixed(bad / c, 0)], mistake: 'arithmetic' };
  } },
  // ------------------------------------------------------------ level 2: unit rates and measurements, to the hundredth or the cent
  { name: 'gas price', level: 2, topic: 'word', word: true, moves: ['unit-rate', 'simplify-number'], make(r) {
    // a total in dollars and cents near $2.90 to $4.80 a gallon
    const g = ri(r, 7, 16), tot = Math.round(g * ri(r, 290, 480) + ri(r, 1, 9)) / 100, v = tot / g;
    if (!roundable(v, 2)) return null;
    const name = pick(r, ['Ana', 'Marcus', 'Priya', 'Luis', 'Keisha']);
    return Object.assign(story('Price of gas', 'Precio de la gasolina',
      `${name} pays $${tot.toFixed(2)} for ${g} gallons of gas. What is the price of one gallon, rounded to the nearest cent?`,
      `${name} paga $${tot.toFixed(2)} por ${g} galones de gasolina. ¿Cuál es el precio de un galón, redondeado al centavo más cercano?`,
      `Simplify ${tot.toFixed(2)} ÷ ${g}. ${PLACE[2]}`),
    { solution: [`${tot.toFixed(2)} ÷ ${g}`, fixed(v, 2)], sample: [`${tot.toFixed(2)} ÷ ${g}`, slip(r, v, 2)], mistake: 'rounding-precision' });
  } },
  { name: 'recipe scaled', level: 2, topic: 'word', word: true, moves: ['multiply-signed', 'simplify-number'], make(r) {
    // flour for one muffin rounded first, then multiplied: the early rounding moves the answer
    const F = pick(r, [1.5, 2.5, 3.5, 1.75, 2.25]), m = pick(r, [6, 7, 9, 12]), k = ri(r, 3, 9), v = F * k / m, one = Number(fixed(F / m, 2));
    if (!roundable(v, 2) || !roundable(F / m, 2) || Math.abs(one * k - v) < 0.003) return null;
    const what = pick(r, [['muffins', 'panquecitos'], ['pancakes', 'hotcakes'], ['rolls', 'panecillos']]);
    return Object.assign(story('A bigger batch', 'Una tanda más grande',
      `A recipe uses ${n(F)} cups of flour for ${m} ${what[0]}. Jo wants to make ${k} ${what[0]}. How many cups of flour does Jo need, rounded to the nearest hundredth?`,
      `Una receta usa ${n(F)} tazas de harina para ${m} ${what[1]}. Jo quiere hacer ${k} ${what[1]}. ¿Cuántas tazas de harina necesita Jo, redondeado a la centésima?`,
      `Simplify ${n(F)} · ${k} ÷ ${m}. ${PLACE[2]}`),
    { solution: [`${n(F * k)} ÷ ${m}`, fixed(v, 2)], sample: [`${n(one)} · ${k}`, fixed(one * k, 2)], plant: 0, mistake: 'rounding-precision' });
  } },
  { name: 'scale an amount', level: 2, topic: 'number', moves: ['multiply-signed', 'simplify-number'], make(r) {
    // the amount for one rounded first, then multiplied (line 1): the early rounding moves the answer
    const F = pick(r, [1.5, 2.5, 3.5, 4.5, 1.25, 2.75]), m = pick(r, [6, 7, 9, 11]), k = ri(r, 3, 9), v = F * k / m, one = Number(fixed(F / m, 2));
    if (!roundable(v, 2) || !roundable(F / m, 2) || Math.abs(one * k - v) < 0.003) return null;
    return { text: `Simplify ${n(F)} · ${k} ÷ ${m}. ${PLACE[2]}`, solution: [`${n(F * k)} ÷ ${m}`, fixed(v, 2)], sample: [`${n(one)} · ${k}`, fixed(one * k, 2)], plant: 0, mistake: 'rounding-precision' };
  } },
  { name: 'solve with a decimal', level: 2, topic: 'linear', moves: ['undo-mult-div', 'simplify-number'], make(r) {
    const a = pick(r, [0.3, 0.6, 0.7, 0.9, 1.2, 1.3, 1.4, 2.4, 3.6]), b = ri(r, 5, 60), v = b / a;
    if (!roundable(v, 2)) return null;
    return { text: `Solve ${n(a)}x = ${b}. ${PLACE[2]}`, solution: [`x = ${b} ÷ ${n(a)}`, `x ≈ ${fixed(v, 2)}`], sample: [`x = ${b} ÷ ${n(a)}`, `x ≈ ${slip(r, v, 2)}`], mistake: 'rounding-precision' };
  } },
  // ------------------------------------------------------------ level 3: square roots and quadratic-formula roots, to the hundredth
  { name: 'side of a square', level: 3, topic: 'word', word: true, moves: ['square-root', 'simplify-number'], make(r) {
    const A = ri(r, 11, 95), v = Math.sqrt(A);
    if (Number.isInteger(v) || !roundable(v, 2)) return null;
    const what = pick(r, [['patio', 'un patio'], ['garden', 'un jardín'], ['rug', 'una alfombra']]);
    return Object.assign(story('A square ' + what[0], 'Un cuadrado',
      `A square ${what[0]} has an area of ${A} square meters. How long is one side in meters, to 2 decimal places?`,
      `${what[1].charAt(0).toUpperCase() + what[1].slice(1)} cuadrado tiene un área de ${A} metros cuadrados. ¿Cuánto mide un lado en metros, con dos decimales?`,
      `Simplify √${A} to 2 decimal places.`),
    { solution: [`√${A}`, fixed(v, 2)], sample: [`√${A}`, slip(r, v, 2)], mistake: 'rounding-precision' });
  } },
  { name: 'x squared is a number', level: 3, topic: 'quadratic', moves: ['square-root', 'simplify-number'], make(r) {
    const k = ri(r, 7, 90), v = Math.sqrt(k);
    if (Number.isInteger(v) || !roundable(v, 2)) return null;
    // half the draws round on line 1 (the root to the tenth), the rest slip on the last line
    const early = r() < 0.5;
    return { text: `Solve x^2 = ${k}. ${PLACE[2]}`, solution: [`x = ±√${k}`, `x ≈ ±${fixed(v, 2)}`],
      sample: early ? [`x = ±${fixed(v, 1)}`, `x ≈ ±${fixed(v, 1)}`] : [`x = ±√${k}`, `x ≈ ±${slip(r, v, 2)}`], plant: early ? 0 : 1, mistake: 'rounding-precision' };
  } },
  { name: 'a root from the formula', level: 3, topic: 'number', moves: ['add-signed', 'simplify-number'], make(r) {
    // the + root of x² + bx − c = 0 written out from the quadratic formula: (−b + √(b² + 4c)) ÷ 2
    const b = ri(r, 1, 7), c = ri(r, 1, 9), D = b * b + 4 * c, v = (-b + Math.sqrt(D)) / 2;
    if (Number.isInteger(Math.sqrt(D)) || !roundable(v, 2)) return null;
    const early = r() < 0.5, rt = Number(fixed(Math.sqrt(D), 2));
    if (early && Math.abs((-b + rt) / 2 - v) < 1e-6) return null;
    return { text: `Simplify (${M}${b} + √(${b * b} + ${4 * c})) ÷ 2. ${PLACE[2]}`, solution: [`(${M}${b} + √${D}) ÷ 2`, fixed(v, 2)],
      sample: early ? [`(${M}${b} + ${fixed(Math.sqrt(D), 2)}) ÷ 2`, n((Math.round((Math.round(rt * 100) - 100 * b) / 2) / 100).toFixed(2))] : [`(${M}${b} + √${D}) ÷ 2`, slip(r, v, 2)], plant: early ? 0 : 1, mistake: 'rounding-precision' };
  } }
];

module.exports = { T, dropped: {} };
