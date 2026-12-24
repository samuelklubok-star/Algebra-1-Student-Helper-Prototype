/*
 * Part 4 templates, extension 6 (graphs; Part 4, item 15a): the 16 skills whose answer is a graph, a point or what a
 * graph shows. Same shape as scripts/content-templates-part2.js. The engine reads every problem below as kind 'graph'
 * (src/engine.js, readGraph) and judges every line exactly: a point is on a graph when the rule gives exactly that y.
 * Every answer is a typed line ("(2, 3)", "through (0, 1) and (1, 3)", "dashed line y = 2x − 1, shaded above",
 * "domain: −2 ≤ x ≤ 3", "open dot at (2, 3)", "B"); the grid the page adds later only writes these same lines.
 * A solution's last line is a whole answer by itself (it is the check-up item's answer), so a multi-part answer ends
 * with every part on one line, parts joined by ";". Spanish: src/examples.js esProblem translates every problem form
 * below (test/examples.js checks the Spanish reads the same); a story carries its own Spanish.
 * Planted slips: coordinates-swapped, sign-slip (a sign or a direction), slope-flipped, arithmetic (a y the rule does
 * not give), boundary-dashed-solid, shaded-wrong-side, inequality-endpoint, inequality-flip, input-output-swap,
 * intercept-axis-swap, interval-uses-y, vertex-sign, shift-direction, add-vs-multiply, compare-wrong-feature; a
 * multiple-choice pick ("B") has no named slip ('other'). A swapped point is planted only when the swap is not itself
 * an answer (never on a point like (3, 3), never on another point of the answer).
 * Every skill here is a "fill" skill: scripts/content-gen.js gives each its own random stream (FILL), so these draws
 * never shift another skill's problems, items or examples. Original problems only.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { M, n, ri, pick, nz, gcd, story } = H;
const T = {};

const pt = (x, y) => `(${n(x)}, ${n(y)})`;
const pts = (list) => list.map((p) => pt(p[0], p[1])).join(', ');
// a slope p/q as text in front of x: "", "−", "3", "(2/3)", "−(2/3)"
function slopeText(p, q) {
  const g = gcd(p, q) || 1; p /= g; q /= g;
  if (q === 1) return p === 1 ? '' : p === -1 ? M : n(p);
  return (p < 0 ? M : '') + '(' + Math.abs(p) + '/' + q + ')';
}
const plus = (b) => (b === 0 ? '' : b > 0 ? ' + ' + b : ' ' + M + ' ' + (-b));
// the right side of y = (p/q)x + b
const rhs = (p, q, b) => (p === 0 ? n(b) : slopeText(p, q) + 'x' + plus(b));
const yEq = (p, q, b) => 'y = ' + rhs(p, q, b);
const fnum = (v) => { const r = Math.round(v); if (Math.abs(v - r) < 1e-9) return n(r); for (let d = 2; d <= 12; d++) { const k = Math.round(v * d); if (Math.abs(v * d - k) < 1e-9) { const g = gcd(k, d); return n(k / g) + '/' + (d / g); } } return n(v); };
const units = (k) => (k === 1 ? 'unit' : 'units'), unidades = (k) => (k === 1 ? 'unidad' : 'unidades');
const OPS = ['>', '<', '≥', '≤'];
const strict = (op) => op === '>' || op === '<';
const above = (op) => op === '>' || op === '≥';
const flipOp = { '>': '<', '<': '>', '≥': '≤', '≤': '≥' };
const otherEnd = { '>': '≥', '≥': '>', '<': '≤', '≤': '<' };
const kindWord = (op) => (strict(op) ? 'dashed' : 'solid');
const sideWord = (op) => (above(op) ? 'above' : 'below');
const desc = (op, line) => `${kindWord(op)} line ${line}, shaded ${sideWord(op)}`;
// shuffle a small list with the template's random stream
const shuffle = (r, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

// The words of a plotting question as a check-up item (step Q9): the check-up takes one typed answer and draws no grid,
// so it asks for the point ("Write it like (x, y)."), never to plot one. `asked` on a candidate is [English, Spanish];
// scripts/content-gen.js puts them on the item (`ask: true`) and the problem's own text stays what the engine checks. The
// practice problems keep "Plot ...": there the grid is on the page.
// A number on a number line is asked by the whole numbers beside it, so the answer is never just copied from the words.
const between = (v) => {
  const lo = Math.floor(v), part = v - lo, a = n(lo), b = n(lo + 1);
  if (!part) { const from = v > 0 ? -2 : 2, d = Math.abs(v - from); return [`Start at ${n(from)} on a number line and move ${d} units to the ${v > from ? 'right' : 'left'}. What number do you land on?`, `Empieza en ${n(from)} en una recta numérica y avanza ${d} unidades a la ${v > from ? 'derecha' : 'izquierda'}. ¿A qué número llegas?`]; }
  if (part === 0.5) return [`What number is halfway between ${a} and ${b} on a number line?`, `¿Qué número está justo a la mitad entre ${a} y ${b} en una recta numérica?`];
  return [`What number is ${part < 0.5 ? 'one quarter' : 'three quarters'} of the way from ${a} to ${b} on a number line?`, `¿Qué número está a ${part < 0.5 ? 'un cuarto' : 'tres cuartos'} del camino de ${a} a ${b} en una recta numérica?`];
};

// ======================================================================= foundations: plot and read points
T['found-plot-points'] = [
  // ---------------------------------------------------------------- easy: a point from the origin, a number on a line
  { name: 'from the origin', level: 1, topic: 'number', moves: ['plot'], make(r) {
    const dx = nz(r, -8, 8), dy = nz(r, -8, 8); if (dx === dy) return null;
    return { text: `Plot the point that is ${Math.abs(dx)} ${units(Math.abs(dx))} to the ${dx > 0 ? 'right' : 'left'} of the origin and ${Math.abs(dy)} ${units(Math.abs(dy))} ${dy > 0 ? 'up' : 'down'}.`,
      asked: [`A point is ${Math.abs(dx)} ${units(Math.abs(dx))} to the ${dx > 0 ? 'right' : 'left'} of the origin and ${Math.abs(dy)} ${units(Math.abs(dy))} ${dy > 0 ? 'up' : 'down'}. Write it like (x, y).`,
        `Un punto está ${Math.abs(dx)} ${unidades(Math.abs(dx))} a la ${dx > 0 ? 'derecha' : 'izquierda'} del origen y ${Math.abs(dy)} ${unidades(Math.abs(dy))} hacia ${dy > 0 ? 'arriba' : 'abajo'}. Escríbelo como (x, y).`],
      solution: [pt(dx, dy)], sample: [pt(dy, dx)], mistake: 'coordinates-swapped' };
  } },
  { name: 'a number on a number line', level: 1, topic: 'number', moves: ['plot'], make(r) {
    const v = nz(r, -9, 9) + pick(r, [0, 0.5]); if (v === 0) return null;
    return { text: `Plot ${n(v)} on a number line.`, asked: between(v), solution: [`point at ${n(v)}`], sample: [`point at ${n(-v)}`], mistake: 'sign-slip' };
  } },
  { name: 'a cold morning (story)', level: 1, topic: 'word', word: true, moves: ['plot'], make(r) {
    const k = ri(r, 2, 15);
    return Object.assign(story('A cold morning', 'Una mañana fría',
      `At dawn it is ${k} degrees below zero. Plot that temperature on a number line.`,
      `Al amanecer la temperatura es de ${k} grados bajo cero. Ubica la temperatura en una recta numérica.`,
      `Plot ${n(-k)} on a number line.`), { solution: [n(-k)], sample: [String(k)], mistake: 'sign-slip' });
  } },
  // ---------------------------------------------------------------- typical: points from a rule or a table
  { name: 'points of a line', level: 2, topic: 'number', moves: ['substitute', 'plot', 'plot'], make(r) {
    const m = nz(r, -3, 3), b = ri(r, -5, 5), x0 = pick(r, [0, -1]), xs = [x0, x0 + 1, x0 + 2], P = xs.map((x) => [x, m * x + b]);
    const slip = r() < 0.5, bad = slip ? [P[1][0], P[1][1] + pick(r, [1, -1])] : [P[1][1], P[1][0]];
    if (!slip && (P[1][0] === P[1][1] || P.some((q) => q[0] === bad[0] && q[1] === bad[1]))) return null;
    return { text: `Plot the points of ${yEq(m, 1, b)} for x = ${n(xs[0])}, ${n(xs[1])} and ${n(xs[2])}.`,
      asked: [`Write the three points of ${yEq(m, 1, b)} for x = ${n(xs[0])}, ${n(xs[1])} and ${n(xs[2])}. Write each one like (x, y).`, `Escribe los tres puntos de ${yEq(m, 1, b)} para x = ${n(xs[0])}, ${n(xs[1])} y ${n(xs[2])}. Escribe cada uno como (x, y).`],
      solution: [pt(P[0][0], P[0][1]), pt(P[1][0], P[1][1]), pts(P)], sample: [pt(P[0][0], P[0][1]), pt(bad[0], bad[1])],
      mistake: slip ? 'arithmetic' : 'coordinates-swapped' };
  } },
  { name: 'points in a table', level: 2, topic: 'number', moves: ['read-table', 'plot', 'plot'], make(r) {
    const xs = shuffle(r, [-4, -3, -2, -1, 1, 2, 3, 4, 5]).slice(0, 3), ys = xs.map(() => nz(r, -6, 6)), P = xs.map((x, i) => [x, ys[i]]);
    const bad = [P[1][1], P[1][0]];
    if (P[1][0] === P[1][1] || P.some((q) => q[0] === bad[0] && q[1] === bad[1])) return null;
    return { text: `Plot the points in the table x: ${xs.map(n).join(', ')}; y: ${ys.map(n).join(', ')}.`,
      asked: [`A table has x: ${xs.map(n).join(', ')}; y: ${ys.map(n).join(', ')}. Write its three points like (x, y).`, `Una tabla tiene x: ${xs.map(n).join(', ')}; y: ${ys.map(n).join(', ')}. Escribe sus tres puntos como (x, y).`],
      solution: [pt(P[0][0], P[0][1]), pt(P[1][0], P[1][1]), pts(P)], sample: [pt(P[0][0], P[0][1]), pt(bad[0], bad[1])], mistake: 'coordinates-swapped' };
  } },
  { name: 'a game piece (story)', level: 2, topic: 'word', word: true, moves: ['plot'], make(r) {
    const a = ri(r, 2, 8), b = ri(r, 2, 8); if (a === b) return null;
    return Object.assign(story('A game piece', 'Una ficha de juego',
      `A game piece starts at (0, 0) on a grid. It moves ${a} squares to the right and ${b} squares down. Plot where it ends.`,
      `Una ficha empieza en (0, 0) en una cuadrícula. Se mueve ${a} cuadros a la derecha y ${b} cuadros hacia abajo. Ubica dónde termina.`,
      `Plot the point that is ${a} units to the right of the origin and ${b} units down.`), { solution: [pt(a, -b)], sample: [pt(-b, a)], mistake: 'coordinates-swapped' });
  } },
  // ---------------------------------------------------------------- harder: a point that moves, a fraction on a line
  { name: 'a point moves', level: 3, topic: 'number', moves: ['plot', 'plot'], make(r) {
    const x0 = nz(r, -6, 6), y0 = nz(r, -6, 6), a = ri(r, 2, 7), b = ri(r, 2, 7), L = r() < 0.5, U = r() < 0.5;
    const dx = L ? -a : a, dy = U ? b : -b, mid = [x0 + dx, y0], end = [x0 + dx, y0 + dy];
    return { text: `The point ${pt(x0, y0)} moves ${a} units to the ${L ? 'left' : 'right'} and ${b} units ${U ? 'up' : 'down'}. Where does it land?`,
      solution: [pt(mid[0], mid[1]), pt(end[0], end[1])], sample: [pt(mid[0], mid[1]), pt(end[0], y0 - dy)], mistake: 'sign-slip' };
  } },
  { name: 'a fraction on a number line', level: 3, topic: 'number', moves: ['simplify-number', 'plot'], make(r) {
    const q = pick(r, [2, 4]), p = pick(r, [1, 3, 5, 7, 9, 11]) * (r() < 0.6 ? -1 : 1), v = p / q; if (Math.abs(v) > 9 || gcd(p, q) !== 1) return null;
    return { text: `Plot ${n(p)}/${q} on a number line.`, asked: between(v), solution: [`${n(p)}/${q} = ${n(v)}`, `point at ${n(v)}`], sample: [`${n(p)}/${q} = ${n(v)}`, `point at ${n(-v)}`], mistake: 'sign-slip' };
  } },
  { name: 'a treasure map (story)', level: 3, topic: 'word', word: true, moves: ['plot'], make(r) {
    const a = ri(r, 2, 9), b = ri(r, 2, 9); if (a === b) return null;
    return Object.assign(story('A treasure map', 'Un mapa del tesoro',
      `On a map grid the well is at (0, 0), east is right and north is up. The treasure is ${a} steps west and ${b} steps north of the well. Plot the treasure.`,
      `En un mapa con cuadrícula el pozo está en (0, 0), el este es la derecha y el norte es arriba. El tesoro está ${a} pasos al oeste y ${b} pasos al norte del pozo. Ubica el tesoro.`,
      `Plot the point that is ${a} units to the left of the origin and ${b} units up.`), { solution: [pt(-a, b)], sample: [pt(a, b)], mistake: 'sign-slip' });
  } }
];

// ======================================================================= linear functions: graph a line
T['linf-graph-slope-intercept'] = [
  { name: 'whole slope', level: 1, topic: 'linear', moves: ['plot', 'plot', 'graph'], make(r) {
    const m = pick(r, [2, 3, 4, -2, -3]), b = nz(r, -6, 6);
    return { text: `Graph ${yEq(m, 1, b)}.`, solution: [pt(0, b), pt(1, m + b), `through ${pt(0, b)} and ${pt(1, m + b)}`],
      sample: [pt(0, b), pt(m, b + 1)], mistake: 'slope-flipped' };
  } },
  { name: 'slope sign', level: 1, topic: 'linear', moves: ['plot', 'plot', 'graph'], make(r) {
    const m = -pick(r, [2, 3, 4]), b = nz(r, -6, 6);
    return { text: `Graph ${yEq(m, 1, b)}.`, solution: [pt(0, b), pt(1, m + b), `through ${pt(0, b)} and ${pt(1, m + b)}`],
      sample: [pt(0, b), pt(1, b - m)], mistake: 'sign-slip' };
  } },
  { name: 'a phone plan (story)', level: 1, topic: 'word', word: true, moves: ['plot', 'plot', 'graph'], make(r) {
    const m = ri(r, 2, 6), b = ri(r, 10, 30);
    return Object.assign(story('A phone plan', 'Un plan de teléfono',
      `A phone plan costs $${b} plus $${m} for each gigabyte. Let y be the cost for x gigabytes, so ${yEq(m, 1, b)}. Graph the cost line.`,
      `Un plan de teléfono cuesta $${b} más $${m} por cada gigabyte. Sea y el costo de x gigabytes, así que ${yEq(m, 1, b)}. Grafica la recta del costo.`,
      `Graph ${yEq(m, 1, b)}.`), { solution: [pt(0, b), pt(1, m + b), `through ${pt(0, b)} and ${pt(1, m + b)}`], sample: [pt(0, b), pt(m, b + 1)], mistake: 'slope-flipped' });
  } },
  { name: 'fraction slope', level: 2, topic: 'linear', moves: ['plot', 'plot', 'graph'], make(r) {
    const q = pick(r, [2, 3, 4, 5]), p = nz(r, -5, 5), b = ri(r, -6, 6);
    if (gcd(p, q) !== 1 || Math.abs(p) === q || q === 1) return null;
    return { text: `Graph ${yEq(p, q, b)}.`, solution: [pt(0, b), pt(q, b + p), `through ${pt(0, b)} and ${pt(q, b + p)}`],
      sample: [pt(0, b), pt(p, b + q)], mistake: 'slope-flipped' };
  } },
  { name: 'vertical or horizontal', level: 2, topic: 'linear', moves: ['plot', 'plot', 'graph'], make(r) {
    const a = nz(r, -7, 7), b = pick(r, [2, 3, -2, 4]);
    if (r() < 0.5) return { text: `Graph x = ${n(a)}.`, solution: [pt(a, 0), pt(a, b), `through ${pt(a, 0)} and ${pt(a, b)}`], sample: [pt(0, a)], mistake: 'coordinates-swapped' };
    return { text: `Graph y = ${n(a)}.`, solution: [pt(0, a), pt(b, a), `through ${pt(0, a)} and ${pt(b, a)}`], sample: [pt(a, 0)], mistake: 'coordinates-swapped' };
  } },
  { name: 'a draining tank (story)', level: 2, topic: 'word', word: true, moves: ['plot', 'plot', 'graph'], make(r) {
    const m = -ri(r, 2, 5), b = ri(r, 20, 60);
    return Object.assign(story('A draining tank', 'Un tanque que se vacía',
      `A tank holds ${b} liters and drains ${-m} liters each minute. Let y be the liters left after x minutes, so ${yEq(m, 1, b)}. Graph the line.`,
      `Un tanque tiene ${b} litros y pierde ${-m} litros cada minuto. Sea y el número de litros que quedan después de x minutos, así que ${yEq(m, 1, b)}. Grafica la recta.`,
      `Graph ${yEq(m, 1, b)}.`), { solution: [pt(0, b), pt(1, b + m), `through ${pt(0, b)} and ${pt(1, b + m)}`], sample: [pt(0, b), pt(1, b - m)], mistake: 'sign-slip' });
  } },
  { name: 'standard form', level: 3, topic: 'linear', moves: ['undo-add-sub', 'plot', 'graph'], make(r) {
    const B = pick(r, [1, 2, 3]), m = nz(r, -3, 3), b = nz(r, -6, 6), A = -m * B, C = b * B;
    if (m === 0) return null;
    const left = (A === 1 ? 'x' : A === -1 ? M + 'x' : n(A) + 'x') + (B === 1 ? ' + y' : ' + ' + B + 'y');
    return { text: `Graph ${left} = ${n(C)}.`, solution: [yEq(m, 1, b), pt(0, b), `through ${pt(0, b)} and ${pt(1, b + m)}`],
      sample: [yEq(-m, 1, b)], mistake: 'sign-slip' };
  } },
  { name: 'a point and a slope', level: 3, topic: 'linear', moves: ['substitute', 'rewrite-form'], make(r) {
    const x1 = nz(r, -5, 5), y1 = nz(r, -5, 5), m = pick(r, [2, 3, -2, -3, 4]), b = y1 - m * x1;
    if (Math.abs(b) > 15) return null;
    const xp = x1 < 0 ? `x + ${-x1}` : `x ${M} ${x1}`, yp = y1 < 0 ? `y + ${-y1}` : `y ${M} ${y1}`;
    return { text: `Graph the line through ${pt(x1, y1)} with slope ${n(m)}.`, solution: [`${yp} = ${n(m)}(${xp})`, yEq(m, 1, b)],
      sample: [`${yp} = ${slopeText(m < 0 ? -1 : 1, Math.abs(m))}(${xp})`], mistake: 'slope-flipped' };
  } },
  { name: 'tickets (story)', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'plot', 'graph'], make(r) {
    const k = ri(r, 2, 4), a = 2 * k, C = pick(r, [24, 30, 36, 40, 48]); if (C % 2) return null;
    const m = -k, b = C / 2;
    return Object.assign(story('Snack money', 'Dinero para meriendas',
      `Juice costs $${a} and a muffin costs $2. Let x be the juices and y the muffins Lee buys with exactly $${C}, so ${a}x + 2y = ${C}. Graph the line.`,
      `Un jugo cuesta $${a} y un panquecito cuesta $2. Sea x el número de jugos y y el número de panquecitos que Lee compra con exactamente $${C}, así que ${a}x + 2y = ${C}. Grafica la recta.`,
      `Graph ${a}x + 2y = ${C}.`), { solution: [yEq(m, 1, b), pt(0, b), `through ${pt(0, b)} and ${pt(1, b + m)}`], sample: [yEq(-m, 1, b)], mistake: 'sign-slip' });
  } }
];

// ======================================================================= linear functions: slope from a graph
const slopeRead = (P, Q) => `The graph shows the line through ${pt(P[0], P[1])} and ${pt(Q[0], Q[1])}. What is its slope?`;
const sub = (a, b) => `${n(a)} ${M} ${b < 0 ? '(' + n(b) + ')' : b}`;
T['linf-slope-graph'] = [
  { name: 'whole slope', level: 1, topic: 'linear', moves: ['unit-rate', 'simplify-number', 'simplify-number'], make(r) {
    const m = pick(r, [2, 3, 4, 5]), x1 = ri(r, -3, 2), dx = ri(r, 2, 4), y1 = ri(r, -5, 5), P = [x1, y1], Q = [x1 + dx, y1 + m * dx];
    return { text: slopeRead(P, Q), solution: [`(${sub(Q[1], P[1])})/(${sub(Q[0], P[0])})`, `${m * dx}/${dx}`, String(m)],
      sample: [`(${sub(Q[0], P[0])})/(${sub(Q[1], P[1])})`], mistake: 'slope-flipped' };
  } },
  { name: 'negative slope', level: 1, topic: 'linear', moves: ['unit-rate', 'simplify-number', 'simplify-number'], make(r) {
    const m = -pick(r, [2, 3, 4]), x1 = ri(r, -4, 1), dx = ri(r, 2, 3), y1 = ri(r, 0, 8), P = [x1, y1], Q = [x1 + dx, y1 + m * dx];
    return { text: slopeRead(P, Q), solution: [`(${sub(Q[1], P[1])})/(${sub(Q[0], P[0])})`, `${n(m * dx)}/${dx}`, n(m)],
      sample: [`(${sub(P[1], Q[1])})/(${sub(Q[0], P[0])})`], mistake: 'sign-slip' };
  } },
  { name: 'a plant (story)', level: 1, topic: 'word', word: true, moves: ['unit-rate', 'simplify-number'], make(r) {
    const m = pick(r, [2, 3]), b = ri(r, 3, 9), w = ri(r, 3, 6);
    return Object.assign(story('A growing plant', 'Una planta que crece',
      `A graph shows a plant's height in centimeters after x weeks. It is a line through ${pt(0, b)} and ${pt(w, b + m * w)}. What is the slope of the line?`,
      `Una gráfica muestra la altura de una planta en centímetros después de x semanas. Es una recta que pasa por ${pt(0, b)} y ${pt(w, b + m * w)}. ¿Cuál es la pendiente de la recta?`,
      slopeRead([0, b], [w, b + m * w])), { solution: [`${m * w}/${w}`, String(m)], sample: [`${w}/${m * w}`], mistake: 'slope-flipped' });
  } },
  { name: 'fraction slope', level: 2, topic: 'linear', moves: ['unit-rate', 'simplify-number'], make(r) {
    const q = pick(r, [3, 4, 5]), p = nz(r, -4, 4), x1 = ri(r, -4, 2), y1 = ri(r, -4, 4), P = [x1, y1], Q = [x1 + q, y1 + p];
    if (gcd(p, q) !== 1 || Math.abs(p) === q || Math.abs(p) === 1) return null;
    return { text: slopeRead(P, Q), solution: [`(${sub(Q[1], P[1])})/(${sub(Q[0], P[0])})`, `${n(p)}/${q}`],
      sample: [`(${sub(Q[0], P[0])})/(${sub(Q[1], P[1])})`], mistake: 'slope-flipped' };
  } },
  { name: 'rise and run', level: 2, topic: 'linear', moves: ['unit-rate', 'unit-rate', 'simplify-number'], make(r) {
    const m = pick(r, [2, 3, -2, -3, 4]), dx = ri(r, 2, 4), x1 = ri(r, -3, 3), y1 = ri(r, -4, 4), P = [x1, y1], Q = [x1 + dx, y1 + m * dx];
    return { text: slopeRead(P, Q), solution: [`rise = ${n(m * dx)}`, `run = ${dx}`, `m = ${n(m * dx)}/${dx} = ${n(m)}`],
      sample: [`rise = ${dx}`], mistake: 'slope-flipped' };
  } },
  { name: 'a hike (story)', level: 2, topic: 'word', word: true, moves: ['unit-rate', 'simplify-number'], make(r) {
    const m = pick(r, [150, 200, 250]), b = pick(r, [300, 400, 500]), h = ri(r, 2, 4);
    return Object.assign(story('A hike', 'Una caminata',
      `A graph of a hiker's height in meters after x hours is a line through ${pt(0, b)} and ${pt(h, b + m * h)}. What is the slope of the line?`,
      `Una gráfica de la altura de una excursionista en metros después de x horas es una recta que pasa por ${pt(0, b)} y ${pt(h, b + m * h)}. ¿Cuál es la pendiente de la recta?`,
      slopeRead([0, b], [h, b + m * h])), { solution: [`${m * h}/${h}`, String(m)], sample: [`${h}/${m * h}`, fnum(h / (m * h))], mistake: 'slope-flipped' });
  } },
  { name: 'negative points', level: 3, topic: 'linear', moves: ['unit-rate', 'simplify-number', 'simplify-number'], make(r) {
    const q = pick(r, [2, 3, 4]), p = nz(r, -7, 7), x1 = -ri(r, 2, 6), y1 = -ri(r, 1, 6), P = [x1, y1], Q = [x1 + q, y1 + p];
    if (gcd(p, q) !== 1 || Math.abs(p) === q || Math.abs(p) === 1) return null;
    return { text: slopeRead(P, Q), solution: [`(${sub(Q[1], P[1])})/(${sub(Q[0], P[0])})`, `${n(p)}/${q}`],
      sample: [`(${sub(P[1], Q[1])})/(${sub(Q[0], P[0])})`], mistake: 'sign-slip' };
  } },
  { name: 'points read in the other order', level: 3, topic: 'linear', moves: ['unit-rate', 'simplify-number', 'simplify-number'], make(r) {
    const m = pick(r, [3, 4, 5, -4, -5]), dx = ri(r, 2, 3), x1 = ri(r, 1, 6), y1 = ri(r, -6, 6), P = [x1, y1], Q = [x1 - dx, y1 - m * dx];
    return { text: slopeRead(P, Q), solution: [`(${sub(Q[1], P[1])})/(${sub(Q[0], P[0])})`, `${n(-m * dx)}/${n(-dx)}`, n(m)],
      sample: [`(${sub(Q[0], P[0])})/(${sub(Q[1], P[1])})`], mistake: 'slope-flipped' };
  } },
  { name: 'a car trip (story)', level: 3, topic: 'word', word: true, moves: ['unit-rate', 'simplify-number'], make(r) {
    const m = -pick(r, [2, 3, 4]), b = ri(r, 30, 60), t = ri(r, 3, 6);
    return Object.assign(story('Gas in the tank', 'Gasolina en el tanque',
      `A graph of the liters of gas left in a car after x hours is a line through ${pt(0, b)} and ${pt(t, b + m * t)}. What is the slope of the line?`,
      `Una gráfica de los litros de gasolina que le quedan a un carro después de x horas es una recta que pasa por ${pt(0, b)} y ${pt(t, b + m * t)}. ¿Cuál es la pendiente de la recta?`,
      slopeRead([0, b], [t, b + m * t])), { solution: [`${n(m * t)}/${t}`, n(m)], sample: [`${n(-m * t)}/${t}`], mistake: 'sign-slip' });
  } }
];

// ======================================================================= systems: solve by graphing
// two lines through (X, Y) with whole slopes; the swapped crossing must be on neither line
function crossPair(r, slopes) {
  const X = ri(r, -4, 5), Y = ri(r, -4, 6), m1 = pick(r, slopes), m2 = pick(r, slopes);
  if (m1 === m2 || X === Y) return null;
  const b1 = Y - m1 * X, b2 = Y - m2 * X;
  if (Math.abs(b1) > 10 || Math.abs(b2) > 10) return null;
  if (m1 * Y + b1 === X || m2 * Y + b2 === X) return null;
  return { X, Y, m1, m2, b1, b2 };
}
T['sys-graph-solve'] = [
  { name: 'two lines', level: 1, topic: 'system', moves: ['plot', 'plot', 'graph'], make(r) {
    const c = crossPair(r, [1, 2, -1, -2]); if (!c) return null;
    return { text: `Graph ${yEq(c.m1, 1, c.b1)} and ${yEq(c.m2, 1, c.b2)}. Where do the lines cross?`,
      solution: [pts([[0, c.b1], [1, c.m1 + c.b1]]), pts([[0, c.b2], [1, c.m2 + c.b2]]), pt(c.X, c.Y)],
      sample: [pts([[0, c.b1], [1, c.m1 + c.b1]]), pts([[0, c.b2], [1, c.m2 + c.b2]]), pt(c.Y, c.X)], mistake: 'coordinates-swapped' };
  } },
  { name: 'two lines, x = and y =', level: 1, topic: 'system', moves: ['plot', 'graph'], make(r) {
    const c = crossPair(r, [1, 3, -1, -3]); if (!c) return null;
    return { text: `Graph ${yEq(c.m1, 1, c.b1)} and ${yEq(c.m2, 1, c.b2)}. Where do the lines cross?`,
      solution: [pts([[0, c.b1], [0, c.b2]]), `x = ${n(c.X)}, y = ${n(c.Y)}`], sample: [pts([[0, c.b1], [0, c.b2]]), `x = ${n(c.Y)}, y = ${n(c.X)}`], mistake: 'coordinates-swapped' };
  } },
  { name: 'two plans (story)', level: 1, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const X = ri(r, 3, 8), m2 = pick(r, [12, 15, 20]), m1 = m2 - pick(r, [3, 5]), b1 = (m2 - m1) * X, Y = m2 * X;
    return Object.assign(story('Two plans', 'Dos planes',
      `Plan A costs ${yEq(m1, 1, b1)} dollars and Plan B costs ${yEq(m2, 1, 0)} dollars for x months. Graph both lines. Where do they cross?`,
      `El plan A cuesta ${yEq(m1, 1, b1)} dólares y el plan B cuesta ${yEq(m2, 1, 0)} dólares por x meses. Grafica las dos rectas. ¿Dónde se cruzan?`,
      `Graph ${yEq(m1, 1, b1)} and ${yEq(m2, 1, 0)}. Where do the lines cross?`),
    { solution: [pts([[0, b1], [0, 0]]), pt(X, Y)], sample: [pts([[0, b1], [0, 0]]), pt(Y, X)], mistake: 'coordinates-swapped' });
  } },
  { name: 'one line in standard form', level: 2, topic: 'system', moves: ['undo-add-sub', 'plot', 'graph'], make(r) {
    const X = ri(r, -3, 5), Y = ri(r, -3, 6), m2 = pick(r, [2, 3, -2]), s0 = X + Y, b2 = Y - m2 * X;
    // x + y = s is the same with x and y swapped, so a swapped crossing would sit on it: the slip planted is the sign
    // when y is written alone
    if (X === Y || Math.abs(b2) > 10 || s0 === 0) return null;
    return { text: `Graph x + y = ${n(s0)} and ${yEq(m2, 1, b2)}. Where do the lines cross?`,
      solution: [yEq(-1, 1, s0), pts([[0, s0], [0, b2]]), pt(X, Y)], sample: [yEq(1, 1, s0)], mistake: 'sign-slip' };
  } },
  { name: 'a point off the first line', level: 2, topic: 'system', moves: ['plot', 'plot', 'graph'], make(r) {
    const c = crossPair(r, [2, 3, -2, -3]); if (!c) return null;
    const bad = [c.m1, c.b1 + 1];   // run and rise swapped from (0, b1)
    if (c.m2 * bad[0] + c.b2 === bad[1] || (bad[0] === c.X && bad[1] === c.Y)) return null;
    return { text: `Graph ${yEq(c.m1, 1, c.b1)} and ${yEq(c.m2, 1, c.b2)}. Where do the lines cross?`,
      solution: [pts([[0, c.b1], [1, c.m1 + c.b1]]), pts([[0, c.b2], [1, c.m2 + c.b2]]), pt(c.X, c.Y)],
      sample: [pts([[0, c.b1], bad])], mistake: 'other' };
  } },
  { name: 'walkers (story)', level: 2, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const X = ri(r, 2, 6), a = ri(r, 2, 4), b0 = ri(r, 4, 10), m1 = a, m2 = a + pick(r, [1, 2]), b2 = b0 - (m2 - m1) * X;
    if (b2 < 0 || b2 === b0) return null;
    const Y = m1 * X + b0;
    return Object.assign(story('Two walkers', 'Dos caminantes',
      `After x minutes, Mia is y blocks from school, where ${yEq(m1, 1, b0)}, and Sam is y blocks away, where ${yEq(m2, 1, b2)}. Graph both lines. Where do they cross?`,
      `Después de x minutos, Mia está a y cuadras de la escuela, donde ${yEq(m1, 1, b0)}, y Sam está a y cuadras, donde ${yEq(m2, 1, b2)}. Grafica las dos rectas. ¿Dónde se cruzan?`,
      `Graph ${yEq(m1, 1, b0)} and ${yEq(m2, 1, b2)}. Where do the lines cross?`),
    { solution: [pts([[0, b0], [0, b2]]), pt(X, Y)], sample: [pts([[0, b0], [0, b2]]), pt(Y, X)], mistake: 'coordinates-swapped' });
  } },
  { name: 'negative crossing', level: 3, topic: 'system', moves: ['plot', 'plot', 'graph'], make(r) {
    const X = -ri(r, 1, 4), Y = -ri(r, 1, 5), m1 = pick(r, [2, 3, 1]), m2 = pick(r, [-1, -2, -3]), b1 = Y - m1 * X, b2 = Y - m2 * X;
    if (X === Y || m1 * Y + b1 === X || m2 * Y + b2 === X) return null;
    return { text: `Graph ${yEq(m1, 1, b1)} and ${yEq(m2, 1, b2)}. Where do the lines cross?`,
      solution: [pts([[0, b1], [1, m1 + b1]]), pts([[0, b2], [1, m2 + b2]]), pt(X, Y)],
      sample: [pts([[0, b1], [1, m1 + b1]]), pts([[0, b2], [1, m2 + b2]]), pt(Y, X)], mistake: 'coordinates-swapped' };
  } },
  { name: 'a fraction slope', level: 3, topic: 'system', moves: ['plot', 'plot', 'graph'], make(r) {
    const X = pick(r, [-4, -2, 2, 4]), Y = ri(r, -3, 4), b1 = Y - X / 2, m2 = pick(r, [-1, -2, 1]), b2 = Y - m2 * X;
    if (X === Y || Math.abs(b2) > 10 || !Number.isInteger(b1) || Y / 2 + b1 === X || m2 * Y + b2 === X) return null;
    return { text: `Graph ${yEq(1, 2, b1)} and ${yEq(m2, 1, b2)}. Where do the lines cross?`,
      solution: [pts([[0, b1], [2, b1 + 1]]), pts([[0, b2], [1, m2 + b2]]), pt(X, Y)],
      sample: [pts([[0, b1], [2, b1 + 1]]), pts([[0, b2], [1, m2 + b2]]), pt(Y, X)], mistake: 'coordinates-swapped' };
  } },
  { name: 'two pools (story)', level: 3, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const X = ri(r, 3, 8), mA = pick(r, [4, 5, 6]), mB = -pick(r, [2, 3]), bA = ri(r, 2, 10), Y = mA * X + bA, bB = Y - mB * X;
    if (Y === X) return null;
    return Object.assign(story('Two pools', 'Dos piscinas',
      `Pool A holds ${yEq(mA, 1, bA)} hundred liters after x hours of filling, and pool B holds ${yEq(mB, 1, bB)} hundred liters while it drains. Graph both lines. Where do they cross?`,
      `La piscina A tiene ${yEq(mA, 1, bA)} cientos de litros después de x horas de llenarse, y la piscina B tiene ${yEq(mB, 1, bB)} cientos de litros mientras se vacía. Grafica las dos rectas. ¿Dónde se cruzan?`,
      `Graph ${yEq(mA, 1, bA)} and ${yEq(mB, 1, bB)}. Where do the lines cross?`),
    { solution: [pts([[0, bA], [0, bB]]), pt(X, Y)], sample: [pts([[0, bA], [0, bB]]), pt(Y, X)], mistake: 'coordinates-swapped' });
  } }
];

// ======================================================================= systems: f(x) = g(x) from graphs or a table
T['sys-intersect-solve'] = [
  { name: 'two lines', level: 1, topic: 'system', moves: ['graph', 'graph'], make(r) {
    const c = crossPair(r, [1, 2, 3, -1, -2]); if (!c || c.Y === c.X) return null;
    return { text: `Use the graphs of f(x) = ${rhs(c.m1, 1, c.b1)} and g(x) = ${rhs(c.m2, 1, c.b2)} to solve f(x) = g(x).`,
      solution: [pt(c.X, c.Y), `x = ${n(c.X)}`], sample: [pt(c.X, c.Y), `x = ${n(c.Y)}`], mistake: 'input-output-swap' };
  } },
  { name: 'a value check', level: 1, topic: 'system', moves: ['substitute', 'graph'], make(r) {
    const c = crossPair(r, [1, 2, -1, -3]); if (!c || c.Y === c.X) return null;
    return { text: `Use the graphs of f(x) = ${rhs(c.m1, 1, c.b1)} and g(x) = ${rhs(c.m2, 1, c.b2)} to solve f(x) = g(x).`,
      solution: [`f(${n(c.X)}) = ${n(c.Y)}`, `x = ${n(c.X)}`], sample: [`f(${n(c.X)}) = ${n(c.Y + 1)}`], mistake: 'arithmetic' };
  } },
  { name: 'savings (story)', level: 1, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const X = ri(r, 3, 9), mB = ri(r, 2, 4), mA = mB + ri(r, 1, 3), bB = ri(r, 15, 30), bA = bB - (mA - mB) * X;
    if (bA < 0) return null;
    const Y = mA * X + bA;
    return Object.assign(story('Saving up', 'Ahorrando',
      `Ana has f(x) = ${rhs(mA, 1, bA)} dollars after x weeks, and Ben has g(x) = ${rhs(mB, 1, bB)} dollars. Use the graphs to find the week when they have the same amount.`,
      `Ana tiene f(x) = ${rhs(mA, 1, bA)} dólares después de x semanas, y Ben tiene g(x) = ${rhs(mB, 1, bB)} dólares. Usa las gráficas para hallar la semana en que tienen lo mismo.`,
      `Use the graphs of f(x) = ${rhs(mA, 1, bA)} and g(x) = ${rhs(mB, 1, bB)} to solve f(x) = g(x).`),
    { solution: [pt(X, Y), `x = ${X}`], sample: [pt(X, Y), `x = ${Y}`], mistake: 'input-output-swap' });
  } },
  { name: 'a table', level: 2, topic: 'system', moves: ['read-table', 'read-table', 'graph'], make(r) {
    const X = ri(r, 1, 3), m1 = ri(r, 2, 3), m2 = -ri(r, 1, 2), Y = ri(r, 4, 9), b1 = Y - m1 * X, b2 = Y - m2 * X, xs = [0, 1, 2, 3, 4];
    if (Y === X || xs.some((x) => m1 * x + b1 === Y && x !== X)) return null;
    return { text: `The table shows f and g. x: ${xs.join(', ')}; f(x): ${xs.map((x) => n(m1 * x + b1)).join(', ')}; g(x): ${xs.map((x) => n(m2 * x + b2)).join(', ')}. For what x is f(x) = g(x)?`,
      solution: [`f(${X}) = ${n(Y)}`, `g(${X}) = ${n(Y)}`, `x = ${X}`], sample: [`f(${X}) = ${n(Y)}`, `g(${X}) = ${n(Y)}`, `x = ${n(Y)}`], mistake: 'input-output-swap' };
  } },
  { name: 'a line and a parabola', level: 2, topic: 'system', moves: ['graph', 'graph', 'graph'], make(r) {
    const r1 = -ri(r, 1, 3), r2 = ri(r, 1, 4), p = ri(r, -3, 3), q = r1 + r2, s = p - r1 * r2, f = (x) => x * x + p;
    if (q === 0 || [f(r1), f(r2)].some((y) => y === r1 || y === r2)) return null;
    return { text: `Use the graphs of f(x) = x²${plus(p)} and g(x) = ${rhs(q, 1, s)} to solve f(x) = g(x).`,
      solution: [pt(r1, f(r1)), pt(r2, f(r2)), `x = ${n(r1)} or x = ${n(r2)}`], sample: [pt(r1, f(r1)), pt(r2, f(r2)), `x = ${n(f(r1))} or x = ${n(f(r2))}`], mistake: 'input-output-swap' };
  } },
  { name: 'phone data (story)', level: 2, topic: 'word', word: true, moves: ['read-table', 'graph'], make(r) {
    const X = ri(r, 2, 3), mA = 3, bA = ri(r, 2, 6), Y = mA * X + bA, mB = 1, bB = Y - X, xs = [0, 1, 2, 3, 4];
    if (Y === X) return null;
    return Object.assign(story('Two phones', 'Dos teléfonos',
      `The table shows how many gigabytes two phones have used after x days. x: ${xs.join(', ')}; f(x): ${xs.map((x) => mA * x + bA).join(', ')}; g(x): ${xs.map((x) => mB * x + bB).join(', ')}. For what x is f(x) = g(x)?`,
      `La tabla muestra cuántos gigabytes han usado dos teléfonos después de x días. x: ${xs.join(', ')}; f(x): ${xs.map((x) => mA * x + bA).join(', ')}; g(x): ${xs.map((x) => mB * x + bB).join(', ')}. ¿Para qué x es f(x) = g(x)?`,
      `The table shows f and g. x: ${xs.join(', ')}; f(x): ${xs.map((x) => mA * x + bA).join(', ')}; g(x): ${xs.map((x) => mB * x + bB).join(', ')}. For what x is f(x) = g(x)?`),
    { solution: [`f(${X}) = ${Y}`, `x = ${X}`], sample: [`f(${X}) = ${Y}`, `x = ${Y}`], mistake: 'input-output-swap' });
  } },
  { name: 'two parabola crossings', level: 3, topic: 'system', moves: ['graph', 'graph', 'graph'], make(r) {
    const r1 = -ri(r, 2, 4), r2 = ri(r, 1, 3), a = -1, q = -(r1 + r2), s0 = ri(r, 2, 8);
    // f(x) = −x² + s0, g(x) = q x + s0 + r1 r2 (−x² + s0 = qx + c → x² + qx + c − s0 = 0 with roots r1, r2)
    const c = s0 + r1 * r2, f = (x) => -x * x + s0;
    if (q === 0 || [f(r1), f(r2)].some((y) => y === r1 || y === r2)) return null;
    return { text: `Use the graphs of f(x) = ${M}x² + ${s0} and g(x) = ${rhs(q, 1, c)} to solve f(x) = g(x).`,
      solution: [pt(r1, f(r1)), pt(r2, f(r2)), `x = ${n(r1)} or x = ${n(r2)}`], sample: [pt(r1, f(r1)), pt(r2, f(r2)), `x = ${n(f(r1))} or x = ${n(f(r2))}`], mistake: 'input-output-swap' };
  } },
  { name: 'an absolute value', level: 3, topic: 'system', moves: ['graph', 'graph', 'graph'], make(r) {
    const h = ri(r, -2, 2), k = ri(r, 0, 2), d = ri(r, 2, 4), Y = k + d, f = (x) => Math.abs(x - h) + k;
    // g(x) = Y crosses the V at h − d and h + d
    if ([h - d, h + d].includes(Y)) return null;
    const inner = h === 0 ? 'x' : h > 0 ? `x ${M} ${h}` : `x + ${-h}`;
    return { text: `Use the graphs of f(x) = |${inner}|${plus(k)} and g(x) = ${Y} to solve f(x) = g(x).`,
      solution: [pt(h - d, Y), pt(h + d, Y), `x = ${n(h - d)} or x = ${n(h + d)}`], sample: [pt(h - d, Y), pt(h + d, Y), `x = ${Y}`], mistake: 'input-output-swap' };
  } },
  { name: 'a race (story)', level: 3, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const X = ri(r, 2, 6), mA = pick(r, [6, 8]), mB = pick(r, [3, 4]), bA = 0, bB = (mA - mB) * X, Y = mA * X;
    return Object.assign(story('A head start', 'Una ventaja',
      `In a race, Kai is f(x) = ${rhs(mA, 1, bA)} meters from the start after x seconds, and his sister, who got a head start, is g(x) = ${rhs(mB, 1, bB)} meters from it. Use the graphs to find when Kai catches up.`,
      `En una carrera, Kai está a f(x) = ${rhs(mA, 1, bA)} metros de la salida después de x segundos, y su hermana, que salió con ventaja, está a g(x) = ${rhs(mB, 1, bB)} metros. Usa las gráficas para hallar cuándo Kai la alcanza.`,
      `Use the graphs of f(x) = ${rhs(mA, 1, bA)} and g(x) = ${rhs(mB, 1, bB)} to solve f(x) = g(x).`),
    { solution: [pt(X, Y), `x = ${X}`], sample: [pt(X, Y), `x = ${Y}`], mistake: 'input-output-swap' });
  } }
];

// ======================================================================= systems: graph an inequality
T['sys-ineq-graph'] = [
  { name: 'y and a line', level: 1, topic: 'inequality', moves: ['graph', 'graph', 'graph'], make(r) {
    const m = nz(r, -3, 3), b = ri(r, -5, 5), op = pick(r, OPS), line = yEq(m, 1, b), slip = r() < 0.5;
    return { text: `Graph y ${op} ${rhs(m, 1, b)}.`, solution: [line, `${kindWord(op)} line ${line}`, desc(op, line)],
      sample: slip ? [line, `${kindWord(otherEnd[op])} line ${line}`] : [line, `${kindWord(op)} line ${line}`, `${kindWord(op)} line ${line}, shaded ${sideWord(flipOp[op])}`],
      mistake: slip ? 'boundary-dashed-solid' : 'shaded-wrong-side' };
  } },
  { name: 'test point', level: 1, topic: 'inequality', moves: ['substitute', 'graph'], make(r) {
    const m = nz(r, -3, 3), b = nz(r, -6, 6), op = pick(r, OPS), line = yEq(m, 1, b), holds = op === '>' ? 0 > b : op === '<' ? 0 < b : op === '≥' ? 0 >= b : 0 <= b;
    return { text: `Graph y ${op} ${rhs(m, 1, b)}.`, solution: [`test (0, 0): 0 ${op} ${n(b)}${holds ? '' : ', false'}`, desc(op, line)],
      sample: [`test (0, 0): 0 ${op} ${n(b)}${holds ? '' : ', false'}`, `${kindWord(op)} line ${line}, shaded ${sideWord(flipOp[op])}`], mistake: 'shaded-wrong-side' };
  } },
  { name: 'game points (story)', level: 1, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const m = ri(r, 2, 4), b = ri(r, 3, 9), op = pick(r, ['≥', '>']), line = yEq(m, 1, b);
    return Object.assign(story('Bonus points', 'Puntos extra',
      `In a game, Rosa needs y points after x levels, with y ${op} ${rhs(m, 1, b)}. Graph the inequality.`,
      `En un juego, Rosa necesita y puntos después de x niveles, con y ${op} ${rhs(m, 1, b)}. Grafica la desigualdad.`,
      `Graph y ${op} ${rhs(m, 1, b)}.`), { solution: [line, desc(op, line)], sample: [line, `${kindWord(otherEnd[op])} line ${line}, shaded ${sideWord(op)}`], mistake: 'boundary-dashed-solid' });
  } },
  { name: 'standard form, no flip', level: 2, topic: 'inequality', moves: ['undo-add-sub', 'graph'], make(r) {
    const B = pick(r, [1, 2]), m = nz(r, -3, 3), b = ri(r, -5, 5), A = -m * B, C = b * B, op = pick(r, OPS);
    const left = (A === 1 ? 'x' : A === -1 ? M + 'x' : n(A) + 'x') + (B === 1 ? ' + y' : ' + ' + B + 'y');
    return { text: `Graph ${left} ${op} ${n(C)}.`, solution: [`y ${op} ${rhs(m, 1, b)}`, desc(op, yEq(m, 1, b))], sample: [`y ${otherEnd[op]} ${rhs(m, 1, b)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'a vertical boundary', level: 2, topic: 'inequality', moves: ['graph'], make(r) {
    const a = nz(r, -6, 6), op = pick(r, OPS), side = above(op) ? 'right' : 'left', other = above(op) ? 'left' : 'right';
    return { text: `Graph x ${op} ${n(a)}.`, solution: [`${kindWord(op)} line x = ${n(a)}, shaded ${side}`], sample: [`${kindWord(op)} line x = ${n(a)}, shaded ${other}`], mistake: 'shaded-wrong-side' };
  } },
  { name: 'tickets (story)', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'graph'], make(r) {
    const k = ri(r, 2, 3), C = pick(r, [24, 30, 36, 42]), m = -k, b = C / 2;
    return Object.assign(story('Movie night', 'Noche de cine',
      `Adult tickets cost $${2 * k} and kid tickets cost $2. Let x be the adult tickets and y the kid tickets, with at most $${C} to spend: ${2 * k}x + 2y ≤ ${C}. Graph the inequality.`,
      `Las entradas de adulto cuestan $${2 * k} y las de niño cuestan $2. Sea x el número de entradas de adulto y y el de niño, con como máximo $${C} para gastar: ${2 * k}x + 2y ≤ ${C}. Grafica la desigualdad.`,
      `Graph ${2 * k}x + 2y ≤ ${C}.`), { solution: [`y ≤ ${rhs(m, 1, b)}`, desc('≤', yEq(m, 1, b))], sample: [`y ≤ ${rhs(m, 1, b)}`, `solid line ${yEq(m, 1, b)}, shaded above`], mistake: 'shaded-wrong-side' });
  } },
  { name: 'a flip', level: 3, topic: 'inequality', moves: ['undo-add-sub', 'flip-inequality', 'graph'], make(r) {
    const B = pick(r, [2, 3]), m = nz(r, -3, 3), b = nz(r, -4, 4), op = pick(r, OPS), fop = flipOp[op];
    // A x − B y op C, which is y fop m x + b with A = B m, C = −B b
    const A = B * m, C = -B * b;
    const left = (A === 1 ? 'x' : A === -1 ? M + 'x' : n(A) + 'x') + ` ${M} ${B}y`;
    return { text: `Graph ${left} ${op} ${n(C)}.`, solution: [`${M}${B}y ${op} ${n(C)}${A > 0 ? ' ' + M + ' ' + n(A) : ' + ' + n(-A)}x`, `y ${fop} ${rhs(m, 1, b)}`, desc(fop, yEq(m, 1, b))],
      sample: [`${M}${B}y ${op} ${n(C)}${A > 0 ? ' ' + M + ' ' + n(A) : ' + ' + n(-A)}x`, `y ${op} ${rhs(m, 1, b)}`], mistake: 'inequality-flip' };
  } },
  { name: 'a fraction slope', level: 3, topic: 'inequality', moves: ['graph', 'graph'], make(r) {
    const q = pick(r, [2, 3]), p = nz(r, -4, 4), b = ri(r, -4, 4), op = pick(r, OPS), line = yEq(p, q, b);
    if (gcd(p, q) !== 1) return null;
    return { text: `Graph y ${op} ${rhs(p, q, b)}.`, solution: [`${kindWord(op)} line ${line}`, desc(op, line)], sample: [`${kindWord(otherEnd[op])} line ${line}`], mistake: 'boundary-dashed-solid' };
  } },
  { name: 'a garden fence (story)', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'graph'], make(r) {
    const P = pick(r, [20, 24, 30, 36]);
    return Object.assign(story('A garden fence', 'Una cerca para el jardín',
      `A garden is x feet long and y feet wide, and the fence around it must be more than ${P} feet: 2x + 2y > ${P}. Graph the inequality.`,
      `Un jardín mide x pies de largo y y pies de ancho, y la cerca alrededor debe medir más de ${P} pies: 2x + 2y > ${P}. Grafica la desigualdad.`,
      `Graph 2x + 2y > ${P}.`), { solution: [`y > ${rhs(-1, 1, P / 2)}`, desc('>', yEq(-1, 1, P / 2))], sample: [`y > ${rhs(-1, 1, P / 2)}`, `solid line ${yEq(-1, 1, P / 2)}, shaded above`], mistake: 'boundary-dashed-solid' });
  } }
];

// ======================================================================= systems: graph a system of inequalities
T['sys-ineq-system-graph'] = [
  { name: 'two lines', level: 1, topic: 'system', moves: ['graph', 'graph', 'graph'], make(r) {
    const m1 = nz(r, -3, 3), m2 = nz(r, -3, 3), b1 = ri(r, -4, 4), b2 = ri(r, -4, 6), o1 = pick(r, OPS), o2 = pick(r, OPS);
    if (m1 === m2) return null;
    const d1 = desc(o1, yEq(m1, 1, b1)), d2 = desc(o2, yEq(m2, 1, b2)), slip = r() < 0.5;
    return { text: `Graph the system y ${o1} ${rhs(m1, 1, b1)} and y ${o2} ${rhs(m2, 1, b2)}.`, solution: [d1, d2, `${d1}; ${d2}`],
      sample: [d1, slip ? `${kindWord(otherEnd[o2])} line ${yEq(m2, 1, b2)}, shaded ${sideWord(o2)}` : `${kindWord(o2)} line ${yEq(m2, 1, b2)}, shaded ${sideWord(flipOp[o2])}`],
      mistake: slip ? 'boundary-dashed-solid' : 'shaded-wrong-side' };
  } },
  { name: 'a point in the region', level: 1, topic: 'system', moves: ['graph', 'graph', 'check-answer'], make(r) {
    const m1 = pick(r, [1, 2]), m2 = pick(r, [-1, -2]), b1 = ri(r, -3, 0), b2 = ri(r, 4, 8), o1 = pick(r, ['>', '≥']), o2 = pick(r, ['<', '≤']);
    // (0, y0) between the lines is in the region; (0, y1) above both is not
    const y0 = Math.floor((b1 + b2) / 2), y1 = b2 + 1;
    if (!(y0 > b1 && y0 < b2)) return null;
    const d1 = desc(o1, yEq(m1, 1, b1)), d2 = desc(o2, yEq(m2, 1, b2));
    return { text: `Graph the system y ${o1} ${rhs(m1, 1, b1)} and y ${o2} ${rhs(m2, 1, b2)}.`, solution: [`${pt(0, y0)} is in the solution`, `${d1}; ${d2}`],
      sample: [`${pt(0, y1)} is in the solution`], mistake: 'shaded-wrong-side' };
  } },
  { name: 'study and play (story)', level: 1, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const s = pick(r, [6, 8, 10]), k = ri(r, 1, 3);
    const d1 = desc('≤', yEq(-1, 1, s)), d2 = desc('≥', yEq(1, 1, k));
    return Object.assign(story('Study and play', 'Estudiar y jugar',
      `Tess spends x hours on homework and y hours on games, with y ≤ ${rhs(-1, 1, s)} and y ≥ ${rhs(1, 1, k)}. Graph the system.`,
      `Tess pasa x horas en la tarea y y horas en juegos, con y ≤ ${rhs(-1, 1, s)} y y ≥ ${rhs(1, 1, k)}. Grafica el sistema.`,
      `Graph the system y ≤ ${rhs(-1, 1, s)} and y ≥ ${rhs(1, 1, k)}.`), { solution: [d1, `${d1}; ${d2}`], sample: [d1, `dashed line ${yEq(1, 1, k)}, shaded above`], mistake: 'boundary-dashed-solid' });
  } },
  { name: 'one in standard form', level: 2, topic: 'system', moves: ['undo-add-sub', 'graph', 'graph'], make(r) {
    const s = ri(r, 3, 9), m = pick(r, [1, 2, 3]), b = ri(r, -4, 2), o1 = pick(r, OPS), o2 = pick(r, OPS);
    const d1 = desc(o1, yEq(-1, 1, s)), d2 = desc(o2, yEq(m, 1, b));
    return { text: `Graph the system x + y ${o1} ${s} and y ${o2} ${rhs(m, 1, b)}.`, solution: [`y ${o1} ${rhs(-1, 1, s)}`, d1, `${d1}; ${d2}`],
      sample: [`y ${otherEnd[o1]} ${rhs(-1, 1, s)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'a vertical line', level: 2, topic: 'system', moves: ['graph', 'graph'], make(r) {
    const a = ri(r, -3, 3), m = nz(r, -2, 2), b = ri(r, -3, 3), o1 = pick(r, OPS), o2 = pick(r, OPS);
    const d1 = `${kindWord(o1)} line x = ${n(a)}, shaded ${above(o1) ? 'right' : 'left'}`, d2 = desc(o2, yEq(m, 1, b));
    return { text: `Graph the system x ${o1} ${n(a)} and y ${o2} ${rhs(m, 1, b)}.`, solution: [d1, `${d1}; ${d2}`],
      sample: [`${kindWord(o1)} line x = ${n(a)}, shaded ${above(o1) ? 'left' : 'right'}`], mistake: 'shaded-wrong-side' };
  } },
  { name: 'hats and mugs (story)', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'graph', 'graph'], make(r) {
    const N = pick(r, [10, 12, 15, 20]), m = pick(r, [1, 2]);
    const d1 = desc('≤', yEq(-1, 1, N)), d2 = desc('≥', yEq(m, 1, 0));
    return Object.assign(story('Hats and mugs', 'Gorras y tazas',
      `A club sells x hats and y mugs. It sells at most ${N} items in all, and at least ${m === 1 ? 'as many mugs as hats' : 'twice as many mugs as hats'}. Graph the system x + y ≤ ${N} and y ≥ ${rhs(m, 1, 0)}.`,
      `Un club vende x gorras y y tazas. Vende como máximo ${N} cosas en total, y al menos ${m === 1 ? 'tantas tazas como gorras' : 'el doble de tazas que de gorras'}. Grafica el sistema x + y ≤ ${N} y y ≥ ${rhs(m, 1, 0)}.`,
      `Graph the system x + y ≤ ${N} and y ≥ ${rhs(m, 1, 0)}.`), { solution: [`y ≤ ${rhs(-1, 1, N)}`, `${d1}; ${d2}`], sample: [`y ≤ ${rhs(-1, 1, N)}`, `${d1}; solid line ${yEq(m, 1, 0)}, shaded below`], mistake: 'shaded-wrong-side' });
  } },
  { name: 'a flip in the system', level: 3, topic: 'system', moves: ['flip-inequality', 'graph', 'graph'], make(r) {
    const m = nz(r, -3, 3), b = nz(r, -4, 4), op = pick(r, OPS), fop = flipOp[op], m2 = nz(r, -2, 2), b2 = ri(r, -3, 5), o2 = pick(r, OPS);
    if (m === m2) return null;
    // −y op −(m x + b), written −y op −mx − b
    const negR = rhs(-m, 1, -b);
    const d1 = desc(fop, yEq(m, 1, b)), d2 = desc(o2, yEq(m2, 1, b2));
    return { text: `Graph the system ${M}y ${op} ${negR} and y ${o2} ${rhs(m2, 1, b2)}.`, solution: [`y ${fop} ${rhs(m, 1, b)}`, `${d1}; ${d2}`],
      sample: [`y ${op} ${rhs(m, 1, b)}`], mistake: 'inequality-flip' };
  } },
  { name: 'three boundaries', level: 3, topic: 'system', moves: ['graph', 'graph', 'graph'], make(r) {
    const s = ri(r, 4, 9), m = pick(r, [1, 2]), o1 = pick(r, ['<', '≤']);
    const d0 = 'solid line x = 0, shaded right', d1 = desc(o1, yEq(-1, 1, s)), d2 = desc('≥', yEq(m, 1, 0));
    return { text: `Graph the system x ≥ 0 and y ${o1} ${rhs(-1, 1, s)} and y ≥ ${rhs(m, 1, 0)}.`, solution: [d0, d1, `${d0}; ${d1}; ${d2}`],
      sample: [d0, `${kindWord(otherEnd[o1])} line ${yEq(-1, 1, s)}, shaded below`], mistake: 'boundary-dashed-solid' };
  } },
  { name: 'a bake sale (story)', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'graph', 'graph'], make(r) {
    const N = pick(r, [20, 24, 30]), G = pick(r, [40, 48, 60]);
    // x + y ≤ N and 2x + y ≥ G
    const d1 = desc('≤', yEq(-1, 1, N)), d2 = desc('≥', yEq(-2, 1, G));
    if (G <= N) return null;
    return Object.assign(story('A bake sale', 'Una venta de pasteles',
      `A class sells x pies at $2 each and y muffins at $1 each. It bakes at most ${N} in all and needs at least $${G}. Graph the system x + y ≤ ${N} and 2x + y ≥ ${G}.`,
      `Una clase vende x pasteles a $2 cada uno y y panquecitos a $1 cada uno. Hornea como máximo ${N} en total y necesita al menos $${G}. Grafica el sistema x + y ≤ ${N} y 2x + y ≥ ${G}.`,
      `Graph the system x + y ≤ ${N} and 2x + y ≥ ${G}.`), { solution: [`y ≥ ${rhs(-2, 1, G)}`, `${d1}; ${d2}`], sample: [`y ≥ ${rhs(-2, 1, G)}`, `${d1}; solid line ${yEq(-2, 1, G)}, shaded below`], mistake: 'shaded-wrong-side' });
  } }
];

// ======================================================================= functions: domain and range
const setX = (lo, loIn, hi, hiIn, v) => `${n(lo)} ${loIn ? '≤' : '<'} ${v} ${hiIn ? '≤' : '<'} ${n(hi)}`;
const endsWords = (a, b) => (a && b ? ', with closed dots at both ends' : !a && !b ? ', with open dots at both ends' : null);
function segmentText(P, Q, inP, inQ) {
  const both = endsWords(inP, inQ);
  return `the segment from ${pt(P[0], P[1])} to ${pt(Q[0], Q[1])}` + (both || `, with ${inP ? 'a closed' : 'an open'} dot at ${pt(P[0], P[1])} and ${inQ ? 'a closed' : 'an open'} dot at ${pt(Q[0], Q[1])}`);
}
const inner = (h) => (h === 0 ? 'x' : h > 0 ? `x ${M} ${h}` : `x + ${-h}`);
T['func-domain-range'] = [
  { name: 'points', level: 1, topic: 'expression', moves: ['read-table', 'read-table', 'graph'], make(r) {
    const xs = shuffle(r, [-3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, 4).sort((a, b) => a - b), ys = xs.map(() => ri(r, -4, 6));
    const dom = '{' + xs.map(n).join(', ') + '}', rngV = [...new Set(ys)].sort((a, b) => a - b), rng = '{' + rngV.map(n).join(', ') + '}';
    if (dom === rng) return null;
    const P = xs.map((x, i) => [x, ys[i]]), list = P.slice(0, 3).map((p) => pt(p[0], p[1])).join(', ') + ' and ' + pt(P[3][0], P[3][1]);
    return { text: `The graph shows the points ${list}. State the domain and range.`, solution: [`domain: ${dom}`, `range: ${rng}`, `domain: ${dom}; range: ${rng}`],
      sample: [`domain: ${rng}`], mistake: 'input-output-swap' };
  } },
  { name: 'a closed segment', level: 1, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const a = -ri(r, 0, 4), b = ri(r, 1, 5), c = ri(r, -3, 3), d = ri(r, -3, 8); if (c === d) return null;
    const lo = Math.min(c, d), hi = Math.max(c, d);
    return { text: `The graph of f is ${segmentText([a, c], [b, d], true, true)}. State the domain and range.`,
      solution: [`domain: ${setX(a, true, b, true, 'x')}`, `range: ${setX(lo, true, hi, true, 'y')}`, `domain: ${setX(a, true, b, true, 'x')}; range: ${setX(lo, true, hi, true, 'y')}`],
      sample: [`domain: ${setX(a, false, b, true, 'x')}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'a hike (story)', level: 1, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const h = ri(r, 3, 6), y0 = pick(r, [100, 200, 300]), y1 = y0 + pick(r, [150, 250, 400]);
    return Object.assign(story('A hike', 'Una caminata',
      `A hiker walks for ${h} hours. The graph of her height h, in meters, is the segment from (0, ${y0}) to (${h}, ${y1}), with closed dots at both ends. State the domain and range.`,
      `Una excursionista camina ${h} horas. La gráfica de su altura h, en metros, es el segmento de (0, ${y0}) a (${h}, ${y1}), con puntos cerrados en los dos extremos. Da el dominio y el rango.`,
      `The graph of f is ${segmentText([0, y0], [h, y1], true, true)}. State the domain and range.`),
    { solution: [`domain: 0 ≤ x ≤ ${h}`, `domain: 0 ≤ x ≤ ${h}; range: ${y0} ≤ y ≤ ${y1}`], sample: [`domain: ${y0} ≤ x ≤ ${y1}`], mistake: 'input-output-swap' });
  } },
  { name: 'an open end', level: 2, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const a = -ri(r, 1, 5), b = ri(r, 1, 6), c = ri(r, -4, 4), d = ri(r, -4, 6), inA = r() < 0.5; if (c === d) return null;
    const inB = !inA, lo = Math.min(c, d), hi = Math.max(c, d), loIn = c < d ? inA : inB, hiIn = c < d ? inB : inA;
    return { text: `The graph of f is ${segmentText([a, c], [b, d], inA, inB)}. State the domain and range.`,
      solution: [`domain: ${setX(a, inA, b, inB, 'x')}`, `range: ${setX(lo, loIn, hi, hiIn, 'y')}`, `domain: ${setX(a, inA, b, inB, 'x')}; range: ${setX(lo, loIn, hi, hiIn, 'y')}`],
      sample: [`domain: ${setX(a, inA, b, inB, 'x')}`, `range: ${setX(lo, true, hi, true, 'y')}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'interval notation', level: 2, topic: 'expression', moves: ['graph', 'graph'], make(r) {
    const a = -ri(r, 1, 5), b = ri(r, 1, 6), c = ri(r, -4, 4), d = c + ri(r, 2, 7);
    if (a === c && b === d) return null;
    return { text: `The graph of f is ${segmentText([a, c], [b, d], true, true)}. State the domain and range.`,
      solution: [`domain: [${n(a)}, ${b}]`, `domain: [${n(a)}, ${b}]; range: [${n(c)}, ${n(d)}]`], sample: [`domain: [${n(c)}, ${n(d)}]`], mistake: 'input-output-swap' };
  } },
  { name: 'a phone battery (story)', level: 2, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const h = ri(r, 4, 9), y0 = 100, y1 = pick(r, [20, 30, 40]);
    return Object.assign(story('A phone battery', 'La batería de un teléfono',
      `A phone's battery goes down for ${h} hours. The graph of its charge in percent is the segment from (0, ${y0}) to (${h}, ${y1}), with closed dots at both ends. State the domain and range.`,
      `La batería de un teléfono baja durante ${h} horas. La gráfica de su carga en porcentaje es el segmento de (0, ${y0}) a (${h}, ${y1}), con puntos cerrados en los dos extremos. Da el dominio y el rango.`,
      `The graph of f is ${segmentText([0, y0], [h, y1], true, true)}. State the domain and range.`),
    { solution: [`domain: 0 ≤ x ≤ ${h}`, `domain: 0 ≤ x ≤ ${h}; range: ${y1} ≤ y ≤ ${y0}`], sample: [`domain: 0 ≤ x ≤ ${h}`, `domain: 0 ≤ x ≤ ${h}; range: ${y1} < y ≤ ${y0}`], mistake: 'inequality-endpoint' });
  } },
  { name: 'a parabola', level: 3, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const a = pick(r, [1, -1, 2, -2]), h = nz(r, -4, 4), k = nz(r, -6, 6); if (h === k) return null;
    const ys = a > 0 ? `y ≥ ${n(k)}` : `y ≤ ${n(k)}`;
    return { text: `The graph of f is the parabola y = ${a === 1 ? '' : a === -1 ? M : n(a)}(${inner(h)})²${plus(k)}. State the domain and range.`,
      solution: ['domain: all real numbers', `range: ${ys}`, `domain: all real numbers; range: ${ys}`],
      sample: ['domain: all real numbers', `range: ${ys.replace('y', 'x')}`], mistake: 'input-output-swap' };
  } },
  { name: 'a square root', level: 3, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const h = nz(r, -5, 5), k = nz(r, -5, 5); if (h === k) return null;
    return { text: `The graph of f is y = √(${inner(h)})${plus(k)}. State the domain and range.`,
      solution: [`domain: x ≥ ${n(h)}`, `range: y ≥ ${n(k)}`, `domain: x ≥ ${n(h)}; range: y ≥ ${n(k)}`], sample: [`domain: x ≥ ${n(k)}`], mistake: 'input-output-swap' };
  } },
  { name: 'a pendulum (story)', level: 3, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const k = ri(r, 1, 4);
    return Object.assign(story('Cooling down', 'Enfriándose',
      `A cup of cocoa cools in a room. The graph of its temperature above room temperature is y = 20(1/2)^x + ${k}. State the range.`,
      `Una taza de chocolate se enfría en un cuarto. La gráfica de su temperatura sobre la del cuarto es y = 20(1/2)^x + ${k}. Da el rango.`,
      `The graph of f is y = 20(1/2)^x + ${k}. State the range.`), { solution: [`y > ${k}`], sample: [`y ≥ ${k}`], mistake: 'inequality-endpoint' });
  } }
];

// ======================================================================= functions: intercepts and sign
const quadText = (a, b, c) => 'y = ' + (a === 1 ? '' : a === -1 ? M : n(a)) + 'x²' + (b === 0 ? '' : b > 0 ? ' + ' + (b === 1 ? '' : b) + 'x' : ' ' + M + ' ' + (b === -1 ? '' : -b) + 'x') + plus(c);
T['func-intercepts-sign'] = [
  { name: 'a line', level: 1, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const m = pick(r, [2, 3, -2, -3, 1, -1]), z = nz(r, -5, 5), b = -m * z; if (b === 0 || z === b) return null;
    return { text: `The graph of f is the line ${yEq(m, 1, b)}. Find the x-intercept and the y-intercept.`,
      solution: [`x-intercept: ${pt(z, 0)}`, `y-intercept: ${pt(0, b)}`, `x-intercept: ${pt(z, 0)}; y-intercept: ${pt(0, b)}`], sample: [`x-intercept: ${pt(0, z)}`], mistake: 'intercept-axis-swap' };
  } },
  { name: 'a line, y-intercept', level: 1, topic: 'expression', moves: ['graph', 'graph'], make(r) {
    const m = pick(r, [2, 4, -2, -4]), z = nz(r, -4, 4), b = -m * z; if (b === 0 || z === b) return null;
    return { text: `The graph of f is the line ${yEq(m, 1, b)}. Find the x-intercept and the y-intercept.`,
      solution: [`y-intercept: ${pt(0, b)}`, `x-intercept: ${pt(z, 0)}; y-intercept: ${pt(0, b)}`], sample: [`y-intercept: ${pt(b, 0)}`], mistake: 'intercept-axis-swap' };
  } },
  { name: 'a drone (story)', level: 1, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const s = pick(r, [4, 6, 8, 10]);
    return Object.assign(story('A drone flight', 'El vuelo de un dron',
      `The graph of a drone's height is the parabola y = −x² + ${s}x, with x in seconds. Find the zeros and the y-intercept.`,
      `La gráfica de la altura de un dron es la parábola y = −x² + ${s}x, con x en segundos. Halla los ceros y el intercepto con el eje y.`,
      `The graph of f is the parabola y = ${M}x² + ${s}x. Find the zeros and the y-intercept.`),
    { solution: [`zeros: ${pt(0, 0)}, ${pt(s, 0)}`, `zeros: ${pt(0, 0)}, ${pt(s, 0)}; y-intercept: ${pt(0, 0)}`], sample: [`zeros: ${pt(0, 0)}, ${pt(0, s)}`], mistake: 'intercept-axis-swap' });
  } },
  { name: 'where positive', level: 2, topic: 'expression', moves: ['factor', 'graph'], make(r) {
    const r1 = -ri(r, 1, 5), r2 = ri(r, 1, 6), b = -(r1 + r2), c = r1 * r2, neg = r() < 0.4;
    const ans = neg ? `${n(r1)} < x < ${r2}` : `x < ${n(r1)} or x > ${r2}`, bad = neg ? `${n(r1)} ≤ x ≤ ${r2}` : `x ≤ ${n(r1)} or x ≥ ${r2}`;
    return { text: `The graph of f is the parabola ${quadText(1, b, c)}. Where is f ${neg ? 'negative' : 'positive'}?`,
      solution: [`zeros: x = ${n(r1)} and x = ${r2}`, ans], sample: [`zeros: x = ${n(r1)} and x = ${r2}`, bad], mistake: 'inequality-endpoint' };
  } },
  { name: 'zeros and y-intercept', level: 2, topic: 'expression', moves: ['factor', 'graph', 'graph'], make(r) {
    const r1 = -ri(r, 1, 4), r2 = ri(r, 1, 5), b = r1 + r2, c = -r1 * r2;   // y = −(x − r1)(x − r2)
    if (c === 0 || [r1, r2].includes(c)) return null;
    return { text: `The graph of f is the parabola ${quadText(-1, b, c)}. Find the zeros and the y-intercept.`,
      solution: [`zeros: ${pt(r1, 0)}, ${pt(r2, 0)}`, `y-intercept: ${pt(0, c)}`, `zeros: ${pt(r1, 0)}, ${pt(r2, 0)}; y-intercept: ${pt(0, c)}`],
      sample: [`zeros: ${pt(r1, 0)}, ${pt(r2, 0)}`, `y-intercept: ${pt(c, 0)}`], mistake: 'intercept-axis-swap' };
  } },
  { name: 'a profit (story)', level: 2, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const m = pick(r, [5, 10, 20]), z = pick(r, [4, 6, 8, 10]), b = -m * z;
    return Object.assign(story('A lemonade stand', 'Un puesto de limonada',
      `The graph of a lemonade stand's profit is the line y = ${m}x − ${-b}, with x cups sold. Find the x-intercept and the y-intercept.`,
      `La gráfica de la ganancia de un puesto de limonada es la recta y = ${m}x − ${-b}, con x vasos vendidos. Halla el intercepto con el eje x y el intercepto con el eje y.`,
      `The graph of f is the line ${yEq(m, 1, b)}. Find the x-intercept and the y-intercept.`),
    { solution: [`x-intercept: ${pt(z, 0)}`, `x-intercept: ${pt(z, 0)}; y-intercept: ${pt(0, b)}`], sample: [`x-intercept: ${pt(0, z)}`], mistake: 'intercept-axis-swap' });
  } },
  { name: 'where negative, a leading number', level: 3, topic: 'expression', moves: ['factor', 'graph'], make(r) {
    const r1 = -ri(r, 1, 4), r2 = ri(r, 1, 4), a = pick(r, [2, -2, -1]), b = -a * (r1 + r2), c = a * r1 * r2, neg = r() < 0.5;
    const inside = `${n(r1)} < x < ${r2}`, outside = `x < ${n(r1)} or x > ${r2}`;
    const want = (a > 0) === neg ? inside : outside, bad = want === inside ? outside : inside;
    return { text: `The graph of f is the parabola ${quadText(a, b, c)}. Where is f ${neg ? 'negative' : 'positive'}?`,
      solution: [`zeros: x = ${n(r1)} and x = ${r2}`, want], sample: [`zeros: x = ${n(r1)} and x = ${r2}`, bad], mistake: 'other' };
  } },
  { name: 'an absolute value', level: 3, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const h = nz(r, -3, 3), d = ri(r, 2, 4), k = -d;   // y = |x − h| − d, zeros h ± d
    const y0 = Math.abs(h) + k;
    if (y0 === 0 || [h - d, h + d].includes(y0)) return null;
    return { text: `The graph of f is y = |${inner(h)}|${plus(k)}. Find the x-intercepts and the y-intercept.`,
      solution: [`x-intercepts: ${pt(h - d, 0)}, ${pt(h + d, 0)}`, `y-intercept: ${pt(0, y0)}`, `x-intercepts: ${pt(h - d, 0)}, ${pt(h + d, 0)}; y-intercept: ${pt(0, y0)}`],
      sample: [`x-intercepts: ${pt(h - d, 0)}, ${pt(h + d, 0)}`, `y-intercept: ${pt(y0, 0)}`], mistake: 'intercept-axis-swap' };
  } },
  { name: 'a diver (story)', level: 3, topic: 'word', word: true, moves: ['factor', 'graph'], make(r) {
    const r2 = pick(r, [4, 5, 6]), r1 = -1, b = r1 + r2, c = -r1 * r2;
    return Object.assign(story('A dive', 'Un clavado',
      `The graph of a diver's height above the water is the parabola ${quadText(-1, b, c)}, with x in seconds. Where is the height positive?`,
      `La gráfica de la altura de una clavadista sobre el agua es la parábola ${quadText(-1, b, c)}, con x en segundos. ¿Dónde es positiva la altura?`,
      `The graph of f is the parabola ${quadText(-1, b, c)}. Where is f positive?`),
    { solution: [`zeros: x = ${n(r1)} and x = ${r2}`, `${n(r1)} < x < ${r2}`], sample: [`zeros: x = ${n(r1)} and x = ${r2}`, `${n(r1)} ≤ x ≤ ${r2}`], mistake: 'inequality-endpoint' });
  } }
];

// ======================================================================= functions: increasing, decreasing, max and min
const vform = (a, h, k) => 'y = ' + (a === 1 ? '' : a === -1 ? M : n(a)) + '(' + inner(h) + ')²' + plus(k);
T['func-increase-decrease'] = [
  { name: 'a parabola', level: 1, topic: 'expression', moves: ['graph', 'graph'], make(r) {
    const a = pick(r, [1, -1]), h = nz(r, -4, 4), k = nz(r, -5, 6), inc = r() < 0.5; if (h === k) return null;
    const goesUp = (a > 0) === inc, ans = goesUp ? `x > ${n(h)}` : `x < ${n(h)}`, bad = goesUp ? `x > ${n(k)}` : `x < ${n(k)}`;
    return { text: `The graph of f is the parabola ${vform(a, h, k)}. Where is f ${inc ? 'increasing' : 'decreasing'}?`,
      solution: [`vertex: ${pt(h, k)}`, ans], sample: [`vertex: ${pt(h, k)}`, bad], mistake: 'interval-uses-y' };
  } },
  { name: 'interval notation', level: 1, topic: 'expression', moves: ['graph', 'graph'], make(r) {
    const a = pick(r, [1, -1, 2]), h = nz(r, -4, 4), k = nz(r, -5, 6); if (h === k) return null;
    const ans = a > 0 ? `(${n(h)}, ∞)` : `(−∞, ${n(h)})`, bad = a > 0 ? `(${n(k)}, ∞)` : `(−∞, ${n(k)})`;
    return { text: `The graph of f is the parabola ${vform(a, h, k)}. Where is f increasing?`, solution: [`vertex: ${pt(h, k)}`, ans], sample: [`vertex: ${pt(h, k)}`, bad], mistake: 'interval-uses-y' };
  } },
  { name: 'a thrown ball (story)', level: 1, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const h = ri(r, 2, 4), k = ri(r, 9, 25);
    return Object.assign(story('A thrown ball', 'Una pelota lanzada',
      `The graph of a ball's height is the parabola ${vform(-1, h, k)} for 0 ≤ x ≤ ${2 * h}, with x in seconds. When is the ball going up, and what is its greatest height?`,
      `La gráfica de la altura de una pelota es la parábola ${vform(-1, h, k)} para 0 ≤ x ≤ ${2 * h}, con x en segundos. ¿Cuándo sube la pelota, y cuál es su mayor altura?`,
      `The graph of f is the parabola ${vform(-1, h, k)} for 0 ≤ x ≤ ${2 * h}. Where is f increasing, and what is its maximum?`),
    { solution: [`increasing: 0 < x < ${h}`, `increasing: 0 < x < ${h}; maximum: ${k}`], sample: [`increasing: 0 < x < ${k}`], mistake: 'interval-uses-y' });
  } },
  { name: 'an absolute value and its minimum', level: 2, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const h = nz(r, -4, 4), k = nz(r, -5, 5); if (h === k) return null;
    return { text: `The graph of f is y = |${inner(h)}|${plus(k)}. Where is f decreasing, and what is its minimum?`,
      solution: [`decreasing: x < ${n(h)}`, `minimum: ${n(k)}`, `decreasing: x < ${n(h)}; minimum: ${n(k)}`], sample: [`decreasing: x < ${n(h)}`, `minimum: ${n(h)}`], mistake: 'input-output-swap' };
  } },
  { name: 'a parabola and its maximum', level: 2, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const h = nz(r, -4, 4), k = nz(r, -3, 9); if (h === k) return null;
    return { text: `The graph of f is the parabola ${vform(-1, h, k)}. Where is f decreasing, and what is its maximum?`,
      solution: [`vertex: ${pt(h, k)}`, `decreasing: x > ${n(h)}`, `decreasing: x > ${n(h)}; maximum: ${n(k)}`], sample: [`vertex: ${pt(h, k)}`, `decreasing: x > ${n(k)}`], mistake: 'interval-uses-y' };
  } },
  { name: 'a swing (story)', level: 2, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const h = ri(r, 2, 5), k = ri(r, 1, 3);
    if (h === k) return null;
    return Object.assign(story('A swing', 'Un columpio',
      `The graph of a swing's height in feet is y = |x − ${h}| + ${k}, with x in seconds. Where is the height going down, and what is the lowest height?`,
      `La gráfica de la altura de un columpio en pies es y = |x − ${h}| + ${k}, con x en segundos. ¿Dónde baja la altura, y cuál es la menor altura?`,
      `The graph of f is y = |x ${M} ${h}| + ${k}. Where is f decreasing, and what is its minimum?`),
    { solution: [`decreasing: x < ${h}`, `decreasing: x < ${h}; minimum: ${k}`], sample: [`decreasing: x < ${h}`, `decreasing: x < ${h}; minimum: ${h}`], mistake: 'input-output-swap' });
  } },
  { name: 'a restricted parabola', level: 3, topic: 'expression', moves: ['graph', 'graph', 'graph'], make(r) {
    const h = ri(r, 1, 4), k = ri(r, 2, 9), lo = h - ri(r, 1, 3), hi = h + ri(r, 1, 3); if (h === k || k <= lo) return null;
    return { text: `The graph of f is the parabola ${vform(-1, h, k)} for ${n(lo)} ≤ x ≤ ${hi}. Where is f increasing, and what is its maximum?`,
      solution: [`increasing: ${n(lo)} < x < ${h}`, `maximum: ${k}`, `increasing: ${n(lo)} < x < ${h}; maximum: ${k}`], sample: [`increasing: ${n(lo)} < x < ${k}`], mistake: 'interval-uses-y' };
  } },
  { name: 'a minimum point', level: 3, topic: 'expression', moves: ['graph', 'graph'], make(r) {
    const a = pick(r, [2, 3]), h = nz(r, -4, 4), k = nz(r, -6, 4); if (h === k) return null;
    return { text: `The graph of f is the parabola ${vform(a, h, k)}. Where is f increasing, and what is its minimum?`,
      solution: [`increasing: x > ${n(h)}`, `increasing: x > ${n(h)}; minimum: ${pt(h, k)}`], sample: [`increasing: x > ${n(h)}`, `minimum: ${pt(k, h)}`], mistake: 'coordinates-swapped' };
  } },
  { name: 'a rocket (story)', level: 3, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const h = ri(r, 3, 6), k = pick(r, [36, 49, 64]);
    return Object.assign(story('A model rocket', 'Un cohete de juguete',
      `The graph of a model rocket's height is the parabola ${vform(-1, h, k)} for 0 ≤ x ≤ ${2 * h}, with x in seconds. When is it coming down, and what is its greatest height?`,
      `La gráfica de la altura de un cohete de juguete es la parábola ${vform(-1, h, k)} para 0 ≤ x ≤ ${2 * h}, con x en segundos. ¿Cuándo baja, y cuál es su mayor altura?`,
      `The graph of f is the parabola ${vform(-1, h, k)} for 0 ≤ x ≤ ${2 * h}. Where is f decreasing, and what is its maximum?`),
    { solution: [`decreasing: ${h} < x < ${2 * h}`, `decreasing: ${h} < x < ${2 * h}; maximum: ${k}`], sample: [`decreasing: ${h} < x < ${2 * h}`, `decreasing: ${h} < x < ${2 * h}; maximum: ${h}`], mistake: 'input-output-swap' });
  } }
];

// ======================================================================= functions: a graph from a story (choose or sketch)
// three lines to choose from: the right one, its run and rise swapped, and its start on the other axis
function lineOptions(r, m, b) {
  const right = `the line through ${pt(0, b)} and ${pt(1, b + m)}`;
  const flipped = `the line through ${pt(0, b)} and ${pt(m, b + 1)}`;
  const swapped = `the line through ${pt(b, 0)} and ${pt(b + 1, m)}`;
  const opts = shuffle(r, [right, flipped, swapped]), letter = 'ABC'.charAt(opts.indexOf(right)), wrong = 'ABC'.charAt(opts.indexOf(flipped));
  return { list: opts.map((o, i) => `${'ABC'.charAt(i)}: ${o}.`).join(' '), story: opts.map((o, i) => `${'ABC'.charAt(i)}: ${o}`).join('; ') + '.', letter, wrong };
}
function segOptions(r, b, X, end) {
  const right = `the segment from ${pt(0, b)} to ${pt(X, end)}, with closed dots at both ends`;
  const up = `the segment from ${pt(0, end)} to ${pt(X, b)}, with closed dots at both ends`;
  const short = `the segment from ${pt(0, b)} to ${pt(X - 1, end)}, with closed dots at both ends`;
  const opts = shuffle(r, [right, up, short]), letter = 'ABC'.charAt(opts.indexOf(right)), wrong = 'ABC'.charAt(opts.indexOf(up));
  return { list: opts.map((o, i) => `${'ABC'.charAt(i)}: ${o}.`).join(' '), story: opts.map((o, i) => `${'ABC'.charAt(i)}: ${o}`).join('; ') + '.', letter, wrong };
}
const listEs = (s) => s.replace(/the line through (\([^()]*\)) and (\([^()]*\))/g, 'la recta que pasa por $1 y $2').replace(/the segment from (\([^()]*\)) to (\([^()]*\)), with closed dots at both ends/g, 'el segmento de $1 a $2, con puntos cerrados en los dos extremos');
T['func-graph-story'] = [
  { name: 'choose a line', level: 1, topic: 'expression', moves: ['graph'], make(r) {
    const m = pick(r, [2, 3, 4]), b = ri(r, 1, 6); if (b === m) return null;
    const o = lineOptions(r, m, b);
    return { text: `Which graph shows ${yEq(m, 1, b)}? ${o.list}`, solution: [o.letter], sample: [o.wrong], mistake: 'other' };
  } },
  { name: 'sketch a segment', level: 1, topic: 'expression', moves: ['plot', 'plot'], make(r) {
    const m = pick(r, [2, 3, 4, 5]), X = ri(r, 3, 6), b = m * X + ri(r, 0, 4) * m, end = b - m * X;
    return { text: `Sketch y = ${b} ${M} ${m}x for 0 ≤ x ≤ ${X}.`, solution: [`closed dot at ${pt(0, b)}`, `closed dot at ${pt(0, b)}; closed dot at ${pt(X, end)}`],
      sample: [`closed dot at ${pt(0, b)}`, `closed dot at ${pt(0, b)}; closed dot at ${pt(X, end + m)}`], mistake: 'other' };
  } },
  { name: 'a draining tank (story)', level: 1, topic: 'word', word: true, moves: ['graph'], make(r) {
    const m = pick(r, [2, 4, 5]), X = ri(r, 4, 8), b = m * X;
    const o = segOptions(r, b, X, 0);
    return Object.assign(story('A draining tank', 'Un tanque que se vacía',
      `A tank holds ${b} gallons and drains ${m} gallons each minute until it is empty. Let y be the gallons left after x minutes. Which graph matches? ${o.story}`,
      `Un tanque tiene ${b} galones y pierde ${m} galones cada minuto hasta vaciarse. Sea y el número de galones que quedan después de x minutos. ¿Qué gráfica corresponde? ${listEs(o.story)}`,
      `Which graph shows y = ${b} ${M} ${m}x for 0 ≤ x ≤ ${X}? ${o.list}`), { solution: [o.letter], sample: [o.wrong], mistake: 'other' });
  } },
  { name: 'choose a segment', level: 2, topic: 'expression', moves: ['graph'], make(r) {
    const m = pick(r, [2, 3, 5]), X = ri(r, 3, 6), b = m * X;
    const o = segOptions(r, b, X, 0);
    return { text: `Which graph shows y = ${b} ${M} ${m}x for 0 ≤ x ≤ ${X}? ${o.list}`, solution: [o.letter], sample: [o.wrong], mistake: 'other' };
  } },
  { name: 'sketch a walk', level: 2, topic: 'expression', moves: ['plot', 'plot', 'plot'], make(r) {
    const s = pick(r, [2, 3]), t = ri(r, 2, 4), w = ri(r, 2, 3), top = s * t;
    return { text: `Sketch f(x) = ${s}x for 0 ≤ x ≤ ${t} and f(x) = ${top} for ${t} < x ≤ ${t + w}.`,
      solution: [`closed dot at ${pt(0, 0)}`, `closed dot at ${pt(t, top)}`, `closed dot at ${pt(0, 0)}; closed dot at ${pt(t, top)}; closed dot at ${pt(t + w, top)}; ${pt(t + 1, top)}`],
      sample: [`closed dot at ${pt(0, 0)}`, `closed dot at ${pt(top, t)}`], mistake: 'coordinates-swapped' };
  } },
  { name: 'a bike ride (story)', level: 2, topic: 'word', word: true, moves: ['plot', 'plot'], make(r) {
    const m = pick(r, [3, 4, 5]), X = ri(r, 3, 6), end = m * X;
    return Object.assign(story('A bike ride', 'Un paseo en bicicleta',
      `Jun rides ${m} miles each hour for ${X} hours. Let y be the miles ridden after x hours, so y = ${m}x for 0 ≤ x ≤ ${X}. Sketch the graph by its end points.`,
      `Jun recorre ${m} millas cada hora durante ${X} horas. Sea y el número de millas recorridas después de x horas, así que y = ${m}x para 0 ≤ x ≤ ${X}. Dibuja la gráfica por sus extremos.`,
      `Sketch y = ${m}x for 0 ≤ x ≤ ${X}.`), { solution: [`closed dot at ${pt(0, 0)}`, `closed dot at ${pt(0, 0)}; closed dot at ${pt(X, end)}`], sample: [`closed dot at ${pt(0, 0)}`, `closed dot at ${pt(0, 0)}; closed dot at ${pt(end, X)}`], mistake: 'coordinates-swapped' });
  } },
  { name: 'choose a line with a negative slope', level: 3, topic: 'expression', moves: ['graph'], make(r) {
    const m = -pick(r, [2, 3, 4]), b = ri(r, 4, 9); if (b === -m) return null;
    const o = lineOptions(r, m, b);
    return { text: `Which graph shows ${yEq(m, 1, b)}? ${o.list}`, solution: [o.letter], sample: [o.wrong], mistake: 'other' };
  } },
  { name: 'sketch a cooling drink', level: 3, topic: 'expression', moves: ['plot', 'plot'], make(r) {
    const m = pick(r, [3, 4, 6]), X = ri(r, 3, 5), b = pick(r, [40, 48, 60]), end = b - m * X;
    if (end <= 0) return null;
    return { text: `Sketch y = ${b} ${M} ${m}x for 0 ≤ x ≤ ${X}.`, solution: [`${pt(0, b)}`, `${pt(0, b)}, ${pt(X, end)}`], sample: [`${pt(0, b)}`, `${pt(0, b)}, ${pt(X, b + m * X)}`], mistake: 'sign-slip' };
  } },
  { name: 'a savings jar (story)', level: 3, topic: 'word', word: true, moves: ['graph'], make(r) {
    const m = pick(r, [2, 3, 5]), b = ri(r, 4, 10); if (b === m) return null;
    const o = lineOptions(r, m, b);
    return Object.assign(story('A savings jar', 'Una alcancía',
      `A jar starts with $${b}, and Ty adds $${m} each week. Let y be the dollars after x weeks. Which graph matches? ${o.story}`,
      `Una alcancía empieza con $${b}, y Ty agrega $${m} cada semana. Sea y el número de dólares después de x semanas. ¿Qué gráfica corresponde? ${listEs(o.story)}`,
      `Which graph shows ${yEq(m, 1, b)}? ${o.list}`), { solution: [o.letter], sample: [o.wrong], mistake: 'other' });
  } }
];

// ======================================================================= functions: compare two functions shown different ways
const tableOf = (name, m, b) => `the table shows ${name}: x: 0, 1, 2; ${name}(x): ${[0, 1, 2].map((x) => n(m * x + b)).join(', ')}`;
T['func-compare'] = [
  { name: 'y-intercepts, a rule and a table', level: 1, topic: 'expression', moves: ['read-table', 'read-table', 'compare'], make(r) {
    // the function with the smaller y-intercept has the bigger rate (picking it compares the rate instead)
    const b1 = ri(r, -3, 5), b2 = b1 + ri(r, 2, 5), m2 = ri(r, 1, 3), m1 = m2 + ri(r, 1, 3), gWins = r() < 0.5;
    const F = gWins ? { mf: m1, bf: b1, mg: m2, bg: b2 } : { mf: m2, bf: b2, mg: m1, bg: b1 };
    return { text: `f(x) = ${rhs(F.mf, 1, F.bf)}, and ${tableOf('g', F.mg, F.bg)}. Which function has the greater y-intercept?`,
      solution: [`f(0) = ${n(F.bf)}`, `g(0) = ${n(F.bg)}`, gWins ? 'g' : 'f'], sample: [`f(0) = ${n(F.bf)}`, `g(0) = ${n(F.bg)}`, gWins ? 'f' : 'g'], mistake: 'compare-wrong-feature' };
  } },
  { name: 'rates, a rule and a table', level: 1, topic: 'expression', moves: ['read-table', 'compare'], make(r) {
    const m1 = ri(r, 1, 4), m2 = m1 + ri(r, 1, 3), b2 = ri(r, -2, 3), b1 = b2 + ri(r, 2, 6), gWins = r() < 0.5;
    const F = gWins ? { mf: m1, bf: b1, mg: m2, bg: b2 } : { mf: m2, bf: b2, mg: m1, bg: b1 };
    return { text: `f(x) = ${rhs(F.mf, 1, F.bf)}, and ${tableOf('g', F.mg, F.bg)}. Which function has the greater rate of change?`,
      solution: [`${n(F.mg + F.bg)} ${M} ${F.bg < 0 ? '(' + n(F.bg) + ')' : F.bg} = ${F.mg}`, gWins ? 'g' : 'f'], sample: [`${n(F.mg + F.bg)} ${M} ${F.bg < 0 ? '(' + n(F.bg) + ')' : F.bg} = ${F.mg}`, gWins ? 'f' : 'g'], mistake: 'compare-wrong-feature' };
  } },
  { name: 'two gyms (story)', level: 1, topic: 'word', word: true, moves: ['read-table', 'compare'], make(r) {
    const mA = pick(r, [20, 25, 30]), bA = pick(r, [40, 50, 60]), mB = mA + pick(r, [5, 10]), bB = bA - pick(r, [20, 30]);
    if (bB <= 0) return null;
    return Object.assign(story('Two gyms', 'Dos gimnasios',
      `Gym A costs f(x) = ${rhs(mA, 1, bA)} dollars for x months. Gym B's costs are in a table: x: 0, 1, 2; g(x): ${bB}, ${bB + mB}, ${bB + 2 * mB}. Which gym has the greater starting fee, its y-intercept?`,
      `El gimnasio A cuesta f(x) = ${rhs(mA, 1, bA)} dólares por x meses. Los costos del gimnasio B están en una tabla: x: 0, 1, 2; g(x): ${bB}, ${bB + mB}, ${bB + 2 * mB}. ¿Qué gimnasio tiene la mayor cuota inicial, su intercepto con el eje y?`,
      `f(x) = ${rhs(mA, 1, bA)}, and ${tableOf('g', mB, bB)}. Which function has the greater y-intercept?`),
    { solution: [`f(0) = ${bA}`, `g(0) = ${bB}`, 'f'], sample: [`f(0) = ${bA}`, `g(0) = ${bB}`, 'g'], mistake: 'compare-wrong-feature' });
  } },
  { name: 'rates, a rule and a graph', level: 2, topic: 'expression', moves: ['read-table', 'unit-rate', 'compare'], make(r) {
    const m1 = ri(r, 1, 4), m2 = m1 + ri(r, 1, 3), b2 = ri(r, -3, 2), b1 = b2 + ri(r, 2, 5), gWins = r() < 0.5;
    const F = gWins ? { mf: m1, bf: b1, mg: m2, bg: b2 } : { mf: m2, bf: b2, mg: m1, bg: b1 };
    return { text: `f(x) = ${rhs(F.mf, 1, F.bf)}, and the graph of g is the line through ${pt(0, F.bg)} and ${pt(2, F.bg + 2 * F.mg)}. Which function has the greater rate of change?`,
      solution: [`g(2) = ${n(F.bg + 2 * F.mg)}`, `(${n(F.bg + 2 * F.mg)} ${M} ${F.bg < 0 ? '(' + n(F.bg) + ')' : F.bg})/2 = ${F.mg}`, gWins ? 'g' : 'f'],
      sample: [`g(2) = ${n(F.bg + 2 * F.mg)}`, `(${n(F.bg + 2 * F.mg)} ${M} ${F.bg < 0 ? '(' + n(F.bg) + ')' : F.bg})/2 = ${F.mg}`, gWins ? 'f' : 'g'], mistake: 'compare-wrong-feature' };
  } },
  { name: 'how much greater', level: 2, topic: 'expression', moves: ['read-table', 'read-table', 'add-signed', 'compare'], make(r) {
    const bf = ri(r, -4, 4), bg = bf + ri(r, 2, 7), mf = ri(r, 1, 4), mg = ri(r, 1, 4);
    return { text: `f(x) = ${rhs(mf, 1, bf)}, and ${tableOf('g', mg, bg)}. How much greater is the y-intercept of g than the y-intercept of f?`,
      solution: [`f(0) = ${n(bf)}`, `g(0) = ${n(bg)}`, `${n(bg)} ${M} ${bf < 0 ? '(' + n(bf) + ')' : bf} = ${bg - bf}`, String(bg - bf)],
      sample: [`f(0) = ${n(bf)}`, `g(0) = ${n(bg)}`, `${n(bg)} ${M} ${bf < 0 ? '(' + n(bf) + ')' : bf} = ${bg - bf + 2}`], mistake: 'arithmetic' };
  } },
  { name: 'two runners (story)', level: 2, topic: 'word', word: true, moves: ['unit-rate', 'compare'], make(r) {
    const m1 = pick(r, [5, 6]), m2 = m1 + pick(r, [1, 2]), b2 = 0, b1 = pick(r, [10, 20]);
    return Object.assign(story('Two runners', 'Dos corredoras',
      `Lia is f(x) = ${rhs(m1, 1, b1)} meters from the start after x seconds. The graph of Kim's distance g is the line through (0, 0) and (2, ${2 * m2}). Who is faster, by the greater rate of change?`,
      `Lia está a f(x) = ${rhs(m1, 1, b1)} metros de la salida después de x segundos. La gráfica de la distancia g de Kim es la recta que pasa por (0, 0) y (2, ${2 * m2}). ¿Quién es más rápida, por la mayor razón de cambio?`,
      `f(x) = ${rhs(m1, 1, b1)}, and the graph of g is the line through ${pt(0, b2)} and ${pt(2, 2 * m2)}. Which function has the greater rate of change?`),
    { solution: [`${2 * m2}/2 = ${m2}`, 'g'], sample: [`${2 * m2}/2 = ${m2}`, 'f'], mistake: 'compare-wrong-feature' });
  } },
  { name: 'maximums', level: 3, topic: 'expression', moves: ['graph', 'graph', 'compare'], make(r) {
    const h1 = nz(r, -3, 3), k1 = ri(r, 2, 8), h2 = nz(r, -3, 3), k2 = k1 + pick(r, [-3, -2, 2, 3]); if (h1 === h2) return null;
    const gWins = k2 > k1;
    return { text: `f(x) = ${M}(${inner(h1)})²${plus(k1)}, and the graph of g is the parabola with vertex ${pt(h2, k2)} through ${pt(h2 + 1, k2 - 1)}. Which function has the greater maximum?`,
      solution: [`f(${n(h1)}) = ${n(k1)}`, `g(${n(h2)}) = ${n(k2)}`, gWins ? 'g' : 'f'], sample: [`f(${n(h1)}) = ${n(k1)}`, `g(${n(h2)}) = ${n(k2 + 4)}`], mistake: 'arithmetic' };
  } },
  { name: 'values at a point', level: 3, topic: 'expression', moves: ['substitute', 'read-table', 'compare'], make(r) {
    const mf = ri(r, 2, 4), bf = ri(r, -3, 3), mg = ri(r, 1, 5), bg = ri(r, -3, 6), a = 4, vf = mf * a + bf, vg = mg * a + bg;
    if (vf === vg || mf === mg) return null;
    return { text: `f(x) = ${rhs(mf, 1, bf)}, and ${tableOf('g', mg, bg)}. Which function has the greater value at x = ${a}?`,
      solution: [`f(${a}) = ${n(vf)}`, `g(${a}) = ${n(vg)}`, vf > vg ? 'f' : 'g'], sample: [`f(${a}) = ${n(vf)}`, `g(${a}) = ${n(vg)}`, vf > vg ? 'g' : 'f'], mistake: 'other' };
  } },
  { name: 'two plants (story)', level: 3, topic: 'word', word: true, moves: ['read-table', 'read-table', 'add-signed', 'compare'], make(r) {
    const bf = ri(r, 2, 6), bg = bf + ri(r, 3, 8), mf = ri(r, 2, 4), mg = ri(r, 1, 3);
    return Object.assign(story('Two plants', 'Dos plantas',
      `One plant is f(x) = ${rhs(mf, 1, bf)} cm tall after x weeks. A table gives the other: x: 0, 1, 2; g(x): ${bg}, ${bg + mg}, ${bg + 2 * mg}. How much taller was g at the start, at x = 0?`,
      `Una planta mide f(x) = ${rhs(mf, 1, bf)} cm después de x semanas. Una tabla da la otra: x: 0, 1, 2; g(x): ${bg}, ${bg + mg}, ${bg + 2 * mg}. ¿Cuánto más alta era g al principio, en x = 0?`,
      `f(x) = ${rhs(mf, 1, bf)}, and ${tableOf('g', mg, bg)}. How much greater is the y-intercept of g than the y-intercept of f?`),
    { solution: [`${bg} ${M} ${bf} = ${bg - bf}`, String(bg - bf)], sample: [`${bg} ${M} ${bf} = ${bg + bf}`], mistake: 'arithmetic' });
  } }
];

// ======================================================================= functions: absolute value and square root graphs
const absText = (a, h, k) => (a === 1 ? '' : a === -1 ? M : n(a)) + `|${inner(h)}|` + plus(k);
const sqrtText = (a, h, k) => (a === 1 ? '' : a === -1 ? M : n(a)) + `√(${inner(h)})` + plus(k);
T['func-graph-abs-sqrt'] = [
  { name: 'a V', level: 1, topic: 'expression', moves: ['plot', 'plot', 'graph'], make(r) {
    const h = nz(r, -5, 5), k = ri(r, -4, 5);
    return { text: `Graph f(x) = ${absText(1, h, k)}.`, solution: [pt(h, k), pt(h + 1, k + 1), pts([[h, k], [h - 1, k + 1], [h + 1, k + 1]])],
      sample: [pt(-h, k)], mistake: 'shift-direction' };
  } },
  { name: 'a V, two more points', level: 1, topic: 'expression', moves: ['plot', 'graph'], make(r) {
    const h = nz(r, -4, 4), k = ri(r, -3, 4);
    return { text: `Graph f(x) = ${absText(1, h, k)}.`, solution: [pt(h, k), pts([[h, k], [h - 2, k + 2], [h + 2, k + 2]])],
      sample: [pt(h, k), pts([[h, k], [h - 2, k + 2], [h + 2, k - 2]])], mistake: 'sign-slip' };
  } },
  { name: 'a ramp (story)', level: 1, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const h = ri(r, 2, 6), k = ri(r, 1, 3);
    return Object.assign(story('A skate ramp', 'Una rampa de patinaje',
      `A skate park ramp is ${k} feet high at its lowest point. Its height is y = |x − ${h}| + ${k} feet at x feet along the park. Graph y by its key points.`,
      `Una rampa de un parque de patinaje mide ${k} pies de alto en su punto más bajo. Su altura es y = |x − ${h}| + ${k} pies a x pies del inicio del parque. Grafica y por sus puntos clave.`,
      `Graph y = |x ${M} ${h}| + ${k}.`), { solution: [pt(h, k), pts([[h, k], [h - 1, k + 1], [h + 1, k + 1]])], sample: [pt(-h, k)], mistake: 'shift-direction' });
  } },
  { name: 'a square root', level: 2, topic: 'expression', moves: ['plot', 'plot', 'graph'], make(r) {
    const h = nz(r, -5, 5), k = ri(r, -4, 4);
    return { text: `Graph f(x) = ${sqrtText(1, h, k)}.`, solution: [pt(h, k), pts([[h + 1, k + 1], [h + 4, k + 2]]), pts([[h, k], [h + 1, k + 1], [h + 4, k + 2]])],
      sample: [pt(-h, k)], mistake: 'shift-direction' };
  } },
  { name: 'an upside-down V', level: 2, topic: 'expression', moves: ['plot', 'plot', 'graph'], make(r) {
    const h = nz(r, -4, 4), k = ri(r, 1, 6);
    return { text: `Graph f(x) = ${absText(-1, h, k)}.`, solution: [pt(h, k), pt(h + 1, k - 1), pts([[h, k], [h - 1, k - 1], [h + 1, k - 1]])],
      sample: [pt(h, k), pt(h + 1, k + 1)], mistake: 'sign-slip' };
  } },
  { name: 'a fountain (story)', level: 2, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const k = ri(r, 1, 3);
    return Object.assign(story('A fountain', 'Una fuente',
      `The water in a fountain is y = √x + ${k} feet high at x feet from the spout. Graph y by its starting point and two more points.`,
      `El agua de una fuente está a y = √x + ${k} pies de alto a x pies de la boquilla. Grafica y por su punto inicial y dos puntos más.`,
      `Graph y = √x + ${k}.`), { solution: [pt(0, k), pts([[0, k], [1, k + 1], [4, k + 2]])], sample: [pt(0, k), pts([[0, k], [1, k + 1], [4, k + 4]])], mistake: 'arithmetic' });
  } },
  { name: 'a stretched V', level: 3, topic: 'expression', moves: ['plot', 'plot', 'graph'], make(r) {
    const a = pick(r, [2, 3]), h = nz(r, -4, 4), k = ri(r, -5, 3);
    return { text: `Graph f(x) = ${absText(a, h, k)}.`, solution: [pt(h, k), pt(h + 1, k + a), pts([[h, k], [h - 1, k + a], [h + 1, k + a]])],
      sample: [pt(-h, k)], mistake: 'shift-direction' };
  } },
  { name: 'a stretched square root', level: 3, topic: 'expression', moves: ['plot', 'plot', 'graph'], make(r) {
    const a = pick(r, [2, 3, -2]), h = nz(r, -4, 4), k = ri(r, -4, 4);
    return { text: `Graph f(x) = ${sqrtText(a, h, k)}.`, solution: [pt(h, k), pts([[h + 1, k + a], [h + 4, k + 2 * a]]), pts([[h, k], [h + 1, k + a], [h + 4, k + 2 * a]])],
      sample: [pt(h, k), pts([[h + 1, k + a], [h + 4, k + 4 * a]])], mistake: 'arithmetic' };
  } },
  { name: 'a bouncing light (story)', level: 3, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const h = ri(r, 2, 5), a = pick(r, [2, 3]);
    return Object.assign(story('A light beam', 'Un rayo de luz',
      `A light beam hits a mirror and bounces off. Its path is y = ${a}|x − ${h}|, with the mirror at the point where y = 0. Graph the path by its key points.`,
      `Un rayo de luz llega a un espejo y rebota. Su camino es y = ${a}|x − ${h}|, con el espejo en el punto donde y = 0. Grafica el camino por sus puntos clave.`,
      `Graph y = ${a}|x ${M} ${h}|.`), { solution: [pt(h, 0), pts([[h, 0], [h - 1, a], [h + 1, a]])], sample: [pt(0, h)], mistake: 'coordinates-swapped' });
  } }
];

// ======================================================================= functions: piecewise and step graphs
const linR2 = (m, b) => rhs(m, 1, b);
T['func-piecewise-graph'] = [
  { name: 'two pieces', level: 1, topic: 'expression', moves: ['plot', 'plot', 'plot', 'plot', 'graph'], make(r) {
    const a = ri(r, -2, 3), m1 = pick(r, [1, 2, -1]), b1 = ri(r, -3, 3), m2 = pick(r, [-1, 1, -2]), b2 = ri(r, -2, 6);
    const e1 = m1 * a + b1, e2 = m2 * a + b2; if (e1 === e2) return null;
    const p1 = [a - 1, m1 * (a - 1) + b1], p2 = [a + 1, m2 * (a + 1) + b2];
    return { text: `Graph f(x) = ${linR2(m1, b1)} for x < ${n(a)} and f(x) = ${linR2(m2, b2)} for x ≥ ${n(a)}.`,
      solution: [`open dot at ${pt(a, e1)}`, pt(p1[0], p1[1]), `closed dot at ${pt(a, e2)}`, pt(p2[0], p2[1]), `open dot at ${pt(a, e1)}; ${pt(p1[0], p1[1])}; closed dot at ${pt(a, e2)}; ${pt(p2[0], p2[1])}`],
      sample: [`closed dot at ${pt(a, e1)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'two pieces, the second end', level: 1, topic: 'expression', moves: ['plot', 'plot', 'graph'], make(r) {
    const a = ri(r, -2, 3), m1 = pick(r, [1, 2, 3]), b1 = ri(r, -3, 3), b2 = ri(r, -4, 5);
    const e1 = m1 * a + b1; if (e1 === b2) return null;
    return { text: `Graph f(x) = ${linR2(m1, b1)} for x ≤ ${n(a)} and f(x) = ${n(b2)} for x > ${n(a)}.`,
      solution: [`closed dot at ${pt(a, e1)}`, `open dot at ${pt(a, b2)}`, `closed dot at ${pt(a, e1)}; ${pt(a - 1, e1 - m1)}; open dot at ${pt(a, b2)}; ${pt(a + 1, b2)}`],
      sample: [`closed dot at ${pt(a, e1)}`, `closed dot at ${pt(a, b2)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'parking (story)', level: 1, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const c1 = pick(r, [3, 4, 5]), c2 = c1 + pick(r, [2, 3, 4]);
    return Object.assign(story('Parking', 'Estacionamiento',
      `Parking costs $${c1} for up to 1 hour and $${c2} for more than 1 hour, up to 2 hours. Let f(x) be the cost for x hours. Graph the cost by its end points.`,
      `Estacionar cuesta $${c1} por hasta 1 hora y $${c2} por más de 1 hora, hasta 2 horas. Sea f(x) el costo por x horas. Grafica el costo por sus extremos.`,
      `Graph f(x) = ${c1} for 0 < x ≤ 1 and f(x) = ${c2} for 1 < x ≤ 2.`),
    { solution: [`open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}`, `open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}; open dot at ${pt(1, c2)}; closed dot at ${pt(2, c2)}`],
      sample: [`closed dot at ${pt(0, c1)}`], mistake: 'inequality-endpoint' });
  } },
  { name: 'a step function', level: 2, topic: 'expression', moves: ['plot', 'plot', 'plot', 'plot', 'graph'], make(r) {
    const c1 = ri(r, 1, 4), c2 = c1 + ri(r, 1, 3);
    return { text: `Graph f(x) = ${c1} for 0 < x ≤ 1 and f(x) = ${c2} for 1 < x ≤ 2.`,
      solution: [`open dot at ${pt(0, c1)}`, `closed dot at ${pt(1, c1)}`, `open dot at ${pt(1, c2)}`, `closed dot at ${pt(2, c2)}`, `open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}; open dot at ${pt(1, c2)}; closed dot at ${pt(2, c2)}`],
      sample: [`open dot at ${pt(0, c1)}`, `closed dot at ${pt(1, c1)}`, `closed dot at ${pt(1, c2)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'a step that goes down', level: 2, topic: 'expression', moves: ['plot', 'plot', 'graph'], make(r) {
    const c1 = ri(r, 4, 8), c2 = c1 - ri(r, 1, 3), a = ri(r, 1, 3);
    return { text: `Graph f(x) = ${c1} for 0 ≤ x < ${a} and f(x) = ${c2} for ${a} ≤ x ≤ ${a + 2}.`,
      solution: [`closed dot at ${pt(0, c1)}; open dot at ${pt(a, c1)}`, `closed dot at ${pt(0, c1)}; open dot at ${pt(a, c1)}; closed dot at ${pt(a, c2)}; closed dot at ${pt(a + 2, c2)}`],
      sample: [`closed dot at ${pt(0, c1)}; closed dot at ${pt(a, c1)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'shipping (story)', level: 2, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const c1 = pick(r, [5, 6, 7]), c2 = c1 + pick(r, [3, 4]);
    return Object.assign(story('Shipping a box', 'Enviar una caja',
      `Shipping a box costs $${c1} for up to 2 pounds and $${c2} for more than 2 pounds, up to 4 pounds. Let f(x) be the cost for x pounds. Graph the cost by its end points.`,
      `Enviar una caja cuesta $${c1} por hasta 2 libras y $${c2} por más de 2 libras, hasta 4 libras. Sea f(x) el costo por x libras. Grafica el costo por sus extremos.`,
      `Graph f(x) = ${c1} for 0 < x ≤ 2 and f(x) = ${c2} for 2 < x ≤ 4.`),
    { solution: [`open dot at ${pt(0, c1)}; closed dot at ${pt(2, c1)}`, `open dot at ${pt(0, c1)}; closed dot at ${pt(2, c1)}; open dot at ${pt(2, c2)}; closed dot at ${pt(4, c2)}`],
      sample: [`open dot at ${pt(0, c1)}; closed dot at ${pt(2, c1)}`, `open dot at ${pt(0, c1)}; closed dot at ${pt(2, c1)}; closed dot at ${pt(2, c2)}`], mistake: 'inequality-endpoint' });
  } },
  { name: 'three pieces', level: 3, topic: 'expression', moves: ['plot', 'plot', 'graph'], make(r) {
    const c1 = ri(r, 1, 3), c2 = c1 + ri(r, 1, 2), c3 = c2 + ri(r, 1, 2);
    return { text: `Graph f(x) = ${c1} for 0 < x ≤ 1 and f(x) = ${c2} for 1 < x ≤ 2 and f(x) = ${c3} for 2 < x ≤ 3.`,
      solution: [`open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}`, `open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}; open dot at ${pt(1, c2)}; closed dot at ${pt(2, c2)}; open dot at ${pt(2, c3)}; closed dot at ${pt(3, c3)}`],
      sample: [`open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}`, `open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}; open dot at ${pt(1, c2)}; closed dot at ${pt(2, c2)}; closed dot at ${pt(2, c3)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'a line then a number', level: 3, topic: 'expression', moves: ['plot', 'plot', 'plot', 'graph'], make(r) {
    const a = ri(r, 1, 3), m = pick(r, [2, -2, 3]), b = ri(r, -3, 3), c = ri(r, -3, 6), e = m * a + b; if (e === c) return null;
    return { text: `Graph f(x) = ${linR2(m, b)} for x < ${a} and f(x) = ${n(c)} for x ≥ ${a}.`,
      solution: [`open dot at ${pt(a, e)}`, pt(a - 1, e - m), `open dot at ${pt(a, e)}; ${pt(a - 1, e - m)}; closed dot at ${pt(a, c)}; ${pt(a + 1, c)}`],
      sample: [`open dot at ${pt(a, e)}`, pt(a - 1, e + m)], mistake: 'sign-slip' };
  } },
  { name: 'a taxi (story)', level: 3, topic: 'word', word: true, moves: ['plot', 'graph'], make(r) {
    const c1 = pick(r, [4, 5]), c2 = c1 + 3, c3 = c2 + 3;
    return Object.assign(story('A taxi ride', 'Un viaje en taxi',
      `A taxi charges $${c1} for up to 1 mile, $${c2} for more than 1 mile up to 2 miles, and $${c3} for more than 2 miles up to 3 miles. Let f(x) be the cost for x miles. Graph the cost by its end points.`,
      `Un taxi cobra $${c1} por hasta 1 milla, $${c2} por más de 1 milla hasta 2 millas, y $${c3} por más de 2 millas hasta 3 millas. Sea f(x) el costo por x millas. Grafica el costo por sus extremos.`,
      `Graph f(x) = ${c1} for 0 < x ≤ 1 and f(x) = ${c2} for 1 < x ≤ 2 and f(x) = ${c3} for 2 < x ≤ 3.`),
    { solution: [`open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}`, `open dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}; open dot at ${pt(1, c2)}; closed dot at ${pt(2, c2)}; open dot at ${pt(2, c3)}; closed dot at ${pt(3, c3)}`],
      sample: [`closed dot at ${pt(0, c1)}; closed dot at ${pt(1, c1)}`], mistake: 'inequality-endpoint' });
  } }
];

// ======================================================================= exponential: graph an exponential function
T['exp-graph'] = [
  { name: 'a power of a number', level: 1, topic: 'exponential', moves: ['substitute', 'plot', 'graph'], make(r) {
    const b = pick(r, [2, 3]);
    return { text: `Graph y = ${b}^x.`, solution: [pt(0, 1), pt(1, b), pts([[0, 1], [1, b], [2, b * b]])], sample: [pt(0, 1), pt(1, b), pts([[0, 1], [1, b], [3, 3 * b]])], mistake: 'add-vs-multiply' };
  } },
  { name: 'a starting number', level: 1, topic: 'exponential', moves: ['substitute', 'plot', 'graph'], make(r) {
    const a = pick(r, [2, 3, 4, 5]), b = pick(r, [2, 3]);
    return { text: `Graph y = ${a}(${b})^x.`, solution: [`y-intercept ${pt(0, a)}`, pt(1, a * b), pts([[0, a], [1, a * b], [2, a * b * b]])], sample: [`y-intercept ${pt(a, 0)}`], mistake: 'coordinates-swapped' };
  } },
  { name: 'bacteria (story)', level: 1, topic: 'word', word: true, moves: ['substitute', 'graph'], make(r) {
    const a = pick(r, [3, 5, 10]);
    return Object.assign(story('Growing bacteria', 'Bacterias que crecen',
      `A dish starts with ${a} bacteria, and the number doubles every hour, so y = ${a}(2)^x after x hours. Graph y by its key points.`,
      `Un plato empieza con ${a} bacterias, y el número se duplica cada hora, así que y = ${a}(2)^x después de x horas. Grafica y por sus puntos clave.`,
      `Graph y = ${a}(2)^x.`), { solution: [pt(0, a), pts([[0, a], [1, 2 * a], [2, 4 * a]])], sample: [pt(0, a), pts([[0, a], [1, 2 * a], [3, 6 * a]])], mistake: 'add-vs-multiply' });
  } },
  { name: 'decay', level: 2, topic: 'exponential', moves: ['substitute', 'plot', 'graph'], make(r) {
    const a = pick(r, [4, 8, 16]);
    return { text: `Graph y = ${a}(1/2)^x.`, solution: [pt(0, a), pt(1, a / 2), pts([[0, a], [1, a / 2], [2, a / 4]])], sample: [pt(0, a), pt(1, a / 2), pts([[0, a], [1, a / 2], [2, 0]])], mistake: 'add-vs-multiply' };
  } },
  { name: 'a negative x', level: 2, topic: 'exponential', moves: ['substitute', 'plot', 'graph'], make(r) {
    const a = pick(r, [2, 3, 6]), b = pick(r, [2, 3]), left = `(${M}1, ${fnum(a / b)})`;
    return { text: `Graph y = ${a}(${b})^x.`, solution: [pt(0, a), left, `${pt(0, a)}, ${left}, ${pt(1, a * b)}`], sample: [pt(0, a), `(${M}1, ${n(-a * b)})`], mistake: 'sign-slip' };
  } },
  { name: 'a car loses value (story)', level: 2, topic: 'word', word: true, moves: ['substitute', 'graph'], make(r) {
    const a = pick(r, [16, 32]);
    return Object.assign(story('A car loses value', 'Un carro pierde valor',
      `A car is worth ${a} thousand dollars, and its value is cut in half every 3 years, so y = ${a}(1/2)^x after x periods of 3 years. Graph y by its key points.`,
      `Un carro vale ${a} mil dólares, y su valor se reduce a la mitad cada 3 años, así que y = ${a}(1/2)^x después de x periodos de 3 años. Grafica y por sus puntos clave.`,
      `Graph y = ${a}(1/2)^x.`), { solution: [pt(0, a), pts([[0, a], [1, a / 2], [2, a / 4]])], sample: [pt(0, a), pts([[0, a], [1, a / 2], [2, 0]])], mistake: 'add-vs-multiply' });
  } },
  { name: 'a shift up', level: 3, topic: 'exponential', moves: ['substitute', 'graph', 'graph'], make(r) {
    const b = pick(r, [2, 3]), k = nz(r, -4, 4);
    return { text: `Graph y = ${b}^x${plus(k)}.`, solution: [pt(0, 1 + k), `asymptote y = ${n(k)}`, `${pts([[0, 1 + k], [1, b + k], [2, b * b + k]])}; asymptote y = ${n(k)}`],
      sample: [pt(0, 1 + k), 'asymptote y = 0'], mistake: 'other' };
  } },
  { name: 'a shift, the points', level: 3, topic: 'exponential', moves: ['substitute', 'graph'], make(r) {
    const a = pick(r, [2, 3]), b = 2, k = nz(r, -5, 5);
    return { text: `Graph y = ${a}(${b})^x${plus(k)}.`, solution: [pt(0, a + k), pts([[0, a + k], [1, a * b + k], [2, a * b * b + k]])], sample: [pt(0, a + k), pts([[0, a + k], [1, a * b], [2, a * b * b]])], mistake: 'other' };
  } },
  { name: 'savings (story)', level: 3, topic: 'word', word: true, moves: ['substitute', 'graph'], make(r) {
    const a = pick(r, [100, 200]);
    return Object.assign(story('Money that triples', 'Dinero que se triplica',
      `A fund starts with $${a}, and its value triples every 10 years, so y = ${a}(3)^x after x decades. Graph y by its key points.`,
      `Un fondo empieza con $${a}, y su valor se triplica cada 10 años, así que y = ${a}(3)^x después de x décadas. Grafica y por sus puntos clave.`,
      `Graph y = ${a}(3)^x.`), { solution: [pt(0, a), pts([[0, a], [1, 3 * a], [2, 9 * a]])], sample: [pt(0, a), pts([[0, a], [1, 3 * a], [2, 6 * a]])], mistake: 'add-vs-multiply' });
  } }
];

// ======================================================================= quadratics: graph a parabola and label its key features
const LABELS = 'Label the vertex, the zeros and the y-intercept.';
function quadFull(a, r1, r2) {
  const b = -a * (r1 + r2), c = a * r1 * r2, h = (r1 + r2) / 2, k = a * (h - r1) * (h - r2);
  return { b, c, h, k };
}
T['quad-graph-features'] = [
  { name: 'opens up', level: 1, topic: 'quadratic', moves: ['graph', 'factor', 'substitute', 'graph'], make(r) {
    const r1 = -ri(r, 1, 5), r2 = r1 + 2 * ri(r, 1, 4), q = quadFull(1, r1, r2);
    if (q.h === 0 || q.c === 0) return null;
    const parts = [`vertex ${pt(q.h, q.k)}`, `zeros ${pt(r1, 0)}, ${pt(r2, 0)}`, `y-intercept ${pt(0, q.c)}`];
    return { text: `Graph ${quadText(1, q.b, q.c)}. ${LABELS}`, solution: parts.concat([parts.join('; ')]), sample: [`vertex ${pt(-q.h, q.k)}`], mistake: 'vertex-sign' };
  } },
  { name: 'opens up, the y-intercept', level: 1, topic: 'quadratic', moves: ['graph', 'graph'], make(r) {
    const r1 = ri(r, -6, 2), r2 = r1 + 2 * ri(r, 1, 3), q = quadFull(1, r1, r2);
    if (q.c === 0 || [r1, r2].includes(q.c)) return null;
    const parts = [`vertex ${pt(q.h, q.k)}`, `zeros ${pt(r1, 0)}, ${pt(r2, 0)}`, `y-intercept ${pt(0, q.c)}`];
    return { text: `Graph ${quadText(1, q.b, q.c)}. ${LABELS}`, solution: [parts[0], parts.join('; ')], sample: [parts[0], `${parts[0]}; ${parts[1]}; y-intercept ${pt(q.c, 0)}`], mistake: 'intercept-axis-swap' };
  } },
  { name: 'a kicked ball (story)', level: 1, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const s = pick(r, [4, 6, 8, 10]), h = s / 2, k = h * h;
    return Object.assign(story('A kicked ball', 'Una pelota pateada',
      `A kicked ball's path is y = −x² + ${s}x, with x and y in meters. Graph the path and label the vertex, the zeros and the y-intercept.`,
      `El camino de una pelota pateada es y = −x² + ${s}x, con x e y en metros. Grafica el camino y marca el vértice, los ceros y el intercepto con el eje y.`,
      `Graph ${quadText(-1, s, 0)}. ${LABELS}`),
    { solution: [`vertex ${pt(h, k)}`, `vertex ${pt(h, k)}; zeros ${pt(0, 0)}, ${pt(s, 0)}; y-intercept ${pt(0, 0)}`], sample: [`vertex ${pt(-h, k)}`], mistake: 'vertex-sign' });
  } },
  { name: 'opens down', level: 2, topic: 'quadratic', moves: ['graph', 'factor', 'substitute', 'graph'], make(r) {
    const r1 = -ri(r, 1, 5), r2 = r1 + 2 * ri(r, 1, 4), q = quadFull(-1, r1, r2);
    if (q.h === 0 || q.c === 0 || [r1, r2].includes(q.c)) return null;
    const parts = [`vertex ${pt(q.h, q.k)}`, `zeros ${pt(r1, 0)}, ${pt(r2, 0)}`, `y-intercept ${pt(0, q.c)}`];
    return { text: `Graph ${quadText(-1, q.b, q.c)}. ${LABELS}`, solution: parts.concat([parts.join('; ')]), sample: parts.slice(0, 2).concat([`y-intercept ${pt(q.c, 0)}`]), mistake: 'intercept-axis-swap' };
  } },
  { name: 'the axis of symmetry', level: 2, topic: 'quadratic', moves: ['graph', 'graph', 'graph'], make(r) {
    const r1 = -ri(r, 1, 6), r2 = r1 + 2 * ri(r, 1, 4), q = quadFull(1, r1, r2);
    if (q.h === 0 || q.c === 0) return null;
    return { text: `Graph ${quadText(1, q.b, q.c)}. Label the vertex, the axis of symmetry and the y-intercept.`,
      solution: [`axis of symmetry x = ${n(q.h)}`, `vertex ${pt(q.h, q.k)}`, `vertex ${pt(q.h, q.k)}; axis of symmetry x = ${n(q.h)}; y-intercept ${pt(0, q.c)}; ${pt(2 * q.h, q.c)}`],
      sample: [`axis of symmetry x = ${n(-q.h)}`], mistake: 'vertex-sign' };
  } },
  { name: 'a bridge arch (story)', level: 2, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const d = pick(r, [2, 3, 4]), k = d * d;
    return Object.assign(story('A bridge arch', 'El arco de un puente',
      `A bridge arch is the parabola y = −x² + ${k}, with x and y in meters. Graph the arch and label the vertex, the zeros and the y-intercept.`,
      `El arco de un puente es la parábola y = −x² + ${k}, con x e y en metros. Grafica el arco y marca el vértice, los ceros y el intercepto con el eje y.`,
      `Graph ${quadText(-1, 0, k)}. ${LABELS}`),
    { solution: [`zeros ${pt(-d, 0)}, ${pt(d, 0)}`, `vertex ${pt(0, k)}; zeros ${pt(-d, 0)}, ${pt(d, 0)}; y-intercept ${pt(0, k)}`], sample: [`zeros ${pt(0, -d)}, ${pt(0, d)}`], mistake: 'intercept-axis-swap' });
  } },
  { name: 'vertex form, no zeros asked', level: 3, topic: 'quadratic', moves: ['graph', 'graph', 'graph'], make(r) {
    const a = pick(r, [1, 2, -1]), h = nz(r, -3, 3), k = nz(r, -5, 5), c = a * h * h + k;
    if (c === k) return null;
    return { text: `Graph ${vform(a, h, k)}. Label the vertex and the y-intercept.`,
      solution: [`vertex ${pt(h, k)}`, `y-intercept ${pt(0, c)}`, `vertex ${pt(h, k)}; y-intercept ${pt(0, c)}; ${pt(2 * h, c)}`], sample: [`vertex ${pt(-h, k)}`], mistake: 'vertex-sign' };
  } },
  { name: 'a leading number', level: 3, topic: 'quadratic', moves: ['graph', 'factor', 'graph'], make(r) {
    const a = pick(r, [2, -2]), r1 = -ri(r, 1, 4), r2 = r1 + 2 * ri(r, 1, 3), q = quadFull(a, r1, r2);
    if (q.h === 0 || q.c === 0 || [r1, r2].includes(q.c)) return null;
    const parts = [`vertex ${pt(q.h, q.k)}`, `zeros ${pt(r1, 0)}, ${pt(r2, 0)}`, `y-intercept ${pt(0, q.c)}`];
    return { text: `Graph ${quadText(a, q.b, q.c)}. ${LABELS}`, solution: [parts[1], parts.join('; ')], sample: [`zeros ${pt(-r1, 0)}, ${pt(-r2, 0)}`], mistake: 'sign-slip' };
  } },
  { name: 'a water jet (story)', level: 3, topic: 'word', word: true, moves: ['graph', 'graph'], make(r) {
    const r2 = pick(r, [4, 6, 8]), q = quadFull(-1, 0, r2), h = r2 / 2;
    return Object.assign(story('A water jet', 'Un chorro de agua',
      `A water jet's path is y = −x² + ${r2}x, with x and y in feet. Graph the path and label the vertex, the zeros and the y-intercept.`,
      `El camino de un chorro de agua es y = −x² + ${r2}x, con x e y en pies. Grafica el camino y marca el vértice, los ceros y el intercepto con el eje y.`,
      `Graph ${quadText(-1, r2, 0)}. ${LABELS}`),
    { solution: [`zeros ${pt(0, 0)}, ${pt(r2, 0)}`, `vertex ${pt(h, q.k)}; zeros ${pt(0, 0)}, ${pt(r2, 0)}; y-intercept ${pt(0, 0)}`], sample: [`zeros ${pt(0, 0)}, ${pt(r2, 0)}`, `vertex ${pt(q.k, h)}`], mistake: 'coordinates-swapped' });
  } }
];

module.exports = { T, dropped: {} };
