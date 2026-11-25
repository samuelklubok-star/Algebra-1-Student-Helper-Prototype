/*
 * Regents practice templates: Algebra (the A category), Part I multiple choice. See scripts/regents-templates.js for
 * the template shape. Original items only.
 */
'use strict';
const { M, ri, pick, nz, gcd, n, fr, sup, pw, sum, lin, quad, fac, xs, pt, shuffle, cap, w, wEs, esMath, ask, NAMES, add } = require('./regents-templates.js').helpers;

const solveStem = (eq) => ({ story: 'What is the solution to ' + eq + '?', storyEs: '¿Cuál es la solución de ' + eq + '?' });
const solveStems = (eq) => ({ story: 'What are the solutions to ' + eq + '?', storyEs: '¿Cuáles son las soluciones de ' + eq + '?' });
const equalStem = (e) => ({ story: 'Which expression is equal to ' + e + '?', storyEs: '¿Qué expresión es igual a ' + e + '?' });
const SYM = { '<': { flip: '>', end: '≤' }, '>': { flip: '<', end: '≥' }, '≤': { flip: '≥', end: '<' }, '≥': { flip: '≤', end: '>' } };

// ---------------------------------------------------------------- linear equations
add({ id: 'two-step', part: 1, skills: ['lin-two-step'], count: 3, make(r) {
  const a = nz(r, 2, 9), x = nz(r, -9, 9, [1, -1]), b = nz(r, -12, 12), c = a * x + b, eq = lin(a, 'x', b) + ' = ' + n(c);
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + n(x) },
    wrong: [
      w('x = ' + fr(c + b, a), 'move-term-sign'),             // the constant moved over with its sign unchanged
      w('x = ' + n(c - b), 'inverse-operation'),              // the division by a left out
      w('x = ' + fr(c, a), 'one-side-only', lin(a, 'x', 0) + ' = ' + n(c)),   // b taken off the left side only
      w('x = ' + fr(c - a * b, a), 'divide-one-term')         // only one term divided by a
    ] }, solveStem(eq));
} });

add({ id: 'combine-solve', part: 1, skills: ['lin-combine-first'], count: 3, make(r) {
  const a = nz(r, 2, 8), c = nz(r, -7, 7, [-a, 1 - a, -1 - a]), x = nz(r, -8, 8, [1, -1]), b = nz(r, -12, 12), d = (a + c) * x + b;
  const eq = sum([[a, 'x'], [b, ''], [c, 'x']]) + ' = ' + n(d);
  if (a === c) return null;
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + n(x) },
    wrong: [
      w('x = ' + fr(d - b, a - c), ['sign-slip', 'inverse-inside-side'], lin(a - c, 'x', b) + ' = ' + n(d)),   // the sign of the second x term lost while combining
      w('x = ' + fr(d + b, a + c), 'move-term-sign'),
      w('x = ' + fr(d - b, a), 'one-side-only', lin(a, 'x', b) + ' = ' + n(d)),       // the second x term dropped from one side only
      w('x = ' + n(-x), 'sign-slip')
    ] }, solveStem(eq));
} });

add({ id: 'distribute-solve', part: 1, skills: ['lin-distribute'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, -8, 8), c = nz(r, -9, 9), x = nz(r, -8, 8, [1, -1, -b]), d = a * (x + b) + c;
  const eq = n(a) + '(' + lin(1, 'x', b) + ')' + (c < 0 ? ' ' + M + ' ' : ' + ') + n(Math.abs(c)) + ' = ' + n(d);
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + n(x) },
    wrong: [
      w('x = ' + fr(d - c - b, a), 'distribute-partial'),      // a multiplied x only
      w('x = ' + fr(d + c - a * b, a), 'move-term-sign', lin(a, 'x', a * b) + ' = ' + n(d + c)),
      w('x = ' + n(-x), 'sign-slip'),
      w('x = ' + n(d - c - a * b), 'inverse-operation')
    ] }, solveStem(eq));
} });

add({ id: 'distribute-minus-solve', part: 1, skills: ['lin-distribute', 'found-distribute-negative'], count: 3, make(r) {
  const p = nz(r, 4, 9), a = nz(r, 2, p - 1), b = nz(r, 1, 7), x = nz(r, -8, 9, [1, -1]), d = (p - a) * x + a * b;
  const eq = n(p) + 'x ' + M + ' ' + n(a) + '(x ' + M + ' ' + n(b) + ') = ' + n(d);
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + n(x) },
    wrong: [
      w('x = ' + fr(d + a * b, p - a), 'distribute-negative'),  // −a(x − b) written as −ax − ab
      w('x = ' + fr(d - b, p - a), 'distribute-partial', n(p) + 'x ' + M + ' ' + n(a) + 'x + ' + n(b) + ' = ' + n(d)),
      w('x = ' + n(d - a * b), 'inverse-operation'),
      w('x = ' + n(-x), 'sign-slip'),
      w('x = ' + fr(d - a * b, p), ['one-side-only', 'inverse-inside-side'], lin(p, 'x', a * b) + ' = ' + n(d))
    ] }, solveStem(eq));
} });

add({ id: 'both-sides', part: 1, skills: ['lin-vars-both-sides'], count: 3, make(r) {
  const a = nz(r, 3, 9), c = nz(r, 1, a - 1), x = nz(r, -8, 8, [1, -1]), b = nz(r, -12, 12), d = (a - c) * x + b;
  if (d === 0 || a - c === 1) return null;
  const eq = lin(a, 'x', b) + ' = ' + lin(c, 'x', d);
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + n(x) },
    wrong: [
      w('x = ' + fr(d - b, a + c), 'move-term-sign'),          // cx moved over with its sign unchanged
      w('x = ' + fr(d + b, a - c), 'move-term-sign'),          // b moved over with its sign unchanged
      w('x = ' + n(-x), 'sign-slip'),
      w('x = ' + fr(d - b, a), 'one-side-only', lin(a, 'x', b) + ' = ' + n(d)),
      w('x = ' + n(d - b), 'inverse-operation')
    ] }, solveStem(eq));
} });

add({ id: 'fraction-solve', part: 1, skills: ['lin-fractions-decimals'], count: 3, make(r) {
  const q = pick(r, [2, 3, 4, 5]), p = pick(r, [1, 2, 3, 4, 5].filter((v) => gcd(v, q) === 1 && v !== q)), k = nz(r, -6, 6, [1, -1]), x = q * k, b = nz(r, -9, 9), c = p * k + b;
  const lead = p === 1 ? 'x/' + q : '(' + p + '/' + q + ')x', eq = lead + (b < 0 ? ' ' + M + ' ' : ' + ') + n(Math.abs(b)) + ' = ' + n(c);
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + n(x) },
    wrong: [
      w('x = ' + fr(q * c - b, p), 'fraction-clearing'),        // only two of the three terms multiplied by q
      w('x = ' + fr((c + b) * q, p), 'move-term-sign'),
      w('x = ' + fr((c - b) * p, q), 'inverse-operation'),      // multiplied by p/q again when it should be undone
      w('x = ' + fr(c * q - b * q * q, p), 'divide-one-term'),
      w('x = ' + n(c - b), 'inverse-operation')
    ] }, solveStem(eq));
} });

add({ id: 'special-cases', part: 1, skills: ['lin-special-cases'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, -7, 7), same = r() < 0.5, c = same ? a * b : a * b + nz(r, -6, 6), p = nz(r, 1, 4);
  // p·x + a(x + b) = (a + p)x + c: the x terms cancel
  const eq = n(a) + '(' + lin(1, 'x', b) + ') + ' + (p === 1 ? '' : n(p)) + 'x = ' + lin(a + p, 'x', c);
  const other = same ? 'no solution' : 'all real numbers', right = same ? 'all real numbers' : 'no solution';
  return { text: 'Solve ' + eq, story: 'Which describes every solution of ' + eq + '?', storyEs: '¿Qué describe todas las soluciones de ' + eq + '?',
    right: { text: right },
    wrong: [
      w(other, 'special-case-mixup'),
      w('x = 0', same ? 'variable-canceled-to-zero' : 'extra-solution'),
      w('x = ' + n(c - a * b || c || 1), 'extra-solution'),
      w('x = ' + n(b), 'extra-solution')
    ] };
} });

// ---------------------------------------------------------------- inequalities
add({ id: 'ineq-two-step', part: 1, skills: ['lin-ineq-two-step'], count: 3, make(r) {
  const a = nz(r, 2, 8), x = nz(r, -8, 8), b = nz(r, -12, 12), c = a * x + b, s = pick(r, ['<', '>', '≤', '≥']), eq = lin(a, 'x', b) + ' ' + s + ' ' + n(c);
  if ((c + b) % a !== 0) return null;
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x ' + s + ' ' + n(x) },
    wrong: [
      w('x ' + SYM[s].flip + ' ' + n(x), 'inequality-flip'),    // the symbol turned around with no negative to divide by
      w('x ' + SYM[s].end + ' ' + n(x), 'inequality-endpoint'),
      w('x ' + s + ' ' + fr(c + b, a), 'move-term-sign'),
      w('x ' + s + ' ' + n(c - b), 'inverse-operation')
    ] }, solveStem(eq));
} });

add({ id: 'ineq-flip', part: 1, skills: ['lin-ineq-flip'], count: 3, make(r) {
  const a = nz(r, 2, 7), x = nz(r, -8, 8), b = nz(r, -12, 12), c = -a * x + b, s = pick(r, ['<', '>', '≤', '≥']), eq = sum([[-a, 'x'], [b, '']]) + ' ' + s + ' ' + n(c);
  if ((c + b) % a !== 0 || c + b === c - b) return null;
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x ' + SYM[s].flip + ' ' + n(x) },
    wrong: [
      w('x ' + s + ' ' + n(x), 'inequality-flip'),              // divided by a negative and kept the symbol
      w('x ' + SYM[SYM[s].flip].end + ' ' + n(x), 'inequality-endpoint'),
      w('x ' + SYM[s].flip + ' ' + fr(c + b, -a), 'move-term-sign'),
      w('x ' + SYM[s].flip + ' ' + n(-x), 'sign-slip')
    ] }, solveStem(eq));
} });

add({ id: 'ineq-distribute', part: 1, skills: ['lin-ineq-flip', 'lin-distribute'], count: 3, make(r) {
  const a = nz(r, 2, 5), b = nz(r, 1, 6), x = nz(r, -7, 7), c = -a * (x - b), s = pick(r, ['<', '>', '≤', '≥']);
  const eq = M + n(a) + '(x ' + M + ' ' + n(b) + ') ' + s + ' ' + n(c);
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x ' + SYM[s].flip + ' ' + n(x) },
    wrong: [
      w('x ' + s + ' ' + n(x), 'inequality-flip'),
      w('x ' + SYM[s].flip + ' ' + fr(c + a * b, -a), 'distribute-negative', sum([[-a, 'x'], [-a * b, '']]) + ' ' + s + ' ' + n(c)),
      w('x ' + SYM[s].flip + ' ' + fr(c - b, -a), 'distribute-partial', sum([[-a, 'x'], [b, '']]) + ' ' + s + ' ' + n(c)),
      w('x ' + SYM[SYM[s].flip].end + ' ' + n(x), 'inequality-endpoint')
    ] }, solveStem(eq));
} });

// ---------------------------------------------------------------- equations and inequalities from a story
const SAVE = [
  { en: (N, a, b, c) => N + ' has $' + a + ' saved and adds $' + b + ' each week. Which equation gives the number of weeks, w, until ' + N + ' has $' + c + '?', es: (N, a, b, c) => N + ' tiene $' + a + ' ahorrados y agrega $' + b + ' cada semana. ¿Qué ecuación da el número de semanas, w, hasta que ' + N + ' tenga $' + c + '?', v: 'w' },
  { en: (N, a, b, c) => 'A gym charges $' + a + ' to join and $' + b + ' each month. Which equation gives the number of months, m, that cost $' + c + ' in all?', es: (N, a, b, c) => 'Un gimnasio cobra $' + a + ' por entrar y $' + b + ' cada mes. ¿Qué ecuación da el número de meses, m, que cuestan $' + c + ' en total?', v: 'm' },
  { en: (N, a, b, c) => 'A plant is ' + a + ' cm tall and grows ' + b + ' cm each day. Which equation gives the number of days, d, until it is ' + c + ' cm tall?', es: (N, a, b, c) => 'Una planta mide ' + a + ' cm y crece ' + b + ' cm cada día. ¿Qué ecuación da el número de días, d, hasta que mida ' + c + ' cm?', v: 'd' }
];
add({ id: 'create-equation', part: 1, skills: ['lin-create-equation'], count: 3, make(r) {
  const S = pick(r, SAVE), N = pick(r, NAMES), b = nz(r, 3, 12), a = nz(r, 15, 60, [b]), k = nz(r, 4, 12), c = a + b * k, v = S.v;
  const eq = n(a) + ' + ' + n(b) + v + ' = ' + n(c);
  return ask(r, { stem: S.en(N, a, b, c), stemEs: S.es(N, a, b, c), skill: 'lin-create-equation', key: { en: eq },
    wrong: [
      { en: n(b) + ' + ' + n(a) + v + ' = ' + n(c), tag: 'rate-start-swap' },
      { en: n(a) + ' ' + M + ' ' + n(b) + v + ' = ' + n(c), tag: 'setup-wrong-operation' },
      { en: n(a + b) + v + ' = ' + n(c), tag: 'combine-unlike' }
    ],
    proof: { text: eq, word: true, ok: [eq], wrong: [[n(b) + ' + ' + n(a) + v + ' = ' + n(c), 'rate-start-swap'], [n(a) + ' ' + M + ' ' + n(b) + v + ' = ' + n(c), 'setup-wrong-operation'], [n(a + b) + v + ' = ' + n(c), null]] } });
} });

const BUDGET = [
  { en: (N, a, b, c) => N + ' has $' + c + ' to spend. A game costs $' + a + ' and each snack costs $' + b + '. Which inequality gives the number of snacks, s, ' + N + ' can buy with the game?', es: (N, a, b, c) => N + ' tiene $' + c + ' para gastar. Un juego cuesta $' + a + ' y cada merienda cuesta $' + b + '. ¿Qué desigualdad da el número de meriendas, s, que ' + N + ' puede comprar con el juego?', v: 's', s: '≤' },
  { en: (N, a, b, c) => 'A school band has $' + a + ' and earns $' + b + ' for each shirt it sells. It needs at least $' + c + '. Which inequality gives the number of shirts, s, it must sell?', es: (N, a, b, c) => 'Una banda escolar tiene $' + a + ' y gana $' + b + ' por cada camiseta que vende. Necesita al menos $' + c + '. ¿Qué desigualdad da el número de camisetas, s, que debe vender?', v: 's', s: '≥' },
  { en: (N, a, b, c) => 'A shelf holds at most ' + c + ' pounds. A lamp on it weighs ' + a + ' pounds and each book weighs ' + b + ' pounds. Which inequality gives the number of books, x, that can go on the shelf with the lamp?', es: (N, a, b, c) => 'Una repisa aguanta como máximo ' + c + ' libras. Una lámpara que está encima pesa ' + a + ' libras y cada libro pesa ' + b + ' libras. ¿Qué desigualdad da el número de libros, x, que caben en la repisa con la lámpara?', v: 'x', s: '≤' }
];
add({ id: 'create-inequality', part: 1, skills: ['lin-ineq-create'], count: 3, make(r) {
  const S = pick(r, BUDGET), N = pick(r, NAMES), b = nz(r, 3, 9), a = nz(r, 12, 40, [b]), c = a + b * nz(r, 5, 12) + nz(r, 1, b - 1), v = S.v, s = S.s;
  const f = (x, y, sym) => n(x) + ' + ' + n(y) + v + ' ' + sym + ' ' + n(c), eq = f(a, b, s);
  return ask(r, { stem: S.en(N, a, b, c), stemEs: S.es(N, a, b, c), skill: 'lin-ineq-create', key: { en: eq },
    wrong: [
      { en: f(a, b, SYM[s].flip), tag: 'inequality-words' },
      { en: f(b, a, s), tag: 'rate-start-swap' },
      { en: f(a, b, SYM[s].end), tag: 'inequality-words' }
    ],
    proof: { text: eq, word: true, ok: [eq], wrong: [[f(a, b, SYM[s].flip), 'inequality-words'], [f(b, a, s), 'rate-start-swap'], [f(a, b, SYM[s].end), 'inequality-words']] } });
} });

add({ id: 'interpret-solution', part: 1, skills: ['lin-interpret-solution', 'lin-ineq-two-step'], count: 3, make(r) {
  const a = pick(r, [4, 6, 8, 12]), k = nz(r, 4, 9), b = nz(r, 3, 15), c = a * k + a / 2 + b, N = pick(r, NAMES);
  // a·t + b ≤ c gives t ≤ k + 0.5: only k whole tickets fit
  const slip = Math.floor((c + b) / a);
  if (slip === k || slip === k + 1) return null;
  const ineq = lin(a, 't', b) + ' ≤ ' + n(c);
  return ask(r, { stem: N + ' has $' + c + '. A parking pass costs $' + b + ' and each ride ticket costs $' + a + ', so ' + ineq + '. What is the greatest number of tickets ' + N + ' can buy?',
    stemEs: N + ' tiene $' + c + '. Un pase de estacionamiento cuesta $' + b + ' y cada boleto cuesta $' + a + ', así que ' + ineq + '. ¿Cuál es el mayor número de boletos que ' + N + ' puede comprar?',
    skill: 'lin-interpret-solution', key: { en: n(k) },
    wrong: [{ en: n(k + 0.5), tag: 'non-viable-answer' }, { en: n(k + 1), tag: 'non-viable-answer' }, { en: n(slip), tag: 'move-term-sign' }],
    proof: { text: 'Solve ' + ineq, complete: 't ≤ ' + n(k + 0.5), wrong: [['t ≤ ' + fr(c + b, a), 'move-term-sign']] } });
} });

// ---------------------------------------------------------------- formulas and equations with letters
const FORMULAS = [
  { eq: 'P = 2l + 2w', v: 'w', right: 'w = (P − 2l)/2', wrong: [['w = P/2 − 2l', 'divide-one-term'], ['w = (P + 2l)/2', 'move-term-sign'], ['w = P − l', 'divide-one-term']] },
  { eq: 'y = mx + b', v: 'x', right: 'x = (y − b)/m', wrong: [['x = y − b/m', 'divide-one-term'], ['x = (y + b)/m', 'move-term-sign'], ['x = y/m − b', 'divide-one-term'], ['x = (b − y)/m', 'move-term-sign']] },
  { eq: 'C = 12 + 5n', v: 'n', right: 'n = (C − 12)/5', wrong: [['n = C − 12/5', 'divide-one-term'], ['n = (C + 12)/5', 'move-term-sign'], ['n = C/5 − 12', 'divide-one-term']] },
  { eq: 'V = lwh', v: 'w', right: 'w = V/(lh)', wrong: [['w = V − lh', 'inverse-operation'], ['w = Vlh', 'inverse-operation'], ['w = V − l − h', 'inverse-operation'], ['w = lh − V', 'inverse-operation'], ['w = V/l − h', 'divide-one-term']] },
  { eq: 'd = rt', v: 'r', right: 'r = d/t', wrong: [['r = d − t', 'inverse-operation'], ['r = dt', 'inverse-operation'], ['r = t − d', 'inverse-operation'], ['r = d + t', 'inverse-operation']] },
  { eq: 'T = 6h + 4k', v: 'k', right: 'k = (T − 6h)/4', wrong: [['k = T − 6h/4', 'divide-one-term'], ['k = (T + 6h)/4', 'move-term-sign'], ['k = T/4 − 6h', 'divide-one-term']] },
  { eq: 'A = p + prt', v: 't', right: 't = (A − p)/(pr)', wrong: [['t = A − p/(pr)', 'divide-one-term'], ['t = (A + p)/(pr)', 'move-term-sign'], ['t = A − p − pr', 'inverse-operation'], ['t = A/(pr) − p', 'divide-one-term']] },
  { eq: 'S = 180n − 360', v: 'n', right: 'n = (S + 360)/180', wrong: [['n = S + 360/180', 'divide-one-term'], ['n = (S − 360)/180', 'move-term-sign'], ['n = S/180 + 360', 'divide-one-term']] }
];
add({ id: 'formula-rearrange', part: 1, skills: ['lin-formula-rearrange'], count: 4, make(r) {
  const F = pick(r, FORMULAS);
  return { text: 'Solve ' + F.eq + ' for ' + F.v, story: 'Which equation is ' + F.eq + ' solved for ' + F.v + '?', storyEs: '¿Qué ecuación es ' + F.eq + ' despejada para ' + F.v + '?',
    right: { text: F.right }, wrong: shuffle(r, F.wrong).map(([t, m]) => w(t, m)) };
} });

add({ id: 'literal-coef', part: 1, skills: ['lin-literal-coef'], count: 3, make(r) {
  const [a, b, c] = pick(r, [['a', 'b', 'c'], ['m', 'k', 't'], ['p', 'q', 'r'], ['c', 'd', 'g'], ['k', 'n', 'w'], ['b', 'h', 'j']]), minus = r() < 0.5, sg = minus ? ' ' + M + ' ' : ' + ', op = minus ? ' + ' : ' ' + M + ' ';
  const eq = a + 'x' + sg + b + ' = ' + c;
  return { text: 'Solve ' + eq + ' for x', story: 'Which equation is ' + eq + ' solved for x?', storyEs: '¿Qué ecuación es ' + eq + ' despejada para x?',
    right: { text: 'x = (' + c + op + b + ')/' + a },
    wrong: [w('x = ' + c + op + b + '/' + a, 'divide-one-term'), w('x = (' + c + sg + b + ')/' + a, 'move-term-sign'), w('x = ' + c + '/' + a + op + b, 'divide-one-term')] };
} });

// ---------------------------------------------------------------- systems
add({ id: 'substitution-x', part: 1, skills: ['sys-substitution'], count: 3, make(r) {
  const m = nz(r, 2, 4), k = nz(r, -6, 6), a = nz(r, 2, 4), p = nz(r, 1, 9, [a * m, a * m + 1, a * m - 1]), x = nz(r, -6, 6, [1, -1]), c = (p - a * m) * x - a * k, y = m * x + k;
  // y = mx + k put into px − ay = c
  const e1 = 'y = ' + lin(m, 'x', k), e2 = sum([[p, 'x'], [-a, 'y']]) + ' = ' + n(c), sub = (p === 1 ? '' : n(p)) + 'x ' + M + ' ' + n(a) + '(' + lin(m, 'x', k) + ') = ' + n(c);
  return { text: 'Solve ' + sub, story: 'A system of equations is ' + e1 + ' and ' + e2 + '. What is the value of x in its solution?', storyEs: 'Un sistema de ecuaciones es ' + e1 + '; ' + e2 + '. ¿Cuál es el valor de x en su solución?',
    right: { text: 'x = ' + n(x) },
    wrong: [
      w('x = ' + fr(c - a * k, p - a * m), 'distribute-negative'),
      w('x = ' + fr(c + k, p - a * m), 'distribute-partial'),
      w('x = ' + n(-x), 'sign-slip'),
      w('x = ' + n(c + a * k), 'inverse-operation'),
      w('x = ' + fr(c + a * k, p + a * m), 'sign-slip', lin(p + a * m, 'x', -a * k) + ' = ' + n(c))
    ],
    proof: { text: 'Solve the system: ' + e1 + ' and ' + e2, ok: [sub], complete: ['x = ' + n(x) + ', y = ' + n(y)] } };
} });

add({ id: 'elimination-x', part: 1, skills: ['sys-elimination'], count: 3, make(r) {
  const a = nz(r, 2, 6), d = nz(r, 1, 6, [a]), b = nz(r, 2, 5), x = nz(r, -5, 6, [1, -1]), y = nz(r, -5, 5), c = a * x + b * y, e = d * x - b * y;
  if ((c - e) % (a + d) === 0 || c + e === 0 || e === 0) return null;
  const e1 = sum([[a, 'x'], [b, 'y']]) + ' = ' + n(c), e2 = sum([[d, 'x'], [-b, 'y']]) + ' = ' + n(e), added = sum([[a, 'x'], [d, 'x']]) + ' = ' + n(c) + (e < 0 ? ' ' + M + ' ' : ' + ') + n(Math.abs(e));
  return { text: 'Solve ' + added, story: 'A system of equations is ' + e1 + ' and ' + e2 + '. The two equations are added to get rid of y. What is the value of x?', storyEs: 'Un sistema de ecuaciones es ' + e1 + '; ' + e2 + '. Se suman las dos ecuaciones para eliminar y. ¿Cuál es el valor de x?',
    right: { text: 'x = ' + n(x) },
    wrong: [
      w('x = ' + fr(c - e, a + d), ['move-term-sign', 'sign-slip', 'one-side-only']),      // the right sides subtracted while the left sides were added
      w('x = ' + fr(c + e, a - d), ['sign-slip', 'inverse-inside-side', 'move-term-sign']), // the x terms subtracted while the right sides were added
      w('x = ' + n(c + e), 'inverse-operation'),
      w('x = ' + n(-x), 'sign-slip')
    ],
    proof: { text: 'Solve the system: ' + e1 + ' and ' + e2, ok: [n(a + d) + 'x = ' + n(c + e)], complete: ['x = ' + n(x) + ', y = ' + n(y)] } };
} });

add({ id: 'system-count', part: 1, skills: ['sys-number-of-solutions'], count: 3, make(r) {
  const m = nz(r, -4, 4, [1, -1]), b = nz(r, -6, 6), k = nz(r, 2, 4), same = r() < 0.5, c = same ? -k * b : -k * b + nz(r, -5, 5);
  // y = mx + b and (km)x − ky = c: the same line when c = −kb, parallel lines otherwise
  const e1 = 'y = ' + lin(m, 'x', b), e2 = sum([[k * m, 'x'], [-k, 'y']]) + ' = ' + n(c), right = same ? 'infinitely many solutions' : 'no solution', other = same ? 'no solution' : 'infinitely many solutions';
  const one0 = { en: 'exactly one solution, where x = 0', es: 'exactamente una solución, donde x = 0' }, v = c + k * b || 1, oneV = { en: 'exactly one solution, where x = ' + n(v), es: 'exactamente una solución, donde x = ' + n(v) };
  return ask(r, { stem: 'How many solutions does the system ' + e1 + ' and ' + e2 + ' have?', stemEs: '¿Cuántas soluciones tiene el sistema ' + e1 + '; ' + e2 + '?', skill: 'sys-number-of-solutions', key: { en: right },
    wrong: [{ en: other, tag: 'special-case-mixup' }, Object.assign({ tag: 'variable-canceled-to-zero' }, one0),
      Object.assign({ tag: 'extra-solution', plain: true }, oneV)],   // plain: "does every value you found work?" is answered yes when the lines are the same line
    proof: { text: 'Solve the system: ' + e1 + ' and ' + e2, complete: [right], wrong: [[other, 'special-case-mixup'], 'x = 0, y = ' + n(b), 'x = ' + n(v) + ', y = ' + n(m * v + b)] } });
} });

const TWO_KINDS = [
  { en: (n1, a, b, T) => 'A snack stand sells ' + n1 + ' drinks in all: juice at $' + a + ' each and water at $' + b + ' each. It takes in $' + T + '. Which system gives the number of juices, x, and waters, y?', es: (n1, a, b, T) => 'Un puesto vende ' + n1 + ' bebidas en total: jugos a $' + a + ' cada uno y aguas a $' + b + ' cada una. Recibe $' + T + '. ¿Qué sistema da el número de jugos, x, y de aguas, y?' },
  { en: (n1, a, b, T) => 'A theater sells ' + n1 + ' tickets: adult tickets at $' + a + ' each and child tickets at $' + b + ' each. The sales come to $' + T + '. Which system gives the number of adult tickets, x, and child tickets, y?', es: (n1, a, b, T) => 'Un teatro vende ' + n1 + ' boletos: de adulto a $' + a + ' cada uno y de niño a $' + b + ' cada uno. Las ventas suman $' + T + '. ¿Qué sistema da el número de boletos de adulto, x, y de niño, y?' },
  { en: (n1, a, b, T) => 'A farmer packs ' + n1 + ' boxes: large boxes that hold ' + a + ' pounds each and small boxes that hold ' + b + ' pounds each. They hold ' + T + ' pounds in all. Which system gives the number of large boxes, x, and small boxes, y?', es: (n1, a, b, T) => 'Un granjero llena ' + n1 + ' cajas: cajas grandes de ' + a + ' libras cada una y cajas pequeñas de ' + b + ' libras cada una. En total llevan ' + T + ' libras. ¿Qué sistema da el número de cajas grandes, x, y de cajas pequeñas, y?' }
];
add({ id: 'system-create', part: 1, skills: ['sys-create'], count: 3, make(r) {
  const S = pick(r, TWO_KINDS), a = nz(r, 4, 12), b = nz(r, 2, a - 1), x = nz(r, 4, 15), y = nz(r, 4, 15, [x]), n1 = x + y, T = a * x + b * y;
  const sys = (u, v) => u + ' and ' + v, cnt = 'x + y = ' + n(n1), val = n(a) + 'x + ' + n(b) + 'y = ' + n(T);
  const o = (u, v, tag, plain) => Object.assign({ en: sys(u, v), es: u + '; ' + v }, tag ? { tag } : {}, plain ? { plain: true } : {});   // Spanish: a semicolon between the two equations
  return ask(r, { stem: S.en(n1, a, b, T), stemEs: S.es(n1, a, b, T), skill: 'sys-create', key: o(cnt, val),
    wrong: [o(cnt, n(a) + 'x ' + M + ' ' + n(b) + 'y = ' + n(T), 'setup-wrong-operation'), o('xy = ' + n(n1), val, 'setup-wrong-operation', true),   // (plain: the slip is multiplying the two counts, not "up or down")
       o(cnt, n(a) + ' + ' + n(b) + ' = ' + n(T), 'dropped-variable')],
    proof: { text: 'Solve the system: ' + cnt + ' and ' + val, ok: [cnt, val], complete: ['x = ' + n(x) + ', y = ' + n(y)], wrong: [n(a) + 'x ' + M + ' ' + n(b) + 'y = ' + n(T)] } });
} });

const TWO_COSTS = [
  { en: (N, a, b, c) => N + ' can spend at most $' + c + ' on pens that cost $' + a + ' each and notebooks that cost $' + b + ' each. Which inequality shows the pens, x, and notebooks, y, ' + N + ' can buy?', es: (N, a, b, c) => N + ' puede gastar como máximo $' + c + ' en plumas de $' + a + ' cada una y cuadernos de $' + b + ' cada uno. ¿Qué desigualdad muestra las plumas, x, y los cuadernos, y, que ' + N + ' puede comprar?', s: '≤' },
  { en: (N, a, b, c) => 'A school club sells adult tickets for $' + a + ' each and student tickets for $' + b + ' each. ' + N + ' wants the club to take in at least $' + c + '. Which inequality shows the adult tickets, x, and student tickets, y, the club needs to sell?', es: (N, a, b, c) => 'Un club escolar vende boletos de adulto a $' + a + ' cada uno y boletos de estudiante a $' + b + ' cada uno. ' + N + ' quiere que el club junte al menos $' + c + '. ¿Qué desigualdad muestra los boletos de adulto, x, y los boletos de estudiante, y, que el club necesita vender?', s: '≥' },
  { en: (N, a, b, c) => 'A van can carry less than ' + c + ' pounds. Each chair weighs ' + a + ' pounds and each table weighs ' + b + ' pounds. Which inequality shows the chairs, x, and tables, y, it can carry?', es: (N, a, b, c) => 'Una camioneta puede llevar menos de ' + c + ' libras. Cada silla pesa ' + a + ' libras y cada mesa pesa ' + b + ' libras. ¿Qué desigualdad muestra las sillas, x, y las mesas, y, que puede llevar?', s: '<' }
];
add({ id: 'system-create-ineq', part: 1, skills: ['sys-create-ineq'], count: 3, make(r) {
  const S = pick(r, TWO_COSTS), N = pick(r, NAMES), a = nz(r, 2, 12), b = nz(r, 3, 15, [a]), c = 10 * nz(r, 4, 30), s = S.s;
  const f = (u, v, sym) => n(u) + 'x + ' + n(v) + 'y ' + sym + ' ' + n(c), eq = f(a, b, s);
  return { text: 'Write an inequality: ' + eq, word: true, story: S.en(N, a, b, c), storyEs: S.es(N, a, b, c), right: { text: eq },
    wrong: [w(f(a, b, SYM[s].flip), 'inequality-words'), w(f(a, b, SYM[s].end), 'inequality-words'), w(f(b, a, s), 'word-setup'), w(f(a, b, SYM[SYM[s].flip].end), 'inequality-words')] };
} });

add({ id: 'ineq-graph-describe', part: 1, skills: ['sys-ineq-graph'], count: 3, make(r) {
  const m = nz(r, -3, 3), b = nz(r, -6, 6), s = pick(r, ['<', '>', '≤', '≥']), solid = s === '≤' || s === '≥', above = s === '>' || s === '≥', line = 'y = ' + lin(m, 'x', b), ineq = 'y ' + s + ' ' + lin(m, 'x', b);
  const d = (so, ab) => ({ en: 'a ' + (so ? 'solid' : 'dashed') + ' line, shaded ' + (ab ? 'above' : 'below') + ' it', es: 'una línea ' + (so ? 'continua' : 'discontinua') + ', sombreada por ' + (ab ? 'encima' : 'debajo') });
  const g = (so, ab) => (so ? 'solid' : 'dashed') + ' line ' + line + ', shaded ' + (ab ? 'above' : 'below');
  return ask(r, { stem: 'Which describes the graph of ' + ineq + '?', stemEs: '¿Qué describe la gráfica de ' + ineq + '?', skill: 'sys-ineq-graph', key: d(solid, above),
    wrong: [Object.assign({ tag: 'boundary-dashed-solid' }, d(!solid, above)), Object.assign({ tag: 'shaded-wrong-side' }, d(solid, !above)), Object.assign({ tag: 'boundary-dashed-solid' }, d(!solid, !above))],
    proof: { text: 'Graph ' + ineq + '.', complete: [g(solid, above)], wrong: [[g(!solid, above), 'boundary-dashed-solid'], [g(solid, !above), 'shaded-wrong-side'], [g(!solid, !above), 'boundary-dashed-solid']] } });
} });

add({ id: 'ineq-system-point', part: 1, skills: ['sys-ineq-system-graph'], count: 3, make(r) {
  const m1 = nz(r, 1, 3), b1 = nz(r, -4, 2), m2 = -nz(r, 1, 3), b2 = b1 + nz(r, 4, 8), s1 = pick(r, ['>', '≥']), s2 = pick(r, ['<', '≤']);
  // above y = m1·x + b1 and below y = m2·x + b2 (the lines cross to the right of the y-axis)
  const i1 = 'y ' + s1 + ' ' + lin(m1, 'x', b1), i2 = 'y ' + s2 + ' ' + lin(m2, 'x', b2);
  const inside = pt(0, b1 + 2), under = pt(0, b1 - nz(r, 1, 3)), over = pt(0, b2 + nz(r, 1, 3)), far = pt(nz(r, 6, 9), b1 + 2);
  const says = (p) => p + ' is in the solution';
  return ask(r, { stem: 'Which point is a solution of the system ' + i1 + ' and ' + i2 + '?', stemEs: '¿Qué punto es una solución del sistema ' + i1 + '; ' + i2 + '?', skill: 'sys-ineq-system-graph', key: { en: inside },
    wrong: [{ en: under, tag: 'shaded-wrong-side' }, { en: over, tag: 'shaded-wrong-side' }, { en: far, tag: 'shaded-wrong-side' }],
    proof: { text: 'Graph the system ' + i1 + ' and ' + i2 + '.', ok: [says(inside)], wrong: [[says(under), 'shaded-wrong-side'], [says(over), 'shaded-wrong-side'], [says(far), 'shaded-wrong-side']] } });
} });

add({ id: 'graph-cross-point', part: 1, skills: ['sys-graph-solve'], count: 3, make(r) {
  const m1 = nz(r, 1, 3), m2 = -nz(r, 1, 3), x = nz(r, -4, 4), y = nz(r, -5, 6, [x, -x]), b1 = y - m1 * x, b2 = y - m2 * x;
  if (b1 === 0 || b2 === 0) return null;
  const on = (px, py) => py === m1 * px + b1 || py === m2 * px + b2, l1 = 'y = ' + lin(m1, 'x', b1), l2 = 'y = ' + lin(m2, 'x', b2);
  const o1 = [y, x], o2 = [-x, y], o3 = [x, m1 * x - b1];   // x and y swapped; the sign of x lost; the first line worked with −b for +b
  if ([o1, o2, o3].some((o) => on(o[0], o[1])) || new Set([pt(x, y), pt(...o1), pt(...o2), pt(...o3)]).size < 4) return null;
  return ask(r, { stem: 'The lines ' + l1 + ' and ' + l2 + ' are graphed on the same grid. At which point do they cross?', stemEs: 'Las rectas ' + l1 + '; ' + l2 + ' se grafican en la misma cuadrícula. ¿En qué punto se cruzan?', skill: 'sys-graph-solve', key: { en: pt(x, y) },
    wrong: [{ en: pt(...o1), tag: 'coordinates-swapped' }, { en: pt(...o2), tag: 'sign-slip' }, { en: pt(...o3), tag: 'sign-slip' }],
    proof: { text: 'Graph ' + l1 + ' and ' + l2 + '. Where do the lines cross?', complete: [pt(x, y)], wrong: [pt(...o1), pt(...o2), pt(...o3)] } });
} });

add({ id: 'intersect-x', part: 1, skills: ['sys-intersect-solve'], count: 3, make(r) {
  const a = nz(r, 3, 7), c = nz(r, 1, a - 2), x = nz(r, -6, 7, [1, -1]), b = nz(r, -9, 9), d = (a - c) * x + b;
  if (d === 0) return null;
  const f = lin(a, 'x', b), g = lin(c, 'x', d);
  return { text: 'Solve ' + f + ' = ' + g, story: 'The functions are f(x) = ' + f + ' and g(x) = ' + g + '. For which value of x is f(x) = g(x)?', storyEs: 'Las funciones son f(x) = ' + f + ' y g(x) = ' + g + '. ¿Para qué valor de x es f(x) = g(x)?',
    right: { text: 'x = ' + n(x) },
    wrong: [w('x = ' + fr(d - b, a + c), 'move-term-sign'), w('x = ' + fr(d + b, a - c), 'move-term-sign'), w('x = ' + n(-x), 'sign-slip'), w('x = ' + n(d - b), 'inverse-operation'), w('x = ' + fr(d - b, a), 'one-side-only', lin(a, 'x', b) + ' = ' + n(d))] };
} });

add({ id: 'linquad-x', part: 1, skills: ['sys-linquad-solve'], count: 3, make(r) {
  const p = nz(r, -6, 7), q = nz(r, -6, 7, [p, -p]), m = nz(r, -3, 4), k = nz(r, -6, 6), b = m - (p + q), c = k + p * q;
  if (b === 0) return null;
  const f = quad(1, b, c), g = lin(m, 'x', k);
  return { text: 'Solve ' + f + ' = ' + g, story: 'The graphs of y = ' + f + ' and y = ' + g + ' cross at two points. What are the x-values of those points?', storyEs: 'La gráfica de y = ' + f + ' y la de y = ' + g + ' se cruzan en dos puntos. ¿Cuáles son los valores de x de esos puntos?',
    right: { text: xs(p, q) },
    wrong: [w(xs(-p, -q), 'zero-product'), w('x = ' + n(p), 'lost-solution'), w('x = ' + n(q), 'lost-solution')] };
} });

// ---------------------------------------------------------------- quadratic equations
add({ id: 'zero-product', part: 1, skills: ['quad-zero-product'], count: 3, make(r) {
  const p = nz(r, -9, 9), q = nz(r, -9, 9, [p, -p]), eq = fac('x', p) + fac('x', q) + ' = 0';
  return Object.assign({ text: 'Solve ' + eq, right: { text: xs(p, q) },
    wrong: [w(xs(-p, -q), 'zero-product'), w('x = ' + n(p), 'lost-solution'), w('x = ' + n(q), 'lost-solution')] }, solveStems(eq));
} });

add({ id: 'zero-product-a', part: 1, skills: ['quad-zero-product'], count: 3, make(r) {
  const a = nz(r, 2, 5), p = nz(r, -7, 7), q = nz(r, -7, 7, [p]);
  if (gcd(a, p) !== 1) return null;
  const eq = fac('x', p, a) + fac('x', q) + ' = 0';
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + fr(p, a) + ' or x = ' + n(q) },
    wrong: [w('x = ' + fr(-p, a) + ' or x = ' + n(-q), 'zero-product'), w('x = ' + n(q), 'lost-solution'), w('x = ' + fr(p, a), 'lost-solution'), w('x = ' + n(p) + ' or x = ' + n(q), 'inverse-operation')] }, solveStems(eq));
} });

add({ id: 'factor-solve', part: 1, skills: ['quad-factor-solve'], count: 3, make(r) {
  const p = nz(r, -9, 9), q = nz(r, -9, 9, [p, -p, 1, -1]), eq = quad(1, -(p + q), p * q) + ' = 0';
  if (Math.abs(p * q) === 1 || p === 1 || p === -1) return null;
  // the same product with another sum: p·q and 1
  return Object.assign({ text: 'Solve ' + eq, right: { text: xs(p, q) },
    wrong: [w(xs(-p, -q), 'zero-product'), w('x = ' + n(p), 'lost-solution'), w(xs(p * q, 1), 'factoring', fac('x', p * q) + fac('x', 1) + ' = 0'), w('x = ' + n(q), 'lost-solution')] }, solveStems(eq));
} });

add({ id: 'factor-rearrange', part: 1, skills: ['quad-factor-rearrange'], count: 3, make(r) {
  const p = nz(r, 2, 9), q = -nz(r, 1, 9, [p]), b = -(p + q), k = -p * q, eq = sum([[1, 'x²'], [b, 'x']]) + ' = ' + n(k);
  return Object.assign({ text: 'Solve ' + eq, right: { text: xs(p, q) },
    wrong: [w(xs(-p, -q), 'zero-product'), w('x = ' + n(p), 'lost-solution'), w('x = ' + n(q), 'lost-solution'), w(xs(0, -b), ['one-side-only', 'extra-solution', 'lost-solution'], 'x(' + lin(1, 'x', b) + ') = 0')] }, solveStems(eq));
} });

add({ id: 'factor-gcf-solve', part: 1, skills: ['quad-factor-gcf'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, -8, 8, [a, -a]), eq = sum([[a, 'x²'], [a * b, 'x']]) + ' = 0';
  return Object.assign({ text: 'Solve ' + eq, right: { text: xs(0, -b) },
    wrong: [w('x = ' + n(-b), 'lost-solution'), w(xs(0, b), 'zero-product'), w('x = ' + n(a) + ' or x = 0 or x = ' + n(-b), 'extra-solution'), w('x = 0', 'lost-solution')] }, solveStems(eq));
} });

add({ id: 'factor-a-not-1', part: 1, skills: ['quad-factor-solve', 'quad-factor-a-not-1'], count: 3, make(r) {
  const a = pick(r, [2, 3, 5]), p = nz(r, -7, 7), q = nz(r, -6, 6, [p]);
  if (gcd(a, p) !== 1) return null;
  // (ax − p)(x − q) = ax² − (aq + p)x + pq
  const eq = quad(a, -(a * q + p), p * q) + ' = 0';
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + fr(p, a) + ' or x = ' + n(q) },
    wrong: [w('x = ' + fr(-p, a) + ' or x = ' + n(-q), 'zero-product'), w('x = ' + n(q), 'lost-solution'), w('x = ' + fr(p, a), 'lost-solution'),
      w('x = ' + n(p) + ' or x = ' + n(q), ['inverse-operation', 'factoring'], fac('x', p) + fac('x', q) + ' = 0')] }, solveStems(eq));
} });

add({ id: 'zeros-factors', part: 1, skills: ['quad-zeros-factors'], count: 3, make(r) {
  const p = nz(r, -9, 9), q = nz(r, -9, 9, [p, -p]), a = pick(r, [1, 1, 2, 3, -1]), f = (a === 1 ? '' : a === -1 ? M : n(a)) + fac('x', p) + fac('x', q);
  return { text: 'Solve ' + f + ' = 0', story: 'What are the zeros of f(x) = ' + f + '?', storyEs: '¿Cuáles son los ceros de f(x) = ' + f + '?', right: { text: xs(p, q) },
    wrong: [w(xs(-p, -q), 'zero-product'), w('x = ' + n(p), 'lost-solution'), w('x = ' + n(q), 'lost-solution')].concat(a > 1 ? [w('x = ' + n(a) + ' or x = ' + n(p) + ' or x = ' + n(q), 'extra-solution')] : []) };
} });

add({ id: 'sqrt-solve', part: 1, skills: ['quad-sqrt-solve'], count: 3, make(r) {
  const a = nz(r, 1, 5), k = nz(r, 2, 9), c = nz(r, -9, 9), d = a * k * k + c, eq = sum([[a, 'x²'], [c, '']]) + ' = ' + n(d);
  // the constant moved with the wrong sign, carried to the end: x² = (d + c)/a, so x = ±√((d + c)/a), simplified
  // (review finding 4c-9: a choice is a solution, never the unfinished "x² = 45"); none when that is not a whole number
  const m = (d + c) / a;
  if (!Number.isInteger(m) || m <= 0) return null;
  let s = 1;
  for (let f = 2; f * f <= m; f++) if (m % (f * f) === 0) s = f;
  const rest = m / (s * s), slipped = 'x = ±' + (rest === 1 ? n(s) : (s === 1 ? '' : n(s)) + '√' + rest);
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ±' + n(k) },
    wrong: [w('x = ' + n(k), ['forgot-plus-minus', 'lost-solution']), w('x = ' + n(-k), 'lost-solution'), w('x = ±' + n(k * k), 'inverse-operation'), w('x = ±' + fr(k * k, 2), 'inverse-operation'),
      w(slipped, 'move-term-sign')] }, solveStems(eq));
} });

add({ id: 'sqrt-binomial', part: 1, skills: ['quad-sqrt-binomial'], count: 3, make(r) {
  const h = nz(r, -8, 8), k = nz(r, 2, 9, [h, -h]), eq = '(' + lin(1, 'x', -h) + ')² = ' + n(k * k);
  return Object.assign({ text: 'Solve ' + eq, right: { text: xs(h + k, h - k) },
    wrong: [w('x = ' + n(h + k), ['forgot-plus-minus', 'lost-solution']), w(xs(-h + k, -h - k), ['zero-product', 'sign-slip']), w('x = ' + n(h - k), ['lost-solution', 'forgot-plus-minus']), w(xs(k + h, k - h), ['sign-slip', 'zero-product', 'move-term-sign'])] }, solveStems(eq));
} });

add({ id: 'complete-square-step', part: 1, skills: ['quad-complete-square'], count: 3, make(r) {
  const h = nz(r, -6, 6), c = nz(r, -12, 12, [h * h, -h * h]), b = 2 * h, eq = quad(1, b, -c) + ' = 0';
  if (h * h + c <= 0) return null;
  // x² + bx − c = 0 -> x² + bx + h² = c + h² -> (x + h)² = c + h²
  const sq = (hh, v) => '(' + lin(1, 'x', hh) + ')² = ' + n(v), key = sq(h, c + h * h);
  return ask(r, { stem: 'Which equation is a correct step in solving ' + eq + ' by completing the square?', stemEs: '¿Qué ecuación es un paso correcto al resolver ' + eq + ' completando el cuadrado?', skill: 'quad-complete-square', key: { en: key },
    wrong: [{ en: sq(h, c), tag: 'complete-square-unbalanced' }, { en: sq(b, c + b * b), tag: 'complete-square-half' }, { en: sq(h, -c + h * h), tag: 'move-term-sign' }],
    proof: { text: 'Solve ' + eq + ' by completing the square', ok: [key], wrong: [[sq(h, c), 'complete-square-unbalanced'], sq(b, c + b * b), sq(h, -c + h * h)] } });
} });

add({ id: 'formula-setup', part: 1, skills: ['quad-formula-rational'], count: 3, make(r) {
  const a = nz(r, 2, 4), p = nz(r, -5, 5), q = nz(r, -5, 5, [p]);
  if (gcd(a, p) !== 1) return null;
  const b = -(a * q + p), c = p * q, eq = quad(a, b, c) + ' = 0';
  if (b >= 0 || c >= 0) return null;   // −b is positive and −4ac adds, so each slip shows
  const f = (lead, sgn, whole) => (whole ? 'x = (' + lead + ' ± √(' + n(b * b) + ' ' + sgn + ' ' + n(Math.abs(4 * a * c)) + '))/' + n(2 * a) : 'x = ' + lead + ' ± √(' + n(b * b) + ' ' + sgn + ' ' + n(Math.abs(4 * a * c)) + ')/' + n(2 * a));
  const key = f(n(-b), '+', true);
  return ask(r, { stem: 'Which shows the quadratic formula filled in correctly for ' + eq + '?', stemEs: '¿Cuál muestra la fórmula cuadrática bien llenada para ' + eq + '?', skill: 'quad-formula-rational', key: { en: key },
    wrong: [{ en: f(n(b), '+', true), tag: 'neg-b-dropped' }, { en: f(n(-b), M, true), tag: 'discriminant-sign' }, { en: f(n(-b), '+', false), tag: 'divide-one-term' }],
    proof: { text: 'Solve ' + eq, ok: [key], wrong: [[f(n(b), '+', true), 'neg-b-dropped'], f(n(-b), M, true), [f(n(-b), '+', false), 'divide-one-term']] } });
} });

add({ id: 'formula-rational', part: 1, skills: ['quad-formula-rational'], count: 3, make(r) {
  const a = nz(r, 2, 4), p = nz(r, -7, 7), q = nz(r, -5, 5, [p]);
  if (gcd(a, p) !== 1) return null;
  const eq = quad(a, -(a * q + p), p * q) + ' = 0';
  return { text: 'Solve ' + eq, story: 'The quadratic formula is used to solve ' + eq + '. What are the solutions?', storyEs: 'Se usa la fórmula cuadrática para resolver ' + eq + '. ¿Cuáles son las soluciones?', right: { text: 'x = ' + fr(p, a) + ' or x = ' + n(q) },
    wrong: [w('x = ' + fr(-p, a) + ' or x = ' + n(-q), ['neg-b-dropped', 'zero-product']), w('x = ' + n(q), ['lost-solution', 'forgot-plus-minus']), w('x = ' + fr(p, a), ['lost-solution', 'forgot-plus-minus']),
      w('x = ' + n(p) + ' or x = ' + n(a * q), ['divide-one-term', 'inverse-operation'])] };
} });

add({ id: 'formula-irrational', part: 1, skills: ['quad-formula-irrational'], count: 3, make(r) {
  const h = nz(r, -5, 5), d = pick(r, [2, 3, 5, 6, 7, 10, 11, 13]), b = -2 * h, c = h * h - d, eq = quad(1, b, c) + ' = 0';
  if (c === 0) return null;
  // roots h ± √d
  return Object.assign({ text: 'Solve ' + eq, right: { text: 'x = ' + n(h) + ' ± √' + d },
    wrong: [w('x = ' + n(-h) + ' ± √' + d, 'neg-b-dropped'), w('x = ' + n(h) + ' + √' + d, 'forgot-plus-minus'), w('x = ' + n(2 * h) + ' ± √' + d, 'divide-one-term'), w('x = ' + n(h) + ' ± 2√' + d, 'divide-one-term'),
      w('x = ' + n(h) + ' ± √' + (h * h + c), 'discriminant-sign')] }, solveStems(eq));
} });

add({ id: 'discriminant', part: 1, skills: ['quad-discriminant'], count: 3, make(r) {
  const a = nz(r, 1, 4), b = -nz(r, 1, 9), c = -nz(r, 1, 6), eq = quad(a, b, c) + ' = 0', D = b * b - 4 * a * c;
  return { text: 'Simplify (' + n(b) + ')² ' + M + ' 4(' + n(a) + ')(' + n(c) + ')', story: 'What is the value of the discriminant, b² ' + M + ' 4ac, of ' + eq + '?', storyEs: '¿Cuál es el valor del discriminante, b² ' + M + ' 4ac, de ' + eq + '?', right: { text: n(D) },
    wrong: [w(n(b * b + 4 * a * c), 'sign-slip'), w(n(-b * b - 4 * a * c), 'negative-square'), w(n(-D), 'sign-slip'), w(n(-b * b + 4 * a * c), ['sign-slip', 'negative-square'])] };
} });

add({ id: 'quad-create', part: 1, skills: ['quad-create-equation'], count: 3, make(r) {
  const k = nz(r, 2, 9), wv = nz(r, 3, 12), A = wv * (wv + k), what = pick(r, [['sandbox', 'arenero'], ['poster', 'cartel'], ['rug', 'tapete'], ['patio', 'patio']]);
  const key = 'w(w + ' + k + ') = ' + A;
  return ask(r, { stem: 'A ' + what[0] + ' is a rectangle. Its length is ' + k + ' feet more than its width, w, and its area is ' + A + ' square feet. Which equation can be used to find w?',
    stemEs: 'Un ' + what[1] + ' es un rectángulo. Su largo mide ' + k + ' pies más que su ancho, w, y su área es de ' + A + ' pies cuadrados. ¿Qué ecuación sirve para hallar w?', skill: 'quad-create-equation', key: { en: key },
    wrong: [{ en: 'w + (w + ' + k + ') = ' + A, tag: 'setup-wrong-operation' }, { en: 'w² + ' + k + ' = ' + A, tag: 'distribute-partial' }, { en: 'w(w ' + M + ' ' + k + ') = ' + A, tag: 'setup-wrong-operation' }],
    proof: { text: 'w(w + ' + k + ') = ' + A, word: true, ok: [key], wrong: ['w + (w + ' + k + ') = ' + A, 'w² + ' + k + ' = ' + A, 'w(w ' + M + ' ' + k + ') = ' + A] } });
} });

// ---------------------------------------------------------------- polynomials
const poly = (cs, v) => sum(cs.map((c, i) => [c, pw(v || 'x', cs.length - 1 - i)]));
add({ id: 'subtract-poly', part: 1, skills: ['expr-add-sub-poly'], count: 3, make(r) {
  const A = [nz(r, 2, 7), nz(r, -8, 8), nz(r, -9, 9)], B = [nz(r, 1, 6, [A[0]]), nz(r, -8, 8, [A[1]]), nz(r, -9, 9, [A[2]])], e = '(' + poly(A) + ') ' + M + ' (' + poly(B) + ')';
  const D = A.map((a, i) => a - B[i]);
  if (D.some((d) => d === 0) || B[1] === 0 || B[2] === 0) return null;
  return Object.assign({ text: 'Simplify ' + e, right: { text: poly(D) },
    wrong: [
      w(poly([A[0] - B[0], A[1] + B[1], A[2] + B[2]]), 'distribute-negative'),   // the minus reached the first term only
      w(poly(A.map((a, i) => a + B[i])), 'distribute-negative'),                 // the minus dropped
      w(poly([D[0], D[1], A[2] + B[2]]), ['distribute-negative', 'sign-slip']),
      w(poly([D[0], -D[1], D[2]]), 'sign-slip')
    ] }, equalStem(e));
} });

add({ id: 'subtract-from', part: 1, skills: ['expr-add-sub-poly'], count: 3, make(r) {
  const A = [nz(r, 1, 5), nz(r, -7, 7), nz(r, -9, 9)], B = [nz(r, 2, 8, [A[0]]), nz(r, -7, 7, [A[1]]), nz(r, -9, 9, [A[2]])], D = B.map((b, i) => b - A[i]);
  if (D.some((d) => d === 0)) return null;
  return { text: 'Subtract (' + poly(A) + ') from (' + poly(B) + ')', story: 'What is the result when ' + poly(A) + ' is subtracted from ' + poly(B) + '?', storyEs: '¿Cuál es el resultado cuando ' + poly(A) + ' se resta de ' + poly(B) + '?',
    right: { text: poly(D) },
    wrong: [w(poly(D.map((d) => -d)), 'setup-reversed-order'), w(poly([D[0], B[1] + A[1], B[2] + A[2]]), 'distribute-negative'), w(poly(B.map((b, i) => b + A[i])), 'distribute-negative'), w(poly([D[0], -D[1], D[2]]), 'sign-slip')] };
} });

add({ id: 'standard-form', part: 1, skills: ['expr-poly-standard-form'], count: 3, make(r) {
  const a = nz(r, 2, 6), b1 = nz(r, 2, 9), b2 = -nz(r, 2, 9, [b1]), c1 = nz(r, -9, -1), c2 = nz(r, 2, 9, [-c1]);
  const e = sum([[b1, 'x'], [c1, ''], [a, 'x²'], [b2, 'x'], [c2, '']]);
  return { text: 'Simplify ' + e, story: 'Which is ' + e + ' written in standard form?', storyEs: '¿Cuál es ' + e + ' escrito en forma estándar?', right: { text: quad(a, b1 + b2, c1 + c2) },
    wrong: [w(quad(a, b1 - b2, c1 + c2), 'sign-slip'), w(quad(a, b1 + b2, c2 - c1), 'sign-slip'), w(quad(a, b1 + b2, -(c1 + c2)), 'sign-slip'), w(sum([[a + b1 + b2, 'x²'], [c1 + c2, '']]), ['combine-unlike', 'like-terms-exponent'])] };
} });

add({ id: 'mult-monomials', part: 1, skills: ['expr-mult-monomials'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = -nz(r, 2, 6), m = nz(r, 2, 5), k = nz(r, 2, 5, [m]), e = '(' + n(a) + pw('x', m) + ')(' + n(b) + pw('x', k) + ')';
  return Object.assign({ text: 'Simplify ' + e, right: { text: n(a * b) + pw('x', m + k) },
    wrong: [w(n(a * b) + pw('x', m), 'exponent-rules'), w(n(a * b) + pw('x', k), 'exponent-rules'), w(n(-a * b) + pw('x', m + k), 'sign-slip')] }, equalStem(e));
} });

add({ id: 'power-monomial', part: 1, skills: ['expr-power-monomial'], count: 3, make(r) {
  const a = nz(r, 2, 5), m = nz(r, 2, 5), k = pick(r, a > 3 ? [2] : [2, 3]), e = '(' + n(a) + pw('x', m) + ')' + sup(k), key = n(Math.pow(a, k)) + pw('x', m * k);
  if (m + k === m * k || a * k === Math.pow(a, k)) return null;
  const opts = [n(Math.pow(a, k)) + pw('x', m + k), n(a) + pw('x', m * k), n(a * k) + pw('x', m * k)];
  return ask(r, { stem: equalStem(e).story, stemEs: equalStem(e).storyEs, skill: 'expr-power-monomial', key: { en: key },
    wrong: [{ en: opts[0], tag: 'exponent-rules' }, { en: opts[1], tag: 'distribute-partial' }, { en: opts[2], tag: 'exponent-rules' }],
    proof: { text: 'Simplify ' + e, complete: [key], wrong: opts } });
} });

add({ id: 'divide-monomials', part: 1, skills: ['expr-divide-monomials'], count: 3, make(r) {
  const b = nz(r, 2, 6), q = nz(r, 2, 7, [b]), a = b * q, k = nz(r, 2, 4), m = k + nz(r, 2, 6), e = '(' + n(a) + pw('x', m) + ')/(' + n(b) + pw('x', k) + ')', key = n(q) + pw('x', m - k);
  if (m % k !== 0 || m / k === m - k || a - b === q) return null;
  const opts = [n(q) + pw('x', m / k), n(a - b) + pw('x', m - k), n(q) + pw('x', m + k)];
  return ask(r, { stem: equalStem(e).story, stemEs: equalStem(e).storyEs, skill: 'expr-divide-monomials', key: { en: key },
    wrong: [{ en: opts[0], tag: 'exponent-rules' }, { en: opts[1], tag: 'exponent-rules' }, { en: opts[2], tag: 'exponent-rules' }],
    proof: { text: 'Simplify ' + e, complete: [key], wrong: [[opts[0], 'exponent-rules'], opts[1], opts[2]] } });
} });

add({ id: 'mono-times-poly', part: 1, skills: ['expr-mono-times-poly'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, 1, 5), c = nz(r, 2, 9), e = M + n(a) + 'x(' + sum([[b, 'x'], [-c, '']]) + ')';
  return Object.assign({ text: 'Simplify ' + e, right: { text: sum([[-a * b, 'x²'], [a * c, 'x']]) },
    wrong: [w(sum([[-a * b, 'x²'], [-a * c, 'x']]), 'sign-slip'), w(sum([[-a * b, 'x²'], [-c, '']]), 'distribute-partial'), w(sum([[-a * b, 'x'], [a * c, 'x']]), ['exponent-rules', 'combine-unlike']), w(sum([[a * b, 'x²'], [a * c, 'x']]), 'sign-slip'),
      w(sum([[-a * b, 'x²'], [a * c, '']]), 'distribute-partial')] }, equalStem(e));
} });

add({ id: 'binomial-product', part: 1, skills: ['expr-binomial-product'], count: 3, make(r) {
  const a = pick(r, [1, 1, 2, 3]), p = nz(r, -8, 8), q = nz(r, -8, 8, [p, -p]), e = '(' + lin(a, 'x', p) + ')(' + lin(1, 'x', q) + ')';
  if (a * q + p === 0) return null;
  return Object.assign({ text: 'Simplify ' + e, right: { text: quad(a, a * q + p, p * q) },
    wrong: [w(sum([[a, 'x²'], [p * q, '']]), 'square-binomial'), w(quad(a, -(a * q + p), p * q), 'sign-slip'), w(quad(a, a * q + p, -p * q), 'sign-slip'), w(quad(a, p + q, p * q), 'distribute-partial')] }, equalStem(e));
} });

add({ id: 'square-binomial', part: 1, skills: ['expr-square-binomial'], count: 3, make(r) {
  const a = pick(r, [1, 1, 2, 3]), b = nz(r, -8, 8), e = '(' + lin(a, 'x', b) + ')²';
  return Object.assign({ text: 'Simplify ' + e, right: { text: quad(a * a, 2 * a * b, b * b) },
    wrong: [w(sum([[a * a, 'x²'], [b * b, '']]), 'square-binomial'), w(quad(a * a, -2 * a * b, b * b), 'sign-slip'), w(quad(a * a, 2 * a * b, -b * b), 'sign-slip'), w(quad(a * a, a * b, b * b), 'square-binomial')] }, equalStem(e));
} });

add({ id: 'poly-product', part: 1, skills: ['expr-poly-product'], count: 3, make(r) {
  const a = nz(r, -5, 5), b = nz(r, -5, 5), c = nz(r, -6, 6), e = '(' + lin(1, 'x', a) + ')(' + quad(1, b, c) + ')', K = [1, b + a, c + a * b, a * c];
  if (K.some((k) => k === 0)) return null;
  return Object.assign({ text: 'Simplify ' + e, right: { text: poly(K) },
    wrong: [w(poly([1, K[1], -K[2], K[3]]), 'sign-slip'), w(poly([1, K[1], K[2], -K[3]]), 'sign-slip'), w(poly([1, -K[1], K[2], K[3]]), 'sign-slip'), w(poly([1, b, c, a]), 'distribute-partial'), w(poly([1, b, c, a * c]), 'distribute-partial')] }, equalStem(e));
} });

// ---------------------------------------------------------------- factoring
const factorStem = (e) => ({ story: 'Which is ' + e + ' factored completely?', storyEs: '¿Cuál es ' + e + ' factorizado por completo?' });
add({ id: 'factor-gcf', part: 1, skills: ['expr-factor-gcf'], count: 3, make(r) {
  const g = nz(r, 2, 6), k = nz(r, 1, 3), p = nz(r, 2, 7), q = nz(r, -9, 9, [p, -p]);
  if (gcd(p, q) !== 1 || Math.abs(q) === 1) return null;
  const e = sum([[g * p, pw('x', k + 1)], [g * q, pw('x', k)]]), gx = n(g) + pw('x', k);
  return Object.assign({ text: 'Factor ' + e, right: { text: gx + '(' + lin(p, 'x', q) + ')' },
    wrong: [w(gx + '(' + lin(p, 'x', g * q) + ')', 'factoring'), w(gx + '(' + lin(g * p, 'x', q) + ')', 'factoring'), w(gx + '(' + lin(p, 'x', -q) + ')', 'factoring'), w(n(g) + pw('x', k + 1) + '(' + lin(p, 'x', q) + ')', 'factoring')] }, factorStem(e));
} });

add({ id: 'factor-trinomial', part: 1, skills: ['expr-factor-trinomial'], count: 3, make(r) {
  const p = nz(r, -9, 9), q = nz(r, -9, 9, [p, -p]), e = quad(1, -(p + q), p * q);
  if (Math.abs(p * q) < 4) return null;
  return Object.assign({ text: 'Factor ' + e, right: { text: fac('x', p) + fac('x', q) },
    wrong: [w(fac('x', -p) + fac('x', -q), 'factoring'), w(fac('x', p) + fac('x', -q), 'factoring'), w(fac('x', p * q) + fac('x', 1), 'factoring'), w(fac('x', -p) + fac('x', q), 'factoring')] }, factorStem(e));
} });

add({ id: 'factor-dos', part: 1, skills: ['expr-factor-dos'], count: 3, make(r) {
  const a = pick(r, [1, 1, 2, 3, 4, 5]), b = nz(r, 2, 9, [a]);
  if (gcd(a, b) !== 1) return null;
  const e = sum([[a * a, 'x²'], [-b * b, '']]);
  return Object.assign({ text: 'Factor ' + e, right: { text: '(' + lin(a, 'x', -b) + ')(' + lin(a, 'x', b) + ')' },
    wrong: [w('(' + lin(a, 'x', -b) + ')(' + lin(a, 'x', -b) + ')', 'factoring'), w('(' + lin(a, 'x', b) + ')(' + lin(a, 'x', b) + ')', 'factoring'), w('(' + lin(a * a, 'x', -b) + ')(' + lin(1, 'x', b) + ')', 'factoring'),
      w('(' + lin(a, 'x', -b * b) + ')(' + lin(a, 'x', 1) + ')', 'factoring')] }, factorStem(e));
} });

add({ id: 'factor-completely', part: 1, skills: ['expr-factor-completely'], count: 3, make(r) {
  const g = nz(r, 2, 5), p = nz(r, -8, 8), q = nz(r, -8, 8, [p, -p]), e = quad(g, -g * (p + q), g * p * q);
  if (Math.abs(p * q) < 3) return null;
  return Object.assign({ text: 'Factor ' + e, right: { text: n(g) + fac('x', p) + fac('x', q) },
    wrong: [w(n(g) + fac('x', -p) + fac('x', -q), 'factoring'), w(fac('x', p) + fac('x', q), 'factoring'), w(n(g) + fac('x', g * p) + fac('x', q), 'factoring'), w(n(g) + fac('x', p) + fac('x', -q), 'factoring')] }, factorStem(e));
} });

add({ id: 'factor-dos-gcf', part: 1, skills: ['expr-factor-completely', 'expr-factor-dos'], count: 3, make(r) {
  const g = nz(r, 2, 6), b = nz(r, 2, 7), e = sum([[g, 'x²'], [-g * b * b, '']]);
  return Object.assign({ text: 'Factor ' + e, right: { text: n(g) + fac('x', b) + fac('x', -b) },
    wrong: [w(n(g) + fac('x', b) + fac('x', b), 'factoring'), w(fac('x', b) + fac('x', -b), 'factoring'), w(n(g) + fac('x', b * b) + fac('x', -1), 'factoring'), w(n(g) + fac('x', g * b) + fac('x', -g * b), 'factoring')] }, factorStem(e));
} });

add({ id: 'factor-structure', part: 1, skills: ['expr-factor-structure'], count: 3, make(r) {
  const p = nz(r, 1, 6), q = nz(r, 1, 9, [p]), e = sum([[1, 'x⁴'], [p + q, 'x²'], [p * q, '']]);
  // x⁴ + (p + q)x² + pq: a quadratic in x²
  const f = (u, v, pwr) => '(' + sum([[1, pwr], [u, '']]) + ')(' + sum([[1, pwr], [v, '']]) + ')';
  return Object.assign({ text: 'Factor ' + e, right: { text: f(p, q, 'x²') },
    wrong: [w(f(p, q, 'x'), 'factoring'), w(f(-p, -q, 'x²'), 'factoring'), w(f(p, q, 'x⁴'), 'factoring'), w(f(p * q, 1, 'x²'), 'factoring')] }, factorStem(e));
} });

add({ id: 'exp-rewrite', part: 1, skills: ['expr-exp-rewrite'], count: 3, make(r) {
  const b = pick(r, [2, 3, 5]), k = pick(r, b === 5 ? [2] : [2, 3]), e = n(b) + '^(x + ' + k + ')', key = n(Math.pow(b, k)) + ' · ' + n(b) + '^x';
  const o1 = n(b * k) + ' · ' + n(b) + '^x', o2 = n(b) + '^x + ' + n(Math.pow(b, k)), o3 = n(b) + '^(' + k + 'x)', at = (t) => t.replace(/\^x/g, '⁴').replace(/\^\((\d)x\)/, (_, d) => '^' + (4 * d));
  return ask(r, { stem: equalStem(e).story, stemEs: equalStem(e).storyEs, skill: 'expr-exp-rewrite', key: { en: key },
    // (plain: the catalog question for exponent-rules counts the x's being multiplied, and here x is the exponent)
    wrong: [{ en: o1, tag: 'exponent-rules', plain: true }, { en: o2, tag: 'exponent-rules', plain: true }, { en: o3, tag: 'exponent-rules', plain: true }],
    // checked at x = 4: the key has the same value as the expression, each other option does not
    proof: [{ text: 'Simplify ' + n(b) + '^(4 + ' + k + ')', complete: [n(Math.pow(b, 4 + k))], ok: [at(key)], wrong: [at(o1), at(o2), at(o3)] }] });
} });

const PARTS = [
  { en: (N, a, b) => 'A print shop charges ' + n(a) + 'n + ' + n(b) + ' dollars for n shirts. What does ' + n(b) + ' stand for?', es: (N, a, b) => 'Una imprenta cobra ' + n(a) + 'n + ' + n(b) + ' dólares por n camisetas. ¿Qué representa ' + n(b) + '?',
    start: ['a fee paid one time', 'una cuota que se paga una vez'], rate: ['the cost of each shirt', 'el costo de cada camiseta'], input: ['the number of shirts', 'el número de camisetas'], output: ['the total cost of the order', 'el costo total del pedido'] },
  { en: (N, a, b) => 'A taxi ride of m miles costs ' + n(a) + 'm + ' + n(b) + ' dollars. What does ' + n(b) + ' stand for?', es: (N, a, b) => 'Un viaje en taxi de m millas cuesta ' + n(a) + 'm + ' + n(b) + ' dólares. ¿Qué representa ' + n(b) + '?',
    start: ['a charge added once to every ride', 'un cargo que se suma una vez a cada viaje'], rate: ['the cost of each mile', 'el costo de cada milla'], input: ['the number of miles', 'el número de millas'], output: ['the total cost of the ride', 'el costo total del viaje'] },
  { en: (N, a, b) => 'A pool holds ' + n(a) + 't + ' + n(b) + ' gallons after a hose runs for t minutes. What does ' + n(b) + ' stand for?', es: (N, a, b) => 'Una piscina tiene ' + n(a) + 't + ' + n(b) + ' galones después de t minutos con la manguera abierta. ¿Qué representa ' + n(b) + '?',
    start: ['the gallons in the pool at the start', 'los galones en la piscina al inicio'], rate: ['the gallons added each minute', 'los galones que entran cada minuto'], input: ['the number of minutes', 'el número de minutos'], output: ['the gallons in the pool at the end', 'los galones en la piscina al final'] }
];
add({ id: 'interpret-expression', part: 1, skills: ['expr-interpret-context'], count: 3, make(r) {
  const S = pick(r, PARTS), a = nz(r, 3, 12), b = 5 * nz(r, 3, 12);
  if (a === b) return null;
  return ask(r, { stem: S.en('', a, b), stemEs: S.es('', a, b), skill: 'expr-interpret-context', key: { en: S.start[0], es: S.start[1] },
    wrong: [{ en: S.rate[0], es: S.rate[1], tag: 'rate-start-swap' }, { en: S.input[0], es: S.input[1], tag: 'input-output-swap' }, { en: S.output[0], es: S.output[1], tag: 'input-output-swap' }] });
} });

// ---------------------------------------------------------------- lines and models (A category)
add({ id: 'point-on-line', part: 1, skills: ['linf-point-on-line'], count: 3, make(r) {
  const m = nz(r, -4, 4, [1, -1]), b = nz(r, -7, 7), x = nz(r, 1, 5), y = m * x + b, e = 'y = ' + lin(m, 'x', b);
  if (x === y || y === 0 || m * x === 0 || -m * x + b === y || m * -x + b === -y) return null;
  return ask(r, { stem: 'Which point lies on the line ' + e + '?', stemEs: '¿Qué punto está en la recta ' + e + '?', skill: 'linf-point-on-line', key: { en: pt(x, y) },
    wrong: [{ en: pt(y, x), tag: 'coordinates-swapped' }, { en: pt(x, m * x - b), tag: 'sign-slip' }, { en: pt(-x, -y), tag: 'sign-slip' }],
    proof: { text: 'Graph ' + e + '.', ok: [pt(x, y)], wrong: [pt(y, x), pt(x, m * x - b), pt(-x, -y)] } });
} });

add({ id: 'write-line', part: 1, skills: ['linf-write-equation'], count: 3, make(r) {
  const m = nz(r, -4, 5, [1, -1]), x = nz(r, 1, 5), y = nz(r, -8, 9), b = y - m * x;
  if (b === 0 || b === m || y + m * x === b || m === -m) return null;
  const key = 'y = ' + lin(m, 'x', b), o1 = 'y = ' + lin(m, 'x', y + m * x), o2 = 'y = ' + lin(b, 'x', m), o3 = 'y = ' + lin(-m, 'x', b);
  return ask(r, { stem: 'A line has slope ' + n(m) + ' and passes through ' + pt(x, y) + '. Which equation is the line?', stemEs: 'Una recta tiene pendiente ' + n(m) + ' y pasa por ' + pt(x, y) + '. ¿Qué ecuación es la recta?', skill: 'linf-write-equation', key: { en: key },
    wrong: [{ en: o1, tag: 'move-term-sign' }, { en: o2, tag: 'rate-start-swap' }, { en: o3, tag: 'sign-slip' }],
    proof: [{ text: 'Write an equation: ' + key, complete: [key], wrong: [o1, o2, o3] }, { text: 'Solve ' + n(y) + ' = ' + n(m) + '(' + n(x) + ') + b', complete: ['b = ' + n(b)], wrong: [['b = ' + n(y + m * x), 'move-term-sign']] }] });
} });

const MODELS = [
  { en: (a, b) => 'A tank holds ' + a + ' liters and gains ' + b + ' liters each minute. Which function gives the liters, y, after x minutes?', es: (a, b) => 'Un tanque tiene ' + a + ' litros y gana ' + b + ' litros cada minuto. ¿Qué función da los litros, y, después de x minutos?' },
  { en: (a, b) => 'A phone plan costs $' + a + ' to start and $' + b + ' each month. Which function gives the total cost, y, after x months?', es: (a, b) => 'Un plan de teléfono cuesta $' + a + ' al empezar y $' + b + ' cada mes. ¿Qué función da el costo total, y, después de x meses?' },
  { en: (a, b) => 'A tree is ' + a + ' inches tall and grows ' + b + ' inches each year. Which function gives its height, y, after x years?', es: (a, b) => 'Un árbol mide ' + a + ' pulgadas y crece ' + b + ' pulgadas cada año. ¿Qué función da su altura, y, después de x años?' }
];
add({ id: 'linear-model', part: 1, skills: ['linf-model'], count: 3, make(r) {
  const S = pick(r, MODELS), b = nz(r, 2, 9), a = 5 * nz(r, 4, 16), T = a + b * 6;
  if (a === b) return null;
  const key = 'y = ' + a + ' + ' + b + 'x', o1 = 'y = ' + b + ' + ' + a + 'x', o2 = 'y = ' + a + '(' + b + ')^x', o3 = 'y = ' + a + ' ' + M + ' ' + b + 'x', h = (t) => t.replace('y = ', '').replace(/x/g, 'h') + ' = ' + T;
  return ask(r, { stem: S.en(a, b), stemEs: S.es(a, b), skill: 'linf-model', key: { en: key },
    wrong: [{ en: o1, tag: 'rate-start-swap' }, { en: o2, tag: 'add-vs-multiply' }, { en: o3, tag: 'setup-wrong-operation' }],
    proof: { text: h(key), word: true, ok: [h(key)], wrong: [[h(o1), 'rate-start-swap'], [h(o2), 'add-vs-multiply'], [h(o3), 'setup-wrong-operation']] } });
} });

add({ id: 'exp-solve-table', part: 1, skills: ['exp-solve-table-graph'], count: 3, make(r) {
  const b = pick(r, [2, 3]), a = b * pick(r, [2, 4, 5, 6, 10]), d = nz(r, 3, 5), T = a * Math.pow(b, d), what = pick(r, [['bacteria', 'bacterias', 'hours', 'horas', 'cuántas'], ['fish', 'peces', 'months', 'meses', 'cuántos'], ['followers', 'seguidores', 'weeks', 'semanas', 'cuántas']]);
  const o1 = T / (a * b), o2 = (T - a) / b, o3 = Math.pow(b, d);   // a·b·t = T; a + b·t = T; the value of b^t, not t
  if (new Set([d, o1, o2, o3]).size < 4) return null;
  return ask(r, { stem: 'The number of ' + what[0] + ' after t ' + what[2] + ' is ' + a + '(' + b + ')^t. After how many ' + what[2] + ' are there ' + T + ' ' + what[0] + '?', stemEs: 'El número de ' + what[1] + ' después de t ' + what[3] + ' es ' + a + '(' + b + ')^t. ¿Después de ' + what[4] + ' ' + what[3] + ' hay ' + T + ' ' + what[1] + '?',
    skill: 'exp-solve-table-graph', key: { en: n(d) },
    wrong: [{ en: n(o1), tag: 'exponent-rules', plain: true }, { en: n(o2), tag: 'add-vs-multiply' }, { en: n(o3), tag: 'input-output-swap' }],   // plain: there is no x to write out
    proof: { text: 'Solve ' + a + '(' + b + ')^t = ' + T, complete: ['t = ' + n(d)], wrong: ['t = ' + n(o1), 't = ' + n(o2), 't = ' + n(o3)] } });
} });
