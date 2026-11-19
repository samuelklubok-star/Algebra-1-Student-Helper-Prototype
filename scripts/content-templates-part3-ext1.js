/*
 * Part 3, extension 1 templates: equations with more than one letter (lin-formula-rearrange, lin-literal-coef,
 * sys-create-ineq). The engine reads "Solve 3x + y = 12 for x" (also "Rewrite A = lw for w", "Solve ax + b = c for x",
 * "Resuelve … para x") and, as a story's hidden target, "Write an inequality: 2x + 3y ≤ 30"; every line is checked by
 * putting numbers in for the other letters, and "x = <the other letters>" is finished. See the shape in
 * scripts/content-templates-part2.js. Wave 1 shipped one level-1 template as the pipeline's smoke test; Wave 2 adds the
 * rest: three shapes per level for each skill, one story per level, the check-up items (from the plain templates; the
 * stories for sys-create-ineq, which is all stories) and, for sys-create-ineq, the hand-written examples in
 * data/examples.json.
 *
 * The planted slips are the ones the engine names on these forms (Wave 1's report): divide-one-term (only part of the
 * other side divided), move-term-sign, inverse-operation (subtracted where a product needs dividing), distribute-partial
 * (a group only partly multiplied), and for the inequality stories inequality-words (the sign turned around or its "or
 * equal" changed) and word-setup (the two prices swapped, or the starting amount left out). A story for the first two
 * skills plants its slip after the student's first line (that line is the model, and a slip there is word-setup, which
 * neither skill lists).
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { M, ri, pick, story } = H;
const T = {};
const dropped = {};
// Each skill here draws from its own seeded generator and leaves the pipeline's shared one alone, so adding these
// templates never redraws a problem of another skill (part 1's pool stays as drawn). The smoke template ignores r and
// uses R; the Wave-2 templates use r, which scripts/content-gen.js already gives each "fill" skill as its own stream.
function own(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = { 'lin-formula-rearrange': own(61001), 'lin-literal-coef': own(61002), 'sys-create-ineq': own(61003) };
// letters that stand for numbers (never x or y, the targets; no e, i, l or o, which read as other things)
const LETTERS = ['a', 'b', 'c', 'd', 'k', 'm', 'n', 'p', 'q', 'r', 's', 't', 'w'];
function letters(r, k) { const out = []; while (out.length < k) { const v = pick(r, LETTERS); if (!out.includes(v)) out.push(v); } return out; }
const money = (v) => (Math.round(v * 100) % 100 ? v.toFixed(2) : String(v));
const num = (v) => String(Math.round(v * 100) / 100);
const LE = '≤', GE = '≥';

// ======================================================================= lin-formula-rearrange
// formulas whose letters are all multiplied: [formula, target, the solved line, the line with "subtract" for "divide"]
const PRODUCT_FORMULAS = [
  ['A = lw', 'w', 'w = A/l', 'w = A − l'], ['A = lw', 'l', 'l = A/w', 'l = A − w'],
  ['d = rt', 'r', 'r = d/t', 'r = d − t'], ['d = rt', 't', 't = d/r', 't = d − r'],
  ['I = prt', 'p', 'p = I/(rt)', 'p = I − rt'], ['I = prt', 'r', 'r = I/(pt)', 'r = I − pt'], ['I = prt', 't', 't = I/(pr)', 't = I − pr'],
  ['V = lwh', 'h', 'h = V/(lw)', 'h = V − lw'], ['V = lwh', 'w', 'w = V/(lh)', 'w = V − lh'],
  ['C = pn', 'n', 'n = C/p', 'n = C − p'], ['F = ma', 'a', 'a = F/m', 'a = F − m']
];
// stories for a product formula: [title, titleEs, the formula, the target, story, storyEs]
const PRODUCT_STORIES = [
  ['A train trip', 'Un viaje en tren', 'd = rt', 't', 'A train moves at r miles per hour for t hours and covers d miles, so d = rt. Solve the formula for t to find the time of a trip.', 'Un tren va a r millas por hora durante t horas y recorre d millas, así que d = rt. Despeja t en la fórmula para hallar el tiempo de un viaje.'],
  ['A bike ride', 'Un paseo en bicicleta', 'd = rt', 'r', 'Lia rides her bike for t hours at r miles per hour and goes d miles, so d = rt. Solve the formula for r to find her speed.', 'Lia anda en bicicleta durante t horas a r millas por hora y recorre d millas, así que d = rt. Despeja r en la fórmula para hallar su rapidez.'],
  ['Concert tickets', 'Boletos para un concierto', 'C = pn', 'n', 'Each concert ticket costs p dollars, and n tickets cost C dollars in all, so C = pn. Solve the formula for n to find how many tickets were bought.', 'Cada boleto para el concierto cuesta p dólares, y n boletos cuestan C dólares en total, así que C = pn. Despeja n en la fórmula para hallar cuántos boletos se compraron.'],
  ['A new rug', 'Una alfombra nueva', 'A = lw', 'l', 'A rug has length l, width w and area A, so A = lw. Solve the formula for l to find the length.', 'Una alfombra tiene largo l, ancho w y área A, así que A = lw. Despeja l en la fórmula para hallar el largo.']
];

T['lin-formula-rearrange'] = [
  // ax + y = c for x: take y away from both sides, then divide every term by a (the planted slip divides only y)
  { name: 'solve for x with y', level: 1, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make() {
    const r = R['lin-formula-rearrange'], a = ri(r, 2, 6), c = ri(r, 7, 30);
    return { text: `Solve ${a}x + y = ${c} for x`, solution: [`${a}x = ${c} ${M} y`, `x = (${c} ${M} y)/${a}`], sample: [`${a}x = ${c} ${M} y`, `x = ${c} ${M} y/${a}`], mistake: 'divide-one-term' };
  } },
  // y with a term of x added or taken away: one move, the x term goes to the other side with its sign changed
  { name: 'y alone in one move', level: 1, topic: 'linear', moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 2, 9), c = ri(r, 3, 25), plus = r() < 0.5;
    if (plus) return { text: `Solve ${a}x + y = ${c} for y`, solution: [`y = ${c} ${M} ${a}x`], sample: [`y = ${c} + ${a}x`], mistake: 'move-term-sign' };
    return { text: `Solve y ${M} ${a}x = ${c} for y`, solution: [`y = ${c} + ${a}x`], sample: [`y = ${c} ${M} ${a}x`], mistake: 'move-term-sign' };
  } },
  // ay = c − x: divide the whole right side by a (the slip divides one term)
  { name: 'divide the whole side', level: 1, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const a = ri(r, 2, 7), c = ri(r, 5, 30), minus = r() < 0.5;
    const rhs = minus ? `${c} ${M} x` : `x + ${c}`;
    return { text: `Solve ${a}y = ${rhs} for y`, solution: [`y = (${rhs})/${a}`], sample: [minus ? `y = ${c} ${M} x/${a}` : `y = x/${a} + ${c}`], mistake: 'divide-one-term' };
  } },
  { name: 'a product formula story', level: 1, topic: 'word', word: true, moves: ['undo-mult-div'], make(r) {
    const [title, titleEs, f, v, s, sEs] = pick(r, PRODUCT_STORIES), row = PRODUCT_FORMULAS.find((x) => x[0] === f && x[1] === v);
    return Object.assign(story(title, titleEs, s, sEs, `Solve ${f} for ${v}`), { solution: [f, row[2]], sample: [f, row[3]], mistake: 'inverse-operation' });
  } },
  // a product formula for one of its letters: one division (the slip subtracts)
  { name: 'product formula', level: 2, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const [f, v, ans, slip] = pick(r, PRODUCT_FORMULAS);
    return { text: `Rewrite ${f} for ${v}`, solution: [ans], sample: [slip], mistake: 'inverse-operation' };
  } },
  // the perimeter of a rectangle for the length or the width: take the other part away, then divide by 2
  { name: 'perimeter formula', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const v = pick(r, ['l', 'w']), o = v === 'l' ? 'w' : 'l', f = r() < 0.5 ? 'P = 2l + 2w' : 'P = 2w + 2l', mv = r() < 0.5;
    return { text: `Rewrite ${f} for ${v}`, solution: [`P ${M} 2${o} = 2${v}`, `${v} = (P ${M} 2${o})/2`], sample: mv ? [`P + 2${o} = 2${v}`] : [`P ${M} 2${o} = 2${v}`, `${v} = P ${M} ${o}`], mistake: mv ? 'move-term-sign' : 'divide-one-term' };
  } },
  // standard form ax + by = c for y: take the x term away, then divide the whole side by b
  { name: 'standard form for y', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 1, 9), b = ri(r, 2, 6), c = ri(r, 6, 40), ax = a === 1 ? 'x' : a + 'x', mv = r() < 0.4;
    if (a === b) return null;
    return { text: `Solve ${ax} + ${b}y = ${c} for y`, solution: [`${b}y = ${c} ${M} ${ax}`, `y = (${c} ${M} ${ax})/${b}`], sample: mv ? [`${b}y = ${c} + ${ax}`] : [`${b}y = ${c} ${M} ${ax}`, `y = ${c} ${M} ${ax}/${b}`], mistake: mv ? 'move-term-sign' : 'divide-one-term' };
  } },
  // a fee plus a rate: C = f + rm for m (take the fee away, then divide every term by the rate)
  { name: 'a fee and a rate story', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const f = ri(r, 2, 9), k = ri(r, 2, 5), mv = r() < 0.5, taxi = r() < 0.5;
    const s = taxi ? `A taxi ride costs $${f} plus $${k} for each mile, so the cost is C = ${f} + ${k}m dollars for m miles. Solve the formula for m to find the miles from the cost.` : `A bike rental costs $${f} plus $${k} for each hour, so the cost is C = ${f} + ${k}m dollars for m hours. Solve the formula for m to find the hours from the cost.`;
    const sEs = taxi ? `Un viaje en taxi cuesta $${f} más $${k} por cada milla, así que el costo es C = ${f} + ${k}m dólares por m millas. Despeja m en la fórmula para hallar las millas a partir del costo.` : `Alquilar una bicicleta cuesta $${f} más $${k} por cada hora, así que el costo es C = ${f} + ${k}m dólares por m horas. Despeja m en la fórmula para hallar las horas a partir del costo.`;
    const f0 = `C = ${f} + ${k}m`;
    return Object.assign(story(taxi ? 'A taxi ride' : 'A bike rental', taxi ? 'Un viaje en taxi' : 'Alquilar una bicicleta', s, sEs, `Solve ${f0} for m`),
      { solution: [f0, `C ${M} ${f} = ${k}m`, `m = (C ${M} ${f})/${k}`], sample: mv ? [f0, `C + ${f} = ${k}m`] : [f0, `C ${M} ${f} = ${k}m`, `m = C ${M} ${f}/${k}`], mistake: mv ? 'move-term-sign' : 'divide-one-term' });
  } },
  // a formula with a fraction in front: multiply by the bottom number, then divide by the other letter
  { name: 'fraction formula', level: 3, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const rows = [
      ['A = (1/2)bh', 'b', '2A = bh', 'b = 2A/h', 'b = 2A − h'], ['A = bh/2', 'h', '2A = bh', 'h = 2A/b', 'h = 2A − b'], ['A = bh/2', 'b', '2A = bh', 'b = 2A/h', 'b = 2A − h'],
      ['V = (1/3)Bh', 'h', '3V = Bh', 'h = 3V/B', 'h = 3V − B'], ['V = (1/3)Bh', 'B', '3V = Bh', 'B = 3V/h', 'B = 3V − h'], ['V = Bh/3', 'h', '3V = Bh', 'h = 3V/B', 'h = 3V − B']
    ];
    const [f, v, l1, ans, slip] = pick(r, rows);
    return { text: `Rewrite ${f} for ${v}`, solution: [l1, ans], sample: [l1, slip], mistake: 'inverse-operation' };
  } },
  // y = mx + b for m, x or b
  { name: 'slope-intercept form', level: 3, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const v = pick(r, ['m', 'x', 'm', 'x', 'b']), f = r() < 0.7 ? 'y = mx + b' : 'y = b + mx';
    if (v === 'b') return { text: `Rewrite ${f} for b`, solution: ['y − mx = b', 'b = y − mx'], sample: ['y + mx = b'], mistake: 'move-term-sign' };
    const o = v === 'm' ? 'x' : 'm';
    if (v === 'm') return { text: `Rewrite ${f} for m`, solution: ['y − b = mx', 'm = (y − b)/x'], sample: ['y − b = mx', 'm = y − b/x'], mistake: 'divide-one-term' };
    return { text: `Rewrite ${f} for ${v}`, solution: ['y − b = mx', `${v} = (y − b)/${o}`], sample: ['y + b = mx'], mistake: 'move-term-sign' };
  } },
  // a formula with a group: divide by the number in front of the group (or multiply it out), then move the other term
  { name: 'formula with a group', level: 3, topic: 'linear', moves: ['undo-mult-div', 'undo-add-sub'], make(r) {
    const kind = pick(r, ['number', 'number', 'perimeter', 'trapezoid']);
    if (kind === 'perimeter') {
      const v = pick(r, ['l', 'w']), o = v === 'l' ? 'w' : 'l';
      const part = r() < 0.5;   // the 2 only on the letter being solved for, or the other letter moved with its sign kept
      return { text: `Rewrite P = 2(l + w) for ${v}`, solution: [`P/2 = l + w`, `${v} = P/2 ${M} ${o}`], sample: part ? [`P = 2${v} + ${o}`] : [`P/2 = l + w`, `${v} = P/2 + ${o}`], mistake: part ? 'distribute-partial' : 'move-term-sign' };
    }
    if (kind === 'trapezoid') {
      const v = pick(r, ['b', 'c']), o = v === 'b' ? 'c' : 'b';
      return { text: `Rewrite A = h(b + c)/2 for ${v}`, solution: ['2A = h(b + c)', '2A/h = b + c', `${v} = 2A/h ${M} ${o}`], sample: ['2A = h(b + c)', '2A/h = b + c', `${v} = 2A/h + ${o}`], mistake: 'move-term-sign' };
    }
    const a = ri(r, 2, 6), k = ri(r, 2, 9), b = ri(r, 2, 7), c = a * k, y = r() < 0.5;
    const v = y ? 'y' : 'x', o = y ? 'x' : 'y';
    return { text: `Solve ${a}(${v} ${M} ${b}${o}) = ${c} for ${v}`, solution: [`${v} ${M} ${b}${o} = ${k}`, `${v} = ${k} + ${b}${o}`], sample: [`${a}${v} ${M} ${b}${o} = ${c}`], mistake: 'distribute-partial' };
  } },
  // an average: A = (s + t)/2 for t (multiply by 2, then take the other score away)
  { name: 'an average story', level: 3, topic: 'word', word: true, moves: ['undo-mult-div', 'undo-add-sub'], make(r) {
    const three = r() < 0.4;
    if (three) {
      const f = 'A = (p + q + r)/3';
      return Object.assign(story('Three quiz scores', 'Tres notas de pruebas', 'Your average on three quizzes is A = (p + q + r)/3, where p, q and r are the scores. Solve the formula for r to find the score you need on the last quiz.', 'Tu promedio en tres pruebas es A = (p + q + r)/3, donde p, q y r son las notas. Despeja r en la fórmula para hallar la nota que necesitas en la última prueba.', `Solve ${f} for r`),
        { solution: [f, '3A = p + q + r', 'r = 3A − p − q'], sample: [f, '3A = p + q + r', 'r = 3A + p + q'], mistake: 'move-term-sign' });
    }
    const v = pick(r, ['s', 't']), o = v === 's' ? 't' : 's', f = 'A = (s + t)/2';
    return Object.assign(story('Two test scores', 'Dos notas de exámenes', `Your average on two tests is A = (s + t)/2, where s and t are the scores. Solve the formula for ${v} to find the score you need on ${v === 't' ? 'the second' : 'the first'} test.`, `Tu promedio en dos exámenes es A = (s + t)/2, donde s y t son las notas. Despeja ${v} en la fórmula para hallar la nota que necesitas en el ${v === 't' ? 'segundo' : 'primer'} examen.`, `Solve ${f} for ${v}`),
      { solution: [f, '2A = s + t', `${v} = 2A ${M} ${o}`], sample: [f, '2A = s + t', `${v} = 2A + ${o}`], mistake: 'move-term-sign' });
  } }
];
// ======================================================================= lin-literal-coef
T['lin-literal-coef'] = [
  // px = q (or kpx = q): divide by everything in front of x (the slip subtracts)
  { name: 'letter times x', level: 1, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const [p, q] = letters(r, 2), k = r() < 0.5 ? ri(r, 2, 6) : 1;
    if (k === 1) return { text: `Solve ${p}x = ${q} for x`, solution: [`x = ${q}/${p}`], sample: [`x = ${q} ${M} ${p}`], mistake: 'inverse-operation' };
    return { text: `Solve ${k}${p}x = ${q} for x`, solution: [`x = ${q}/(${k}${p})`], sample: [`x = ${q} ${M} ${k}${p}`], mistake: 'inverse-operation' };
  } },
  // px + q = s with letters only: take q away, then divide the whole side by p
  { name: 'letters only, two steps', level: 1, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const [p, q, s] = letters(r, 3), mv = r() < 0.5;
    return { text: `Solve ${p}x + ${q} = ${s} for x`, solution: [`${p}x = ${s} ${M} ${q}`, `x = (${s} ${M} ${q})/${p}`], sample: mv ? [`${p}x = ${s} + ${q}`] : [`${p}x = ${s} ${M} ${q}`, `x = ${s} ${M} ${q}/${p}`], mistake: mv ? 'move-term-sign' : 'divide-one-term' };
  } },
  // px − n = q with a number: add n, then divide by p
  { name: 'a number to undo', level: 1, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const [p, q] = letters(r, 2), n = ri(r, 2, 9), minus = r() < 0.5;
    if (minus) return { text: `Solve ${p}x ${M} ${n} = ${q} for x`, solution: [`${p}x = ${q} + ${n}`, `x = (${q} + ${n})/${p}`], sample: [`${p}x = ${q} ${M} ${n}`], mistake: 'move-term-sign' };
    return { text: `Solve ${p}x + ${n} = ${q} for x`, solution: [`${p}x = ${q} ${M} ${n}`, `x = (${q} ${M} ${n})/${p}`], sample: [`${p}x = ${q} + ${n}`], mistake: 'move-term-sign' };
  } },
  { name: 'boxes story', level: 1, topic: 'word', word: true, moves: ['undo-mult-div'], make(r) {
    const rows = [
      ['Boxes of books', 'Cajas de libros', 'b', 't', 'Each box holds b books, and x boxes hold t books in all, so bx = t. Solve for x to find the number of boxes.', 'Cada caja lleva b libros, y x cajas llevan t libros en total, así que bx = t. Despeja x para hallar el número de cajas.'],
      ['Packs of pencils', 'Paquetes de lápices', 'p', 'n', 'A pack has p pencils, and x packs have n pencils in all, so px = n. Solve for x to find the number of packs.', 'Un paquete tiene p lápices, y x paquetes tienen n lápices en total, así que px = n. Despeja x para hallar el número de paquetes.'],
      ['Rows of chairs', 'Filas de sillas', 'c', 's', 'Each row has c chairs, and x rows have s chairs in all, so cx = s. Solve for x to find the number of rows.', 'Cada fila tiene c sillas, y x filas tienen s sillas en total, así que cx = s. Despeja x para hallar el número de filas.']
    ];
    const [title, titleEs, k, tot, s, sEs] = pick(r, rows), f = `${k}x = ${tot}`;
    return Object.assign(story(title, titleEs, s, sEs, `Solve ${f} for x`), { solution: [f, `x = ${tot}/${k}`], sample: [f, `x = ${tot} ${M} ${k}`], mistake: 'inverse-operation' });
  } },
  // p(x + n) = q: multiply out the group, take the number term away, divide by p (the slip multiplies only x)
  { name: 'a letter times a group', level: 2, topic: 'linear', moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const [p, q] = letters(r, 2), n = ri(r, 2, 9), minus = r() < 0.4, op = minus ? M : '+', back = minus ? '+' : M;
    return { text: `Solve ${p}(x ${op} ${n}) = ${q} for x`, solution: [`${p}x ${op} ${n}${p} = ${q}`, `${p}x = ${q} ${back} ${n}${p}`, `x = (${q} ${back} ${n}${p})/${p}`], sample: [`${p}x ${op} ${n} = ${q}`], mistake: 'distribute-partial' };
  } },
  // x/p + n = q: take n away, then multiply the whole side by p (the slip multiplies one term)
  { name: 'x over a letter', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const [p, q] = letters(r, 2), n = ri(r, 2, 9), mv = r() < 0.4;
    return { text: `Solve x/${p} + ${n} = ${q} for x`, solution: [`x/${p} = ${q} ${M} ${n}`, `x = ${p}(${q} ${M} ${n})`], sample: mv ? [`x/${p} = ${q} + ${n}`] : [`x/${p} = ${q} ${M} ${n}`, `x = ${p}${q} ${M} ${n}`], mistake: mv ? 'move-term-sign' : 'divide-one-term' };
  } },
  // kpx ± q = s: undo the letter term, then divide by kp
  { name: 'a number and a letter in front', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const [p, q, s] = letters(r, 3), k = ri(r, 2, 7), minus = r() < 0.5, mv = r() < 0.5;
    const op = minus ? M : '+', back = minus ? '+' : M, again = minus ? M : '+';
    return { text: `Solve ${k}${p}x ${op} ${q} = ${s} for x`, solution: [`${k}${p}x = ${s} ${back} ${q}`, `x = (${s} ${back} ${q})/(${k}${p})`], sample: mv ? [`${k}${p}x = ${s} ${again} ${q}`] : [`${k}${p}x = ${s} ${back} ${q}`, `x = ${s} ${back} ${q}/(${k}${p})`], mistake: mv ? 'move-term-sign' : 'divide-one-term' };
  } },
  { name: 'a fee and a monthly cost story', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const rows = [
      ['A gym plan', 'Un plan de gimnasio', 'f', 'm', 'c', 'A gym charges f dollars to join and m dollars a month. After x months the total cost is c dollars, so mx + f = c. Solve for x to find the number of months.', 'Un gimnasio cobra f dólares de inscripción y m dólares al mes. Después de x meses el costo total es c dólares, así que mx + f = c. Despeja x para hallar el número de meses.'],
      ['A streaming plan', 'Un plan de video', 'k', 'p', 't', 'A video plan costs k dollars to start and p dollars a month. After x months Ben has paid t dollars, so px + k = t. Solve for x to find the number of months.', 'Un plan de video cuesta k dólares al empezar y p dólares al mes. Después de x meses Ben ha pagado t dólares, así que px + k = t. Despeja x para hallar el número de meses.'],
      ['Saving up', 'Ahorrar', 's', 'w', 'b', 'Rosa starts with s dollars and saves w dollars a week. After x weeks she has b dollars, so wx + s = b. Solve for x to find the number of weeks.', 'Rosa empieza con s dólares y ahorra w dólares por semana. Después de x semanas tiene b dólares, así que wx + s = b. Despeja x para hallar el número de semanas.']
    ];
    const [title, titleEs, f, k, tot, s, sEs] = pick(r, rows), mv = r() < 0.5, f0 = `${k}x + ${f} = ${tot}`;
    return Object.assign(story(title, titleEs, s, sEs, `Solve ${f0} for x`),
      { solution: [f0, `${k}x = ${tot} ${M} ${f}`, `x = (${tot} ${M} ${f})/${k}`], sample: mv ? [f0, `${k}x = ${tot} + ${f}`] : [f0, `${k}x = ${tot} ${M} ${f}`, `x = ${tot} ${M} ${f}/${k}`], mistake: mv ? 'move-term-sign' : 'divide-one-term' });
  } },
  // px + n = qx + k: both x terms to one side, factor x out, divide by what is left in front of x
  { name: 'x on both sides', level: 3, topic: 'linear', moves: ['undo-add-sub', 'factor', 'undo-mult-div'], make(r) {
    const [p, q] = letters(r, 2), n = ri(r, 1, 9), k = ri(r, 2, 15), d = k - n;
    if (d <= 0) return null;
    return { text: `Solve ${p}x + ${n} = ${q}x + ${k} for x`, solution: [`${p}x ${M} ${q}x = ${d}`, `x(${p} ${M} ${q}) = ${d}`, `x = ${d}/(${p} ${M} ${q})`], sample: [`${p}x + ${q}x = ${d}`], mistake: 'move-term-sign' };
  } },
  // the Regents shape m(px + n) − (m − 1)px = c + kp: multiply out, combine the x terms, undo the number, divide by p
  { name: 'a group and x terms that combine', level: 3, topic: 'linear', moves: ['distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const [p] = letters(r, 1), m = ri(r, 3, 5), n = ri(r, 2, 6), k = ri(r, 2, 5), c = m * n + ri(r, 3, 15), last = r() < 0.5;
    const left = `${m}(${p}x + ${n}) ${M} ${m - 1}${p}x`, right = `${c} + ${k}${p}`, d = c - m * n;
    const sol = [`${m}${p}x + ${m * n} ${M} ${m - 1}${p}x = ${right}`, `${p}x + ${m * n} = ${right}`, `${p}x = ${d} + ${k}${p}`, `x = (${d} + ${k}${p})/${p}`];
    return { text: `Solve ${left} = ${right} for x`, solution: sol, sample: last ? sol.slice(0, 3).concat([`x = ${d} + ${k}`]) : [`${m}${p}x + ${n} ${M} ${m - 1}${p}x = ${right}`], mistake: last ? 'divide-one-term' : 'distribute-partial' };
  } },
  // x on both sides with only a number left: n = qx − px, factor x out, divide (the slip keeps a sign when moving)
  { name: 'factor x out', level: 3, topic: 'linear', moves: ['undo-add-sub', 'factor', 'undo-mult-div'], make(r) {
    const [p, q, s] = letters(r, 3), n = ri(r, 2, 9), shape = r() < 0.5;
    if (shape) return { text: `Solve ${p}x + ${n} = ${q}x for x`, solution: [`${n} = ${q}x ${M} ${p}x`, `${n} = x(${q} ${M} ${p})`, `x = ${n}/(${q} ${M} ${p})`], sample: [`${n} = ${q}x + ${p}x`], mistake: 'move-term-sign' };
    return { text: `Solve ${p}x + ${q}x = ${s} for x`, solution: [`x(${p} + ${q}) = ${s}`, `x = ${s}/(${p} + ${q})`], sample: [`x(${p} + ${q}) = ${s}`, `x = ${s} ${M} (${p} + ${q})`], mistake: 'inverse-operation' };
  } },
  { name: 'meeting in the middle story', level: 3, topic: 'word', word: true, moves: ['factor', 'undo-mult-div'], make(r) {
    const rows = [
      ['Walking to meet', 'Caminar para encontrarse', 'a', 'b', 'd', 'Two friends start d miles apart and walk toward each other, one at a miles per hour and one at b miles per hour. They meet after x hours, so ax + bx = d. Solve for x to find when they meet.', 'Dos amigos empiezan a d millas de distancia y caminan uno hacia el otro, uno a a millas por hora y el otro a b millas por hora. Se encuentran después de x horas, así que ax + bx = d. Despeja x para hallar cuándo se encuentran.'],
      ['Two hoses', 'Dos mangueras', 'p', 'q', 'v', 'One hose pours p gallons a minute and another pours q gallons a minute into a pool. Together they fill v gallons in x minutes, so px + qx = v. Solve for x to find the time.', 'Una manguera echa p galones por minuto y otra echa q galones por minuto en una piscina. Juntas llenan v galones en x minutos, así que px + qx = v. Despeja x para hallar el tiempo.'],
      ['Two printers', 'Dos impresoras', 'm', 'n', 't', 'One printer makes m pages a minute and another makes n pages a minute. Together they print t pages in x minutes, so mx + nx = t. Solve for x to find the time.', 'Una impresora hace m páginas por minuto y otra hace n páginas por minuto. Juntas imprimen t páginas en x minutos, así que mx + nx = t. Despeja x para hallar el tiempo.']
    ];
    const [title, titleEs, a, b, d, s, sEs] = pick(r, rows), f0 = `${a}x + ${b}x = ${d}`;
    return Object.assign(story(title, titleEs, s, sEs, `Solve ${f0} for x`),
      { solution: [f0, `x(${a} + ${b}) = ${d}`, `x = ${d}/(${a} + ${b})`], sample: [f0, `x(${a} + ${b}) = ${d}`, `x = ${d} ${M} (${a} + ${b})`], mistake: 'inverse-operation' });
  } }
];

// ======================================================================= sys-create-ineq
// All stories: the hidden target is "Write an inequality: …" (the engine reads it with no letter to solve for, and the
// student's first line, any equivalent form, finishes it). The slips: the sign turned around or its "or equal" changed
// (inequality-words), the two prices swapped or the starting amount left out (word-setup). Every template returns a
// story, but only the first of each level carries word: true: the generator draws the flagged story of a level first
// and then the others, so each level gets three different settings (with all flagged it would draw the first one
// twice), and the check-up items come from the unflagged six.
function ineq(title, titleEs, s, sEs, lhs, op, c, slip) {
  const line = `${lhs} ${op} ${c}`;
  return Object.assign(story(title, titleEs, s, sEs, `Write an inequality: ${line}`), { solution: [line], sample: [slip.line], mistake: slip.mistake });
}
const turned = { [LE]: GE, [GE]: LE, '<': '>', '>': '<' }, orEqual = { [LE]: '<', [GE]: '>', '<': LE, '>': GE };
// one of the inequality-words slips: the sign turned around, or its "or equal" changed
function wordsSlip(r, lhs, op, c) { return { line: `${lhs} ${r() < 0.5 ? turned[op] : orEqual[op]} ${c}`, mistake: 'inequality-words' }; }
T['sys-create-ineq'] = [
  { name: 'tickets and snacks', level: 1, topic: 'word', word: true, moves: ['write-equation'], make(r) {
    const a = ri(r, 6, 14), b = ri(r, 2, 5), c = 5 * ri(r, 8, 20), lhs = `${a}x + ${b}y`;
    return ineq('A movie budget', 'Presupuesto para el cine', `Movie tickets cost $${a} each and snacks cost $${b} each. Let x be the number of tickets and y the number of snacks. Ana can spend at most $${c}. Write an inequality for what she can buy.`,
      `Las entradas al cine cuestan $${a} cada una y las botanas cuestan $${b} cada una. Sea x el número de entradas y sea y el número de botanas. Ana puede gastar como máximo $${c}. Escribe una desigualdad para lo que puede comprar.`, lhs, LE, c, wordsSlip(r, lhs, LE, c));
  } },
  { name: 'pens and notebooks', level: 1, topic: 'word', moves: ['write-equation'], make(r) {
    const a = ri(r, 1, 4), b = ri(r, 3, 8), c = ri(r, 15, 40);
    if (a === b) return null;
    const ax = a === 1 ? 'x' : a + 'x', lhs = `${ax} + ${b}y`;
    return ineq('School supplies', 'Útiles escolares', `Pens cost $${a} each and notebooks cost $${b} each. Let x be the number of pens and y the number of notebooks. Leo has $${c} and cannot spend more than that. Write an inequality for what he can buy.`,
      `Los bolígrafos cuestan $${a} cada uno y los cuadernos cuestan $${b} cada uno. Sea x el número de bolígrafos y sea y el número de cuadernos. Leo tiene $${c} y no puede gastar más. Escribe una desigualdad para lo que puede comprar.`, lhs, LE, c, { line: `${b}x + ${a === 1 ? 'y' : a + 'y'} ${LE} ${c}`, mistake: 'word-setup' });
  } },
  { name: 'plants for a garden', level: 1, topic: 'word', moves: ['write-equation'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 3, 9), c = 5 * ri(r, 6, 16);
    if (a === b) return null;
    const lhs = `${a}x + ${b}y`;
    return ineq('Plants for a garden', 'Plantas para un huerto', `Tomato plants cost $${a} each and pepper plants cost $${b} each. Let x be the number of tomato plants and y the number of pepper plants. The class can spend no more than $${c}. Write an inequality for the plants they can buy.`,
      `Las plantas de tomate cuestan $${a} cada una y las de pimiento cuestan $${b} cada una. Sea x el número de plantas de tomate y sea y el número de plantas de pimiento. La clase puede gastar como máximo $${c}. Escribe una desigualdad para las plantas que pueden comprar.`, lhs, LE, c, r() < 0.5 ? wordsSlip(r, lhs, LE, c) : { line: `${b}x + ${a}y ${LE} ${c}`, mistake: 'word-setup' });
  } },
  { name: 'two jobs', level: 2, topic: 'word', word: true, moves: ['write-equation'], make(r) {
    const a = ri(r, 8, 15), b = ri(r, 10, 20), c = 10 * ri(r, 15, 40);
    if (a === b) return null;
    const lhs = `${a}x + ${b}y`;
    return ineq('Two jobs', 'Dos trabajos', `Sam earns $${a} an hour walking dogs and $${b} an hour tutoring. Let x be the hours he walks dogs and y the hours he tutors. He wants to earn at least $${c} this month. Write an inequality for his goal.`,
      `Sam gana $${a} por hora paseando perros y $${b} por hora dando clases. Sea x el número de horas que pasea perros y sea y el número de horas que da clases. Quiere ganar al menos $${c} este mes. Escribe una desigualdad para su meta.`, lhs, GE, c, r() < 0.6 ? wordsSlip(r, lhs, GE, c) : { line: `${b}x + ${a}y ${GE} ${c}`, mistake: 'word-setup' });
  } },
  { name: 'quiz points', level: 2, topic: 'word', moves: ['write-equation'], make(r) {
    const a = ri(r, 2, 4), b = ri(r, 5, 10), c = 5 * ri(r, 8, 18), lhs = `${a}x + ${b}y`;
    return ineq('A passing score', 'Una nota para aprobar', `On a quiz, each short question is worth ${a} points and each long question is worth ${b} points. Let x be the number of short questions and y the number of long questions answered right. A score of at least ${c} points passes. Write an inequality for a passing score.`,
      `En una prueba, cada pregunta corta vale ${a} puntos y cada pregunta larga vale ${b} puntos. Sea x el número de preguntas cortas y sea y el número de preguntas largas bien contestadas. Una nota de al menos ${c} puntos aprueba. Escribe una desigualdad para una nota que aprueba.`, lhs, GE, c, wordsSlip(r, lhs, GE, c));
  } },
  { name: 'buses and vans', level: 2, topic: 'word', moves: ['write-equation'], make(r) {
    const a = ri(r, 30, 50), b = ri(r, 8, 15), c = 10 * ri(r, 15, 40), lhs = `${a}x + ${b}y`;
    return ineq('A field trip', 'Una excursión', `A bus holds ${a} students and a van holds ${b} students. Let x be the number of buses and y the number of vans. The school needs seats for at least ${c} students. Write an inequality for the seats.`,
      `Un autobús lleva ${a} estudiantes y una camioneta lleva ${b} estudiantes. Sea x el número de autobuses y sea y el número de camionetas. La escuela necesita asientos para al menos ${c} estudiantes. Escribe una desigualdad para los asientos.`, lhs, GE, c, r() < 0.5 ? { line: `${b}x + ${a}y ${GE} ${c}`, mistake: 'word-setup' } : wordsSlip(r, lhs, GE, c));
  } },
  { name: 'a savings goal with a start', level: 3, topic: 'word', word: true, moves: ['write-equation'], make(r) {
    const s = 5 * ri(r, 4, 20), a = ri(r, 10, 25), b = ri(r, 5, 12), c = 50 * ri(r, 4, 10);
    if (a === b || s >= c) return null;
    const lhs = `${a}x + ${b}y + ${s}`, drop = r() < 0.5;
    return ineq('A savings goal', 'Una meta de ahorro', `Mia has $${s} saved. She earns $${a} for each lawn she mows and $${b} for each car she washes; let x be the lawns and y the cars. She wants more than $${c} in all. Write an inequality for her goal.`,
      `Mia tiene $${s} ahorrados. Gana $${a} por cada césped que corta y $${b} por cada auto que lava; sea x el número de céspedes y sea y el número de autos. Quiere tener más de $${c} en total. Escribe una desigualdad para su meta.`, lhs, '>', c, drop ? { line: `${a}x + ${b}y > ${c}`, mistake: 'word-setup' } : wordsSlip(r, lhs, '>', c));
  } },
  { name: 'fruit by the pound', level: 3, topic: 'word', moves: ['write-equation'], make(r) {
    const a = pick(r, [0.75, 1.25, 1.5, 2.25]), b = pick(r, [1.5, 1.75, 2.5, 3.25]), c = ri(r, 12, 30);
    if (a === b) return null;
    const lhs = `${num(a)}x + ${num(b)}y`;
    return ineq('Fruit by the pound', 'Fruta por libra', `Apples cost $${money(a)} a pound and pears cost $${money(b)} a pound. Let x be the pounds of apples and y the pounds of pears. Kai wants to spend less than $${c}. Write an inequality for what he can buy.`,
      `Las manzanas cuestan $${money(a)} la libra y las peras cuestan $${money(b)} la libra. Sea x el número de libras de manzanas y sea y el número de libras de peras. Kai quiere gastar menos de $${c}. Escribe una desigualdad para lo que puede comprar.`, lhs, '<', c, wordsSlip(r, lhs, '<', c));
  } },
  { name: 'an elevator load', level: 3, topic: 'word', moves: ['write-equation'], make(r) {
    const w = 10 * ri(r, 14, 22), a = 5 * ri(r, 6, 10), b = 5 * ri(r, 11, 16), c = 100 * ri(r, 8, 12), lhs = `${a}x + ${b}y + ${w}`, drop = r() < 0.5;
    return ineq('An elevator load', 'La carga de un ascensor', `A freight elevator can carry at most ${c} pounds. A worker who weighs ${w} pounds rides with boxes of ${a} pounds and crates of ${b} pounds. Let x be the number of boxes and y the number of crates. Write an inequality for a safe load.`,
      `Un ascensor de carga puede llevar como máximo ${c} libras. Un trabajador que pesa ${w} libras sube con cajas de ${a} libras y cajones de ${b} libras. Sea x el número de cajas y sea y el número de cajones. Escribe una desigualdad para una carga segura.`, lhs, LE, c, drop ? { line: `${a}x + ${b}y ${LE} ${c}`, mistake: 'word-setup' } : wordsSlip(r, lhs, LE, c));
  } }
];

module.exports = { T, dropped };
