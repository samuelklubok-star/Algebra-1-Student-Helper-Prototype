/*
 * Part 3 templates, extension 11 (exponential expressions as answers): the engine's kind 'expwrite' reads a problem
 * that asks for an exponential function (two points, a table, a short story) or a geometric sequence's formula, and
 * finishes the work at a number times a power. See scripts/content-templates-part2.js for the shape.
 *
 * exp-write-points: easy, two points at x = 0 and 1; typical, a table x: 0, 1, 2, 3 or two points two steps apart;
 * harder, a growth or decay story (a percent, doubles, is cut in half; the hidden target is the story the engine reads,
 * the student sees the story in English or Spanish) and a table whose factor is a fraction.
 * seq-geom-write: easy, the explicit formula from a list with a whole ratio; typical, a negative or a fraction ratio;
 * harder, the recursive formula.
 * Planted mistakes: add-vs-multiply (the difference used as the factor, or a straight line), rate-start-swap (the start
 * and the factor swapped), growth-factor-rate (the percent used as the factor) and arithmetic (a division slip).
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { M, n, ri, pick, story, dec } = H;
const T = {};
const pow = (b, k) => Math.pow(b, k);
const list = (xs) => xs.map(n).join(', ');
// a factor or a ratio as written in a formula: (3), (−2), (1/3), (−1/2)
const par = (num, den) => '(' + (den === 1 ? n(num) : n(num) + '/' + den) + ')';
// a straight line "a + dx" / "a − dx"
const line = (a, d, v) => d >= 0 ? `${a} + ${d}${v}` : `${a} ${M} ${-d}${v}`;

// ======================================================================= exponential: two points, a table, a story
T['exp-write-points'] = [
  // ---- easy: two points at x = 0 and x = 1
  { name: 'two points, the difference as the factor', level: 1, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 15), b = ri(r, 2, 7), y1 = a * b, d = y1 - a;
    if (d === b) return null;
    return { text: `Write the exponential function through (0, ${a}) and (1, ${y1})`,
      solution: [`b = ${y1}/${a}`, `y = ${a}(${b})^x`],
      sample: [`b = ${y1}/${a}`, `y = ${a}(${d})^x`], mistake: 'add-vs-multiply' };
  } },
  { name: 'two points, start and factor swapped', level: 1, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 15), b = ri(r, 2, 7), y1 = a * b;
    if (a === b) return null;
    return { text: `Write an exponential function through (0, ${a}) and (1, ${y1})`,
      solution: [`b = ${y1}/${a}`, `f(x) = ${a}(${b})^x`],
      sample: [`b = ${y1}/${a}`, `f(x) = ${b}(${a})^x`], mistake: 'rate-start-swap' };
  } },
  { name: 'two points, a fraction factor', level: 1, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const k = pick(r, [2, 3, 4, 5]), y1 = ri(r, 2, 12), a = y1 * k, d = y1 - a;
    return { text: `Write the exponential function through (0, ${a}) and (1, ${y1})`,
      solution: [`b = ${y1}/${a}`, `y = ${a}(1/${k})^x`],
      sample: [`b = ${y1}/${a}`, `y = ${line(a, d, 'x')}`], mistake: 'add-vs-multiply' };
  } },
  // ---- typical: a table x: 0, 1, 2, 3, or two points two steps apart
  { name: 'table, a straight line', level: 2, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 12), b = pick(r, [2, 3, 4]), ys = [0, 1, 2, 3].map((x) => a * pow(b, x));
    return { text: `Write an exponential function for the table x: 0, 1, 2, 3; y: ${list(ys)}`,
      solution: [`b = ${ys[1]}/${ys[0]}`, `y = ${a}(${b})^x`],
      sample: [`b = ${ys[1]}/${ys[0]}`, `y = ${line(a, ys[1] - a, 'x')}`], mistake: 'add-vs-multiply' };
  } },
  { name: 'table, a division slip', level: 2, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 12), b = pick(r, [2, 3, 4, 5]), ys = [0, 1, 2, 3].map((x) => a * pow(b, x));
    return { text: `Write an exponential function for the table x: 0, 1, 2, 3; y: ${list(ys)}`,
      solution: [`${ys[2]}/${ys[1]} = ${b}`, `y = ${a}(${b})^x`],
      sample: [`${ys[2]}/${ys[1]} = ${b + 1}`, `y = ${a}(${b + 1})^x`], mistake: 'arithmetic' };
  } },
  { name: 'two points two steps apart', level: 2, topic: 'exponential', moves: ['substitute', 'undo-mult-div', 'substitute'], make(r) {
    const a = ri(r, 2, 10), b = ri(r, 2, 6), y2 = a * b * b;
    if (a === b) return null;
    return { text: `Write an exponential function through (0, ${a}) and (2, ${y2})`,
      solution: [`${a}b^2 = ${y2}`, `b^2 = ${b * b}`, `y = ${a}(${b})^x`],
      sample: [`${a}b^2 = ${y2}`, `b^2 = ${b * b}`, `y = ${b}(${a})^x`], mistake: 'rate-start-swap' };
  } },
  // ---- harder: growth and decay stories (the target is the story the engine reads), a fraction factor in a table
  { name: 'doubling or halving story', level: 3, topic: 'word', word: true, moves: ['write-equation'], make(r) {
    // the change fits the setting: bacteria and a shared photo double or triple, a medicine in the blood is cut in half
    const grow = r() < 0.6;
    const [verb, verbEs, fac] = grow ? pick(r, [['doubles', 'se duplica', 2], ['triples', 'se triplica', 3]]) : ['is cut in half', 'se reduce a la mitad', 0.5];
    const A = grow ? pick(r, [3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50]) : pick(r, [64, 96, 128, 160, 200, 240, 256, 320, 400, 500, 640, 800]);
    const set = grow ? pick(r, [
      ['Bacteria in a dish', 'Bacterias en un plato', `A dish starts with ${A} bacteria. The number of bacteria ${verb} every hour.`, `Un plato empieza con ${A} bacterias. El número de bacterias ${verbEs} cada hora.`, 'hour', 'horas', 'B', 'h'],
      ['A shared photo', 'Una foto compartida', `${A} students have seen a photo. The number who have seen it ${verb} every day.`, `${A} estudiantes han visto una foto. El número que la ha visto ${verbEs} cada día.`, 'day', 'días', 'N', 'd']])
      : pick(r, [
        ['Medicine in the blood', 'Medicina en la sangre', `A patient takes ${A} milligrams of a medicine. The amount in the blood ${verb} every hour.`, `Un paciente toma ${A} miligramos de una medicina. La cantidad en la sangre ${verbEs} cada hora.`, 'hour', 'horas', 'A', 'h'],
        ['Water in a tank', 'Agua en un tanque', `A leaking tank holds ${A} gallons of water. The amount of water ${verb} every day.`, `Un tanque con una fuga tiene ${A} galones de agua. La cantidad de agua ${verbEs} cada día.`, 'day', 'días', 'W', 'd']]);
    const [title, titleEs, s, sEs, unit, unitEs, F, v] = set;
    const d = grow ? A * fac - A : -(A / 2);
    return Object.assign(story(title, titleEs, `${s} Let ${v} be the number of ${unit}s. Write a function ${F}(${v}).`, `${sEs} Sea ${v} el número de ${unitEs}. Escribe una función ${F}(${v}).`,
      `An amount of ${A} ${verb} every ${unit}. Let ${v} be the number of ${unit}s. Write a function ${F}(${v}).`),
    { solution: [`${F}(${v}) = ${A}${grow ? '(' + fac + ')' : '(1/2)'}^${v}`], sample: [`${F}(${v}) = ${line(A, d, v)}`], mistake: 'add-vs-multiply' });
  } },
  { name: 'percent growth story', level: 3, topic: 'word', word: true, moves: ['percent-decimal', 'substitute'], make(r) {
    const p = pick(r, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25]), A = pick(r, [100, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 5000]);
    const set = pick(r, [
      ['A growing town', 'Un pueblo que crece', `A town has ${A} people. Its population grows by ${p}% every year.`, `Un pueblo tiene ${A} habitantes. Su población crece un ${p}% cada año.`, 'year', 'años', 'P'],
      ['A savings account', 'Una cuenta de ahorros', `Ana puts $${A} in a savings account. The balance grows by ${p}% every year.`, `Ana pone $${A} en una cuenta de ahorros. El saldo crece un ${p}% cada año.`, 'year', 'años', 'B'],
      ['Video views', 'Vistas de un video', `A video has ${A} views. The number of views grows by ${p}% every day.`, `Un video tiene ${A} vistas. El número de vistas crece un ${p}% cada día.`, 'day', 'días', 'V'],
      ['A garden club', 'Un club de jardinería', `A garden club has ${A} members. Membership grows by ${p}% every month.`, `Un club de jardinería tiene ${A} miembros. El número de miembros crece un ${p}% cada mes.`, 'month', 'meses', 'M']]);
    const [title, titleEs, s, sEs, unit, unitEs, F] = set, v = 't', g = dec(1 + p / 100), rate = dec(p / 100);
    return Object.assign(story(title, titleEs, `${s} Let ${v} be the number of ${unit}s. Write a function ${F}(${v}).`, `${sEs} Sea ${v} el número de ${unitEs}. Escribe una función ${F}(${v}).`,
      `A count of ${A} grows by ${p}% every ${unit}. Let ${v} be the number of ${unit}s. Write a function ${F}(${v}).`),
    { solution: [`b = 1 + ${rate}`, `${F}(${v}) = ${A}(${g})^${v}`], sample: [`b = 1 + ${rate}`, `${F}(${v}) = ${A}(${rate})^${v}`], mistake: 'growth-factor-rate' });
  } },
  { name: 'percent decay story', level: 3, topic: 'word', word: true, moves: ['percent-decimal', 'substitute'], make(r) {
    const p = pick(r, [5, 10, 15, 20, 25, 30, 40]), which = ri(r, 0, 2);
    const A = pick(r, [[12000, 15000, 16000, 18000, 20000, 24000, 30000], [800, 1000, 1200, 1500, 2000, 2400, 3000, 4000], [100, 200, 400, 500, 800, 1000]][which]);
    const set = [
      ['A new car', 'Un carro nuevo', `A new car costs $${A}. Its value goes down by ${p}% every year.`, `Un carro nuevo cuesta $${A}. Su valor disminuye un ${p}% cada año.`, 'year', 'años', 'V'],
      ['A shrinking pond', 'Un estanque que se seca', `A pond holds ${A} liters of water. In the hot weather it loses ${p}% of its water every week.`, `Un estanque tiene ${A} litros de agua. Con el calor pierde un ${p}% de su agua cada semana.`, 'week', 'semanas', 'W'],
      ['A fading signal', 'Una señal que se debilita', `A phone signal is ${A} units strong at the tower. It gets ${p}% weaker every mile.`, `Una señal de teléfono tiene ${A} unidades de fuerza en la torre. Se debilita un ${p}% cada milla.`, 'mile', 'millas', 'S']][which];
    const [title, titleEs, s, sEs, unit, unitEs, F] = set, v = 't', g = dec(1 - p / 100), rate = dec(p / 100);
    return Object.assign(story(title, titleEs, `${s} Let ${v} be the number of ${unit}s. Write a function ${F}(${v}).`, `${sEs} Sea ${v} el número de ${unitEs}. Escribe una función ${F}(${v}).`,
      `A value of ${A} decreases by ${p}% every ${unit}. Let ${v} be the number of ${unit}s. Write a function ${F}(${v}).`),
    { solution: [`b = 1 ${M} ${rate}`, `${F}(${v}) = ${A}(${g})^${v}`], sample: [`b = 1 ${M} ${rate}`, `${F}(${v}) = ${A}(${rate})^${v}`], mistake: 'growth-factor-rate' });
  } },
  { name: 'table with a fraction factor, start and factor swapped', level: 3, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const k = pick(r, [2, 3, 4, 5]), last = ri(r, 1, 6), ys = [3, 2, 1, 0].map((e) => last * pow(k, e));
    if (ys[0] > 1000) return null;
    return { text: `Write an exponential function for the table x: 0, 1, 2, 3; y: ${list(ys)}`,
      solution: [`b = ${ys[1]}/${ys[0]}`, `y = ${ys[0]}(1/${k})^x`],
      sample: [`b = ${ys[1]}/${ys[0]}`, `y = (1/${k})(${ys[0]})^x`], mistake: 'rate-start-swap' };
  } },
  { name: 'two points, a fraction factor two steps apart', level: 3, topic: 'exponential', moves: ['substitute', 'undo-mult-div', 'substitute'], make(r) {
    const k = pick(r, [2, 3, 4, 5]), y2 = ri(r, 1, 9), a = y2 * k * k;
    if (a > 500) return null;
    return { text: `Write an exponential function through (0, ${a}) and (2, ${y2})`,
      solution: [`${a}b^2 = ${y2}`, `b^2 = 1/${k * k}`, `y = ${a}(1/${k})^x`],
      sample: [`${a}b^2 = ${y2}`, `b^2 = 1/${k * k}`, `y = ${line(a, (y2 - a) / 2, 'x')}`], mistake: 'add-vs-multiply' };
  } }
];

// ======================================================================= sequences
T['seq-geom-write'] = [
  // ---- easy: the explicit formula from a list with a whole ratio
  { name: 'explicit formula from a list', level: 1, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 6), q = pick(r, [2, 3, 4, 5]), d = a * q - a;
    if (d === q) return null;   // the difference would be the ratio: no slip to plant
    const lst = [a, a * q, a * q * q, a * q * q * q].join(', ');
    return { text: `Write an explicit formula for the geometric sequence ${lst}, …`,
      solution: [`r = ${a * q}/${a}`, `a_n = ${a}(${q})^(n ${M} 1)`],
      sample: [`r = ${a * q}/${a}`, `a_n = ${a}(${d})^(n ${M} 1)`], mistake: 'add-vs-multiply' };
  } },
  { name: 'explicit formula, first term and ratio swapped', level: 1, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 12), q = pick(r, [2, 3, 4, 5, 6]);
    if (a === q || a * pow(q, 3) > 2000) return null;
    const terms = [0, 1, 2, 3].map((k) => a * pow(q, k));
    return { text: `Write an explicit formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${a}(${q})^(n ${M} 1)`],
      sample: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${q}(${a})^(n ${M} 1)`], mistake: 'rate-start-swap' };
  } },
  { name: 'explicit formula from three terms, a straight line', level: 1, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 15), q = pick(r, [2, 3, 4, 5]), terms = [0, 1, 2].map((k) => a * pow(q, k));
    return { text: `Write an explicit formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${a}(${q})^(n ${M} 1)`],
      sample: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${a} + ${terms[1] - a}(n ${M} 1)`], mistake: 'add-vs-multiply' };
  } },
  // ---- typical: a negative or a fraction ratio
  { name: 'negative ratio, the difference as the ratio', level: 2, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 1, 9), q = -pick(r, [2, 3, 4]), terms = [0, 1, 2, 3].map((k) => a * pow(q, k)), d = terms[1] - a;
    return { text: `Write an explicit formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${n(terms[1])}/${a}`, `a_n = ${a}(${n(q)})^(n ${M} 1)`],
      sample: [`r = ${n(terms[1])}/${a}`, `a_n = ${a}(${n(d)})^(n ${M} 1)`], mistake: 'add-vs-multiply' };
  } },
  { name: 'fraction ratio, first term and ratio swapped', level: 2, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const k = pick(r, [2, 3, 4, 5]), last = ri(r, 1, 8), terms = [3, 2, 1, 0].map((e) => last * pow(k, e));
    if (terms[0] > 1000) return null;
    return { text: `Write an explicit formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${terms[0]}(1/${k})^(n ${M} 1)`],
      sample: [`r = ${terms[1]}/${terms[0]}`, `a_n = (1/${k})(${terms[0]})^(n ${M} 1)`], mistake: 'rate-start-swap' };
  } },
  { name: 'fraction ratio, a straight line', level: 2, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const k = pick(r, [2, 3, 4]), last = ri(r, 2, 12), terms = [3, 2, 1, 0].map((e) => last * pow(k, e));
    if (terms[0] > 1500) return null;
    const d = terms[1] - terms[0];
    return { text: `Write an explicit formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${terms[0]}(1/${k})^(n ${M} 1)`],
      sample: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${terms[0]} ${M} ${-d}(n ${M} 1)`], mistake: 'add-vs-multiply' };
  } },
  { name: 'negative ratio, first term and ratio swapped', level: 2, topic: 'exponential', moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 9), q = -pick(r, [2, 3, 5]), terms = [0, 1, 2, 3].map((k) => a * pow(q, k));
    return { text: `Write an explicit formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${n(terms[1])}/${a}`, `a_n = ${a}(${n(q)})^(n ${M} 1)`],
      sample: [`r = ${n(terms[1])}/${a}`, `a_n = ${n(q)}(${a})^(n ${M} 1)`], mistake: 'rate-start-swap' };
  } },
  // ---- harder: the recursive formula
  { name: 'recursive formula, the difference added', level: 3, topic: 'exponential', moves: ['read-table', 'rewrite-form'], make(r) {
    const a = ri(r, 2, 12), q = pick(r, [2, 3, 4, 5]), terms = [0, 1, 2, 3].map((k) => a * pow(q, k));
    if (terms[3] > 2000) return null;
    return { text: `Write a recursive formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${terms[1]}/${terms[0]}`, `a_1 = ${a}, a_n = ${q}a_(n ${M} 1)`],
      sample: [`r = ${terms[1]}/${terms[0]}`, `a_1 = ${a}, a_n = a_(n ${M} 1) + ${terms[1] - a}`], mistake: 'add-vs-multiply' };
  } },
  { name: 'recursive formula, first term and ratio swapped', level: 3, topic: 'exponential', moves: ['read-table', 'rewrite-form'], make(r) {
    const a = ri(r, 2, 12), q = pick(r, [2, 3, 4, 5, 6]), terms = [0, 1, 2, 3].map((k) => a * pow(q, k));
    if (a === q || terms[3] > 2000) return null;
    return { text: `Write a recursive formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${terms[1]}/${terms[0]}`, `a_1 = ${a}, a_n = ${q}a_(n ${M} 1)`],
      sample: [`r = ${terms[1]}/${terms[0]}`, `a_1 = ${q}, a_n = ${a}a_(n ${M} 1)`], mistake: 'rate-start-swap' };
  } },
  { name: 'recursive formula, a negative or a fraction ratio', level: 3, topic: 'exponential', moves: ['read-table', 'rewrite-form'], make(r) {
    let terms, rr;
    if (r() < 0.5) { const a = ri(r, 1, 9), q = -pick(r, [2, 3, 4]); terms = [0, 1, 2, 3].map((k) => a * pow(q, k)); rr = n(q); }
    else { const k = pick(r, [2, 3, 4]), last = ri(r, 1, 9); terms = [3, 2, 1, 0].map((e) => last * pow(k, e)); rr = `(1/${k})`; if (terms[0] > 1000) return null; }
    const d = terms[1] - terms[0];
    return { text: `Write a recursive formula for the geometric sequence ${list(terms)}, …`,
      solution: [`r = ${n(terms[1])}/${terms[0]}`, `a_1 = ${terms[0]}, a_n = ${rr}a_(n ${M} 1)`],
      sample: [`r = ${n(terms[1])}/${terms[0]}`, `a_1 = ${terms[0]}, a_n = a_(n ${M} 1) ${d < 0 ? M + ' ' + (-d) : '+ ' + d}`], mistake: 'add-vs-multiply' };
  } }
];

// stories (the hidden target is the list; the story never says the ratio)
T['seq-geom-write'].push(
  { name: 'new app users', level: 1, topic: 'word', word: true, moves: ['read-table', 'substitute'], make(r) {
    const a = ri(r, 2, 12), q = pick(r, [2, 3, 4, 5]), terms = [0, 1, 2, 3].map((k) => a * pow(q, k));
    if (a === q || terms[3] > 2000) return null;
    return Object.assign(story('New app users', 'Usuarios nuevos de una app', `A school app gets new users each day. The numbers of new users on days 1 to 4 are ${list(terms)}. Let n be the day number. Write an explicit formula for the new users on day n.`,
      `Una app de la escuela recibe usuarios nuevos cada día. Los números de usuarios nuevos en los días 1 a 4 son ${list(terms)}. Sea n el número del día. Escribe una fórmula explícita para los usuarios nuevos del día n.`,
      `Write an explicit formula for the geometric sequence ${list(terms)}, …`),
    { solution: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${a}(${q})^(n ${M} 1)`], sample: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${q}(${a})^(n ${M} 1)`], mistake: 'rate-start-swap' });
  } },
  { name: 'a bouncing ball', level: 2, topic: 'word', word: true, moves: ['read-table', 'substitute'], make(r) {
    const k = pick(r, [2, 3]), last = ri(r, 2, 12), terms = [3, 2, 1, 0].map((e) => last * pow(k, e));
    if (terms[0] > 400) return null;
    return Object.assign(story('A bouncing ball', 'Una pelota que rebota', `A ball is dropped and bounces. Its bounce heights in centimeters are ${list(terms)}. Let n be the bounce number. Write an explicit formula for the height of bounce n.`,
      `Se deja caer una pelota y rebota. Las alturas de sus rebotes en centímetros son ${list(terms)}. Sea n el número del rebote. Escribe una fórmula explícita para la altura del rebote n.`,
      `Write an explicit formula for the geometric sequence ${list(terms)}, …`),
    { solution: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${terms[0]}(1/${k})^(n ${M} 1)`], sample: [`r = ${terms[1]}/${terms[0]}`, `a_n = ${terms[0]} ${M} ${terms[0] - terms[1]}(n ${M} 1)`], mistake: 'add-vs-multiply' });
  } },
  { name: 'rounds or cells, recursive', level: 3, topic: 'word', word: true, moves: ['read-table', 'rewrite-form'], make(r) {
    let terms, rr, set;
    if (r() < 0.5) {
      const top = pick(r, [16, 32, 64, 128]); terms = [0, 1, 2, 3].map((k) => top / pow(2, k)); rr = '(1/2)';
      set = ['A tournament', 'Un torneo', `The numbers of games in the first four rounds of a tournament are ${list(terms)}.`, `Los números de partidos en las primeras cuatro rondas de un torneo son ${list(terms)}.`,
        'Let n be the round number. Write a recursive formula for the games in round n.', 'Sea n el número de la ronda. Escribe una fórmula recursiva para los partidos de la ronda n.'];
    } else {
      const a = ri(r, 2, 12), q = pick(r, [2, 3]); terms = [0, 1, 2, 3].map((k) => a * pow(q, k)); rr = String(q);
      set = ['Cells in a dish', 'Células en un plato', `A lab counts the cells in a dish every hour. The first four counts are ${list(terms)}.`, `Un laboratorio cuenta las células de un plato cada hora. Los primeros cuatro conteos son ${list(terms)}.`,
        'Let n be the hour number. Write a recursive formula for the count in hour n.', 'Sea n el número de la hora. Escribe una fórmula recursiva para el conteo de la hora n.'];
    }
    const [title, titleEs, s, sEs, ask, askEs] = set, d = terms[1] - terms[0];
    return Object.assign(story(title, titleEs, `${s} ${ask}`, `${sEs} ${askEs}`, `Write a recursive formula for the geometric sequence ${list(terms)}, …`),
    { solution: [`r = ${terms[1]}/${terms[0]}`, `a_1 = ${terms[0]}, a_n = ${rr}a_(n ${M} 1)`], sample: [`r = ${terms[1]}/${terms[0]}`, `a_1 = ${terms[0]}, a_n = a_(n ${M} 1) ${d < 0 ? M + ' ' + (-d) : '+ ' + d}`], mistake: 'add-vs-multiply' });
  } });

module.exports = { T };
