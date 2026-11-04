/*
 * Part 4 templates, extension 13 (data lists): problems that give a list of numbers or (x, y) pairs and ask for a
 * statistic (src/engine.js readData / checkData). Same shape as scripts/content-templates-part2.js (which
 * scripts/content-templates.js merges in). Every problem uses the forms src/examples.js esProblem puts in Spanish
 * ("Find the median of 3, 8, 5." is "Halla la mediana de 3, 8, 5."), so the Spanish page shows them whole.
 *
 *  - stat-dot-plot-histogram: a dot plot and the mode, a count above or below a number, the range; a histogram with
 *    named intervals and the count in one of them, with a value on an interval's edge. Slips: the mode's count for the
 *    mode (freq-vs-value), a value on the edge counted in the next interval (histogram-bin-edge), a subtraction from the
 *    wrong value (arithmetic).
 *  - stat-five-number-iqr: Q1, Q3, the IQR, the range and the five-number summary (TI-84 / Regents quartiles: the median
 *    left out of both halves when the count is odd). Slips: quartile-include-median, iqr-vs-range, median-unsorted,
 *    arithmetic.
 *  - stat-box-plot: "Make a box plot of …" and the numbers the box plot is drawn from (the page draws it once the work
 *    checks out). The same slips.
 *  - stat-std-dev: the sample or population standard deviation, rounded as the problem says. Slips: population-sd (the
 *    other one), rounding-precision (rounded to a bigger place), a mean divided by one less (arithmetic).
 *  - stat-scatter-association: pairs and the direction (and strength) of the association, judged from r with the
 *    `data.strength` thresholds of src/steps-config.js; every problem's r sits well inside its band. Slip:
 *    association-sign. A one-word choice: the check-up never asks it.
 *  - stat-correlation-r: r rounded to the hundredth (or written to two places), then the association. Slips: the sign of
 *    r (association-sign), a strong negative r called weak (r-sign-strength), r rounded to the tenth (rounding-precision).
 *
 * Numbers: positive whole numbers, no list longer than 11 values, no two equal answers in a set when the shape allows.
 * Original problems. These are "fill" skills: scripts/content-gen.js gives each its own random stream, so these draws
 * never shift another skill's problems, items or examples.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const S = require('../src/engine.js');
const STEPS_CFG = require('../src/steps-config.js');
const { ri, pick, story } = H;
const T = {};

// ---------------------------------------------------------------- helpers
const asc = (a) => a.slice().sort((p, q) => p - q);
const L = (a) => a.join(', ');
const f = (v) => String(Math.round(v * 10000) / 10000);   // halves and tenths as decimals (9.5, 6.2), the way a calculator shows them
const st = (vals) => S.dataStats(vals);
// a list of k whole numbers from lo to hi, no value more than `most` times
function list(r, k, lo, hi, most) {
  for (let t = 0; t < 80; t++) {
    const out = [], cnt = {};
    while (out.length < k) { const v = ri(r, lo, hi); if ((cnt[v] || 0) < (most || 2)) { cnt[v] = (cnt[v] || 0) + 1; out.push(v); } }
    return out;
  }
  return null;
}
// a list whose quartiles all differ from their "median in both halves" values (n odd) and from the range
function oddList(r, k, lo, hi) {
  for (let t = 0; t < 80; t++) {
    const v = list(r, k, lo, hi, 1), s = st(v);
    if (s.q1 !== s.q1In && s.q3 !== s.q3In && s.iqr !== s.range && s.q1 !== s.median && s.q3 !== s.median) return v;
  }
  return null;
}
function evenList(r, k, lo, hi) {
  for (let t = 0; t < 80; t++) {
    const v = list(r, k, lo, hi, 1), s = st(v);
    if (s.iqr !== s.range && s.q1 < s.median && s.median < s.q3) return v;
  }
  return null;
}
// the five numbers as a line
const fiveLine = (s, q1, q3) => `min = ${f(s.min)}, Q1 = ${f(q1 == null ? s.q1 : q1)}, median = ${f(s.median)}, Q3 = ${f(q3 == null ? s.q3 : q3)}, max = ${f(s.max)}`;
// a value to `d` places, rounded
const fix = (v, d) => (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d);
const sharp = (v, d) => { const x = v * Math.pow(10, d), fr = x - Math.floor(x); return Math.abs(fr - 0.5) > 0.08 && fr > 0.04 && fr < 0.96; };   // fair to round: not on a half, not already exact

// ======================================================================= dot plots and histograms
// a list with one clear mode (it appears m times, every other value at most m − 1 times), the mode's count not a value
function modeList(r, k, lo, hi) {
  for (let t = 0; t < 80; t++) {
    const m = ri(r, 3, 4), mode = ri(r, lo + 1, hi - 1), rest = list(r, k - m, lo, hi, m - 1);
    if (!rest || rest.indexOf(mode) >= 0 || rest.indexOf(m) >= 0 || mode === m) continue;
    const v = rest.concat(Array(m).fill(mode));
    const order = v.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    const s = st(order);
    if (s.modes.length === 1 && s.modes[0] === mode) return { v: order, mode, m };
  }
  return null;
}
// a count above a number c that is itself a value (so "at least" and "greater than" differ)
function countSpec(r, v) {
  const s = asc(v), c = s[ri(r, 2, s.length - 3)];
  return { c, gt: v.filter((x) => x > c).length, ge: v.filter((x) => x >= c).length, lt: v.filter((x) => x < c).length, le: v.filter((x) => x <= c).length };
}
// histogram data: k values over `bins` intervals of width w starting at a, with a value on the asked interval's top edge
// + 1 (the next interval's start) and one on its bottom edge
function histData(r, a, w, bins, k) {
  for (let t = 0; t < 80; t++) {
    const pickBin = ri(r, 1, bins - 2), lo = a + pickBin * w, hi = lo + w - 1;
    const v = [lo, hi + 1];
    while (v.length < k) { const x = ri(r, a, a + bins * w - 1); if (v.filter((y) => y === x).length < 2) v.push(x); }
    const inside = v.filter((x) => x >= lo && x <= hi).length;
    if (inside < 3) continue;
    const order = v.map((x) => [r(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    const intervals = []; for (let b = 0; b < bins; b++) intervals.push(`${a + b * w}–${a + b * w + w - 1}`);
    return { v: order, lo, hi, inside, intervals };
  }
  return null;
}
const ivText = (iv) => iv.slice(0, -1).join(', ') + ' and ' + iv[iv.length - 1];
const ivTextEs = (iv) => iv.slice(0, -1).join(', ') + ' y ' + iv[iv.length - 1];

T['stat-dot-plot-histogram'] = [
  // ---- level 1: the mode of a dot plot, a count above a value
  { name: 'dot plot mode', level: 1, topic: 'number', moves: ['plot', 'compute-statistic'], make(r) {
    const M = modeList(r, 8, 2, 9); if (!M) return null;
    return { text: `Make a dot plot of ${L(M.v)}. Find the mode.`, solution: [L(asc(M.v)), `mode = ${M.mode}`], sample: [L(asc(M.v)), `mode = ${M.m}`], mistake: 'freq-vs-value' };
  } },
  { name: 'dot plot greater than', level: 1, topic: 'number', moves: ['plot', 'compute-statistic'], make(r) {
    const v = list(r, 8, 1, 12, 2), c = countSpec(r, v); if (c.gt === c.ge || c.gt < 3) return null;
    return { text: `Make a dot plot of ${L(v)}. How many values are greater than ${c.c}?`, solution: [L(asc(v)), String(c.gt)], sample: [L(asc(v)), String(c.ge)], mistake: 'histogram-bin-edge' };
  } },
  { name: 'pets', level: 1, topic: 'word', word: true, moves: ['plot', 'compute-statistic'], make(r) {
    const M = modeList(r, 8, 0, 6); if (!M) return null;
    return Object.assign(story('Pets at home', 'Mascotas en casa',
      `Eight students said how many pets they have: ${L(M.v)}. Make a dot plot of the data. What is the mode?`,
      `Ocho estudiantes dijeron cuántas mascotas tienen: ${L(M.v)}. Haz un diagrama de puntos de los datos. ¿Cuál es la moda?`,
      `Make a dot plot of ${L(M.v)}. Find the mode.`), { solution: [L(asc(M.v)), `mode = ${M.mode}`], sample: [L(asc(M.v)), `mode = ${M.m}`], mistake: 'freq-vs-value' });
  } },
  // ---- level 2: the range of a dot plot, a count in a histogram's interval
  { name: 'dot plot range', level: 2, topic: 'number', moves: ['plot', 'compute-statistic'], make(r) {
    const v = list(r, 9, 3, 20, 2), s = asc(v); if (s[1] === s[0]) return null;
    const R = s[8] - s[0], bad = s[8] - s[1];
    return { text: `Make a dot plot of ${L(v)}. Find the range.`, solution: [L(s), `range = ${s[8]} − ${s[0]} = ${R}`], sample: [L(s), `range = ${s[8]} − ${s[1]} = ${bad}`], mistake: 'arithmetic' };
  } },
  { name: 'histogram count', level: 2, topic: 'number', moves: ['plot', 'compute-statistic'], make(r) {
    const a = pick(r, [10, 20, 30]), D = histData(r, a, 10, 3, 8); if (!D) return null;
    return { text: `Make a histogram of ${L(D.v)} with intervals ${ivText(D.intervals)}. How many values are in the interval ${D.lo}–${D.hi}?`,
      solution: [L(asc(D.v)), String(D.inside)], sample: [L(asc(D.v)), String(D.inside + 1)], mistake: 'histogram-bin-edge' };
  } },
  { name: 'party ages', level: 2, topic: 'word', word: true, moves: ['plot', 'compute-statistic'], make(r) {
    const D = histData(r, 10, 10, 4, 9); if (!D) return null;
    return Object.assign(story('Ages at a party', 'Edades en una fiesta',
      `The ages of nine people at a party are ${L(D.v)}. Make a histogram with intervals ${ivText(D.intervals)}. How many people are in the interval ${D.lo}–${D.hi}?`,
      `Las edades de nueve personas en una fiesta son ${L(D.v)}. Haz un histograma con intervalos ${ivTextEs(D.intervals)}. ¿Cuántas personas hay en el intervalo ${D.lo}–${D.hi}?`,
      `Make a histogram of ${L(D.v)} with intervals ${ivText(D.intervals)}. How many values are in the interval ${D.lo}–${D.hi}?`),
    { solution: [L(asc(D.v)), String(D.inside)], sample: [L(asc(D.v)), String(D.inside + 1)], mistake: 'histogram-bin-edge' });
  } },
  // ---- level 3: at least / at most, a histogram with four intervals
  { name: 'dot plot at least', level: 3, topic: 'number', moves: ['plot', 'compute-statistic'], make(r) {
    const v = list(r, 10, 4, 18, 2), c = countSpec(r, v); if (c.gt === c.ge || c.ge < 3) return null;
    return { text: `Make a dot plot of ${L(v)}. How many values are at least ${c.c}?`, solution: [L(asc(v)), String(c.ge)], sample: [L(asc(v)), String(c.gt)], mistake: 'histogram-bin-edge' };
  } },
  { name: 'dot plot at most', level: 3, topic: 'number', moves: ['plot', 'compute-statistic'], make(r) {
    const v = list(r, 10, 4, 18, 2), c = countSpec(r, v); if (c.lt === c.le || c.le < 3) return null;
    return { text: `Make a dot plot of ${L(v)}. How many values are at most ${c.c}?`, solution: [L(asc(v)), String(c.le)], sample: [L(asc(v)), String(c.lt)], mistake: 'histogram-bin-edge' };
  } },
  { name: 'histogram four intervals', level: 3, topic: 'number', moves: ['plot', 'compute-statistic'], make(r) {
    const a = pick(r, [40, 50, 60]), D = histData(r, a, 10, 4, 10); if (!D) return null;
    return { text: `Make a histogram of ${L(D.v)} with intervals ${ivText(D.intervals)}. How many values are in the interval ${D.lo}–${D.hi}?`,
      solution: [L(asc(D.v)), String(D.inside)], sample: [L(asc(D.v)), String(D.inside + 1)], mistake: 'histogram-bin-edge' };
  } },
  { name: 'test scores', level: 3, topic: 'word', word: true, moves: ['plot', 'compute-statistic'], make(r) {
    const D = histData(r, 60, 10, 4, 10); if (!D) return null;
    return Object.assign(story('Test scores', 'Notas de un examen',
      `Ten test scores are ${L(D.v)}. Make a histogram with intervals ${ivText(D.intervals)}. How many scores are in the interval ${D.lo}–${D.hi}?`,
      `Diez notas de un examen son ${L(D.v)}. Haz un histograma con intervalos ${ivTextEs(D.intervals)}. ¿Cuántas notas hay en el intervalo ${D.lo}–${D.hi}?`,
      `Make a histogram of ${L(D.v)} with intervals ${ivText(D.intervals)}. How many values are in the interval ${D.lo}–${D.hi}?`),
    { solution: [L(asc(D.v)), String(D.inside)], sample: [L(asc(D.v)), String(D.inside + 1)], mistake: 'histogram-bin-edge' });
  } }
];

// ======================================================================= five-number summary and IQR (and box plots)
// the templates of both skills: `lead` is "Find the … of" or "Make a box plot of …. Find the …"
function fiveTemplates(box) {
  const ask = (what, v) => (box ? `Make a box plot of ${L(v)}. Find the ${what}.` : `Find the ${what} of ${L(v)}.`);
  return [
    // ---- level 1
    { name: 'first quartile, odd', level: 1, topic: 'number', moves: ['compute-statistic'], make(r) {
      const v = oddList(r, 7, 2, 30); if (!v) return null; const s = st(v);
      return { text: box ? ask('five-number summary', v) : ask('first quartile', v),
        solution: box ? [L(s.sorted), `lower half: ${L(s.lower)}`, fiveLine(s)] : [L(s.sorted), `lower half: ${L(s.lower)}`, `Q1 = ${f(s.q1)}`],
        sample: [L(s.sorted), `lower half: ${L(s.lowerIn)}`], mistake: 'quartile-include-median' };
    } },
    { name: 'IQR, even', level: 1, topic: 'number', moves: ['compute-statistic'], make(r) {
      const v = evenList(r, 8, 1, 25); if (!v) return null; const s = st(v);
      return { text: ask(box ? 'IQR' : 'interquartile range', v), solution: [L(s.sorted), `Q1 = ${f(s.q1)}, Q3 = ${f(s.q3)}`, `IQR = ${f(s.q3)} − ${f(s.q1)} = ${f(s.iqr)}`],
        sample: [L(s.sorted), `Q1 = ${f(s.q1)}, Q3 = ${f(s.q3)}`, `IQR = ${f(s.max)} − ${f(s.min)} = ${f(s.range)}`], mistake: 'iqr-vs-range' };
    } },
    { name: box ? 'bean plants, box' : 'bean plants', level: 1, topic: 'word', word: true, moves: ['compute-statistic'], make(r) {
      const v = evenList(r, 8, 4, 30); if (!v) return null; const s = st(v);
      return Object.assign(story(box ? 'Bean plants in a box plot' : 'Bean plants', box ? 'Plantas de frijol en un diagrama de caja' : 'Plantas de frijol',
        box ? `Eight bean plants grew ${L(v)} cm. Make a box plot of the heights. What is the IQR?` : `Eight bean plants grew ${L(v)} cm. What is the interquartile range of the heights?`,
        box ? `Ocho plantas de frijol crecieron ${L(v)} cm. Haz un diagrama de caja de las alturas. ¿Cuál es el rango intercuartílico?` : `Ocho plantas de frijol crecieron ${L(v)} cm. ¿Cuál es el rango intercuartílico de las alturas?`,
        ask(box ? 'IQR' : 'interquartile range', v)),
      { solution: [L(s.sorted), `Q1 = ${f(s.q1)}, Q3 = ${f(s.q3)}`, `IQR = ${f(s.q3)} − ${f(s.q1)} = ${f(s.iqr)}`],
        sample: [L(s.sorted), `Q1 = ${f(s.q1)}, Q3 = ${f(s.q3)}`, `IQR = ${f(s.max)} − ${f(s.min)} = ${f(s.range)}`], mistake: 'iqr-vs-range' });
    } },
    // ---- level 2
    { name: 'IQR, odd', level: 2, topic: 'number', moves: ['compute-statistic'], make(r) {
      const v = oddList(r, 9, 5, 40); if (!v) return null; const s = st(v);
      return { text: ask(box ? 'IQR' : 'interquartile range', v), solution: [L(s.sorted), `Q1 = ${f(s.q1)}, Q3 = ${f(s.q3)}`, `IQR = ${f(s.q3)} − ${f(s.q1)} = ${f(s.iqr)}`],
        sample: [L(s.sorted), `Q1 = ${f(s.q1In)}, Q3 = ${f(s.q3In)}`], mistake: 'quartile-include-median' };
    } },
    { name: 'five numbers, odd', level: 2, topic: 'number', moves: ['compute-statistic'], make(r) {
      const v = oddList(r, 9, 10, 60); if (!v) return null; const s = st(v);
      return { text: ask('five-number summary', v), solution: [L(s.sorted), fiveLine(s)], sample: [L(s.sorted), fiveLine(s, s.q1In, s.q3In)], mistake: 'quartile-include-median' };
    } },
    { name: box ? 'minutes of homework, box' : 'minutes of homework', level: 2, topic: 'word', word: true, moves: ['compute-statistic'], make(r) {
      const v = oddList(r, 9, 10, 60); if (!v) return null; const s = st(v);
      return Object.assign(story(box ? 'Homework in a box plot' : 'Minutes of homework', box ? 'Tarea en un diagrama de caja' : 'Minutos de tarea',
        box ? `Nine students spent ${L(v)} minutes on homework. Make a box plot of the times. Give the five-number summary.` : `Nine students spent ${L(v)} minutes on homework. Give the five-number summary of the times.`,
        box ? `Nueve estudiantes pasaron ${L(v)} minutos haciendo tarea. Haz un diagrama de caja de los tiempos. Da el resumen de cinco números.` : `Nueve estudiantes pasaron ${L(v)} minutos haciendo tarea. Da el resumen de cinco números de los tiempos.`,
        ask('five-number summary', v)), { solution: [L(s.sorted), fiveLine(s)], sample: [L(s.sorted), fiveLine(s, s.q1In, s.q3In)], mistake: 'quartile-include-median' });
    } },
    // ---- level 3
    { name: 'range and IQR', level: 3, topic: 'number', moves: ['compute-statistic'], make(r) {
      const v = evenList(r, 10, 12, 70); if (!v) return null; const s = st(v);
      return { text: box ? `Make a box plot of ${L(v)}. Find the range and the interquartile range.` : `Find the range and the interquartile range of ${L(v)}.`,
        solution: [L(s.sorted), `Q1 = ${f(s.q1)}, Q3 = ${f(s.q3)}`, `range = ${f(s.max)} − ${f(s.min)} = ${f(s.range)}, IQR = ${f(s.q3)} − ${f(s.q1)} = ${f(s.iqr)}`],
        sample: [L(s.sorted), `Q1 = ${f(s.q1)}, Q3 = ${f(s.q3)}`, `range = ${f(s.max)} − ${f(s.min)} = ${f(s.range)}, IQR = ${f(s.q3)} − ${f(s.q1)} = ${f(s.iqr + pick(r, [1, -1]))}`], mistake: 'arithmetic' };
    } },
    { name: 'five numbers, unsorted middle', level: 3, topic: 'number', moves: ['compute-statistic'], make(r) {
      const v = oddList(r, 11, 20, 90); if (!v) return null; const s = st(v);
      if (s.unsortedMiddle === s.median || s.unsortedMiddle === s.mean) return null;
      return { text: ask('five-number summary', v), solution: [L(s.sorted), fiveLine(s)], sample: [`median = ${f(s.unsortedMiddle)}`], mistake: 'median-unsorted' };
    } },
    { name: box ? 'race times, box' : 'race times', level: 3, topic: 'word', word: true, moves: ['compute-statistic'], make(r) {
      const v = oddList(r, 11, 20, 60); if (!v) return null; const s = st(v);
      return Object.assign(story(box ? 'Race times in a box plot' : 'Race times', box ? 'Tiempos de carrera en un diagrama de caja' : 'Tiempos de carrera',
        box ? `Eleven runners finished in ${L(v)} minutes. Make a box plot of the times. What is the IQR?` : `Eleven runners finished in ${L(v)} minutes. What is the interquartile range of the times?`,
        box ? `Once corredores terminaron en ${L(v)} minutos. Haz un diagrama de caja de los tiempos. ¿Cuál es el rango intercuartílico?` : `Once corredores terminaron en ${L(v)} minutos. ¿Cuál es el rango intercuartílico de los tiempos?`,
        ask(box ? 'IQR' : 'interquartile range', v)),
      { solution: [L(s.sorted), `Q1 = ${f(s.q1)}, Q3 = ${f(s.q3)}`, `IQR = ${f(s.q3)} − ${f(s.q1)} = ${f(s.iqr)}`], sample: [L(s.sorted), `Q1 = ${f(s.q1In)}, Q3 = ${f(s.q3In)}`], mistake: 'quartile-include-median' });
    } }
  ];
}
T['stat-five-number-iqr'] = fiveTemplates(false);
T['stat-box-plot'] = fiveTemplates(true);

// ======================================================================= standard deviation
// a list whose sample and population standard deviations round apart at d places, and are fair to round there
function sdList(r, k, lo, hi, d) {
  for (let t = 0; t < 120; t++) {
    const v = list(r, k, lo, hi, 2), s = st(v);
    if (!Number.isInteger(s.mean * 10) || !sharp(s.s, d) || !sharp(s.sigma, d) || fix(s.s, d) === fix(s.sigma, d)) continue;
    if (fix(s.s, d - 1 >= 0 ? d - 1 : 0) === fix(s.s, d) || !sharp(s.s, d - 1)) continue;
    return v;
  }
  return null;
}
const PLACE = { 1: 'Round to the nearest tenth.', 2: 'Round to the nearest hundredth.' };
T['stat-std-dev'] = [
  // ---- level 1: five values, to the tenth
  { name: 'sample, tenth', level: 1, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 5, 2, 15, 1); if (!v) return null; const s = st(v);
    return { text: `Find the sample standard deviation of ${L(v)}. ${PLACE[1]}`, solution: [`mean = ${f(s.mean)}`, `s ≈ ${fix(s.s, 1)}`], sample: [`mean = ${f(s.mean)}`, `s ≈ ${fix(s.sigma, 1)}`], mistake: 'population-sd' };
  } },
  { name: 'population, tenth', level: 1, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 5, 3, 18, 1); if (!v) return null; const s = st(v);
    return { text: `Find the population standard deviation of ${L(v)}. ${PLACE[1]}`, solution: [`mean = ${f(s.mean)}`, `σ ≈ ${fix(s.sigma, 1)}`], sample: [`mean = ${f(s.mean)}`, `σ ≈ ${fix(s.s, 1)}`], mistake: 'population-sd' };
  } },
  { name: 'quiz scores', level: 1, topic: 'word', word: true, moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 5, 4, 10, 1); if (!v) return null; const s = st(v);
    return Object.assign(story('Quiz scores', 'Notas de una prueba corta',
      `A sample of five quiz scores is ${L(v)}. Find the sample standard deviation, rounded to the nearest tenth.`,
      `Una muestra de cinco notas de una prueba corta es ${L(v)}. Halla la desviación estándar muestral, redondeada a la décima.`,
      `Find the sample standard deviation of ${L(v)}. ${PLACE[1]}`), { solution: [`mean = ${f(s.mean)}`, `s ≈ ${fix(s.s, 1)}`], sample: [`mean = ${f(s.mean)}`, `s ≈ ${fix(s.sigma, 1)}`], mistake: 'population-sd' });
  } },
  // ---- level 2: to the hundredth, with the variance
  { name: 'sample, hundredth', level: 2, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 6, 5, 25, 2); if (!v) return null; const s = st(v), n = v.length;
    return { text: `Find the sample standard deviation of ${L(v)}. ${PLACE[2]}`, solution: [`mean = ${f(s.mean)}`, `s^2 = ${f(s.ss)}/${n - 1}`, `s ≈ ${fix(s.s, 2)}`],
      sample: [`mean = ${f(s.mean)}`, `s^2 = ${f(s.ss)}/${n - 1}`, `s ≈ ${fix(s.s, 1)}`], mistake: 'rounding-precision' };
  } },
  { name: 'population, hundredth', level: 2, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 6, 10, 30, 2); if (!v) return null; const s = st(v), n = v.length;
    return { text: `Find the population standard deviation of ${L(v)}. ${PLACE[2]}`, solution: [`mean = ${f(s.mean)}`, `σ ≈ ${fix(s.sigma, 2)}`],
      sample: [`mean = ${f(s.mean)}`, `σ ≈ ${fix(s.s, 2)}`], mistake: 'population-sd' };
  } },
  { name: 'miles walked', level: 2, topic: 'word', word: true, moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 6, 3, 15, 2); if (!v) return null; const s = st(v), n = v.length;
    return Object.assign(story('Miles walked', 'Millas caminadas',
      `Dee walked ${L(v)} miles on six days, a sample of her month. Find the sample standard deviation, rounded to the nearest hundredth.`,
      `Dee caminó ${L(v)} millas en seis días, una muestra de su mes. Halla la desviación estándar muestral, redondeada a la centésima.`,
      `Find the sample standard deviation of ${L(v)}. ${PLACE[2]}`),
    { solution: [`mean = ${f(s.mean)}`, `s^2 = ${f(s.ss)}/${n - 1}`, `s ≈ ${fix(s.s, 2)}`], sample: [`mean = ${f(s.mean)}`, `s^2 = ${f(s.ss)}/${n - 1}`, `s ≈ ${fix(s.s, 1)}`], mistake: 'rounding-precision' });
  } },
  // ---- level 3: seven or eight values, the mean first
  { name: 'sample, seven values', level: 3, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 7, 10, 40, 2); if (!v) return null; const s = st(v), n = v.length;
    const bad = s.sum / (n - 1); if (Math.abs(bad - s.median) < 1e-9) return null;
    return { text: `Find the sample standard deviation of ${L(v)}. ${PLACE[2]}`, solution: [`${v.join(' + ')} = ${s.sum}`, `mean = ${s.sum}/${n} = ${f(s.mean)}`, `s ≈ ${fix(s.s, 2)}`],
      sample: [`${v.join(' + ')} = ${s.sum}`, `mean = ${s.sum}/${n - 1}`], mistake: 'arithmetic' };
  } },
  { name: 'population, eight values', level: 3, topic: 'number', moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 8, 20, 60, 2); if (!v) return null; const s = st(v);
    return { text: `Find the population standard deviation of ${L(v)}. ${PLACE[2]}`, solution: [`mean = ${f(s.mean)}`, `σ^2 = ${f(s.ss)}/${v.length}`, `σ ≈ ${fix(s.sigma, 2)}`],
      sample: [`mean = ${f(s.mean)}`, `σ^2 = ${f(s.ss)}/${v.length}`, `σ ≈ ${fix(s.s, 2)}`], mistake: 'population-sd' };
  } },
  { name: 'bus wait', level: 3, topic: 'word', word: true, moves: ['compute-statistic', 'simplify-number'], make(r) {
    const v = sdList(r, 7, 2, 20, 2); if (!v) return null; const s = st(v), n = v.length;
    return Object.assign(story('Waiting for the bus', 'Esperando el autobús',
      `On seven mornings, a sample, Raj waited ${L(v)} minutes for the bus. Find the sample standard deviation, rounded to the nearest hundredth.`,
      `En siete mañanas, una muestra, Raj esperó ${L(v)} minutos el autobús. Halla la desviación estándar muestral, redondeada a la centésima.`,
      `Find the sample standard deviation of ${L(v)}. ${PLACE[2]}`),
    { solution: [`mean = ${f(s.mean)}`, `s ≈ ${fix(s.s, 2)}`], sample: [`mean = ${f(s.mean)}`, `s ≈ ${fix(s.sigma, 2)}`], mistake: 'population-sd' });
  } }
];

// ======================================================================= scatter plots, association and r
const BAND = STEPS_CFG.data.strength;
// pairs with x = 1..k (or a start and a step) and y on a line with noise, whose r is well inside the band asked
function pairsFor(r, k, want, dir) {
  for (let t = 0; t < 300; t++) {
    const x0 = ri(r, 1, 3), dx = ri(r, 1, 2), m = ri(r, 1, 4) * (dir === 'negative' ? -1 : 1), b = dir === 'negative' ? ri(r, 30, 45) : ri(r, 1, 8);
    const noise = want === 'strong' ? 2 : want === 'moderate' ? 6 : 10;
    const ps = []; for (let i = 0; i < k; i++) { const x = x0 + i * dx, y = m * x + b + ri(r, -noise, noise); if (y < 0) break; ps.push([x, y]); }
    if (ps.length < k) continue;
    const rv = S.dataStats(null, ps).r, a = Math.abs(rv);
    const ok = want === 'strong' ? a >= BAND.strong + 0.06 : want === 'moderate' ? a >= BAND.weak + 0.06 && a <= BAND.strong - 0.06 : a >= BAND.none + 0.06 && a <= BAND.weak - 0.06;
    if (!ok || (rv > 0) !== (dir === 'positive') || !sharp(rv, 2) || !sharp(rv, 1)) continue;
    return { ps, r: rv };
  }
  return null;
}
const P2 = (ps) => ps.map((p) => `(${p[0]}, ${p[1]})`).join(', ');
const other = (d) => (d === 'positive' ? 'negative' : 'positive');
T['stat-scatter-association'] = [
  // ---- level 1: positive or negative
  { name: 'positive or negative', level: 1, topic: 'number', moves: ['plot', 'classify'], make(r) {
    const d = pick(r, ['positive', 'negative']), Q = pairsFor(r, 5, 'strong', d); if (!Q) return null;
    return { text: `Make a scatter plot of ${P2(Q.ps)}. Is the association positive or negative?`, solution: [d], sample: [other(d)], mistake: 'association-sign' };
  } },
  { name: 'describe, strong', level: 1, topic: 'number', moves: ['plot', 'classify'], make(r) {
    const d = pick(r, ['positive', 'negative']), Q = pairsFor(r, 6, 'strong', d); if (!Q) return null;
    return { text: `Make a scatter plot of ${P2(Q.ps)}. Describe the association.`, solution: [`${d} association`], sample: [`${other(d)} association`], mistake: 'association-sign' };
  } },
  { name: 'study and scores', level: 1, topic: 'word', word: true, moves: ['plot', 'classify'], make(r) {
    const Q = pairsFor(r, 5, 'strong', 'positive'); if (!Q) return null;
    return Object.assign(story('Study time and scores', 'Estudio y notas',
      `Each pair is (hours studied, quiz score): ${P2(Q.ps)}. Make a scatter plot. Is the association positive or negative?`,
      `Cada par es (horas de estudio, nota): ${P2(Q.ps)}. Haz un diagrama de dispersión. ¿La asociación es positiva o negativa?`,
      `Make a scatter plot of ${P2(Q.ps)}. Is the association positive or negative?`), { solution: ['positive'], sample: ['negative'], mistake: 'association-sign' });
  } },
  // ---- level 2: describe, six or seven points
  { name: 'describe, seven points', level: 2, topic: 'number', moves: ['plot', 'classify'], make(r) {
    const d = pick(r, ['positive', 'negative']), Q = pairsFor(r, 7, 'strong', d); if (!Q) return null;
    return { text: `Make a scatter plot of ${P2(Q.ps)}. Describe the association.`, solution: [`${d} association`], sample: [`${other(d)} association`], mistake: 'association-sign' };
  } },
  { name: 'direction, moderate', level: 2, topic: 'number', moves: ['plot', 'classify'], make(r) {
    const d = pick(r, ['positive', 'negative']), Q = pairsFor(r, 7, 'moderate', d); if (!Q) return null;
    return { text: `Make a scatter plot of ${P2(Q.ps)}. Is the association positive or negative?`, solution: [d], sample: [other(d)], mistake: 'association-sign' };
  } },
  { name: 'temperature and cocoa', level: 2, topic: 'word', word: true, moves: ['plot', 'classify'], make(r) {
    const Q = pairsFor(r, 6, 'strong', 'negative'); if (!Q) return null;
    return Object.assign(story('Cold days and cocoa', 'Días fríos y chocolate',
      `Each pair is (temperature in °C, cups of cocoa sold): ${P2(Q.ps)}. Make a scatter plot. Describe the association.`,
      `Cada par es (temperatura en °C, tazas de chocolate vendidas): ${P2(Q.ps)}. Haz un diagrama de dispersión. Describe la asociación.`,
      `Make a scatter plot of ${P2(Q.ps)}. Describe the association.`), { solution: ['negative association'], sample: ['positive association'], mistake: 'association-sign' });
  } },
  // ---- level 3: direction and strength
  { name: 'direction and strength, strong', level: 3, topic: 'number', moves: ['plot', 'classify'], make(r) {
    const d = pick(r, ['positive', 'negative']), Q = pairsFor(r, 7, 'strong', d); if (!Q) return null;
    return { text: `Make a scatter plot of ${P2(Q.ps)}. Describe the direction and strength of the association.`, solution: [`strong ${d} association`], sample: [`strong ${other(d)} association`], mistake: 'association-sign' };
  } },
  { name: 'direction and strength, moderate', level: 3, topic: 'number', moves: ['plot', 'classify'], make(r) {
    const d = pick(r, ['positive', 'negative']), Q = pairsFor(r, 8, 'moderate', d); if (!Q) return null;
    return { text: `Make a scatter plot of ${P2(Q.ps)}. Describe the direction and strength of the association.`, solution: [`moderate ${d} association`], sample: [`moderate ${other(d)} association`], mistake: 'association-sign' };
  } },
  { name: 'phone age and battery', level: 3, topic: 'word', word: true, moves: ['plot', 'classify'], make(r) {
    const Q = pairsFor(r, 7, 'strong', 'negative'); if (!Q) return null;
    return Object.assign(story('Old phones, short battery', 'Teléfonos viejos, poca batería',
      `Each pair is (age of a phone in years, hours its battery lasts): ${P2(Q.ps)}. Make a scatter plot. Describe the direction and strength of the association.`,
      `Cada par es (edad del teléfono en años, horas que dura la batería): ${P2(Q.ps)}. Haz un diagrama de dispersión. Describe la dirección y la fuerza de la asociación.`,
      `Make a scatter plot of ${P2(Q.ps)}. Describe the direction and strength of the association.`), { solution: ['strong negative association'], sample: ['strong positive association'], mistake: 'association-sign' });
  } }
];

T['stat-correlation-r'] = [
  // ---- level 1: r to the hundredth
  { name: 'r, hundredth', level: 1, topic: 'number', moves: ['compute-statistic', 'interpret'], make(r) {
    const d = pick(r, ['positive', 'negative']), Q = pairsFor(r, 5, 'strong', d); if (!Q) return null;
    return { text: `Find the correlation coefficient r for ${P2(Q.ps)}. Round to the nearest hundredth.`, solution: [`r ≈ ${fix(Q.r, 2)}`], sample: [`r ≈ ${fix(-Q.r, 2)}`], mistake: 'association-sign' };
  } },
  { name: 'r, no rounding words', level: 1, topic: 'number', moves: ['compute-statistic', 'interpret'], make(r) {
    const Q = pairsFor(r, 6, 'strong', pick(r, ['positive', 'negative'])); if (!Q) return null;
    return { text: `Find the correlation coefficient r for ${P2(Q.ps)}.`, solution: [`r ≈ ${fix(Q.r, 3)}`], sample: [`r ≈ ${fix(-Q.r, 3)}`], mistake: 'association-sign' };
  } },
  { name: 'hours of sun', level: 1, topic: 'word', word: true, moves: ['compute-statistic', 'interpret'], make(r) {
    const Q = pairsFor(r, 5, 'strong', 'positive'); if (!Q) return null;
    return Object.assign(story('Hours of sun', 'Horas de sol',
      `Each pair is (hours of sun, inches a plant grew): ${P2(Q.ps)}. Find the correlation coefficient r, rounded to the nearest hundredth.`,
      `Cada par es (horas de sol, pulgadas que creció una planta): ${P2(Q.ps)}. Halla el coeficiente de correlación r, redondeado a la centésima.`,
      `Find the correlation coefficient r for ${P2(Q.ps)}. Round to the nearest hundredth.`), { solution: [`r ≈ ${fix(Q.r, 2)}`], sample: [`r ≈ ${fix(-Q.r, 2)}`], mistake: 'association-sign' });
  } },
  // ---- level 2: r, then the association it shows
  { name: 'r and the association', level: 2, topic: 'number', moves: ['compute-statistic', 'interpret'], make(r) {
    const Q = pairsFor(r, 6, 'strong', 'negative'); if (!Q) return null;
    return { text: `Find the correlation coefficient r for ${P2(Q.ps)} and describe the association. Round to the nearest hundredth.`,
      solution: [`r ≈ ${fix(Q.r, 2)}, strong negative association`], sample: [`r ≈ ${fix(Q.r, 2)}, weak negative association`], mistake: 'r-sign-strength' };
  } },
  { name: 'r, tenth slip', level: 2, topic: 'number', moves: ['compute-statistic', 'interpret'], make(r) {
    const Q = pairsFor(r, 7, 'moderate', pick(r, ['positive', 'negative'])); if (!Q) return null;
    return { text: `Find the correlation coefficient r for ${P2(Q.ps)}. Round to the nearest hundredth.`, solution: [`r ≈ ${fix(Q.r, 2)}`], sample: [`r ≈ ${fix(Q.r, 1)}`], mistake: 'rounding-precision' };
  } },
  { name: 'bike age and price', level: 2, topic: 'word', word: true, moves: ['compute-statistic', 'interpret'], make(r) {
    const Q = pairsFor(r, 6, 'strong', 'negative'); if (!Q) return null;
    return Object.assign(story('Older bikes', 'Bicicletas más viejas',
      `Each pair is (age of a bike in years, its price in tens of dollars): ${P2(Q.ps)}. Find r to the nearest hundredth and describe the association.`,
      `Cada par es (edad de una bicicleta en años, su precio en decenas de dólares): ${P2(Q.ps)}. Halla r a la centésima y describe la asociación.`,
      `Find the correlation coefficient r for ${P2(Q.ps)} and describe the association. Round to the nearest hundredth.`),
    { solution: [`r ≈ ${fix(Q.r, 2)}, strong negative association`], sample: [`r ≈ ${fix(Q.r, 2)}, weak negative association`], mistake: 'r-sign-strength' });
  } },
  // ---- level 3: seven or eight points
  { name: 'r, eight points', level: 3, topic: 'number', moves: ['compute-statistic', 'interpret'], make(r) {
    const d = pick(r, ['positive', 'negative']), Q = pairsFor(r, 8, 'moderate', d); if (!Q) return null;
    return { text: `Find the correlation coefficient r for ${P2(Q.ps)}. Round to the nearest hundredth.`, solution: [`r ≈ ${fix(Q.r, 2)}`], sample: [`r ≈ ${fix(-Q.r, 2)}`], mistake: 'association-sign' };
  } },
  { name: 'r and association, seven', level: 3, topic: 'number', moves: ['compute-statistic', 'interpret'], make(r) {
    const Q = pairsFor(r, 7, 'strong', 'negative'); if (!Q) return null;
    return { text: `Find the correlation coefficient r for ${P2(Q.ps)} and describe the association. Round to the nearest hundredth.`,
      solution: [`r ≈ ${fix(Q.r, 2)}, strong negative association`], sample: [`r ≈ ${fix(Q.r, 2)}, moderate negative association`], mistake: 'r-sign-strength' };
  } },
  { name: 'practice and puzzle time', level: 3, topic: 'word', word: true, moves: ['compute-statistic', 'interpret'], make(r) {
    const Q = pairsFor(r, 7, 'strong', 'negative'); if (!Q) return null;
    return Object.assign(story('Practice and puzzle time', 'Práctica y tiempo de rompecabezas',
      `Each pair is (days of practice, minutes to finish a puzzle): ${P2(Q.ps)}. Find r to the nearest hundredth and describe the association.`,
      `Cada par es (días de práctica, minutos para terminar un rompecabezas): ${P2(Q.ps)}. Halla r a la centésima y describe la asociación.`,
      `Find the correlation coefficient r for ${P2(Q.ps)} and describe the association. Round to the nearest hundredth.`),
    { solution: [`r ≈ ${fix(Q.r, 2)}, strong negative association`], sample: [`r ≈ ${fix(Q.r, 2)}, weak negative association`], mistake: 'r-sign-strength' });
  } }
];

// no answer may equal the number of values: the plot's words say how many values there are ("A dot plot of 9 values.")
Object.keys(T).forEach((id) => T[id].forEach((tpl) => {
  const make = tpl.make;
  tpl.make = function (r) {
    const c = make(r);
    if (!c) return null;
    const P = S.analyzeProblem(c.story ? c.target : c.text);
    if (!P.ok || P.kind !== 'data') return c;
    const A = P.data.answers, vals = [];
    Object.keys(A).forEach((k) => { if (typeof A[k] === 'number') vals.push(A[k]); else if (Array.isArray(A[k])) A[k].forEach((v) => vals.push(v)); });
    return vals.some((v) => Math.abs(v - P.data.n) < 1e-9) ? null : c;
  };
}));

module.exports = { T };
