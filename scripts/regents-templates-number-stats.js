/*
 * Regents practice templates: Number and Quantity (N) and Statistics (S), Part I multiple choice. See
 * scripts/regents-templates.js for the template shape. Original items only.
 * For a problem that is only numbers (a radical, a conversion) the engine flags every other value and calls the slip
 * "arithmetic": the template still builds each wrong choice from one real slip, named in a comment beside it.
 */
'use strict';
const { M, ri, pick, nz, gcd, n, fr, sup, pw, sum, lin, quad, fac, xs, pt, shuffle, cap, w, wEs, esMath, ask, NAMES, add } = require('./regents-templates.js').helpers;
const round = (v, d) => Math.round(v * Math.pow(10, d) + 1e-9) / Math.pow(10, d);
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const sorted = (a) => a.slice().sort((p, q) => p - q);
const median = (a) => { const s = sorted(a), k = s.length; return k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2; };
const listOf = (a) => a.map(n).join(', ');

// ---------------------------------------------------------------- number and quantity
const EQUAL_SIMPLEST = (e) => ({ story: 'Which is ' + e + ' in simplest form?', storyEs: '¿Cuál es ' + e + ' en su forma más simple?' });
add({ id: 'simplify-sqrt', part: 1, skills: ['num-simplify-sqrt'], count: 3, make(r) {
  const k = nz(r, 2, 7), m = pick(r, [2, 3, 5, 6, 7]), N = k * k * m, e = '√' + N;
  if (k === m || N % 2 !== 0) return null;
  return Object.assign({ text: 'Simplify ' + e, right: { text: k + '√' + m },
    wrong: [
      w(k * k + '√' + m, 'arithmetic'),      // the square itself taken out, not its root
      w(m + '√' + k, 'arithmetic'),          // the two numbers put in each other's place
      w(n(N / 2), 'arithmetic')              // half of the number taken for its root
    ] }, EQUAL_SIMPLEST(e));
} });

add({ id: 'add-radicals', part: 1, skills: ['num-add-sub-radicals'], count: 3, make(r) {
  const a = nz(r, 2, 7), b = nz(r, 2, 6, [a]), m = pick(r, [2, 3, 5, 7]), minus = r() < 0.4 && a > b, e = a + '√' + m + (minus ? ' ' + M + ' ' : ' + ') + b + '√' + m, c = minus ? a - b : a + b;
  if (c === 1 || a * b === c) return null;
  return Object.assign({ text: 'Simplify ' + e, right: { text: c + '√' + m },
    wrong: [
      w(c + '√' + (minus ? 0 : 2 * m), 'arithmetic'),   // the numbers under the root signs added too
      w(a * b + '√' + m, 'arithmetic'),                 // the numbers in front multiplied
      w(n(c * m), 'arithmetic'),                        // the root sign dropped
      w(a * b + '√' + 2 * m, 'arithmetic')
    ].filter((x) => !/√0/.test(x.text)) }, EQUAL_SIMPLEST(e));
} });

add({ id: 'mult-radicals', part: 1, skills: ['num-mult-div-radicals'], count: 3, make(r) {
  const [p, q, k, m] = pick(r, [[6, 10, 2, 15], [2, 6, 2, 3], [3, 6, 3, 2], [2, 10, 2, 5], [3, 15, 3, 5], [6, 15, 3, 10], [5, 10, 5, 2], [2, 14, 2, 7]]), a = nz(r, 2, 4), b = nz(r, 2, 5, [a]);
  const e = a + '√' + p + ' · ' + b + '√' + q;
  return Object.assign({ text: 'Simplify ' + e, right: { text: a * b * k + '√' + m },
    wrong: [
      w(a * b + '√' + (p + q), 'arithmetic'),          // the numbers under the root signs added
      w((a + b) * k + '√' + m, 'arithmetic'),          // the numbers in front added
      w(n(a * b * p * q), 'arithmetic'),               // the root signs dropped
      w(a * b * k * m + '', 'arithmetic')
    ] }, EQUAL_SIMPLEST(e));
} });

add({ id: 'rationalize', part: 1, skills: ['num-rationalize'], count: 3, make(r) {
  const b = pick(r, [2, 3, 5, 7]), q = nz(r, 2, 6, [b]), a = b * q, e = a + '/√' + b;
  return Object.assign({ text: 'Simplify ' + e, right: { text: q + '√' + b },
    wrong: [
      w(a + '√' + b, 'arithmetic'),                    // the top multiplied by the root, the bottom forgotten
      w(n(q), 'arithmetic'),                           // the root sign dropped
      w('√' + b + '/' + q, 'arithmetic'),              // the fraction turned over
      w(q + '√' + a, 'arithmetic')
    ] }, EQUAL_SIMPLEST(e));
} });

add({ id: 'accuracy', part: 1, skills: ['num-accuracy'], count: 3, make(r) {
  const k = pick(r, [3, 6, 7, 9, 11]), p = nz(r, 11, 97), N = pick(r, NAMES), q = p / k, r2 = round(q, 2), r1 = round(q, 1), trunc = Math.floor(q * 100) / 100, r3 = round(q, 3);
  if (p % k === 0 || round(r2 * 10, 0) === r2 * 10 || r1 === r2) return null;
  return { text: 'Simplify ' + p + ' ÷ ' + k + '. Round to the nearest hundredth.', story: N + ' cuts a ' + p + '-foot rope into ' + k + ' equal pieces. To the nearest hundredth of a foot, how long is each piece?', storyEs: N + ' corta una cuerda de ' + p + ' pies en ' + k + ' pedazos iguales. A la centésima de pie más cercana, ¿cuánto mide cada pedazo?',
    right: { text: n(r2) },
    // review finding 4c-9: the slips a student makes (rounded to tenths, cut off instead of rounded, a whole number,
    // one place too many), never the key plus or minus 0.01; cut off is left out when it is the key
    wrong: [w(n(r1), 'rounding-precision')].concat(trunc === r2 ? [] : [w(n(trunc), 'rounding-precision')]).concat([w(n(Math.round(q)), 'rounding-precision'), w(n(r3), 'rounding-precision')]) };
} });

const CONVERT = [
  { en: (a) => 'A car goes ' + a + ' miles per hour. Which expression gives its speed in feet per second?', es: (a) => 'Un carro va a ' + a + ' millas por hora. ¿Qué expresión da su rapidez en pies por segundo?', up: 5280, down: 3600 },
  { en: (a) => 'A hose fills ' + a + ' gallons per minute. Which expression gives its rate in quarts per second?', es: (a) => 'Una manguera llena ' + a + ' galones por minuto. ¿Qué expresión da su ritmo en cuartos por segundo?', up: 4, down: 60 },
  { en: (a) => 'A snail moves ' + a + ' feet per hour. Which expression gives its speed in inches per minute?', es: (a) => 'Un caracol avanza ' + a + ' pies por hora. ¿Qué expresión da su rapidez en pulgadas por minuto?', up: 12, down: 60 }
];
add({ id: 'unit-conversion', part: 1, skills: ['num-unit-conversion'], count: 3, make(r) {
  const S = pick(r, CONVERT), a = 15 * nz(r, 1, 6);
  const key = a + ' · ' + S.up + ' ÷ ' + S.down, o1 = a + ' · ' + S.down + ' ÷ ' + S.up, o2 = a + ' · ' + S.up + ' · ' + S.down, o3 = a + ' ÷ ' + S.up + ' ÷ ' + S.down;
  return ask(r, { stem: S.en(a), stemEs: S.es(a), skill: 'num-unit-conversion', key: { en: key },
    // (plain: the catalog question for inverse-operation asks what connects the number to x, and there is no x)
    wrong: [{ en: o1, tag: 'inverse-operation', plain: true }, { en: o2, tag: 'inverse-operation', plain: true }, { en: o3, tag: 'inverse-operation', plain: true }],
    proof: { text: 'Simplify ' + key, complete: [n(a * S.up / S.down)], ok: [key], wrong: [o1, o2, o3] } });
} });

// ---------------------------------------------------------------- statistics
add({ id: 'median-mc', part: 1, skills: ['stat-mean-median'], count: 3, make(r) {
  for (let t = 0; t < 40; t++) {
    const d = shuffle(r, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 20, 21, 24]).slice(0, 7), med = median(d), mn = mean(d), mid = d[3], mr = (Math.min(...d) + Math.max(...d)) / 2;
    if (mn !== Math.round(mn) || new Set([med, mn, mid, mr]).size < 4) continue;
    return { text: 'Find the median of ' + listOf(d) + '.', story: 'The numbers of minutes seven students read are ' + listOf(d) + '. What is the median?', storyEs: 'Los minutos que leyeron siete estudiantes son ' + listOf(d) + '. ¿Cuál es la mediana?', right: { text: n(med) },
      wrong: [w(n(mn), 'mean-median-mixup', 'median = ' + n(mn)), w(n(mid), 'median-unsorted', 'median = ' + n(mid)), w(n(mr), 'arithmetic', 'median = ' + n(mr))] };   // the last: halfway between the least and the greatest
  }
  return null;
} });

add({ id: 'mean-mc', part: 1, skills: ['stat-mean-median'], count: 3, make(r) {
  for (let t = 0; t < 40; t++) {
    const d = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 15, 16, 19, 20]).slice(0, 5), med = median(d), mn = mean(d), s = d.reduce((x, y) => x + y, 0), o3 = s / 4;
    if (mn !== Math.round(mn) || o3 !== Math.round(o3) || new Set([med, mn, o3]).size < 3) continue;
    const mr = (Math.min(...d) + Math.max(...d)) / 2;
    return { text: 'Find the mean of ' + listOf(d) + '.', story: 'The points a team got in five games are ' + listOf(d) + '. What is the mean?', storyEs: 'Los puntos que un equipo hizo en cinco juegos son ' + listOf(d) + '. ¿Cuál es la media?', right: { text: n(mn) },
      wrong: [w(n(med), 'mean-median-mixup', 'mean = ' + n(med)), w(n(o3), 'arithmetic', 'mean = ' + n(o3)), w(n(mr), 'arithmetic', 'mean = ' + n(mr)), w(n(d[2]), 'arithmetic', 'mean = ' + n(d[2]))] };   // the sum over one fewer; halfway between least and greatest; the value in the middle of the list as given
  }
  return null;
} });

const quart = (s) => { const k = s.length, lower = s.slice(0, Math.floor(k / 2)), upper = s.slice(Math.ceil(k / 2)); return [median(lower), median(upper)]; };
const quartIncl = (s) => { const k = s.length, lower = s.slice(0, Math.ceil(k / 2)), upper = s.slice(Math.floor(k / 2)); return [median(lower), median(upper)]; };
add({ id: 'iqr-mc', part: 1, skills: ['stat-five-number-iqr'], count: 3, make(r) {
  for (let t = 0; t < 40; t++) {
    const d = shuffle(r, [2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 18, 20, 23, 24, 27, 30]).slice(0, 7), s = sorted(d), [q1, q3] = quart(s), [i1, i3] = quartIncl(s), iqr = q3 - q1, rng = s[6] - s[0];
    if (new Set([iqr, rng, i3 - i1, q3]).size < 4) continue;
    return { text: 'Find the interquartile range of ' + listOf(d) + '.', story: 'The ages of seven dogs at a shelter are ' + listOf(d) + '. What is the interquartile range?', storyEs: 'Las edades de siete perros en un refugio son ' + listOf(d) + '. ¿Cuál es el rango intercuartil?', right: { text: n(iqr) },
      wrong: [w(n(rng), 'iqr-vs-range', 'IQR = ' + n(rng)), w(n(i3 - i1), 'quartile-include-median', 'IQR = ' + n(i3 - i1)), w(n(q3), 'arithmetic', 'IQR = ' + n(q3)), w(n(median(s)), 'arithmetic', 'IQR = ' + n(median(s)))] };   // the last two: the third quartile alone; the median
  }
  return null;
} });

add({ id: 'box-plot-iqr', part: 1, skills: ['stat-box-plot'], count: 3, make(r) {
  const mn = nz(r, 2, 12), q1 = mn + nz(r, 3, 8), md = q1 + nz(r, 2, 7), q3 = md + nz(r, 3, 9), mx = q3 + nz(r, 4, 10), iqr = q3 - q1;
  const o1 = mx - mn, o2 = mx - q1, o3 = (q1 + q3) / 2;
  if (new Set([iqr, o1, o2, o3]).size < 4) return null;
  const data = [mn, q1, q1 + 1, md, md + 1, q3, mx];   // seven values with exactly this five-number summary
  if (q1 + 1 >= md || md + 1 >= q3) return null;
  return ask(r, { stem: 'A box plot has minimum ' + mn + ', first quartile ' + q1 + ', median ' + md + ', third quartile ' + q3 + ' and maximum ' + mx + '. What is the interquartile range?',
    stemEs: 'Un diagrama de caja tiene mínimo ' + mn + ', primer cuartil ' + q1 + ', mediana ' + md + ', tercer cuartil ' + q3 + ' y máximo ' + mx + '. ¿Cuál es el rango intercuartil?', skill: 'stat-box-plot', key: { en: n(iqr) },
    wrong: [{ en: n(o1), tag: 'iqr-vs-range' }, { en: n(o2), tag: 'iqr-vs-range' }, { en: n(o3), tag: 'mixed-measures' }],
    proof: { text: 'Make a box plot of ' + listOf(shuffle(r, data)) + '. Find the IQR.', complete: ['IQR = ' + n(iqr)], wrong: [['IQR = ' + n(o1), 'iqr-vs-range'], 'IQR = ' + n(o2), 'IQR = ' + n(o3)] } });
} });

add({ id: 'histogram-count', part: 1, skills: ['stat-dot-plot-histogram'], count: 3, make(r) {
  const lo = pick(r, [20, 30]), hi = lo + 9, inside = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8]).slice(0, nz(r, 2, 3)).map((v) => lo + v);
  const d = shuffle(r, inside.concat([lo, hi + 1, lo - nz(r, 2, 9), hi + nz(r, 3, 9), lo - 10 + nz(r, 0, 4)]).concat(r() < 0.5 ? [hi + 1] : [lo]));
  const c = d.filter((v) => v >= lo && v <= hi).length, up = d.filter((v) => v === hi + 1).length, at = d.filter((v) => v === lo).length;
  const ivs = [lo - 10, lo, lo + 10].map((a) => a + '–' + (a + 9)), ivText = ivs[0] + ', ' + ivs[1] + ' and ' + ivs[2], ivEs = ivs[0] + ', ' + ivs[1] + ' y ' + ivs[2];
  return { text: 'Make a histogram of ' + listOf(d) + ' with intervals ' + ivText + '. How many values are in the interval ' + ivs[1] + '?',
    story: 'The ages of the people in a class are ' + listOf(d) + '. A histogram uses the intervals ' + ivText + '. How many ages are in the interval ' + ivs[1] + '?', storyEs: 'Las edades de las personas de una clase son ' + listOf(d) + '. Un histograma usa los intervalos ' + ivEs + '. ¿Cuántas edades hay en el intervalo ' + ivs[1] + '?',
    right: { text: n(c) },
    wrong: [w(n(c + up), 'histogram-bin-edge'), w(n(c - at), 'histogram-bin-edge'), w(n(c + up - at), ['histogram-bin-edge', 'arithmetic']), w(n(d.filter((v) => v > hi).length), ['arithmetic', 'histogram-bin-edge']), w(n(d.length), 'arithmetic')] };
} });

add({ id: 'dot-plot-mode', part: 1, skills: ['stat-dot-plot-histogram'], count: 3, make(r) {
  const m = nz(r, 1, 6), f = nz(r, 3, 4), rest = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((v) => v !== m && v !== f)).slice(0, 4), d = shuffle(r, Array(f).fill(m).concat(rest, [rest[0]]));
  const mx = Math.max(...d), md = median(d);
  if (new Set([m, f, mx, md]).size < 4) return null;
  return { text: 'Make a dot plot of ' + listOf(d) + '. Find the mode.', story: 'A dot plot shows how many pets each student has: ' + listOf(d) + '. What is the mode?', storyEs: 'Un diagrama de puntos muestra cuántas mascotas tiene cada estudiante: ' + listOf(d) + '. ¿Cuál es la moda?',
    right: { text: n(m) }, wrong: [w(n(f), 'freq-vs-value', 'mode = ' + n(f)), w(n(mx), 'arithmetic', 'mode = ' + n(mx)), w(n(md), ['arithmetic', 'mean-median-mixup'], 'mode = ' + n(md))] };   // the greatest value; the middle value
} });

const sd = (a, pop) => { const mu = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - mu) * (v - mu), 0) / (a.length - (pop ? 0 : 1))); };
add({ id: 'std-dev-mc', part: 1, skills: ['stat-std-dev'], count: 3, make(r) {
  for (let t = 0; t < 40; t++) {
    const d = shuffle(r, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]).slice(0, 5), s = sd(d), p = sd(d, true), r1 = round(s, 1), p1 = round(p, 1), other = Math.floor(s * 10) / 10 === r1 ? round(r1 + 0.1, 1) : Math.floor(s * 10) / 10;
    if (r1 === p1 || other === p1 || Math.abs(s * 10 - Math.round(s * 10)) < 0.08 || Math.abs(s * 10 - Math.floor(s * 10) - 0.5) < 0.05) continue;
    return { text: 'Find the sample standard deviation of ' + listOf(d) + '. Round to the nearest tenth.', story: 'A sample of five jars holds ' + listOf(d) + ' milliliters. To the nearest tenth, what is the sample standard deviation?',
      storyEs: 'Una muestra de cinco frascos tiene ' + listOf(d) + ' mililitros. A la décima más cercana, ¿cuál es la desviación estándar de la muestra?', right: { text: n(r1) },
      wrong: [w(n(p1), 'population-sd'), w(n(other), 'rounding-precision'), w(n(Math.round(s)), 'rounding-precision'), w(n(round(r1 - 0.1, 1)), 'rounding-precision')] };
  }
  return null;
} });

const pearson = (pts) => { const xs0 = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), mx = mean(xs0), my = mean(ys); let sxy = 0, sxx = 0, syy = 0; pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) * (x - mx); syy += (y - my) * (y - my); }); return sxy / Math.sqrt(sxx * syy); };
const scatter = (r, down) => { const b = nz(r, 5, 30), m = nz(r, 2, 5) * (down ? -1 : 1), k = 6; return Array.from({ length: k }, (_, i) => [i + 1, (down ? b + 30 : b) + m * (i + 1) + nz(r, -3, 3)]); };
add({ id: 'correlation-r-mc', part: 1, skills: ['stat-correlation-r'], count: 3, make(r) {
  const pts = scatter(r, r() < 0.5), rr = pearson(pts), r2 = round(rr, 2), r1 = round(rr, 1), tr = Math.trunc(rr * 100) / 100, other = tr === r2 ? round(r2 + (rr > 0 ? -0.01 : 0.01), 2) : tr;
  if (Math.abs(rr) > 0.994 || Math.abs(rr) < 0.6 || r1 === r2 || Math.abs(Math.abs(rr * 100) - Math.floor(Math.abs(rr * 100)) - 0.5) < 0.06) return null;
  const P = pts.map(([x, y]) => pt(x, y)).join(', '), R = (v) => 'r ≈ ' + n(v);
  return { text: 'Find the correlation coefficient r for ' + P + '. Round to the nearest hundredth.', story: 'A calculator finds the line of best fit for the points ' + P + '. To the nearest hundredth, what is the correlation coefficient?',
    storyEs: 'Una calculadora halla la recta de mejor ajuste para los puntos ' + P + '. A la centésima más cercana, ¿cuál es el coeficiente de correlación?', right: { text: R(r2) },
    wrong: [w(R(-r2), 'association-sign'), w(R(r1), 'rounding-precision'), w(R(other), 'rounding-precision')] };
} });

add({ id: 'scatter-association', part: 1, skills: ['stat-scatter-association'], count: 3, make(r) {
  const pts = scatter(r, true), P = pts.map(([x, y]) => pt(x, y)).join(', '), what = pick(r, [['hours of practice', 'mistakes made', 'horas de práctica', 'errores'], ['the price of a snack', 'snacks sold', 'el precio de una merienda', 'meriendas vendidas'], ['the age of a phone', 'its value', 'la edad de un teléfono', 'su valor']]);
  if (pearson(pts) > -0.85) return null;
  return ask(r, { stem: 'A scatter plot of ' + what[0] + ', x, and ' + what[1] + ', y, has the points ' + P + '. Which describes the plot?', stemEs: 'Un diagrama de dispersión ' + (what[2].indexOf('el ') === 0 ? 'del ' + what[2].slice(3) : 'de ' + what[2]) + ', x, y ' + what[3] + ', y, tiene los puntos ' + P + '. ¿Qué describe el diagrama?', skill: 'stat-scatter-association',
    key: { en: 'a strong negative association', es: 'una asociación negativa fuerte' },
    wrong: [{ en: 'a strong positive association', es: 'una asociación positiva fuerte', tag: 'association-sign' }, { en: 'a weak association, because y goes down', es: 'una asociación débil, porque y baja', tag: 'r-sign-strength' },
      { en: 'proof that more x makes y go down', es: 'una demostración de que más x hace bajar y', tag: 'correlation-as-cause' }],
    proof: { text: 'Make a scatter plot of ' + P + '. Describe the association.', complete: ['negative association'], wrong: [['positive association', 'association-sign'], ['weak negative association', 'r-sign-strength']] } });
} });

add({ id: 'regression-predict', part: 1, skills: ['stat-regression-line'], count: 3, make(r) {
  const m = pick(r, [1.5, 2.5, 0.5, 3.5, 4.5]), b = nz(r, 4, 20), x = 2 * nz(r, 3, 9), v = m * x + b, o1 = b * x + m, o2 = (m + b) * x, o3 = m + b + x;
  if (new Set([v, o1, o2, o3]).size < 4) return null;
  const e = 'y = ' + n(m) + 'x + ' + b;
  return ask(r, { stem: 'A line of best fit for some data is ' + e + '. What does the line predict for y when x = ' + x + '?', stemEs: 'Una recta de mejor ajuste para unos datos es ' + e + '. ¿Qué predice la recta para y cuando x = ' + x + '?', skill: 'stat-regression-line', key: { en: n(v) },
    wrong: [{ en: n(o1), tag: 'rate-start-swap' }, { en: n(o2), tag: 'order-of-operations' }, { en: n(o3), tag: 'setup-wrong-operation', plain: true }],   // plain: no story here goes "up or down"
    proof: { text: 'Evaluate ' + n(m) + 'x + ' + b + ' for x = ' + x, complete: [n(v)], wrong: [n(o1), n(o2), n(o3)] } });
} });

const FITS = [
  { en: (m, b) => 'A line of best fit, y = ' + m + 'x + ' + b + ', models the cost y, in dollars, of a cab ride of x miles. What does ' + m + ' tell you?', es: (m, b) => 'Una recta de mejor ajuste, y = ' + m + 'x + ' + b + ', modela el costo y, en dólares, de un viaje en taxi de x millas. ¿Qué te dice ' + m + '?',
    rate: ['each extra mile adds about {m} dollars to the cost', 'cada milla más suma unos {m} dólares al costo'], start: ['a ride of 0 miles costs about {m} dollars', 'un viaje de 0 millas cuesta unos {m} dólares'], input: ['a typical ride is about {m} miles long', 'un viaje típico mide unas {m} millas'], other: ['each extra mile adds about {b} dollars to the cost', 'cada milla más suma unos {b} dólares al costo'] },
  { en: (m, b) => 'A line of best fit, y = ' + m + 'x + ' + b + ', models the height y, in centimeters, of a plant after x weeks. What does ' + m + ' tell you?', es: (m, b) => 'Una recta de mejor ajuste, y = ' + m + 'x + ' + b + ', modela la altura y, en centímetros, de una planta después de x semanas. ¿Qué te dice ' + m + '?',
    rate: ['the plant grows about {m} centimeters each week', 'la planta crece unos {m} centímetros cada semana'], start: ['the plant is about {m} centimeters tall at week 0', 'la planta mide unos {m} centímetros en la semana 0'], input: ['the plant grows for about {m} weeks', 'la planta crece durante unas {m} semanas'], other: ['the plant grows about {b} centimeters each week', 'la planta crece unos {b} centímetros cada semana'] }
];
add({ id: 'interpret-fit', part: 1, skills: ['stat-interpret-slope-intercept'], count: 3, make(r) {
  const S = pick(r, FITS), m = n(pick(r, [1.5, 2.5, 3.5, 0.5, 4.5])), b = n(nz(r, 3, 12)), f = (t, tag) => Object.assign({ en: t[0].replace('{m}', m).replace('{b}', b), es: t[1].replace('{m}', m).replace('{b}', b) }, tag ? { tag } : {});
  return ask(r, { stem: S.en(m, b), stemEs: S.es(m, b), skill: 'stat-interpret-slope-intercept', key: f(S.rate),
    wrong: [f(S.start, 'rate-start-swap'), f(S.input, 'input-output-swap'), f(S.other, 'rate-start-swap')] });
} });

const LINKS = [
  ['ice cream sales', 'sunburns', 'las ventas de helado', 'las quemaduras de sol', 'eating ice cream causes sunburns', 'comer helado causa quemaduras de sol', 'sunburns make people buy ice cream', 'las quemaduras de sol hacen que la gente compre helado'],
  ['the number of books in a home', 'reading grades', 'el número de libros en una casa', 'el nivel de lectura', 'owning more books causes better reading', 'tener más libros causa una mejor lectura', 'good readers collect more books', 'los buenos lectores juntan más libros'],
  ['shoe size', 'spelling skill in a school', 'la talla de zapato', 'la ortografía en una escuela', 'bigger feet cause better spelling', 'los pies más grandes causan mejor ortografía', 'better spelling makes feet grow', 'una mejor ortografía hace crecer los pies']
];
add({ id: 'correlation-causation', part: 1, skills: ['stat-correlation-causation'], count: 3, make(r) {
  const L = pick(r, LINKS), rr = n(pick(r, [0.82, 0.88, 0.91, 0.94]));
  return ask(r, { stem: 'A study finds r = ' + rr + ' between ' + L[0] + ' and ' + L[1] + '. A writer says ' + L[4] + '. Is the writer right?', stemEs: 'Un estudio halla r = ' + rr + ' entre ' + L[2] + ' y ' + L[3] + '. Un autor dice que ' + L[5] + '. ¿Tiene razón el autor?', skill: 'stat-correlation-causation',
    key: { en: 'No, a link in data does not prove a cause', es: 'No, una relación en los datos no demuestra una causa' },
    // two "Yes" and two "No", so the key is not the odd one out by its first word; the second "No" still reads a cause
    // from the link, only the other way round (review S-4: a "No" with a false reason about r named a mix-up the
    // student never made), so the mistake's label and question fit it
    wrong: [{ en: 'Yes, a link in data proves a cause', es: 'Sí, una relación en los datos demuestra una causa', tag: 'correlation-as-cause' }, { en: 'No, the link shows that ' + L[6], es: 'No, la relación muestra que ' + L[7], tag: 'correlation-as-cause' },
      { en: 'Yes, because r is close to 1', es: 'Sí, porque r está cerca de 1', tag: 'correlation-as-cause' }] });
} });

add({ id: 'shape-center', part: 1, skills: ['stat-shape-center'], count: 3, make(r) {
  const base = nz(r, 4, 9), d = shuffle(r, [base, base + 1, base + 1, base + 2, base + 3, base + nz(r, 30, 60)]);
  return ask(r, { stem: 'The data are ' + listOf(d) + '. Which measure describes a typical value best?', stemEs: 'Los datos son ' + listOf(d) + '. ¿Qué medida describe mejor un valor típico?', skill: 'stat-shape-center',
    key: { en: 'the median, because one value is far from the others', es: 'la mediana, porque un valor está lejos de los demás' },
    wrong: [{ en: 'the mean, because one value is far from the others', es: 'la media, porque un valor está lejos de los demás', tag: 'mean-median-mixup' }, { en: 'the range, because it uses the far value', es: 'el rango, porque usa el valor lejano', tag: 'mixed-measures' },
      { en: 'the mean, because it uses every value', es: 'la media, porque usa todos los valores', tag: 'mean-median-mixup' }],
    proof: { text: 'The data is ' + listOf(d) + '. Which center is best, the mean or the median?', complete: ['median'], wrong: ['mean'] } });
} });

const GROUPS = [
  { en: ['Class A', 'Class B'], es: ['La clase A', 'La clase B'], of: ['de la clase A', 'de la clase B'], low: ['la clase A', 'la clase B'], to: 'a la clase A' },
  { en: ['Team 1', 'Team 2'], es: ['El equipo 1', 'El equipo 2'], of: ['del equipo 1', 'del equipo 2'], low: ['el equipo 1', 'el equipo 2'], to: 'al equipo 1' },
  { en: ['Store X', 'Store Y'], es: ['La tienda X', 'La tienda Y'], of: ['de la tienda X', 'de la tienda Y'], low: ['la tienda X', 'la tienda Y'], to: 'a la tienda X' }
];
add({ id: 'compare-distributions', part: 1, skills: ['stat-compare-distributions'], count: 3, make(r) {
  const G = pick(r, GROUPS), m1 = nz(r, 20, 40), m2 = m1 + nz(r, 4, 9), i2 = nz(r, 2, 5), i1 = i2 + nz(r, 5, 9), A = G.en[0], B = G.en[1];
  // group 1: the lower median and the larger range; group 2: the higher median
  return ask(r, { stem: A + ' has median ' + m1 + ' and range ' + i1 + '. ' + B + ' has median ' + m2 + ' and range ' + i2 + '. Which statement compares both the centers and the spreads?', stemEs: G.es[0] + ' tiene mediana ' + m1 + ' y rango ' + i1 + '. ' + G.es[1] + ' tiene mediana ' + m2 + ' y rango ' + i2 + '. ¿Qué afirmación compara los centros y las dispersiones?', skill: 'stat-compare-distributions',
    key: { en: B + ' has the higher median, and ' + A + ' varies more', es: G.es[1] + ' tiene la mediana más alta, y ' + G.low[0] + ' varía más' },
    wrong: [{ en: B + ' has the higher median, so ' + B + ' is better in every way', es: G.es[1] + ' tiene la mediana más alta, así que ' + G.low[1] + ' es mejor en todo', tag: 'center-only' },
      { en: 'The median of ' + A + ', ' + m1 + ', is more than the range of ' + B + ', ' + i2 + ', so ' + A + ' is ahead', es: 'La mediana ' + G.of[0] + ', ' + m1 + ', es mayor que el rango ' + G.of[1] + ', ' + i2 + ', así que ' + G.low[0] + ' va adelante', tag: 'mixed-measures' },
      { en: 'The range of ' + A + ', ' + i1 + ', is more than the range of ' + B + ', ' + i2 + ', so ' + A + ' did better', es: 'El rango ' + G.of[0] + ', ' + i1 + ', es mayor que el rango ' + G.of[1] + ', ' + i2 + ', así que ' + G.to + ' le fue mejor', tag: 'mixed-measures' }] });
} });
