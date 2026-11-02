/*
 * Part 3 templates, extension 7 (second file): one-word classifications for the exponential and statistics units
 * (src/engine.js readClassify). See scripts/content-templates-part2.js for the shape and
 * scripts/content-templates-part3-ext7.js for the other classify skills. A classify problem is finished by one word the
 * engine judges from the numbers in the problem; the sample plants the other word on line 1, which the engine flags
 * with its kind question ('add-vs-multiply' for linear / exponential, 'other' for the center).
 *
 *  - exp-linear-or-exp-table: a table or ordered pairs with equal input steps; the answer is linear or exponential
 *    by construction (the same difference, or the same ratio). No practice problem has the answer "neither": the
 *    hand-written worked examples of this skill (data/examples.json) end on linear, exponential and neither, and the page
 *    shows them as one balanced set chosen without the student's answer (src/examples.js pick).
 *  - exp-linear-or-exp-context: stories in English and Spanish; the engine reads the English target (the same story).
 *    Its worked examples are hand-written (data/examples.json), a balanced set: linear and exponential.
 *  - stat-shape-center: a data list, "which center is best, the mean or the median?"; the answer is decided here by a
 *    clear margin (a value at least 3 IQRs past a quartile, a mean at least 0.35 IQR from the median (the engine's line is 0.2), or a list
 *    that is exactly balanced) so no problem sits near the engine's line. The worked examples ask the spread question
 *    (IQR or standard deviation), a different word list, so they show for every practice problem; for a typed spread
 *    question they are a balanced set (standard deviation and IQR).
 *
 * Numbers: every negative is left out of the tables and lists (the reader takes "-2" but not "−2"). Original problems.
 * A FILL skill draws from its own random stream (scripts/content-gen.js), so these templates use `r` directly.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { ri, pick, story } = H;
const T = {};

// ---------------------------------------------------------------- helpers
const xs = (start, step, k) => { const out = []; for (let i = 0; i < k; i++) out.push(start + i * step); return out; };
const table = (x, y) => `x: ${x.join(', ')}; y: ${y.join(', ')}`;
const pairs = (x, y) => x.map((v, i) => `(${v}, ${y[i]})`).join(', ');
const lin = (b, d, k) => xs(0, 1, k).map((i) => b + d * i);
const geo = (a, num, den, k) => { const out = []; let v = a; for (let i = 0; i < k; i++) { out.push(v); v = v * num / den; } return out.every((q) => Number.isInteger(q) && q > 0) ? out : null; };
// the planted mistake is the other word on line 1
const other = (w) => (w === 'linear' ? 'exponential' : 'linear');
const swap = { linear: 'exponential', exponential: 'linear', mean: 'median', median: 'mean' };

// ======================================================================= exponential: from a table
T['exp-linear-or-exp-table'] = [
  // ---- level 1: whole differences, doubling or tripling
  { name: 'adds a whole number', level: 1, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const b = ri(r, 1, 9), d = ri(r, 2, 9), y = lin(b, d, 4);
    return { text: `Is the table linear or exponential? ${table(xs(0, 1, 4), y)}`, solution: ['linear'], sample: ['exponential'], mistake: 'add-vs-multiply' };
  } },
  { name: 'doubles', level: 1, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const a = ri(r, 2, 9), y = geo(a, 2, 1, 4);
    return { text: `Is the table linear or exponential? ${table(xs(0, 1, 4), y)}`, solution: ['exponential'], sample: ['linear'], mistake: 'add-vs-multiply' };
  } },
  { name: 'classify, add or triple', level: 1, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const triple = r() < 0.5, a = ri(r, 1, 5), d = ri(r, 3, 12), x0 = ri(r, 1, 3);
    const y = triple ? geo(a, 3, 1, 4) : lin(a + d, d, 4), w = triple ? 'exponential' : 'linear';
    return { text: `Classify the table ${table(xs(x0, 1, 4), y)}`, solution: [w], sample: [other(w)], mistake: 'add-vs-multiply' };
  } },
  { name: 'savings', level: 1, topic: 'word', word: true, moves: ['read-table', 'classify'], make(r) {
    const dbl = r() < 0.5, a = ri(r, 3, 8), d = ri(r, 4, 10), y = dbl ? geo(a, 2, 1, 4) : lin(a, d, 4), w = dbl ? 'exponential' : 'linear';
    return Object.assign(story('A savings jar', 'Un frasco de ahorros', `Rosa counts the dollars in her jar each week. Weeks 0, 1, 2 and 3 show $${y.join(', $')}. Is the pattern linear or exponential?`, `Rosa cuenta los dólares de su frasco cada semana. Las semanas 0, 1, 2 y 3 muestran $${y.join(', $')}. ¿El patrón es lineal o exponencial?`, `Is the table linear or exponential? ${table(xs(0, 1, 4), y)}`),
      { solution: [w], sample: [other(w)], mistake: 'add-vs-multiply' });
  } },
  // ---- level 2: a negative difference, a fraction ratio, inputs that go up by more than 1
  { name: 'goes down the same amount', level: 2, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const d = ri(r, 2, 7), b = d * 4 + ri(r, 1, 12), y = lin(b, -d, 4);
    return { text: `Is the table linear or exponential? ${table(xs(0, 1, 4), y)}`, solution: ['linear'], sample: ['exponential'], mistake: 'add-vs-multiply' };
  } },
  { name: 'fraction ratio', level: 2, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const [num, den] = pick(r, [[1, 2], [3, 2], [1, 3], [4, 3]]), a = Math.pow(den, 3) * ri(r, 1, 3), y = geo(a, num, den, 4);
    if (!y) return null;
    return { text: `Is the table linear or exponential? ${table(xs(0, 1, 4), y)}`, solution: ['exponential'], sample: ['linear'], mistake: 'add-vs-multiply' };
  } },
  { name: 'inputs step by 2', level: 2, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const expo = r() < 0.5, a = ri(r, 2, 6), d = ri(r, 3, 9);
    const y = expo ? geo(a, pick(r, [2, 3]), 1, 4) : lin(a, d, 4), w = expo ? 'exponential' : 'linear';
    return { text: `Is the table linear or exponential? ${table(xs(0, 2, 4), y)}`, solution: [w], sample: [other(w)], mistake: 'add-vs-multiply' };
  } },
  { name: 'phone battery', level: 2, topic: 'word', word: true, moves: ['read-table', 'classify'], make(r) {
    const half = r() < 0.5, d = ri(r, 6, 12), y = half ? [96, 48, 24, 12] : lin(100 - ri(r, 0, 4), -d, 4), w = half ? 'exponential' : 'linear';
    return Object.assign(story('A phone battery', 'La batería de un teléfono', `Kofi checks his phone battery every hour. At hours 0, 1, 2 and 3 it shows ${y.join('%, ')}%. Is the pattern linear or exponential?`, `Kofi revisa la batería de su teléfono cada hora. En las horas 0, 1, 2 y 3 marca ${y.join('%, ')}%. ¿El patrón es lineal o exponencial?`, `Is the table linear or exponential? ${table(xs(0, 1, 4), y)}`),
      { solution: [w], sample: [other(w)], mistake: 'add-vs-multiply' });
  } },
  // ---- level 3: ordered pairs, a shrinking factor, inputs that start past 0
  { name: 'pairs, the same difference', level: 3, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const step = pick(r, [2, 3, 5]), x0 = ri(r, 0, 4), d = ri(r, 2, 8) * pick(r, [1, -1]), b = d < 0 ? -d * 4 + ri(r, 1, 9) : ri(r, 1, 9), y = lin(b, d, 4);
    return { text: `Are the points linear or exponential? ${pairs(xs(x0, step, 4), y)}`, solution: ['linear'], sample: ['exponential'], mistake: 'add-vs-multiply' };
  } },
  { name: 'pairs, the same factor', level: 3, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const k = pick(r, [3, 4, 5]), a = ri(r, 1, 4), x0 = ri(r, 1, 3), step = pick(r, [1, 2]), y = geo(a, k, 1, 4);
    return { text: `Are the points linear or exponential? ${pairs(xs(x0, step, 4), y)}`, solution: ['exponential'], sample: ['linear'], mistake: 'add-vs-multiply' };
  } },
  { name: 'shrinks by two thirds', level: 3, topic: 'exponential', moves: ['read-table', 'classify'], make(r) {
    const [num, den] = pick(r, [[2, 3], [3, 4], [2, 5]]), a = Math.pow(den, 3) * ri(r, 1, 2), y = geo(a, num, den, 4), step = pick(r, [5, 10]);
    if (!y) return null;
    return { text: `Is the table linear or exponential? ${table(xs(0, step, 4), y)}`, solution: ['exponential'], sample: ['linear'], mistake: 'add-vs-multiply' };
  } },
  { name: 'bacteria counts', level: 3, topic: 'word', word: true, moves: ['read-table', 'classify'], make(r) {
    const grow = r() < 0.5, a = 16 * ri(r, 1, 3), y = grow ? geo(a, 3, 2, 4) : lin(a, ri(r, 5, 15), 4), w = grow ? 'exponential' : 'linear';
    if (!y) return null;
    return Object.assign(story('Counting cells', 'Contar células', `A lab counts the cells in a dish every 2 hours. At hours 0, 2, 4 and 6 there are ${y.join(', ')} cells. Is the pattern linear or exponential?`, `Un laboratorio cuenta las células de un plato cada 2 horas. En las horas 0, 2, 4 y 6 hay ${y.join(', ')} células. ¿El patrón es lineal o exponencial?`, `Is the table linear or exponential? ${table(xs(0, 2, 4), y)}`),
      { solution: [w], sample: [other(w)], mistake: 'add-vs-multiply' });
  } }
];

// ======================================================================= exponential: from a story
// The story is the target too (English); the engine reads its change words ("grows 3 cm each week", "doubles", "4%").
const ctx = (title, titleEs, s, sEs, w) => Object.assign(story(title, titleEs, s, sEs, s), { solution: [w], sample: [other(w)], mistake: 'add-vs-multiply' });
// the settings of each level, half of them linear and half exponential; a template draws one of its four
const SETTINGS = {
  // level 1: the same amount each time, or doubling / tripling
  1: [
    (r) => { const h = ri(r, 3, 12), d = ri(r, 2, 6); return ctx('A growing plant', 'Una planta que crece', `A bean plant is ${h} cm tall. It grows ${d} cm each week. Is the growth linear or exponential?`, `Una planta de frijol mide ${h} cm. Crece ${d} cm cada semana. ¿El crecimiento es lineal o exponencial?`, 'linear'); },
    (r) => { const c = pick(r, [20, 25, 40, 50, 60, 80]), u = pick(r, [['hour', 'hora'], ['day', 'día']]); return ctx('Splitting cells', 'Células que se dividen', `A dish starts with ${c} yeast cells. The number of cells doubles every ${u[0]}. Is the growth linear or exponential?`, `Un plato empieza con ${c} células de levadura. El número de células se duplica cada ${u[1]}. ¿El crecimiento es lineal o exponencial?`, 'exponential'); },
    (r) => { const s = ri(r, 5, 30); return ctx('Weekly savings', 'Ahorros de cada semana', `Diego saves $${s} each week from his job. Is the growth of his savings linear or exponential?`, `Diego ahorra $${s} cada semana de su trabajo. ¿El crecimiento de sus ahorros es lineal o exponencial?`, 'linear'); },
    (r) => { const v = ri(r, 2, 9) * 10; return ctx('A shared video', 'Un video compartido', `A video has ${v} views. The number of views triples every day. Is the growth linear or exponential?`, `Un video tiene ${v} vistas. El número de vistas se triplica cada día. ¿El crecimiento es lineal o exponencial?`, 'exponential'); },
    (r) => { const w = ri(r, 4, 9), g = ri(r, 2, 4); return ctx('A growing puppy', 'Un cachorro que crece', `A puppy weighs ${w} pounds. It gains ${g} pounds each month. Is the growth linear or exponential?`, `Un cachorro pesa ${w} libras. Gana ${g} libras cada mes. ¿El crecimiento es lineal o exponencial?`, 'linear'); },
    (r) => { const l = ri(r, 3, 15); return ctx('Lilies on a pond', 'Lirios en un estanque', `A pond has ${l} water lilies. The number of lilies doubles each week. Is the growth linear or exponential?`, `Un estanque tiene ${l} lirios de agua. El número de lirios se duplica cada semana. ¿El crecimiento es lineal o exponencial?`, 'exponential'); }
  ],
  // level 2: a percent each time, up or down, against the same amount added or taken away
  2: [
    (r) => { const p = pick(r, [2, 3, 4, 5, 6, 8]), pop = ri(r, 12, 60) * 100; return ctx('A growing town', 'Un pueblo que crece', `A town has ${pop} people. Its population grows ${p}% each year. Is the growth linear or exponential?`, `Un pueblo tiene ${pop} habitantes. Su población crece ${p}% cada año. ¿El crecimiento es lineal o exponencial?`, 'exponential'); },
    (r) => { const v = ri(r, 30, 90) * 10, d = ri(r, 3, 9) * 5; return ctx('A draining tank', 'Un tanque que se vacía', `A water tank holds ${v} liters. It loses ${d} liters each hour. Is the change linear or exponential?`, `Un tanque de agua tiene ${v} litros. Pierde ${d} litros cada hora. ¿El cambio es lineal o exponencial?`, 'linear'); },
    (r) => { const p = pick(r, [10, 12, 15, 20, 25]), price = ri(r, 12, 30) * 1000; return ctx('A used car', 'Un carro usado', `A car costs $${price} new. It loses ${p}% of its value each year. Is the change linear or exponential?`, `Un carro cuesta $${price} nuevo. Pierde el ${p}% de su valor cada año. ¿El cambio es lineal o exponencial?`, 'exponential'); },
    (r) => { const c = ri(r, 20, 45), d = ri(r, 1, 3); return ctx('A bus pass', 'Un pase de autobús', `A monthly bus pass costs $${c} this year. The price rises $${d} each year. Is the change linear or exponential?`, `Un pase mensual de autobús cuesta $${c} este año. El precio sube $${d} cada año. ¿El cambio es lineal o exponencial?`, 'linear'); },
    (r) => { const f = ri(r, 20, 90) * 100, p = pick(r, [5, 6, 8, 10]); return ctx('Fish in a lake', 'Peces en un lago', `A lake has ${f} fish. The number of fish falls ${p}% each year. Is the change linear or exponential?`, `Un lago tiene ${f} peces. El número de peces baja ${p}% cada año. ¿El cambio es lineal o exponencial?`, 'exponential'); },
    (r) => { const t = ri(r, 9, 12), d = ri(r, 3, 8); return ctx('A faster mile', 'Una milla más rápida', `Maya runs a mile in ${t} minutes. Her time drops ${d} seconds each week. Is the change linear or exponential?`, `Maya corre una milla en ${t} minutos. Su tiempo baja ${d} segundos cada semana. ¿El cambio es lineal o exponencial?`, 'linear'); }
  ],
  // level 3: a start amount and a rate in the same story
  3: [
    (r) => { const f = ri(r, 2, 9) * 5, m = ri(r, 3, 8) * 5; return ctx('A gym plan', 'Un plan de gimnasio', `A gym charges $${f} to join. After that, it costs $${m} per month. Is the total cost linear or exponential?`, `Un gimnasio cobra $${f} de inscripción. Después cuesta $${m} por mes. ¿El costo total es lineal o exponencial?`, 'linear'); },
    (r) => { const s = ri(r, 2, 20) * 100, p = pick(r, [2, 3, 4, 5]); return ctx('A savings account', 'Una cuenta de ahorros', `Ana puts $${s} in a bank account. The account earns ${p}% interest each year, and she adds nothing else. Is the growth linear or exponential?`, `Ana pone $${s} en una cuenta de banco. La cuenta gana ${p}% de interés cada año, y ella no agrega nada más. ¿El crecimiento es lineal o exponencial?`, 'exponential'); },
    (r) => { const g = ri(r, 20, 60) * 10, d = ri(r, 2, 9) * 5; return ctx('A melting block', 'Un bloque que se derrite', `A block of ice weighs ${g} grams at noon. It loses ${d} grams every 10 minutes. Is the change linear or exponential?`, `Un bloque de hielo pesa ${g} gramos al mediodía. Pierde ${d} gramos cada 10 minutos. ¿El cambio es lineal o exponencial?`, 'linear'); },
    (r) => { const mg = pick(r, [200, 320, 400, 640, 800]); return ctx('Medicine in the body', 'Medicina en el cuerpo', `A patient takes ${mg} mg of a medicine. Every 6 hours, half of what is left is gone. Is the change linear or exponential?`, `Un paciente toma ${mg} mg de una medicina. Cada 6 horas, se va la mitad de lo que queda. ¿El cambio es lineal o exponencial?`, 'exponential'); },
    (r) => { const st = ri(r, 3, 5), m = ri(r, 2, 4); return ctx('A taxi ride', 'Un viaje en taxi', `A taxi ride starts at $${st}. Then the taxi charges $${m} for each mile. Is the cost of a ride linear or exponential?`, `Un viaje en taxi empieza en $${st}. Luego el taxi cobra $${m} por cada milla. ¿El costo de un viaje es lineal o exponencial?`, 'linear'); },
    (r) => { const v = ri(r, 3, 9) * 100, p = pick(r, [4, 6, 7, 9]); return ctx('A painting', 'Una pintura', `An artist sells a painting for $${v}. Its value goes up ${p}% each year after that. Is the change in value linear or exponential?`, `Una artista vende una pintura en $${v}. Su valor sube ${p}% cada año después de eso. ¿El cambio de valor es lineal o exponencial?`, 'exponential'); }
  ]
};
// three templates per level: the odd settings, the even settings, any of the six. The generator takes a level's first
// template twice and its second once, so the answers come out 2 + 1 per level (exponential first at levels 1 and 3,
// linear first at level 2): 5 exponential and 4 linear over the nine
const SUBSETS = [[1, 3, 5], [0, 2, 4], [0, 1, 2, 3, 4, 5]];
const LEVEL_NAMES = { 1: ['doubles or triples', 'grows the same amount', 'any change'], 2: ['the same amount', 'a percent', 'any change'], 3: ['a start and a factor', 'a start and a rate', 'any start'] };
T['exp-linear-or-exp-context'] = [];
[1, 2, 3].forEach((level) => SUBSETS.forEach((sub, k) => {
  T['exp-linear-or-exp-context'].push({ name: LEVEL_NAMES[level][k], level, topic: 'word', word: true, moves: ['classify'], make(r) { return SETTINGS[level][pick(r, sub)](r); } });
}));
// Worked examples: hand-written in data/examples.json (linear, exponential, linear: library, phone game, candle), shown
// as a balanced set chosen without the student's answer (src/examples.js pick), so they never point at it.

// ======================================================================= statistics: which center
// quartiles as the engine takes them (the halves leave out the middle value of an odd list)
const med = (a) => { const n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
function stats(list) {
  const a = list.slice().sort((p, q) => p - q), n = a.length, h = Math.floor(n / 2), q1 = med(a.slice(0, h)), q3 = med(a.slice(n - h)), iqr = q3 - q1;
  const mean = a.reduce((s, v) => s + v, 0) / n;
  return { median: med(a), q1, q3, iqr, mean };
}
// the answer by a clear margin, or null when the list is near the line (then the template draws again)
function centerOf(list) {
  const s = stats(list);
  if (!(s.iqr > 0)) return null;
  const far = list.some((v) => v > s.q3 + 3 * s.iqr || v < s.q1 - 3 * s.iqr), near = list.some((v) => (v > s.q3 + 1.2 * s.iqr && v <= s.q3 + 3 * s.iqr) || (v < s.q1 - 1.2 * s.iqr && v >= s.q1 - 3 * s.iqr));
  const gap = Math.abs(s.mean - s.median) / s.iqr;
  if (far && !near) return 'median';
  if (!far && !near && gap === 0) return 'mean';
  if (!far && !near && gap >= 0.35) return 'median';
  return null;
}
// a cluster of k values from lo to lo + spread, shuffled into the order a list is written in
const cluster = (r, k, lo, spread) => { const out = []; for (let i = 0; i < k; i++) out.push(lo + ri(r, 0, spread)); return out; };
const shuffle = (r, a) => { const out = a.slice(); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = out[i]; out[i] = out[j]; out[j] = t; } return out; };
// a list that is exactly balanced around c: pairs at the same distance on both sides, plus c itself
const balanced = (r, c, k) => { const out = [c]; const ds = []; while (ds.length < k) { const d = ri(r, 1, 4) + ds.length; ds.push(d); } ds.forEach((d) => { out.push(c - d, c + d); }); return out; };
const centerQ = (list) => `The data is ${list.join(', ')}. Which center is best, the mean or the median?`;
const centerAns = (list) => { const w = centerOf(list); return w ? { solution: [w], sample: [swap[w]], mistake: 'other' } : null; };
const withText = (text, list) => { const a = centerAns(list); return a && Object.assign({ text }, a); };
const withStory = (title, titleEs, s, sEs, list) => { const a = centerAns(list); return a && Object.assign(story(title, titleEs, s, sEs, centerQ(list)), a); };
T['stat-shape-center'] = [
  // ---- level 1: five or six values, one far from the rest or none
  { name: 'one big value', level: 1, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const c = cluster(r, 5, ri(r, 2, 12), 4), far = Math.max(...c) + ri(r, 25, 60);
    return withText(centerQ(shuffle(r, c.concat([far]))), c.concat([far]));
  } },
  { name: 'balanced five', level: 1, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const L = balanced(r, ri(r, 10, 30), 2);
    return withText(centerQ(L.slice().sort((p, q) => p - q)), L);
  } },
  { name: 'one small value', level: 1, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const c = cluster(r, 5, ri(r, 60, 80), 6), low = ri(r, 2, 15);
    const L = shuffle(r, c.concat([low]));
    return withText(`Which center is better for the data ${L.join(', ')}: the mean or the median?`, L);
  } },
  { name: 'quiz scores', level: 1, topic: 'word', word: true, moves: ['classify', 'compare'], make(r) {
    const c = ri(r, 6, 8), L = r() < 0.5 ? shuffle(r, cluster(r, 5, ri(r, 7, 8), 2).concat([ri(r, 0, 2)])) : shuffle(r, [c - 2, c - 1, c, c, c + 1, c + 2]);
    return withStory('Quiz scores', 'Notas de quiz', `Lena's quiz scores out of 10 are ${L.join(', ')}. Which center describes them best, the mean or the median?`, `Las notas de Lena en sus quizzes, sobre 10, son ${L.join(', ')}. ¿Qué centro las describe mejor, la media o la mediana?`, L);
  } },
  // ---- level 2: seven or eight values, balanced or with one far value
  { name: 'balanced seven', level: 2, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const L = shuffle(r, balanced(r, ri(r, 30, 70), 3));
    return withText(`Which measure of center fits the data ${L.join(', ')} best, the mean or the median?`, L);
  } },
  { name: 'one far value of eight', level: 2, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const c = cluster(r, 7, ri(r, 20, 40), 8), far = Math.max(...c) + ri(r, 40, 90), L = shuffle(r, c.concat([far]));
    return withText(centerQ(L), L);
  } },
  { name: 'balanced eight', level: 2, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const c = ri(r, 40, 90), ds = [1, 2, 3, 5].map((d, i) => d + (i ? ri(r, 0, 1) : 0)), L = [];
    ds.forEach((d) => { L.push(c - d, c + d); });
    return withText(centerQ(shuffle(r, L)), L);
  } },
  { name: 'commute minutes', level: 2, topic: 'word', word: true, moves: ['classify', 'compare'], make(r) {
    const out = r() < 0.5, L = out ? shuffle(r, cluster(r, 6, ri(r, 10, 20), 6).concat([ri(r, 70, 95)])) : shuffle(r, balanced(r, ri(r, 15, 30), 3));
    return withStory('Minutes to school', 'Minutos a la escuela', `Seven students time their trip to school. The minutes are ${L.join(', ')}. Which center describes the trips best, the mean or the median?`, `Siete estudiantes miden su viaje a la escuela. Los minutos son ${L.join(', ')}. ¿Qué centro describe mejor los viajes, la media o la mediana?`, L);
  } },
  // ---- level 3: balanced but spread out, lopsided with no single far value, a far value among larger numbers
  { name: 'balanced, spread out', level: 3, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const c = ri(r, 50, 80), L = [c].concat([3, 7, 12, 20].map((d) => d + ri(r, 0, 2)).reduce((a, d) => a.concat([c - d, c + d]), []));
    return withText(centerQ(shuffle(r, L)), L);
  } },
  { name: 'lopsided, no outlier', level: 3, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const b = ri(r, 1, 30), L = [b, b, b + 1, b + 1, b + 1, b + 2].concat([b + ri(r, 7, 9), b + ri(r, 10, 12), b + ri(r, 13, 15), b + ri(r, 16, 18)]);
    return withText(centerQ(L.slice().sort((p, q) => p - q)), L);
  } },
  { name: 'far value, big numbers', level: 3, topic: 'number', moves: ['classify', 'compare'], make(r) {
    const c = cluster(r, 8, ri(r, 150, 250), 30), far = Math.max(...c) + ri(r, 300, 600), L = shuffle(r, c.concat([far]));
    return withText(`Which center is better for the data ${L.join(', ')}: the mean or the median?`, L);
  } },
  { name: 'house prices', level: 3, topic: 'word', word: true, moves: ['classify', 'compare'], make(r) {
    const c = cluster(r, 6, ri(r, 180, 260), 40), far = ri(r, 900, 1400), L = shuffle(r, c.concat([far]));
    return withStory('Prices on one street', 'Precios en una calle', `Seven houses on a street sold this year. Their prices, in thousands of dollars, are ${L.join(', ')}. Which center describes a typical price best, the mean or the median?`, `Siete casas de una calle se vendieron este año. Sus precios, en miles de dólares, son ${L.join(', ')}. ¿Qué centro describe mejor un precio típico, la media o la mediana?`, L);
  } }
];

module.exports = { T };
