/*
 * Regents practice templates: Functions (the F category), Part I multiple choice. See scripts/regents-templates.js
 * for the template shape. Original items only.
 */
'use strict';
const { M, ri, pick, nz, gcd, n, fr, sup, pw, sum, lin, quad, fac, xs, pt, shuffle, cap, w, wEs, esMath, ask, NAMES, add } = require('./regents-templates.js').helpers;
const set = (pairs) => '{' + pairs.map(([x, y]) => pt(x, y)).join(', ') + '}';

// ---------------------------------------------------------------- what a function is, and its notation
add({ id: 'is-function', part: 1, skills: ['func-is-function'], count: 3, make(r) {
  // the key: every input once (one output used twice, to tempt); each other option: every output different, one input twice
  const xs4 = shuffle(r, [-3, -1, 0, 2, 4, 5, 7, 8]).slice(0, 4), ys = shuffle(r, [1, 2, 3, 5, 6, 9]);
  const key = [[xs4[0], ys[0]], [xs4[1], ys[1]], [xs4[2], ys[0]], [xs4[3], ys[2]]];
  const bad = (seedXs) => { const x = shuffle(r, seedXs).slice(0, 3), y = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4); return [[x[0], y[0]], [x[1], y[1]], [x[0], y[2]], [x[2], y[3]]]; };
  const B = [bad([-4, -2, 1, 3, 6]), bad([-5, 0, 2, 4, 9]), bad([-1, 1, 5, 7, 8])];
  const q = (s) => 'Is this relation a function? ' + set(s);
  return ask(r, { stem: 'Which relation is a function?', stemEs: '¿Qué relación es una función?', skill: 'func-is-function', key: { en: set(key) },
    wrong: B.map((b) => ({ en: set(b), tag: 'input-output-swap' })),
    proof: [{ text: q(key), complete: ['a function'] }].concat(B.map((b) => ({ text: q(b), complete: ['not a function'] }))) });
} });

add({ id: 'evaluate-function', part: 1, skills: ['func-evaluate'], count: 3, make(r) {
  const b = nz(r, 2, 6), c = nz(r, -9, 9), k = nz(r, 2, 5), f = quad(1, b, c), v = k * k - b * k + c;
  const text = 'f(x) = ' + f + '. Find f(' + n(-k) + ').';
  return { text, story: 'If f(x) = ' + f + ', what is f(' + n(-k) + ')?', storyEs: 'Si f(x) = ' + f + ', ¿cuánto es f(' + n(-k) + ')?', right: { text: n(v) },
    wrong: [w(n(-k * k - b * k + c), 'negative-square'), w(n(k * k + b * k + c), 'sign-slip'), w(n(-k * k + b * k + c), ['sign-slip', 'negative-square']), w(n(k * k - b * k - c), 'sign-slip')] };
} });

const NOTATION = [
  { fn: 'h', en: (a, b) => 'The function h(t) gives the height of a plant, in centimeters, t weeks after it is planted. What does h(' + a + ') = ' + b + ' mean?', es: (a, b) => 'La función h(t) da la altura de una planta, en centímetros, t semanas después de plantarla. ¿Qué significa h(' + a + ') = ' + b + '?',
    key: (a, b) => ['after ' + a + ' weeks, the plant is ' + b + ' centimeters tall', 'después de ' + a + ' semanas, la planta mide ' + b + ' centímetros'],
    swap: (a, b) => ['after ' + b + ' weeks, the plant is ' + a + ' centimeters tall', 'después de ' + b + ' semanas, la planta mide ' + a + ' centímetros'],
    rate: (a, b) => ['the plant grows ' + b + ' centimeters every week', 'la planta crece ' + b + ' centímetros cada semana'],
    swap2: (a, b) => ['the plant needs ' + b + ' weeks to grow ' + a + ' centimeters', 'la planta necesita ' + b + ' semanas para crecer ' + a + ' centímetros'] },
  { fn: 'c', en: (a, b) => 'The function c(n) gives the cost, in dollars, of n tickets to a show. What does c(' + a + ') = ' + b + ' mean?', es: (a, b) => 'La función c(n) da el costo, en dólares, de n boletos para una función. ¿Qué significa c(' + a + ') = ' + b + '?',
    key: (a, b) => [a + ' tickets cost ' + b + ' dollars', a + ' boletos cuestan ' + b + ' dólares'],
    swap: (a, b) => [b + ' tickets cost ' + a + ' dollars', b + ' boletos cuestan ' + a + ' dólares'],
    rate: (a, b) => ['each ticket costs ' + b + ' dollars', 'cada boleto cuesta ' + b + ' dólares'],
    swap2: (a, b) => ['with ' + a + ' dollars you can buy ' + b + ' tickets', 'con ' + a + ' dólares puedes comprar ' + b + ' boletos'] },
  { fn: 'd', en: (a, b) => 'The function d(t) gives the miles a bus has gone t hours after it leaves. What does d(' + a + ') = ' + b + ' mean?', es: (a, b) => 'La función d(t) da las millas que un autobús ha recorrido t horas después de salir. ¿Qué significa d(' + a + ') = ' + b + '?',
    key: (a, b) => ['after ' + a + ' hours, the bus has gone ' + b + ' miles', 'después de ' + a + ' horas, el autobús ha recorrido ' + b + ' millas'],
    swap: (a, b) => ['after ' + b + ' hours, the bus has gone ' + a + ' miles', 'después de ' + b + ' horas, el autobús ha recorrido ' + a + ' millas'],
    rate: (a, b) => ['the bus goes ' + b + ' miles every hour', 'el autobús recorre ' + b + ' millas cada hora'],
    swap2: (a, b) => ['the bus needs ' + b + ' hours to go ' + a + ' miles', 'el autobús necesita ' + b + ' horas para recorrer ' + a + ' millas'] }
];
add({ id: 'interpret-notation', part: 1, skills: ['func-interpret-notation'], count: 3, make(r) {
  const S = pick(r, NOTATION), a = nz(r, 3, 9), b = a * nz(r, 4, 12) + nz(r, 1, 3);
  const o = (f, tag) => { const t = f(a, b); return { en: t[0], es: t[1], tag }; };
  return ask(r, { stem: S.en(a, b), stemEs: S.es(a, b), skill: 'func-interpret-notation', key: { en: S.key(a, b)[0], es: S.key(a, b)[1] },
    wrong: [o(S.swap, 'input-output-swap'), o(S.rate, 'rate-start-swap'), o(S.swap2, 'input-output-swap')] });
} });

add({ id: 'domain-range', part: 1, skills: ['func-domain-range'], count: 3, make(r) {
  const x1 = nz(r, -7, -1), x2 = nz(r, 2, 8), y1 = nz(r, -6, 6), y2 = nz(r, -6, 6, [y1]), lo = Math.min(y1, y2), hi = Math.max(y1, y2), askRange = r() < 0.5;
  if (lo === x1 || hi === x2 || lo === hi) return null;
  const seg = 'The graph of f is the segment from ' + pt(x1, y1) + ' to ' + pt(x2, y2) + ', with closed dots at both ends.', segEs = 'La gráfica de f es el segmento de ' + pt(x1, y1) + ' a ' + pt(x2, y2) + ', con puntos cerrados en los dos extremos.';
  const iv = (a, b, v, s) => n(a) + ' ' + s + ' ' + v + ' ' + s + ' ' + n(b), word = askRange ? 'range' : 'domain';
  const key = askRange ? iv(lo, hi, 'y', '≤') : iv(x1, x2, 'x', '≤'), swap = askRange ? iv(x1, x2, 'y', '≤') : iv(lo, hi, 'x', '≤'), open = askRange ? iv(lo, hi, 'y', '<') : iv(x1, x2, 'x', '<'), swapOpen = askRange ? iv(x1, x2, 'y', '<') : iv(lo, hi, 'x', '<');
  return ask(r, { stem: seg + ' What is the ' + word + ' of f?', stemEs: segEs + ' ¿Cuál es el ' + (askRange ? 'rango' : 'dominio') + ' de f?', skill: 'func-domain-range', key: { en: key },
    wrong: [{ en: swap, tag: 'input-output-swap' }, { en: open, tag: 'inequality-endpoint' }, { en: swapOpen, tag: 'input-output-swap' }],
    proof: { text: seg + ' State the domain and range.', ok: [word + ': ' + key], wrong: [[word + ': ' + swap, 'input-output-swap'], [word + ': ' + open, 'inequality-endpoint'], word + ': ' + swapOpen] } });
} });

const DOMAINS = [
  { en: (k, p) => 'A bus has ' + k + ' seats and each rider pays $' + p + '. The function c(n) gives the money collected from n riders. Which domain makes sense for c?', es: (k, p) => 'Un autobús tiene ' + k + ' asientos y cada pasajero paga $' + p + '. La función c(n) da el dinero que se junta con n pasajeros. ¿Qué dominio tiene sentido para c?' },
  { en: (k, p) => 'A box holds ' + k + ' candles that sell for $' + p + ' each. The function s(n) gives the sales from n candles of one box. Which domain makes sense for s?', es: (k, p) => 'Una caja trae ' + k + ' velas que se venden a $' + p + ' cada una. La función s(n) da las ventas de n velas de una caja. ¿Qué dominio tiene sentido para s?' },
  { en: (k, p) => 'A class has ' + k + ' students and each one who goes on a trip pays $' + p + '. The function t(n) gives the money from n students. Which domain makes sense for t?', es: (k, p) => 'Una clase tiene ' + k + ' estudiantes y cada uno que va a un paseo paga $' + p + '. La función t(n) da el dinero de n estudiantes. ¿Qué dominio tiene sentido para t?' }
];
add({ id: 'domain-context', part: 1, skills: ['func-domain-context'], count: 3, make(r) {
  const S = pick(r, DOMAINS), k = 5 * nz(r, 4, 12), p = nz(r, 2, 9);
  return ask(r, { stem: S.en(k, p), stemEs: S.es(k, p), skill: 'func-domain-context', key: { en: 'the whole numbers from 0 to ' + k, es: 'los números enteros de 0 a ' + k },
    wrong: [{ en: 'all the numbers from 0 to ' + k, es: 'todos los números de 0 a ' + k, tag: 'non-viable-answer' }, { en: 'the whole numbers from ' + n(-k) + ' to ' + k, es: 'los números enteros de ' + n(-k) + ' a ' + k, tag: 'non-viable-answer' },
      { en: 'the whole numbers from 0 to ' + k * p, es: 'los números enteros de 0 a ' + k * p, tag: 'input-output-swap' }] });
} });

// ---------------------------------------------------------------- reading a graph that is told in words
add({ id: 'intercepts-read', part: 1, skills: ['func-intercepts-sign'], count: 3, make(r) {
  const m = nz(r, -4, 4, [1, -1]), k = nz(r, -6, 6), b = -m * k, e = 'y = ' + lin(m, 'x', b), wantX = r() < 0.5;
  if (k === b || Math.abs(k) === Math.abs(b)) return null;
  // x-intercept (k, 0); y-intercept (0, b)
  const key = wantX ? pt(k, 0) : pt(0, b), swap = wantX ? pt(0, k) : pt(b, 0), other = wantX ? pt(0, b) : pt(k, 0), sign = wantX ? pt(-k, 0) : pt(0, -b), lab = wantX ? 'x-intercept: ' : 'y-intercept: ';
  return ask(r, { stem: 'What is the ' + (wantX ? 'x' : 'y') + '-intercept of the graph of ' + e + '?', stemEs: '¿Cuál es el intercepto con el eje ' + (wantX ? 'x' : 'y') + ' de la gráfica de ' + e + '?', skill: 'func-intercepts-sign', key: { en: key },
    wrong: [{ en: swap, tag: 'intercept-axis-swap' }, { en: other, tag: 'intercept-axis-swap' }, { en: sign, tag: 'sign-slip' }],
    proof: { text: 'The graph of f is the line ' + e + '. Find the x-intercept and the y-intercept.', ok: [lab + key], wrong: [[lab + swap, 'intercept-axis-swap'], lab + other, lab + sign] } });
} });

add({ id: 'increasing-interval', part: 1, skills: ['func-increase-decrease'], count: 3, make(r) {
  const h = nz(r, -6, 6), k = nz(r, -7, 7, [h, -h]), up = r() < 0.5, dec = r() < 0.5;
  // an upward parabola decreases left of its vertex; a downward one increases there
  const e = 'y = ' + (up ? '' : M) + '(' + lin(1, 'x', -h) + ')² ' + (k < 0 ? M + ' ' + n(-k) : '+ ' + n(k)), left = up === dec, s = left ? '<' : '>', word = dec ? 'decreasing' : 'increasing';
  const key = 'x ' + s + ' ' + n(h);
  return ask(r, { stem: 'The graph of f is the parabola ' + e + '. Where is f ' + word + '?', stemEs: 'La gráfica de f es la parábola ' + e + '. ¿Dónde es f ' + (dec ? 'decreciente' : 'creciente') + '?', skill: 'func-increase-decrease', key: { en: key },
    wrong: [{ en: 'x ' + s + ' ' + n(k), tag: 'interval-uses-y' }, { en: 'x ' + s + ' ' + n(-h), tag: 'vertex-sign' }, { en: 'y ' + s + ' ' + n(k), tag: 'interval-uses-y' }],
    proof: { text: 'The graph of f is the parabola ' + e + '. Where is f ' + word + '?', complete: [key], wrong: [['x ' + s + ' ' + n(k), 'interval-uses-y'], 'x ' + s + ' ' + n(-h), ['y ' + s + ' ' + n(k), 'interval-uses-y']] } });
} });

add({ id: 'avg-rate', part: 1, skills: ['func-avg-rate'], count: 3, make(r) {
  const a = nz(r, 0, 4), d = nz(r, 2, 5), b = a + d, m = nz(r, -6, 7, [1, -1]), fa = nz(r, -9, 12), fb = fa + m * d;
  if (fb === fa || m * d === m || fb - fa === d) return null;
  const sub = (p, q) => n(p) + ' ' + M + ' ' + (q < 0 ? '(' + n(q) + ')' : n(q)), text = 'Simplify (' + sub(fb, fa) + ')/(' + sub(b, a) + ')';
  return { text, story: 'A function has f(' + a + ') = ' + n(fa) + ' and f(' + b + ') = ' + n(fb) + '. What is its average rate of change from x = ' + a + ' to x = ' + b + '?', storyEs: 'Una función tiene f(' + a + ') = ' + n(fa) + ' y f(' + b + ') = ' + n(fb) + '. ¿Cuál es su tasa de cambio promedio de x = ' + a + ' a x = ' + b + '?',
    right: { text: n(m) },
    wrong: [w(fr(d, fb - fa), 'slope-flipped'), w(n(fb - fa), 'rate-ignores-x-step'), w(n(-m), 'sign-slip')] };
} });

add({ id: 'compare-functions', part: 1, skills: ['func-compare'], count: 3, make(r) {
  const mg = nz(r, 2, 5), step = 2, m = mg * step, bf = 5 * nz(r, 1, 5), bg = bf + 5 * nz(r, 1, 4);
  // f(x) = m·x + bf; g in a table with x going up by 2: slope mg (less than m), and each row adds m, the same as f's slope
  const tbl = 'x: 0, 2, 4; g(x): ' + [0, 1, 2].map((i) => n(bg + i * mg * step)).join(', '), intro = 'f(x) = ' + lin(m, 'x', bf) + ', and the table shows g: ' + tbl + '.';
  return ask(r, { stem: 'The function f is f(x) = ' + lin(m, 'x', bf) + '. A table for the linear function g shows ' + tbl + '. Which statement is true?', stemEs: 'La función f es f(x) = ' + lin(m, 'x', bf) + '. Una tabla de la función lineal g muestra ' + tbl + '. ¿Qué afirmación es verdadera?', skill: 'func-compare',
    key: { en: 'f has the greater rate of change', es: 'f tiene la mayor tasa de cambio' },
    wrong: [{ en: 'g has the greater rate of change', es: 'g tiene la mayor tasa de cambio', tag: 'compare-wrong-feature' }, { en: 'f and g have the same rate of change', es: 'f y g tienen la misma tasa de cambio', tag: 'rate-ignores-x-step' },
      { en: 'f has the greater y-intercept', es: 'f tiene el mayor intercepto con el eje y', tag: 'compare-wrong-feature' }],
    proof: [{ text: intro + ' Which function has the greater rate of change?', complete: ['f'], wrong: [['g', 'compare-wrong-feature']] }, { text: intro + ' Which function has the greater y-intercept?', complete: ['g'], wrong: ['f'] }] });
} });

add({ id: 'abs-vertex', part: 1, skills: ['func-graph-abs-sqrt'], count: 3, make(r) {
  const h = nz(r, -7, 7), k = nz(r, -7, 7, [h, -h]), e = 'y = |' + lin(1, 'x', -h) + '| ' + (k < 0 ? M + ' ' + n(-k) : '+ ' + n(k));
  return ask(r, { stem: 'What is the vertex of the graph of ' + e + '?', stemEs: '¿Cuál es el vértice de la gráfica de ' + e + '?', skill: 'func-graph-abs-sqrt', key: { en: pt(h, k) },
    wrong: [{ en: pt(-h, k), tag: 'shift-direction' }, { en: pt(h, -k), tag: 'sign-slip' }, { en: pt(k, h), tag: 'coordinates-swapped' }],
    proof: { text: 'Graph ' + e + '.', ok: ['vertex ' + pt(h, k)], wrong: [['vertex ' + pt(-h, k), 'shift-direction'], ['vertex ' + pt(h, -k), 'sign-slip'], 'vertex ' + pt(k, h)] } });
} });

add({ id: 'piecewise-evaluate', part: 1, skills: ['func-piecewise'], count: 3, make(r) {
  const c = nz(r, 1, 5), a1 = nz(r, 2, 5), b1 = nz(r, 1, 6), a2 = nz(r, 2, 6, [a1]), b2 = nz(r, 1, 9), v1 = a1 * c + b1, v2 = a2 * c - b2;
  if (new Set([v2, v1, a2 * c + b2, a2 * (c - b2)]).size < 4) return null;
  const p1 = lin(a1, 'x', b1), p2 = lin(a2, 'x', -b2), def = 'f(x) = ' + p1 + ' for x < ' + c + ' and f(x) = ' + p2 + ' for x ≥ ' + c;
  return ask(r, { stem: 'A function is ' + def + '. What is f(' + c + ')?', stemEs: 'Una función es ' + def.replace(/ for /g, ' para ').replace(' and ', ' y ') + '. ¿Cuánto es f(' + c + ')?', skill: 'func-piecewise', key: { en: n(v2) },
    wrong: [{ en: n(v1), tag: 'inequality-endpoint' }, { en: n(a2 * c + b2), tag: 'sign-slip' }, { en: n(a2 * (c - b2)), tag: 'order-of-operations' }],
    proof: [{ text: 'Evaluate ' + p2 + ' for x = ' + c, complete: [n(v2)], wrong: [[n(a2 * c + b2), 'sign-slip'], n(a2 * (c - b2))] },
      { text: 'Graph ' + def + '.', ok: ['closed dot at ' + pt(c, v2)], wrong: [['closed dot at ' + pt(c, v1), 'inequality-endpoint']] }] });
} });

add({ id: 'piecewise-dots', part: 1, skills: ['func-piecewise-graph'], count: 3, make(r) {
  const c = nz(r, 1, 4), a1 = nz(r, 1, 3), b1 = nz(r, 1, 5), a2 = -nz(r, 1, 3), b2 = nz(r, 1, 9), v1 = a1 * c + b1, v2 = a2 * c + b2, firstClosed = r() < 0.5;
  if (v1 === v2) return null;
  const def = 'f(x) = ' + lin(a1, 'x', b1) + ' for x ' + (firstClosed ? '≤' : '<') + ' ' + c + ' and f(x) = ' + lin(a2, 'x', b2) + ' for x ' + (firstClosed ? '>' : '≥') + ' ' + c, P1 = pt(c, v1), P2 = pt(c, v2);
  const d = (c1, c2) => ({ en: (c1 ? 'a closed' : 'an open') + ' dot at ' + P1 + ' and ' + (c2 ? 'a closed' : 'an open') + ' dot at ' + P2, es: 'un punto ' + (c1 ? 'cerrado' : 'abierto') + ' en ' + P1 + ' y un punto ' + (c2 ? 'cerrado' : 'abierto') + ' en ' + P2 });
  const dot = (cl, P) => (cl ? 'closed' : 'open') + ' dot at ' + P;
  return ask(r, { stem: 'A function is ' + def + '. Which dots does its graph have at x = ' + c + '?', stemEs: 'Una función es ' + def.replace(/ for /g, ' para ').replace(' and ', ' y ') + '. ¿Qué puntos tiene su gráfica en x = ' + c + '?', skill: 'func-piecewise-graph', key: d(firstClosed, !firstClosed),
    wrong: [Object.assign({ tag: 'inequality-endpoint' }, d(!firstClosed, firstClosed)), Object.assign({ tag: 'inequality-endpoint' }, d(true, true)), Object.assign({ tag: 'inequality-endpoint' }, d(false, false))],
    proof: { text: 'Graph ' + def + '.', ok: [dot(firstClosed, P1), dot(!firstClosed, P2)], wrong: [[dot(!firstClosed, P1), 'inequality-endpoint'], [dot(firstClosed, P2), 'inequality-endpoint']] } });
} });

// ---------------------------------------------------------------- building new functions from old ones
add({ id: 'transform-vertical', part: 1, skills: ['func-transform-vertical'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, -8, 8), k = nz(r, -9, 9, [b, -b]), f = lin(a, 'x', b), gdef = 'g(x) = f(x) ' + (k < 0 ? M + ' ' + n(-k) : '+ ' + n(k));
  const G = (t) => 'g(x) = ' + t, key = G(lin(a, 'x', b + k)), o1 = G(lin(a, 'x', b - k)), o2 = G(lin(a + k, 'x', b)), o3 = G(lin(a, 'x', a * k + b));
  if (a + k === 0 || new Set([key, o1, o2, o3]).size < 4) return null;
  return ask(r, { stem: 'If f(x) = ' + f + ' and ' + gdef + ', which is g(x)?', stemEs: 'Si f(x) = ' + f + ' y ' + gdef + ', ¿cuál es g(x)?', skill: 'func-transform-vertical', key: { en: key },
    wrong: [{ en: o1, tag: 'sign-slip' }, { en: o2, tag: 'combine-unlike' }, { en: o3, tag: 'input-output-swap' }],
    proof: { text: 'f(x) = ' + f + ' and ' + gdef + '. Write g(x).', complete: [key], wrong: [[o1, 'sign-slip'], o2, o3] } });
} });

add({ id: 'transform-horizontal', part: 1, skills: ['func-transform-horizontal'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, -8, 8), k = nz(r, -6, 6), f = lin(a, 'x', b), inner = lin(1, 'x', k), G = (t) => 'g(x) = ' + t;
  return { text: 'f(x) = ' + f + ' and g(x) = f(' + inner + '). Write g(x).', story: 'If f(x) = ' + f + ' and g(x) = f(' + inner + '), which is g(x)?', storyEs: 'Si f(x) = ' + f + ' y g(x) = f(' + inner + '), ¿cuál es g(x)?',
    right: { text: G(lin(a, 'x', a * k + b)) },
    wrong: [w(G(lin(a, 'x', -a * k + b)), 'shift-direction'), w(G(lin(a, 'x', k + b)), 'distribute-partial'), w(G(lin(a, 'x', a * k - b)), 'sign-slip'), w(G(lin(a * k, 'x', b)), 'distribute-partial'), w(G(lin(a, 'x', b)), ['shift-direction', 'one-side-only', 'distribute-partial']), w(G(lin(-a, 'x', a * k + b)), 'sign-slip')] };
} });

add({ id: 'transform-stretch', part: 1, skills: ['func-transform-stretch'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, -8, 8), k = nz(r, 2, 5), f = lin(a, 'x', b), G = (t) => 'g(x) = ' + t;
  const key = G(lin(k * a, 'x', k * b)), o1 = G(lin(k * a, 'x', b)), o2 = G(lin(a, 'x', k * b)), o3 = G(lin(a + k, 'x', b + k));
  return ask(r, { stem: 'If f(x) = ' + f + ' and g(x) = ' + k + 'f(x), which is g(x)?', stemEs: 'Si f(x) = ' + f + ' y g(x) = ' + k + 'f(x), ¿cuál es g(x)?', skill: 'func-transform-stretch', key: { en: key },
    wrong: [{ en: o1, tag: 'distribute-partial' }, { en: o2, tag: 'distribute-partial' }, { en: o3, tag: 'setup-wrong-operation', plain: true }],   // plain: no story here goes "up or down"
    proof: { text: 'f(x) = ' + f + ' and g(x) = ' + k + 'f(x). Write g(x).', complete: [key], wrong: [[o1, 'distribute-partial'], o2, o3] } });
} });

// ---------------------------------------------------------------- lines
add({ id: 'slope-two-points', part: 1, skills: ['linf-slope-points'], count: 3, make(r) {
  const x1 = nz(r, -5, 4), d = nz(r, 2, 5), x2 = x1 + d, m = nz(r, -5, 6, [1, -1]), y1 = nz(r, -8, 8), y2 = y1 + m * d;
  if (y2 === y1 || m * d === d) return null;
  const sub = (p, q) => n(p) + ' ' + M + ' ' + (q < 0 ? '(' + n(q) + ')' : n(q));
  return { text: 'Simplify (' + sub(y2, y1) + ')/(' + sub(x2, x1) + ')', story: 'What is the slope of the line through ' + pt(x1, y1) + ' and ' + pt(x2, y2) + '?', storyEs: '¿Cuál es la pendiente de la recta que pasa por ' + pt(x1, y1) + ' y ' + pt(x2, y2) + '?',
    right: { text: n(m) }, wrong: [w(fr(d, y2 - y1), 'slope-flipped'), w(n(y2 - y1), 'rate-ignores-x-step'), w(n(-m), 'sign-slip')] };
} });

add({ id: 'slope-from-graph', part: 1, skills: ['linf-slope-graph'], count: 3, make(r) {
  const d = nz(r, 2, 5), m = nz(r, -4, 5, [1, -1]), b = nz(r, -6, 8), y2 = b + m * d;
  const text = 'The graph shows the line through ' + pt(0, b) + ' and ' + pt(d, y2) + '. What is its slope?';
  return ask(r, { stem: 'A line on a graph crosses the y-axis at ' + pt(0, b) + ' and passes through ' + pt(d, y2) + '. What is its slope?', stemEs: 'Una recta en una gráfica cruza el eje y en ' + pt(0, b) + ' y pasa por ' + pt(d, y2) + '. ¿Cuál es su pendiente?', skill: 'linf-slope-graph', key: { en: n(m) },
    wrong: [{ en: fr(d, m * d), tag: 'slope-flipped' }, { en: n(-m), tag: 'sign-slip' }, { en: n(m * d), tag: 'rate-ignores-x-step' }],
    proof: { text, complete: [n(m)], wrong: [[fr(d, m * d), 'slope-flipped'], [n(-m), 'sign-slip'], n(m * d)] } });
} });

add({ id: 'graph-line-points', part: 1, skills: ['linf-graph-slope-intercept'], count: 3, make(r) {
  const m = nz(r, -4, 4, [1, -1]), b = nz(r, -6, 6), e = 'y = ' + lin(m, 'x', b), two = (p, q) => p + ' and ' + q;
  const key = two(pt(0, b), pt(1, m + b)), o1 = two(pt(0, -b), pt(1, m - b)), o2 = two(pt(b, 0), pt(m + b, 1)), o3 = two(pt(0, b), pt(m, b + 1));
  return ask(r, { stem: 'Which two points are both on the graph of ' + e + '?', stemEs: '¿Qué dos puntos están en la gráfica de ' + e + '?', skill: 'linf-graph-slope-intercept', key: { en: key },
    wrong: [{ en: o1, tag: 'sign-slip' }, { en: o2, tag: 'coordinates-swapped' }, { en: o3, tag: 'slope-flipped' }],
    proof: { text: 'Graph ' + e + '.', complete: [pt(0, b) + ', ' + pt(1, m + b)], wrong: [pt(0, -b) + ', ' + pt(1, m - b), [pt(b, 0) + ', ' + pt(m + b, 1), 'coordinates-swapped'], [pt(0, b) + ', ' + pt(m, b + 1), 'slope-flipped']] } });
} });

add({ id: 'horizontal-vertical', part: 1, skills: ['linf-horizontal-vertical'], count: 3, make(r) {
  const a = nz(r, -8, 8), b = nz(r, -8, 8, [a, -a]), horiz = r() < 0.5;
  const key = horiz ? 'y = ' + n(b) : 'x = ' + n(a), o1 = horiz ? 'y = ' + n(a) : 'x = ' + n(b), o2 = horiz ? 'x = ' + n(b) : 'y = ' + n(a), o3 = horiz ? 'x = ' + n(a) : 'y = ' + n(b);
  // o1: the other coordinate used; o2: both mixed up; o3: the line that runs the other way through the same point
  return ask(r, { stem: 'Which equation is the ' + (horiz ? 'horizontal' : 'vertical') + ' line through ' + pt(a, b) + '?', stemEs: '¿Qué ecuación es la recta ' + (horiz ? 'horizontal' : 'vertical') + ' que pasa por ' + pt(a, b) + '?', skill: 'linf-horizontal-vertical', key: { en: key },
    wrong: [{ en: o1, tag: 'coordinates-swapped' }, { en: o2, tag: 'coordinates-swapped' }, { en: o3, tag: 'coordinates-swapped' }],
    proof: [{ text: 'Graph ' + key + '.', ok: [pt(a, b), horiz ? pt(a + 1, b) : pt(a, b + 1)] }, { text: 'Graph ' + o1 + '.', wrong: [pt(a, b)] }, { text: 'Graph ' + o2 + '.', wrong: [pt(a, b)] }, { text: 'Graph ' + o3 + '.', wrong: [horiz ? pt(a + 1, b) : pt(a, b + 1)] }] });
} });

add({ id: 'graph-intercepts', part: 1, skills: ['linf-graph-intercepts'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = nz(r, 2, 7, [a]), k = nz(r, 1, 4), c = a * b * k, e = n(a) + 'x + ' + n(b) + 'y = ' + n(c), wantX = r() < 0.5, xi = c / a, yi = c / b;
  const key = wantX ? pt(xi, 0) : pt(0, yi), o1 = wantX ? pt(0, xi) : pt(yi, 0), o2 = wantX ? pt(yi, 0) : pt(0, xi), o3 = wantX ? pt(0, yi) : pt(xi, 0);
  return ask(r, { stem: 'What is the ' + (wantX ? 'x' : 'y') + '-intercept of the graph of ' + e + '?', stemEs: '¿Cuál es el intercepto con el eje ' + (wantX ? 'x' : 'y') + ' de la gráfica de ' + e + '?', skill: 'linf-graph-intercepts', key: { en: key },
    wrong: [{ en: o1, tag: 'intercept-axis-swap' }, { en: o2, tag: 'intercept-axis-swap' }, { en: o3, tag: 'intercept-axis-swap' }],
    proof: [{ text: 'Solve ' + n(a) + 'x + ' + n(b) + '(0) = ' + n(c), complete: ['x = ' + n(xi)], wrong: ['x = ' + n(yi)] }, { text: 'Solve ' + n(a) + '(0) + ' + n(b) + 'y = ' + n(c), complete: ['y = ' + n(yi)], wrong: ['y = ' + n(xi)] }] });
} });

const RATES = [
  { en: (a, b) => 'A plumber charges y = ' + a + 'x + ' + b + ' dollars for a job that takes x hours. What does ' + a + ' stand for?', es: (a, b) => 'Un plomero cobra y = ' + a + 'x + ' + b + ' dólares por un trabajo de x horas. ¿Qué representa ' + a + '?',
    rate: ['the charge for each hour', 'el cobro por cada hora'], start: ['a charge added one time', 'un cobro que se suma una vez'], input: ['the number of hours', 'el número de horas'], output: ['the total charge for the job', 'el cobro total del trabajo'] },
  { en: (a, b) => 'A candle is y = ' + b + ' ' + M + ' ' + a + 'x centimeters tall after it burns for x hours. What does ' + a + ' stand for?', es: (a, b) => 'Una vela mide y = ' + b + ' ' + M + ' ' + a + 'x centímetros después de arder x horas. ¿Qué representa ' + a + '?',
    rate: ['the centimeters it loses each hour', 'los centímetros que pierde cada hora'], start: ['its height before it is lit', 'su altura antes de encenderla'], input: ['the number of hours it burns', 'el número de horas que arde'], output: ['its height after it burns', 'su altura después de arder'] },
  { en: (a, b) => 'A hiker is y = ' + a + 'x + ' + b + ' miles from camp after walking x hours. What does ' + a + ' stand for?', es: (a, b) => 'Un excursionista está a y = ' + a + 'x + ' + b + ' millas del campamento después de caminar x horas. ¿Qué representa ' + a + '?',
    rate: ['the miles walked each hour', 'las millas que camina cada hora'], start: ['the miles from camp at the start', 'las millas desde el campamento al inicio'], input: ['the number of hours walked', 'el número de horas que camina'], output: ['the miles from camp at the end', 'las millas desde el campamento al final'] }
];
add({ id: 'interpret-slope', part: 1, skills: ['linf-interpret'], count: 3, make(r) {
  const S = pick(r, RATES), a = nz(r, 2, 9), b = 10 * nz(r, 2, 9);
  return ask(r, { stem: S.en(a, b), stemEs: S.es(a, b), skill: 'linf-interpret', key: { en: S.rate[0], es: S.rate[1] },
    wrong: [{ en: S.start[0], es: S.start[1], tag: 'rate-start-swap' }, { en: S.input[0], es: S.input[1], tag: 'input-output-swap' }, { en: S.output[0], es: S.output[1], tag: 'input-output-swap' }] });
} });

// ---------------------------------------------------------------- exponential functions
const tbl = (ys) => 'x: 0, 1, 2, 3; y: ' + ys.map(n).join(', ');
add({ id: 'linear-or-exp-table', part: 1, skills: ['exp-linear-or-exp-table'], count: 3, make(r) {
  const wantExp = r() < 0.6, a = nz(r, 2, 6), b = pick(r, [2, 3]);
  const expo = (s, f) => [0, 1, 2, 3].map((i) => s * Math.pow(f, i)), line = (s, d) => [0, 1, 2, 3].map((i) => s + d * i);
  const q = (ys) => 'Is the table linear or exponential? ' + tbl(ys);
  const key = wantExp ? expo(a, b) : line(a, nz(r, 2, 7)), others = wantExp ? [line(a, a * (b - 1)), line(nz(r, 1, 9), nz(r, 2, 9)), line(nz(r, 10, 30), -nz(r, 2, 6))] : [expo(a, 2), expo(nz(r, 1, 5), 3), expo(nz(r, 2, 4) * 8, 0.5)];
  if (new Set([key].concat(others).map(String)).size < 4) return null;
  return ask(r, { stem: 'Which table shows ' + (wantExp ? 'an exponential' : 'a linear') + ' function?', stemEs: '¿Qué tabla muestra una función ' + (wantExp ? 'exponencial' : 'lineal') + '?', skill: 'exp-linear-or-exp-table', key: { en: tbl(key) },
    wrong: others.map((o) => ({ en: tbl(o), tag: 'add-vs-multiply' })),
    proof: [{ text: q(key), complete: [wantExp ? 'exponential' : 'linear'] }].concat(others.map((o) => ({ text: q(o), complete: [wantExp ? 'linear' : 'exponential'], wrong: [[wantExp ? 'exponential' : 'linear', 'add-vs-multiply']] }))) });
} });

const GROW = {
  exp: [
    (v) => ['A town has ' + v[0] + ' people. The number of people doubles every 10 years.', 'Un pueblo tiene ' + v[0] + ' habitantes. El número de habitantes se duplica cada 10 años.'],
    (v) => ['A car is worth ' + v[1] + ' dollars. It loses 12% of its value each year.', 'Un carro vale ' + v[1] + ' dólares. Pierde el 12% de su valor cada año.'],
    (v) => ['A dish starts with ' + v[2] + ' cells. The number of cells triples every hour.', 'Un plato empieza con ' + v[2] + ' células. El número de células se triplica cada hora.']
  ],
  lin: [
    (v) => ['A club has ' + v[3] + ' members. It gains 4 members each month.', 'Un club tiene ' + v[3] + ' socios. Gana 4 socios cada mes.'],
    (v) => ['A water tank holds ' + v[4] + ' liters. It loses 25 liters each hour.', 'Un tanque tiene ' + v[4] + ' litros. Pierde 25 litros cada hora.'],
    (v) => ['A puppy weighs ' + v[5] + ' pounds. It gains 2 pounds each month.', 'Un cachorro pesa ' + v[5] + ' libras. Gana 2 libras cada mes.']
  ]
};
add({ id: 'linear-or-exp-context', part: 1, skills: ['exp-linear-or-exp-context'], count: 3, make(r) {
  const v = [100 * nz(r, 3, 9), 1000 * nz(r, 6, 18), 5 * nz(r, 2, 9), 10 * nz(r, 2, 6), 100 * nz(r, 3, 9), nz(r, 4, 12)], wantExp = r() < 0.5;
  const mine = wantExp ? GROW.exp : GROW.lin, rest = wantExp ? GROW.lin : GROW.exp, key = pick(r, mine)(v), others = rest.map((f) => f(v));
  const q = (s) => s + ' Is the ' + (/loses/.test(s) ? 'change' : 'growth') + ' linear or exponential?';
  return ask(r, { stem: 'Which situation is modeled by ' + (wantExp ? 'an exponential' : 'a linear') + ' function?', stemEs: '¿Qué situación se modela con una función ' + (wantExp ? 'exponencial' : 'lineal') + '?', skill: 'exp-linear-or-exp-context', key: { en: key[0], es: key[1] },
    wrong: others.map((o) => ({ en: o[0], es: o[1], tag: 'add-vs-multiply' })),
    proof: [{ text: q(key[0]), complete: [wantExp ? 'exponential' : 'linear'] }].concat(others.map((o) => ({ text: q(o[0]), complete: [wantExp ? 'linear' : 'exponential'], wrong: [[wantExp ? 'exponential' : 'linear', 'add-vs-multiply']] }))) });
} });

add({ id: 'exp-params', part: 1, skills: ['exp-interpret-params'], count: 3, make(r) {
  const p = nz(r, 2, 9), a = 100 * nz(r, 2, 9), grow = r() < 0.6, f = grow ? 1 + p / 100 : 1 - p / 100, e = 'y = ' + a + '(' + n(f) + ')^t';
  return ask(r, { stem: 'The value of an account after t years is ' + e + '. By what percent does the value ' + (grow ? 'grow' : 'drop') + ' each year?', stemEs: 'El valor de una cuenta después de t años es ' + e + '. ¿En qué porcentaje ' + (grow ? 'crece' : 'baja') + ' el valor cada año?', skill: 'exp-interpret-params',
    key: { en: p + '%' }, wrong: [{ en: n(f * 100) + '%', tag: 'growth-factor-rate' }, { en: n(f) + '%', tag: 'growth-factor-rate' }, { en: a + '%', tag: 'rate-start-swap' }],
    proof: { text: grow ? 'Simplify (' + n(f) + ' ' + M + ' 1) · 100' : 'Simplify (1 ' + M + ' ' + n(f) + ') · 100', complete: [n(p)], wrong: [n(f * 100), n(f)] } });
} });

add({ id: 'exp-evaluate', part: 1, skills: ['exp-evaluate'], count: 3, make(r) {
  const a = 10 * nz(r, 2, 9), b = pick(r, [2, 3, 1.5, 0.5]), t = pick(r, b === 1.5 || b === 0.5 ? [2] : [3, 4]), v = a * Math.pow(b, t), e = a + '(' + n(b) + ')^t';
  // o3: multiplied before the power, (ab)^t, while the base is under 2; with a base of 2 or 3 that runs to millions
  // (review finding 4c-9), so there the base and the exponent are swapped, a·t^b, instead
  const swap = b >= 2, o1 = a * b * t, o2 = a + b * t, o3 = swap ? a * Math.pow(t, b) : Math.pow(a * b, t);
  if (new Set([v, o1, o2, o3]).size < 4) return null;
  return ask(r, { stem: 'A population is modeled by P(t) = ' + e + '. What is P(' + t + ')?', stemEs: 'Una población se modela con P(t) = ' + e + '. ¿Cuánto es P(' + t + ')?', skill: 'exp-evaluate', key: { en: n(v) },
    wrong: [{ en: n(o1), tag: 'exponent-rules', plain: true }, { en: n(o2), tag: 'add-vs-multiply' }, swap ? { en: n(o3), tag: 'exponent-rules', plain: true } : { en: n(o3), tag: 'order-of-operations' }],   // plain: there is no x to write out
    proof: { text: 'Evaluate ' + e + ' for t = ' + t, complete: [n(v)], wrong: [n(o1), n(o2), n(o3)] } });
} });

const GROWTH = [
  { fn: 'P', v: 't', en: (a, p, up) => 'A town of ' + a + ' people ' + (up ? 'grows' : 'shrinks') + ' by ' + p + '% every year. Which function gives the number of people after t years?', es: (a, p, up) => 'Un pueblo de ' + a + ' habitantes ' + (up ? 'crece' : 'se reduce') + ' un ' + p + '% cada año. ¿Qué función da el número de habitantes después de t años?',
    eng: (a, p, up) => (up ? 'A count of ' + a + ' grows by ' + p + '% every year.' : 'A value of ' + a + ' drops by ' + p + '% every year.') + ' Let t be the number of years. Write a function P(t).' },
  { fn: 'V', v: 't', en: (a, p, up) => 'A painting worth $' + a + ' ' + (up ? 'gains' : 'loses') + ' ' + p + '% of its value every year. Which function gives its value after t years?', es: (a, p, up) => 'Una pintura que vale $' + a + ' ' + (up ? 'gana' : 'pierde') + ' el ' + p + '% de su valor cada año. ¿Qué función da su valor después de t años?',
    eng: (a, p, up) => (up ? 'A count of ' + a + ' grows by ' + p + '% every year.' : 'A value of ' + a + ' drops by ' + p + '% every year.') + ' Let t be the number of years. Write a function V(t).' }
];
add({ id: 'exp-write-context', part: 1, skills: ['exp-write-context'], count: 3, make(r) {
  const S = pick(r, GROWTH), a = 100 * nz(r, 2, 30), p = nz(r, 2, 9), up = r() < 0.5, f = up ? 1 + p / 100 : 1 - p / 100, F = (t) => S.fn + '(t) = ' + t;
  return { text: S.eng(a, p, up), story: S.en(a, p, up), storyEs: S.es(a, p, up), right: { text: F(a + '(' + n(f) + ')^t') },
    wrong: [w(F(a + '(' + n(p / 100) + ')^t'), 'growth-factor-rate'), w(F(n(f) + '(' + a + ')^t'), 'rate-start-swap'), w(F(a + ' + ' + n(f) + 't'), 'add-vs-multiply'), w(F(a + '(' + n(up ? 1 - p / 100 : 1 + p / 100) + ')^t'), ['sign-slip', 'growth-factor-rate'])] };
} });

add({ id: 'exp-graph-points', part: 1, skills: ['exp-graph'], count: 3, make(r) {
  const a = nz(r, 2, 6), b = pick(r, [2, 3]), e = 'y = ' + a + '(' + b + ')^x', P = (ys) => ys.map((y, i) => pt(i, y)).join(', ');
  const key = P([a, a * b, a * b * b]), o1 = P([a, a * b, a * b + (a * b - a)]), o2 = [a, a * b, a * b * b].map((y, i) => pt(y, i)).join(', '), o3 = P([1, a * b, a * b * a * b]);
  return ask(r, { stem: 'Which points are all on the graph of ' + e + '?', stemEs: '¿Qué puntos están todos en la gráfica de ' + e + '?', skill: 'exp-graph', key: { en: key },
    wrong: [{ en: o1, tag: 'add-vs-multiply' }, { en: o2, tag: 'coordinates-swapped' }, { en: o3, tag: 'order-of-operations' }],
    proof: { text: 'Graph ' + e + '.', complete: [key], wrong: [[o1, 'add-vs-multiply'], [o2, 'coordinates-swapped'], o3] } });
} });

add({ id: 'exp-write-points', part: 1, skills: ['exp-write-points'], count: 3, make(r) {
  const a = nz(r, 2, 9), b = nz(r, 2, 6, [a]), Y = (t) => 'y = ' + t;
  return { text: 'Write the exponential function through ' + pt(0, a) + ' and ' + pt(1, a * b), story: 'Which exponential function has a graph through ' + pt(0, a) + ' and ' + pt(1, a * b) + '?', storyEs: '¿Qué función exponencial tiene una gráfica que pasa por ' + pt(0, a) + ' y ' + pt(1, a * b) + '?',
    right: { text: Y(a + '(' + b + ')^x') },
    wrong: [w(Y(a + '(' + (a * b - a) + ')^x'), 'add-vs-multiply'), w(Y(b + '(' + a + ')^x'), 'rate-start-swap'), w(Y(a + ' + ' + (a * b - a) + 'x'), 'add-vs-multiply')] };
} });

add({ id: 'exp-compare', part: 1, skills: ['exp-compare-growth'], count: 3, make(r) {
  const a = 50 * nz(r, 2, 8), s = nz(r, 1, 3), N = pick(r, NAMES), t = nz(r, 12, 20);
  // plan A adds $a each week; plan B starts at $s and doubles each week
  return ask(r, { stem: 'Plan A pays $' + a + ' each week. Plan B pays $' + s + ' in week 1 and doubles the pay each week. Which plan pays more in week ' + t + '?', stemEs: 'El plan A paga $' + a + ' cada semana. El plan B paga $' + s + ' en la semana 1 y duplica el pago cada semana. ¿Qué plan paga más en la semana ' + t + '?', skill: 'exp-compare-growth',
    key: { en: 'Plan B, because doubling passes a steady amount in time', es: 'El plan B, porque duplicar supera con el tiempo a una cantidad fija' },
    // two choices name each plan, so the key is not the odd one out by its first words; "Plan B, because it pays more in
    // week 1" is the right plan for a reason that is false ($s < $a); the mistake's question (look past the first values) fits it
    wrong: [{ en: 'Plan B, because it pays more in week 1', es: 'El plan B, porque paga más en la semana 1', tag: 'early-values-only' }, { en: 'Plan A, because $' + a + ' is more than double $' + s, es: 'El plan A, porque $' + a + ' es más que el doble de $' + s, tag: 'early-values-only' },
      { en: 'Plan A, because it still pays more in week 3', es: 'El plan A, porque todavía paga más en la semana 3', tag: 'early-values-only' }],
    proof: [{ text: 'Evaluate ' + s + '(2)^(n ' + M + ' 1) for n = ' + t, complete: [n(s * Math.pow(2, t - 1))] }, { text: 'Evaluate ' + s + '(2)^(n ' + M + ' 1) for n = 3', complete: [n(4 * s)] }] });
} });

// ---------------------------------------------------------------- sequences
const seq = (xs0) => xs0.map(n).join(', ') + ', …';
add({ id: 'seq-type', part: 1, skills: ['seq-identify-type'], count: 3, make(r) {
  const wantArith = r() < 0.5, ar = (a, d) => [0, 1, 2, 3].map((i) => a + d * i), ge = (a, q) => [0, 1, 2, 3].map((i) => a * Math.pow(q, i));
  const key = wantArith ? ar(nz(r, 2, 9), nz(r, 3, 8)) : ge(nz(r, 2, 6), pick(r, [2, 3])), others = wantArith ? [ge(nz(r, 1, 4), 2), ge(nz(r, 1, 3), 3), ge(8 * nz(r, 2, 5), 0.5)] : [ar(nz(r, 2, 9), nz(r, 2, 5)), ar(nz(r, 20, 40), -nz(r, 3, 6)), ar(nz(r, 1, 6), nz(r, 6, 9))];
  if (new Set([key].concat(others).map(String)).size < 4) return null;
  const q = (s) => 'Are the points linear or exponential? ' + s.map((y, i) => pt(i + 1, y)).join(', ');
  return ask(r, { stem: 'Which sequence is ' + (wantArith ? 'arithmetic' : 'geometric') + '?', stemEs: '¿Qué sucesión es ' + (wantArith ? 'aritmética' : 'geométrica') + '?', skill: 'seq-identify-type', key: { en: seq(key) },
    wrong: others.map((o) => ({ en: seq(o), tag: 'add-vs-multiply' })),
    proof: [{ text: q(key), complete: [wantArith ? 'linear' : 'exponential'] }].concat(others.map((o) => ({ text: q(o), complete: [wantArith ? 'exponential' : 'linear'] }))) });
} });

add({ id: 'arith-term', part: 1, skills: ['seq-arith-term'], count: 3, make(r) {
  const a = nz(r, 2, 12), d = nz(r, 2, 7, [a]), k = nz(r, 4, 6), v = a + (k - 1) * d, o1 = d + (k - 1) * a, o2 = a + k * d, o3 = a * Math.pow(d, k - 1);
  if (new Set([v, o1, o2, o3]).size < 4) return null;
  return ask(r, { stem: 'What is term number ' + k + ' of the arithmetic sequence ' + seq([a, a + d, a + 2 * d]) + '?', stemEs: '¿Cuál es el término número ' + k + ' de la sucesión aritmética ' + seq([a, a + d, a + 2 * d]) + '?', skill: 'seq-arith-term', key: { en: n(v) },
    wrong: [{ en: n(o1), tag: 'rate-start-swap' }, { en: n(o2), tag: 'distribute-partial' }, { en: n(o3), tag: 'add-vs-multiply' }],
    proof: { text: 'Evaluate ' + a + ' + (n ' + M + ' 1)(' + d + ') for n = ' + k, complete: [n(v)], wrong: [n(o1), n(o2), n(o3)] } });
} });

add({ id: 'arith-write', part: 1, skills: ['seq-arith-write'], count: 3, make(r) {
  const a = nz(r, 2, 12), d = nz(r, 2, 7, [a, a - 1, a + 1]), A = (t) => 'a_n = ' + t, key = A(lin(d, 'n', a - d)), o1 = A(lin(a, 'n', d)), o2 = A(lin(d, 'n', a)), o3 = A(a + '(' + d + ')^(n ' + M + ' 1)');
  if (a - d === 0) return null;
  return ask(r, { stem: 'Which formula gives term number n of the arithmetic sequence ' + seq([a, a + d, a + 2 * d]) + '?', stemEs: '¿Qué fórmula da el término número n de la sucesión aritmética ' + seq([a, a + d, a + 2 * d]) + '?', skill: 'seq-arith-write', key: { en: key },
    wrong: [{ en: o1, tag: 'rate-start-swap' }, { en: o2, tag: 'distribute-partial' }, { en: o3, tag: 'add-vs-multiply' }],
    proof: { text: 'Simplify ' + a + ' + (n ' + M + ' 1)(' + d + ')', complete: [lin(d, 'n', a - d)], wrong: [lin(a, 'n', d), lin(d, 'n', a)] } });
} });

add({ id: 'arith-find-n', part: 1, skills: ['seq-arith-find-n'], count: 3, make(r) {
  const a = nz(r, 2, 12), d = nz(r, 2, 7), k = nz(r, 8, 20), T = a + d * (k - 1), eq = a + ' + ' + d + '(n ' + M + ' 1) = ' + T;
  return { text: 'Solve ' + eq, story: 'In the arithmetic sequence ' + seq([a, a + d, a + 2 * d]) + ', which term number n has the value ' + T + '?', storyEs: 'En la sucesión aritmética ' + seq([a, a + d, a + 2 * d]) + ', ¿qué número de término n tiene el valor ' + T + '?', right: { text: 'n = ' + k },
    wrong: [w('n = ' + fr(T - a, d), ['distribute-partial', 'one-side-only', 'inverse-inside-side'], a + ' + ' + d + 'n = ' + T), w('n = ' + fr(T - a + 1, d), 'distribute-partial'), w('n = ' + fr(T + a + d, d), 'move-term-sign'), w('n = ' + n(T - a + d), 'inverse-operation'), w('n = ' + n(-k), 'sign-slip'), w('n = ' + fr(T + a - d, d), ['move-term-sign', 'sign-slip']), w('n = ' + fr(T - a - d, d), ['distribute-negative', 'sign-slip', 'move-term-sign'])] };
} });

add({ id: 'geom-term', part: 1, skills: ['seq-geom-term'], count: 3, make(r) {
  const a = nz(r, 2, 6), q = pick(r, [2, 3]), k = nz(r, 4, 5), v = a * Math.pow(q, k - 1), o1 = a * q * (k - 1), o2 = a + q * (k - 1), o3 = Math.pow(a * q, k - 1);
  if (new Set([v, o1, o2, o3]).size < 4) return null;
  return ask(r, { stem: 'What is term number ' + k + ' of the geometric sequence ' + seq([a, a * q, a * q * q]) + '?', stemEs: '¿Cuál es el término número ' + k + ' de la sucesión geométrica ' + seq([a, a * q, a * q * q]) + '?', skill: 'seq-geom-term', key: { en: n(v) },
    wrong: [{ en: n(o1), tag: 'exponent-rules', plain: true }, { en: n(o2), tag: 'add-vs-multiply' }, { en: n(o3), tag: 'order-of-operations' }],   // plain: there is no x to write out
    proof: { text: 'Evaluate ' + a + '(' + q + ')^(n ' + M + ' 1) for n = ' + k, complete: [n(v)], wrong: [n(o1), n(o2), n(o3)] } });
} });

add({ id: 'geom-write', part: 1, skills: ['seq-geom-write'], count: 3, make(r) {
  const a = nz(r, 2, 9), q = nz(r, 2, 5, [a]), A = (t) => 'a_n = ' + t, s = [a, a * q, a * q * q, a * q * q * q];
  return { text: 'Write an explicit formula for the geometric sequence ' + seq(s), story: 'Which formula gives term number n of the geometric sequence ' + seq(s) + '?', storyEs: '¿Qué fórmula da el término número n de la sucesión geométrica ' + seq(s) + '?',
    right: { text: A(a + '(' + q + ')^(n ' + M + ' 1)') },
    wrong: [w(A(q + '(' + a + ')^(n ' + M + ' 1)'), 'rate-start-swap'), w(A(a + '(' + (a * q - a) + ')^(n ' + M + ' 1)'), 'add-vs-multiply'), w(A(a + ' + ' + (a * q - a) + '(n ' + M + ' 1)'), 'add-vs-multiply')] };
} });

// ---------------------------------------------------------------- quadratic functions
add({ id: 'parabola-vertex', part: 1, skills: ['quad-axis-vertex'], count: 3, make(r) {
  const h = -nz(r, 1, 5), b = -2 * h, c = nz(r, -8, 9), e = 'y = ' + quad(1, b, c), k = h * h + b * h + c;
  // the vertex is at x = −b/2 = h (negative), y = h² + bh + c
  const o1 = pt(-h, h * h - b * h + c), o2 = pt(h, -h * h + b * h + c), o3 = pt(h, h * h - b * h + c);
  return ask(r, { stem: 'What is the vertex of the graph of ' + e + '?', stemEs: '¿Cuál es el vértice de la gráfica de ' + e + '?', skill: 'quad-axis-vertex', key: { en: pt(h, k) },
    wrong: [{ en: o1, tag: 'neg-b-dropped' }, { en: o2, tag: 'negative-square' }, { en: o3, tag: 'sign-slip' }],
    proof: [{ text: 'Simplify ' + M + '(' + b + ')/(2 · 1)', complete: [n(h)], wrong: [n(-h)] }, { text: 'Evaluate ' + quad(1, b, c) + ' for x = ' + n(h), complete: [n(k)], wrong: [[n(-h * h + b * h + c), 'negative-square'], [n(h * h - b * h + c), 'sign-slip']] }] });
} });

add({ id: 'vertex-form-read', part: 1, skills: ['quad-vertex-form-read'], count: 3, make(r) {
  const h = nz(r, -8, 8), k = nz(r, -9, 9, [h, -h]), a = pick(r, [1, 1, 2, -1, 3]), e = 'y = ' + (a === 1 ? '' : a === -1 ? M : n(a)) + '(' + lin(1, 'x', -h) + ')² ' + (k < 0 ? M + ' ' + n(-k) : '+ ' + n(k));
  return { text: 'Find the vertex of ' + e, story: 'What is the vertex of the graph of ' + e + '?', storyEs: '¿Cuál es el vértice de la gráfica de ' + e + '?', right: { text: pt(h, k) },
    wrong: [w(pt(-h, k), 'vertex-sign'), w(pt(h, -k), 'sign-slip'), w(pt(-h, -k), 'vertex-sign')] };
} });

add({ id: 'vertex-form-convert', part: 1, skills: ['quad-vertex-form-convert'], count: 3, make(r) {
  const h = nz(r, -6, 6), k = nz(r, -9, 9), b = -2 * h, c = h * h + k, Y = (hh, kk) => 'y = (' + lin(1, 'x', -hh) + ')² ' + (kk < 0 ? M + ' ' + n(-kk) : '+ ' + n(kk)), e = 'y = ' + quad(1, b, c);
  if (c === 0 || k === 0) return null;
  return { text: 'Write ' + e + ' in vertex form', story: 'Which is ' + e + ' written in vertex form?', storyEs: '¿Cuál es ' + e + ' escrito en forma de vértice?', right: { text: Y(h, k) },
    wrong: [w(Y(2 * h, c), 'complete-square-half'), w(Y(h, c), 'complete-square-unbalanced'), w(Y(-h, k), 'sign-slip'), w(Y(2 * h, c - 4 * h * h), 'complete-square-half')] };
} });

add({ id: 'parabola-features', part: 1, skills: ['quad-graph-features'], count: 3, make(r) {
  const p = nz(r, -5, 5), q = p + 2 * nz(r, 1, 4), h = (p + q) / 2, k = (h - p) * (h - q), e = 'y = ' + quad(1, -(p + q), p * q);
  if (h === 0 || h === k || h === -k) return null;
  return ask(r, { stem: 'The graph of ' + e + ' is a parabola. What is its vertex?', stemEs: 'La gráfica de ' + e + ' es una parábola. ¿Cuál es su vértice?', skill: 'quad-graph-features', key: { en: pt(h, k) },
    wrong: [{ en: pt(-h, k), tag: 'vertex-sign' }, { en: pt(k, h), tag: 'coordinates-swapped' }, { en: pt(h, -k), tag: 'sign-slip' }],
    proof: { text: 'Graph ' + e + '. Label the vertex, the zeros and the y-intercept.', ok: ['vertex ' + pt(h, k)], wrong: [['vertex ' + pt(-h, k), 'vertex-sign'], 'vertex ' + pt(k, h), ['vertex ' + pt(h, -k), 'sign-slip']] } });
} });

const THROWN = [
  { en: (N, a, c) => N + ' launches a water balloon from a porch. Its height after t seconds is h(t) = ' + M + '16t² + ' + a + 't + ' + c + ' feet. What does ' + c + ' stand for?', es: (N, a, c) => N + ' lanza un globo de agua desde un porche. Su altura después de t segundos es h(t) = ' + M + '16t² + ' + a + 't + ' + c + ' pies. ¿Qué representa ' + c + '?',
    key: ['the height of the balloon when it is launched', 'la altura del globo cuando se lanza'], w1: ['the height of the balloon when it lands', 'la altura del globo cuando cae al suelo'], w2: ['the seconds until the balloon lands', 'los segundos hasta que el globo cae al suelo'], w3: ['the seconds until the balloon is highest', 'los segundos hasta que el globo llega a lo más alto'] },
  { en: (N, a, c) => 'A toy rocket is launched from a platform. Its height after t seconds is h(t) = ' + M + '16t² + ' + a + 't + ' + c + ' feet. What does ' + c + ' stand for?', es: (N, a, c) => 'Un cohete de juguete se lanza desde una plataforma. Su altura después de t segundos es h(t) = ' + M + '16t² + ' + a + 't + ' + c + ' pies. ¿Qué representa ' + c + '?',
    key: ['the height of the platform', 'la altura de la plataforma'], w1: ['the height of the rocket when it lands', 'la altura del cohete cuando cae al suelo'], w2: ['the seconds until the rocket lands', 'los segundos hasta que el cohete cae al suelo'], w3: ['the seconds until the rocket is highest', 'los segundos hasta que el cohete llega a lo más alto'] }
];
add({ id: 'quad-context', part: 1, skills: ['quad-interpret-context'], count: 3, make(r) {
  const S = pick(r, THROWN), N = pick(r, NAMES), a = 16 * nz(r, 2, 5), c = nz(r, 3, 12);
  return ask(r, { stem: S.en(N, a, c), stemEs: S.es(N, a, c), skill: 'quad-interpret-context', key: { en: S.key[0], es: S.key[1] },
    wrong: [{ en: S.w1[0], es: S.w1[1], tag: 'intercept-axis-swap' }, { en: S.w2[0], es: S.w2[1], tag: 'intercept-axis-swap' }, { en: S.w3[0], es: S.w3[1], tag: 'input-output-swap' }] });
} });

add({ id: 'graph-story', part: 1, skills: ['func-graph-story'], count: 3, make(r) {
  const m = nz(r, 2, 5), T = nz(r, 3, 6), b = m * T, what = pick(r, [['candle', 'centimeters', 'vela', 'centímetros', 'burns', 'arde', 'measures', 'mide'], ['bar of soap', 'ounces', 'barra de jabón', 'onzas', 'is used', 'se usa', 'weighs', 'pesa']]);
  // b tall, loses m each hour, gone after T hours: the segment from (0, b) to (T, 0)
  const sgm = (p, q) => ({ en: 'the segment from ' + p + ' to ' + q, es: 'el segmento de ' + p + ' a ' + q });
  return ask(r, { stem: 'A ' + what[0] + ' ' + what[6] + ' ' + b + ' ' + what[1] + ' and loses ' + m + ' ' + what[1] + ' each hour it ' + what[4] + '. Which graph shows its size, y, after x hours?', stemEs: 'Una ' + what[2] + ' ' + what[7] + ' ' + b + ' ' + what[3] + ' y pierde ' + m + ' ' + what[3] + ' cada hora que ' + what[5] + '. ¿Qué gráfica muestra su tamaño, y, después de x horas?', skill: 'func-graph-story',
    key: sgm(pt(0, b), pt(T, 0)),
    wrong: [Object.assign({ tag: 'coordinates-swapped' }, sgm(pt(b, 0), pt(0, T))), Object.assign({ tag: 'sign-slip' }, sgm(pt(0, 0), pt(T, b))), Object.assign({ tag: 'rate-start-swap' }, sgm(pt(0, m), pt(1, 0)))],
    proof: { text: 'Sketch y = ' + b + ' ' + M + ' ' + m + 'x for 0 ≤ x ≤ ' + T + '.', complete: ['closed dot at ' + pt(0, b) + '; closed dot at ' + pt(T, 0)], wrong: [['closed dot at ' + pt(b, 0), 'coordinates-swapped'], 'closed dot at ' + pt(T, b), 'closed dot at ' + pt(0, m)] } });
} });
