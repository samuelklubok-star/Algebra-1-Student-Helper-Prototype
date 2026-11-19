/*
 * Part 3, extension 10 templates: vertex form (quad-vertex-form-read, quad-vertex-form-convert). The engine reads
 * "Find the vertex of y = (x − 3)² + 5" (a typed point is the answer, checked exactly; "maximum" / "minimum" when the
 * problem asks) and "Write y = x² − 6x + 5 in vertex form" (finished exactly at a(x − h)² + k). See
 * scripts/content-templates-part2.js for the shape. Wave 1 shipped one level-1 template as a smoke test ('read the
 * vertex', kept first and unchanged); Wave 2 adds three or four plain templates and one story per level for each skill. Every
 * planted slip is one the engine names: vertex-sign (h read with its sign flipped), sign-slip (k flipped, or h flipped
 * when the function is in standard form or while completing the square), complete-square-half (b squared instead of
 * half of b) and complete-square-unbalanced (the square added and never taken away). Original problems only.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const H2 = require('./content-templates-part2.js').helpers;
const { M, n, ri, nz, pick, story } = H;
const { poly } = H2;
const T = {};
// (x − 3)² / (x + 4)²: the squared group for a vertex at x = h
const sq = (h, v) => `(${v || 'x'} ${h > 0 ? M + ' ' + h : '+ ' + (-h)})²`;
const tail = (k) => (k > 0 ? `+ ${k}` : `${M} ${-k}`);
// a signed term after another: "+ 5" / "− 5"
const sg = (k) => (k >= 0 ? `+ ${k}` : `${M} ${-k}`);
// the number in front of a group: 1 → nothing, −1 → "−", 1/2 stays a fraction in parentheses
const lead = (a) => (a === 1 ? '' : a === -1 ? M : typeof a === 'string' ? `(${a})` : n(a));
// a(x − h)² + k, with no "+ 0"
const vf = (a, h, k, v) => `${lead(a)}${h ? sq(h, v) : (v || 'x') + '²'}${k ? ' ' + tail(k) : ''}`;
const pt = (h, k) => `(${n(h)}, ${n(k)})`;

// Completing the square on a x² − 2ah x + c, one move per line (the forms the engine reads; Wave 1's contract):
// a = 1: (x² − 6x + 9) − 9 + 5, then (x − 3)² − 4; a ≠ 1: a(x² − 4x) + 1 first, then a(x² − 4x + 4) − a·4 + 1.
// `name` is "y = ", "f(x) = " or "" (the engine takes the function's name off every line the same way).
function complete(name, v, a, h, c) {
  const p2 = h * h, inner = poly(1, -2 * h, 0, v), k = c - a * p2;
  if (a === 1) return { k, lines: [`${name}(${inner} + ${p2}) ${sg(-p2)} ${sg(c)}`, `${name}${vf(1, h, k, v)}`], inner, p2 };
  return { k, lines: [`${name}${lead(a)}(${inner}) ${sg(c)}`, `${name}${lead(a)}(${inner} + ${p2}) ${sg(-a * p2)} ${sg(c)}`, `${name}${vf(a, h, k, v)}`], inner, p2 };
}
// the planted slips on that work (each one the engine names; the guards keep the slip off the right line)
const slips = {
  // the square added inside and never taken away: (x² − 6x + 9) + 5, then (x − 3)² + 5
  unbalanced(name, v, a, h, c, w) {
    if (a === 1) return { sample: [`${name}(${w.inner} + ${w.p2}) ${sg(c)}`, `${name}${vf(1, h, c, v)}`], plant: 0 };
    return { sample: [w.lines[0], `${name}${lead(a)}(${w.inner} + ${w.p2}) ${sg(c)}`, `${name}${vf(a, h, c, v)}`], plant: 1 };
  },
  // b squared instead of half of b: (x² − 6x + 36) + 5 (a = 1); a(x² − 4x + 16) − 16a + c, then a(x − 4)² + … (a ≠ 1)
  half(name, v, a, h, c, w) {
    const b2 = 4 * w.p2;
    if (a === 1) return { sample: [`${name}(${w.inner} + ${b2}) ${sg(c)}`, `${name}${vf(1, 2 * h, c, v)}`], plant: 0 };
    return { sample: [w.lines[0], `${name}${lead(a)}(${w.inner} + ${b2}) ${sg(-a * b2)} ${sg(c)}`, `${name}${vf(a, 2 * h, c - a * b2, v)}`], plant: 2 };
  },
  // the sign inside the parentheses flipped on the last line: (x + 3)² − 4 for (x − 3)² − 4
  hSign(name, v, a, h, c, w) {
    const s = w.lines.slice(); s[s.length - 1] = `${name}${vf(a, -h, w.k, v)}`;
    return { sample: s, plant: s.length - 1 };
  },
  // the last number with the sign of c flipped: −9 − 5 written for −9 + 5
  kSign(name, v, a, h, c, w) {
    const k2 = -a * w.p2 - c;
    if (k2 === w.k) return null;
    const s = w.lines.slice(); s[s.length - 1] = `${name}${vf(a, h, k2, v)}`;
    return { sample: s, plant: s.length - 1 };
  }
};
function convert(text, name, v, a, h, c, slip) {
  const w = complete(name, v, a, h, c);
  if (!w.k || !c) return null;
  const s = slips[slip](name, v, a, h, c, w);
  if (!s) return null;
  return { text, solution: w.lines, sample: s.sample, plant: s.plant, mistake: slip === 'unbalanced' ? 'complete-square-unbalanced' : slip === 'half' ? 'complete-square-half' : 'sign-slip' };
}
const fn = (r) => pick(r, ['y = ', 'f(x) = ', 'g(x) = ']);

T['quad-vertex-form-read'] = [
  // the vertex of y = (x − h)² + k, read as the point (h, k); the planted slip reads h with its sign flipped
  { name: 'read the vertex', level: 1, topic: 'quadratic', moves: ['interpret'], make(r) {
    const h = nz(r, -6, 6), k = nz(r, -9, 9);
    return { text: `Find the vertex of y = ${sq(h)} ${tail(k)}`, solution: [`(${n(h)}, ${n(k)})`], sample: [`(${n(-h)}, ${n(k)})`], mistake: 'vertex-sign' };
  } },
  // level 1 (a = 1, small h and k)
  { name: 'what is the vertex', level: 1, topic: 'quadratic', moves: ['interpret'], make(r) {
    const h = nz(r, 1, 7), k = nz(r, 1, 9);
    return { text: `What is the vertex of f(x) = ${vf(1, h, k)}?`, solution: [pt(h, k)], sample: [pt(h, -k)], mistake: 'sign-slip' };
  } },
  { name: 'vertex as x and y', level: 1, topic: 'quadratic', moves: ['interpret'], make(r) {
    const h = nz(r, -7, 7), k = nz(r, -9, 9);
    return { text: `Find the vertex of y = ${vf(1, h, k)}`, solution: [`x = ${n(h)}`, `y = ${n(k)}`, pt(h, k)], sample: [`x = ${n(-h)}`, `y = ${n(k)}`, pt(-h, k)], mistake: 'vertex-sign' };
  } },
  { name: 'rope bridge', level: 1, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const h = ri(r, 4, 9), k = ri(r, 2, 8);
    return Object.assign(story('A rope bridge', 'Un puente de cuerda',
      `A rope bridge sags between two cliffs. Its height above a stream is y = ${vf(1, h, k)} feet, x feet from the left cliff. What is the vertex of this parabola?`,
      `Un puente de cuerda cuelga entre dos acantilados. Su altura sobre un arroyo es y = ${vf(1, h, k)} pies, a x pies del acantilado izquierdo. ¿Cuál es el vértice de esta parábola?`,
      `Find the vertex of y = ${vf(1, h, k)}`), { solution: [pt(h, k)], sample: [pt(-h, k)], mistake: 'vertex-sign' });
  } },
  // level 2 (a number in front, a minus in front, no k)
  { name: 'a number in front', level: 2, topic: 'quadratic', moves: ['interpret'], make(r) {
    const a = pick(r, [2, 3, 4, 5, -2, -3]), h = nz(r, -8, 8), k = nz(r, -12, 12);
    return { text: `Find the vertex of y = ${vf(a, h, k)}`, solution: [pt(h, k)], sample: [pt(-h, k)], mistake: 'vertex-sign' };
  } },
  { name: 'a minus in front', level: 2, topic: 'quadratic', moves: ['interpret'], make(r) {
    const h = nz(r, -9, -1), k = nz(r, -12, -1);
    return { text: `What is the vertex of g(x) = ${vf(-1, h, k)}?`, solution: [pt(h, k)], sample: [pt(h, -k)], mistake: 'sign-slip' };
  } },
  { name: 'no number after', level: 2, topic: 'quadratic', moves: ['interpret'], make(r) {
    const a = pick(r, [2, 3, 4, -2, -4]), h = nz(r, -9, 9);
    return { text: `Find the vertex of f(x) = ${vf(a, h, 0)}`, solution: [`x = ${n(h)}`, `y = 0`, pt(h, 0)], sample: [`x = ${n(-h)}`, `y = 0`, pt(-h, 0)], mistake: 'vertex-sign' };
  } },
  { name: 'bake sale profit', level: 2, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const h = ri(r, 3, 9), k = 10 * ri(r, 4, 9);
    return Object.assign(story('Bake sale profit', 'Ganancia de la venta de pasteles',
      `A bake sale's profit is p(x) = ${vf(-1, h, k)} dollars when each pie costs x dollars. What is the vertex of this parabola?`,
      `La ganancia de una venta de pasteles es p(x) = ${vf(-1, h, k)} dólares cuando cada pastel cuesta x dólares. ¿Cuál es el vértice de esta parábola?`,
      `Find the vertex of p(x) = ${vf(-1, h, k)}`), { solution: [pt(h, k)], sample: [pt(-h, k)], mistake: 'vertex-sign' });
  } },
  // level 3 (standard form first; the vertex and whether it is a maximum or a minimum)
  // the number written first (k + a(x − h)²) or a fraction in front: still vertex form, read the same way. (A function in
  // standard form is quad-axis-vertex's: StepCheckData.skillsFor files it there, so this skill keeps to vertex form.)
  { name: 'number first', level: 3, topic: 'quadratic', moves: ['interpret'], make(r) {
    const a = pick(r, [2, 3, 4, -2, -3, -5]), h = nz(r, -9, 9), k = nz(r, -15, 15);
    return { text: `Find the vertex of y = ${n(k)} ${a > 0 ? '+' : M} ${lead(Math.abs(a))}${sq(h)}`, solution: [pt(h, k)], sample: [pt(-h, k)], mistake: 'vertex-sign' };
  } },
  { name: 'vertex and max or min', level: 3, topic: 'quadratic', moves: ['interpret'], make(r) {
    const a = pick(r, [2, 3, -2, -3, -1, 4]), h = nz(r, -9, 9), k = nz(r, -15, 15), w = a > 0 ? 'minimum' : 'maximum';
    return { text: `What is the vertex of f(x) = ${vf(a, h, k)}, and is it a maximum or a minimum?`, solution: [`${pt(h, k)}, ${w}`], sample: [`${pt(-h, k)}, ${w}`], mistake: 'vertex-sign' };
  } },
  { name: 'a fraction in front', level: 3, topic: 'quadratic', moves: ['interpret'], make(r) {
    const a = pick(r, ['1/2', '1/3', '3/4']), neg = r() < 0.5, h = nz(r, -9, 9), k = nz(r, -12, 12);
    return { text: `What is the vertex of g(x) = ${neg ? M : ''}(${a})${sq(h)} ${tail(k)}?`, solution: [`x = ${n(h)}`, `y = ${n(k)}`, pt(h, k)], sample: [`x = ${n(h)}`, `y = ${n(-k)}`, pt(h, -k)], mistake: 'sign-slip' };
  } },
  { name: 'say max or min', level: 3, topic: 'quadratic', moves: ['interpret'], make(r) {
    const a = pick(r, [-1, -2, 2, 5, -5]), h = nz(r, -9, 9), k = nz(r, -20, 20), w = a > 0 ? 'minimum' : 'maximum';
    return { text: `Find the vertex and say whether it is a maximum or a minimum: y = ${vf(a, h, k)}`, solution: [`${pt(h, k)}, ${w}`], sample: [`${pt(h, -k)}, ${w}`], mistake: 'sign-slip' };
  } },
  { name: 'thrown ball', level: 3, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const h = ri(r, 1, 3), k = 16 * h * h + ri(r, 3, 9);
    return Object.assign(story('A thrown ball', 'Una pelota lanzada',
      `A ball is thrown up from a roof. Its height after t seconds is h(t) = ${vf(-16, h, k, 't')} feet. What is the vertex, and is it a maximum or a minimum?`,
      `Lanzan una pelota hacia arriba desde un techo. Su altura después de t segundos es h(t) = ${vf(-16, h, k, 't')} pies. ¿Cuál es el vértice, y es un máximo o un mínimo?`,
      `Find the vertex of h(t) = ${vf(-16, h, k, 't')}, and is it a maximum or a minimum?`), { solution: [`${pt(h, k)}, maximum`], sample: [`${pt(-h, k)}, maximum`], mistake: 'vertex-sign' });
  } }
];

// reading the vertex off vertex form is reading a point ("Plot or read a point", with shapeWhy's sentence for it), and
// saying maximum or minimum is deciding the type; neither is a story's meaning (review 4b-11)
T['quad-vertex-form-read'].forEach((t) => { if (!t.word) t.steps = (c) => c.solution.map((l) => (/[a-z]{3}/i.test(l.replace(/^[xy] =/, '')) ? 'classify' : 'plot')); });

T['quad-vertex-form-convert'] = [
  // level 1: a = 1, (x − h)² + k with small positive h and k
  { name: 'complete the square, plus k', level: 1, topic: 'quadratic', moves: ['complete-square', 'rewrite-form'], make(r) {
    const h = ri(r, 1, 5), k = ri(r, 1, 9);
    return convert(`Rewrite in vertex form: y = ${poly(1, -2 * h, h * h + k)}`, 'y = ', 'x', 1, h, h * h + k, 'unbalanced');
  } },
  { name: 'write in vertex form', level: 1, topic: 'quadratic', moves: ['complete-square', 'rewrite-form'], make(r) {
    const k = ri(r, 1, 9), h = ri(r, 1, 5), name = fn(r);
    return convert(`Write ${name}${poly(1, -2 * h, h * h + k)} in vertex form`, name, 'x', 1, h, h * h + k, 'half');
  } },
  { name: 'complete the square to write', level: 1, topic: 'quadratic', moves: ['complete-square', 'rewrite-form'], make(r) {
    const k = ri(r, 1, 9), h = ri(r, 1, 5);
    return convert(`Complete the square to write f(x) = ${poly(1, -2 * h, h * h + k)} in vertex form`, 'f(x) = ', 'x', 1, h, h * h + k, 'hSign');
  } },
  { name: 'running cost', level: 1, topic: 'word', word: true, moves: ['complete-square', 'rewrite-form'], make(r) {
    const h = ri(r, 2, 6), k = ri(r, 5, 20), c = h * h + k, f = `${poly(1, -2 * h, c)}`;
    const cv = convert(`Write m(x) = ${f} in vertex form`, 'm(x) = ', 'x', 1, h, c, 'unbalanced');
    return cv && Object.assign(story('Running a machine', 'Hacer funcionar una máquina',
      `A machine costs m(x) = ${f} dollars an hour to run at speed x. Write m(x) in vertex form, so the lowest cost is easy to read.`,
      `Hacer funcionar una máquina a la velocidad x cuesta m(x) = ${f} dólares por hora. Escribe m(x) en forma de vértice, para leer fácilmente el costo más bajo.`,
      cv.text), { solution: cv.solution, sample: cv.sample, plant: cv.plant, mistake: cv.mistake });
  } },
  // level 2: a = 1 with a negative h or k (or both), the plus sign inside
  { name: 'vertex left of zero', level: 2, topic: 'quadratic', moves: ['complete-square', 'rewrite-form'], make(r) {
    const h = -ri(r, 1, 7), k = nz(r, -12, 12);
    return convert(`Rewrite in vertex form: y = ${poly(1, -2 * h, h * h + k)}`, 'y = ', 'x', 1, h, h * h + k, 'hSign');
  } },
  { name: 'vertex below zero', level: 2, topic: 'quadratic', moves: ['complete-square', 'rewrite-form'], make(r) {
    const h = nz(r, -7, 7), k = -ri(r, 1, 12), name = fn(r);
    return convert(`Write ${name}${poly(1, -2 * h, h * h + k)} in vertex form`, name, 'x', 1, h, h * h + k, 'kSign');
  } },
  { name: 'half of an even b', level: 2, topic: 'quadratic', moves: ['complete-square', 'rewrite-form'], make(r) {
    const h = -ri(r, 2, 8), k = nz(r, -15, 15);
    return convert(`Complete the square to write y = ${poly(1, -2 * h, h * h + k)} in vertex form`, 'y = ', 'x', 1, h, h * h + k, 'half');
  } },
  { name: 'dolphin dive', level: 2, topic: 'word', word: true, moves: ['complete-square', 'rewrite-form'], make(r) {
    const h = ri(r, 2, 4), k = -ri(r, 2, h * h - 1), c = h * h + k, f = poly(1, -2 * h, c, 't');
    const cv = convert(`Write d(t) = ${f} in vertex form`, 'd(t) = ', 't', 1, h, c, 'kSign');
    return cv && Object.assign(story('A dolphin dive', 'El salto de un delfín',
      `A dolphin dives and comes back up. Its height above the water is d(t) = ${f} feet after t seconds. Write d(t) in vertex form.`,
      `Un delfín se sumerge y vuelve a subir. Su altura sobre el agua es d(t) = ${f} pies después de t segundos. Escribe d(t) en forma de vértice.`,
      cv.text), { solution: cv.solution, sample: cv.sample, plant: cv.plant, mistake: cv.mistake });
  } },
  // level 3: a ≠ 1 (factor a out of the x terms first), integer h
  { name: 'a number in front', level: 3, topic: 'quadratic', moves: ['rewrite-form', 'complete-square', 'rewrite-form'], steps: (c) => (c.solution.length === 3 ? ['factor', 'complete-square', 'rewrite-form'] : null), make(r) {
    const a = pick(r, [2, 3, 4, 5]), h = nz(r, -4, 4), c = nz(r, -9, 9);
    return convert(`Rewrite in vertex form: f(x) = ${poly(a, -2 * a * h, c)}`, 'f(x) = ', 'x', a, h, c, pick(r, ['unbalanced', 'half']));
  } },
  { name: 'a minus in front', level: 3, topic: 'quadratic', moves: ['rewrite-form', 'complete-square', 'rewrite-form'], steps: (c) => (c.solution.length === 3 ? ['factor', 'complete-square', 'rewrite-form'] : null), make(r) {
    const a = pick(r, [-1, -2, -3]), h = nz(r, -5, 5), c = nz(r, -9, 9);
    return convert(`Write y = ${poly(a, -2 * a * h, c)} in vertex form`, 'y = ', 'x', a, h, c, pick(r, ['unbalanced', 'hSign']));
  } },
  { name: 'a number in front, no name', level: 3, topic: 'quadratic', moves: ['rewrite-form', 'complete-square', 'rewrite-form'], steps: (c) => (c.solution.length === 3 ? ['factor', 'complete-square', 'rewrite-form'] : null), make(r) {
    const a = pick(r, [2, 3, -2]), h = nz(r, -4, 4), c = nz(r, -9, 9);
    return convert(`Complete the square to write ${poly(a, -2 * a * h, c)} in vertex form`, '', 'x', a, h, c, pick(r, ['hSign', 'kSign']));
  } },
  { name: 'ball from a roof', level: 3, topic: 'word', word: true, moves: ['rewrite-form', 'complete-square', 'rewrite-form'], steps: (c) => (c.solution.length === 3 ? ['factor', 'complete-square', 'rewrite-form'] : null), make(r) {
    const h = ri(r, 1, 3), c = ri(r, 4, 30), f = poly(-16, 32 * h, c, 't');
    const cv = convert(`Write h(t) = ${f} in vertex form`, 'h(t) = ', 't', -16, h, c, 'unbalanced');
    return cv && Object.assign(story('A ball from a roof', 'Una pelota desde un techo',
      `A ball is thrown up from a roof. Its height after t seconds is h(t) = ${f} feet. Write h(t) in vertex form to find its highest point.`,
      `Lanzan una pelota hacia arriba desde un techo. Su altura después de t segundos es h(t) = ${f} pies. Escribe h(t) en forma de vértice para hallar su punto más alto.`,
      cv.text), { solution: cv.solution, sample: cv.sample, plant: cv.plant, mistake: cv.mistake });
  } }
];

// The engine reads both skills now (Part 3, extension 10), so neither is dropped. Deleting the old part-2 entries here
// (before the merge in scripts/content-templates.js runs) keeps the registration to one line.
delete require('./content-templates-part2.js').dropped['quad-vertex-form-read'];
delete require('./content-templates-part2.js').dropped['quad-vertex-form-convert'];
const dropped = {};

module.exports = { T, dropped };
