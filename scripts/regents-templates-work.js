/*
 * Regents practice templates: shown work. Part II (2 credits), Part III (4 credits) and Part IV (6 credits). See
 * scripts/regents-templates.js for the template shape. Original items only.
 *
 * Every candidate: the engine finishes `solution` line by line; `rubric` is this item's own data in the format's shape
 * (the General Rules need none); `slips` are planted slips, each with the credit this item's rubric gives it (the
 * generator keeps the candidate only when credit() agrees, and test/regents-items.js checks it again). On a problem
 * where the engine cannot compare later lines (a system, a graph, a data list), work with a slip keeps the `steps`
 * its correct lines reached before the slip, and is "a teacher would decide" only when it reached none: so those
 * items carry `steps`, which also serve correct work that stops early.
 */
'use strict';
const { M, ri, pick, nz, gcd, n, fr, sup, pw, sum, lin, quad, fac, xs, pt, shuffle, cap, w, wEs, esMath, ask, NAMES, add } = require('./regents-templates.js').helpers;
const SYM = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
const poly = (cs, v) => sum(cs.map((c, i) => [c, pw(v || 'x', cs.length - 1 - i)]));
const cr = (o) => Object.assign({ calculator: false, teacherChecks: [], rubric: {} }, o);
const round = (v, d) => Math.round(v * Math.pow(10, d) + 1e-9) / Math.pow(10, d);
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const sorted = (a) => a.slice().sort((p, q) => p - q);
const median = (a) => { const s = sorted(a), k = s.length; return k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2; };
const listOf = (a) => a.map(n).join(', ');

// ================================================================ Part II: 2 credits
// ---------------------------------------------------------------- algebra
add({ id: 'w2-distribute', part: 2, skills: ['lin-distribute'], count: 3, make(r) {
  const p = nz(r, 4, 9), a = nz(r, 2, p - 1), b = nz(r, 1, 7), x = nz(r, -8, 9, [1, -1]), d = (p - a) * x + a * b;
  if (p - a === 1) return null;
  const pa = n(p) + 'x ' + M + ' ' + n(a) + 'x', bad = (d + a * b) / (p - a);
  return cr({ text: 'Solve ' + n(p) + 'x ' + M + ' ' + n(a) + '(x ' + M + ' ' + n(b) + ') = ' + n(d),
    solution: [pa + ' + ' + n(a * b) + ' = ' + n(d), lin(p - a, 'x', a * b) + ' = ' + n(d), lin(p - a, 'x', 0) + ' = ' + n(d - a * b), 'x = ' + n(x)],
    slips: [
      // the minus not carried to the second term (distribute-negative: computational), the rest following: 1 off
      { lines: [pa + ' ' + M + ' ' + n(a * b) + ' = ' + n(d), lin(p - a, 'x', -a * b) + ' = ' + n(d), lin(p - a, 'x', 0) + ' = ' + n(d + a * b), 'x = ' + fr(d + a * b, p - a)], earned: 1, key: 'slip' },
      { lines: ['x = ' + n(x)], earned: 1, key: 'answer-only' }
    ] });
} });

add({ id: 'w2-both-sides', part: 2, skills: ['lin-vars-both-sides'], count: 3, make(r) {
  const a = nz(r, 4, 9), c = nz(r, 1, a - 2), x = nz(r, -8, 8, [1, -1]), b = nz(r, -12, 12), d = (a - c) * x + b;
  if (d === 0) return null;
  return cr({ text: 'Solve ' + lin(a, 'x', b) + ' = ' + lin(c, 'x', d),
    solution: [lin(a - c, 'x', b) + ' = ' + n(d), lin(a - c, 'x', 0) + ' = ' + n(d - b), 'x = ' + n(x)],
    slips: [
      // the x term moved over with its sign unchanged (move-term-sign: computational), the rest following
      { lines: [lin(a + c, 'x', b) + ' = ' + n(d), lin(a + c, 'x', 0) + ' = ' + n(d - b), 'x = ' + fr(d - b, a + c)], earned: 1, key: 'slip' },
      // two slips: nothing left
      { lines: [lin(a + c, 'x', b) + ' = ' + n(d), lin(a + c, 'x', 0) + ' = ' + n(d + b), 'x = ' + fr(d + b, a + c)], earned: 0 }
    ] });
} });

add({ id: 'w2-fraction', part: 2, skills: ['lin-fractions-decimals'], count: 3, make(r) {
  const q = pick(r, [2, 3, 4, 5]), p = pick(r, [1, 2, 3, 4].filter((v) => gcd(v, q) === 1 && v !== q)), k = nz(r, -6, 6, [1, -1]), x = q * k, b = nz(r, -9, 9), c = p * k + b;
  const lead = p === 1 ? 'x/' + q : '(' + p + '/' + q + ')x', sg = b < 0 ? ' ' + M + ' ' : ' + ';
  return cr({ text: 'Solve ' + lead + sg + n(Math.abs(b)) + ' = ' + n(c), solution: [lead + ' = ' + n(c - b)].concat(p === 1 ? [] : [lin(p, 'x', 0) + ' = ' + n((c - b) * q)], ['x = ' + n(x)]),
    slips: [{ lines: [lead + ' = ' + n(c + b), 'x = ' + fr((c + b) * q, p)], earned: 1, key: 'slip' }] });
} });

add({ id: 'w2-ineq-flip', part: 2, skills: ['lin-ineq-flip'], count: 3, make(r) {
  const a = nz(r, 2, 7), x = nz(r, -8, 8), b = nz(r, -12, 12), c = -a * x + b, s = pick(r, ['<', '>', '≤', '≥']);
  return cr({ text: 'Solve ' + sum([[-a, 'x'], [b, '']]) + ' ' + s + ' ' + n(c), solution: [sum([[-a, 'x']]) + ' ' + s + ' ' + n(c - b), 'x ' + SYM[s] + ' ' + n(x)],
    slips: [
      // the symbol not turned around after dividing by a negative (inequality-flip: conceptual): half credit
      { lines: [sum([[-a, 'x']]) + ' ' + s + ' ' + n(c - b), 'x ' + s + ' ' + n(x)], earned: 1, key: 'idea' },
      { lines: ['x ' + SYM[s] + ' ' + n(x)], earned: 1, key: 'answer-only' }
    ] });
} });

const SAVINGS = [
  { v: 'w', en: (N, a, b, c) => N + ' has $' + a + ' saved and saves $' + b + ' more each week. Write an equation for the number of weeks, w, until ' + N + ' has $' + c + '. Then solve it.', es: (N, a, b, c) => N + ' tiene $' + a + ' ahorrados y ahorra $' + b + ' más cada semana. Escribe una ecuación para el número de semanas, w, hasta que ' + N + ' tenga $' + c + '. Luego resuélvela.' },
  { v: 'h', en: (N, a, b, c) => 'A repair shop charges $' + a + ' for a visit plus $' + b + ' for each hour of work. A bill is $' + c + '. Write an equation for the number of hours, h. Then solve it.', es: (N, a, b, c) => 'Un taller cobra $' + a + ' por la visita más $' + b + ' por cada hora de trabajo. Una cuenta es de $' + c + '. Escribe una ecuación para el número de horas, h. Luego resuélvela.' },
  { v: 'm', en: (N, a, b, c) => 'A pool has ' + a + ' gallons of water and a hose adds ' + b + ' gallons each minute. Write an equation for the number of minutes, m, until the pool has ' + c + ' gallons. Then solve it.', es: (N, a, b, c) => 'Una piscina tiene ' + a + ' galones de agua y una manguera agrega ' + b + ' galones cada minuto. Escribe una ecuación para el número de minutos, m, hasta que la piscina tenga ' + c + ' galones. Luego resuélvela.' }
];
add({ id: 'w2-story-equation', part: 2, skills: ['lin-create-equation'], count: 3, make(r) {
  const S = pick(r, SAVINGS), N = pick(r, NAMES), b = nz(r, 4, 15), a = 5 * nz(r, 4, 14), k = nz(r, 5, 14), c = a + b * k, v = S.v;
  if (a === b) return null;
  const eq = a + ' + ' + b + v + ' = ' + c;
  return cr({ text: eq, word: true, story: S.en(N, a, b, c), storyEs: S.es(N, a, b, c), solution: [eq, b + v + ' = ' + (c - a), v + ' = ' + k],
    slips: [{ lines: [v + ' = ' + k], earned: 1, key: 'answer-only' }] });
} });

const LIMITS = [
  { v: 'g', s: '≤', en: (N, a, b, c) => N + ' has $' + c + ' for an arcade. It costs $' + a + ' to get in and $' + b + ' for each game. Write an inequality for the number of games, g, ' + N + ' can play. Then solve it.', es: (N, a, b, c) => N + ' tiene $' + c + ' para una sala de juegos. Entrar cuesta $' + a + ' y cada juego cuesta $' + b + '. Escribe una desigualdad para el número de juegos, g, que ' + N + ' puede jugar. Luego resuélvela.' },
  { v: 'c', s: '≥', en: (N, a, b, c) => 'A team has $' + a + ' and earns $' + b + ' for each car it washes. It needs at least $' + c + ' for new shirts. Write an inequality for the number of cars, c. Then solve it.', es: (N, a, b, c) => 'Un equipo tiene $' + a + ' y gana $' + b + ' por cada carro que lava. Necesita al menos $' + c + ' para camisetas nuevas. Escribe una desigualdad para el número de carros, c. Luego resuélvela.' }
];
add({ id: 'w2-story-inequality', part: 2, skills: ['lin-ineq-create', 'lin-ineq-two-step'], count: 3, make(r) {
  const S = pick(r, LIMITS), N = pick(r, NAMES), b = nz(r, 3, 9), a = 5 * nz(r, 2, 9), k = nz(r, 5, 14), c = a + b * k, v = S.v, s = S.s;
  if (a === b) return null;
  const eq = a + ' + ' + b + v + ' ' + s + ' ' + c;
  return cr({ text: eq, word: true, story: S.en(N, a, b, c), storyEs: S.es(N, a, b, c), solution: [eq, b + v + ' ' + s + ' ' + (c - a), v + ' ' + s + ' ' + k],
    slips: [{ lines: [v + ' ' + s + ' ' + k], earned: 1, key: 'answer-only' }] });
} });

const FORMULAS2 = [
  { eq: 'P = 2l + 2w', v: 'w', sol: ['P − 2l = 2w', 'w = (P − 2l)/2'] },
  { eq: 'y = mx + b', v: 'x', sol: ['y − b = mx', 'x = (y − b)/m'] },
  { eq: 'A = p + prt', v: 't', sol: ['A − p = prt', 't = (A − p)/(pr)'] },
  { eq: 'C = 15 + 4n', v: 'n', sol: ['C − 15 = 4n', 'n = (C − 15)/4'] },
  { eq: 'S = 180n − 360', v: 'n', sol: ['S + 360 = 180n', 'n = (S + 360)/180'] },
  { eq: 'T = 6h + 4k', v: 'h', sol: ['T − 4k = 6h', 'h = (T − 4k)/6'] }
];
add({ id: 'w2-formula', part: 2, skills: ['lin-formula-rearrange'], count: 4, make(r) {
  const F = pick(r, FORMULAS2);
  return cr({ text: 'Solve ' + F.eq + ' for ' + F.v, solution: F.sol, rubric: { steps: [{ id: 'term-moved', credits: 1, needs: [F.sol[0]] }] },
    slips: [{ lines: [F.sol[1]], earned: 1, key: 'answer-only' }, { lines: [F.sol[0]], earned: 1, key: 'step' }] });
} });

add({ id: 'w2-factor', part: 2, skills: ['expr-factor-completely', 'expr-factor-dos'], count: 3, make(r) {
  const g = nz(r, 2, 6), b = nz(r, 2, 7);
  return cr({ text: 'Factor ' + sum([[g, 'x²'], [-g * b * b, '']]), solution: [n(g) + '(' + sum([[1, 'x²'], [-b * b, '']]) + ')', n(g) + fac('x', b) + fac('x', -b)],
    rubric: { steps: [{ id: 'common-factor', credits: 1, needs: [n(g) + '(' + sum([[1, 'x²'], [-b * b, '']]) + ')'] }] },
    slips: [{ lines: [n(g) + '(' + sum([[1, 'x²'], [-b * b, '']]) + ')'], earned: 1, key: 'step' }, { lines: [n(g) + fac('x', b) + fac('x', -b)], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-factor-trinomial', part: 2, skills: ['expr-factor-completely', 'expr-factor-trinomial'], count: 3, make(r) {
  const g = nz(r, 2, 5), p = nz(r, -8, 8), q = nz(r, -8, 8, [p, -p]);
  if (Math.abs(p * q) < 3) return null;
  const inner = quad(1, -(p + q), p * q);
  return cr({ text: 'Factor ' + quad(g, -g * (p + q), g * p * q), solution: [n(g) + '(' + inner + ')', n(g) + fac('x', p) + fac('x', q)],
    rubric: { steps: [{ id: 'common-factor', credits: 1, needs: [n(g) + '(' + inner + ')'] }] },
    slips: [{ lines: [n(g) + '(' + inner + ')'], earned: 1, key: 'step' }] });
} });

add({ id: 'w2-subtract-poly', part: 2, skills: ['expr-add-sub-poly'], count: 3, make(r) {
  const A = [nz(r, 2, 7), nz(r, -8, 8), nz(r, -9, 9)], B = [nz(r, 1, 6, [A[0]]), nz(r, -8, 8, [A[1]]), nz(r, -9, 9, [A[2]])], D = A.map((a, i) => a - B[i]);
  if (D.some((d) => d === 0)) return null;
  // B's first coefficient is positive, so the opened line reads "… − B₀x² ∓ …"
  const l1 = poly(A) + ' ' + M + ' ' + poly(B.map((b) => -b)).replace(/^−/, '');
  return cr({ text: 'Simplify (' + poly(A) + ') ' + M + ' (' + poly(B) + ')', solution: [l1, poly(D)],
    // the minus reached only the first term of the second group (distribute-negative: computational), the rest following
    slips: [{ lines: [poly(A) + ' ' + M + ' ' + poly(B), poly([A[0] - B[0], A[1] + B[1], A[2] + B[2]])], earned: 1, key: 'slip' }, { lines: [poly(D)], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-binomial-product', part: 2, skills: ['expr-binomial-product'], count: 3, make(r) {
  const a = pick(r, [2, 3, 4]), p = nz(r, -7, 7), c = pick(r, [1, 2, 3]), q = nz(r, -7, 7, [p]);
  if (a * q + c * p === 0) return null;
  const foil = sum([[a * c, 'x²'], [a * q, 'x'], [c * p, 'x'], [p * q, '']]);
  return cr({ text: 'Simplify (' + lin(a, 'x', p) + ')(' + lin(c, 'x', q) + ')', solution: [foil, quad(a * c, a * q + c * p, p * q)],
    // the last product with its sign changed (sign-slip: computational), the rest following
    slips: [{ lines: [sum([[a * c, 'x²'], [a * q, 'x'], [c * p, 'x'], [-p * q, '']]), quad(a * c, a * q + c * p, -p * q)], earned: 1, key: 'slip' }] });
} });

add({ id: 'w2-quad-factor-solve', part: 2, skills: ['quad-factor-solve'], count: 3, make(r) {
  const p = nz(r, -9, 9), q = nz(r, -9, 9, [p, -p]);
  if (Math.abs(p * q) < 3) return null;
  const f = fac('x', p) + fac('x', q) + ' = 0';
  return cr({ text: 'Solve ' + quad(1, -(p + q), p * q) + ' = 0', solution: [f, xs(p, q)],
    slips: [
      { lines: [f, xs(-p, -q)], earned: 1, key: 'slip' },            // each factor solved with its sign kept (zero-product: computational)
      { lines: [f, 'x = ' + n(p)], earned: 1, key: 'slip' },          // one of the two solutions found: 1 off (Rating Guide June 2026, question 32)
      { lines: [xs(p, q)], earned: 1, key: 'answer-only' }
    ] });
} });

add({ id: 'w2-sqrt-solve', part: 2, skills: ['quad-sqrt-solve'], count: 3, make(r) {
  const a = nz(r, 2, 5), k = nz(r, 2, 9), c = nz(r, 1, 9), d = a * k * k - c;
  return cr({ text: 'Solve ' + sum([[a, 'x²'], [-c, '']]) + ' = ' + n(d), solution: [sum([[a, 'x²']]) + ' = ' + n(d + c), 'x² = ' + n(k * k), 'x = ±' + n(k)],
    slips: [{ lines: [sum([[a, 'x²']]) + ' = ' + n(d + c), 'x² = ' + n(k * k), 'x = ' + n(k)], earned: 1, key: 'idea' }] });   // the negative root left out (conceptual)
} });

add({ id: 'w2-system', part: 2, skills: ['sys-elimination'], count: 3, make(r) {
  const a = nz(r, 2, 5), d = nz(r, 1, 5, [a]), b = nz(r, 1, 4), x = nz(r, -5, 6, [0]), y = nz(r, -5, 5), c = a * x + b * y, e = d * x - b * y;
  const e1 = sum([[a, 'x'], [b, 'y']]) + ' = ' + n(c), e2 = sum([[d, 'x'], [-b, 'y']]) + ' = ' + n(e);
  return cr({ text: 'Solve the system: ' + e1 + ' and ' + e2, solution: [n(a + d) + 'x = ' + n(c + e), 'x = ' + n(x), n(a * x) + (b < 0 ? ' ' + M + ' ' : ' + ') + (b === 1 ? '' : n(b)) + 'y = ' + n(c), 'y = ' + n(y)],
    rubric: { steps: [{ id: 'one-value', credits: 1, needs: [['x = ' + n(x), 'y = ' + n(y)]] }] },
    slips: [{ lines: [n(a + d) + 'x = ' + n(c + e), 'x = ' + n(x)], earned: 1, key: 'step' }, { lines: ['x = ' + n(x) + ', y = ' + n(y)], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-graph-inequality', part: 2, skills: ['sys-ineq-graph'], count: 4, make(r) {
  const m = nz(r, -3, 3), b = nz(r, -5, 5), s = pick(r, ['<', '>', '≤', '≥']), solid = s === '≤' || s === '≥', above = s === '>' || s === '≥', line = (solid ? 'solid' : 'dashed') + ' line y = ' + lin(m, 'x', b);
  return cr({ text: 'Graph y ' + s + ' ' + lin(m, 'x', b) + '.', solution: [line, line + ', shaded ' + (above ? 'above' : 'below')], rubric: { work: 1, steps: [{ id: 'boundary', credits: 1, needs: [line] }] },
    slips: [{ lines: [line], earned: 1, key: 'step' }, { lines: [(solid ? 'dashed' : 'solid') + ' line y = ' + lin(m, 'x', b) + ', shaded ' + (above ? 'above' : 'below')], earned: 0, key: 'teacher' }] });
} });

add({ id: 'w2-rounded-roots', part: 2, skills: ['quad-formula-irrational'], count: 3, make(r) {
  const b = nz(r, -9, 9), c = nz(r, -9, 9), D = b * b - 4 * c, sq = Math.sqrt(D);
  if (D <= 0 || sq === Math.round(sq)) return null;
  const r1 = round((-b + sq) / 2, 2), r2 = round((-b - sq) / 2, 2), f = (v) => n(v), t1 = round((-b + sq) / 2, 1), t2 = round((-b - sq) / 2, 1);
  if (t1 === r1 || t2 === r2 || Math.abs(((-b + sq) / 2 * 100) % 1 - 0.5) < 0.05 || Math.abs(Math.abs((-b - sq) / 2 * 100) % 1 - 0.5) < 0.05) return null;
  return cr({ text: 'Solve ' + quad(1, b, c) + ' = 0. Round to the nearest hundredth.', calculator: true, solution: ['x ≈ ' + f(r1) + ' or x ≈ ' + f(r2)],
    slips: [{ lines: ['x ≈ ' + f(t1) + ' or x ≈ ' + f(t2)], earned: 1, key: 'slip' }] });   // rounded to the tenths place: a rounding error, 1 off
} });

// ---------------------------------------------------------------- functions
add({ id: 'w2-graph-line', part: 2, skills: ['linf-graph-slope-intercept'], count: 4, make(r) {
  const m = nz(r, -3, 3), b = nz(r, -5, 5);
  return cr({ text: 'Graph y = ' + lin(m, 'x', b) + '.', solution: [pt(0, b), pt(1, m + b), 'through ' + pt(0, b) + ' and ' + pt(1, m + b)], rubric: { work: 1, steps: [{ id: 'one-point', credits: 1, needs: [[pt(0, b), pt(1, m + b)]] }] },
    // a point that is right, then one that is not: the first point keeps its step; a slip with nothing right before it is for a teacher
    slips: [{ lines: [pt(0, b)], earned: 1, key: 'step' }, { lines: [pt(0, b), pt(m + b, 1)], earned: 1, key: 'step' }, { lines: [pt(m + b, 1)], earned: 0, key: 'teacher' }] });
} });

add({ id: 'w2-graph-abs', part: 2, skills: ['func-graph-abs-sqrt'], count: 3, make(r) {
  const h = nz(r, -4, 4), k = nz(r, -4, 4);
  const e = 'y = |' + lin(1, 'x', -h) + '| ' + (k < 0 ? M + ' ' + n(-k) : '+ ' + n(k)), full = pt(h, k) + ', ' + pt(h - 1, k + 1) + ', ' + pt(h + 1, k + 1);
  return cr({ text: 'Graph ' + e + '.', solution: ['vertex ' + pt(h, k), full], rubric: { work: 1, steps: [{ id: 'vertex', credits: 1, needs: [['vertex ' + pt(h, k), pt(h, k)]] }] },
    slips: [{ lines: ['vertex ' + pt(h, k)], earned: 1, key: 'step' }, { lines: ['vertex ' + pt(-h, k)], earned: 0, key: 'teacher' }] });
} });

add({ id: 'w2-graph-exp', part: 2, skills: ['exp-graph'], count: 3, make(r) {
  const a = nz(r, 1, 4), b = pick(r, [2, 3]);
  if (a * b * b > 20) return null;
  const e = 'y = ' + (a === 1 ? '' : a) + (a === 1 ? b : '(' + b + ')') + '^x', full = [0, 1, 2].map((i) => pt(i, a * Math.pow(b, i))).join(', ');
  return cr({ text: 'Graph ' + e + '.', solution: [pt(0, a), full], rubric: { work: 1, steps: [{ id: 'y-intercept', credits: 1, needs: [[pt(0, a), 'y-intercept ' + pt(0, a)]] }] },
    slips: [{ lines: [pt(0, a)], earned: 1, key: 'step' }] });
} });

add({ id: 'w2-evaluate-function', part: 2, skills: ['func-evaluate'], count: 3, make(r) {
  const b = nz(r, 2, 6), c = nz(r, -9, 9), k = nz(r, 2, 5), v = k * k - b * k + c, f = quad(1, b, c);
  return cr({ text: 'f(x) = ' + f + '. Find f(' + n(-k) + ').', solution: ['(' + n(-k) + ')² + ' + b + '(' + n(-k) + ')' + (c < 0 ? ' ' + M + ' ' + n(-c) : ' + ' + n(c)), sum([[k * k, ''], [-b * k, ''], [c, '']]), n(v)],
    slips: [{ lines: [n(v)], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-avg-rate', part: 2, skills: ['func-avg-rate'], count: 3, make(r) {
  const a = nz(r, 0, 4), d = nz(r, 2, 5), b = a + d, m = nz(r, -6, 7, [1, -1]), fa = nz(r, 2, 12), fb = fa + m * d;
  if (fb < 0) return null;
  const what = pick(r, [['the height of a balloon, in feet', 'minutes', 'la altura de un globo, en pies', 'minutos'], ['the water in a tub, in gallons', 'minutes', 'el agua en una tina, en galones', 'minutos'], ['the temperature of a room, in degrees', 'hours', 'la temperatura de un cuarto, en grados', 'horas']]);
  return cr({ text: 'Simplify (' + n(fb) + ' ' + M + ' ' + n(fa) + ')/(' + n(b) + ' ' + M + ' ' + n(a) + ')',
    story: 'The function f gives ' + what[0] + ', after x ' + what[1] + '. It has f(' + a + ') = ' + fa + ' and f(' + b + ') = ' + fb + '. Find the average rate of change from x = ' + a + ' to x = ' + b + '.',
    storyEs: 'La función f da ' + what[2] + ', después de x ' + what[3] + '. Tiene f(' + a + ') = ' + fa + ' y f(' + b + ') = ' + fb + '. Halla la tasa de cambio promedio de x = ' + a + ' a x = ' + b + '.',
    solution: [n(fb - fa) + '/' + n(d), n(m)],
    slips: [{ lines: [n(m)], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-arith-term', part: 2, skills: ['seq-arith-term'], count: 3, make(r) {
  const a = nz(r, 3, 15), d = nz(r, 2, 8), k = nz(r, 12, 30), v = a + (k - 1) * d;
  return cr({ text: 'Evaluate ' + a + ' + (n ' + M + ' 1)(' + d + ') for n = ' + k,
    story: 'An arithmetic sequence starts ' + [a, a + d, a + 2 * d].join(', ') + ', … Find term number ' + k + '.', storyEs: 'Una sucesión aritmética empieza ' + [a, a + d, a + 2 * d].join(', ') + ', … Halla el término número ' + k + '.',
    solution: [a + ' + (' + k + ' ' + M + ' 1)(' + d + ')', a + ' + ' + (k - 1) * d, n(v)],
    slips: [{ lines: [n(v)], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-exp-write', part: 2, skills: ['exp-write-points'], count: 3, make(r) {
  const a = nz(r, 2, 9), b = nz(r, 2, 6, [a]);
  return cr({ text: 'Write the exponential function through ' + pt(0, a) + ' and ' + pt(1, a * b), solution: ['b = ' + a * b + '/' + a, 'y = ' + a + '(' + b + ')^x'],
    slips: [{ lines: ['y = ' + a + '(' + b + ')^x'], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-vertex-form', part: 2, skills: ['quad-vertex-form-convert'], count: 3, make(r) {
  const h = nz(r, -6, 6), k = nz(r, -9, 9), b = -2 * h, c = h * h + k;
  if (c === 0) return null;
  const grp = '(' + quad(1, b, h * h) + ')', key = 'y = (' + lin(1, 'x', -h) + ')² ' + (k < 0 ? M + ' ' + n(-k) : '+ ' + n(k));
  return cr({ text: 'Write y = ' + quad(1, b, c) + ' in vertex form', solution: ['y = ' + grp + (c < 0 ? ' ' + M + ' ' + n(-c) : ' + ' + n(c)) + ' ' + M + ' ' + n(h * h), key],
    slips: [{ lines: [key], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-transform', part: 2, skills: ['func-transform-horizontal'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, -8, 8), k = nz(r, -6, 6), inner = lin(1, 'x', k), G = (t) => 'g(x) = ' + t;
  return cr({ text: 'f(x) = ' + lin(a, 'x', b) + ' and g(x) = f(' + inner + '). Write g(x).', solution: [G(n(a) + '(' + inner + ')' + (b < 0 ? ' ' + M + ' ' + n(-b) : ' + ' + n(b))), G(sum([[a, 'x'], [a * k, ''], [b, '']])), G(lin(a, 'x', a * k + b))],
    slips: [{ lines: [G(lin(a, 'x', a * k + b))], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-domain-range', part: 2, skills: ['func-domain-range'], count: 3, make(r) {
  const x1 = nz(r, -7, -1), x2 = nz(r, 2, 8), y1 = nz(r, -6, 6), y2 = nz(r, -6, 6, [y1]), lo = Math.min(y1, y2), hi = Math.max(y1, y2);
  const dom = 'domain: ' + n(x1) + ' ≤ x ≤ ' + n(x2), ran = 'range: ' + n(lo) + ' ≤ y ≤ ' + n(hi);
  return cr({ text: 'The graph of f is the segment from ' + pt(x1, y1) + ' to ' + pt(x2, y2) + ', with closed dots at both ends. State the domain and range.', solution: [dom, dom + '; ' + ran],
    rubric: { work: 1, steps: [{ id: 'one-of-two', credits: 1, needs: [[dom, ran]] }] },
    slips: [{ lines: [dom], earned: 1, key: 'step' }] });
} });

// ---------------------------------------------------------------- number and quantity
add({ id: 'w2-simplify-radical', part: 2, skills: ['num-simplify-sqrt'], count: 3, make(r) {
  const k = nz(r, 2, 7), m = pick(r, [2, 3, 5, 6, 7]);
  if (k === m) return null;
  return cr({ text: 'Simplify √' + k * k * m, solution: ['√' + k * k + ' · √' + m, k + '√' + m], slips: [{ lines: [k + '√' + m], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-add-radicals', part: 2, skills: ['num-add-sub-radicals', 'num-simplify-sqrt'], count: 3, make(r) {
  const m = pick(r, [2, 3, 5]), a = nz(r, 2, 7), k = nz(r, 2, 4), minus = r() < 0.4 && a > k;
  return cr({ text: 'Simplify ' + a + '√' + m + (minus ? ' ' + M + ' ' : ' + ') + '√' + k * k * m, solution: [a + '√' + m + (minus ? ' ' + M + ' ' : ' + ') + k + '√' + m, (minus ? a - k : a + k) + '√' + m].map((t) => t.replace(/^1√/, '√')),
    slips: [{ lines: [((minus ? a - k : a + k) + '√' + m).replace(/^1√/, '√')], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w2-unit-rate', part: 2, skills: ['num-unit-conversion'], count: 3, make(r) {
  const S = pick(r, [{ up: 5280, down: 3600, en: (a) => 'A train goes ' + a + ' miles per hour. Find its speed in feet per second. (1 mile = 5280 feet)', es: (a) => 'Un tren va a ' + a + ' millas por hora. Halla su rapidez en pies por segundo. (1 milla = 5280 pies)' },
    { up: 12, down: 60, en: (a) => 'A turtle walks ' + a + ' feet per hour. Find its speed in inches per minute.', es: (a) => 'Una tortuga camina ' + a + ' pies por hora. Halla su rapidez en pulgadas por minuto.' }]);
  const a = 15 * nz(r, 1, 6);
  return cr({ text: 'Simplify ' + a + ' · ' + S.up + ' ÷ ' + S.down, story: S.en(a), storyEs: S.es(a), solution: [n(a * S.up) + ' ÷ ' + S.down, n(a * S.up / S.down)],
    slips: [{ lines: [n(a * S.up / S.down)], earned: 1, key: 'answer-only' }] });
} });

// ---------------------------------------------------------------- statistics
const pearson = (pts) => { const xs0 = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), mx = mean(xs0), my = mean(ys); let sxy = 0, sxx = 0, syy = 0; pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) * (x - mx); syy += (y - my) * (y - my); }); return sxy / Math.sqrt(sxx * syy); };
const scatter = (r, down, k) => { const b = nz(r, 5, 30), m = nz(r, 2, 5) * (down ? -1 : 1); return Array.from({ length: k || 6 }, (_, i) => [i + 1, (down ? b + 30 : b) + m * (i + 1) + nz(r, -4, 4)]); };
add({ id: 'w2-correlation', part: 2, skills: ['stat-correlation-r'], count: 3, make(r) {
  const pts = scatter(r, r() < 0.5), rr = pearson(pts), r2 = round(rr, 2), r1 = round(rr, 1);
  if (Math.abs(rr) > 0.994 || Math.abs(rr) < 0.6 || r1 === r2 || Math.abs(Math.abs(rr * 100) % 1 - 0.5) < 0.06) return null;
  const P = pts.map(([x, y]) => pt(x, y)).join(', ');
  return cr({ text: 'Find the correlation coefficient r for ' + P + '. Round to the nearest hundredth.', calculator: true, solution: ['r ≈ ' + n(r2)],
    slips: [{ lines: ['r ≈ ' + n(r1)], earned: 1, key: 'slip' }, { lines: ['r ≈ ' + n(-r2)], earned: 0, key: 'teacher' }] });
} });

const sd = (a) => { const mu = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - mu) * (v - mu), 0) / (a.length - 1)); };
add({ id: 'w2-std-dev', part: 2, skills: ['stat-std-dev'], count: 3, make(r) {
  const d = shuffle(r, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18]).slice(0, 6), s = sd(d), r1 = round(s, 1);
  if (Math.abs(s * 10 % 1 - 0.5) < 0.06 || round(s, 0) === r1) return null;
  return cr({ text: 'Find the sample standard deviation of ' + listOf(d) + '. Round to the nearest tenth.', calculator: true, solution: ['s ≈ ' + n(r1)],
    slips: [{ lines: ['s ≈ ' + n(round(s, 0))], earned: 1, key: 'slip' }] });
} });

const quart = (s) => { const k = s.length, lower = s.slice(0, Math.floor(k / 2)), upper = s.slice(Math.ceil(k / 2)); return [median(lower), median(upper)]; };
add({ id: 'w2-iqr', part: 2, skills: ['stat-five-number-iqr'], count: 3, make(r) {
  const d = shuffle(r, [2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20, 23, 24, 27, 30]).slice(0, pick(r, [7, 8])), s = sorted(d), [q1, q3] = quart(s);
  const qs = 'Q1 = ' + n(q1) + ', Q3 = ' + n(q3), ans = 'IQR = ' + n(q3) + ' ' + M + ' ' + n(q1) + ' = ' + n(q3 - q1);
  return cr({ text: 'Find the interquartile range of ' + listOf(d) + '.', solution: [listOf(s), qs, ans], rubric: { steps: [{ id: 'quartiles', credits: 1, needs: [qs] }] },
    slips: [{ lines: [listOf(s), qs], earned: 1, key: 'step' }, { lines: ['IQR = ' + n(q3 - q1)], earned: 1, key: 'answer-only' }] });
} });

const TABLES = [
  { en: (a, t, g) => 'A survey asks ' + g + ' students how they get to school. Of the ' + t + ' ninth graders, ' + a + ' walk. What fraction of the ninth graders walk? Write it in simplest form.', es: (a, t, g) => 'Una encuesta pregunta a ' + g + ' estudiantes cómo llegan a la escuela. De los ' + t + ' de noveno grado, ' + a + ' caminan. ¿Qué fracción de los de noveno grado camina? Escríbela en su forma más simple.' },
  { en: (a, t, g) => 'A club has ' + g + ' members. Of the ' + t + ' members who play an instrument, ' + a + ' also sing. What fraction of the members who play an instrument also sing? Write it in simplest form.', es: (a, t, g) => 'Un club tiene ' + g + ' socios. De los ' + t + ' socios que tocan un instrumento, ' + a + ' también cantan. ¿Qué fracción de los socios que tocan un instrumento también canta? Escríbela en su forma más simple.' }
];
add({ id: 'w2-two-way', part: 2, skills: ['stat-two-way-table'], count: 3, make(r) {
  const S = pick(r, TABLES), g0 = pick(r, [2, 3, 4, 5, 6]), q = pick(r, [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [4, 5]]), a = q[0] * g0, t = q[1] * g0, g = t + 10 * nz(r, 1, 5);
  return cr({ text: 'Simplify ' + a + '/' + t, word: true, story: S.en(a, t, g), storyEs: S.es(a, t, g), solution: [a + '/' + t, q[0] + '/' + q[1]],
    slips: [{ lines: [a + '/' + t], earned: 0 }] });
} });

add({ id: 'w2-conditional', part: 2, skills: ['stat-conditional-association'], count: 3, make(r) {
  const g0 = pick(r, [4, 5, 8, 10]), q = pick(r, [[1, 4], [1, 5], [2, 5], [3, 5], [3, 4], [1, 2]]), a = q[0] * g0, t = q[1] * g0, other = t + 5 * nz(r, 1, 6);
  return cr({ text: 'Simplify ' + a + '/' + t, word: true,
    story: 'In a survey, ' + t + ' people own a dog and ' + other + ' people do not. Of the dog owners, ' + a + ' also own a cat. Given that a person owns a dog, what fraction also own a cat? Write it in simplest form.',
    storyEs: 'En una encuesta, ' + t + ' personas tienen perro y ' + other + ' personas no. De quienes tienen perro, ' + a + ' también tienen gato. Si una persona tiene perro, ¿qué fracción también tiene gato? Escríbela en su forma más simple.',
    solution: [a + '/' + t, q[0] + '/' + q[1]], slips: [{ lines: [a + '/' + t], earned: 0 }] });
} });

add({ id: 'w2-predict', part: 2, skills: ['stat-regression-line'], count: 3, make(r) {
  const m = pick(r, [1.5, 2.5, 0.5, 3.5]), b = nz(r, 4, 20), x = 2 * nz(r, 3, 9), v = m * x + b;
  return cr({ text: 'Evaluate ' + n(m) + 'x + ' + b + ' for x = ' + x, story: 'A line of best fit for a set of data is y = ' + n(m) + 'x + ' + b + '. Use the line to predict y when x = ' + x + '.', storyEs: 'Una recta de mejor ajuste para un conjunto de datos es y = ' + n(m) + 'x + ' + b + '. Usa la recta para predecir y cuando x = ' + x + '.',
    solution: [n(m) + '(' + x + ') + ' + b, n(m * x) + ' + ' + b, n(v)], slips: [{ lines: [n(v)], earned: 1, key: 'answer-only' }] });
} });

// ================================================================ Part III: 4 credits
// ---------------------------------------------------------------- algebra
add({ id: 'w4-quad-rearrange', part: 3, skills: ['quad-factor-rearrange', 'quad-factor-gcf'], count: 3, make(r) {
  const g = nz(r, 2, 4), p = nz(r, 2, 9), q = -nz(r, 1, 8, [p]), b = -(p + q), k = -p * q;
  if (b === 0) return null;
  const std = quad(g, g * b, -g * k) + ' = 0', red = quad(1, b, -k) + ' = 0', f1 = fac('x', p) + fac('x', q) + ' = 0', f2 = fac('x', q) + fac('x', p) + ' = 0';
  return cr({ text: 'Solve ' + sum([[g, 'x²'], [g * b, 'x']]) + ' = ' + n(g * k), solution: [std, red, f1, xs(p, q)],
    rubric: { steps: [{ id: 'standard-form', credits: 1, needs: [[std, red]] }, { id: 'factored', credits: 2, needs: [[f1, f2, n(g) + f1, n(g) + f2]] }] },
    slips: [
      { lines: [std, red, f1, xs(-p, -q)], earned: 3, key: 'slip' },                                   // one computational slip (the factors solved with the sign kept)
      { lines: [std, red, f1, 'x = ' + n(p)], earned: 3, key: 'slip' },                                // one of the two solutions found: 1 off (Rating Guide June 2026, question 32, level 3)
      { lines: [std, red, f1], earned: 2, key: 'step' },                                               // correct to the factored equation, no further
      { lines: [std], earned: 1, key: 'step' },                                                        // the equation in standard form, no further
      { lines: [xs(p, q)], earned: 1, key: 'answer-only' }
    ] });
} });

add({ id: 'w4-quad-formula', part: 3, skills: ['quad-formula-irrational'], count: 3, make(r) {
  const h = nz(r, -5, 5), d = pick(r, [2, 3, 5, 6, 7]), b = -2 * h, c = h * h - d, D = 4 * d;
  if (c === 0) return null;
  // x² + bx + c = 0 with roots h ± √d
  const sub = 'x = (' + n(-b) + ' ± √(' + n(b * b) + (c < 0 ? ' + ' + n(-4 * c) : ' ' + M + ' ' + n(4 * c)) + '))/2', disc = 'x = (' + n(-b) + ' ± √' + D + ')/2', simp = 'x = (' + n(-b) + ' ± 2√' + d + ')/2', ans = 'x = ' + n(h) + ' ± √' + d;
  return cr({ text: 'Solve ' + quad(1, b, c) + ' = 0', solution: [sub, disc, simp, ans],
    rubric: { steps: [{ id: 'formula-filled-in', credits: 2, needs: [[sub, disc]] }] },
    slips: [
      { lines: [sub, disc], earned: 2, key: 'step' },                                                  // a correct substitution into the formula, no further correct work
      { lines: [ans], earned: 1, key: 'answer-only' }
    ] });
} });

add({ id: 'w4-complete-square', part: 3, skills: ['quad-complete-square'], count: 3, make(r) {
  const h = nz(r, -6, 6), k = nz(r, 2, 7, [h, -h]), c = k * k - h * h, b = 2 * h;
  if (c === 0) return null;
  // x² + bx − c = 0 -> (x + h)² = k²
  const moved = sum([[1, 'x²'], [b, 'x']]) + ' = ' + n(c), added = quad(1, b, h * h) + ' = ' + n(k * k), sq = '(' + lin(1, 'x', h) + ')² = ' + n(k * k), root = lin(1, 'x', h) + ' = ±' + n(k);
  return cr({ text: 'Solve ' + quad(1, b, -c) + ' = 0 by completing the square', solution: [moved, added, sq, root, xs(-h + k, -h - k)],
    rubric: { steps: [{ id: 'square-completed', credits: 2, needs: [[added, sq]] }, { id: 'constant-moved', credits: 1, needs: [moved] }] },
    slips: [
      { lines: [moved, added, sq, lin(1, 'x', h) + ' = ' + n(k), 'x = ' + n(-h + k)], earned: 2 },    // the ± left out (conceptual): half credit
      { lines: [moved, added, sq], earned: 2, key: 'step' },
      { lines: [moved], earned: 1, key: 'step' }
    ] });
} });

add({ id: 'w4-long-linear', part: 3, skills: ['lin-vars-both-sides', 'lin-distribute'], count: 3, make(r) {
  const a = nz(r, 2, 4), p = nz(r, 2, 5), b = nz(r, 1, 6), c = nz(r, 1, 3), d = nz(r, 1, 7), x = nz(r, -6, 7, [1, -1]);
  // a(px − b) = c(x + d) + e
  const L = a * p, e = (L - c) * x - a * b - c * d;
  if (L - c <= 1 || e === 0) return null;
  const text = 'Solve ' + n(a) + '(' + lin(p, 'x', -b) + ') = ' + n(c) + '(' + lin(1, 'x', d) + ')' + (e < 0 ? ' ' + M + ' ' + n(-e) : ' + ' + n(e));
  const l1 = lin(L, 'x', -a * b) + ' = ' + sum([[c, 'x'], [c * d, ''], [e, '']]), l2 = lin(L, 'x', -a * b) + ' = ' + lin(c, 'x', c * d + e), l3 = lin(L - c, 'x', -a * b) + ' = ' + n(c * d + e), l4 = lin(L - c, 'x', 0) + ' = ' + n(c * d + e + a * b);
  // the first group opened with a multiplying only the first term (distribute-partial: computational), the rest following
  const s1 = lin(L, 'x', -b) + ' = ' + sum([[c, 'x'], [c * d, ''], [e, '']]), s2 = lin(L, 'x', -b) + ' = ' + lin(c, 'x', c * d + e), s3 = lin(L - c, 'x', -b) + ' = ' + n(c * d + e), s4 = lin(L - c, 'x', 0) + ' = ' + n(c * d + e + b);
  return cr({ text, solution: [l1, l2, l3, l4, 'x = ' + n(x)],
    slips: [{ lines: [s1, s2, s3, s4, 'x = ' + fr(c * d + e + b, L - c)], earned: 3, key: 'slip' }, { lines: ['x = ' + n(x)], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w4-linquad', part: 3, skills: ['sys-linquad-solve', 'quad-factor-rearrange'], count: 3, make(r) {
  const p = nz(r, -5, 6), q = nz(r, -5, 6, [p, -p]), m = nz(r, -3, 4), k = nz(r, -6, 6), b = m - (p + q), c = k + p * q;
  if (b === 0 || p + q === 0) return null;
  const f = quad(1, b, c), g = lin(m, 'x', k), std = quad(1, -(p + q), p * q) + ' = 0', f1 = fac('x', p) + fac('x', q) + ' = 0', f2 = fac('x', q) + fac('x', p) + ' = 0';
  return cr({ text: 'Solve ' + f + ' = ' + g,
    story: 'The graphs of y = ' + f + ' and y = ' + g + ' cross at two points. Find the x-values of those points. Use algebra and show each step.', storyEs: 'La gráfica de y = ' + f + ' y la de y = ' + g + ' se cruzan en dos puntos. Halla los valores de x de esos puntos. Usa álgebra y muestra cada paso.',
    solution: [f + ' = ' + g, std, f1, xs(p, q)],
    rubric: { steps: [{ id: 'standard-form', credits: 1, needs: [std] }, { id: 'factored', credits: 2, needs: [[f1, f2]] }] },
    slips: [
      { lines: [std, f1, xs(-p, -q)], earned: 3, key: 'slip' },
      { lines: [std, f1, 'x = ' + n(q)], earned: 3, key: 'slip' },                                     // correct work that finds one of the two x-values (Rating Guide June 2026, question 32, level 3)
      { lines: [std, f1], earned: 2, key: 'step' },
      { lines: [std], earned: 1, key: 'step' },
      { lines: [xs(p, q)], earned: 1, key: 'answer-only' }
    ] });
} });

add({ id: 'w4-system-substitution', part: 3, skills: ['sys-substitution'], count: 3, make(r) {
  const m = nz(r, 2, 4), k = nz(r, -6, 6), a = nz(r, 2, 4), p = nz(r, 1, 9, [a * m, a * m + 1, a * m - 1]), x = nz(r, -5, 5, [0]), c = (p - a * m) * x - a * k, y = m * x + k;
  const e1 = 'y = ' + lin(m, 'x', k), e2 = sum([[p, 'x'], [-a, 'y']]) + ' = ' + n(c), sub = (p === 1 ? '' : n(p)) + 'x ' + M + ' ' + n(a) + '(' + lin(m, 'x', k) + ') = ' + n(c);
  const l2 = sum([[p, 'x'], [-a * m, 'x'], [-a * k, '']]) + ' = ' + n(c), l3 = lin(p - a * m, 'x', -a * k) + ' = ' + n(c);
  return cr({ text: 'Solve the system: ' + e1 + ' and ' + e2, solution: [sub, l2, l3, 'x = ' + n(x), 'y = ' + n(y)],
    rubric: { steps: [{ id: 'one-equation-one-letter', credits: 1, needs: [[sub, l2, l3]] }, { id: 'one-value', credits: 2, needs: ['x = ' + n(x)] }] },
    slips: [
      { lines: [sub, l2, l3, 'x = ' + n(x)], earned: 2, key: 'step' },                                 // one value found with work, no further
      { lines: [sub], earned: 1, key: 'step' },
      { lines: ['x = ' + n(x) + ', y = ' + n(y)], earned: 1, key: 'answer-only' },
      // a flagged line in a system: the engine cannot compare the later lines, so a teacher would decide
      { lines: [sum([[p, 'x'], [-a * m, 'x'], [a * k, '']]) + ' = ' + n(c), 'x = ' + fr(c - a * k, p - a * m)], earned: 0, key: 'teacher' }
    ] });
} });

add({ id: 'w4-system-elimination', part: 3, skills: ['sys-elimination'], count: 3, make(r) {
  const a = nz(r, 2, 5), b = nz(r, 2, 5, [a]), d = nz(r, 2, 5), x = nz(r, -4, 5, [0]), y = nz(r, -4, 5, [0]), k = nz(r, 2, 3), e = d * x - k * b * y, c = a * x + b * y;
  // ax + by = c and dx − (kb)y = e: the first equation times k, then add
  const e1 = sum([[a, 'x'], [b, 'y']]) + ' = ' + n(c), e2 = sum([[d, 'x'], [-k * b, 'y']]) + ' = ' + n(e), times = sum([[k * a, 'x'], [k * b, 'y']]) + ' = ' + n(k * c), added = n(k * a + d) + 'x = ' + n(k * c + e);
  return cr({ text: 'Solve the system: ' + e1 + ' and ' + e2, solution: [times, added, 'x = ' + n(x), sum([[a * x, ''], [b, 'y']]).replace(/^(−?\d+) /, '$1 ') + ' = ' + n(c), 'y = ' + n(y)],
    rubric: { steps: [{ id: 'one-letter-left', credits: 1, needs: [added] }, { id: 'one-value', credits: 2, needs: ['x = ' + n(x)] }] },
    slips: [{ lines: [times, added, 'x = ' + n(x)], earned: 2, key: 'step' }, { lines: [times, added], earned: 1, key: 'step' }, { lines: ['x = ' + n(x) + ', y = ' + n(y)], earned: 1, key: 'answer-only' }] });
} });

const SEATS = [
  { en: (N, a, b, c) => N + ' rents a bike for $' + a + ' plus $' + b + ' for each hour. ' + N + ' has $' + c + '.', es: (N, a, b, c) => N + ' renta una bicicleta por $' + a + ' más $' + b + ' por cada hora. ' + N + ' tiene $' + c + '.', v: 'h',
    t: ['Write an inequality for the number of hours, h.', 'Solve your inequality.', 'Tell your teacher what the solution means for the whole hours ' + '{N}' + ' can pay for.'], tEs: ['Escribe una desigualdad para el número de horas, h.', 'Resuelve tu desigualdad.', 'Dile a tu maestro qué significa la solución para las horas completas que ' + '{N}' + ' puede pagar.'] },
  { en: (N, a, b, c) => 'A small boat can carry at most ' + c * 10 + ' pounds. Its gear weighs ' + a * 10 + ' pounds, and each crate of fish weighs ' + b * 10 + ' pounds.', es: (N, a, b, c) => 'Un bote pequeño puede llevar como máximo ' + c * 10 + ' libras. Su equipo pesa ' + a * 10 + ' libras, y cada caja de pescado pesa ' + b * 10 + ' libras.', v: 'c', k: 10,
    t: ['Write an inequality for the number of crates, c.', 'Solve your inequality.', 'Tell your teacher what the solution means for the whole crates the boat can carry.'], tEs: ['Escribe una desigualdad para el número de cajas, c.', 'Resuelve tu desigualdad.', 'Dile a tu maestro qué significa la solución para las cajas completas que el bote puede llevar.'] }
];
add({ id: 'w4-story-inequality', part: 3, skills: ['lin-ineq-create', 'lin-interpret-solution'], count: 3, make(r) {
  const S = pick(r, SEATS), N = pick(r, NAMES), f = S.k || 1, b0 = pick(r, [4, 6, 8]), a0 = nz(r, 10, 30), k = nz(r, 3, 9), c0 = a0 + b0 * k + b0 / 2, v = S.v, a = a0 * f, b = b0 * f, c = c0 * f;
  const eq = a + ' + ' + b + v + ' ≤ ' + c, l2 = b + v + ' ≤ ' + (c - a), ans = v + ' ≤ ' + n(k + 0.5);
  return cr({ text: eq, word: true, story: S.en(N, a0, b0, c0), storyEs: S.es(N, a0, b0, c0), tasks: S.t.map((t) => t.replace('{N}', N)), tasksEs: S.tEs.map((t) => t.replace('{N}', N)),
    solution: [eq, l2, ans], teacherChecks: [{ id: 'explanation', credits: 1 }],
    rubric: { steps: [{ id: 'inequality-written', credits: 1, needs: [[eq, b + v + ' + ' + a + ' ≤ ' + c]] }] },
    slips: [
      { lines: [eq], earned: 1, key: 'step' },                                                         // a correct inequality, no further correct work
      { lines: [eq, l2, v + ' ≥ ' + n(k + 0.5)], earned: 1 },                                          // the symbol turned around for no reason (conceptual): half of 4, less the teacher's credit
      { lines: [eq, b + v + ' ≤ ' + (c + a), v + ' ≤ ' + fr(c + a, b)], earned: 2, key: 'slip' },     // one computational slip: 1 off the 3 the app can check
      // the meaning for whole things, typed on the sheet after the finished work: the teacher's piece, never a slip
      { lines: [eq, l2, ans, v + ' ≤ ' + k], earned: 3, key: 'full' },
      { lines: [eq, l2, ans, String(k)], earned: 3, key: 'full' },
      { lines: [eq, l2, v + ' ≤ ' + k], earned: 2, key: 'slip' }                                       // the same line in place of the answer is a slip in the work
    ] });
} });

add({ id: 'w4-graph-system-ineq', part: 3, skills: ['sys-ineq-system-graph'], count: 3, make(r) {
  const m1 = nz(r, 1, 2), b1 = nz(r, -4, 1), m2 = -nz(r, 1, 2), b2 = b1 + nz(r, 4, 7), s1 = pick(r, ['>', '≥']), s2 = pick(r, ['<', '≤']);
  const i1 = 'y ' + s1 + ' ' + lin(m1, 'x', b1), i2 = 'y ' + s2 + ' ' + lin(m2, 'x', b2), g1 = (s1 === '≥' ? 'solid' : 'dashed') + ' line y = ' + lin(m1, 'x', b1) + ', shaded above', g2 = (s2 === '≤' ? 'solid' : 'dashed') + ' line y = ' + lin(m2, 'x', b2) + ', shaded below';
  const inside = pt(0, b1 + 2) + ' is in the solution';
  // every whole-number point of the grid that is in the solution: any of them is "a point stated"
  const holds = (s, y, v) => (s === '>' ? y > v : s === '≥' ? y >= v : s === '<' ? y < v : y <= v), anyPoint = [];
  for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) if (holds(s1, y, m1 * x + b1) && holds(s2, y, m2 * x + b2)) anyPoint.push(pt(x, y) + ' is in the solution');
  return cr({ text: 'Graph the system ' + i1 + ' and ' + i2 + '.',
    story: 'Graph the system of inequalities ' + i1 + ' and ' + i2 + ' on the grid.', storyEs: 'Grafica en la cuadrícula el sistema de desigualdades ' + i1 + '; ' + i2 + '.',
    tasks: ['Graph both inequalities and shade each side.', 'State one point that is in the solution of the system.', 'Tell how you know your point is a solution.'], tasksEs: ['Grafica las dos desigualdades y sombrea cada lado.', 'Di un punto que esté en la solución del sistema.', 'Di cómo sabes que tu punto es una solución.'],
    solution: [g1, g2, inside], teacherChecks: [{ id: 'justification', credits: 1 }],
    rubric: { full: [{ problem: 'Graph ' + i1 + '.' }, { problem: 'Graph ' + i2 + '.' }, anyPoint],
      steps: [{ id: 'first-graphed', credits: 1, needs: [{ problem: 'Graph ' + i1 + '.' }] }, { id: 'second-graphed', credits: 1, needs: [{ problem: 'Graph ' + i2 + '.' }] }, { id: 'both-graphed', credits: 2, needs: [{ problem: 'Graph ' + i1 + '.' }, { problem: 'Graph ' + i2 + '.' }] }] },
    slips: [{ lines: [g1, g2], earned: 2, key: 'step' }, { lines: [g1], earned: 1, key: 'step' }] });
} });

// ---------------------------------------------------------------- functions
add({ id: 'w4-graph-parabola', part: 3, skills: ['quad-graph-features', 'quad-axis-vertex'], count: 3, make(r) {
  const p = nz(r, -4, 3), q = p + 2 * nz(r, 1, 3), h = (p + q) / 2, k = (h - p) * (h - q), e = 'y = ' + quad(1, -(p + q), p * q);
  if (Math.abs(k) > 9 || Math.abs(p * q) > 9 || p === 0 || q === 0) return null;
  const v = 'vertex ' + pt(h, k), z = 'zeros ' + pt(p, 0) + ', ' + pt(q, 0), yi = 'y-intercept ' + pt(0, p * q);
  return cr({ text: 'Graph ' + e + '. Label the vertex, the zeros and the y-intercept.', solution: [v, z, yi],
    rubric: { work: 1, steps: [{ id: 'one-feature', credits: 1, needs: [[v, z, yi]] }, { id: 'vertex-and-zeros', credits: 3, needs: [v, z] }, { id: 'vertex-and-intercept', credits: 2, needs: [v, yi] }, { id: 'zeros-and-intercept', credits: 2, needs: [z, yi] }] },
    slips: [{ lines: [v], earned: 1, key: 'step' }, { lines: [v, z], earned: 3, key: 'step' }, { lines: [z, yi], earned: 2, key: 'step' }, { lines: ['vertex ' + pt(-h, k)], earned: 0, key: 'teacher' }] });
} });

const GROWS = [
  { fn: 'P', en: (a, p, t) => 'A town has ' + a + ' people. The number of people grows by ' + p + '% every year.', es: (a, p, t) => 'Un pueblo tiene ' + a + ' habitantes. El número de habitantes crece un ' + p + '% cada año.',
    t: (t) => ['Write an expression for the number of people after ' + t + ' years.', 'Find that number. Round to the nearest whole number.'], tEs: (t) => ['Escribe una expresión para el número de habitantes después de ' + t + ' años.', 'Halla ese número. Redondea al número entero más cercano.'] },
  { fn: 'V', en: (a, p, t) => 'A savings account holds $' + a + '. The amount grows by ' + p + '% every year.', es: (a, p, t) => 'Una cuenta de ahorros tiene $' + a + '. La cantidad crece un ' + p + '% cada año.',
    t: (t) => ['Write an expression for the dollars in the account after ' + t + ' years.', 'Find that amount. Round to the nearest whole number.'], tEs: (t) => ['Escribe una expresión para los dólares en la cuenta después de ' + t + ' años.', 'Halla esa cantidad. Redondea al número entero más cercano.'] }
];
add({ id: 'w4-exp-model', part: 3, skills: ['exp-write-context', 'exp-evaluate'], count: 3, make(r) {
  const S = pick(r, GROWS), a = 100 * nz(r, 5, 60), p = nz(r, 2, 8), t = nz(r, 4, 9), f = 1 + p / 100, v = a * Math.pow(f, t), setup = a + '(' + n(f) + ')^' + t;
  if (Math.abs(v % 1 - 0.5) < 0.02) return null;
  return cr({ text: 'Evaluate ' + a + '(' + n(f) + ')^t for t = ' + t + '. Round to the nearest whole number.', word: true, story: S.en(a, p, t), storyEs: S.es(a, p, t), tasks: S.t(t), tasksEs: S.tEs(t),
    solution: [setup, n(Math.round(v))],
    rubric: { full: [setup, n(Math.round(v))], steps: [{ id: 'expression-written', credits: 2, needs: [setup] }] },
    slips: [{ lines: [setup], earned: 2, key: 'step' }, { lines: [n(Math.round(v))], earned: 1 }] });
} });

add({ id: 'w4-arith-rows', part: 3, skills: ['seq-arith-find-n', 'seq-arith-write'], count: 3, make(r) {
  const a = nz(r, 8, 20), d = nz(r, 2, 6), k = nz(r, 10, 25), T = a + d * (k - 1), what = pick(r, [['row', 'seats', 'fila', 'asientos', 'A theater', 'Un teatro'], ['day', 'push-ups', 'día', 'lagartijas', 'A workout plan', 'Un plan de ejercicio'], ['week', 'pages', 'semana', 'páginas', 'A reading plan', 'Un plan de lectura']]);
  const eq = a + ' + ' + d + '(n ' + M + ' 1) = ' + T, l2 = a + ' + ' + d + 'n ' + M + ' ' + d + ' = ' + T, l3 = lin(d, 'n', a - d) + ' = ' + T, l4 = d + 'n = ' + (T - a + d);
  return cr({ text: eq, word: true,
    story: what[4] + ' has ' + a + ' ' + what[1] + ' in ' + what[0] + ' 1, and each ' + what[0] + ' after that has ' + d + ' more than the one before. Write an equation for the ' + what[0] + ' number, n, that has ' + T + ' ' + what[1] + '. Then solve it.',
    storyEs: what[5] + ' tiene ' + a + ' ' + what[3] + ' en ' + (what[2] === 'día' ? 'el' : 'la') + ' ' + what[2] + ' 1, y cada ' + what[2] + ' después tiene ' + d + ' más que ' + (what[2] === 'día' ? 'el' : 'la') + ' anterior. Escribe una ecuación para el número de ' + what[2] + ', n, que tiene ' + T + ' ' + what[3] + '. Luego resuélvela.',
    solution: [eq, l2, l3, l4, 'n = ' + k],
    rubric: { steps: [{ id: 'equation-written', credits: 1, needs: [[eq, l2, l3]] }] },
    slips: [
      { lines: [eq], earned: 1, key: 'step' },
      // d multiplied n only (distribute-partial: computational), the rest following
      { lines: [eq, a + ' + ' + d + 'n ' + M + ' 1 = ' + T, lin(d, 'n', a - 1) + ' = ' + T, d + 'n = ' + (T - a + 1), 'n = ' + fr(T - a + 1, d)], earned: 3, key: 'slip' }
    ] });
} });

add({ id: 'w4-graph-piecewise', part: 3, skills: ['func-piecewise-graph'], count: 3, make(r) {
  const c = nz(r, 0, 2), a1 = nz(r, 1, 2), b1 = nz(r, 0, 3), v1 = a1 * c + b1, a2 = -nz(r, 1, 2), v2 = v1 + pick(r, [-3, -2, 2, 3]), b2 = v2 - a2 * c, firstClosed = r() < 0.5;
  const def = 'f(x) = ' + lin(a1, 'x', b1) + ' for x ' + (firstClosed ? '≤' : '<') + ' ' + c + ' and f(x) = ' + lin(a2, 'x', b2) + ' for x ' + (firstClosed ? '>' : '≥') + ' ' + c;
  const d1 = (firstClosed ? 'closed' : 'open') + ' dot at ' + pt(c, v1), d2 = (firstClosed ? 'open' : 'closed') + ' dot at ' + pt(c, v2), p1 = pt(c - 1, a1 * (c - 1) + b1), p2 = pt(c + 1, a2 * (c + 1) + b2);
  return cr({ text: 'Graph ' + def + '.', solution: [d1, p1, d2, p2],
    rubric: { work: 1, steps: [{ id: 'one-dot', credits: 1, needs: [[d1, d2]] }, { id: 'both-dots', credits: 2, needs: [d1, d2] }] },
    slips: [{ lines: [d1], earned: 1, key: 'step' }, { lines: [d1, d2], earned: 2, key: 'step' }] });
} });

// ---------------------------------------------------------------- statistics and number
add({ id: 'w4-five-number', part: 3, skills: ['stat-box-plot', 'stat-five-number-iqr'], count: 3, make(r) {
  const d = shuffle(r, [3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20, 21, 23, 24, 26, 27, 29]).slice(0, pick(r, [7, 9])), s = sorted(d), k = s.length, md = median(s), q1 = median(s.slice(0, Math.floor(k / 2))), q3 = median(s.slice(Math.ceil(k / 2)));
  const five = 'min = ' + n(s[0]) + ', Q1 = ' + n(q1) + ', median = ' + n(md) + ', Q3 = ' + n(q3) + ', max = ' + n(s[k - 1]);
  return cr({ text: 'Make a box plot of ' + listOf(d) + '. Find the five-number summary.', solution: [listOf(s), 'median = ' + n(md), five],
    rubric: { steps: [{ id: 'median-found', credits: 1, needs: ['median = ' + n(md)] }, { id: 'ordered-and-median', credits: 2, needs: [listOf(s), 'median = ' + n(md)] }] },
    slips: [{ lines: ['median = ' + n(md)], earned: 1, key: 'step' }, { lines: [listOf(s), 'median = ' + n(md)], earned: 2, key: 'step' }, { lines: [five], earned: 1, key: 'answer-only' }] });
} });

add({ id: 'w4-r-describe', part: 3, skills: ['stat-correlation-r', 'stat-scatter-association'], count: 3, make(r) {
  const down = r() < 0.5, pts = scatter(r, down, 6), rr = pearson(pts), r2 = round(rr, 2);
  if (Math.abs(rr) > 0.994 || Math.abs(rr) < 0.85 || Math.abs(Math.abs(rr * 100) % 1 - 0.5) < 0.06 || round(rr, 1) === r2) return null;
  const P = pts.map(([x, y]) => pt(x, y)).join(', '), dir = down ? 'negative' : 'positive', rv = n(r2);
  // The question asks for the strength AND the direction, so the engine needs both (the Rating Guide's last credit is
  // for "strong"). The app checks every credit: nothing is left for the teacher. r with its direction and no strength
  // is the r-found step.
  const found = [];
  ['r ≈ ', 'r = '].forEach((lead) => ['', ', ' + dir, ', ' + dir + ' association'].forEach((tail) => found.push(lead + rv + tail)));
  return cr({ text: 'Find the correlation coefficient r for ' + P + ' and describe the strength and direction of the association. Round to the nearest hundredth.', calculator: true,
    solution: ['r ≈ ' + rv, 'r ≈ ' + rv + ', strong ' + dir + ' association'],
    rubric: { steps: [{ id: 'r-found', credits: 2, needs: [found] }] },
    slips: [{ lines: ['r ≈ ' + rv], earned: 2, key: 'step' }, { lines: ['r ≈ ' + rv + ', ' + dir], earned: 2, key: 'step' },
      { lines: ['r ≈ ' + rv + ', strong ' + dir + ' association'], earned: 4, key: 'full' },
      { lines: ['r ≈ ' + rv + ', weak ' + dir + ' association'], earned: 0, key: 'teacher' }] });
} });

add({ id: 'w4-radicals', part: 3, skills: ['num-add-sub-radicals', 'num-simplify-sqrt'], count: 2, make(r) {
  const m = pick(r, [2, 3, 5]), [k1, k2, k3] = shuffle(r, [2, 3, 4, 5]).slice(0, 3), a = nz(r, 2, 4), b = nz(r, 2, 3), total = a * k1 + b * k2 - k3;
  if (total <= 1) return null;
  const e = a + '√' + k1 * k1 * m + ' + ' + b + '√' + k2 * k2 * m + ' ' + M + ' √' + k3 * k3 * m, l1 = a * k1 + '√' + m + ' + ' + b * k2 + '√' + m + ' ' + M + ' ' + k3 + '√' + m;
  return cr({ text: 'Simplify ' + e, solution: [l1, total + '√' + m],
    rubric: { steps: [{ id: 'each-radical-simplified', credits: 2, needs: [l1] }] },
    slips: [{ lines: [l1], earned: 2, key: 'step' }, { lines: [total + '√' + m], earned: 1, key: 'answer-only' },
      { lines: [l1, (a * k1 + b * k2 + k3) + '√' + m], earned: 3, key: 'slip' }] });   // the last radical added when it is taken away (a slip in the arithmetic), 1 off
} });

// ================================================================ Part IV: 6 credits (a story, a system, the grid, the point, an explanation)
const forms = (m, b, v) => [v + ' = ' + lin(m, 'x', b), v + ' = ' + sum([[b, ''], [m, 'x']])].filter((t, i, a) => a.indexOf(t) === i);
const TWO_LINES = [
  { en: (a, b, c, d) => 'Tank A holds ' + a + ' gallons and drains ' + b + ' gallons each minute. Tank B holds ' + c + ' gallons and drains ' + d + ' gallon' + (d === 1 ? '' : 's') + ' each minute.', es: (a, b, c, d) => 'El tanque A tiene ' + a + ' galones y pierde ' + b + ' galones cada minuto. El tanque B tiene ' + c + ' galones y pierde ' + d + ' galón' + (d === 1 ? '' : 'es') + ' cada minuto.',
    t: ['Write an equation for the gallons y in each tank after x minutes.', 'Graph both equations on the grid.', 'State the point where the lines cross.', 'Explain what that point means for the two tanks.'], tEs: ['Escribe una ecuación para los galones y de cada tanque después de x minutos.', 'Grafica las dos ecuaciones en la cuadrícula.', 'Di en qué punto se cruzan las rectas.', 'Explica qué significa ese punto para los dos tanques.'], down: true },
  { en: (a, b, c, d) => 'A red kite is ' + a + ' feet up and comes down ' + b + ' feet each second. A blue kite is ' + c + ' feet up and comes down ' + d + ' ' + (d === 1 ? 'foot' : 'feet') + ' each second.', es: (a, b, c, d) => 'Una cometa roja está a ' + a + ' pies de altura y baja ' + b + ' pies cada segundo. Una cometa azul está a ' + c + ' pies de altura y baja ' + d + ' pie' + (d === 1 ? '' : 's') + ' cada segundo.',
    t: ['Write an equation for the height y of each kite after x seconds.', 'Graph both equations on the grid.', 'State the point where the lines cross.', 'Explain what that point means for the two kites.'], tEs: ['Escribe una ecuación para la altura y de cada cometa después de x segundos.', 'Grafica las dos ecuaciones en la cuadrícula.', 'Di en qué punto se cruzan las rectas.', 'Explica qué significa ese punto para las dos cometas.'], down: true },
  { en: (a, b, c, d) => 'A snow pile is ' + a + ' inches deep and melts ' + b + ' inches each hour. A second pile is ' + c + ' inches deep and melts ' + d + ' inch' + (d === 1 ? '' : 'es') + ' each hour.', es: (a, b, c, d) => 'Un montón de nieve mide ' + a + ' pulgadas y se derrite ' + b + ' pulgadas cada hora. Otro montón mide ' + c + ' pulgadas y se derrite ' + d + ' pulgada' + (d === 1 ? '' : 's') + ' cada hora.',
    t: ['Write an equation for the depth y of each pile after x hours.', 'Graph both equations on the grid.', 'State the point where the lines cross.', 'Explain what that point means for the two piles.'], tEs: ['Escribe una ecuación para la profundidad y de cada montón después de x horas.', 'Grafica las dos ecuaciones en la cuadrícula.', 'Di en qué punto se cruzan las rectas.', 'Explica qué significa ese punto para los dos montones.'], down: true }
];
// Full credit needs the equations written AND graphed and the point (Rating Guide June 2026, question 35). The point
// is read by the engine from the whole problem (`text`), so it also counts inside a line that lists several marks, and
// the same marks earn the same credits however many lines they are written on. The graph-only steps (1 / 2 / 3, for
// graphs with no equation written) are our reading: the guide has no exact level for them.
const sixRubric = (EA, EB, text, gA, gB) => {
  const PT = { problem: text }, GA = { problem: gA }, GB = { problem: gB };
  return { full: [EA, EB, GA, GB, PT],
    steps: [{ id: 'equation-a', credits: 1, needs: [EA] }, { id: 'equation-b', credits: 1, needs: [EB] }, { id: 'graph-a', credits: 1, needs: [GA] }, { id: 'graph-b', credits: 1, needs: [GB] },
      { id: 'system', credits: 2, needs: [EA, EB] }, { id: 'graphs', credits: 2, needs: [GA, GB] },
      { id: 'system-point', credits: 3, needs: [EA, EB, PT] }, { id: 'graphs-point', credits: 3, needs: [GA, GB, PT] },
      { id: 'system-graphed', credits: 4, needs: [EA, EB, GA, GB] }] };
};
add({ id: 'w6-two-drains', part: 4, skills: ['sys-graph-solve', 'sys-create'], count: 5, make(r) {
  const S = pick(r, TWO_LINES), d = nz(r, 1, 2), b = d + nz(r, 1, 2), x = nz(r, 2, 4), y = nz(r, 2, 5), a = y + b * x, c = y + d * x;
  if (a > 10 || a === c) return null;
  // y = a − bx and y = c − dx cross at (x, y), all on a 10 by 10 grid
  const EA = forms(-b, a, 'y'), EB = forms(-d, c, 'y'), gA = 'Graph ' + EA[0] + '.', gB = 'Graph ' + EB[0] + '.', text = 'Graph ' + EA[0] + ' and ' + EB[0] + '. Where do the lines cross?';
  const lA = 'through ' + pt(0, a) + ' and ' + pt(1, a - b), lB = 'through ' + pt(0, c) + ' and ' + pt(1, c - d);
  // the marks as the grid writes them: two points of each line and the crossing point, on one line or on three
  const mA = pt(0, a) + ', ' + pt(1, a - b), mB = pt(0, c) + ', ' + pt(1, c - d), marks = mA + ', ' + mB + ', ' + pt(x, y);
  return cr({ text, story: S.en(a, b, c, d), storyEs: S.es(a, b, c, d), tasks: S.t, tasksEs: S.tEs,
    solution: [EA[0], EB[0], lA, lB, pt(x, y)], teacherChecks: [{ id: 'explanation', credits: 1 }], rubric: sixRubric(EA, EB, text, gA, gB),
    slips: [
      { lines: [EA[0], EB[0], lA, lB], earned: 4, key: 'step' },                                       // the system written and graphed, no point stated
      { lines: [EA[0], EB[0], pt(x, y)], earned: 3, key: 'step' },                                     // the system written and the point stated, no graph
      { lines: [EA[0], EB[0]], earned: 2, key: 'step' },
      { lines: [EA[0]], earned: 1, key: 'step' },
      { lines: [pt(x, y)], earned: 1 },
      { lines: [marks], earned: 3, key: 'step' },                                                      // both graphs and the point, no equation written: one line of marks ...
      { lines: [mA, mB, pt(x, y)], earned: 3, key: 'step' },                                           // ... or three: the same paper, the same credits
      { lines: [EA[0], EB[0], marks], earned: 5, key: 'full' },                                        // the equations, then every mark on one line
      { lines: [EA[0], EB[0], lA, lB, pt(x + 1, y)], earned: 4, key: 'step' }                              // the point misstated: the work before it keeps its step
    ] });
} });

const PLANS = [
  { en: (a, b, c, d) => 'Plan A costs $' + a + ' to join and $' + b + ' each month. Plan B costs $' + c + ' to join and $' + d + ' each month.', es: (a, b, c, d) => 'El plan A cuesta $' + a + ' al entrar y $' + b + ' cada mes. El plan B cuesta $' + c + ' al entrar y $' + d + ' cada mes.',
    t: ['Write a function for the total cost y of each plan after x months.', 'Graph both functions on the grid.', 'State the point where the graphs cross.', 'Explain what that point means for the two plans.'], tEs: ['Escribe una función para el costo total y de cada plan después de x meses.', 'Grafica las dos funciones en la cuadrícula.', 'Di en qué punto se cruzan las gráficas.', 'Explica qué significa ese punto para los dos planes.'] },
  { en: (a, b, c, d) => 'A fern is ' + a + ' inches tall and grows ' + b + ' ' + (b === 1 ? 'inch' : 'inches') + ' each week. A vine is ' + c + ' ' + (c === 1 ? 'inch' : 'inches') + ' tall and grows ' + d + ' inches each week.', es: (a, b, c, d) => 'Un helecho mide ' + a + ' pulgadas y crece ' + b + ' pulgada' + (b === 1 ? '' : 's') + ' cada semana. Una enredadera mide ' + c + ' pulgada' + (c === 1 ? '' : 's') + ' y crece ' + d + ' pulgadas cada semana.',
    t: ['Write a function for the height y of each plant after x weeks.', 'Graph both functions on the grid.', 'State the point where the graphs cross.', 'Explain what that point means for the two plants.'], tEs: ['Escribe una función para la altura y de cada planta después de x semanas.', 'Grafica las dos funciones en la cuadrícula.', 'Di en qué punto se cruzan las gráficas.', 'Explica qué significa ese punto para las dos plantas.'] }
];
add({ id: 'w6-two-plans', part: 4, skills: ['linf-graph-slope-intercept', 'sys-graph-solve', 'linf-model'], count: 4, make(r) {
  const S = pick(r, PLANS), b = nz(r, 1, 2), d = b + nz(r, 1, 2), x = nz(r, 2, 4), c = nz(r, 0, 3), y = c + d * x, a = y - b * x;
  if (y > 10 || a <= c || a > 10) return null;
  // y = a + bx (the higher start, the slower rise) and y = c + dx cross at (x, y)
  const EA = forms(b, a, 'y'), EB = forms(d, c, 'y'), gA = 'Graph ' + EA[0] + '.', gB = 'Graph ' + EB[0] + '.', text = 'Graph ' + EA[0] + ' and ' + EB[0] + '. Where do the lines cross?';
  const lA = 'through ' + pt(0, a) + ' and ' + pt(1, a + b), lB = 'through ' + pt(0, c) + ' and ' + pt(1, c + d);
  const mA = pt(0, a) + ', ' + pt(1, a + b), mB = pt(0, c) + ', ' + pt(1, c + d), marks = mA + ', ' + mB + ', ' + pt(x, y);
  return cr({ text, story: S.en(a, b, c, d), storyEs: S.es(a, b, c, d), tasks: S.t, tasksEs: S.tEs,
    solution: [EA[0], EB[0], lA, lB, pt(x, y)], teacherChecks: [{ id: 'explanation', credits: 1 }], rubric: sixRubric(EA, EB, text, gA, gB),
    slips: [{ lines: [EA[0], EB[0], lA, lB], earned: 4, key: 'step' }, { lines: [EA[0], EB[0], pt(x, y)], earned: 3, key: 'step' }, { lines: [EA[0], EB[0]], earned: 2, key: 'step' }, { lines: [EB[0]], earned: 1, key: 'step' },
      { lines: [marks], earned: 3, key: 'step' }, { lines: [mA, mB, pt(x, y)], earned: 3, key: 'step' }, { lines: [EA[0], EB[0], marks], earned: 5, key: 'full' }] });
} });

const TWO_LIMITS = [
  { en: (N, T, a, b, C) => N + ' works x hours walking dogs at $' + a + ' an hour and y hours tutoring at $' + b + ' an hour. ' + N + ' can work at most ' + T + ' hours and wants to earn at least $' + C + '.', es: (N, T, a, b, C) => N + ' trabaja x horas paseando perros a $' + a + ' por hora, además de y horas dando tutorías a $' + b + ' por hora. ' + N + ' puede trabajar como máximo ' + T + ' horas y quiere ganar al menos $' + C + '.' },
  { en: (N, T, a, b, C) => 'In a card game, each red card is worth ' + a + ' point' + (a === 1 ? '' : 's') + ' and each blue card is worth ' + b + ' points. ' + N + ' holds x red cards and y blue cards: at most ' + T + ' cards, and at least ' + C + ' points.', es: (N, T, a, b, C) => 'En un juego de cartas, cada carta roja vale ' + a + ' punto' + (a === 1 ? '' : 's') + ' y cada carta azul vale ' + b + ' puntos. ' + N + ' tiene x cartas rojas, junto con y cartas azules: como máximo ' + T + ' cartas, y al menos ' + C + ' puntos.' },
  { en: (N, T, a, b, C) => 'A stand sells x cups of tea for $' + a + ' each and y cups of cocoa for $' + b + ' each. It has at most ' + T + ' cups to sell and needs to take in at least $' + C + '.', es: (N, T, a, b, C) => 'Un puesto vende x tazas de té a $' + a + ' cada una, junto con y tazas de chocolate a $' + b + ' cada una. Tiene como máximo ' + T + ' tazas para vender y necesita juntar al menos $' + C + '.' }
];
add({ id: 'w6-two-limits', part: 4, skills: ['sys-ineq-system-graph', 'sys-create-ineq'], count: 4, make(r) {
  const S = pick(r, TWO_LIMITS), N = pick(r, NAMES), [T, a, b, C] = pick(r, [[10, 3, 5, 30], [9, 2, 3, 12], [8, 1, 2, 8], [10, 2, 5, 20], [8, 3, 4, 12], [9, 1, 3, 9], [10, 1, 2, 10], [9, 2, 4, 16]]);
  // x + y ≤ T and ax + by ≥ C: the boundaries are y = −x + T and y = −(a/b)x + C/b
  const i1 = 'x + y ≤ ' + T, i2 = a === 1 ? 'x + ' + b + 'y ≥ ' + C : a + 'x + ' + b + 'y ≥ ' + C, slope = (a % b === 0 ? n(-a / b) : M + '(' + fr(a, b) + ')') + 'x', y2 = slope + ' + ' + fr(C, b);
  const g1 = 'solid line y = ' + M + 'x + ' + T + ', shaded below', g2 = 'solid line y = ' + y2 + ', shaded above';
  const anyPoint = [];
  for (let x = 0; x <= 10; x++) for (let y = 0; y <= 10; y++) if (x + y <= T && a * x + b * y >= C) anyPoint.push(pt(x, y) + ' is in the solution');
  const mine = pt(1, T - 2) + ' is in the solution';
  if (anyPoint.indexOf(mine) < 0) return null;
  const EA = [i1, 'y + x ≤ ' + T, 'y ≤ ' + M + 'x + ' + T, 'y ≤ ' + T + ' ' + M + ' x'], EB = [i2, b + 'y + ' + (a === 1 ? '' : a) + 'x ≥ ' + C, 'y ≥ ' + y2], pA = { problem: 'Graph ' + i1 + '.' }, pB = { problem: 'Graph ' + i2 + '.' };
  return cr({ text: 'Graph the system ' + i1 + ' and ' + i2 + '.', story: S.en(N, T, a, b, C), storyEs: S.es(N, T, a, b, C),
    tasks: ['Write a system of inequalities for the story.', 'Graph the system on the grid.', 'State one pair of numbers x and y that works.', 'Tell how you know your pair works.'],
    tasksEs: ['Escribe un sistema de desigualdades para la historia.', 'Grafica el sistema en la cuadrícula.', 'Di un par (x, y) que funcione.', 'Di cómo sabes que tu par funciona.'],
    solution: [i1, i2, g1, g2, mine], teacherChecks: [{ id: 'justification', credits: 1 }],
    rubric: { full: [EA, EB, pA, pB, anyPoint],
      // (the graph-only steps, for graphs with no inequality written, are our reading: see sixRubric)
      steps: [{ id: 'inequality-a', credits: 1, needs: [EA] }, { id: 'inequality-b', credits: 1, needs: [EB] }, { id: 'graph-a', credits: 1, needs: [pA] }, { id: 'graph-b', credits: 1, needs: [pB] },
        { id: 'system', credits: 2, needs: [EA, EB] }, { id: 'graphs', credits: 2, needs: [pA, pB] }, { id: 'system-one-graph', credits: 3, needs: [EA, EB, pA] }, { id: 'graphs-point', credits: 3, needs: [pA, pB, anyPoint] },
        { id: 'system-graphed', credits: 4, needs: [EA, EB, pA, pB] }] },
    slips: [{ lines: [i1, i2, g1, g2], earned: 4, key: 'step' }, { lines: [i1, i2, g1], earned: 3, key: 'step' }, { lines: [i1, i2], earned: 2, key: 'step' }, { lines: [i2], earned: 1, key: 'step' },
      { lines: [i1, i2, g1, g2, pt(2, T - 3) + ' is in the solution'], earned: 5, key: 'full' },
      { lines: [g1, g2, mine], earned: 3, key: 'step' }, { lines: [g1, g2], earned: 2, key: 'step' }] });
} });
