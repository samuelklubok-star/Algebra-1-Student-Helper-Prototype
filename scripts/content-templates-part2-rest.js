/*
 * Part 2 templates, the systems, exponential, sequences, linear-functions, functions and statistics units (small
 * steps, part 2, section 5). See scripts/content-templates-part2.js for the shape. Most of these skills are stories
 * with a hidden numeric target: the engine checks the arithmetic (a slope, a term, a mean, an intercept) line by line,
 * and the reasoning that chooses it lives in the story, the hints and the examples. Original problems only.
 * `warmOnly: true` (step A2): the problem is arithmetic a skill leans on, or its story hands over the procedure, so it is
 * a warm-up that counts toward nothing and writes no check-up item; the skill's own questions are
 * scripts/content-templates-a2.js.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const H2 = require('./content-templates-part2.js').helpers;
const { M, n, ri, pick, nz, fr, tm, lin, story, plural, seq, cash, aAn } = H;
// "at 1 minute" / "at 5 minutes", and in Spanish "al minuto 1" / "a los 5 minutos"
const atMinutes = (k) => `at ${k} ${plural(k, 'minute', 'minutes')}`;
const atMinutesEs = (k) => (k === 1 ? 'al minuto 1' : `a los ${k} minutos`);
const dec = (v) => n(String(Math.round(v * 1e6) / 1e6));   // exact to six places (0.729, 0.03125), never rounded to the cent
const { numStory, poly, bin } = H2;
const T = {};
const sys = (e1, e2) => `Solve the system: ${e1} and ${e2}`;
const eqn = (a, b, c) => `${tm(a, 'x')} ${b >= 0 ? '+ ' + tm(b, 'y') : M + ' ' + tm(-b, 'y')} = ${n(c)}`;   // ax + by = c

// ======================================================================= systems
T['sys-substitution'] = [
  { name: 'y given', level: 1, topic: 'system', moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'distribute', 'undo-add-sub', 'undo-mult-div', 'substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 4), b = nz(r, -5, 5), x0 = ri(r, 1, 6), y0 = a * x0 + b, c = ri(r, 1, 4), d = ri(r, 2, 3), e = c * x0 + d * y0;
    const k = c + d * a;
    return { text: sys(`y = ${lin(a, b, 'x')}`, eqn(c, d, e)), solution: [`${c}x + ${d}(${lin(a, b, 'x')}) = ${e}`, `${tm(k, 'x')} ${d * b >= 0 ? '+ ' + d * b : M + ' ' + (-d * b)} = ${e}`, `${tm(k, 'x')} = ${e - d * b}`, `x = ${x0}`, `y = ${a}(${x0}) ${b >= 0 ? '+ ' + b : M + ' ' + (-b)}`, `y = ${n(y0)}`], sample: [`${c}x + ${d}(${lin(a, b, 'x')}) = ${e}`, `${tm(k, 'x')} ${b >= 0 ? '+ ' + b : M + ' ' + (-b)} = ${e}`], mistake: 'distribute-partial' };
  } },
  { name: 'x given', level: 2, topic: 'system', moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'distribute', 'undo-add-sub', 'undo-mult-div', 'substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = nz(r, -4, 4), y0 = ri(r, 1, 5), x0 = a * y0 + b, c = ri(r, 1, 3), d = ri(r, 1, 4), e = c * x0 + d * y0;
    const k = c * a + d;
    return { text: sys(`x = ${lin(a, b, 'y')}`, eqn(c, d, e)), solution: [`${c}(${lin(a, b, 'y')}) + ${d}y = ${e}`, `${tm(k, 'y')} ${c * b >= 0 ? '+ ' + c * b : M + ' ' + (-c * b)} = ${e}`, `${tm(k, 'y')} = ${e - c * b}`, `y = ${y0}`, `x = ${a}(${y0}) ${b >= 0 ? '+ ' + b : M + ' ' + (-b)}`, `x = ${n(x0)}`], sample: [`${c}(${lin(a, b, 'y')}) + ${d}y = ${e}`, `${tm(k, 'y')} ${c * b >= 0 ? '+ ' + c * b : M + ' ' + (-c * b)} = ${e}`, `${tm(k, 'y')} = ${e + c * b}`], mistake: 'move-term-sign' };
  } },
  { name: 'minus a group', level: 2, topic: 'system', moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div', 'substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = ri(r, 1, 5), x0 = ri(r, 2, 6), y0 = a * x0 - b, c = ri(r, 2, 4), d = ri(r, 1, 3), e = c * x0 - d * y0; if (y0 <= 0 || c - d * a <= 0) return null;
    const k = c - d * a;
    return { text: sys(`y = ${lin(a, -b, 'x')}`, eqn(c, -d, e)), solution: [`${c}x ${M} ${d}(${lin(a, -b, 'x')}) = ${n(e)}`, `${c}x ${M} ${d * a}x + ${d * b} = ${n(e)}`, `${tm(k, 'x')} + ${d * b} = ${n(e)}`, `${tm(k, 'x')} = ${n(e - d * b)}`, `x = ${x0}`, `y = ${a}(${x0}) ${M} ${b}`, `y = ${y0}`], sample: [`${c}x ${M} ${d}(${lin(a, -b, 'x')}) = ${n(e)}`, `${c}x ${M} ${d * a}x ${M} ${d * b} = ${n(e)}`], mistake: 'distribute-negative' };
  } },
  { name: 'solve for a letter first', level: 3, topic: 'system', moves: ['undo-add-sub', 'substitute', 'undo-mult-div'], steps: ['undo-add-sub', 'substitute', 'distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const x0 = ri(r, 1, 6), y0 = ri(r, 1, 6), s = x0 + y0, c = ri(r, 2, 4), d = ri(r, 1, 3), e = c * x0 + d * y0; if (c === d) return null;
    return { text: sys(`x + y = ${s}`, eqn(c, d, e)), solution: [`x = ${s} ${M} y`, `${c}(${s} ${M} y) + ${d}y = ${e}`, `${c * s} ${M} ${c}y + ${d}y = ${e}`, `${c * s} ${tm(d - c, 'y').replace(/^−/, M + ' ').replace(/^(\d|y)/, '+ $1')} = ${e}`, `${tm(d - c, 'y')} = ${n(e - c * s)}`, `y = ${y0}`, `x = ${x0}`], sample: [`x = ${s} ${M} y`, `${c}(${s} ${M} y) + ${d}y = ${e}`, `${c * s} ${M} ${c}y + ${d}y = ${e}`, `${c * s} ${tm(d - c, 'y').replace(/^−/, M + ' ').replace(/^(\d|y)/, '+ $1')} = ${e}`, `${tm(d - c, 'y')} = ${n(e + c * s)}`], mistake: 'move-term-sign' };
  } },
  { name: 'same equation twice', level: 3, topic: 'system', moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div', 'substitute', 'simplify-number'], make(r) {
    const a = ri(r, 2, 4), b = nz(r, -5, 5), x0 = ri(r, 1, 5), y0 = a * x0 + b, c = ri(r, 1, 3), e = c * x0 + y0;
    return { text: sys(`y = ${lin(a, b, 'x')}`, eqn(c, 1, e)), solution: [`${c}x + ${lin(a, b, 'x')} = ${e}`, `${tm(c + a, 'x')} ${b >= 0 ? '+ ' + b : M + ' ' + (-b)} = ${e}`, `${tm(c + a, 'x')} = ${e - b}`, `x = ${x0}`, `y = ${a}(${x0}) ${b >= 0 ? '+ ' + b : M + ' ' + (-b)}`, `y = ${n(y0)}`], sample: [`${lin(a, b, 'x')} = ${lin(a, b, 'x')}`], mistake: 'substituted-same-equation' };
  } },
  { name: 'tickets', level: 1, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const a0 = ri(r, 2, 8), c0 = ri(r, 2, 8), pa = ri(r, 6, 12), pc = ri(r, 2, pa - 1), N = a0 + c0, Tt = pa * a0 + pc * c0;
    return Object.assign(story('Adult and child tickets', 'Boletos de adulto y de niño', `${N} tickets sold for $${Tt}. Adult tickets cost $${pa} and child tickets $${pc}. With a = ${N} ${M} c, how many child tickets c were sold?`, `Se vendieron ${N} boletos por $${Tt}. Los de adulto cuestan $${pa} y los de niño $${pc}. Con a = ${N} ${M} c, ¿cuántos boletos de niño c se vendieron?`, sys(`a = ${N} ${M} c`, `${pa}a + ${pc}c = ${Tt}`)),
      { solution: [`${pa}(${N} ${M} c) + ${pc}c = ${Tt}`, `${pa * N} ${M} ${pa}c + ${pc}c = ${Tt}`, `${pa * N} ${M} ${pa - pc}c = ${Tt}`, `${M}${pa - pc}c = ${n(Tt - pa * N)}`, `c = ${c0}`, `a = ${a0}`], sample: [`${pa}(${N} ${M} c) + ${pc}c = ${Tt}`, `${pa * N} ${M} c + ${pc}c = ${Tt}`], mistake: 'distribute-partial' });
  } },
  { name: 'two numbers', level: 2, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const x0 = ri(r, 2, 9), k = ri(r, 1, 6), y0 = x0 + k, s = x0 + y0;
    return Object.assign(story('Two numbers', 'Dos números', `Two numbers add to ${s}, and y is ${k} more than x, so y = x + ${k}. Find x and y.`, `Dos números suman ${s}, y y es ${k} más que x, así que y = x + ${k}. Halla x y y.`, sys(`y = x + ${k}`, `x + y = ${s}`)),
      { solution: [`x + x + ${k} = ${s}`, `2x + ${k} = ${s}`, `2x = ${s - k}`, `x = ${x0}`, `y = ${y0}`], sample: [`x + x + ${k} = ${s}`, `2x + ${k} = ${s}`, `2x = ${s + k}`], mistake: 'move-term-sign' });
  } },
  { name: 'phone plans', level: 3, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'undo-add-sub', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const f1 = pick(r, [10, 20, 30]), k1 = ri(r, 2, 4), k2 = k1 + ri(r, 1, 3), g = ri(r, 2, 8), f2 = f1 - (k2 - k1) * g; if (f2 <= 0) return null;
    return Object.assign(story('Two phone plans', 'Dos planes de teléfono', `Plan A costs c = ${f1} + ${k1}g dollars for g gigabytes and plan B costs c = ${f2} + ${k2}g. For how many gigabytes g do they cost the same, and what is that cost c?`, `El plan A cuesta c = ${f1} + ${k1}g dólares por g gigabytes y el plan B cuesta c = ${f2} + ${k2}g. ¿Para cuántos gigabytes g cuestan lo mismo, y cuál es ese costo c?`, sys(`c = ${f1} + ${k1}g`, `c = ${f2} + ${k2}g`)),
      { solution: [`${f1} + ${k1}g = ${f2} + ${k2}g`, `${f1} = ${f2} + ${k2 - k1}g`, `${f1 - f2} = ${k2 - k1}g`, `g = ${g}`, `c = ${f1 + k1 * g}`], sample: [`${f1} + ${k1}g = ${f1} + ${k1}g`], mistake: 'substituted-same-equation' });
  } }
];

T['sys-elimination'] = [
  { name: 'add to cancel y', level: 1, topic: 'system', moves: ['add-equations', 'undo-mult-div', 'substitute'], steps: ['add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 1, 4), c = ri(r, 1, 4), b = ri(r, 1, 5), x0 = ri(r, 1, 6), y0 = nz(r, -5, 5), e = a * x0 + b * y0, f = c * x0 - b * y0;
    return { text: sys(eqn(a, b, e), eqn(c, -b, f)), solution: [`${tm(a + c, 'x')} = ${n(e + f)}`, `x = ${x0}`, `${a}(${x0}) + ${b}y = ${n(e)}`, `${b}y = ${n(e - a * x0)}`, `y = ${n(y0)}`], sample: [`${tm(a + c, 'x')} = ${n(e - f)}`], mistake: 'sign-slip' };
  } },
  { name: 'subtract to cancel x', level: 2, topic: 'system', moves: ['add-equations', 'undo-mult-div', 'substitute'], steps: ['add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 1, 4), d = ri(r, b + 1, 7), x0 = ri(r, 1, 5), y0 = ri(r, 1, 5), e = a * x0 + b * y0, f = a * x0 + d * y0;
    return { text: sys(eqn(a, b, e), eqn(a, d, f)), solution: seq([`${tm(d - b, 'y')} = ${f - e}`, `y = ${y0}`, `${a}x + ${b}(${y0}) = ${e}`, `${a}x = ${e - b * y0}`, `x = ${x0}`]), sample: seq([`${tm(d - b, 'y')} = ${f - e}`, `y = ${y0}`, `${a}x + ${b}(${y0}) = ${e}`, `${a}x = ${e + b * y0}`]), mistake: 'move-term-sign' };
  } },
  { name: 'multiply one equation', level: 2, topic: 'system', moves: ['undo-mult-div', 'add-equations', 'substitute'], steps: ['undo-mult-div', 'add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 1, 3), b = ri(r, 1, 3), k = pick(r, [2, 3]), c = ri(r, 1, 4), x0 = ri(r, 1, 5), y0 = ri(r, 1, 5), e = a * x0 + b * y0, f = c * x0 - k * b * y0; if (c + k * a === 0) return null;
    return { text: sys(eqn(a, b, e), eqn(c, -k * b, f)), solution: [`${tm(k * a, 'x')} + ${tm(k * b, 'y')} = ${k * e}`, `${tm(k * a + c, 'x')} = ${n(k * e + f)}`, `x = ${x0}`, `${a}(${x0}) + ${b}y = ${e}`.replace(/^1\(/, '('), `${tm(b, 'y')} = ${e - a * x0}`, `y = ${y0}`], sample: [`${tm(k * a, 'x')} + ${tm(b, 'y')} = ${k * e}`], mistake: 'distribute-partial' };
  } },
  { name: 'line up like terms', level: 3, topic: 'system', moves: ['add-equations', 'undo-mult-div', 'substitute'], steps: ['add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 4), b = ri(r, 1, 4), d = ri(r, 1, 5), x0 = ri(r, 1, 5), y0 = ri(r, 1, 5), e = a * x0 + b * y0, f = d * y0 - a * x0; if (b + d === a || b === a) return null;
    return { text: sys(eqn(a, b, e), `${d}y ${M} ${a}x = ${n(f)}`), solution: [`${tm(b + d, 'y')} = ${n(e + f)}`, `y = ${y0}`, `${a}x + ${b}(${y0}) = ${e}`, `${a}x = ${e - b * y0}`, `x = ${x0}`], sample: [`${tm(a + d, 'x')} ${b - a >= 0 ? '+ ' + tm(b - a, 'y') : M + ' ' + tm(a - b, 'y')} = ${n(e + f)}`], mistake: 'elimination-alignment' };
  } },
  { name: 'multiply both', level: 3, topic: 'system', moves: ['undo-mult-div', 'add-equations', 'substitute'], steps: ['undo-mult-div', 'undo-mult-div', 'add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const x0 = ri(r, 1, 5), y0 = ri(r, 1, 5), a = 2, b = 3, c = 3, d = -2, e = a * x0 + b * y0, f = c * x0 + d * y0; if (!f) return null;
    return { text: sys(eqn(a, b, e), eqn(c, d, f)), solution: [`4x + 6y = ${2 * e}`, `9x ${M} 6y = ${n(3 * f)}`, `13x = ${n(2 * e + 3 * f)}`, `x = ${x0}`, `2(${x0}) + 3y = ${e}`, `3y = ${e - 2 * x0}`, `y = ${y0}`], sample: [`4x + 6y = ${2 * e}`, `9x ${M} 6y = ${n(3 * f)}`, `13x = ${n(2 * e - 3 * f)}`], mistake: 'sign-slip' };
  } },
  { name: 'pens and pencils', level: 1, topic: 'word', word: true, moves: ['add-equations', 'undo-mult-div', 'substitute'], steps: ['add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const p0 = ri(r, 1, 6), q0 = ri(r, 1, 6), a = ri(r, 2, 4), b = ri(r, 1, 3), e = a * p0 + b * q0, f = a * p0 - b * q0; if (f <= 0) return null;
    return Object.assign(story('Pens and pencils', 'Bolígrafos y lápices', `${a} pens and ${b} ${plural(b, 'pencil', 'pencils')} cost $${e}; ${a} pens cost $${f} more than ${b} ${plural(b, 'pencil', 'pencils')}. Let p be a pen's price and q a pencil's. Find both.`, `${a} bolígrafos y ${b} ${plural(b, 'lápiz', 'lápices')} cuestan $${e}; ${a} bolígrafos cuestan $${f} más que ${b} ${plural(b, 'lápiz', 'lápices')}. Sea p el precio de un bolígrafo y q el de un lápiz. Halla los dos.`, sys(`${a}p + ${b}q = ${e}`, `${a}p ${M} ${b}q = ${f}`)),
      { solution: [`${2 * a}p = ${e + f}`, `p = ${p0}`, `${a}(${p0}) + ${b}q = ${e}`, `${b}q = ${e - a * p0}`, `q = ${q0}`], sample: [`${2 * a}p = ${e - f}`], mistake: 'sign-slip' });
  } },
  { name: 'two kinds of fruit', level: 2, topic: 'word', word: true, moves: ['add-equations', 'undo-mult-div', 'substitute'], steps: ['add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a0 = ri(r, 1, 6), b0 = ri(r, 1, 6), k1 = ri(r, 2, 4), k2 = ri(r, 1, 3), k3 = ri(r, k2 + 1, 6), e = k1 * a0 + k2 * b0, f = k1 * a0 + k3 * b0;
    return Object.assign(story('Apples and bananas', 'Manzanas y plátanos', `${k1} apples and ${k2} bananas cost $${e}; ${k1} apples and ${k3} bananas cost $${f}. Let a be an apple's price and b a banana's. Find both.`, `${k1} manzanas y ${k2} plátanos cuestan $${e}; ${k1} manzanas y ${k3} plátanos cuestan $${f}. Sea a el precio de una manzana y b el de un plátano. Halla los dos.`, sys(`${k1}a + ${k2}b = ${e}`, `${k1}a + ${k3}b = ${f}`)),
      { solution: seq([`${tm(k3 - k2, 'b')} = ${f - e}`, `b = ${b0}`, `${k1}a + ${k2}(${b0}) = ${e}`, `${k1}a = ${e - k2 * b0}`, `a = ${a0}`]), sample: seq([`${tm(k3 - k2, 'b')} = ${f - e}`, `b = ${b0}`, `${k1}a + ${k2}(${b0}) = ${e}`, `${k1}a = ${e + k2 * b0}`]), mistake: 'move-term-sign' });
  } },
  { name: 'coins', level: 3, topic: 'word', word: true, moves: ['undo-mult-div', 'add-equations', 'substitute'], steps: ['undo-mult-div', 'add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub'], make(r) {
    const d0 = ri(r, 2, 9), q0 = ri(r, 1, 8), N = d0 + q0, V = 10 * d0 + 25 * q0;
    return Object.assign(story('Dimes and quarters', 'Monedas de 10 y de 25', `A jar has ${N} coins, dimes and quarters, worth ${V} cents. Let d be the dimes and q the quarters. Find both.`, `Un frasco tiene ${N} monedas, de 10 y de 25 centavos, que valen ${V} centavos. Sea d el número de monedas de 10 y q el de monedas de 25. Halla las dos.`, sys(`d + q = ${N}`, `10d + 25q = ${V}`)),
      { solution: [`10d + 10q = ${10 * N}`, `15q = ${V - 10 * N}`, `q = ${q0}`, `d + ${q0} = ${N}`, `d = ${d0}`], sample: [`10d + q = ${10 * N}`], mistake: 'distribute-partial' });
  } }
];

T['sys-number-of-solutions'] = [
  { name: 'parallel lines', level: 1, topic: 'system', moves: ['substitute', 'classify'], steps: ['substitute', 'undo-add-sub', 'classify'], make(r) {
    const a = ri(r, 1, 5), b = ri(r, 1, 6), c = ri(r, b + 1, 12);
    return { text: sys(`y = ${lin(a, b, 'x')}`, `y = ${lin(a, c, 'x')}`), solution: [`${lin(a, b, 'x')} = ${lin(a, c, 'x')}`, `${b} = ${c}`, 'no solution'], sample: [`${lin(a, b, 'x')} = ${lin(a, c, 'x')}`, `${b} = ${c}`, 'infinitely many solutions'], mistake: 'special-case-mixup' };
  } },
  { name: 'same line', level: 2, topic: 'system', moves: ['substitute', 'distribute', 'classify'], steps: ['substitute', 'distribute', 'combine-like-terms', 'classify'], make(r) {
    const a = ri(r, 1, 4), b = ri(r, 1, 6), k = pick(r, [2, 3]);
    return { text: sys(`y = ${lin(a, b, 'x')}`, `${k}y ${M} ${k * a}x = ${k * b}`), solution: [`${k}(${lin(a, b, 'x')}) ${M} ${k * a}x = ${k * b}`, `${k * a}x + ${k * b} ${M} ${k * a}x = ${k * b}`, `${k * b} = ${k * b}`, 'infinitely many solutions'], sample: [`${k}(${lin(a, b, 'x')}) ${M} ${k * a}x = ${k * b}`, `${k * a}x + ${k * b} ${M} ${k * a}x = ${k * b}`, `${k * b} = ${k * b}`, 'no solution'], mistake: 'special-case-mixup' };
  } },
  { name: 'one solution', level: 2, topic: 'system', moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'undo-add-sub', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const a = ri(r, 1, 4), c = ri(r, 1, 4), x0 = ri(r, 1, 5), d = ri(r, 1, 9), b = d + (c - a) * x0, y0 = a * x0 + b; if (a === c || b <= 0) return null;
    return { text: sys(`y = ${lin(a, b, 'x')}`, `y = ${lin(c, d, 'x')}`), solution: [`${lin(a, b, 'x')} = ${lin(c, d, 'x')}`, `${b} = ${tm(c - a, 'x')} + ${d}`, `${b - d} = ${tm(c - a, 'x')}`, `x = ${x0}`, `y = ${y0}`], sample: [`${lin(a, b, 'x')} = ${lin(c, d, 'x')}`, `${b} = ${tm(c - a, 'x')} + ${d}`, `${b + d} = ${tm(c - a, 'x')}`], mistake: 'move-term-sign' };
  } },
  { name: 'standard form parallel', level: 3, topic: 'system', moves: ['add-equations', 'classify'], steps: ['undo-mult-div', 'add-equations', 'classify'], make(r) {
    const a = ri(r, 1, 4), b = ri(r, 1, 4), e = ri(r, 1, 9), k = pick(r, [2, 3]), f = k * e + ri(r, 1, 5);
    return { text: sys(eqn(a, b, e), eqn(k * a, k * b, f)), solution: [`${tm(k * a, 'x')} + ${tm(k * b, 'y')} = ${k * e}`, `0 = ${f - k * e}`, 'no solution'], sample: [`${tm(k * a, 'x')} + ${tm(k * b, 'y')} = ${k * e}`, `0 = ${f - k * e}`, 'infinitely many solutions'], mistake: 'special-case-mixup' };
  } },
  { name: 'standard form same line', level: 3, topic: 'system', moves: ['add-equations', 'classify'], steps: ['undo-mult-div', 'add-equations', 'classify'], make(r) {
    const a = ri(r, 1, 4), b = ri(r, 1, 4), e = ri(r, 1, 9), k = pick(r, [2, 3, 4]);
    return { text: sys(eqn(a, b, e), eqn(k * a, k * b, k * e)), solution: [`${tm(k * a, 'x')} + ${tm(k * b, 'y')} = ${k * e}`, `0 = 0`, 'infinitely many solutions'], sample: [`${tm(k * a, 'x')} + ${tm(k * b, 'y')} = ${k * e}`, `0 = 0`, 'no solution'], mistake: 'special-case-mixup' };
  } },
  { name: 'two runners', level: 1, topic: 'word', word: true, moves: ['substitute', 'classify'], steps: ['substitute', 'undo-add-sub', 'classify'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 1, 5), c = ri(r, b + 1, 12);
    return Object.assign(story('Two runners', 'Dos corredores', `Two runners go ${a} meters a second. One starts ${b} ${plural(b, 'meter', 'meters')} ahead of the line, the other ${c} meters ahead: d = ${lin(a, b, 't')} and d = ${lin(a, c, 't')}. When are they at the same distance d?`, `Dos corredores van a ${a} metros por segundo. Uno empieza ${b} ${plural(b, 'metro', 'metros')} adelante de la línea, el otro ${c} metros: d = ${lin(a, b, 't')} y d = ${lin(a, c, 't')}. ¿Cuándo están a la misma distancia d?`, sys(`d = ${lin(a, b, 't')}`, `d = ${lin(a, c, 't')}`)),
      { solution: [`${lin(a, b, 't')} = ${lin(a, c, 't')}`, `${b} = ${c}`, 'no solution'], sample: [`${lin(a, b, 't')} = ${lin(a, c, 't')}`, `${b} = ${c}`, 'infinitely many solutions'], mistake: 'special-case-mixup' });
  } },
  { name: 'same plan twice', level: 2, topic: 'word', word: true, moves: ['substitute', 'distribute', 'classify'], steps: ['substitute', 'distribute', 'combine-like-terms', 'classify'], make(r) {
    const a = ri(r, 2, 5), b = pick(r, [10, 15, 20]), k = pick(r, [2, 3]);
    return Object.assign(story('Two plans', 'Dos planes', `Plan A costs c = ${lin(a, b, 'm')} for m months. Plan B's cost satisfies ${k}c ${M} ${k * a}m = ${k * b}. For which months m do they cost the same c?`, `El plan A cuesta c = ${lin(a, b, 'm')} por m meses. El costo del plan B cumple ${k}c ${M} ${k * a}m = ${k * b}. ¿Para qué meses m cuestan lo mismo c?`, sys(`c = ${lin(a, b, 'm')}`, `${k}c ${M} ${k * a}m = ${k * b}`)),
      { solution: [`${k}(${lin(a, b, 'm')}) ${M} ${k * a}m = ${k * b}`, `${k * a}m + ${k * b} ${M} ${k * a}m = ${k * b}`, `${k * b} = ${k * b}`, 'infinitely many solutions'], sample: [`${k}(${lin(a, b, 'm')}) ${M} ${k * a}m = ${k * b}`, `${k * a}m + ${k * b} ${M} ${k * a}m = ${k * b}`, `${k * b} = ${k * b}`, 'no solution'], mistake: 'special-case-mixup' });
  } },
  { name: 'two savers', level: 3, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'undo-add-sub', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const a = ri(r, 2, 6), c = ri(r, 2, 6), w0 = ri(r, 2, 8), d = pick(r, [10, 20, 30]), b = d + (c - a) * w0; if (a === c || b <= 0) return null;
    const s0 = a * w0 + b;
    return Object.assign(story('Two savers', 'Dos ahorradores', `Ana's savings are s = ${lin(a, b, 'w')} after w weeks and Ben's are s = ${lin(c, d, 'w')}. After how many weeks w do they have the same amount s?`, `Los ahorros de Ana son s = ${lin(a, b, 'w')} después de w semanas y los de Ben s = ${lin(c, d, 'w')}. ¿Después de cuántas semanas w tienen la misma cantidad s?`, sys(`s = ${lin(a, b, 'w')}`, `s = ${lin(c, d, 'w')}`)),
      { solution: [`${lin(a, b, 'w')} = ${lin(c, d, 'w')}`, `${b} = ${tm(c - a, 'w')} + ${d}`, `${b - d} = ${tm(c - a, 'w')}`, `w = ${w0}`, `s = ${s0}`], sample: [`${lin(a, b, 'w')} = ${lin(c, d, 'w')}`, `${b} = ${tm(c - a, 'w')} + ${d}`, `${b + d} = ${tm(c - a, 'w')}`], mistake: 'move-term-sign' });
  } }
];

T['sys-create'] = [
  { name: 'tickets', level: 1, topic: 'word', word: true, moves: ['write-equation', 'substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'write-equation', 'undo-add-sub', 'substitute', 'distribute', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const a0 = ri(r, 2, 9), c0 = ri(r, 2, 9), pa = ri(r, 6, 12), pc = ri(r, 2, pa - 2), N = a0 + c0, Tt = pa * a0 + pc * c0; if (a0 === c0) return null;
    return Object.assign(story('Writing a ticket system', 'Escribir un sistema de boletos', `${N} tickets sold for $${Tt}. Adults paid $${pa} each and children $${pc} each. Let a be the adult tickets and c the child tickets. Write two equations and solve them.`, `Se vendieron ${N} boletos por $${Tt}. Los adultos pagaron $${pa} cada uno y los niños $${pc}. Sea a el número de boletos de adulto y c el de niño. Escribe dos ecuaciones y resuélvelas.`, sys(`a + c = ${N}`, `${pa}a + ${pc}c = ${Tt}`)),
      { solution: [`a + c = ${N}`, `${pa}a + ${pc}c = ${Tt}`, `a = ${N} ${M} c`, `${pa}(${N} ${M} c) + ${pc}c = ${Tt}`, `${pa * N} ${M} ${pa - pc}c = ${Tt}`, `${n(pc - pa)}c = ${n(Tt - pa * N)}`, `c = ${c0}`, `a = ${a0}`], sample: [`a + c = ${N}`, `${pc}a + ${pa}c = ${Tt}`], mistake: 'setup-wrong-operation' });
  } },
  { name: 'sum and difference', level: 1, topic: 'word', word: true, moves: ['write-equation', 'add-equations', 'undo-mult-div', 'substitute'], steps: ['write-equation', 'write-equation', 'add-equations', 'undo-mult-div', 'substitute'], make(r) {
    const y0 = ri(r, 1, 9), x0 = y0 + ri(r, 1, 9), s = x0 + y0, d = x0 - y0;
    return Object.assign(story('Sum and difference', 'Suma y diferencia', `Two numbers x and y add to ${s}, and x minus y is ${d}. Write two equations and find both numbers.`, `Dos números x e y suman ${s}, y x menos y es ${d}. Escribe dos ecuaciones y halla los dos números.`, sys(`x + y = ${s}`, `x ${M} y = ${d}`)),
      { solution: [`x + y = ${s}`, `x ${M} y = ${d}`, `2x = ${s + d}`, `x = ${x0}`, `y = ${y0}`], sample: [`x + y = ${s}`, `y ${M} x = ${d}`], mistake: 'setup-wrong-operation' });
  } },
  { name: 'perimeter', level: 2, topic: 'word', word: true, moves: ['write-equation', 'substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'write-equation', 'substitute', 'distribute', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const w0 = ri(r, 2, 8), k = ri(r, 1, 6), l0 = w0 + k, P = 2 * l0 + 2 * w0;
    return Object.assign(story('A rectangle from its perimeter', 'Un rectángulo a partir de su perímetro', `A rectangle's length l is ${k} more than its width w, and its perimeter is ${P}. Write two equations and find l and w.`, `El largo l de un rectángulo es ${k} más que su ancho w, y su perímetro es ${P}. Escribe dos ecuaciones y halla l y w.`, sys(`l = w + ${k}`, `2l + 2w = ${P}`)),
      { solution: [`l = w + ${k}`, `2l + 2w = ${P}`, `2(w + ${k}) + 2w = ${P}`, `4w + ${2 * k} = ${P}`, `4w = ${P - 2 * k}`, `w = ${w0}`, `l = ${l0}`], sample: [`l = w + ${k}`, `l + w = ${P}`], mistake: 'setup-wrong-operation' });
  } },
  { name: 'coins', level: 2, topic: 'word', word: true, moves: ['write-equation', 'add-equations', 'undo-mult-div', 'substitute'], steps: ['write-equation', 'write-equation', 'undo-mult-div', 'add-equations', 'undo-mult-div', 'substitute'], make(r) {
    const n0 = ri(r, 2, 9), d0 = ri(r, 2, 9), N = n0 + d0, V = 5 * n0 + 10 * d0; if (n0 === d0) return null;
    return Object.assign(story('Nickels and dimes', 'Monedas de 5 y de 10', `${N} coins, nickels and dimes, are worth ${V} cents. Let n be the nickels and d the dimes. Write two equations and solve them.`, `${N} monedas, de 5 y de 10 centavos, valen ${V} centavos. Sea n el número de monedas de 5 y d el de monedas de 10. Escribe dos ecuaciones y resuélvelas.`, sys(`n + d = ${N}`, `5n + 10d = ${V}`)),
      { solution: [`n + d = ${N}`, `5n + 10d = ${V}`, `5n + 5d = ${5 * N}`, `5d = ${V - 5 * N}`, `d = ${d0}`, `n = ${n0}`], sample: [`n + d = ${N}`, `10n + 5d = ${V}`], mistake: 'setup-wrong-operation' });
  } },
  { name: 'two jobs', level: 3, topic: 'word', word: true, moves: ['write-equation', 'substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'write-equation', 'undo-add-sub', 'substitute', 'distribute', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const h1 = ri(r, 2, 8), h2 = ri(r, 2, 8), p1 = ri(r, 9, 15), p2 = ri(r, 10, 16), Hh = h1 + h2, E = p1 * h1 + p2 * h2; if (p1 === p2) return null;
    return Object.assign(story('Two jobs', 'Dos trabajos', `Lee worked ${Hh} hours in a week, some at $${p1} an hour and the rest at $${p2} an hour, and earned $${E}. Let a be the hours at $${p1} and b the hours at $${p2}. Write two equations and solve them.`, `Lee trabajó ${Hh} horas en una semana, unas a $${p1} la hora y el resto a $${p2} la hora, y ganó $${E}. Sea a el número de horas a $${p1} y b el número de horas a $${p2}. Escribe dos ecuaciones y resuélvelas.`, sys(`a + b = ${Hh}`, `${p1}a + ${p2}b = ${E}`)),
      { solution: [`a + b = ${Hh}`, `${p1}a + ${p2}b = ${E}`, `a = ${Hh} ${M} b`, `${p1}(${Hh} ${M} b) + ${p2}b = ${E}`, `${p1 * Hh} + ${tm(p2 - p1, 'b')} = ${E}`.replace('+ −', M + ' '), `${tm(p2 - p1, 'b')} = ${n(E - p1 * Hh)}`, `b = ${h2}`, `a = ${h1}`], sample: [`a + b = ${Hh}`, `${p1}a + ${p2}b = ${Hh}`], mistake: 'setup-wrong-operation' });
  } },
  { name: 'mixing prices', level: 3, topic: 'word', word: true, moves: ['write-equation', 'substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'write-equation', 'undo-add-sub', 'substitute', 'distribute', 'undo-add-sub', 'undo-mult-div', 'substitute'], make(r) {
    const x0 = ri(r, 2, 8), y0 = ri(r, 2, 8), p = ri(r, 3, 6), q = ri(r, 7, 10), W = x0 + y0, C = p * x0 + q * y0; if (x0 === y0) return null;
    return Object.assign(story('Mixing two nut kinds', 'Mezclar dos tipos de nueces', `${aAn(W, true)} ${W}-pound mix of peanuts at $${p} a pound and cashews at $${q} a pound costs $${C}. Let x be the pounds of peanuts and y the pounds of cashews. Write two equations and solve them.`, `Una mezcla de ${W} libras de cacahuates a $${p} la libra y nueces de la India a $${q} la libra cuesta $${C}. Sea x el número de libras de cacahuates y y el de nueces de la India. Escribe dos ecuaciones y resuélvelas.`, sys(`x + y = ${W}`, `${p}x + ${q}y = ${C}`)),
      { solution: [`x + y = ${W}`, `${p}x + ${q}y = ${C}`, `x = ${W} ${M} y`, `${p}(${W} ${M} y) + ${q}y = ${C}`, `${p * W} + ${tm(q - p, 'y')} = ${C}`, `${tm(q - p, 'y')} = ${C - p * W}`, `y = ${y0}`, `x = ${x0}`], sample: [`x + y = ${W}`, `${q}x + ${p}y = ${C}`], mistake: 'setup-wrong-operation' });
  } }
];

T['sys-linquad-solve'] = [
  { name: 'parabola and line', level: 1, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], steps: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const q = ri(r, 1, 5), p = q + 1, k = p * q;   // x² = x + k ⇔ (x − p)(x + q) = 0
    return Object.assign(story('A parabola and a line', 'Una parábola y una recta', `Where do y = x² and y = x + ${k} meet? Set the two expressions for y equal and find every x.`, `¿Dónde se cruzan y = x² y y = x + ${k}? Iguala las dos expresiones de y y halla cada x.`, `Solve x² = x + ${k}`),
      { solution: [`x² = x + ${k}`, `x² ${M} x ${M} ${k} = 0`, `${bin(-p)}${bin(q)} = 0`, `x = ${p} or x = ${n(-q)}`], sample: [`x² = x + ${k}`, `x² + x + ${k} = 0`], mistake: 'move-term-sign' });
  } },
  { name: 'line with a slope', level: 2, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], steps: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 5), q = ri(r, 1, 5), m = p + q, k = -p * q; if (p === q) return null;   // x² = mx + k ⇔ x² − mx − k = 0 = (x − p)(x − q)
    return Object.assign(story('A parabola and a sloped line', 'Una parábola y una recta inclinada', `Where do y = x² and y = ${m}x ${M} ${p * q} meet? Set the two expressions for y equal and find every x.`, `¿Dónde se cruzan y = x² y y = ${m}x ${M} ${p * q}? Iguala las dos expresiones de y y halla cada x.`, `Solve x² = ${m}x ${M} ${p * q}`),
      { solution: [`x² = ${m}x ${M} ${p * q}`, `x² ${M} ${m}x + ${p * q} = 0`, `${bin(-p)}${bin(-q)} = 0`, `x = ${p} or x = ${q}`], sample: [`x² = ${m}x ${M} ${p * q}`, `x² ${M} ${m}x + ${p * q} = 0`, `${bin(-p)}${bin(-q)} = 0`, `x = ${n(-p)} or x = ${n(-q)}`], mistake: 'zero-product' });
  } },
  { name: 'one touch', level: 2, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], steps: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 6);   // x² = 2px − p² ⇔ (x − p)² = 0
    return Object.assign(story('A line that touches', 'Una recta que toca', `Where do y = x² and y = ${2 * p}x ${M} ${p * p} meet? Set the two expressions for y equal and find every x.`, `¿Dónde se cruzan y = x² y y = ${2 * p}x ${M} ${p * p}? Iguala las dos expresiones de y y halla cada x.`, `Solve x² = ${2 * p}x ${M} ${p * p}`),
      { solution: [`x² = ${2 * p}x ${M} ${p * p}`, `x² ${M} ${2 * p}x + ${p * p} = 0`, `${bin(-p)}${bin(-p)} = 0`, `x = ${p}`], sample: [`x² = ${2 * p}x ${M} ${p * p}`, `x² ${M} ${2 * p}x ${M} ${p * p} = 0`], mistake: 'move-term-sign' });
  } },
  { name: 'shifted parabola', level: 3, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], steps: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const p = ri(r, 1, 4), q = -ri(r, 1, 5), c = ri(r, 1, 6), b = p + q, d = c - p * q; if (!b) return null;   // x² + c = −bx... : x² + bx + c = d ... keep: x² + c = −bx + d ⇔ x² + bx + (c − d) = 0 with c − d = pq
    return Object.assign(story('A shifted parabola', 'Una parábola desplazada', `Where do y = x² + ${c} and y = ${lin(-b, d, 'x')} meet? Set the two expressions for y equal and find every x.`, `¿Dónde se cruzan y = x² + ${c} y y = ${lin(-b, d, 'x')}? Iguala las dos expresiones de y y halla cada x.`, `Solve x² + ${c} = ${lin(-b, d, 'x')}`),
      { solution: [`x² + ${c} = ${lin(-b, d, 'x')}`, `${poly(1, b, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, `x = ${n(-p)} or x = ${n(-q)}`], sample: [`x² + ${c} = ${lin(-b, d, 'x')}`, `${poly(1, b, p * q)} = 0`, `${bin(p)}${bin(q)} = 0`, `x = ${n(-p)}`], mistake: 'lost-solution' });
  } },
  { name: 'no meeting', level: 3, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'classify'], steps: ['substitute', 'classify'], make(r) {
    const k = ri(r, 1, 6);
    return Object.assign(story('A line below', 'Una recta por debajo', `Do y = x² and y = ${M}${k} meet? Set the two expressions for y equal and find every real x, or say there is none.`, `¿Se cruzan y = x² y y = ${M}${k}? Iguala las dos expresiones de y y halla cada x real, o di que no hay ninguno.`, `Solve x² = ${M}${k}`),
      { solution: [`x² = ${M}${k}`, 'no real solution'], sample: [`x² = ${M}${k}`, `x = ±√${k}`], mistake: 'sign-slip' });
  } },
  { name: 'ball and ramp', level: 1, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], steps: ['substitute', 'undo-add-sub', 'factor', 'zero-product'], make(r) {
    const q = ri(r, 1, 4), p = q + 2, k = p * q;   // x² = 2x + k ⇔ (x − p)(x + q) = 0
    return Object.assign(story('A ball and a ramp', 'Una pelota y una rampa', `A ball's path is y = x² and a ramp is y = 2x + ${k}. Set the two expressions for y equal and find every x where they meet.`, `La trayectoria de una pelota es y = x² y una rampa es y = 2x + ${k}. Iguala las dos expresiones de y y halla cada x donde se cruzan.`, `Solve x² = 2x + ${k}`),
      { solution: [`x² = 2x + ${k}`, `x² ${M} 2x ${M} ${k} = 0`, `${bin(-p)}${bin(q)} = 0`, `x = ${p} or x = ${n(-q)}`], sample: [`x² = 2x + ${k}`, `x² ${M} 2x ${M} ${k} = 0`, `${bin(-p)}${bin(q)} = 0`, `x = ${n(-p)} or x = ${q}`], mistake: 'zero-product' });
  } }
];

// ======================================================================= exponential
T['exp-interpret-params'] = [
  { name: 'growth rate', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['interpret', 'percent-decimal'], make(r) {
    const A = pick(r, [200, 500, 1000, 2500]), p = pick(r, [3, 5, 8, 12, 15]), b = dec(1 + p / 100);
    return numStory('A growth rate', 'Una tasa de crecimiento', `A savings model is y = ${A}(${b})^t. The factor ${b} is 1 plus the rate. Find the percent growth rate: (${b} ${M} 1) · 100.`, `Un modelo de ahorro es y = ${A}(${b})^t. El factor ${b} es 1 más la tasa. Halla la tasa de crecimiento en porcentaje: (${b} ${M} 1) · 100.`, `Simplify (${b} ${M} 1) · 100`, [`${dec(p / 100)} · 100`, n(p)], [`${b} · 100`, n(100 + p)], 'growth-factor-rate');
  } },
  { name: 'decay rate', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['interpret', 'percent-decimal'], make(r) {
    const A = pick(r, [400, 800, 1200, 5000]), p = pick(r, [4, 6, 10, 15, 20, 25]), b = dec(1 - p / 100);
    return numStory('A decay rate', 'Una tasa de decrecimiento', `A car's value is y = ${A}(${b})^t. The factor ${b} is 1 minus the rate. Find the percent decay rate: (1 ${M} ${b}) · 100.`, `El valor de un auto es y = ${A}(${b})^t. El factor ${b} es 1 menos la tasa. Halla la tasa de decrecimiento en porcentaje: (1 ${M} ${b}) · 100.`, `Simplify (1 ${M} ${b}) · 100`, [`${dec(p / 100)} · 100`, n(p)], [`${b} · 100`, n(100 - p)], 'growth-factor-rate');
  } },
  { name: 'starting amount check', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['interpret', 'substitute', 'power'], make(r) {
    const A = pick(r, [150, 300, 600, 900]), p = pick(r, [5, 10, 20]), b = dec(1 + p / 100);
    return numStory('The starting amount', 'La cantidad inicial', `A model is y = ${A}(${b})^t. Find y when t = 0 to see what the number ${A} means.`, `Un modelo es y = ${A}(${b})^t. Halla y cuando t = 0 para ver qué significa el número ${A}.`, `Simplify ${A}(${b})^0`, [`${A}(1)`, n(A)], [`${A}(0)`, '0'], 'arithmetic');
  } },
  { name: 'rate from factor', level: 1, warmOnly: true, topic: 'number', moves: ['percent-decimal'], make(r) {
    const p = pick(r, [2, 4, 7, 9, 11, 13, 18, 25]), b = dec(1 + p / 100);
    return { text: `Simplify (${b} ${M} 1) · 100`, solution: [`${dec(p / 100)} · 100`, n(p)], sample: [`${b} · 100`, n(100 + p)], mistake: 'growth-factor-rate' };
  } },
  { name: 'rate from decay factor', level: 2, warmOnly: true, topic: 'number', moves: ['percent-decimal'], make(r) {
    const p = pick(r, [3, 8, 12, 15, 30, 35, 40]), b = dec(1 - p / 100);
    return { text: `Simplify (1 ${M} ${b}) · 100`, solution: [`${dec(p / 100)} · 100`, n(p)], sample: [`${b} · 100`, n(100 - p)], mistake: 'growth-factor-rate' };
  } },
  { name: 'factor from rate', level: 3, warmOnly: true, topic: 'number', moves: ['percent-decimal'], make(r) {
    const p = pick(r, [3, 6, 9, 14, 22, 35]), sign = pick(r, [1, -1]);
    return { text: `Simplify 1 ${sign > 0 ? '+' : M} ${p}/100`, solution: [`1 ${sign > 0 ? '+' : M} ${dec(p / 100)}`, dec(1 + sign * p / 100)], sample: [dec(sign * p / 100)], mistake: 'growth-factor-rate' };
  } }
];

const EXPS = [[800, 0.9, 3], [500, 1.2, 2], [100, 2, 5], [40, 1.5, 2], [640, 0.5, 3], [250, 1.1, 2], [1000, 0.8, 2], [20, 3, 3], [60, 1.5, 3], [900, 0.9, 2], [50, 2, 4], [120, 0.5, 2], [300, 1.2, 3], [200, 0.75, 2]];
const powText = (A, b, t) => `${A}(${dec(b)})${{ 2: '²', 3: '³', 4: '⁴', 5: '⁵' }[t]}`;
const b10 = (b) => b % 1 !== 0; // a decimal base
const expLines = (A, b, t) => [`${A}(${dec(Math.pow(b, t))})`, dec(A * Math.pow(b, t))];
T['exp-evaluate'] = [
  // level 3: a cube or higher with a decimal base, or a fourth or fifth power (review finding 2-15: it was level 1)
  { name: 'evaluate at t', level: 3, topic: 'exponential', moves: ['substitute', 'power'], make(r) {
    const [A, b, t] = pick(r, EXPS.filter((e) => e[2] >= 4 || (e[2] === 3 && b10(e[1]))));
    return { text: `Evaluate ${A}(${dec(b)})^t for t = ${t}`, solution: [powText(A, b, t)].concat(expLines(A, b, t)), sample: [powText(A, b, t), `${dec(A * b)}${{ 2: '²', 3: '³', 4: '⁴', 5: '⁵' }[t]}`, dec(Math.pow(A * b, t))], mistake: 'order-of-operations' };
  } },
  { name: 'evaluate at x', level: 2, topic: 'exponential', moves: ['substitute', 'power'], make(r) {
    const [A, b, t] = pick(r, EXPS);
    return { text: `Evaluate ${A}(${dec(b)})^x for x = ${t}`, solution: [powText(A, b, t)].concat(expLines(A, b, t)), sample: [powText(A, b, t), `${A}(${dec(b * t)})`, dec(A * b * t)], mistake: 'add-vs-multiply' };
  } },
  // level 1: a square only (review finding 2-15: it was level 3)
  { name: 'number only', level: 1, warmOnly: true, topic: 'number', moves: ['power', 'multiply-signed'], make(r) {
    const [A, b, t] = pick(r, EXPS.filter((e) => e[2] === 2));
    return { text: `Simplify ${powText(A, b, t)}`, solution: expLines(A, b, t), sample: [`${dec(A * b)}${{ 2: '²', 3: '³', 4: '⁴', 5: '⁵' }[t]}`, dec(Math.pow(A * b, t))], mistake: 'order-of-operations' };
  } },
  { name: 'savings after years', level: 1, topic: 'word', word: true, moves: ['substitute', 'power'], make(r) {
    const [A, b, t] = pick(r, EXPS.filter((e) => e[1] > 1 && e[1] < 2));
    return numStory('Savings after some years', 'Ahorros después de unos años', `An account starts with $${A} and grows by the factor ${dec(b)} each year: y = ${A}(${dec(b)})^t. How much is in it after ${t} years?`, `Una cuenta empieza con $${A} y crece por el factor ${dec(b)} cada año: y = ${A}(${dec(b)})^t. ¿Cuánto hay después de ${t} años?`, `Evaluate ${A}(${dec(b)})^t for t = ${t}`, [powText(A, b, t)].concat(expLines(A, b, t)), [powText(A, b, t), `${A}(${dec(b * t)})`, dec(A * b * t)], 'add-vs-multiply');
  } },
  { name: 'value drops', level: 2, topic: 'word', word: true, moves: ['substitute', 'power'], make(r) {
    const [A, b, t] = pick(r, EXPS.filter((e) => e[1] < 1));
    return numStory('A phone loses value', 'Un teléfono pierde valor', `A phone worth $${A} keeps ${dec(b)} of its value each year: y = ${A}(${dec(b)})^t. What is it worth after ${t} years?`, `Un teléfono que vale $${A} conserva ${dec(b)} de su valor cada año: y = ${A}(${dec(b)})^t. ¿Cuánto vale después de ${t} años?`, `Evaluate ${A}(${dec(b)})^t for t = ${t}`, [powText(A, b, t)].concat(expLines(A, b, t)), [powText(A, b, t), `${dec(A * b)}${{ 2: '²', 3: '³' }[t]}`, dec(Math.pow(A * b, t))], 'order-of-operations');
  } },
  { name: 'cells double', level: 3, topic: 'word', word: true, moves: ['substitute', 'power'], make(r) {
    const [A, b, t] = pick(r, EXPS.filter((e) => e[1] >= 2));
    return numStory('Cells that multiply', 'Células que se multiplican', `A dish starts with ${A} cells, and the number is multiplied by ${b} every hour: y = ${A}(${b})^h. How many cells are there after ${t} hours?`, `Un plato empieza con ${A} células, y el número se multiplica por ${b} cada hora: y = ${A}(${b})^h. ¿Cuántas células hay después de ${t} horas?`, `Evaluate ${A}(${b})^h for h = ${t}`, [powText(A, b, t)].concat(expLines(A, b, t)), [powText(A, b, t), `${A}(${b * t})`, dec(A * b * t)], 'add-vs-multiply');
  } }
];

// the Spanish plural of a unit: "mes" is "meses", the others add an s (hora, día, año, semana)
const pluralEs = (u) => (/[aeiouáéíóú]$/.test(u) ? u + 's' : u + 'es');
const EXPW = [[100, 2, 5, 'h', 'doubles', 'se duplica', 'hour', 'hora'], [5, 3, 4, 'd', 'triples', 'se triplica', 'day', 'día'], [640, 0.5, 3, 't', 'halves', 'se reduce a la mitad', 'year', 'año'], [2000, 1.1, 2, 't', 'grows by 10%', 'crece un 10%', 'year', 'año'], [50, 2, 4, 'w', 'doubles', 'se duplica', 'week', 'semana'], [20, 3, 3, 'd', 'triples', 'se triplica', 'day', 'día'], [1000, 0.5, 4, 'h', 'halves', 'se reduce a la mitad', 'hour', 'hora'], [400, 1.5, 2, 't', 'grows by 50%', 'crece un 50%', 'year', 'año'], [3, 4, 3, 'm', 'is multiplied by 4', 'se multiplica por 4', 'month', 'mes'], [800, 0.9, 2, 't', 'loses 10%', 'pierde un 10%', 'year', 'año']];
const expEq = (A, b, v, V) => `${A}(${dec(b)})^${v} = ${dec(V)}`;
// one of the exponential shapes with its starting amount scaled by 1 to 9 (the answer stays exact)
const expPick = (r, list) => { const e = pick(r, list).slice(), k = ri(r, 1, 9); e[0] = e[0] * k; return e; };
T['exp-write-context'] = [
  { name: 'write and solve', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const [A, b, t, v, verb, verbEs, unit, unitEs] = expPick(r, EXPW.filter((e) => e[1] >= 2)), V = A * Math.pow(b, t);
    return Object.assign(story('Write the exponential equation', 'Escribe la ecuación exponencial', `A count starts at ${A} and ${verb} every ${unit}. Let ${v} be the number of ${unit}s. Write an equation for when the count is ${V}, and solve it.`, `Una cantidad empieza en ${A} y ${verbEs} cada ${unitEs}. Sea ${v} el número de ${pluralEs(unitEs)}. Escribe una ecuación para cuando la cantidad es ${V}, y resuélvela.`, `Solve ${expEq(A, b, v, V)}`),
      { solution: [expEq(A, b, v, V), `${b}^${v} = ${V / A}`, `${v} = ${t}`], sample: [`${A} + ${b}${v} = ${V}`], mistake: 'add-vs-multiply' });
  } },
  { name: 'percent growth', level: 2, topic: 'word', word: true, moves: ['write-equation', 'percent-decimal', 'undo-mult-div'], make(r) {
    const [A, b, t, v, verb, verbEs, unit, unitEs] = expPick(r, EXPW.filter((e) => e[1] > 1 && e[1] < 2)), V = Math.round(A * Math.pow(b, t) * 100) / 100;
    return Object.assign(story('Percent growth', 'Crecimiento en porcentaje', `A town starts at ${A} people and ${verb} every ${unit}. Let ${v} be the number of ${unit}s. Write an equation for when it reaches ${V}, and solve it.`, `Un pueblo empieza con ${A} personas y ${verbEs} cada ${unitEs}. Sea ${v} el número de ${pluralEs(unitEs)}. Escribe una ecuación para cuando llega a ${V}, y resuélvela.`, `Solve ${expEq(A, b, v, V)}`),
      { solution: [expEq(A, b, v, V), `${dec(b)}^${v} = ${dec(V / A)}`, `${v} = ${t}`], sample: [`${A}(${dec(b - 1)})^${v} = ${V}`], mistake: 'growth-factor-rate' });
  } },
  { name: 'decay', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const [A, b, t, v, verb, verbEs, unit, unitEs] = expPick(r, EXPW.filter((e) => e[1] < 1)), V = A * Math.pow(b, t);
    return Object.assign(story('Decay', 'Decrecimiento', `An amount starts at ${A} and ${verb} every ${unit}. Let ${v} be the number of ${unit}s. Write an equation for when it is ${dec(V)}, and solve it.`, `Una cantidad empieza en ${A} y ${verbEs} cada ${unitEs}. Sea ${v} el número de ${pluralEs(unitEs)}. Escribe una ecuación para cuando es ${dec(V)}, y resuélvela.`, `Solve ${expEq(A, b, v, V)}`),
      { solution: [expEq(A, b, v, V), `${dec(b)}^${v} = ${dec(V / A)}`, `${v} = ${t}`], sample: [`${A} ${M} ${dec(A * (1 - b))}${v} = ${dec(V)}`], mistake: 'word-setup' });
  } },
  { name: 'start and factor swapped', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const [A, b, t, v, verb, verbEs, unit, unitEs] = expPick(r, EXPW.filter((e) => e[1] >= 2 && e[0] !== e[1])), V = A * Math.pow(b, t);
    return Object.assign(story('Start and factor', 'Inicio y factor', `A number of visitors starts at ${A} and ${verb} every ${unit}. Let ${v} be the number of ${unit}s. Write an equation for when there are ${V}, and solve it.`, `Un número de visitantes empieza en ${A} y ${verbEs} cada ${unitEs}. Sea ${v} el número de ${pluralEs(unitEs)}. Escribe una ecuación para cuando hay ${V}, y resuélvela.`, `Solve ${expEq(A, b, v, V)}`),
      { solution: [expEq(A, b, v, V), `${b}^${v} = ${V / A}`, `${v} = ${t}`], sample: [`${b}(${A})^${v} = ${V}`], mistake: 'rate-start-swap' });
  } },
  { name: 'tripling', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const A = pick(r, [2, 4, 7, 10]), t = ri(r, 2, 4), V = A * Math.pow(3, t);
    return Object.assign(story('Tripling', 'Triplicar', `A rumor starts with ${A} people and triples every day. Let d be the number of days. Write an equation for when ${V} people know, and solve it.`, `Un rumor empieza con ${A} personas y se triplica cada día. Sea d el número de días. Escribe una ecuación para cuando ${V} personas lo saben, y resuélvela.`, `Solve ${A}(3)^d = ${V}`),
      { solution: [`${A}(3)^d = ${V}`, `3^d = ${V / A}`, `d = ${t}`], sample: [`${A} + 3d = ${V}`], mistake: 'add-vs-multiply' });
  } },
  { name: 'halving', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const t = ri(r, 2, 5), V = pick(r, [5, 10, 25]), A = V * Math.pow(2, t);
    return Object.assign(story('Halving', 'A la mitad', `A dose starts at ${A} milligrams and halves every hour. Let h be the number of hours. Write an equation for when ${V} milligrams are left, and solve it.`, `Una dosis empieza en ${A} miligramos y se reduce a la mitad cada hora. Sea h el número de horas. Escribe una ecuación para cuando quedan ${V} miligramos, y resuélvela.`, `Solve ${A}(0.5)^h = ${V}`),
      { solution: [`${A}(0.5)^h = ${V}`, `0.5^h = ${dec(V / A)}`, `h = ${t}`], sample: [`${A}(2)^h = ${V}`], mistake: 'growth-factor-rate' });
  } }
];

T['exp-solve-table-graph'] = [
  { name: 'exact solve', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const [A, b, t, v, verb, verbEs, unit, unitEs] = expPick(r, EXPW.filter((e) => e[1] >= 2)), V = A * Math.pow(b, t);
    return Object.assign(story('When does it reach the goal', 'Cuándo llega a la meta', `A count is modeled by y = ${A}(${b})^${v}, where ${v} is the number of ${unit}s. After how many ${unit}s is the count ${V}? Write the equation and solve it.`, `Una cantidad sigue y = ${A}(${b})^${v}, donde ${v} es el número de ${pluralEs(unitEs)}. ¿Después de cuántos ${pluralEs(unitEs)} la cantidad es ${V}? Escribe la ecuación y resuélvela.`, `Solve ${expEq(A, b, v, V)}`),
      { solution: [expEq(A, b, v, V), `${b}^${v} = ${V / A}`, `${v} = ${t}`], sample: [expEq(A, b, v, V), `${b}^${v} = ${V - A}`], mistake: 'word-setup' });
  } },
  { name: 'growth factor near 1', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const [A, b, t, v, verb, verbEs, unit, unitEs] = expPick(r, EXPW.filter((e) => e[1] > 1 && e[1] < 2)), V = Math.round(A * Math.pow(b, t) * 100) / 100;
    return Object.assign(story('Reaching a target', 'Alcanzar un objetivo', `A population is modeled by y = ${A}(${dec(b)})^${v}, where ${v} is the number of ${unit}s. When is it ${V}? Write the equation and solve it.`, `Una población sigue y = ${A}(${dec(b)})^${v}, donde ${v} es el número de ${pluralEs(unitEs)}. ¿Cuándo es ${V}? Escribe la ecuación y resuélvela.`, `Solve ${expEq(A, b, v, V)}`),
      { solution: [expEq(A, b, v, V), `${dec(b)}^${v} = ${dec(V / A)}`, `${v} = ${t}`], sample: [`${A}(${dec(b - 1)})^${v} = ${V}`], mistake: 'growth-factor-rate' });
  } },
  { name: 'decay to a level', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const [A, b, t, v, verb, verbEs, unit, unitEs] = expPick(r, EXPW.filter((e) => e[1] < 1)), V = A * Math.pow(b, t);
    return Object.assign(story('Down to a level', 'Bajar hasta un nivel', `An amount is modeled by y = ${A}(${dec(b)})^${v}, where ${v} is the number of ${unit}s. When is it ${dec(V)}? Write the equation and solve it.`, `Una cantidad sigue y = ${A}(${dec(b)})^${v}, donde ${v} es el número de ${pluralEs(unitEs)}. ¿Cuándo es ${dec(V)}? Escribe la ecuación y resuélvela.`, `Solve ${expEq(A, b, v, V)}`),
      { solution: [expEq(A, b, v, V), `${dec(b)}^${v} = ${dec(V / A)}`, `${v} = ${t}`], sample: [expEq(A, b, v, V), `${dec(b)}^${v} = ${dec(A / V)}`], mistake: 'word-setup' });
  } },
  { name: 'doubling goal', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const A = pick(r, [25, 50, 75, 125]), t = ri(r, 2, 5), V = A * Math.pow(2, t);
    return Object.assign(story('A doubling goal', 'Una meta que se duplica', `Followers are modeled by y = ${A}(2)^w, where w is the number of weeks. After how many weeks are there ${V} followers? Write the equation and solve it.`, `Los seguidores siguen y = ${A}(2)^w, donde w es el número de semanas. ¿Después de cuántas semanas hay ${V} seguidores? Escribe la ecuación y resuélvela.`, `Solve ${A}(2)^w = ${V}`),
      { solution: [`${A}(2)^w = ${V}`, `2^w = ${V / A}`, `w = ${t}`], sample: [`${A}(2)^w = ${V}`, `2^w = ${V - A}`], mistake: 'word-setup' });
  } },
  { name: 'tripling goal', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const A = pick(r, [2, 5, 6, 8]), t = ri(r, 2, 4), V = A * Math.pow(3, t);
    return Object.assign(story('A tripling goal', 'Una meta que se triplica', `Plants are modeled by y = ${A}(3)^m, where m is the number of months. When are there ${V} plants? Write the equation and solve it.`, `Las plantas siguen y = ${A}(3)^m, donde m es el número de meses. ¿Cuándo hay ${V} plantas? Escribe la ecuación y resuélvela.`, `Solve ${A}(3)^m = ${V}`),
      { solution: [`${A}(3)^m = ${V}`, `3^m = ${V / A}`, `m = ${t}`], sample: [`${A}(1/3)^m = ${V}`], mistake: 'growth-factor-rate' });
  } },
  { name: 'half-life', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'power'], make(r) {
    const t = ri(r, 2, 5), V = pick(r, [5, 10, 20]), A = V * Math.pow(2, t);
    return Object.assign(story('A half-life', 'Una vida media', `A sample is modeled by y = ${A}(0.5)^h, where h is the number of hours. When is ${V} grams left? Write the equation and solve it.`, `Una muestra sigue y = ${A}(0.5)^h, donde h es el número de horas. ¿Cuándo quedan ${V} gramos? Escribe la ecuación y resuélvela.`, `Solve ${A}(0.5)^h = ${V}`),
      { solution: [`${A}(0.5)^h = ${V}`, `0.5^h = ${dec(V / A)}`, `h = ${t}`], sample: [`${A}(0.5)^h = ${V}`, `0.5^h = ${dec(A / V)}`], mistake: 'word-setup' });
  } }
];

// ======================================================================= sequences
const seqList = (a, d, k) => Array.from({ length: k }, (_, i) => n(a + i * d)).join(', ');
const geoList = (a, q, k) => Array.from({ length: k }, (_, i) => n(a * Math.pow(q, i))).join(', ');
T['seq-identify-type'] = [
  { name: 'common difference', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['classify', 'add-signed'], make(r) {
    const a = ri(r, 1, 9), d = ri(r, 2, 9);
    return numStory('An arithmetic sequence', 'Una sucesión aritmética', `A sequence is ${seqList(a, d, 4)}, … Each term adds the same number. Find the common difference, the second term minus the first.`, `Una sucesión es ${seqList(a, d, 4)}, … Cada término suma el mismo número. Halla la diferencia común, el segundo término menos el primero.`, `Simplify ${a + d} ${M} ${a}`, [n(d)], [n(-d)], 'sign-slip');
  } },
  { name: 'common ratio', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['classify', 'simplify-number'], make(r) {
    const a = ri(r, 1, 6), q = pick(r, [2, 3, 4, 5]); if (a * q - a === q) return null;
    return numStory('A geometric sequence', 'Una sucesión geométrica', `A sequence is ${geoList(a, q, 4)}, … Each term is multiplied by the same number. Find the common ratio, the second term divided by the first.`, `Una sucesión es ${geoList(a, q, 4)}, … Cada término se multiplica por el mismo número. Halla la razón común, el segundo término entre el primero.`, `Simplify ${a * q}/${a}`, [n(q)], [n(a * q - a)], 'add-vs-multiply');
  } },
  { name: 'negative difference', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['classify', 'add-signed'], make(r) {
    const a = ri(r, 20, 50), d = -ri(r, 2, 9);
    return numStory('A sequence going down', 'Una sucesión que baja', `A sequence is ${seqList(a, d, 4)}, … Is it arithmetic or geometric? Find the common difference, the second term minus the first.`, `Una sucesión es ${seqList(a, d, 4)}, … ¿Es aritmética o geométrica? Halla la diferencia común, el segundo término menos el primero.`, `Simplify ${a + d} ${M} ${a}`, [n(d)], [n(-d)], 'sign-slip');
  } },
  { name: 'difference plain', level: 1, warmOnly: true, topic: 'number', moves: ['add-signed'], make(r) {
    const a = ri(r, 1, 9), d = ri(r, 2, 9);
    return { text: `Simplify ${a + d} ${M} ${a}`, solution: [n(d)], sample: [n(-d)], mistake: 'sign-slip' };
  } },
  { name: 'ratio plain', level: 2, warmOnly: true, topic: 'number', moves: ['simplify-number'], make(r) {
    const a = ri(r, 2, 6), q = pick(r, [2, 3, 4, 5]); if (a * q - a === q) return null;
    return { text: `Simplify ${a * q}/${a}`, solution: [n(q)], sample: [n(a * q - a)], mistake: 'add-vs-multiply' };
  } },
  { name: 'fraction ratio', level: 3, warmOnly: true, topic: 'number', moves: ['simplify-number'], make(r) {
    const a = pick(r, [16, 32, 48, 64, 80]), q = pick(r, [2, 4]);
    return { text: `Simplify ${a / q}/${a}`, solution: [`1/${q}`], sample: [n(a / q - a)], mistake: 'add-vs-multiply' };
  } }
];

T['seq-arith-term'] = [
  { name: 'nth term', level: 1, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 9), d = ri(r, 2, 7), k = ri(r, 6, 15);
    return numStory('A term of a sequence', 'Un término de una sucesión', `A sequence has a₁ = ${a} and common difference ${d}, so the nth term is ${a} + (n ${M} 1)(${d}). Find the ${k}th term.`, `Una sucesión tiene a₁ = ${a} y diferencia común ${d}, así que el término n es ${a} + (n ${M} 1)(${d}). Halla el término ${k}.`, `Simplify ${a} + (${k} ${M} 1)(${d})`, [`${a} + ${k - 1}(${d})`, `${a} + ${(k - 1) * d}`, n(a + (k - 1) * d)], [`${a} + ${k}(${d})`, n(a + k * d)], 'arithmetic');
  } },
  { name: 'negative difference', level: 2, topic: 'word', word: true, moves: ['substitute', 'multiply-signed', 'add-signed'], make(r) {
    const a = ri(r, 30, 80), d = -ri(r, 2, 6), k = ri(r, 5, 12), v = a + (k - 1) * d; if ([a, k, 1, -1, d, -d, k - 1].includes(v)) return null;   // the answer is never a number the picture labels
    return numStory('A term going down', 'Un término que baja', `A sequence has a₁ = ${a} and common difference ${n(d)}, so the nth term is ${a} + (n ${M} 1)(${n(d)}). Find the ${k}th term.`, `Una sucesión tiene a₁ = ${a} y diferencia común ${n(d)}, así que el término n es ${a} + (n ${M} 1)(${n(d)}). Halla el término ${k}.`, `Simplify ${a} + (${k} ${M} 1)(${n(d)})`, [`${a} + ${k - 1}(${n(d)})`, `${a} ${M} ${-(k - 1) * d}`, n(a + (k - 1) * d)], [`${a} + ${k - 1}(${n(d)})`, `${a} + ${-(k - 1) * d}`, n(a - (k - 1) * d)], 'sign-slip');
  } },
  { name: 'from the list', level: 3, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 2, 9), d = ri(r, 3, 8), k = ri(r, 10, 20);
    return numStory('Far along the list', 'Lejos en la lista', `A sequence starts ${seqList(a, d, 4)}, … Its nth term is ${a} + (n ${M} 1)(${d}). Find the ${k}th term.`, `Una sucesión empieza ${seqList(a, d, 4)}, … Su término n es ${a} + (n ${M} 1)(${d}). Halla el término ${k}.`, `Simplify ${a} + (${k} ${M} 1)(${d})`, [`${a} + ${k - 1}(${d})`, `${a} + ${(k - 1) * d}`, n(a + (k - 1) * d)], [`${a + k - 1}(${d})`, n((a + k - 1) * d)], 'order-of-operations');
  } },
  { name: 'evaluate the formula', level: 1, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 9), d = ri(r, 2, 7), k = ri(r, 5, 14);
    return { text: `Evaluate ${a} + (n ${M} 1)(${d}) for n = ${k}`, solution: [`${a} + (${k} ${M} 1)(${d})`, `${a} + ${k - 1}(${d})`, `${a} + ${(k - 1) * d}`, n(a + (k - 1) * d)], sample: [`${a} + (${k} ${M} 1)(${d})`, `${a} + ${k}(${d})`, n(a + k * d)], mistake: 'arithmetic' };
  } },
  { name: 'formula going down', level: 2, topic: 'expression', moves: ['substitute', 'multiply-signed', 'add-signed'], make(r) {
    const a = ri(r, 30, 80), d = -ri(r, 2, 6), k = ri(r, 5, 12), v = a + (k - 1) * d; if ([a, k, 1, -1, d, -d, k - 1].includes(v)) return null;
    return { text: `Evaluate ${a} + (n ${M} 1)(${n(d)}) for n = ${k}`, solution: [`${a} + (${k} ${M} 1)(${n(d)})`, `${a} + ${k - 1}(${n(d)})`, `${a} ${M} ${-(k - 1) * d}`, n(a + (k - 1) * d)], sample: [`${a} + (${k} ${M} 1)(${n(d)})`, `${a} + ${k - 1}(${n(d)})`, `${a} + ${-(k - 1) * d}`, n(a - (k - 1) * d)], mistake: 'sign-slip' };
  } },
  { name: 'simplified formula', level: 3, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const d = ri(r, 2, 8), c = nz(r, -9, 9), k = ri(r, 8, 20); if ([d, k, c, d * k, 1, -1].includes(d * k + c)) return null;
    return { text: `Evaluate ${lin(d, c, 'n')} for n = ${k}`, solution: [`${d}(${k}) ${c > 0 ? '+ ' + c : M + ' ' + (-c)}`, `${d * k} ${c > 0 ? '+ ' + c : M + ' ' + (-c)}`, n(d * k + c)], sample: [`${d}(${k}) ${c > 0 ? '+ ' + c : M + ' ' + (-c)}`, `${d * k} ${c > 0 ? M + ' ' + c : '+ ' + (-c)}`, n(d * k - c)], mistake: 'sign-slip' };
  } }
];

T['seq-arith-write'] = [
  { name: 'formula from the list', level: 1, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 2, 9), d = ri(r, 2, 8); if (a === d) return null;
    return Object.assign(story('A formula for the nth term', 'Una fórmula para el término n', `A sequence is ${seqList(a, d, 4)}, … Write a formula for the nth term, starting from ${a} + (n ${M} 1)(${d}), and simplify it.`, `Una sucesión es ${seqList(a, d, 4)}, … Escribe una fórmula para el término n, empezando por ${a} + (n ${M} 1)(${d}), y simplifícala.`, `Simplify ${a} + (n ${M} 1)(${d})`),
      { solution: [`${a} + (n ${M} 1)(${d})`, `${a} + ${d}n ${M} ${d}`, lin(d, a - d, 'n')], sample: [`${a} + ${d}n`], mistake: 'word-setup' });
  } },
  { name: 'going down', level: 2, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 20, 60), d = -ri(r, 2, 9);
    return Object.assign(story('A formula going down', 'Una fórmula que baja', `A sequence is ${seqList(a, d, 4)}, … Write a formula for the nth term, starting from ${a} + (n ${M} 1)(${n(d)}), and simplify it.`, `Una sucesión es ${seqList(a, d, 4)}, … Escribe una fórmula para el término n, empezando por ${a} + (n ${M} 1)(${n(d)}), y simplifícala.`, `Simplify ${a} + (n ${M} 1)(${n(d)})`),
      { solution: [`${a} + (n ${M} 1)(${n(d)})`, `${a} ${M} ${-d}n + ${-d}`, lin(d, a - d, 'n')], sample: [`${a} + (n ${M} 1)(${n(d)})`, `${a} ${M} ${-d}n ${M} ${-d}`, lin(d, a + d, 'n')], mistake: 'distribute-negative' });
  } },
  { name: 'seats in rows', level: 3, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 10, 20), d = ri(r, 2, 4);
    return Object.assign(story('Seats in rows', 'Asientos en filas', `A theater's first row has ${a} seats and each row has ${d} more than the row before. Write a formula for the seats in row n, starting from ${a} + (n ${M} 1)(${d}), and simplify it.`, `La primera fila de un teatro tiene ${a} asientos y cada fila tiene ${d} más que la fila de delante. Escribe una fórmula para los asientos de la fila n, empezando por ${a} + (n ${M} 1)(${d}), y simplifícala.`, `Simplify ${a} + (n ${M} 1)(${d})`),
      { solution: [`${a} + (n ${M} 1)(${d})`, `${a} + ${d}n ${M} ${d}`, lin(d, a - d, 'n')], sample: [`${a} + (n ${M} 1)(${d})`, `${a} + ${d}n ${M} 1`], mistake: 'distribute-partial' });
  } },
  { name: 'two terms given', level: 2, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 1, 9), d = ri(r, 3, 9); if (a === d) return null;
    return Object.assign(story('Two terms given', 'Dos términos dados', `In an arithmetic sequence a₁ = ${a} and a₂ = ${a + d}. Write a formula for the nth term, starting from ${a} + (n ${M} 1)(${d}), and simplify it.`, `En una sucesión aritmética a₁ = ${a} y a₂ = ${a + d}. Escribe una fórmula para el término n, empezando por ${a} + (n ${M} 1)(${d}), y simplifícala.`, `Simplify ${a} + (n ${M} 1)(${d})`),
      { solution: [`${a} + (n ${M} 1)(${d})`, `${a} + ${d}n ${M} ${d}`, lin(d, a - d, 'n')], sample: [`${d} + (n ${M} 1)(${a})`], mistake: 'rate-start-swap' });
  } },
  { name: 'savings', level: 1, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'combine-like-terms'], make(r) {
    const a = pick(r, [10, 15, 20, 25]), d = pick(r, [3, 4, 6, 7]);
    return Object.assign(story('Savings by week', 'Ahorros por semana', `Jo has $${a} after week 1 and adds $${d} every week. Write a formula for the amount after week n, starting from ${a} + (n ${M} 1)(${d}), and simplify it.`, `Jo tiene $${a} después de la semana 1 y agrega $${d} cada semana. Escribe una fórmula para la cantidad después de la semana n, empezando por ${a} + (n ${M} 1)(${d}), y simplifícala.`, `Simplify ${a} + (n ${M} 1)(${d})`),
      { solution: [`${a} + (n ${M} 1)(${d})`, `${a} + ${d}n ${M} ${d}`, lin(d, a - d, 'n')], sample: [`${a} + ${d}n`], mistake: 'word-setup' });
  } },
  { name: 'stacking cups', level: 3, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 5, 12), d = ri(r, 2, 3);
    return Object.assign(story('A stack of cups', 'Una pila de vasos', `One cup is ${a} cm tall, and each cup added to the stack adds ${d} cm. Write a formula for the height of n cups, starting from ${a} + (n ${M} 1)(${d}), and simplify it.`, `Un vaso mide ${a} cm, y cada vaso que se agrega a la pila suma ${d} cm. Escribe una fórmula para la altura de n vasos, empezando por ${a} + (n ${M} 1)(${d}), y simplifícala.`, `Simplify ${a} + (n ${M} 1)(${d})`),
      { solution: [`${a} + (n ${M} 1)(${d})`, `${a} + ${d}n ${M} ${d}`, lin(d, a - d, 'n')], sample: [`${a} + (n ${M} 1)(${d})`, `${a} + ${d}n ${M} ${d}`, `${a + d}n ${M} ${d}`], mistake: 'combine-unlike' });
  } }
];

T['seq-arith-find-n'] = [
  { name: 'which term', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'undo-add-sub', 'undo-mult-div', 'undo-add-sub'], make(r) {
    const a = ri(r, 1, 9), d = ri(r, 2, 7), k = ri(r, 6, 15), v = a + (k - 1) * d;
    return Object.assign(story('Which term is it', 'Qué término es', `A sequence has a₁ = ${a} and common difference ${d}, so the nth term is ${a} + ${d}(n ${M} 1). Which term equals ${v}? Write an equation and solve for n.`, `Una sucesión tiene a₁ = ${a} y diferencia común ${d}, así que el término n es ${a} + ${d}(n ${M} 1). ¿Qué término es igual a ${v}? Escribe una ecuación y despeja n.`, `Solve ${a} + ${d}(n ${M} 1) = ${v}`),
      { solution: [`${a} + ${d}(n ${M} 1) = ${v}`, `${d}(n ${M} 1) = ${v - a}`, `n ${M} 1 = ${k - 1}`, `n = ${k}`], sample: [`${a} + ${d}n = ${v}`], mistake: 'word-setup' });
  } },
  { name: 'distribute first', level: 2, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 9), d = ri(r, 3, 8), k = ri(r, 5, 14), v = a + (k - 1) * d;
    return Object.assign(story('Term number by distributing', 'Número de término al distribuir', `The nth term of a sequence is ${a} + ${d}(n ${M} 1). Which term equals ${v}? Write an equation and solve for n.`, `El término n de una sucesión es ${a} + ${d}(n ${M} 1). ¿Qué término es igual a ${v}? Escribe una ecuación y despeja n.`, `Solve ${a} + ${d}(n ${M} 1) = ${v}`),
      { solution: [`${a} + ${d}(n ${M} 1) = ${v}`, `${a} + ${d}n ${M} ${d} = ${v}`, `${d}n ${M} ${n(d - a)} = ${v}`.replace(M + ' ' + M, '+ ').replace(/ − 0 /, ' '), `${d}n = ${v - a + d}`, `n = ${k}`], sample: [`${a} + ${d}(n ${M} 1) = ${v}`, `${a} + ${d}n ${M} 1 = ${v}`], mistake: 'distribute-partial' });
  } },
  { name: 'going down', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'undo-add-sub', 'undo-mult-div', 'undo-add-sub'], make(r) {
    const a = ri(r, 40, 90), d = -ri(r, 2, 6), k = ri(r, 5, 12), v = a + (k - 1) * d; if (v <= 0) return null;
    return Object.assign(story('A countdown', 'Una cuenta regresiva', `A sequence has a₁ = ${a} and common difference ${n(d)}, so the nth term is ${a} ${M} ${-d}(n ${M} 1). Which term equals ${v}? Write an equation and solve for n.`, `Una sucesión tiene a₁ = ${a} y diferencia común ${n(d)}, así que el término n es ${a} ${M} ${-d}(n ${M} 1). ¿Qué término es igual a ${v}? Escribe una ecuación y despeja n.`, `Solve ${a} ${M} ${-d}(n ${M} 1) = ${v}`),
      { solution: [`${a} ${M} ${-d}(n ${M} 1) = ${v}`, `${M}${-d}(n ${M} 1) = ${n(v - a)}`, `n ${M} 1 = ${k - 1}`, `n = ${k}`], sample: [`${a} ${M} ${-d}(n ${M} 1) = ${v}`, `${M}${-d}(n ${M} 1) = ${n(v - a)}`, `n ${M} 1 = ${n(1 - k)}`, `n = ${n(2 - k)}`], mistake: 'sign-slip' });
  } },
  { name: 'rows of seats', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'undo-add-sub', 'undo-mult-div', 'undo-add-sub'], make(r) {
    const a = ri(r, 10, 20), d = ri(r, 2, 4), k = ri(r, 5, 15), v = a + (k - 1) * d;
    return Object.assign(story('Which row', 'Qué fila', `Row 1 of a theater has ${a} seats and each row has ${d} more than the one before: row n has ${a} + ${d}(n ${M} 1) seats. Which row has ${v} seats? Write an equation and solve for n.`, `La fila 1 de un teatro tiene ${a} asientos y cada fila tiene ${d} más que la fila de delante: la fila n tiene ${a} + ${d}(n ${M} 1) asientos. ¿Qué fila tiene ${v} asientos? Escribe una ecuación y despeja n.`, `Solve ${a} + ${d}(n ${M} 1) = ${v}`),
      { solution: [`${a} + ${d}(n ${M} 1) = ${v}`, `${d}(n ${M} 1) = ${v - a}`, `n ${M} 1 = ${k - 1}`, `n = ${k}`], sample: [`${a} + ${d}(n ${M} 1) = ${v}`, `${d}(n ${M} 1) = ${v - a}`, `n ${M} 1 = ${v - a - d}`], mistake: 'inverse-operation' });
  } },
  { name: 'savings goal', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'undo-add-sub', 'undo-mult-div', 'undo-add-sub'], make(r) {
    const a = pick(r, [10, 15, 20]), d = pick(r, [5, 6, 8]), k = ri(r, 6, 14), v = a + (k - 1) * d;
    return Object.assign(story('Reaching a savings goal', 'Llegar a una meta de ahorro', `Jo has $${a} after week 1 and adds $${d} each week, so after week n Jo has ${a} + ${d}(n ${M} 1) dollars. After which week does Jo have $${v}? Write an equation and solve for n.`, `Jo tiene $${a} después de la semana 1 y agrega $${d} cada semana, así que después de la semana n tiene ${a} + ${d}(n ${M} 1) dólares. ¿Después de qué semana tiene $${v}? Escribe una ecuación y despeja n.`, `Solve ${a} + ${d}(n ${M} 1) = ${v}`),
      { solution: [`${a} + ${d}(n ${M} 1) = ${v}`, `${d}(n ${M} 1) = ${v - a}`, `n ${M} 1 = ${k - 1}`, `n = ${k}`], sample: [`${a} + ${d}(n ${M} 1) = ${v}`, `${d}(n ${M} 1) = ${v + a}`], mistake: 'move-term-sign' });
  } },
  { name: 'stack height', level: 3, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'undo-add-sub', 'undo-mult-div'], steps: ['write-equation', 'distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 6, 12), d = ri(r, 2, 3), k = ri(r, 5, 15), v = a + (k - 1) * d;
    return Object.assign(story('How many cups', 'Cuántos vasos', `One cup is ${a} cm tall and each added cup adds ${d} cm, so n cups are ${a} + ${d}(n ${M} 1) cm tall. How many cups make a stack ${v} cm tall? Write an equation and solve for n.`, `Un vaso mide ${a} cm y cada vaso agregado suma ${d} cm, así que n vasos miden ${a} + ${d}(n ${M} 1) cm. ¿Cuántos vasos hacen una pila de ${v} cm? Escribe una ecuación y despeja n.`, `Solve ${a} + ${d}(n ${M} 1) = ${v}`),
      { solution: [`${a} + ${d}(n ${M} 1) = ${v}`, `${a} + ${d}n ${M} ${d} = ${v}`, `${d}n + ${a - d} = ${v}`, `${d}n = ${v - a + d}`, `n = ${k}`], sample: [`${a} + ${d}(n ${M} 1) = ${v}`, `${a} + ${d}n ${M} ${d} = ${v}`, `${d}n + ${a - d} = ${v}`, `${d}n = ${v + a - d}`], mistake: 'move-term-sign' });
  } }
];

T['seq-geom-term'] = [
  { name: 'nth term', level: 1, topic: 'word', word: true, moves: ['substitute', 'power'], make(r) {
    const a = ri(r, 2, 6), q = pick(r, [2, 3]), k = ri(r, 4, 6), p = Math.pow(q, k - 1);
    return numStory('A term of a geometric sequence', 'Un término de una sucesión geométrica', `A sequence has a₁ = ${a} and common ratio ${q}, so the nth term is ${a}(${q})^(n ${M} 1). Find the ${k}th term.`, `Una sucesión tiene a₁ = ${a} y razón común ${q}, así que el término n es ${a}(${q})^(n ${M} 1). Halla el término ${k}.`, `Simplify ${a}(${q})^(${k} ${M} 1)`, [`${a}(${q})${{ 3: '³', 4: '⁴', 5: '⁵' }[k - 1]}`, `${a}(${p})`, n(a * p)], [`${a}(${q})${{ 4: '⁴', 5: '⁵', 6: '⁶' }[k]}`, n(a * p * q)], 'arithmetic');
  } },
  { name: 'ratio one half', level: 2, topic: 'word', word: true, moves: ['substitute', 'power'], make(r) {
    const k = ri(r, 3, 5), a = pick(r, [64, 96, 160, 320]), p = Math.pow(2, k - 1);
    return numStory('A sequence that halves', 'Una sucesión que se reduce a la mitad', `A sequence has a₁ = ${a} and common ratio 0.5, so the nth term is ${a}(0.5)^(n ${M} 1). Find the ${k}th term.`, `Una sucesión tiene a₁ = ${a} y razón común 0.5, así que el término n es ${a}(0.5)^(n ${M} 1). Halla el término ${k}.`, `Simplify ${a}(0.5)^(${k} ${M} 1)`, [`${a}(0.5)${{ 2: '²', 3: '³', 4: '⁴' }[k - 1]}`, `${a}(${dec(1 / p)})`, dec(a / p)], [`${a}(0.5)${{ 2: '²', 3: '³', 4: '⁴' }[k - 1]}`, `${a}(${dec(0.5 * (k - 1))})`, dec(a * 0.5 * (k - 1))], 'add-vs-multiply');
  } },
  { name: 'negative ratio', level: 3, topic: 'word', word: true, moves: ['substitute', 'power', 'multiply-signed'], make(r) {
    const a = ri(r, 2, 5), k = ri(r, 3, 5), p = Math.pow(-2, k - 1);
    return numStory('A sequence that flips sign', 'Una sucesión que cambia de signo', `A sequence has a₁ = ${a} and common ratio ${M}2, so the nth term is ${a}(${M}2)^(n ${M} 1). Find the ${k}th term.`, `Una sucesión tiene a₁ = ${a} y razón común ${M}2, así que el término n es ${a}(${M}2)^(n ${M} 1). Halla el término ${k}.`, `Simplify ${a}(${M}2)^(${k} ${M} 1)`, [`${a}(${M}2)${{ 2: '²', 3: '³', 4: '⁴' }[k - 1]}`, `${a}(${n(p)})`, n(a * p)], [`${a}(${M}2)${{ 2: '²', 3: '³', 4: '⁴' }[k - 1]}`, `${a}(${n(-p)})`, n(-a * p)], 'sign-slip');
  } },
  { name: 'evaluate the formula', level: 1, topic: 'expression', moves: ['substitute', 'power'], make(r) {
    const a = ri(r, 2, 6), q = pick(r, [2, 3]), k = ri(r, 4, 6), p = Math.pow(q, k - 1);
    return { text: `Evaluate ${a}(${q})^(n ${M} 1) for n = ${k}`, solution: [`${a}(${q})^(${k} ${M} 1)`, `${a}(${q})${{ 3: '³', 4: '⁴', 5: '⁵' }[k - 1]}`, `${a}(${p})`, n(a * p)], sample: [`${a}(${q})^(${k} ${M} 1)`, `${a}(${q})${{ 4: '⁴', 5: '⁵', 6: '⁶' }[k]}`, n(a * p * q)], mistake: 'arithmetic' };
  } },
  { name: 'formula with 0.5', level: 2, topic: 'expression', moves: ['substitute', 'power'], make(r) {
    const k = ri(r, 3, 5), a = pick(r, [64, 96, 160, 320]), p = Math.pow(2, k - 1);
    return { text: `Evaluate ${a}(0.5)^(n ${M} 1) for n = ${k}`, solution: [`${a}(0.5)^(${k} ${M} 1)`, `${a}(0.5)${{ 2: '²', 3: '³', 4: '⁴' }[k - 1]}`, `${a}(${dec(1 / p)})`, dec(a / p)], sample: [`${a}(0.5)^(${k} ${M} 1)`, `${a}(0.5)${{ 2: '²', 3: '³', 4: '⁴' }[k - 1]}`, `${a}(${dec(0.5 * (k - 1))})`, dec(a * 0.5 * (k - 1))], mistake: 'add-vs-multiply' };
  } },
  { name: 'formula with −2', level: 3, topic: 'expression', moves: ['substitute', 'power', 'multiply-signed'], make(r) {
    const a = ri(r, 2, 5), k = ri(r, 3, 5), p = Math.pow(-2, k - 1);
    return { text: `Evaluate ${a}(${M}2)^(n ${M} 1) for n = ${k}`, solution: [`${a}(${M}2)^(${k} ${M} 1)`, `${a}(${M}2)${{ 2: '²', 3: '³', 4: '⁴' }[k - 1]}`, `${a}(${n(p)})`, n(a * p)], sample: [`${a}(${M}2)^(${k} ${M} 1)`, `${a}(${M}2)${{ 2: '²', 3: '³', 4: '⁴' }[k - 1]}`, `${a}(${n(-p)})`, n(-a * p)], mistake: 'sign-slip' };
  } }
];

// ======================================================================= linear functions
const slopeT = (x1, y1, x2, y2) => `Simplify (${n(y2)} ${M} ${y1 < 0 ? '(' + n(y1) + ')' : y1})/(${n(x2)} ${M} ${x1 < 0 ? '(' + n(x1) + ')' : x1})`;
const pt = (x, y) => `(${n(x)}, ${n(y)})`;
T['linf-slope-points'] = [
  { name: 'two points', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = ri(r, 0, 4), dx = ri(r, 1, 4), m = ri(r, 1, 5), y1 = ri(r, 0, 6), x2 = x1 + dx, y2 = y1 + m * dx;
    return numStory('Slope from two points', 'Pendiente a partir de dos puntos', `A line passes through ${pt(x1, y1)} and ${pt(x2, y2)}. Find its slope: the change in y over the change in x.`, `Una recta pasa por ${pt(x1, y1)} y ${pt(x2, y2)}. Halla su pendiente: el cambio en y entre el cambio en x.`, slopeT(x1, y1, x2, y2), [`${y2 - y1}/${dx}`, n(m)], [`${y2 - y1}/${n(-dx)}`, n(-m)], 'sign-slip');
  } },
  { name: 'negative slope', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = ri(r, 0, 3), dx = ri(r, 1, 4), m = -ri(r, 1, 4), y1 = ri(r, 8, 15), x2 = x1 + dx, y2 = y1 + m * dx;
    return numStory('A falling line', 'Una recta que baja', `A line passes through ${pt(x1, y1)} and ${pt(x2, y2)}. Find its slope: the change in y over the change in x.`, `Una recta pasa por ${pt(x1, y1)} y ${pt(x2, y2)}. Halla su pendiente: el cambio en y entre el cambio en x.`, slopeT(x1, y1, x2, y2), [`${n(y2 - y1)}/${dx}`, n(m)], [`${-(y2 - y1)}/${dx}`, n(-m)], 'sign-slip');
  } },
  { name: 'fraction slope with negatives', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = -ri(r, 1, 4), dx = pick(r, [2, 3, 4]), dy = pick(r, [1, 3, 5].filter((v) => v % dx)), y1 = -ri(r, 1, 5), x2 = x1 + dx, y2 = y1 + dy;
    return numStory('A slope that is a fraction', 'Una pendiente que es una fracción', `A line passes through ${pt(x1, y1)} and ${pt(x2, y2)}. Find its slope: the change in y over the change in x.`, `Una recta pasa por ${pt(x1, y1)} y ${pt(x2, y2)}. Halla su pendiente: el cambio en y entre el cambio en x.`, slopeT(x1, y1, x2, y2), [`${dy}/${dx}`], [`${dy - 2 * y1}/${dx}`], 'sign-slip');
  } },
  { name: 'from a table', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = ri(r, 1, 3), dx = ri(r, 1, 3), m = ri(r, 2, 6), y1 = ri(r, 1, 9), x2 = x1 + dx, y2 = y1 + m * dx;
    return numStory('Rate from a table', 'Tasa a partir de una tabla', `A table shows x = ${x1}, y = ${y1} and x = ${x2}, y = ${y2}. Find the rate of change: the change in y over the change in x.`, `Una tabla muestra x = ${x1}, y = ${y1} y x = ${x2}, y = ${y2}. Halla la tasa de cambio: el cambio en y entre el cambio en x.`, slopeT(x1, y1, x2, y2), [`${y2 - y1}/${dx}`, n(m)], [`${y2 - y1}/${x2}`], 'arithmetic');
  } },
  { name: 'slope plain', level: 2, warmOnly: true, topic: 'number', moves: ['simplify-number'], make(r) {
    const x1 = ri(r, 0, 4), dx = ri(r, 1, 4), m = nz(r, -5, 5), y1 = ri(r, 0, 9), x2 = x1 + dx, y2 = y1 + m * dx;
    return { text: slopeT(x1, y1, x2, y2).replace(/^Simplify /, 'Simplify '), solution: [`${n(y2 - y1)}/${dx}`, n(m)], sample: [`${n(y2 - y1)}/${dx}`, n(-m)], mistake: 'sign-slip' };
  } },
  { name: 'cost per mile', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = ri(r, 2, 5), dx = pick(r, [2, 4, 5]), m = pick(r, [1.5, 2.5, 0.5]), y1 = ri(r, 5, 12), x2 = x1 + dx, y2 = y1 + m * dx;
    return numStory('Cost per mile', 'Costo por milla', `A ride of ${x1} miles costs $${cash(y1)} and a ride of ${x2} miles costs $${cash(y2)}. Find the cost per mile: the change in cost over the change in miles.`, `Un viaje de ${x1} millas cuesta $${cash(y1)} y uno de ${x2} millas cuesta $${cash(y2)}. Halla el costo por milla: el cambio en costo entre el cambio en millas.`, `Simplify (${dec(y2)} ${M} ${dec(y1)})/(${x2} ${M} ${x1})`, [`${dec(y2 - y1)}/${dx}`, dec(m)], [`${dec(y2 - y1)}/${x2}`], 'arithmetic');
  } }
];

T['linf-horizontal-vertical'] = [
  { name: 'zero slope', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number', 'classify'], make(r) {
    const x1 = ri(r, 0, 4), x2 = x1 + ri(r, 1, 6), y = nz(r, -6, 6);
    return numStory('A flat line', 'Una recta plana', `A line passes through ${pt(x1, y)} and ${pt(x2, y)}. Find its slope: the change in y over the change in x. What kind of line is it?`, `Una recta pasa por ${pt(x1, y)} y ${pt(x2, y)}. Halla su pendiente: el cambio en y entre el cambio en x. ¿Qué tipo de recta es?`, slopeT(x1, y, x2, y), [`0/${x2 - x1}`, '0'], [`${x2 - x1}/${x2 - x1}`, '1'], 'arithmetic');
  } },
  { name: 'horizontal line value', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number', 'classify'], make(r) {
    const x1 = -ri(r, 1, 5), x2 = ri(r, 1, 5), y = nz(r, -8, 8);
    return numStory('A horizontal line', 'Una recta horizontal', `The points ${pt(x1, y)} and ${pt(x2, y)} are on a line. Find its slope: the change in y over the change in x. Which equation, y = ${n(y)} or x = ${n(y)}, is the line?`, `Los puntos ${pt(x1, y)} y ${pt(x2, y)} están en una recta. Halla su pendiente: el cambio en y entre el cambio en x. ¿Qué ecuación, y = ${n(y)} o x = ${n(y)}, es la recta?`, slopeT(x1, y, x2, y), [`0/${x2 - x1}`, '0'], [`${n(2 * y)}/${x2 - x1}`], 'sign-slip');
  } },
  { name: 'steady value', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number', 'classify'], make(r) {
    const x1 = ri(r, 1, 3), x2 = x1 + ri(r, 2, 6), y = pick(r, [20, 35, 50, 75]);
    return numStory('A steady reading', 'Una lectura constante', `A gauge reads ${y} at ${x1} minutes and ${y} at ${x2} minutes. Find the rate of change: the change in the reading over the change in minutes.`, `Un medidor marca ${y} a los ${x1} minutos y ${y} a los ${x2} minutos. Halla la tasa de cambio: el cambio en la lectura entre el cambio en minutos.`, slopeT(x1, y, x2, y), [`0/${x2 - x1}`, '0'], [`${y}/${x2 - x1}`], 'arithmetic');
  } },
  { name: 'zero slope plain', level: 1, warmOnly: true, topic: 'number', moves: ['simplify-number'], make(r) {
    const x1 = ri(r, 0, 4), x2 = x1 + ri(r, 1, 6), y = nz(r, -6, 6);
    return { text: slopeT(x1, y, x2, y), solution: [`0/${x2 - x1}`, '0'], sample: [`${x2 - x1}/${x2 - x1}`, '1'], mistake: 'arithmetic' };
  } },
  { name: 'zero slope plain, negatives', level: 2, warmOnly: true, topic: 'number', moves: ['simplify-number'], make(r) {
    const x1 = -ri(r, 1, 5), x2 = ri(r, 1, 5), y = -ri(r, 1, 8);
    return { text: slopeT(x1, y, x2, y), solution: [`0/${x2 - x1}`, '0'], sample: [`${n(2 * y)}/${x2 - x1}`], mistake: 'sign-slip' };
  } },
  { name: 'zero slope plain 3', level: 3, warmOnly: true, topic: 'number', moves: ['simplify-number'], make(r) {
    const x1 = ri(r, 1, 3), x2 = x1 + ri(r, 2, 6), y = pick(r, [20, 35, 50, 75]);
    return { text: slopeT(x1, y, x2, y), solution: [`0/${x2 - x1}`, '0'], sample: [`${y}/${x2 - x1}`], mistake: 'arithmetic' };
  } }
];

T['linf-point-on-line'] = [
  { name: 'is the point on the line', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'check-answer'], make(r) {
    const m = ri(r, 1, 5), b = nz(r, -6, 6), p = ri(r, 1, 6), q = m * p + b + pick(r, [0, 0, 1, -2]); if ([m, b, p, -p, m * p, -m * p].includes(m * p + b)) return null;
    return numStory('Is the point on the line', 'Está el punto en la recta', `Is ${pt(p, q)} on the line y = ${lin(m, b, 'x')}? Find y when x = ${p}, then compare it with ${n(q)}.`, `¿Está ${pt(p, q)} en la recta y = ${lin(m, b, 'x')}? Halla y cuando x = ${p} y luego compáralo con ${n(q)}.`, `Evaluate ${lin(m, b, 'x')} for x = ${p}`, [`${m}(${p}) ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`, n(m * p + b)], [`${m}(${p}) ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`, n(m * p - b)], 'sign-slip');
  } },
  { name: 'negative x', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'check-answer'], make(r) {
    const m = ri(r, 2, 5), b = ri(r, 1, 9), p = -ri(r, 1, 5), q = m * p + b + pick(r, [0, 0, 3]); if ([m, b, p, -p, m * p, -m * p].includes(m * p + b)) return null;
    return numStory('A point with a negative x', 'Un punto con x negativa', `Is ${pt(p, q)} on the line y = ${lin(m, b, 'x')}? Find y when x = ${n(p)}, then compare it with ${n(q)}.`, `¿Está ${pt(p, q)} en la recta y = ${lin(m, b, 'x')}? Halla y cuando x = ${n(p)} y luego compáralo con ${n(q)}.`, `Evaluate ${lin(m, b, 'x')} for x = ${n(p)}`, [`${m}(${n(p)}) + ${b}`, `${n(m * p)} + ${b}`, n(m * p + b)], [`${m}(${n(p)}) + ${b}`, `${-m * p} + ${b}`, n(-m * p + b)], 'sign-slip');
  } },
  { name: 'standard form check', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'check-answer'], make(r) {
    const a = ri(r, 2, 4), b = ri(r, 2, 4), p = ri(r, 1, 6), q = ri(r, 1, 6), c = a * p + b * q; if (a === b || p === q) return null;
    return numStory('Checking a point in standard form', 'Comprobar un punto en forma estándar', `Is ${pt(p, q)} a solution of ${a}x + ${b}y = ${c}? Put x = ${p} and y = ${q} into the left side and compare it with ${c}.`, `¿Es ${pt(p, q)} una solución de ${a}x + ${b}y = ${c}? Pon x = ${p} y y = ${q} en el lado izquierdo y compáralo con ${c}.`, `Simplify ${a}(${p}) + ${b}(${q})`, [`${a * p} + ${b * q}`, n(c)], [`${a * q} + ${b * p}`, n(a * q + b * p)], 'arithmetic');
  } },
  { name: 'evaluate plain', level: 1, warmOnly: true, topic: 'expression', moves: ['substitute'], make(r) {
    const m = ri(r, 1, 5), b = nz(r, -6, 6), p = ri(r, 1, 6); if ([m, b, p, -p, m * p, -m * p].includes(m * p + b)) return null;
    return { text: `Evaluate ${lin(m, b, 'x')} for x = ${p}`, solution: [`${m}(${p}) ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`, n(m * p + b)], sample: [`${m}(${p}) ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`, n(m * p - b)], mistake: 'sign-slip' };
  } },
  { name: 'evaluate plain, negative', level: 2, warmOnly: true, topic: 'expression', moves: ['substitute'], make(r) {
    const m = ri(r, 2, 5), b = ri(r, 1, 9), p = -ri(r, 1, 5); if ([m, b, p, -p, m * p, -m * p].includes(m * p + b)) return null;
    return { text: `Evaluate ${lin(m, b, 'x')} for x = ${n(p)}`, solution: [`${m}(${n(p)}) + ${b}`, `${n(m * p)} + ${b}`, n(m * p + b)], sample: [`${m}(${n(p)}) + ${b}`, `${-m * p} + ${b}`, n(-m * p + b)], mistake: 'sign-slip' };
  } },
  { name: 'both values plain', level: 3, warmOnly: true, topic: 'number', moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 2, 4), b = ri(r, 2, 4), p = ri(r, 1, 6), q = ri(r, 1, 6), c = a * p + b * q; if (p === q || a === b) return null;
    return { text: `Simplify ${a}(${p}) + ${b}(${q})`, solution: [`${a * p} + ${b * q}`, n(c)], sample: [`${a * q} + ${b * p}`, n(a * q + b * p)], mistake: 'arithmetic' };
  } }
];

T['linf-graph-intercepts'] = [
  { name: 'x-intercept', level: 1, topic: 'word', word: true, moves: ['substitute', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 6), x0 = ri(r, 1, 6), c = a * x0;
    return Object.assign(story('The x-intercept', 'El intercepto con el eje x', `Find the x-intercept of ${a}x + ${b}y = ${c}: put y = 0 and solve for x.`, `Halla el intercepto con el eje x de ${a}x + ${b}y = ${c}: pon y = 0 y despeja x.`, `Solve ${a}x + ${b}(0) = ${c}`),
      { solution: [`${a}x + ${b}(0) = ${c}`, `${a}x = ${c}`, `x = ${x0}`], sample: [`${a}x + ${b}(0) = ${c}`, `${a}x = ${c}`, `x = ${c - a}`], mistake: 'inverse-operation' });
  } },
  { name: 'y-intercept', level: 1, topic: 'word', word: true, moves: ['substitute', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 6), y0 = ri(r, 1, 6), c = b * y0;
    return Object.assign(story('The y-intercept', 'El intercepto con el eje y', `Find the y-intercept of ${a}x + ${b}y = ${c}: put x = 0 and solve for y.`, `Halla el intercepto con el eje y de ${a}x + ${b}y = ${c}: pon x = 0 y despeja y.`, `Solve ${a}(0) + ${b}y = ${c}`),
      { solution: [`${a}(0) + ${b}y = ${c}`, `${b}y = ${c}`, `y = ${y0}`], sample: [`${a}(0) + ${b}y = ${c}`, `${b}y = ${c}`, `y = ${c * b}`], mistake: 'inverse-operation' });
  } },
  { name: 'x-intercept with a minus', level: 2, topic: 'word', word: true, moves: ['substitute', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 6), x0 = ri(r, 1, 6), c = a * x0;
    return Object.assign(story('An intercept with a minus', 'Un intercepto con un menos', `Find the x-intercept of ${a}x ${M} ${b}y = ${c}: put y = 0 and solve for x.`, `Halla el intercepto con el eje x de ${a}x ${M} ${b}y = ${c}: pon y = 0 y despeja x.`, `Solve ${a}x ${M} ${b}(0) = ${c}`),
      { solution: [`${a}x ${M} ${b}(0) = ${c}`, `${a}x = ${c}`, `x = ${x0}`], sample: [`${a}x ${M} ${b}(0) = ${c}`, `${a}x = ${c + b}`], mistake: 'arithmetic' });
  } },
  { name: 'y-intercept, negative', level: 2, topic: 'word', word: true, moves: ['substitute', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 6), y0 = -ri(r, 1, 6), c = b * y0;
    return Object.assign(story('A negative y-intercept', 'Un intercepto negativo con el eje y', `Find the y-intercept of ${a}x + ${b}y = ${n(c)}: put x = 0 and solve for y.`, `Halla el intercepto con el eje y de ${a}x + ${b}y = ${n(c)}: pon x = 0 y despeja y.`, `Solve ${a}(0) + ${b}y = ${n(c)}`),
      { solution: [`${a}(0) + ${b}y = ${n(c)}`, `${b}y = ${n(c)}`, `y = ${n(y0)}`], sample: [`${a}(0) + ${b}y = ${n(c)}`, `${b}y = ${n(c)}`, `y = ${n(-y0)}`], mistake: 'sign-slip' });
  } },
  { name: 'slope-intercept x-intercept', level: 3, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], steps: ['substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const m = ri(r, 2, 5), x0 = nz(r, -5, 5), b = -m * x0;
    return Object.assign(story('Where a line crosses the x-axis', 'Dónde cruza una recta el eje x', `Find the x-intercept of y = ${lin(m, b, 'x')}: put y = 0 and solve for x.`, `Halla el intercepto con el eje x de y = ${lin(m, b, 'x')}: pon y = 0 y despeja x.`, `Solve 0 = ${lin(m, b, 'x')}`),
      { solution: [`0 = ${lin(m, b, 'x')}`, `${n(-b)} = ${m}x`, `x = ${n(x0)}`], sample: [`0 = ${lin(m, b, 'x')}`, `${n(b)} = ${m}x`, `x = ${n(-x0)}`], mistake: 'move-term-sign' });
  } },
  { name: 'both intercepts for a graph', level: 3, topic: 'word', word: true, moves: ['substitute', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 4), b = ri(r, 2, 5), x0 = ri(r, 2, 6), c = a * x0; if (c % b === 0) return null;
    return Object.assign(story('Intercepts to graph a line', 'Interceptos para graficar una recta', `To graph ${a}x + ${b}y = ${c}, first find its x-intercept: put y = 0 and solve for x.`, `Para graficar ${a}x + ${b}y = ${c}, halla primero su intercepto con el eje x: pon y = 0 y despeja x.`, `Solve ${a}x + ${b}(0) = ${c}`),
      { solution: [`${a}x + ${b}(0) = ${c}`, `${a}x = ${c}`, `x = ${x0}`], sample: [`${a}x + ${b}(0) = ${c}`, `${a}x + ${b} = ${c}`], mistake: 'arithmetic' });
  } }
];

T['linf-write-equation'] = [
  { name: 'find b', level: 1, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub'], make(r) {
    const m = ri(r, 2, 5), p = ri(r, 1, 6), b = nz(r, -8, 8), q = m * p + b;
    return Object.assign(story('Find the y-intercept', 'Halla el intercepto con el eje y', `A line has slope ${m} and passes through ${pt(p, q)}. In y = ${m}x + b, put in the point and solve for b.`, `Una recta tiene pendiente ${m} y pasa por ${pt(p, q)}. En y = ${m}x + b, pon el punto y despeja b.`, `Solve ${n(q)} = ${m}(${p}) + b`),
      { solution: [`${n(q)} = ${m}(${p}) + b`, `${n(q)} = ${m * p} + b`, `b = ${n(b)}`], sample: [`${n(q)} = ${m}(${p}) + b`, `${n(q)} = ${m * p} + b`, `b = ${n(q + m * p)}`], mistake: 'move-term-sign' });
  } },
  { name: 'negative slope b', level: 2, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub'], make(r) {
    const m = -ri(r, 1, 4), p = ri(r, 1, 6), b = ri(r, 1, 12), q = m * p + b;
    return Object.assign(story('A falling line through a point', 'Una recta que baja por un punto', `A line has slope ${n(m)} and passes through ${pt(p, q)}. In y = ${n(m)}x + b, put in the point and solve for b.`, `Una recta tiene pendiente ${n(m)} y pasa por ${pt(p, q)}. En y = ${n(m)}x + b, pon el punto y despeja b.`, `Solve ${n(q)} = ${n(m)}(${p}) + b`),
      { solution: [`${n(q)} = ${n(m)}(${p}) + b`, `${n(q)} = ${n(m * p)} + b`, `b = ${b}`], sample: [`${n(q)} = ${n(m)}(${p}) + b`, `${n(q)} = ${-m * p} + b`, `b = ${n(q + m * p)}`], mistake: 'sign-slip' });
  } },
  { name: 'two points, m and b', level: 3, topic: 'word', word: true, moves: ['substitute', 'add-equations', 'undo-mult-div'], steps: ['add-equations', 'undo-mult-div', 'substitute', 'undo-add-sub'], make(r) {
    const x1 = ri(r, 1, 3), dx = ri(r, 1, 3), m = ri(r, 1, 5), b = nz(r, -6, 6), x2 = x1 + dx, y1 = m * x1 + b, y2 = m * x2 + b;
    return Object.assign(story('A line through two points', 'Una recta por dos puntos', `A line passes through ${pt(x1, y1)} and ${pt(x2, y2)}. Each point gives an equation in y = mx + b. Find m and b.`, `Una recta pasa por ${pt(x1, y1)} y ${pt(x2, y2)}. Cada punto da una ecuación en y = mx + b. Halla m y b.`, sys(`${n(y1)} = ${tm(x1, 'm')} + b`, `${n(y2)} = ${tm(x2, 'm')} + b`)),
      { solution: [`${n(y2 - y1)} = ${tm(dx, 'm')}`, `m = ${m}`, `${n(y1)} = ${m * x1} + b`, `b = ${n(b)}`], sample: [`${n(y2 - y1)} = ${tm(dx, 'm')}`, `m = ${m}`, `${n(y1)} = ${m * x1} + b`, `b = ${n(y1 + m * x1)}`], mistake: 'move-term-sign' });
  } },
  { name: 'point-slope to slope-intercept', level: 2, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const m = ri(r, 2, 5), p = ri(r, 1, 6), q = ri(r, 1, 9);
    return Object.assign(story('From point-slope form', 'De la forma punto-pendiente', `A line through ${pt(p, q)} with slope ${m} is y = ${m}(x ${M} ${p}) + ${q}. Multiply out and simplify to get y = mx + b.`, `Una recta por ${pt(p, q)} con pendiente ${m} es y = ${m}(x ${M} ${p}) + ${q}. Desarrolla y simplifica para obtener y = mx + b.`, `Simplify ${m}(x ${M} ${p}) + ${q}`),
      { solution: [`${m}(x ${M} ${p}) + ${q}`, `${m}x ${M} ${m * p} + ${q}`, lin(m, q - m * p, 'x')], sample: [`${m}(x ${M} ${p}) + ${q}`, `${m}x ${M} ${p} + ${q}`], mistake: 'distribute-partial' });
  } },
  { name: 'b plain', level: 1, topic: 'linear', moves: ['substitute', 'undo-add-sub'], make(r) {
    const m = ri(r, 2, 5), p = ri(r, 1, 6), b = nz(r, -8, 8), q = m * p + b;
    return { text: `Solve ${n(q)} = ${m}(${p}) + b`, solution: [`${n(q)} = ${m * p} + b`, `b = ${n(b)}`], sample: [`${n(q)} = ${m * p} + b`, `b = ${n(q + m * p)}`], mistake: 'move-term-sign' };
  } },
  { name: 'cost line', level: 3, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub'], make(r) {
    const m = pick(r, [2, 3, 4, 5]), p = ri(r, 2, 8), b = pick(r, [10, 15, 20, 25]), q = m * p + b;
    return Object.assign(story('A cost line', 'Una recta de costo', `A rental costs $${m} per hour plus a fee b. ${p} hours cost $${q}. In c = ${m}h + b, put in h = ${p} and c = ${q} and solve for b.`, `Un alquiler cuesta $${m} por hora más una cuota b. ${p} horas cuestan $${q}. En c = ${m}h + b, pon h = ${p} y c = ${q} y despeja b.`, `Solve ${q} = ${m}(${p}) + b`),
      { solution: [`${q} = ${m}(${p}) + b`, `${q} = ${m * p} + b`, `b = ${b}`], sample: [`${q} = ${m}(${p}) + b`, `${q} = ${m * p} + b`, `b = ${q + m * p}`], mistake: 'move-term-sign' });
  } }
];

T['linf-model'] = [
  { name: 'use the model', level: 1, topic: 'word', word: true, moves: ['write-equation', 'substitute', 'simplify-number'], make(r) {
    const f = pick(r, [10, 20, 25, 30]), k = ri(r, 2, 8), g = ri(r, 3, 9);
    return numStory('A phone plan model', 'Un modelo de plan de teléfono', `A plan costs $${f} a month plus $${k} per gigabyte, so the cost is ${f} + ${k}g dollars for g gigabytes. What does ${g} gigabytes cost?`, `Un plan cuesta $${f} al mes más $${k} por gigabyte, así que el costo es ${f} + ${k}g dólares por g gigabytes. ¿Cuánto cuestan ${g} gigabytes?`, `Evaluate ${f} + ${k}g for g = ${g}`, [`${f} + ${k}(${g})`, `${f} + ${k * g}`, n(f + k * g)], [`${k} + ${f}(${g})`, `${k} + ${f * g}`, n(k + f * g)], 'rate-start-swap');
  } },
  { name: 'find the input', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [50, 60, 80]), k = ri(r, 15, 30), h = ri(r, 2, 6), C = f + k * h;
    return Object.assign(story('Hours from a bill', 'Horas a partir de una factura', `A plumber charges $${f} plus $${k} an hour. Let h be the hours. Write an equation for a bill of $${C} and solve it.`, `Un plomero cobra $${f} más $${k} la hora. Sea h el número de horas. Escribe una ecuación para una factura de $${C} y resuélvela.`, `Solve ${f} + ${k}h = ${C}`),
      { solution: [`${f} + ${k}h = ${C}`, `${k}h = ${C - f}`, `h = ${h}`], sample: [`${k} + ${f}h = ${C}`], mistake: 'rate-start-swap' });
  } },
  { name: 'decreasing model', level: 3, topic: 'word', word: true, moves: ['write-equation', 'substitute', 'simplify-number'], make(r) {
    const s = pick(r, [100, 150, 200]), k = ri(r, 5, 12), t = ri(r, 3, 9); if (s - k * t <= 0) return null;
    return numStory('Water draining', 'Agua que se vacía', `A tank holds ${s} liters and drains ${k} liters a minute, so it holds ${s} ${M} ${k}t liters after t minutes. How much is left after ${t} minutes?`, `Un tanque tiene ${s} litros y se vacía a ${k} litros por minuto, así que tiene ${s} ${M} ${k}t litros después de t minutos. ¿Cuánto queda después de ${t} minutos?`, `Evaluate ${s} ${M} ${k}t for t = ${t}`, [`${s} ${M} ${k}(${t})`, `${s} ${M} ${k * t}`, n(s - k * t)], [`${s} + ${k}(${t})`, `${s} + ${k * t}`, n(s + k * t)], 'setup-wrong-operation');
  } },
  { name: 'use the model, savings', level: 1, topic: 'word', word: true, moves: ['write-equation', 'substitute', 'simplify-number'], make(r) {
    const f = pick(r, [40, 60, 75]), k = ri(r, 5, 15), w = ri(r, 4, 12);
    return numStory('Savings model', 'Modelo de ahorro', `Ana starts with $${f} and saves $${k} a week, so she has ${f} + ${k}w dollars after w weeks. How much does she have after ${w} weeks?`, `Ana empieza con $${f} y ahorra $${k} a la semana, así que tiene ${f} + ${k}w dólares después de w semanas. ¿Cuánto tiene después de ${w} semanas?`, `Evaluate ${f} + ${k}w for w = ${w}`, [`${f} + ${k}(${w})`, `${f} + ${k * w}`, n(f + k * w)], [`${f}(${w}) + ${k}`, `${f * w} + ${k}`, n(f * w + k)], 'rate-start-swap');
  } },
  { name: 'find the input, taxi', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const f = ri(r, 2, 5), k = ri(r, 2, 4), d = ri(r, 4, 15), C = f + k * d;
    return Object.assign(story('Miles from a fare', 'Millas a partir de una tarifa', `A taxi charges $${f} plus $${k} a mile. Let d be the miles. Write an equation for a fare of $${C} and solve it.`, `Un taxi cobra $${f} más $${k} por milla. Sea d el número de millas. Escribe una ecuación para una tarifa de $${C} y resuélvela.`, `Solve ${f} + ${k}d = ${C}`),
      { solution: [`${f} + ${k}d = ${C}`, `${k}d = ${C - f}`, `d = ${d}`], sample: [`${f}(${k})^d = ${C}`], mistake: 'add-vs-multiply' });
  } },
  { name: 'temperature model', level: 3, topic: 'word', word: true, moves: ['write-equation', 'substitute', 'multiply-signed'], make(r) {
    const s = ri(r, 50, 70), k = ri(r, 2, 5), h = ri(r, 3, 8);
    return numStory('Cooling at night', 'Enfriamiento por la noche', `At sunset it is ${s}°F and it cools ${k}°F an hour, so the temperature is ${s} ${M} ${k}h after h hours. What is it after ${h} hours?`, `Al atardecer hace ${s} °F y se enfría ${k} °F por hora, así que la temperatura es ${s} ${M} ${k}h después de h horas. ¿Cuál es después de ${h} horas?`, `Evaluate ${s} ${M} ${k}h for h = ${h}`, [`${s} ${M} ${k}(${h})`, `${s} ${M} ${k * h}`, n(s - k * h)], [`${s} ${M} ${k}(${h})`, `${s - k}(${h})`, n((s - k) * h)], 'order-of-operations');
  } }
];

// ======================================================================= functions
T['func-evaluate'] = [
  { name: 'linear rule', level: 1, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), k = ri(r, 1, 7); if ([m, b, k, -k, m * k, -m * k].includes(m * k + b)) return null;
    return numStory('Evaluate a function', 'Evaluar una función', `A function is f(x) = ${lin(m, b, 'x')}. Find f(${k}): put ${k} in for x.`, `Una función es f(x) = ${lin(m, b, 'x')}. Halla f(${k}): pon ${k} en lugar de x.`, `Evaluate ${lin(m, b, 'x')} for x = ${k}`, [`${m}(${k}) ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`, n(m * k + b)], [`${m}${k} ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`, n(Number(String(m) + String(k)) + b)], 'arithmetic');
  } },
  { name: 'negative input', level: 2, topic: 'word', word: true, moves: ['substitute', 'multiply-signed', 'add-signed'], make(r) {
    const m = ri(r, 2, 5), b = ri(r, 1, 9), k = -ri(r, 1, 6); if ([m, b, k, -k, m * k, -m * k].includes(m * k + b)) return null;
    return numStory('A negative input', 'Una entrada negativa', `A function is g(x) = ${lin(m, b, 'x')}. Find g(${n(k)}): put ${n(k)} in for x.`, `Una función es g(x) = ${lin(m, b, 'x')}. Halla g(${n(k)}): pon ${n(k)} en lugar de x.`, `Evaluate ${lin(m, b, 'x')} for x = ${n(k)}`, [`${m}(${n(k)}) + ${b}`, `${n(m * k)} + ${b}`, n(m * k + b)], [`${m}(${n(k)}) + ${b}`, `${-m * k} + ${b}`, n(-m * k + b)], 'sign-slip');
  } },
  { name: 'square rule', level: 3, topic: 'word', word: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const b = ri(r, 1, 6), c = nz(r, -9, 9), k = -ri(r, 1, 5), v = k * k - b * k + c; if ([k, -k, b, c, k * k, b * k, -b * k].includes(v)) return null;
    return numStory('A squared input', 'Una entrada al cuadrado', `A function is h(x) = x² ${M} ${b}x ${c > 0 ? '+ ' + c : M + ' ' + (-c)}. Find h(${n(k)}): put ${n(k)} in for x.`, `Una función es h(x) = x² ${M} ${b}x ${c > 0 ? '+ ' + c : M + ' ' + (-c)}. Halla h(${n(k)}): pon ${n(k)} en lugar de x.`, `Evaluate x² ${M} ${b}x ${c > 0 ? '+ ' + c : M + ' ' + (-c)} for x = ${n(k)}`, [`(${n(k)})² ${M} ${b}(${n(k)}) ${c > 0 ? '+ ' + c : M + ' ' + (-c)}`, `${k * k} + ${-b * k} ${c > 0 ? '+ ' + c : M + ' ' + (-c)}`, n(v)], [`(${n(k)})² ${M} ${b}(${n(k)}) ${c > 0 ? '+ ' + c : M + ' ' + (-c)}`, `${n(-k * k)} + ${-b * k} ${c > 0 ? '+ ' + c : M + ' ' + (-c)}`, n(v - 2 * k * k)], 'negative-square');
  } },
  { name: 'from a table', level: 1, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const m = ri(r, 2, 5), b = ri(r, 1, 9), k = ri(r, 2, 8); if ([m, b, k, -k, m * k, -m * k].includes(m * k + b)) return null;
    return numStory('A rule behind a table', 'Una regla detrás de una tabla', `A table follows the rule f(x) = ${lin(m, b, 'x')}. Find the missing output f(${k}).`, `Una tabla sigue la regla f(x) = ${lin(m, b, 'x')}. Halla la salida que falta, f(${k}).`, `Evaluate ${lin(m, b, 'x')} for x = ${k}`, [`${m}(${k}) + ${b}`, n(m * k + b)], [`${m}(${k}) + ${b}`, `${m + b}(${k})`, n((m + b) * k)], 'order-of-operations');
  } },
  { name: 'evaluate plain', level: 2, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), k = ri(r, 2, 7); if ([m, b, k, -k, m * k, -m * k].includes(m * k + b)) return null;
    return { text: `Evaluate ${lin(m, b, 'x')} for x = ${k}`, solution: [`${m}(${k}) ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`, n(m * k + b)], sample: [`${m}(${k}) ${b > 0 ? '+ ' + b : M + ' ' + (-b)}`, n(m * k - b)], mistake: 'sign-slip' };
  } },
  { name: 'square plain', level: 3, topic: 'expression', moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const a = ri(r, 2, 3), b = ri(r, 1, 6), k = -ri(r, 1, 4), v = a * k * k + b * k; if ([k, -k, a, b, a * k * k, b * k, -b * k].includes(v)) return null;
    return { text: `Evaluate ${a}x² + ${b}x for x = ${n(k)}`, solution: [`${a}(${n(k)})² + ${b}(${n(k)})`, `${a * k * k} ${M} ${-b * k}`, n(v)], sample: [`${a}(${n(k)})² + ${b}(${n(k)})`, `${n(-a * k * k)} ${M} ${-b * k}`, n(v - 2 * a * k * k)], mistake: 'negative-square' };
  } }
];

T['func-avg-rate'] = [
  { name: 'from two outputs', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 0, 3), b = a + ri(r, 2, 5), fa = ri(r, 1, 10), rate = ri(r, 2, 6), fb = fa + rate * (b - a);
    return numStory('Average rate of change', 'Tasa de cambio promedio', `A function has f(${a}) = ${fa} and f(${b}) = ${fb}. Find the average rate of change from x = ${a} to x = ${b}: the change in f over the change in x.`, `Una función tiene f(${a}) = ${fa} y f(${b}) = ${fb}. Halla la tasa de cambio promedio de x = ${a} a x = ${b}: el cambio en f entre el cambio en x.`, `Simplify (${fb} ${M} ${fa})/(${b} ${M} ${a})`, [`${fb - fa}/${b - a}`, n(rate)], [`${n(fa - fb)}/${b - a}`, n(-rate)], 'sign-slip');
  } },
  { name: 'falling values', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = a + ri(r, 2, 4), fa = ri(r, 20, 40), rate = -ri(r, 2, 5), fb = fa + rate * (b - a);
    return numStory('A falling average rate', 'Una tasa promedio que baja', `A function has g(${a}) = ${fa} and g(${b}) = ${fb}. Find the average rate of change from x = ${a} to x = ${b}: the change in g over the change in x.`, `Una función tiene g(${a}) = ${fa} y g(${b}) = ${fb}. Halla la tasa de cambio promedio de x = ${a} a x = ${b}: el cambio en g entre el cambio en x.`, `Simplify (${fb} ${M} ${fa})/(${b} ${M} ${a})`, [`${n(fb - fa)}/${b - a}`, n(rate)], [`${fa - fb}/${b - a}`, n(-rate)], 'sign-slip');
  } },
  { name: 'fraction rate', level: 3, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 0, 2), dx = pick(r, [3, 4, 6]), dy = pick(r, [2, 3, 9].filter((v) => v % dx)), b = a + dx, fa = ri(r, 1, 8), fb = fa + dy;
    return numStory('A rate that is a fraction', 'Una tasa que es una fracción', `A function has f(${a}) = ${fa} and f(${b}) = ${fb}. Find the average rate of change from x = ${a} to x = ${b}, in lowest terms.`, `Una función tiene f(${a}) = ${fa} y f(${b}) = ${fb}. Halla la tasa de cambio promedio de x = ${a} a x = ${b}, en su forma más simple.`, `Simplify (${fb} ${M} ${fa})/(${b} ${M} ${a})`, seq([`${dy}/${dx}`, fr(dy, dx)]), seq([`${dx}/${dy}`, fr(dx, dy)]), 'arithmetic');
  } },
  { name: 'rate plain', level: 1, warmOnly: true, topic: 'number', moves: ['simplify-number'], make(r) {
    const a = ri(r, 0, 3), b = a + ri(r, 2, 5), fa = ri(r, 1, 10), rate = ri(r, 2, 6), fb = fa + rate * (b - a);
    return { text: `Simplify (${fb} ${M} ${fa})/(${b} ${M} ${a})`, solution: [`${fb - fa}/${b - a}`, n(rate)], sample: [`${n(fa - fb)}/${b - a}`, n(-rate)], mistake: 'sign-slip' };
  } },
  { name: 'rate plain, negative', level: 2, warmOnly: true, topic: 'number', moves: ['simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = a + ri(r, 2, 4), fa = ri(r, 20, 40), rate = -ri(r, 2, 5), fb = fa + rate * (b - a);
    return { text: `Simplify (${fb} ${M} ${fa})/(${b} ${M} ${a})`, solution: [`${n(fb - fa)}/${b - a}`, n(rate)], sample: [`${fa - fb}/${b - a}`, n(-rate)], mistake: 'sign-slip' };
  } },
  { name: 'distance over time', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = a + ri(r, 2, 4), da = ri(r, 10, 40), rate = ri(r, 5, 15), db = da + rate * (b - a);
    return numStory('Average speed', 'Velocidad promedio', `A walker is ${da} meters along a path ${atMinutes(a)} and ${db} meters ${atMinutes(b)}. Find the average rate: the change in meters over the change in minutes.`, `Una persona va ${da} metros por un camino ${atMinutesEs(a)} y ${db} metros ${atMinutesEs(b)}. Halla la tasa promedio: el cambio en metros entre el cambio en minutos.`, `Simplify (${db} ${M} ${da})/(${b} ${M} ${a})`, [`${db - da}/${b - a}`, n(rate)], [`${db - da}/${b}`], 'arithmetic');
  } }
];

T['func-piecewise'] = [
  { name: 'pick the piece', level: 1, topic: 'word', word: true, moves: ['compare', 'substitute', 'simplify-number'], steps: ['substitute', 'simplify-number'], make(r) {
    const m = ri(r, 2, 5), b = ri(r, 1, 6), c = ri(r, 1, 9), cut = ri(r, 2, 5), k = cut + ri(r, 1, 4); if (m * k - b === k + c || [m, b, c, cut, k, m * k].includes(m * k - b)) return null;
    return numStory('A function in two pieces', 'Una función en dos partes', `f(x) = ${lin(m, -b, 'x')} when x ≥ ${cut}, and f(x) = x + ${c} when x < ${cut}. Find f(${k}): pick the rule for x = ${k} and use it.`, `f(x) = ${lin(m, -b, 'x')} cuando x ≥ ${cut}, y f(x) = x + ${c} cuando x < ${cut}. Halla f(${k}): elige la regla para x = ${k} y úsala.`, `Evaluate ${lin(m, -b, 'x')} for x = ${k}`, [`${m}(${k}) ${M} ${b}`, n(m * k - b)], [`${k} + ${c}`, n(k + c)], 'inequality-endpoint');
  } },
  { name: 'at the boundary', level: 2, topic: 'word', word: true, moves: ['compare', 'substitute', 'simplify-number'], steps: ['substitute', 'simplify-number'], make(r) {
    const m = ri(r, 2, 5), b = ri(r, 1, 6), c = ri(r, 1, 9), cut = ri(r, 2, 6); if (m * cut - b === cut + c || [m, b, c, cut, m * cut].includes(m * cut - b)) return null;
    return numStory('Right at the boundary', 'Justo en la frontera', `f(x) = ${lin(m, -b, 'x')} when x ≥ ${cut}, and f(x) = x + ${c} when x < ${cut}. Find f(${cut}): which rule includes x = ${cut}?`, `f(x) = ${lin(m, -b, 'x')} cuando x ≥ ${cut}, y f(x) = x + ${c} cuando x < ${cut}. Halla f(${cut}): ¿qué regla incluye x = ${cut}?`, `Evaluate ${lin(m, -b, 'x')} for x = ${cut}`, [`${m}(${cut}) ${M} ${b}`, n(m * cut - b)], [`${cut} + ${c}`, n(cut + c)], 'inequality-endpoint');
  } },
  { name: 'step function', level: 3, topic: 'word', word: true, moves: ['compare', 'substitute', 'simplify-number'], steps: ['compare', 'simplify-number', 'simplify-number'], make(r) {
    const base = pick(r, [2, 3, 5]), per = pick(r, [1, 2]), w = ri(r, 3, 6), extra = ri(r, 1, 3);
    return numStory('A parking fee', 'Una tarifa de estacionamiento', `A lot charges $${base} for the first hour and $${per} for each extra hour or part of an hour, so ${w} hours and ${extra * 10} minutes count as ${w + 1} hours. Find the fee: ${base} + ${per}(${w + 1} ${M} 1).`, `Un estacionamiento cobra $${base} por la primera hora y $${per} por cada hora extra o fracción, así que ${w} horas y ${extra * 10} minutos cuentan como ${w + 1} horas. Halla la tarifa: ${base} + ${per}(${w + 1} ${M} 1).`, `Simplify ${base} + ${per}(${w + 1} ${M} 1)`, [`${base} + ${per}(${w})`, n(base + per * w)], [`${base} + ${per}(${w - 1})`, n(base + per * (w - 1))], 'inequality-endpoint');
  } },
  { name: 'pick the other piece', level: 1, topic: 'word', word: true, moves: ['compare', 'substitute', 'simplify-number'], steps: ['substitute', 'simplify-number'], make(r) {
    const m = ri(r, 2, 5), b = ri(r, 1, 6), c = ri(r, 1, 9), cut = ri(r, 3, 6), k = ri(r, 0, cut - 1); if (m * k - b === k + c || [m, b, c, cut, k, m * k].includes(k + c)) return null;
    return numStory('The lower piece', 'La parte de abajo', `g(x) = ${lin(m, -b, 'x')} when x ≥ ${cut}, and g(x) = x + ${c} when x < ${cut}. Find g(${k}): pick the rule for x = ${k} and use it.`, `g(x) = ${lin(m, -b, 'x')} cuando x ≥ ${cut}, y g(x) = x + ${c} cuando x < ${cut}. Halla g(${k}): elige la regla para x = ${k} y úsala.`, `Evaluate x + ${c} for x = ${k}`, [`${k} + ${c}`, n(k + c)], [`${m}(${k}) ${M} ${b}`, n(m * k - b)], 'inequality-endpoint');
  } },
  { name: 'evaluate plain', level: 2, topic: 'expression', moves: ['substitute', 'simplify-number'], steps: ['substitute', 'simplify-number'], make(r) {
    const m = ri(r, 2, 5), b = ri(r, 1, 6), k = ri(r, 2, 8); if ([m, b, k, m * k].includes(m * k - b)) return null;
    return { text: `Evaluate ${lin(m, -b, 'x')} for x = ${k}`, solution: [`${m}(${k}) ${M} ${b}`, n(m * k - b)], sample: [`${m}(${k}) ${M} ${b}`, n(m * k + b)], mistake: 'sign-slip' };
  } },
  { name: 'shipping steps', level: 3, topic: 'word', word: true, moves: ['compare', 'substitute', 'simplify-number'], steps: ['compare', 'simplify-number', 'simplify-number'], make(r) {
    const base = pick(r, [4, 5, 6]), per = pick(r, [2, 3]), lbs = ri(r, 2, 6), oz = pick(r, [3, 8, 12]);
    return numStory('Shipping by weight', 'Envío por peso', `Shipping costs $${base} for the first pound and $${per} for each extra pound or part of one, so ${lbs} pounds ${oz} ounces counts as ${lbs + 1} pounds. Find the cost: ${base} + ${per}(${lbs + 1} ${M} 1).`, `El envío cuesta $${base} por la primera libra y $${per} por cada libra extra o fracción, así que ${lbs} libras y ${oz} onzas cuentan como ${lbs + 1} libras. Halla el costo: ${base} + ${per}(${lbs + 1} ${M} 1).`, `Simplify ${base} + ${per}(${lbs + 1} ${M} 1)`, [`${base} + ${per}(${lbs})`, n(base + per * lbs)], [`${base} + ${per}(${lbs - 1})`, n(base + per * (lbs - 1))], 'inequality-endpoint');
  } }
];

// the rule stated and the choice left to the student (review 4a-12): the story gives the rule and the time or weight, and
// the student decides how many extra units count (the older step stories also give the expression). Added late, like
// the median templates below (scripts/content-gen.js: their own stream, so nothing drawn before moves)
T['func-piecewise'].push(
  { name: 'step function, your choice', level: 3, topic: 'word', word: true, late: true, moves: ['compare', 'substitute', 'simplify-number'], steps: ['compare', 'simplify-number', 'simplify-number'], make(r) {
    const base = pick(r, [2, 3, 5]), per = pick(r, [2, 3]), w = ri(r, 3, 6), extra = ri(r, 1, 5);
    return numStory('Parking by the hour', 'Estacionar por hora', `A lot charges $${base} for the first hour and $${per} for each extra hour or part of an hour. Ana parks for ${w} hours and ${extra * 10} minutes. What is her fee?`, `Un estacionamiento cobra $${base} por la primera hora y $${per} por cada hora extra o fracción. Ana se estaciona ${w} horas y ${extra * 10} minutos. ¿Cuánto paga?`, `Simplify ${base} + ${per}(${w + 1} ${M} 1)`, [`${base} + ${per}(${w})`, n(base + per * w)], [`${base} + ${per}(${w - 1})`, n(base + per * (w - 1))], 'inequality-endpoint');
  } },
  { name: 'shipping, your choice', level: 3, topic: 'word', word: true, late: true, moves: ['compare', 'substitute', 'simplify-number'], steps: ['compare', 'simplify-number', 'simplify-number'], make(r) {
    const base = pick(r, [4, 5, 6]), per = pick(r, [2, 3]), lbs = ri(r, 2, 6), oz = pick(r, [3, 8, 12]);
    return numStory('Mailing a box', 'Enviar una caja', `Shipping costs $${base} for the first pound and $${per} for each extra pound or part of one. A box weighs ${lbs} pounds ${oz} ounces. What does it cost to ship?`, `El envío cuesta $${base} por la primera libra y $${per} por cada libra extra o fracción. Una caja pesa ${lbs} libras y ${oz} onzas. ¿Cuánto cuesta enviarla?`, `Simplify ${base} + ${per}(${lbs + 1} ${M} 1)`, [`${base} + ${per}(${lbs})`, n(base + per * lbs)], [`${base} + ${per}(${lbs - 1})`, n(base + per * (lbs - 1))], 'inequality-endpoint');
  } }
);

// ======================================================================= statistics
// a list of k different whole numbers whose median, middle as written (the unsorted middle) and mean all differ; an even
// count's median is the mean of the two middle values (a decimal like 10.5 when they differ by an odd number)
function medianList(r, k, lo, hi) {
  for (let t = 0; t < 60; t++) {
    const v = [];
    while (v.length < k) { const x = ri(r, lo, hi); if (v.indexOf(x) < 0) v.push(x); }
    const sorted = v.slice().sort((a, b) => a - b), h = k >> 1;
    const median = k % 2 ? sorted[h] : (sorted[h - 1] + sorted[h]) / 2, mid = k % 2 ? v[h] : (v[h - 1] + v[h]) / 2;
    const mean = v.reduce((a, b) => a + b, 0) / k;
    if (mid !== median && mean !== median && mean !== mid && !sorted.every((x, i) => x === v[i])) return { v, sorted, median, mid };
  }
  return null;
}
const meanList = (r, k, lo, hi, want) => { for (let t = 0; t < 50; t++) { const L = Array.from({ length: k }, () => ri(r, lo, hi)); const s = L.reduce((a, b) => a + b, 0); if (!want || s % k === 0) return L; } return null; };
T['stat-mean-median'] = [
  { name: 'mean of four', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['compute-statistic', 'simplify-number'], make(r) {
    const L = meanList(r, 4, 60, 100, true); if (!L) return null; const s = L.reduce((a, b) => a + b, 0);
    return numStory('A test average', 'Un promedio de pruebas', `Lee's test scores are ${L.join(', ')}. Find the mean: add them and divide by how many there are.`, `Las calificaciones de Lee son ${L.join(', ')}. Halla la media: súmalas y divide entre cuántas hay.`, `Simplify (${L.join(' + ')})/4`, [`${s}/4`, n(s / 4)], [`${s}/3`], 'arithmetic');
  } },
  { name: 'mean of five', level: 2, topic: 'word', word: true, moves: ['compute-statistic', 'simplify-number'], make(r) {
    const L = meanList(r, 5, 1, 20, true); if (!L) return null; const s = L.reduce((a, b) => a + b, 0);
    return numStory('Goals per game', 'Goles por partido', `A team scored ${L.join(', ')} goals in five games. Find the mean number of goals.`, `Un equipo anotó ${L.join(', ')} goles en cinco partidos. Halla la media de goles.`, `Simplify (${L.join(' + ')})/5`, [`${s}/5`, n(s / 5)], [`${s}/4`], 'arithmetic');
  } },
  { name: 'mean, decimal', level: 3, topic: 'word', word: true, moves: ['compute-statistic', 'simplify-number'], make(r) {
    const L = meanList(r, 4, 5, 30, false); if (!L) return null; const s = L.reduce((a, b) => a + b, 0); if (s % 4 === 0 || s % 2) return null;
    return numStory('Minutes of reading', 'Minutos de lectura', `Mia read for ${L.join(', ')} minutes on four days. Find the mean, as a decimal.`, `Mia leyó ${L.join(', ')} minutos en cuatro días. Halla la media, como decimal.`, `Simplify (${L.join(' + ')})/4`, [`${s}/4`, dec(s / 4)], [`${s}/4`, dec(s / 2)], 'arithmetic');
  } },
  { name: 'mean of six', level: 3, topic: 'word', word: true, moves: ['compute-statistic', 'simplify-number'], make(r) {
    const L = meanList(r, 6, 10, 40, true); if (!L) return null; const s = L.reduce((a, b) => a + b, 0);
    return numStory('Six days of steps', 'Seis días de pasos', `Jo walked ${L.join(', ')} hundred steps on six days. Find the mean number of hundreds of steps.`, `Jo caminó ${L.join(', ')} cientos de pasos en seis días. Halla la media de cientos de pasos.`, `Simplify (${L.join(' + ')})/6`, [`${s}/6`, n(s / 6)], [`${s}/5`], 'arithmetic');
  } },
  { name: 'mean plain', level: 1, warmOnly: true, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const L = meanList(r, 4, 60, 100, true); if (!L) return null; const s = L.reduce((a, b) => a + b, 0);
    return { text: `Simplify (${L.join(' + ')})/4`, solution: [`${s}/4`, n(s / 4)], sample: [`${s}/3`], mistake: 'arithmetic' };
  } },
  { name: 'mean plain, five', level: 2, warmOnly: true, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const L = meanList(r, 5, 1, 20, true); if (!L) return null; const s = L.reduce((a, b) => a + b, 0);
    return { text: `Simplify (${L.join(' + ')})/5`, solution: [`${s}/5`, n(s / 5)], sample: [`${s}/4`], mistake: 'arithmetic' };
  } },
  { name: 'mean plain, six', level: 3, warmOnly: true, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const L = meanList(r, 6, 10, 40, true); if (!L) return null; const s = L.reduce((a, b) => a + b, 0);
    return { text: `Simplify (${L.join(' + ')})/6`, solution: [`${s}/6`, n(s / 6)], sample: [`${s}/5`], mistake: 'arithmetic' };
  } },
  { name: 'mean plain, decimal', level: 3, warmOnly: true, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const L = meanList(r, 4, 5, 30, false); if (!L) return null; const s = L.reduce((a, b) => a + b, 0); if (s % 4 === 0 || s % 2) return null;
    return { text: `Simplify (${L.join(' + ')})/4`, solution: [`${s}/4`, dec(s / 4)], sample: [`${s}/4`, dec(s / 2)], mistake: 'arithmetic' };
  } },
  // the median half of the skill (review 4a-12): added late (scripts/content-gen.js draws `late` templates after every
  // skill from their own stream, so no problem drawn before moves). The list in order, then the middle; the slip is the
  // middle of the list as written (median-unsorted). An even count takes the mean of the two middle values.
  { name: 'median of five', level: 1, topic: 'number', late: true, moves: ['compute-statistic'], make(r) {
    const M5 = medianList(r, 5, 1, 20); if (!M5) return null;
    return { text: `Find the median of ${M5.v.join(', ')}.`, solution: [M5.sorted.join(', '), `median = ${M5.median}`], sample: [`median = ${M5.mid}`], mistake: 'median-unsorted' };
  } },
  { name: 'median, pets', level: 1, topic: 'word', word: true, late: true, moves: ['compute-statistic'], make(r) {
    const M5 = medianList(r, 5, 1, 9); if (!M5) return null;
    return Object.assign(story('The middle number', 'El número del medio', `Five friends have ${M5.v.join(', ')} cousins. Find the median number of cousins.`, `Cinco amigos tienen ${M5.v.join(', ')} primos. Halla la mediana del número de primos.`, `Find the median of ${M5.v.join(', ')}.`),
      { solution: [M5.sorted.join(', '), `median = ${M5.median}`], sample: [`median = ${M5.mid}`], mistake: 'median-unsorted' });
  } },
  { name: 'median of seven', level: 2, topic: 'number', late: true, moves: ['compute-statistic'], make(r) {
    const M7 = medianList(r, 7, 10, 60); if (!M7) return null;
    return { text: `Find the median of ${M7.v.join(', ')}.`, solution: [M7.sorted.join(', '), `median = ${M7.median}`], sample: [`median = ${M7.mid}`], mistake: 'median-unsorted' };
  } },
  { name: 'median, minutes', level: 2, topic: 'word', word: true, late: true, moves: ['compute-statistic'], make(r) {
    const M7 = medianList(r, 7, 10, 60); if (!M7) return null;
    return Object.assign(story('A week of practice', 'Una semana de práctica', `Kai practiced piano for ${M7.v.join(', ')} minutes on seven days. Find the median number of minutes.`, `Kai practicó piano ${M7.v.join(', ')} minutos en siete días. Halla la mediana de los minutos.`, `Find the median of ${M7.v.join(', ')}.`),
      { solution: [M7.sorted.join(', '), `median = ${M7.median}`], sample: [`median = ${M7.mid}`], mistake: 'median-unsorted' });
  } },
  { name: 'median of six', level: 3, topic: 'number', late: true, moves: ['compute-statistic'], make(r) {
    const M6 = medianList(r, 6, 2, 40); if (!M6) return null;
    return { text: `Find the median of ${M6.v.join(', ')}.`, solution: [M6.sorted.join(', '), `median = ${M6.median}`], sample: [`median = ${M6.mid}`], mistake: 'median-unsorted' };
  } },
  { name: 'median, heights', level: 3, topic: 'word', word: true, late: true, moves: ['compute-statistic'], make(r) {
    const M6 = medianList(r, 6, 20, 70); if (!M6) return null;
    return Object.assign(story('Plant heights', 'Altura de las plantas', `Six plants are ${M6.v.join(', ')} centimeters tall. Find the median height.`, `Seis plantas miden ${M6.v.join(', ')} centímetros de alto. Halla la mediana de la altura.`, `Find the median of ${M6.v.join(', ')}.`),
      { solution: [M6.sorted.join(', '), `median = ${M6.median}`], sample: [`median = ${M6.mid}`], mistake: 'median-unsorted' });
  } }
];

T['stat-two-way-table'] = [
  { name: 'joint relative frequency', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const N = pick(r, [40, 50, 60, 80, 100]), k = pick(r, [5, 10, 12, 15, 20, 24, 25, 30].filter((v) => v < N));
    return numStory('A joint relative frequency', 'Una frecuencia relativa conjunta', `In a survey of ${N} students, ${k} are ninth graders who chose pizza. Find that joint relative frequency: ${k} out of ${N}, in lowest terms.`, `En una encuesta de ${N} estudiantes, ${k} son de noveno grado y eligieron pizza. Halla esa frecuencia relativa conjunta: ${k} de ${N}, en su forma más simple.`, `Simplify ${k}/${N}`, [fr(k, N)], [fr(k, N - k)], 'arithmetic');
  } },
  { name: 'marginal relative frequency', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const N = pick(r, [40, 50, 60, 80]), a = ri(r, 5, 20), b = ri(r, 5, 20), k = a + b; if (k >= N) return null;
    return numStory('A marginal relative frequency', 'Una frecuencia relativa marginal', `A table shows ${N} students. In the pizza column are ${a} ninth graders and ${b} tenth graders. Find the marginal relative frequency of pizza: the column total out of ${N}, in lowest terms.`, `En una tabla de ${N} estudiantes, la columna de pizza tiene ${a} de noveno y ${b} de décimo. Halla la frecuencia relativa marginal de pizza: el total de la columna de ${N}, en su forma más simple.`, `Simplify (${a} + ${b})/${N}`, seq([`${k}/${N}`, fr(k, N)]), [fr(a, N)], 'arithmetic');
  } },
  { name: 'as a decimal', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['read-table', 'compute-statistic', 'percent-decimal'], make(r) {
    const N = pick(r, [40, 50, 80, 200]), k = pick(r, [4, 10, 12, 16, 20, 30, 50].filter((v) => v < N && (v * 1000 / N) % 1 === 0));
    return numStory('A relative frequency as a decimal', 'Una frecuencia relativa como decimal', `In a survey of ${N} people, ${k} are adults who prefer tea. Write that joint relative frequency, ${k} out of ${N}, as a decimal.`, `En una encuesta de ${N} personas, ${k} son adultos que prefieren té. Escribe esa frecuencia relativa conjunta, ${k} de ${N}, como decimal.`, `Simplify ${k}/${N}`, [dec(k / N)], [dec(N / k)], 'arithmetic');
  } },
  { name: 'fraction plain', level: 1, warmOnly: true, topic: 'number', moves: ['compute-statistic'], make(r) {
    const N = pick(r, [40, 50, 60, 80, 100]), k = pick(r, [5, 10, 12, 15, 20, 24, 25, 30].filter((v) => v < N));
    return { text: `Simplify ${k}/${N}`, solution: [fr(k, N)], sample: [fr(k, N - k)], mistake: 'arithmetic' };
  } },
  { name: 'sum then fraction plain', level: 2, warmOnly: true, topic: 'number', moves: ['compute-statistic'], make(r) {
    const N = pick(r, [40, 50, 60, 80]), a = ri(r, 5, 20), b = ri(r, 5, 20), k = a + b; if (k >= N) return null;
    return { text: `Simplify (${a} + ${b})/${N}`, solution: seq([`${k}/${N}`, fr(k, N)]), sample: [fr(a, N)], mistake: 'arithmetic' };
  } },
  { name: 'decimal plain', level: 3, warmOnly: true, topic: 'number', moves: ['compute-statistic', 'percent-decimal'], make(r) {
    const N = pick(r, [40, 50, 80, 200]), k = pick(r, [4, 10, 12, 16, 20, 30, 50].filter((v) => v < N && (v * 1000 / N) % 1 === 0));
    return { text: `Simplify ${k}/${N}`, solution: [dec(k / N)], sample: [dec(N / k)], mistake: 'arithmetic' };
  } }
];

T['stat-conditional-association'] = [
  { name: 'conditional on a row', level: 1, warmOnly: true, topic: 'word', word: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const row = pick(r, [20, 25, 30, 40, 50]), k = pick(r, [5, 6, 8, 10, 12, 15, 20].filter((v) => v < row)), total = row + pick(r, [20, 30, 40]);
    return numStory('A conditional relative frequency', 'Una frecuencia relativa condicional', `Of the ${row} ninth graders in a survey of ${total} students, ${k} chose pizza. What fraction of ninth graders chose pizza? Use the row total, in lowest terms.`, `De los ${row} estudiantes de noveno en una encuesta de ${total}, ${k} eligieron pizza. ¿Qué fracción de los de noveno eligió pizza? Usa el total de la fila, en su forma más simple.`, `Simplify ${k}/${row}`, [fr(k, row)], [fr(k, total)], 'arithmetic');
  } },
  { name: 'conditional on a column', level: 2, warmOnly: true, topic: 'word', word: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const col = pick(r, [20, 24, 30, 36, 40]), k = pick(r, [4, 6, 8, 9, 10, 12, 15, 18].filter((v) => v < col)), total = col + pick(r, [20, 30, 40]);
    return numStory('Conditional on a column', 'Condicional a una columna', `Of the ${col} students who chose pizza in a survey of ${total}, ${k} are tenth graders. What fraction of the pizza choosers are tenth graders? Use the column total, in lowest terms.`, `De los ${col} estudiantes que eligieron pizza en una encuesta de ${total}, ${k} son de décimo. ¿Qué fracción de los que eligieron pizza es de décimo? Usa el total de la columna, en su forma más simple.`, `Simplify ${k}/${col}`, [fr(k, col)], [fr(k, total)], 'arithmetic');
  } },
  { name: 'compare two rows', level: 3, warmOnly: true, topic: 'word', word: true, moves: ['read-table', 'compute-statistic', 'compare'], make(r) {
    const r1 = pick(r, [20, 25, 50, 100, 20, 25, 50]), k1 = pick(r, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30].filter((v) => v < r1 && v * 2 !== r1));
    return numStory('Is there an association', 'Hay una asociación', `${k1} of ${r1} ninth graders chose pizza, and half of the tenth graders did. Write the ninth graders' fraction as a decimal to compare it with 0.5.`, `${k1} de ${r1} estudiantes de noveno eligieron pizza, y la mitad de los de décimo también. Escribe la fracción de noveno como decimal para compararla con 0.5.`, `Simplify ${k1}/${r1}`, [dec(k1 / r1)], [dec(r1 / k1)], 'arithmetic');
  } },
  { name: 'row fraction plain', level: 1, warmOnly: true, topic: 'number', moves: ['compute-statistic'], make(r) {
    const row = pick(r, [20, 25, 30, 40, 50]), k = pick(r, [5, 6, 8, 10, 12, 15, 20].filter((v) => v < row)), total = row + pick(r, [20, 30, 40]);
    return { text: `Simplify ${k}/${row}`, solution: [fr(k, row)], sample: [fr(k, total)], mistake: 'arithmetic' };
  } },
  { name: 'column fraction plain', level: 2, warmOnly: true, topic: 'number', moves: ['compute-statistic'], make(r) {
    const col = pick(r, [20, 24, 30, 36, 40]), k = pick(r, [4, 6, 8, 9, 10, 12, 15, 18].filter((v) => v < col)), total = col + pick(r, [20, 30, 40]);
    return { text: `Simplify ${k}/${col}`, solution: [fr(k, col)], sample: [fr(k, total)], mistake: 'arithmetic' };
  } },
  { name: 'decimal plain', level: 3, warmOnly: true, topic: 'number', moves: ['compute-statistic', 'percent-decimal'], make(r) {
    const r1 = pick(r, [16, 20, 25, 32, 40, 50, 80]), k1 = pick(r, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30].filter((v) => v < r1 && v * 2 !== r1));
    return { text: `Simplify ${k1}/${r1}`, solution: [dec(k1 / r1)], sample: [dec(r1 / k1)], mistake: 'arithmetic' };
  } }
];

T['stat-regression-line'] = [
  { name: 'predict', level: 1, topic: 'word', word: true, moves: ['compute-statistic', 'substitute', 'simplify-number'], make(r) {
    const m = pick(r, [1.5, 2.5, 3.5, 0.5]), b = pick(r, [4, 6, 10, 12]), x = pick(r, [2, 4, 6, 8, 10]);
    return numStory('A prediction from a regression line', 'Una predicción con una recta de regresión', `A regression line for a data set is y = ${dec(m)}x + ${b}. Predict y when x = ${x}.`, `Una recta de regresión para unos datos es y = ${dec(m)}x + ${b}. Predice y cuando x = ${x}.`, `Evaluate ${dec(m)}x + ${b} for x = ${x}`, [`${dec(m)}(${x}) + ${b}`, `${dec(m * x)} + ${b}`, dec(m * x + b)], [`${b}(${x}) + ${dec(m)}`, `${b * x} + ${dec(m)}`, dec(b * x + m)], 'rate-start-swap');
  } },
  { name: 'predict with a decimal intercept', level: 2, topic: 'word', word: true, moves: ['compute-statistic', 'substitute', 'simplify-number'], make(r) {
    const m = pick(r, [2.25, 1.75, 3.25]), b = pick(r, [4.1, 2.5, 6.3]), x = pick(r, [4, 8, 12]);
    return numStory('A prediction with decimals', 'Una predicción con decimales', `A regression line is y = ${dec(m)}x + ${dec(b)}. Predict y when x = ${x}.`, `Una recta de regresión es y = ${dec(m)}x + ${dec(b)}. Predice y cuando x = ${x}.`, `Evaluate ${dec(m)}x + ${dec(b)} for x = ${x}`, [`${dec(m)}(${x}) + ${dec(b)}`, `${dec(m * x)} + ${dec(b)}`, dec(m * x + b)], [`${dec(m)}(${x}) + ${dec(b)}`, `${dec(m + x)} + ${dec(b)}`, dec(m + x + b)], 'arithmetic');
  } },
  { name: 'falling line', level: 3, topic: 'word', word: true, moves: ['compute-statistic', 'substitute', 'simplify-number'], make(r) {
    const m = pick(r, [1.5, 2.5, 0.5]), b = pick(r, [40, 50, 60]), x = pick(r, [4, 8, 10, 12]);
    return numStory('A falling regression line', 'Una recta de regresión que baja', `A regression line is y = ${b} ${M} ${dec(m)}x. Predict y when x = ${x}.`, `Una recta de regresión es y = ${b} ${M} ${dec(m)}x. Predice y cuando x = ${x}.`, `Evaluate ${b} ${M} ${dec(m)}x for x = ${x}`, [`${b} ${M} ${dec(m)}(${x})`, `${b} ${M} ${dec(m * x)}`, dec(b - m * x)], [`${b} ${M} ${dec(m)}(${x})`, `${dec(b - m)}(${x})`, dec((b - m) * x)], 'order-of-operations');
  } },
  { name: 'predict plain', level: 1, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const m = pick(r, [1.5, 2.5, 3.5, 0.5]), b = pick(r, [4, 6, 10, 12]), x = pick(r, [2, 4, 6, 8, 10]);
    return { text: `Evaluate ${dec(m)}x + ${b} for x = ${x}`, solution: [`${dec(m)}(${x}) + ${b}`, `${dec(m * x)} + ${b}`, dec(m * x + b)], sample: [`${b}(${x}) + ${dec(m)}`, `${b * x} + ${dec(m)}`, dec(b * x + m)], mistake: 'rate-start-swap' };
  } },
  { name: 'predict plain, decimals', level: 2, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const m = pick(r, [2.25, 1.75, 3.25]), b = pick(r, [4.1, 2.5, 6.3]), x = pick(r, [4, 8, 12]);
    return { text: `Evaluate ${dec(m)}x + ${dec(b)} for x = ${x}`, solution: [`${dec(m)}(${x}) + ${dec(b)}`, `${dec(m * x)} + ${dec(b)}`, dec(m * x + b)], sample: [`${dec(m)}(${x}) + ${dec(b)}`, `${dec(m + x)} + ${dec(b)}`, dec(m + x + b)], mistake: 'arithmetic' };
  } },
  { name: 'predict plain, falling', level: 3, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const m = pick(r, [1.5, 2.5, 0.5]), b = pick(r, [40, 50, 60]), x = pick(r, [4, 8, 10, 12]);
    return { text: `Evaluate ${b} ${M} ${dec(m)}x for x = ${x}`, solution: [`${b} ${M} ${dec(m)}(${x})`, `${b} ${M} ${dec(m * x)}`, dec(b - m * x)], sample: [`${b} ${M} ${dec(m)}(${x})`, `${dec(b - m)}(${x})`, dec((b - m) * x)], mistake: 'order-of-operations' };
  } }
];

module.exports = { T };
