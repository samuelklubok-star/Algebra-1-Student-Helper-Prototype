/*
 * Part 4 templates, extension 9 (Algebra 1 plan, Part 4, item 14): meaning questions in context, answered by choosing
 * one of 3 or 4 written options (src/engine.js readInterpret). See scripts/content-templates-part2.js for the shape.
 *
 * A candidate's text carries the question and its options in English and Spanish, and its own key, in markup the page
 * never shows: "<question> (A) … (B) … [es] <pregunta> (A) … [key B] [skill <id>] [tag C <mistake id>]". The options are
 * shuffled by the skill's random stream, so the key lands on every letter. Each option that is not the key may carry
 * the slip it stands for (a catalog mistake id of the skill or a skill under it); the sample plants one of those on
 * line 1 (its letter) and the solution is the key's letter. `why` / `whyEs` say why the key fits: the generated worked
 * example shows the question, the key's words and that why (scripts/content-gen.js interpretExample).
 *
 * The options of one question are the same kind of phrase (the same grammar), about the same length, so neither the
 * grammar nor the length of an option gives the key away (test/content.js measures it). Numbers and stories are
 * original. A FILL skill draws from its own random stream (scripts/content-gen.js), so these templates use `r` directly.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { ri, pick, story } = H;
const T = {};
const LETTERS = 'ABCD';
const M = '−';

// ---------------------------------------------------------------- helpers
function shuffle(r, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = out[i]; out[i] = out[j]; out[j] = t; }
  return out;
}
const money = (v) => (Number.isInteger(v) ? '$' + v : '$' + v.toFixed(2));
const num = (v) => String(v).replace(/-/g, M);
// one meaning question: o = { skill, en, es (the question), key: { en, es }, wrong: [{ en, es, tag? }], plant (index into
// wrong, a tagged one), why, whyEs } → { text, solution, sample, mistake, why, whyEs }
function mc(r, o) {
  const plantOpt = o.wrong[o.plant || 0];
  if (!plantOpt || !plantOpt.tag) return null;
  const all = [{ en: o.key.en, es: o.key.es, key: true }].concat(o.wrong);
  const order = shuffle(r, all);
  let key = null, plant = null;
  const marks = [];
  order.forEach((x, i) => {
    if (x.key) key = LETTERS[i];
    if (x.tag) marks.push(`[tag ${LETTERS[i]} ${x.tag}]`);
    if (x === plantOpt) plant = LETTERS[i];
  });
  const en = o.en + ' ' + order.map((x, i) => `(${LETTERS[i]}) ${x.en}`).join(' ');
  const es = o.es + ' ' + order.map((x, i) => `(${LETTERS[i]}) ${x.es}`).join(' ');
  const text = `${en} [es] ${es} [key ${key}] [skill ${o.skill}]${marks.length ? ' ' + marks.join(' ') : ''}`;
  return { text, solution: [key], sample: [plant], mistake: plantOpt.tag, why: o.why, whyEs: o.whyEs };
}
// a story: the story's words on the page (title, story, both languages) and the question with its options as the target
function mcStory(r, title, titleEs, s, sEs, o) {
  const c = mc(r, o);
  if (!c) return null;
  return Object.assign(story(title, titleEs, s, sEs, c.text), { solution: c.solution, sample: c.sample, mistake: c.mistake, why: c.why, whyEs: c.whyEs });
}

// ======================================================================= expressions: the parts of an expression in a story
// contexts: a one-time amount and an amount for each unit
const FEES = [
  { en: 'A bike rental costs {e} dollars for h hours.', es: 'Alquilar una bicicleta cuesta {e} dólares por h horas.', v: 'h', unitEn: 'hour', unitsEn: 'hours', unitEs: 'hora', unitsEs: 'horas', onceEn: 'the fee paid once to rent the bike', onceEs: 'la cuota que se paga una vez por la bicicleta', eachEn: 'the cost for each hour of riding', eachEs: 'el costo de cada hora de paseo', countEn: 'the number of hours of riding', countEs: 'el número de horas de paseo', totalEn: 'the total cost after one hour', totalEs: 'el costo total después de una hora' },
  { en: 'A taxi ride costs {e} dollars for m miles.', es: 'Un viaje en taxi cuesta {e} dólares por m millas.', v: 'm', onceEn: 'the charge paid once to start the ride', onceEs: 'el cobro que se paga una vez al empezar', eachEn: 'the cost for each mile of the ride', eachEs: 'el costo de cada milla del viaje', countEn: 'the number of miles of the ride', countEs: 'el número de millas del viaje', totalEn: 'the total cost after one mile', totalEs: 'el costo total después de una milla' },
  { en: 'A phone plan costs {e} dollars for g gigabytes of data.', es: 'Un plan de teléfono cuesta {e} dólares por g gigabytes de datos.', v: 'g', onceEn: 'the price paid once for the plan', onceEs: 'el precio que se paga una vez por el plan', eachEn: 'the cost for each gigabyte of data', eachEs: 'el costo de cada gigabyte de datos', countEn: 'the number of gigabytes of data', countEs: 'el número de gigabytes de datos', totalEn: 'the total cost for one gigabyte', totalEs: 'el costo total por un gigabyte' },
  { en: 'A pottery class costs {e} dollars for k classes.', es: 'Un curso de cerámica cuesta {e} dólares por k clases.', v: 'k', onceEn: 'the fee paid once to sign up', onceEs: 'la cuota que se paga una vez al inscribirse', eachEn: 'the cost for each class you take', eachEs: 'el costo de cada clase que tomas', countEn: 'the number of classes you take', countEs: 'el número de clases que tomas', totalEn: 'the total cost after one class', totalEs: 'el costo total después de una clase' },
  { en: 'A boat tour costs {e} dollars for p people.', es: 'Un paseo en bote cuesta {e} dólares por p personas.', v: 'p', onceEn: 'the price paid once for the boat', onceEs: 'el precio que se paga una vez por el bote', eachEn: 'the cost for each person on the tour', eachEs: 'el costo de cada persona del paseo', countEn: 'the number of people on the tour', countEs: 'el número de personas del paseo', totalEn: 'the total cost for one person', totalEs: 'el costo total por una persona' }
];
// a starting amount and an amount added (or taken away) each time
const GROWS = [
  { en: 'A plant is {e} centimeters tall after w weeks.', es: 'Una planta mide {e} centímetros después de w semanas.', v: 'w', startEn: 'the height of the plant at the start', startEs: 'la altura de la planta al principio', eachEn: 'the centimeters it grows each week', eachEs: 'los centímetros que crece cada semana', countEn: 'the number of weeks it has grown', countEs: 'el número de semanas que ha crecido', afterEn: 'the height of the plant after a week', afterEs: 'la altura de la planta después de una semana' },
  { en: 'Rosa has {e} dollars saved after w weeks.', es: 'Rosa tiene {e} dólares ahorrados después de w semanas.', v: 'w', startEn: 'the money Rosa had at the start', startEs: 'el dinero que Rosa tenía al principio', eachEn: 'the money Rosa saves each week', eachEs: 'el dinero que Rosa ahorra cada semana', countEn: 'the number of weeks Rosa saves', countEs: 'el número de semanas que Rosa ahorra', afterEn: 'the money Rosa has after a week', afterEs: 'el dinero que Rosa tiene después de una semana' },
  { en: 'A library has {e} books after m months.', es: 'Una biblioteca tiene {e} libros después de m meses.', v: 'm', startEn: 'the books the library had at the start', startEs: 'los libros que la biblioteca tenía al principio', eachEn: 'the books the library adds each month', eachEs: 'los libros que la biblioteca suma cada mes', countEn: 'the number of months that have passed', countEs: 'el número de meses que han pasado', afterEn: 'the books the library has after a month', afterEs: 'los libros que la biblioteca tiene después de un mes' }
];
const DRAINS = [
  { en: 'A pool holds {e} liters after t minutes of draining.', es: 'Una piscina tiene {e} litros después de t minutos de vaciarse.', v: 't', startEn: 'the liters in the pool at the start', startEs: 'los litros de la piscina al principio', eachEn: 'the liters that drain out each minute', eachEs: 'los litros que salen cada minuto', countEn: 'the minutes it takes to drain', countEs: 'los minutos que tarda en vaciarse', afterEn: 'the liters left after one minute', afterEs: 'los litros que quedan después de un minuto' },
  { en: 'A phone has {e} percent of its battery left after t hours.', es: 'A un teléfono le queda {e} por ciento de batería después de t horas.', v: 't', startEn: 'the battery percent at the start', startEs: 'el porcentaje de batería al principio', eachEn: 'the battery percent used each hour', eachEs: 'el porcentaje de batería que se usa cada hora', countEn: 'the hours the battery lasts', countEs: 'las horas que dura la batería', afterEn: 'the battery percent after one hour', afterEs: 'el porcentaje de batería después de una hora' },
  { en: 'A gift card has {e} dollars left after n coffees.', es: 'A una tarjeta de regalo le quedan {e} dólares después de n cafés.', v: 'n', startEn: 'the money on the card at the start', startEs: 'el dinero de la tarjeta al principio', eachEn: 'the price of each coffee bought', eachEs: 'el precio de cada café comprado', countEn: 'the number of coffees bought', countEs: 'el número de cafés comprados', afterEn: 'the money left after one coffee', afterEs: 'el dinero que queda después de un café' }
];
const fill = (s, e) => s.replace('{e}', e);
function feeQuestion(r, skill, askRate) {
  const c = pick(r, FEES), rate = ri(r, 2, 15), fee = ri(r, 10, 45);
  if (rate === fee) return null;
  const e = `${rate}${c.v} + ${fee}`, n0 = askRate ? rate : fee;
  const once = { en: c.onceEn, es: c.onceEs }, each = { en: c.eachEn, es: c.eachEs };
  return mc(r, { skill, en: fill(c.en, e) + ` What does ${n0} mean?`, es: fill(c.es, e) + ` ¿Qué significa ${n0}?`,
    key: askRate ? each : once,
    wrong: [Object.assign({ tag: 'rate-start-swap' }, askRate ? once : each), { en: c.countEn, es: c.countEs }, { en: c.totalEn, es: c.totalEs }],
    why: askRate ? `${rate} is multiplied by ${c.v}, so it is paid again for each one.` : `${fee} is added once and does not change with ${c.v}.`,
    whyEs: askRate ? `${rate} se multiplica por ${c.v}, por eso se paga otra vez por cada uno.` : `${fee} se suma una sola vez y no cambia con ${c.v}.` });
}
function growQuestion(r, skill, list, askRate, minus) {
  const c = pick(r, list), rate = ri(r, 2, 12), start = minus ? ri(r, 6, 20) * 10 : ri(r, 8, 60);
  if (rate === start) return null;
  const e = minus ? `${start} ${M} ${rate}${c.v}` : `${start} + ${rate}${c.v}`, n0 = askRate ? rate : start;
  const st = { en: c.startEn, es: c.startEs }, each = { en: c.eachEn, es: c.eachEs };
  return mc(r, { skill, en: fill(c.en, e) + ` What does ${n0} mean?`, es: fill(c.es, e) + ` ¿Qué significa ${n0}?`,
    key: askRate ? each : st,
    wrong: [Object.assign({ tag: 'rate-start-swap' }, askRate ? st : each), { en: c.countEn, es: c.countEs }, { en: c.afterEn, es: c.afterEs }],
    why: askRate ? `${rate} goes with ${c.v}, so it is the change for each one.` : `${start} is the amount when ${c.v} is 0, before any change.`,
    whyEs: askRate ? `${rate} va con ${c.v}, por eso es el cambio por cada uno.` : `${start} es la cantidad cuando ${c.v} es 0, antes de cualquier cambio.` });
}
T['expr-interpret-context'] = [
  { name: 'the one-time fee', level: 1, topic: 'expression', moves: ['interpret'], make: (r) => feeQuestion(r, 'expr-interpret-context', false) },
  { name: 'the amount for each', level: 1, topic: 'expression', moves: ['interpret'], make: (r) => feeQuestion(r, 'expr-interpret-context', true) },
  { name: 'a gym (story)', level: 1, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const rate = ri(r, 15, 40), fee = ri(r, 20, 60);
    if (rate === fee) return null;
    return mcStory(r, 'A gym plan', 'Un plan de gimnasio', `Jada joins a gym. Her cost after n months is ${rate}n + ${fee} dollars. What does ${fee} mean in this story?`,
      `Jada se inscribe en un gimnasio. Su costo después de n meses es ${rate}n + ${fee} dólares. ¿Qué significa ${fee} en esta historia?`,
      { skill: 'expr-interpret-context', en: `What does ${fee} mean?`, es: `¿Qué significa ${fee}?`,
        key: { en: 'the fee Jada pays once to join', es: 'la cuota que Jada paga una vez al entrar' },
        wrong: [{ en: 'the fee Jada pays for each month', es: 'la cuota que Jada paga cada mes', tag: 'rate-start-swap' }, { en: 'the number of months Jada goes', es: 'el número de meses que Jada va' }, { en: 'the total Jada pays after a year', es: 'el total que Jada paga en un año' }],
        why: `${fee} is added once, whatever the number of months.`, whyEs: `${fee} se suma una vez, sin importar el número de meses.` });
  } },
  { name: 'the start', level: 2, topic: 'expression', moves: ['interpret'], make: (r) => growQuestion(r, 'expr-interpret-context', GROWS, false, false) },
  { name: 'the change each time', level: 2, topic: 'expression', moves: ['interpret'], make: (r) => growQuestion(r, 'expr-interpret-context', GROWS, true, false) },
  { name: 'a fundraiser (story)', level: 2, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const price = ri(r, 3, 9), cost = ri(r, 30, 90);
    return mcStory(r, 'A bake sale', 'Una venta de pasteles', `A club sells muffins for ${money(price)} each. Its profit for n muffins is ${price}n ${M} ${cost} dollars. What does ${cost} mean?`,
      `Un club vende panecillos a ${money(price)} cada uno. Su ganancia por n panecillos es ${price}n ${M} ${cost} dólares. ¿Qué significa ${cost}?`,
      { skill: 'expr-interpret-context', en: `What does ${cost} mean?`, es: `¿Qué significa ${cost}?`,
        key: { en: 'the money the club spent before selling', es: 'el dinero que el club gastó antes de vender' },
        wrong: [{ en: 'the money the club earns on each muffin', es: 'el dinero que el club gana por cada panecillo', tag: 'rate-start-swap' }, { en: 'the number of muffins the club sold', es: 'el número de panecillos que el club vendió' }, { en: 'the profit the club makes in all', es: 'la ganancia que el club obtiene en total' }],
        why: `${cost} is taken away once, before any muffin is sold.`, whyEs: `${cost} se resta una vez, antes de vender cualquier panecillo.` });
  } },
  { name: 'draining: the start', level: 3, topic: 'expression', moves: ['interpret'], make: (r) => growQuestion(r, 'expr-interpret-context', DRAINS, false, true) },
  { name: 'draining: the rate', level: 3, topic: 'expression', moves: ['interpret'], make: (r) => growQuestion(r, 'expr-interpret-context', DRAINS, true, true) },
  { name: 'a group: all the tickets', level: 3, topic: 'expression', moves: ['interpret'], make(r) {
    const price = ri(r, 6, 15), bus = ri(r, 40, 120);
    return mc(r, { skill: 'expr-interpret-context', en: `A class trip costs ${price}n + ${bus} dollars for n students. What does ${price}n mean?`,
      es: `Un viaje de la clase cuesta ${price}n + ${bus} dólares por n estudiantes. ¿Qué significa ${price}n?`,
      key: { en: 'the cost of the tickets for all the students', es: 'el costo de los boletos de todos los estudiantes' },
      wrong: [{ en: 'the cost of the bus for the whole class', es: 'el costo del autobús para toda la clase', tag: 'rate-start-swap' }, { en: 'the price of the ticket for one student', es: 'el precio del boleto de un estudiante' }, { en: 'the number of students who go on the trip', es: 'el número de estudiantes que van al viaje' }],
      why: `${price}n is ${price} dollars times the number of students, so it is the tickets for everyone.`, whyEs: `${price}n es ${price} dólares por el número de estudiantes, por eso son los boletos de todos.` });
  } },
  { name: 'a water tank (story)', level: 3, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const rate = ri(r, 4, 9) * 5, start = ri(r, 30, 80) * 10;
    return mcStory(r, 'A water tank', 'Un tanque de agua', `A farm tank holds water for the animals. After x days it has ${start} ${M} ${rate}x gallons left. What does ${rate} mean?`,
      `Un tanque de una granja guarda agua para los animales. Después de x días le quedan ${start} ${M} ${rate}x galones. ¿Qué significa ${rate}?`,
      { skill: 'expr-interpret-context', en: `What does ${rate} mean?`, es: `¿Qué significa ${rate}?`,
        key: { en: 'the gallons the animals drink each day', es: 'los galones que los animales beben cada día' },
        wrong: [{ en: 'the gallons in the tank at the start', es: 'los galones del tanque al principio', tag: 'rate-start-swap' }, { en: 'the days until the tank is empty', es: 'los días hasta que el tanque se vacía' }, { en: 'the gallons left after the first day', es: 'los galones que quedan después del primer día' }],
        why: `${rate} is taken away again for each day, so it is the gallons used each day.`, whyEs: `${rate} se resta otra vez por cada día, por eso son los galones que se usan cada día.` });
  } }
];

// ======================================================================= functions: what a statement like h(2) = 30 means
const FUNCS = [
  { f: 'h', v: 't', en: 'h(t) is the height in feet of a kite after t seconds.', es: 'h(t) es la altura en pies de una cometa después de t segundos.',
    say: (x, y) => ({ en: `after ${x} seconds, the kite is ${y} feet high`, es: `después de ${x} segundos, la cometa está a ${y} pies de altura` }),
    rate: (x, y) => ({ en: `the kite rises ${y} feet ${x === 1 ? 'every second' : `every ${x} seconds`}`, es: `la cometa sube ${y} pies ${x === 1 ? 'cada segundo' : `cada ${x} segundos`}` }),
    sum: (x, y) => ({ en: `after ${x + y} seconds, the kite is ${y} feet high`, es: `después de ${x + y} segundos, la cometa está a ${y} pies de altura` }) },
  { f: 'm', v: 't', en: 'm(t) is the miles a car has gone after t hours.', es: 'm(t) son las millas que un carro ha recorrido después de t horas.',
    say: (x, y) => ({ en: `after ${x} hours, the car has gone ${y} miles`, es: `después de ${x} horas, el carro ha recorrido ${y} millas` }),
    rate: (x, y) => ({ en: `the car goes ${y} miles ${x === 1 ? 'every hour' : `every ${x} hours`}`, es: `el carro recorre ${y} millas ${x === 1 ? 'cada hora' : `cada ${x} horas`}` }),
    sum: (x, y) => ({ en: `after ${x + y} hours, the car has gone ${y} miles`, es: `después de ${x + y} horas, el carro ha recorrido ${y} millas` }) },
  { f: 'w', v: 'n', en: 'w(n) is the gallons of water in a tub after n minutes.', es: 'w(n) son los galones de agua en una tina después de n minutos.',
    say: (x, y) => ({ en: `after ${x} minutes, the tub holds ${y} gallons`, es: `después de ${x} minutos, la tina tiene ${y} galones` }),
    rate: (x, y) => ({ en: `the tub fills ${y} gallons ${x === 1 ? 'every minute' : `every ${x} minutes`}`, es: `la tina se llena ${y} galones ${x === 1 ? 'cada minuto' : `cada ${x} minutos`}` }),
    sum: (x, y) => ({ en: `after ${x + y} minutes, the tub holds ${y} gallons`, es: `después de ${x + y} minutos, la tina tiene ${y} galones` }) },
  { f: 's', v: 'x', en: 's(x) is the dollars Omar has saved after x weeks.', es: 's(x) son los dólares que Omar ha ahorrado después de x semanas.',
    say: (x, y) => ({ en: `after ${x} weeks, Omar has saved ${y} dollars`, es: `después de ${x} semanas, Omar ha ahorrado ${y} dólares` }),
    rate: (x, y) => ({ en: `Omar saves ${y} dollars ${x === 1 ? 'every week' : `every ${x} weeks`}`, es: `Omar ahorra ${y} dólares ${x === 1 ? 'cada semana' : `cada ${x} semanas`}` }),
    sum: (x, y) => ({ en: `after ${x + y} weeks, Omar has saved ${y} dollars`, es: `después de ${x + y} semanas, Omar ha ahorrado ${y} dólares` }) },
  { f: 'p', v: 'n', en: 'p(n) is the pages Lin has read after n days.', es: 'p(n) son las páginas que Lin ha leído después de n días.',
    say: (x, y) => ({ en: `after ${x} days, Lin has read ${y} pages`, es: `después de ${x} días, Lin ha leído ${y} páginas` }),
    rate: (x, y) => ({ en: `Lin reads ${y} pages ${x === 1 ? 'every day' : `every ${x} days`}`, es: `Lin lee ${y} páginas ${x === 1 ? 'cada día' : `cada ${x} días`}` }),
    sum: (x, y) => ({ en: `after ${x + y} days, Lin has read ${y} pages`, es: `después de ${x + y} días, Lin ha leído ${y} páginas` }) }
];
function notationMeaning(r, skill, lowX) {
  const c = pick(r, FUNCS), x = lowX ? ri(r, 2, 9) : ri(r, 10, 40), y = ri(r, 12, 95);
  if (x === y) return null;
  return mc(r, { skill, en: `${c.en} What does ${c.f}(${x}) = ${y} mean?`, es: `${c.es} ¿Qué significa ${c.f}(${x}) = ${y}?`,
    key: c.say(x, y), wrong: [Object.assign({ tag: 'input-output-swap' }, c.say(y, x)), c.rate(x, y), c.sum(x, y)],
    why: `The number inside the parentheses, ${x}, is the input. The output, ${y}, is what the function gives for it.`,
    whyEs: `El número dentro del paréntesis, ${x}, es la entrada. La salida, ${y}, es lo que la función da para ella.` });
}
function notationWrite(r, skill) {
  const c = pick(r, FUNCS), x = ri(r, 2, 12), y = ri(r, 14, 90);
  const s = c.say(x, y);
  return mc(r, { skill, en: `${c.en} Which statement says that ${s.en}?`, es: `${c.es} ¿Qué expresión dice que ${s.es}?`,
    key: { en: `${c.f}(${x}) = ${y}`, es: `${c.f}(${x}) = ${y}` },
    wrong: [{ en: `${c.f}(${y}) = ${x}`, es: `${c.f}(${y}) = ${x}`, tag: 'input-output-swap' }, { en: `${c.f}(${x + y}) = ${y}`, es: `${c.f}(${x + y}) = ${y}` }, { en: `${c.f}(${x}) = ${x + y}`, es: `${c.f}(${x}) = ${x + y}` }],
    why: `The input ${x} goes inside the parentheses, and the output ${y} goes after the equal sign.`,
    whyEs: `La entrada ${x} va dentro del paréntesis, y la salida ${y} va después del signo igual.` });
}
function notationZero(r, skill) {
  const c = pick(r, FUNCS), y = ri(r, 5, 60);
  return mc(r, { skill, en: `${c.en} What does ${c.f}(0) = ${y} mean?`, es: `${c.es} ¿Qué significa ${c.f}(0) = ${y}?`,
    key: c.say(0, y), wrong: [Object.assign({ tag: 'input-output-swap' }, c.say(y, 0)), c.rate(1, y), c.sum(1, y)],
    why: `The input is 0, the very start. At the start, the output is ${y}.`,
    whyEs: `La entrada es 0, el mero principio. Al principio, la salida es ${y}.` });
}
T['func-interpret-notation'] = [
  { name: 'read f(x) = y', level: 1, topic: 'word', moves: ['interpret'], make: (r) => notationMeaning(r, 'func-interpret-notation', true) },
  { name: 'read f(0) = y', level: 1, topic: 'word', moves: ['interpret'], make: (r) => notationZero(r, 'func-interpret-notation') },
  { name: 'a fish tank (story)', level: 1, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const x = ri(r, 2, 8), y = ri(r, 20, 60);
    return mcStory(r, 'A fish tank', 'Una pecera', `Ava fills a fish tank with a hose. Let g(t) be the gallons in the tank after t minutes. She finds that g(${x}) = ${y}. What does that mean?`,
      `Ava llena una pecera con una manguera. Sea g(t) el número de galones de la pecera después de t minutos. Ella ve que g(${x}) = ${y}. ¿Qué significa eso?`,
      { skill: 'func-interpret-notation', en: `What does g(${x}) = ${y} mean?`, es: `¿Qué significa g(${x}) = ${y}?`,
        key: { en: `after ${x} minutes, the tank holds ${y} gallons`, es: `después de ${x} minutos, la pecera tiene ${y} galones` },
        wrong: [{ en: `after ${y} minutes, the tank holds ${x} gallons`, es: `después de ${y} minutos, la pecera tiene ${x} galones`, tag: 'input-output-swap' }, { en: `the tank fills ${y} gallons every ${x} minutes`, es: `la pecera se llena ${y} galones cada ${x} minutos` }, { en: `the tank holds ${x + y} gallons after a while`, es: `la pecera tiene ${x + y} galones después de un rato` }],
        why: `In g(${x}) = ${y}, the input ${x} is the minutes and the output ${y} is the gallons.`, whyEs: `En g(${x}) = ${y}, la entrada ${x} son los minutos y la salida ${y} son los galones.` });
  } },
  { name: 'read f(x) = y, bigger input', level: 2, topic: 'word', moves: ['interpret'], make: (r) => notationMeaning(r, 'func-interpret-notation', false) },
  { name: 'write the statement', level: 2, topic: 'word', moves: ['interpret'], make: (r) => notationWrite(r, 'func-interpret-notation') },
  { name: 'a bike trip (story)', level: 2, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const x = ri(r, 2, 6), y = ri(r, 3, 9) * x;
    return mcStory(r, 'A bike trip', 'Un paseo en bicicleta', `Sam rides a bike on a trail. Let m(t) be the miles he has gone after t hours. Which statement says that after ${x} hours he has gone ${y} miles?`,
      `Sam anda en bicicleta por un sendero. Sea m(t) el número de millas que ha recorrido después de t horas. ¿Qué expresión dice que después de ${x} horas ha recorrido ${y} millas?`,
      { skill: 'func-interpret-notation', en: `Which statement says that after ${x} hours he has gone ${y} miles?`, es: `¿Qué expresión dice que después de ${x} horas ha recorrido ${y} millas?`,
        key: { en: `m(${x}) = ${y}`, es: `m(${x}) = ${y}` },
        wrong: [{ en: `m(${y}) = ${x}`, es: `m(${y}) = ${x}`, tag: 'input-output-swap' }, { en: `m(${x + y}) = ${y}`, es: `m(${x + y}) = ${y}` }, { en: `m(${x}) = ${x * y}`, es: `m(${x}) = ${x * y}` }],
        why: `The hours go inside the parentheses, and the miles are the output.`, whyEs: `Las horas van dentro del paréntesis, y las millas son la salida.` });
  } },
  { name: 'compare two outputs', level: 3, topic: 'word', moves: ['interpret'], make(r) {
    const c = pick(r, FUNCS), x1 = ri(r, 2, 6), x2 = x1 + ri(r, 2, 5), y1 = ri(r, 10, 40), y2 = y1 + ri(r, 5, 30);
    return mc(r, { skill: 'func-interpret-notation', en: `${c.en} What do ${c.f}(${x1}) = ${y1} and ${c.f}(${x2}) = ${y2} tell you?`, es: `${c.es} ¿Qué te dicen ${c.f}(${x1}) = ${y1} y ${c.f}(${x2}) = ${y2}?`,
      key: { en: `the output grew by ${y2 - y1} from input ${x1} to input ${x2}`, es: `la salida creció ${y2 - y1} de la entrada ${x1} a la entrada ${x2}` },
      wrong: [{ en: `the output grew by ${x2 - x1} from input ${y1} to input ${y2}`, es: `la salida creció ${x2 - x1} de la entrada ${y1} a la entrada ${y2}`, tag: 'input-output-swap' }, { en: `the output grew by ${y2 + y1} from input ${x1} to input ${x2}`, es: `la salida creció ${y2 + y1} de la entrada ${x1} a la entrada ${x2}` }, { en: `the output stayed at ${y1} from input ${x1} to input ${x2}`, es: `la salida se quedó en ${y1} de la entrada ${x1} a la entrada ${x2}` }],
      why: `Inputs go inside the parentheses. The outputs went from ${y1} to ${y2}, a change of ${y2 - y1}.`, whyEs: `Las entradas van dentro del paréntesis. Las salidas pasaron de ${y1} a ${y2}, un cambio de ${y2 - y1}.` });
  } },
  { name: 'read f(0) = y, start', level: 3, topic: 'word', moves: ['interpret'], make: (r) => notationZero(r, 'func-interpret-notation') },
  { name: 'a concert (story)', level: 3, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const x = ri(r, 20, 90), y = x * ri(r, 12, 30);
    return mcStory(r, 'Concert tickets', 'Boletos de concierto', `A band sells tickets for a show. Let T(n) be the dollars made from n tickets. The band says T(${x}) = ${y}. What does this mean?`,
      `Una banda vende boletos para un concierto. Sea T(n) el número de dólares que gana por n boletos. La banda dice que T(${x}) = ${y}. ¿Qué significa esto?`,
      { skill: 'func-interpret-notation', en: `What does T(${x}) = ${y} mean?`, es: `¿Qué significa T(${x}) = ${y}?`,
        key: { en: `selling ${x} tickets makes ${y} dollars`, es: `vender ${x} boletos deja ${y} dólares` },
        wrong: [{ en: `selling ${y} tickets makes ${x} dollars`, es: `vender ${y} boletos deja ${x} dólares`, tag: 'input-output-swap' }, { en: `each ticket costs ${y} dollars`, es: `cada boleto cuesta ${y} dólares` }, { en: `selling ${x} tickets makes ${x + y} dollars`, es: `vender ${x} boletos deja ${x + y} dólares` }],
        why: `The input ${x} is the number of tickets, and the output is the dollars made.`, whyEs: `La entrada ${x} es el número de boletos, y la salida son los dólares ganados.` });
  } }
];

// ======================================================================= functions: a sensible domain in a story
function domainCount(r, skill) {
  const ctx = pick(r, [
    { en: (p, k) => `A theater sells tickets for ${money(p)} each, and it has ${k} seats. Let R(n) = ${p}n be the money from n tickets.`, es: (p, k) => `Un teatro vende boletos a ${money(p)} cada uno, y tiene ${k} asientos. Sea R(n) = ${p}n el dinero por n boletos.`, thing: 'tickets', thingEs: 'boletos' },
    { en: (p, k) => `A food truck sells tacos for ${money(p)} each, and it makes ${k} tacos a day. Let R(n) = ${p}n be the money from n tacos.`, es: (p, k) => `Un camión de comida vende tacos a ${money(p)} cada uno, y hace ${k} tacos al día. Sea R(n) = ${p}n el dinero por n tacos.`, thing: 'tacos', thingEs: 'tacos' },
    { en: (p, k) => `A bus holds ${k} riders, and each ride costs ${money(p)}. Let R(n) = ${p}n be the money from n riders.`, es: (p, k) => `Un autobús lleva ${k} pasajeros, y cada viaje cuesta ${money(p)}. Sea R(n) = ${p}n el dinero por n pasajeros.`, thing: 'riders', thingEs: 'pasajeros' }
  ]);
  const p = ri(r, 2, 12), k = ri(r, 3, 12) * 10;
  return mc(r, { skill, en: `${ctx.en(p, k)} What is a sensible domain?`, es: `${ctx.es(p, k)} ¿Cuál es un dominio razonable?`,
    key: { en: `the whole numbers from 0 to ${k}`, es: `los números enteros de 0 a ${k}` },
    wrong: [{ en: `all the numbers from 0 to ${k}`, es: `todos los números de 0 a ${k}`, tag: 'non-viable-answer' }, { en: `the whole numbers from 0 to ${p * k}`, es: `los números enteros de 0 a ${p * k}`, tag: 'input-output-swap' }, { en: `the whole numbers from ${M}${k} to ${k}`, es: `los números enteros de ${M}${k} a ${k}`, tag: 'non-viable-answer' }],
    why: `You can only sell whole ${ctx.thing}, from none up to ${k}.`, whyEs: `Solo se pueden vender ${ctx.thingEs} enteros, desde ninguno hasta ${k}.` });
}
function domainTime(r, skill) {
  const ctx = pick(r, [
    { en: (k) => `A ball is in the air for ${k} seconds. Let h(t) be its height after t seconds.`, es: (k) => `Una pelota está en el aire durante ${k} segundos. Sea h(t) su altura después de t segundos.` },
    { en: (k) => `A movie lasts ${k} minutes. Let s(t) be the scenes shown after t minutes.`, es: (k) => `Una película dura ${k} minutos. Sea s(t) el número de escenas mostradas después de t minutos.` },
    { en: (k) => `A candle burns for ${k} hours. Let h(t) be its height after t hours.`, es: (k) => `Una vela se quema durante ${k} horas. Sea h(t) su altura después de t horas.` }
  ]);
  const k = ri(r, 3, 12);
  return mc(r, { skill, en: `${ctx.en(k)} What is a sensible domain?`, es: `${ctx.es(k)} ¿Cuál es un dominio razonable?`,
    key: { en: `all the numbers from 0 to ${k}`, es: `todos los números de 0 a ${k}` },
    wrong: [{ en: `all the numbers from ${M}${k} to ${k}`, es: `todos los números de ${M}${k} a ${k}`, tag: 'non-viable-answer' }, { en: `all the numbers greater than ${k}`, es: `todos los números mayores que ${k}`, tag: 'non-viable-answer' }, { en: `only the whole numbers from 1 to ${k}`, es: `solo los números enteros de 1 a ${k}` }],
    why: `Time starts at 0 and can be any amount up to ${k}, even part of a unit.`, whyEs: `El tiempo empieza en 0 y puede ser cualquier cantidad hasta ${k}, aun una parte de una unidad.` });
}
function domainPick(r, skill) {
  const k = ri(r, 4, 12) * 10, good = ri(r, 3, k - 3), half = ri(r, 2, 30) + 0.5, over = k + ri(r, 20, 90);
  return mc(r, { skill, en: `A school orders T-shirts for a club of ${k} students. Let c(n) be the cost of n shirts. Which input makes sense?`,
    es: `Una escuela pide camisetas para un club de ${k} estudiantes. Sea c(n) el costo de n camisetas. ¿Qué entrada tiene sentido?`,
    key: { en: `n = ${good} shirts`, es: `n = ${good} camisetas` },
    wrong: [{ en: `n = ${half} shirts`, es: `n = ${half} camisetas`, tag: 'non-viable-answer' }, { en: `n = ${M}${good} shirts`, es: `n = ${M}${good} camisetas`, tag: 'non-viable-answer' }, { en: `n = ${over} shirts`, es: `n = ${over} camisetas`, tag: 'non-viable-answer' }],
    why: `A count of shirts is a whole number from 0 to ${k}.`, whyEs: `Un número de camisetas es un número entero de 0 a ${k}.` });
}
T['func-domain-context'] = [
  { name: 'a count', level: 1, topic: 'word', moves: ['interpret'], make: (r) => domainCount(r, 'func-domain-context') },
  { name: 'which input', level: 1, topic: 'word', moves: ['interpret'], make: (r) => domainPick(r, 'func-domain-context') },
  { name: 'a car wash (story)', level: 1, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const p = ri(r, 5, 12), k = ri(r, 2, 6) * 10;
    return mcStory(r, 'A car wash', 'Un lavado de carros', `A team washes cars for ${money(p)} each. They have time to wash ${k} cars. Let R(n) be the money from n cars. Which domain makes sense?`,
      `Un equipo lava carros a ${money(p)} cada uno. Tienen tiempo para lavar ${k} carros. Sea R(n) el dinero por n carros. ¿Qué dominio tiene sentido?`,
      { skill: 'func-domain-context', en: 'Which domain makes sense?', es: '¿Qué dominio tiene sentido?',
        key: { en: `the whole numbers from 0 to ${k}`, es: `los números enteros de 0 a ${k}` },
        wrong: [{ en: `all the numbers from 0 to ${k}`, es: `todos los números de 0 a ${k}`, tag: 'non-viable-answer' }, { en: `the whole numbers from 0 to ${p * k}`, es: `los números enteros de 0 a ${p * k}`, tag: 'input-output-swap' }, { en: `the whole numbers from ${M}${k} to ${k}`, es: `los números enteros de ${M}${k} a ${k}`, tag: 'non-viable-answer' }],
        why: `The team washes whole cars, from none up to ${k}.`, whyEs: `El equipo lava carros enteros, desde ninguno hasta ${k}.` });
  } },
  { name: 'a time', level: 2, topic: 'word', moves: ['interpret'], make: (r) => domainTime(r, 'func-domain-context') },
  { name: 'a count, again', level: 2, topic: 'word', moves: ['interpret'], make: (r) => domainCount(r, 'func-domain-context') },
  { name: 'a hike (story)', level: 2, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const k = ri(r, 3, 8);
    return mcStory(r, 'A hike', 'Una caminata', `Nia hikes for ${k} hours on a trail. Let m(t) be the miles she has walked after t hours. What is a sensible domain?`,
      `Nia camina ${k} horas por un sendero. Sea m(t) el número de millas que ha caminado después de t horas. ¿Cuál es un dominio razonable?`,
      { skill: 'func-domain-context', en: 'What is a sensible domain?', es: '¿Cuál es un dominio razonable?',
        key: { en: `all the numbers from 0 to ${k}`, es: `todos los números de 0 a ${k}` },
        wrong: [{ en: `all the numbers from ${M}${k} to ${k}`, es: `todos los números de ${M}${k} a ${k}`, tag: 'non-viable-answer' }, { en: `all the numbers greater than ${k}`, es: `todos los números mayores que ${k}`, tag: 'non-viable-answer' }, { en: `only the whole numbers from 1 to ${k}`, es: `solo los números enteros de 1 a ${k}` }],
        why: `Her time runs from 0 to ${k} hours, and it can be part of an hour.`, whyEs: `Su tiempo va de 0 a ${k} horas, y puede ser una parte de una hora.` });
  } },
  { name: 'which input, again', level: 3, topic: 'word', moves: ['interpret'], make: (r) => domainPick(r, 'func-domain-context') },
  { name: 'a time, again', level: 3, topic: 'word', moves: ['interpret'], make: (r) => domainTime(r, 'func-domain-context') },
  { name: 'a fence (story)', level: 3, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const k = ri(r, 3, 9) * 4;
    return mcStory(r, 'A garden fence', 'La cerca de un jardín', `Leo has ${k} feet of fence for a square garden. Let f(s) be the area of a square with sides of s feet. What is a sensible domain?`,
      `Leo tiene ${k} pies de cerca para un jardín cuadrado. Sea f(s) el área de un cuadrado con lados de s pies. ¿Cuál es un dominio razonable?`,
      { skill: 'func-domain-context', en: 'What is a sensible domain?', es: '¿Cuál es un dominio razonable?',
        key: { en: `all the numbers from 0 to ${k / 4}`, es: `todos los números de 0 a ${k / 4}` },
        wrong: [{ en: `all the numbers from ${M}${k / 4} to ${k / 4}`, es: `todos los números de ${M}${k / 4} a ${k / 4}`, tag: 'non-viable-answer' }, { en: `all the numbers from 0 to ${k}`, es: `todos los números de 0 a ${k}`, tag: 'non-viable-answer' }, { en: `only the whole numbers from 1 to ${k / 4}`, es: `solo los números enteros de 1 a ${k / 4}` }],
        why: `Four sides use the ${k} feet, so a side is at most ${k / 4} feet.`, whyEs: `Los cuatro lados usan los ${k} pies, por eso un lado mide como máximo ${k / 4} pies.` });
  } }
];

// ======================================================================= linear functions: slope and y-intercept in a story
const LINES = [
  { en: (m, b) => `A taxi charges y = ${m}x + ${b} dollars for a ride of x miles.`, es: (m, b) => `Un taxi cobra y = ${m}x + ${b} dólares por un viaje de x millas.`,
    rateEn: (m) => `the cost goes up ${money(m)} for each mile`, rateEs: (m) => `el costo sube ${money(m)} por cada milla`, startEn: (b) => `the cost is ${money(b)} before any miles`, startEs: (b) => `el costo es ${money(b)} antes de cualquier milla`, lenEn: (v) => `the ride is ${v} miles long in all`, lenEs: (v) => `el viaje mide ${v} millas en total` },
  { en: (m, b) => `A plumber charges y = ${m}x + ${b} dollars for x hours of work.`, es: (m, b) => `Una plomera cobra y = ${m}x + ${b} dólares por x horas de trabajo.`,
    rateEn: (m) => `the cost goes up ${money(m)} for each hour`, rateEs: (m) => `el costo sube ${money(m)} por cada hora`, startEn: (b) => `the cost is ${money(b)} before any work`, startEs: (b) => `el costo es ${money(b)} antes de cualquier trabajo`, lenEn: (v) => `the job takes ${v} hours in all`, lenEs: (v) => `el trabajo toma ${v} horas en total` },
  { en: (m, b) => `A tree is y = ${m}x + ${b} feet tall x years after it is planted.`, es: (m, b) => `Un árbol mide y = ${m}x + ${b} pies de alto x años después de plantarlo.`,
    rateEn: (m) => `the tree grows ${m} feet each year`, rateEs: (m) => `el árbol crece ${m} pies cada año`, startEn: (b) => `the tree is ${b} feet tall when planted`, startEs: (b) => `el árbol mide ${b} pies al plantarlo`, lenEn: (v) => `the tree grows for ${v} years in all`, lenEs: (v) => `el árbol crece durante ${v} años en total` }
];
function lineQuestion(r, skill, askSlope) {
  const c = pick(r, LINES), m = ri(r, 2, 9), b = ri(r, 10, 40);
  if (m === b) return null;
  const rate = { en: c.rateEn(m), es: c.rateEs(m) }, start = { en: c.startEn(b), es: c.startEs(b) };
  const swapRate = { en: c.rateEn(b), es: c.rateEs(b) }, swapStart = { en: c.startEn(m), es: c.startEs(m) };
  return mc(r, { skill, en: `${c.en(m, b)} What does the ${askSlope ? 'slope' : 'y-intercept'} mean?`, es: `${c.es(m, b)} ¿Qué significa ${askSlope ? 'la pendiente' : 'el intercepto con el eje y'}?`,
    key: askSlope ? rate : start,
    wrong: [Object.assign({ tag: 'rate-start-swap' }, askSlope ? swapStart : swapRate), askSlope ? swapRate : swapStart, { en: c.lenEn(askSlope ? m : b), es: c.lenEs(askSlope ? m : b) }],
    why: askSlope ? `The slope, ${m}, is the change in y for each 1 added to x.` : `The y-intercept, ${b}, is y when x is 0.`,
    whyEs: askSlope ? `La pendiente, ${m}, es el cambio de y por cada 1 que se suma a x.` : `El intercepto con el eje y, ${b}, es y cuando x es 0.` });
}
function lineDown(r, skill) {
  const m = ri(r, 2, 6), b = ri(r, 4, 9) * 5;
  return mc(r, { skill, en: `A candle is h = ${b} ${M} ${m}t centimeters tall after t hours. What does ${M}${m} mean?`, es: `Una vela mide h = ${b} ${M} ${m}t centímetros después de t horas. ¿Qué significa ${M}${m}?`,
    key: { en: `the candle gets ${m} centimeters shorter each hour`, es: `la vela se acorta ${m} centímetros cada hora` },
    wrong: [{ en: `the candle is ${m} centimeters tall at the start`, es: `la vela mide ${m} centímetros al principio`, tag: 'rate-start-swap' }, { en: `the candle gets ${m} centimeters taller each hour`, es: `la vela crece ${m} centímetros cada hora` }, { en: `the candle burns for ${m} hours before it is gone`, es: `la vela se quema ${m} horas hasta acabarse` }],
    why: `The slope is ${M}${m}, so h goes down ${m} for each hour.`, whyEs: `La pendiente es ${M}${m}, por eso h baja ${m} por cada hora.` });
}
function linePoint(r, skill) {
  const m = ri(r, 10, 40), b = ri(r, 50, 200);
  return mc(r, { skill, en: `Kai's savings are y = ${m}x + ${b} dollars after x weeks. What does the point (0, ${b}) mean?`, es: `Los ahorros de Kai son y = ${m}x + ${b} dólares después de x semanas. ¿Qué significa el punto (0, ${b})?`,
    key: { en: `Kai has ${b} dollars before any weeks pass`, es: `Kai tiene ${b} dólares antes de que pase cualquier semana` },
    wrong: [{ en: `Kai adds ${b} dollars to savings each week`, es: `Kai suma ${b} dólares a sus ahorros cada semana`, tag: 'rate-start-swap' }, { en: `Kai has 0 dollars after ${b} weeks pass`, es: `Kai tiene 0 dólares después de ${b} semanas`, tag: 'input-output-swap' }, { en: `Kai has ${m} dollars before any weeks pass`, es: `Kai tiene ${m} dólares antes de que pase cualquier semana` }],
    why: `In the point (0, ${b}), x is 0 weeks and y is ${b} dollars.`, whyEs: `En el punto (0, ${b}), x es 0 semanas y y es ${b} dólares.` });
}
T['linf-interpret'] = [
  { name: 'the slope', level: 1, topic: 'word', moves: ['interpret'], make: (r) => lineQuestion(r, 'linf-interpret', true) },
  { name: 'the y-intercept', level: 1, topic: 'word', moves: ['interpret'], make: (r) => lineQuestion(r, 'linf-interpret', false) },
  { name: 'a skate park (story)', level: 1, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const m = ri(r, 3, 8), b = ri(r, 10, 25);
    return mcStory(r, 'A skate park', 'Un parque de patinaje', `A skate park charges a fee to get in and a price for each hour. The cost is y = ${m}x + ${b} dollars for x hours. What does the slope mean?`,
      `Un parque de patinaje cobra una entrada y un precio por cada hora. El costo es y = ${m}x + ${b} dólares por x horas. ¿Qué significa la pendiente?`,
      { skill: 'linf-interpret', en: 'What does the slope mean?', es: '¿Qué significa la pendiente?',
        key: { en: `each hour adds ${money(m)} to the cost`, es: `cada hora suma ${money(m)} al costo` },
        wrong: [{ en: `getting in costs ${money(m)} before skating`, es: `entrar cuesta ${money(m)} antes de patinar`, tag: 'rate-start-swap' }, { en: `each hour adds ${money(b)} to the cost`, es: `cada hora suma ${money(b)} al costo` }, { en: `the visit lasts ${m} hours in all`, es: `la visita dura ${m} horas en total` }],
        why: `The slope is the number with x, so it is the price of each hour.`, whyEs: `La pendiente es el número con x, por eso es el precio de cada hora.` });
  } },
  { name: 'going down', level: 2, topic: 'word', moves: ['interpret'], make: (r) => lineDown(r, 'linf-interpret') },
  { name: 'the slope, again', level: 2, topic: 'word', moves: ['interpret'], make: (r) => lineQuestion(r, 'linf-interpret', true) },
  { name: 'a road trip (story)', level: 2, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const m = ri(r, 2, 4), b = ri(r, 12, 18);
    return mcStory(r, 'Gas in the tank', 'Gasolina en el tanque', `Mo starts a trip with a full tank. The gas left is g = ${b} ${M} ${m}h gallons after h hours of driving. What does ${b} mean?`,
      `Mo empieza un viaje con el tanque lleno. La gasolina que queda es g = ${b} ${M} ${m}h galones después de h horas de manejar. ¿Qué significa ${b}?`,
      { skill: 'linf-interpret', en: `What does ${b} mean?`, es: `¿Qué significa ${b}?`,
        key: { en: `the tank holds ${b} gallons at the start`, es: `el tanque tiene ${b} galones al principio` },
        wrong: [{ en: `the car uses ${b} gallons each hour`, es: `el carro usa ${b} galones cada hora`, tag: 'rate-start-swap' }, { en: `the tank holds ${m} gallons at the start`, es: `el tanque tiene ${m} galones al principio` }, { en: `the trip takes ${b} hours in all`, es: `el viaje toma ${b} horas en total` }],
        why: `When h is 0, g is ${b}, so ${b} gallons are in the tank at the start.`, whyEs: `Cuando h es 0, g es ${b}, por eso hay ${b} galones en el tanque al principio.` });
  } },
  { name: 'a point on the line', level: 3, topic: 'word', moves: ['interpret'], make: (r) => linePoint(r, 'linf-interpret') },
  { name: 'going down, again', level: 3, topic: 'word', moves: ['interpret'], make: (r) => lineDown(r, 'linf-interpret') },
  { name: 'a pool (story)', level: 3, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const m = ri(r, 3, 9) * 10, b = ri(r, 2, 6) * 100;
    return mcStory(r, 'Filling a pool', 'Llenar una piscina', `A pool already has some water in it. A hose adds more, so it holds w = ${m}t + ${b} gallons after t minutes. What does ${m} mean?`,
      `Una piscina ya tiene algo de agua. Una manguera le agrega más, por eso tiene w = ${m}t + ${b} galones después de t minutos. ¿Qué significa ${m}?`,
      { skill: 'linf-interpret', en: `What does ${m} mean?`, es: `¿Qué significa ${m}?`,
        key: { en: `the hose adds ${m} gallons each minute`, es: `la manguera agrega ${m} galones cada minuto` },
        wrong: [{ en: `the pool has ${m} gallons at the start`, es: `la piscina tiene ${m} galones al principio`, tag: 'rate-start-swap' }, { en: `the hose adds ${b} gallons each minute`, es: `la manguera agrega ${b} galones cada minuto` }, { en: `the pool fills up in ${m} minutes`, es: `la piscina se llena en ${m} minutos` }],
        why: `${m} is the number with t, so it is the gallons added each minute.`, whyEs: `${m} es el número con t, por eso son los galones que se agregan cada minuto.` });
  } }
];

// ======================================================================= quadratics: the vertex, a zero, the y-intercept
function ballVertex(r, skill) {
  const k = ri(r, 1, 4), c = ri(r, 3, 12), top = 16 * k * k + c;
  // one/many words for k = 1 ("1 foot", "a 1 pie", "después de 1 segundo", never "1 feet" or "a los 1 segundo")
  const ftK = k === 1 ? 'foot' : 'feet', pieK = k === 1 ? 'pie' : 'pies', segK = k === 1 ? 'después de 1 segundo' : `a los ${k} segundos`;
  return mc(r, { skill, en: `A ball's height is h(t) = ${M}16t² + ${32 * k}t + ${c} feet after t seconds. Its vertex is (${k}, ${top}). What does the vertex mean?`,
    es: `La altura de una pelota es h(t) = ${M}16t² + ${32 * k}t + ${c} pies después de t segundos. Su vértice es (${k}, ${top}). ¿Qué significa el vértice?`,
    key: { en: `the ball is highest, ${top} feet, after ${k} ${k === 1 ? 'second' : 'seconds'}`, es: `la pelota está más alta, a ${top} pies, ${segK}` },
    wrong: [{ en: `the ball is highest, ${k} ${ftK}, after ${top} seconds`, es: `la pelota está más alta, a ${k} ${pieK}, a los ${top} segundos`, tag: 'input-output-swap' }, { en: `the ball hits the ground after ${k} ${k === 1 ? 'second' : 'seconds'}`, es: `la pelota cae al suelo ${segK}`, tag: 'intercept-axis-swap' }, { en: `the ball starts out ${top} feet above the ground`, es: `la pelota empieza a ${top} pies sobre el suelo` }],
    why: `The vertex is the top of the path: at t = ${k}, the height is ${top} feet.`, whyEs: `El vértice es la parte más alta del camino: en t = ${k}, la altura es ${top} pies.` });
}
function ballStart(r, skill) {
  const b = ri(r, 2, 6) * 16, c = ri(r, 3, 15);
  return mc(r, { skill, en: `A ball's height is h(t) = ${M}16t² + ${b}t + ${c} feet after t seconds. What does the y-intercept, ${c}, mean?`,
    es: `La altura de una pelota es h(t) = ${M}16t² + ${b}t + ${c} pies después de t segundos. ¿Qué significa el intercepto con el eje y, ${c}?`,
    key: { en: `the ball starts ${c} feet above the ground`, es: `la pelota empieza a ${c} pies sobre el suelo` },
    wrong: [{ en: `the ball lands on the ground after ${c} seconds`, es: `la pelota cae al suelo a los ${c} segundos`, tag: 'intercept-axis-swap' }, { en: `the ball goes ${c} feet high at the most`, es: `la pelota sube ${c} pies como máximo` }, { en: `the ball is ${c} feet high after 1 second`, es: `la pelota está a ${c} pies después de 1 segundo` }],
    why: `The y-intercept is the height when t = 0, the moment the ball leaves the hand.`, whyEs: `El intercepto con el eje y es la altura cuando t = 0, el momento en que la pelota sale de la mano.` });
}
function ballZero(r, skill) {
  const k = ri(r, 2, 6), a = ri(r, 1, 3);
  return mc(r, { skill, en: `A rock is thrown from the ground, and h(t) = ${M}${16 * a}t(t ${M} ${k}) is its height in feet after t seconds. What does the zero t = ${k} mean?`,
    es: `Se lanza una roca desde el suelo, y h(t) = ${M}${16 * a}t(t ${M} ${k}) es su altura en pies después de t segundos. ¿Qué significa el cero t = ${k}?`,
    key: { en: `the rock lands on the ground after ${k} seconds`, es: `la roca cae al suelo a los ${k} segundos` },
    wrong: [{ en: `the rock starts ${k} feet above the ground`, es: `la roca empieza a ${k} pies sobre el suelo`, tag: 'intercept-axis-swap' }, { en: `the rock is highest after ${k} seconds`, es: `la roca está más alta a los ${k} segundos` }, { en: `the rock rises ${k} feet each second`, es: `la roca sube ${k} pies cada segundo` }],
    why: `At a zero, the height is 0, so the rock is on the ground at t = ${k}.`, whyEs: `En un cero, la altura es 0, por eso la roca está en el suelo en t = ${k}.` });
}
function ballLands(r, skill) {
  const neg = ri(r, 1, 3), pos = ri(r, 3, 8);
  return mc(r, { skill, en: `A model for a ball's height has zeros t = ${M}${neg} and t = ${pos}, with t in seconds after it is thrown. When does the ball hit the ground?`,
    es: `Un modelo de la altura de una pelota tiene ceros t = ${M}${neg} y t = ${pos}, con t en segundos después de lanzarla. ¿Cuándo cae la pelota al suelo?`,
    key: { en: `at ${pos} seconds after the throw`, es: `a los ${pos} segundos del lanzamiento` },
    wrong: [{ en: `at ${M}${neg} seconds after the throw`, es: `a los ${M}${neg} segundos del lanzamiento`, tag: 'non-viable-answer' }, { en: `at ${M}${neg} and at ${pos} seconds`, es: `a los ${M}${neg} y a los ${pos} segundos`, tag: 'non-viable-answer' }, { en: `at ${pos - neg} seconds after the throw`, es: `a los ${pos - neg} segundos del lanzamiento` }],
    why: `A time after the throw can't be negative, so only t = ${pos} fits the story.`, whyEs: `Un tiempo después del lanzamiento no puede ser negativo, por eso solo t = ${pos} encaja con la historia.` });
}
T['quad-interpret-context'] = [
  { name: 'the vertex of a ball', level: 1, topic: 'quadratic', moves: ['interpret'], make: (r) => ballVertex(r, 'quad-interpret-context') },
  { name: 'the y-intercept', level: 1, topic: 'quadratic', moves: ['interpret'], make: (r) => ballStart(r, 'quad-interpret-context') },
  { name: 'a fountain (story)', level: 1, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const k = ri(r, 1, 3), c = ri(r, 2, 6), top = 16 * k * k + c;
    return mcStory(r, 'A water fountain', 'Una fuente de agua', `A fountain shoots water into the air. The water's height is h(t) = ${M}16t² + ${32 * k}t + ${c} feet after t seconds, and the vertex is (${k}, ${top}). What does the vertex tell you?`,
      `Una fuente lanza agua al aire. La altura del agua es h(t) = ${M}16t² + ${32 * k}t + ${c} pies después de t segundos, y el vértice es (${k}, ${top}). ¿Qué te dice el vértice?`,
      { skill: 'quad-interpret-context', en: 'What does the vertex tell you?', es: '¿Qué te dice el vértice?',
        key: { en: `the water is highest, ${top} feet, after ${k} ${k === 1 ? 'second' : 'seconds'}`, es: `el agua está más alta, a ${top} pies, a los ${k} ${k === 1 ? 'segundo' : 'segundos'}` },
        wrong: [{ en: `the water is highest, ${k} feet, after ${top} seconds`, es: `el agua está más alta, a ${k} pies, a los ${top} segundos`, tag: 'input-output-swap' }, { en: `the water falls back down after ${k} ${k === 1 ? 'second' : 'seconds'}`, es: `el agua vuelve a caer a los ${k} ${k === 1 ? 'segundo' : 'segundos'}`, tag: 'intercept-axis-swap' }, { en: `the water starts out ${top} feet above the ground`, es: `el agua empieza a ${top} pies sobre el suelo` }],
        why: `The vertex is the highest point: ${top} feet at t = ${k}.`, whyEs: `El vértice es el punto más alto: ${top} pies en t = ${k}.` });
  } },
  { name: 'a zero', level: 2, topic: 'quadratic', moves: ['interpret'], make: (r) => ballZero(r, 'quad-interpret-context') },
  { name: 'the vertex, again', level: 2, topic: 'quadratic', moves: ['interpret'], make: (r) => ballVertex(r, 'quad-interpret-context') },
  { name: 'a profit (story)', level: 2, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const h = ri(r, 3, 9) * 5, k = ri(r, 4, 12) * 100;
    return mcStory(r, 'Pricing a T-shirt', 'El precio de una camiseta', `A club sells T-shirts. Its profit is P(x) = ${M}2(x ${M} ${h})² + ${k} dollars when each shirt costs x dollars. The vertex is (${h}, ${k}). What does it mean?`,
      `Un club vende camisetas. Su ganancia es P(x) = ${M}2(x ${M} ${h})² + ${k} dólares cuando cada camiseta cuesta x dólares. El vértice es (${h}, ${k}). ¿Qué significa?`,
      { skill: 'quad-interpret-context', en: 'What does the vertex mean?', es: '¿Qué significa el vértice?',
        key: { en: `a price of ${money(h)} gives the most profit, ${money(k)}`, es: `un precio de ${money(h)} da la mayor ganancia, ${money(k)}` },
        wrong: [{ en: `a price of ${money(k)} gives the most profit, ${money(h)}`, es: `un precio de ${money(k)} da la mayor ganancia, ${money(h)}`, tag: 'input-output-swap' }, { en: `a price of ${money(h)} gives no profit at all`, es: `un precio de ${money(h)} no da ninguna ganancia`, tag: 'intercept-axis-swap' }, { en: `a price of ${money(h)} gives the least profit, ${money(k)}`, es: `un precio de ${money(h)} da la menor ganancia, ${money(k)}` }],
        why: `The vertex of this parabola is its highest point, so x = ${h} gives the greatest profit.`, whyEs: `El vértice de esta parábola es su punto más alto, por eso x = ${h} da la mayor ganancia.` });
  } },
  { name: 'when it lands', level: 3, topic: 'quadratic', moves: ['interpret'], make: (r) => ballLands(r, 'quad-interpret-context') },
  { name: 'a zero, again', level: 3, topic: 'quadratic', moves: ['interpret'], make: (r) => ballZero(r, 'quad-interpret-context') },
  { name: 'a rocket (story)', level: 3, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const neg = ri(r, 1, 2), pos = ri(r, 4, 9);
    return mcStory(r, 'A model rocket', 'Un cohete de juguete', `Eli launches a model rocket. A model of its height has zeros at t = ${M}${neg} and t = ${pos} seconds. When does the rocket land?`,
      `Eli lanza un cohete de juguete. Un modelo de su altura tiene ceros en t = ${M}${neg} y t = ${pos} segundos. ¿Cuándo aterriza el cohete?`,
      { skill: 'quad-interpret-context', en: 'When does the rocket land?', es: '¿Cuándo aterriza el cohete?',
        key: { en: `at ${pos} seconds after the launch`, es: `a los ${pos} segundos del lanzamiento` },
        wrong: [{ en: `at ${M}${neg} seconds after the launch`, es: `a los ${M}${neg} segundos del lanzamiento`, tag: 'non-viable-answer' }, { en: `at ${M}${neg} and at ${pos} seconds`, es: `a los ${M}${neg} y a los ${pos} segundos`, tag: 'non-viable-answer' }, { en: `at ${pos + neg} seconds after the launch`, es: `a los ${pos + neg} segundos del lanzamiento` }],
        why: `The rocket can't land before it is launched, so the negative zero is left out.`, whyEs: `El cohete no puede aterrizar antes de lanzarlo, por eso el cero negativo se deja fuera.` });
  } }
];

// ======================================================================= statistics: compare two groups
const GROUPS = [
  { a: 'Team X', b: 'Team Y', aEs: 'el equipo X', bEs: 'el equipo Y', AEs: 'El equipo X', BEs: 'El equipo Y', delA: 'del equipo X', delB: 'del equipo Y', fem: false, what: 'points', whatEs: 'puntos' },
  { a: 'Room 1', b: 'Room 2', aEs: 'el salón 1', bEs: 'el salón 2', AEs: 'El salón 1', BEs: 'El salón 2', delA: 'del salón 1', delB: 'del salón 2', fem: false, what: 'quiz scores', whatEs: 'notas de quiz' },
  { a: 'Farm 1', b: 'Farm 2', aEs: 'la granja 1', bEs: 'la granja 2', AEs: 'La granja 1', BEs: 'La granja 2', delA: 'de la granja 1', delB: 'de la granja 2', fem: true, what: 'pounds of apples per tree', whatEs: 'libras de manzanas por árbol' }
];
// center: 'mean' | 'median'; spread: 'IQR' | 'range'; key: the bigger center and the bigger spread are given by the numbers
function compareSummary(r, skill, center, spread) {
  const g = pick(r, GROUPS), c1 = ri(r, 10, 30), c2 = c1 + ri(r, 3, 12), s1 = ri(r, 2, 8), s2 = s1 + ri(r, 3, 10);
  const hiC = r() < 0.5, hiS = r() < 0.5;
  // group a gets (c1 or c2) and (s1 or s2)
  const ca = hiC ? c2 : c1, cb = hiC ? c1 : c2, sa = hiS ? s2 : s1, sb = hiS ? s1 : s2;
  const cEn = center, cEs = center === 'mean' ? 'media' : 'mediana', sEn = spread, sEs = spread === 'IQR' ? 'rango intercuartil' : 'rango';
  const bigC = ca > cb ? g.a : g.b, bigCEs = ca > cb ? g.AEs : g.BEs, bigS = sa > sb ? g.a : g.b, bigSEs = sa > sb ? g.AEs : g.BEs;
  const smallC = ca > cb ? g.b : g.a, smallCEs = ca > cb ? g.BEs : g.AEs;
  const say = (hc, hs, hcEs, hsEs) => ({ en: `${hc} has the higher ${cEn}, and ${hs} has the larger ${sEn}`, es: `${hcEs} tiene la ${cEs} más alta, y ${hsEs.charAt(0).toLowerCase() + hsEs.slice(1)} tiene el ${sEs} mayor` });
  const key = say(bigC, bigS, bigCEs, bigSEs);
  const reversed = say(smallC, bigS, smallCEs, bigSEs);
  // a center held against a spread (mixed-measures), and a center only (center-only)
  const mixedEn = `${g.a}'s ${cEn} of ${ca} is ${ca > sb ? 'more' : 'less'} than ${g.b}'s ${sEn} of ${sb}, so ${ca > sb ? g.a : g.b} is ahead`;
  const mixedEs = `La ${cEs} ${g.delA}, ${ca}, es ${ca > sb ? 'mayor' : 'menor'} que el ${sEs} ${g.delB}, ${sb}, por eso gana ${ca > sb ? g.aEs : g.bEs}`;
  const onlyEn = `${bigC} has the higher ${cEn}, so ${bigC} is better in every way`;
  const onlyEs = `${bigCEs} tiene la ${cEs} más alta, por eso es mejor en todo`;
  return mc(r, { skill, en: `${g.a}: ${cEn} ${ca} ${g.what}, ${sEn} ${sa}. ${g.b}: ${cEn} ${cb}, ${sEn} ${sb}. Which statement compares both the centers and the spreads?`,
    es: `${g.AEs}: ${cEs} ${ca} ${g.whatEs}, ${sEs} ${sa}. ${g.BEs}: ${cEs} ${cb}, ${sEs} ${sb}. ¿Qué afirmación compara los centros y las dispersiones?`,
    key, wrong: [{ en: mixedEn, es: mixedEs, tag: 'mixed-measures' }, { en: onlyEn, es: onlyEs, tag: 'center-only' }, reversed], plant: r() < 0.5 ? 0 : 1,
    why: `Compare ${cEn} with ${cEn} and ${sEn} with ${sEn}: the bigger ${sEn} means the data is more spread out.`,
    whyEs: `Compara ${cEs} con ${cEs} y ${sEs} con ${sEs}: el ${sEs} mayor significa que los datos están más dispersos.` });
}
function median(list) { const s = list.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
function compareLists(r, skill) {
  const g = pick(r, GROUPS), mid = ri(r, 6, 16) * 5, d1 = ri(r, 1, 3), d2 = d1 + ri(r, 2, 4);
  const l1 = [mid - 2 * d1, mid - d1, mid, mid + d1, mid + 2 * d1], l2 = [mid - 2 * d2, mid - d2, mid, mid + d2, mid + 2 * d2];
  const wide = r() < 0.5, la = wide ? l2 : l1, lb = wide ? l1 : l2;
  if (median(la) !== median(lb)) return null;
  const big = wide ? g.a : g.b, bigEs = wide ? g.AEs : g.BEs, small = wide ? g.b : g.a, smallEs = wide ? g.BEs : g.AEs;
  const delBig = wide ? g.delA : g.delB, delSmall = wide ? g.delB : g.delA, spread = g.fem ? 'dispersa' : 'disperso';
  return mc(r, { skill, en: `${g.a}: ${la.join(', ')}. ${g.b}: ${lb.join(', ')}. Which statement compares both the centers and the spreads?`,
    es: `${g.AEs}: ${la.join(', ')}. ${g.BEs}: ${lb.join(', ')}. ¿Qué afirmación compara los centros y las dispersiones?`,
    key: { en: `the medians are the same, but ${big} is more spread out`, es: `las medianas son iguales, pero ${bigEs.charAt(0).toLowerCase() + bigEs.slice(1)} está más ${spread}` },
    wrong: [{ en: `${small}'s median is more than ${big}'s range, so ${small} is ahead`, es: `la mediana ${delSmall} es mayor que el rango ${delBig}, por eso va adelante`, tag: 'mixed-measures' },
      { en: `the medians are the same, so the two groups are alike in every way`, es: `las medianas son iguales, por eso los dos grupos son iguales en todo`, tag: 'center-only' },
      { en: `the medians are the same, but ${small} is more spread out`, es: `las medianas son iguales, pero ${smallEs.charAt(0).toLowerCase() + smallEs.slice(1)} está más ${spread}` }], plant: r() < 0.5 ? 0 : 1,
    why: `Both lists have the median ${mid}. The range of ${big} is bigger, so its data is more spread out.`,
    whyEs: `Las dos listas tienen la mediana ${mid}. El rango ${delBig} es mayor, por eso sus datos están más dispersos.` });
}
T['stat-compare-distributions'] = [
  { name: 'means and IQRs', level: 1, topic: 'word', moves: ['compare', 'interpret'], make: (r) => compareSummary(r, 'stat-compare-distributions', 'mean', 'IQR') },
  { name: 'medians and ranges', level: 1, topic: 'word', moves: ['compare', 'interpret'], make: (r) => compareSummary(r, 'stat-compare-distributions', 'median', 'range') },
  { name: 'two classes (story)', level: 1, topic: 'word', word: true, moves: ['compare', 'interpret'], make(r) {
    const m1 = ri(r, 70, 80), m2 = m1 + ri(r, 4, 10), q1 = ri(r, 5, 9), q2 = q1 + ri(r, 4, 9);
    return mcStory(r, 'Two classes', 'Dos clases', `Two classes took the same test. Class 1 had a median of ${m1} and an IQR of ${q2}. Class 2 had a median of ${m2} and an IQR of ${q1}. Which statement compares both the centers and the spreads?`,
      `Dos clases hicieron el mismo examen. La clase 1 tuvo una mediana de ${m1} y un rango intercuartil de ${q2}. La clase 2 tuvo una mediana de ${m2} y un rango intercuartil de ${q1}. ¿Qué afirmación compara los centros y las dispersiones?`,
      { skill: 'stat-compare-distributions', en: 'Which statement compares both the centers and the spreads?', es: '¿Qué afirmación compara los centros y las dispersiones?',
        key: { en: 'Class 2 scored higher in the middle, and Class 1 varied more', es: 'La clase 2 sacó más en el centro, y la clase 1 varió más' },
        wrong: [{ en: `Class 1's IQR is more than Class 2's, so Class 1 scored higher`, es: 'El rango intercuartil de la clase 1 es mayor, por eso la clase 1 sacó más', tag: 'mixed-measures' },
          { en: 'Class 2 scored higher in the middle, so it was better in every way', es: 'La clase 2 sacó más en el centro, por eso fue mejor en todo', tag: 'center-only' },
          { en: 'Class 1 scored higher in the middle, and Class 2 varied more', es: 'La clase 1 sacó más en el centro, y la clase 2 varió más' }],
        why: 'The medians tell the middle, and the IQRs tell the spread.', whyEs: 'Las medianas dicen el centro, y los rangos intercuartiles dicen la dispersión.' });
  } },
  { name: 'two lists', level: 2, topic: 'word', moves: ['compare', 'interpret'], make: (r) => compareLists(r, 'stat-compare-distributions') },
  { name: 'means and ranges', level: 2, topic: 'word', moves: ['compare', 'interpret'], make: (r) => compareSummary(r, 'stat-compare-distributions', 'mean', 'range') },
  { name: 'two runners (story)', level: 2, topic: 'word', word: true, moves: ['compare', 'interpret'], make(r) {
    const a = ri(r, 50, 60), b = a + ri(r, 2, 6);
    return mcStory(r, 'Two runners', 'Dos corredoras', `Mia and Zoe each ran the same lap five times. Mia's times had a mean of ${a} seconds and a range of 12. Zoe's times had a mean of ${b} seconds and a range of 3. Which statement compares both the centers and the spreads?`,
      `Mia y Zoe corrieron la misma vuelta cinco veces cada una. Los tiempos de Mia tuvieron una media de ${a} segundos y un rango de 12. Los de Zoe tuvieron una media de ${b} segundos y un rango de 3. ¿Qué afirmación compara los centros y las dispersiones?`,
      { skill: 'stat-compare-distributions', en: 'Which statement compares both the centers and the spreads?', es: '¿Qué afirmación compara los centros y las dispersiones?',
        key: { en: 'Mia was faster on average, and Zoe’s times were steadier', es: 'Mia fue más rápida en promedio, y los tiempos de Zoe fueron más parejos' },
        wrong: [{ en: 'Mia’s mean is more than Zoe’s range, so Zoe was faster', es: 'La media de Mia es mayor que el rango de Zoe, por eso Zoe fue más rápida', tag: 'mixed-measures' },
          { en: 'Mia was faster on average, so she was better in every way', es: 'Mia fue más rápida en promedio, por eso fue mejor en todo', tag: 'center-only' },
          { en: 'Zoe was faster on average, and Mia’s times were steadier', es: 'Zoe fue más rápida en promedio, y los tiempos de Mia fueron más parejos' }],
        why: 'A lower mean time is faster, and a smaller range means steadier times.', whyEs: 'Un tiempo medio menor es más rápido, y un rango menor significa tiempos más parejos.' });
  } },
  { name: 'two lists, again', level: 3, topic: 'word', moves: ['compare', 'interpret'], make: (r) => compareLists(r, 'stat-compare-distributions') },
  { name: 'medians and IQRs', level: 3, topic: 'word', moves: ['compare', 'interpret'], make: (r) => compareSummary(r, 'stat-compare-distributions', 'median', 'IQR') },
  { name: 'two orchards (story)', level: 3, topic: 'word', word: true, moves: ['compare', 'interpret'], make(r) {
    const m = ri(r, 20, 40);
    return mcStory(r, 'Two orchards', 'Dos huertos', `Two orchards weighed the apples from 9 trees each. Both had a median of ${m} pounds per tree. The IQR was 4 pounds at the first orchard and 15 pounds at the second. Which statement compares both the centers and the spreads?`,
      `Dos huertos pesaron las manzanas de 9 árboles cada uno. Los dos tuvieron una mediana de ${m} libras por árbol. El rango intercuartil fue de 4 libras en el primer huerto y de 15 libras en el segundo. ¿Qué afirmación compara los centros y las dispersiones?`,
      { skill: 'stat-compare-distributions', en: 'Which statement compares both the centers and the spreads?', es: '¿Qué afirmación compara los centros y las dispersiones?',
        key: { en: 'the centers match, but the second orchard varies more', es: 'los centros coinciden, pero el segundo huerto varía más' },
        wrong: [{ en: 'the second IQR is more than the first median, so it grew more', es: 'el segundo rango intercuartil es mayor que la primera mediana, por eso creció más', tag: 'mixed-measures' },
          { en: 'the centers match, so the two orchards are alike in every way', es: 'los centros coinciden, por eso los dos huertos son iguales en todo', tag: 'center-only' },
          { en: 'the centers match, but the first orchard varies more', es: 'los centros coinciden, pero el primer huerto varía más' }],
        why: 'The medians are the same, and the bigger IQR shows more spread.', whyEs: 'Las medianas son iguales, y el rango intercuartil mayor muestra más dispersión.' });
  } }
];

// ======================================================================= statistics: the slope and intercept of a line of best fit
const FITS = [
  { en: (m, b) => `A line of best fit for hours studied, x, and test score, y, is y = ${m}x + ${b}.`, es: (m, b) => `Una recta de mejor ajuste para las horas de estudio, x, y la nota del examen, y, es y = ${m}x + ${b}.`,
    rate: (m) => ({ en: `each extra hour of study goes with about ${m} more points`, es: `cada hora más de estudio va con unos ${m} puntos más` }),
    start: (b) => ({ en: `a student who studies 0 hours scores about ${b} points`, es: `un estudiante que estudia 0 horas saca unos ${b} puntos` }),
    count: (m) => ({ en: `a typical student studies about ${m} hours for the test`, es: `un estudiante típico estudia unas ${m} horas para el examen` }) },
  { en: (m, b) => `A line of best fit for the age of a puppy in weeks, x, and its weight in pounds, y, is y = ${m}x + ${b}.`, es: (m, b) => `Una recta de mejor ajuste para la edad de un cachorro en semanas, x, y su peso en libras, y, es y = ${m}x + ${b}.`,
    rate: (m) => ({ en: `each extra week of age goes with about ${m} more pounds`, es: `cada semana más de edad va con unas ${m} libras más` }),
    start: (b) => ({ en: `a puppy that is 0 weeks old weighs about ${b} pounds`, es: `un cachorro de 0 semanas pesa unas ${b} libras` }),
    count: (m) => ({ en: `a typical puppy is about ${m} weeks old in the data`, es: `un cachorro típico tiene unas ${m} semanas en los datos` }) },
  { en: (m, b) => `A line of best fit for the temperature in °F, x, and drinks sold at a stand, y, is y = ${m}x + ${b}.`, es: (m, b) => `Una recta de mejor ajuste para la temperatura en °F, x, y las bebidas vendidas en un puesto, y, es y = ${m}x + ${b}.`,
    rate: (m) => ({ en: `each extra degree goes with about ${m} more drinks sold`, es: `cada grado más va con unas ${m} bebidas más vendidas` }),
    start: (b) => ({ en: `a day at 0 degrees goes with about ${b} drinks sold`, es: `un día a 0 grados va con unas ${b} bebidas vendidas` }),
    count: (m) => ({ en: `a typical day in the data is about ${m} degrees`, es: `un día típico en los datos tiene unos ${m} grados` }) }
];
function fitQuestion(r, skill, askSlope, decimal) {
  const c = pick(r, FITS), m = decimal ? ri(r, 12, 49) / 10 : ri(r, 2, 9), b = ri(r, 10, 60);
  if (m === b) return null;
  const rate = c.rate(m), start = c.start(b);
  return mc(r, { skill, en: `${c.en(m, b)} What does ${askSlope ? m : b} mean?`, es: `${c.es(m, b)} ¿Qué significa ${askSlope ? m : b}?`,
    key: askSlope ? rate : start,
    wrong: [Object.assign({ tag: 'rate-start-swap' }, askSlope ? c.start(m) : c.rate(b)), askSlope ? c.rate(b) : c.start(m), c.count(askSlope ? m : b)],
    why: askSlope ? `${m} is the slope: the predicted change in y for each 1 added to x.` : `${b} is the y-intercept: the predicted y when x is 0.`,
    whyEs: askSlope ? `${m} es la pendiente: el cambio predicho de y por cada 1 que se suma a x.` : `${b} es el intercepto con el eje y: la y predicha cuando x es 0.` });
}
T['stat-interpret-slope-intercept'] = [
  { name: 'the slope of a fit', level: 1, topic: 'word', moves: ['interpret'], make: (r) => fitQuestion(r, 'stat-interpret-slope-intercept', true, false) },
  { name: 'the intercept of a fit', level: 1, topic: 'word', moves: ['interpret'], make: (r) => fitQuestion(r, 'stat-interpret-slope-intercept', false, false) },
  { name: 'phone time (story)', level: 1, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const m = ri(r, 2, 6), b = ri(r, 20, 40);
    return mcStory(r, 'Screen time', 'Tiempo de pantalla', `A class tracked hours online, x, and hours of sleep lost, y. They found the line y = 0.${m}x + ${b / 10}. What does 0.${m} mean?`,
      `Una clase anotó las horas en línea, x, y las horas de sueño perdidas, y. Encontraron la recta y = 0.${m}x + ${b / 10}. ¿Qué significa 0.${m}?`,
      { skill: 'stat-interpret-slope-intercept', en: `What does 0.${m} mean?`, es: `¿Qué significa 0.${m}?`,
        key: { en: `each extra hour online goes with about 0.${m} hours of sleep lost`, es: `cada hora más en línea va con unas 0.${m} horas de sueño perdidas` },
        wrong: [{ en: `a student with 0 hours online loses about 0.${m} hours of sleep`, es: `un estudiante con 0 horas en línea pierde unas 0.${m} horas de sueño`, tag: 'rate-start-swap' },
          { en: `each extra hour online goes with about ${b / 10} hours of sleep lost`, es: `cada hora más en línea va con unas ${b / 10} horas de sueño perdidas` },
          { en: `a typical student spends about 0.${m} hours online each day`, es: `un estudiante típico pasa unas 0.${m} horas en línea cada día` }],
        why: `0.${m} is the slope, the change in y for each extra hour.`, whyEs: `0.${m} es la pendiente, el cambio de y por cada hora más.` });
  } },
  { name: 'a decimal slope', level: 2, topic: 'word', moves: ['interpret'], make: (r) => fitQuestion(r, 'stat-interpret-slope-intercept', true, true) },
  { name: 'the intercept, again', level: 2, topic: 'word', moves: ['interpret'], make: (r) => fitQuestion(r, 'stat-interpret-slope-intercept', false, true) },
  { name: 'arm span (story)', level: 2, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const m = ri(r, 11, 19) / 10, b = ri(r, 30, 60);
    return mcStory(r, 'Plant growth', 'El crecimiento de plantas', `A science club measured bean plants. For days since planting, x, and height in millimeters, y, the line of best fit is y = ${m}x + ${b}. What does ${m} mean?`,
      `Un club de ciencias midió plantas de frijol. Para los días desde la siembra, x, y la altura en milímetros, y, la recta de mejor ajuste es y = ${m}x + ${b}. ¿Qué significa ${m}?`,
      { skill: 'stat-interpret-slope-intercept', en: `What does ${m} mean?`, es: `¿Qué significa ${m}?`,
        key: { en: `the plants grow about ${m} millimeters each day`, es: `las plantas crecen unos ${m} milímetros cada día` },
        wrong: [{ en: `the plants are about ${m} millimeters tall when planted`, es: `las plantas miden unos ${m} milímetros al sembrarlas`, tag: 'rate-start-swap' },
          { en: `the plants grow about ${b} millimeters each day`, es: `las plantas crecen unos ${b} milímetros cada día` },
          { en: `the plants grow for about ${m} days in all`, es: `las plantas crecen durante unos ${m} días en total` }],
        why: `${m} is the slope, the predicted growth for each extra day.`, whyEs: `${m} es la pendiente, el crecimiento predicho por cada día más.` });
  } },
  { name: 'the slope, harder', level: 3, topic: 'word', moves: ['interpret'], make: (r) => fitQuestion(r, 'stat-interpret-slope-intercept', true, true) },
  { name: 'the intercept, harder', level: 3, topic: 'word', moves: ['interpret'], make: (r) => fitQuestion(r, 'stat-interpret-slope-intercept', false, false) },
  { name: 'used cars (story)', level: 3, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const m = ri(r, 9, 18) * 100, b = ri(r, 18, 30) * 1000;
    return mcStory(r, 'Used cars', 'Carros usados', `A dealer looked at used cars of one model. For age in years, x, and price in dollars, y, the line of best fit is y = ${M}${m}x + ${b}. What does ${M}${m} mean?`,
      `Un vendedor miró carros usados de un modelo. Para la edad en años, x, y el precio en dólares, y, la recta de mejor ajuste es y = ${M}${m}x + ${b}. ¿Qué significa ${M}${m}?`,
      { skill: 'stat-interpret-slope-intercept', en: `What does ${M}${m} mean?`, es: `¿Qué significa ${M}${m}?`,
        key: { en: `each extra year goes with about ${money(m)} less in price`, es: `cada año más va con unos ${money(m)} menos de precio` },
        wrong: [{ en: `a new car of this model costs about ${money(m)}`, es: `un carro nuevo de este modelo cuesta unos ${money(m)}`, tag: 'rate-start-swap' },
          { en: `each extra year goes with about ${money(m)} more in price`, es: `cada año más va con unos ${money(m)} más de precio` },
          { en: `each extra year goes with about ${money(b)} less in price`, es: `cada año más va con unos ${money(b)} menos de precio` }],
        why: `The slope is negative, so the predicted price drops ${money(m)} for each year.`, whyEs: `La pendiente es negativa, por eso el precio predicho baja ${money(m)} por cada año.` });
  } }
];

// ======================================================================= statistics: correlation is not causation
const LINKS = [
  { a: 'ice cream sales', b: 'sunburns', aEs: 'las ventas de helado', bEs: 'las quemaduras de sol', moreA: 'more ice cream sales', moreB: 'more sunburns', moreAEs: 'más ventas de helado', moreBEs: 'más quemaduras de sol', z: 'hot, sunny weather', zEs: 'el clima caluroso y soleado' },
  { a: 'shoe size', b: 'reading level in children', aEs: 'la talla de zapato', bEs: 'el nivel de lectura en los niños', moreA: 'bigger shoe sizes', moreB: 'higher reading levels', moreAEs: 'tallas de zapato más grandes', moreBEs: 'niveles de lectura más altos', z: 'getting older', zEs: 'crecer en edad' },
  { a: 'umbrellas sold', b: 'car crashes', aEs: 'los paraguas vendidos', bEs: 'los choques de carros', moreA: 'more umbrellas sold', moreB: 'more car crashes', moreAEs: 'más paraguas vendidos', moreBEs: 'más choques de carros', z: 'rainy days', zEs: 'los días de lluvia' },
  { a: 'firefighters at a fire', b: 'damage from the fire', aEs: 'los bomberos en un incendio', bEs: 'el daño del incendio', moreA: 'more firefighters at a fire', moreB: 'more damage from the fire', moreAEs: 'más bomberos en un incendio', moreBEs: 'más daño del incendio', z: 'the size of the fire', zEs: 'el tamaño del incendio' },
  { a: 'hot chocolate sales', b: 'flu cases', aEs: 'las ventas de chocolate caliente', bEs: 'los casos de gripe', moreA: 'more hot chocolate sales', moreB: 'more flu cases', moreAEs: 'más ventas de chocolate caliente', moreBEs: 'más casos de gripe', z: 'cold winter weather', zEs: 'el frío del invierno' },
  { a: 'swimsuits sold', b: 'lemonade sold', aEs: 'los trajes de baño vendidos', bEs: 'la limonada vendida', moreA: 'more swimsuits sold', moreB: 'more lemonade sold', moreAEs: 'más trajes de baño vendidos', moreBEs: 'más limonada vendida', z: 'summer heat', zEs: 'el calor del verano' }
];
function causeBest(r, skill) {
  const c = pick(r, LINKS), up = pick(r, ['a strong positive link', 'a positive link']), upEs = up === 'a positive link' ? 'una relación positiva' : 'una relación positiva fuerte';
  return mc(r, { skill, en: `A study finds ${up} between ${c.a} and ${c.b}. Which statement is best?`, es: `Un estudio encuentra ${upEs} entre ${c.aEs} y ${c.bEs}. ¿Qué afirmación es la mejor?`,
    key: { en: 'the two are linked, but that does not show a cause', es: 'los dos están relacionados, pero eso no muestra una causa' },
    wrong: [{ en: `having ${c.moreA} causes ${c.moreB}`, es: `si hay ${c.moreAEs}, eso causa ${c.moreBEs}`, tag: 'correlation-as-cause' },
      { en: `having ${c.moreB} causes ${c.moreA}`, es: `si hay ${c.moreBEs}, eso causa ${c.moreAEs}`, tag: 'correlation-as-cause' },
      { en: 'the two amounts have no link at all', es: 'las dos cantidades no tienen ninguna relación' }],
    why: `Both could go up because of something else, like ${c.z}.`, whyEs: `Los dos podrían subir por otra cosa, como ${c.zEs}.` });
}
function causeYesNo(r, skill) {
  const c = pick(r, LINKS), rr = ri(r, 80, 95) / 100;
  return mc(r, { skill, en: `For many towns, ${c.a} and ${c.b} have a correlation of r = ${rr}. Does this show that one causes the other?`, es: `En muchos pueblos, ${c.aEs} y ${c.bEs} tienen una correlación de r = ${rr}. ¿Muestra esto que uno causa el otro?`,
    key: { en: 'No, a strong link alone can’t show a cause', es: 'No, una relación fuerte sola no puede mostrar una causa' },
    wrong: [{ en: 'Yes, r is close to 1, so one causes the other', es: 'Sí, r está cerca de 1, por eso uno causa el otro', tag: 'correlation-as-cause' },
      { en: 'Yes, they go up together, so one causes the other', es: 'Sí, suben juntos, por eso uno causa el otro', tag: 'correlation-as-cause' },
      { en: 'No, a value of r must be exactly 1 to show it', es: 'No, el valor de r tiene que ser exactamente 1 para mostrarlo' }],
    why: `Even a strong r only shows a link. Something else, like ${c.z}, could drive both.`, whyEs: `Aun una r fuerte solo muestra una relación. Otra cosa, como ${c.zEs}, podría mover a los dos.` });
}
function causeStudy(r, skill) {
  const ctx = pick(r, [
    { en: 'a new study app raises test scores', es: 'una nueva aplicación de estudio sube las notas' },
    { en: 'a new plant food makes tomatoes grow bigger', es: 'un nuevo abono hace crecer más los tomates' },
    { en: 'a morning snack helps students focus', es: 'una merienda en la mañana ayuda a concentrarse' },
    { en: 'music in class helps students finish work faster', es: 'la música en clase ayuda a terminar el trabajo más rápido' }
  ]);
  return mc(r, { skill, en: `A school wants to know if ${ctx.en}. Which plan could show a cause?`, es: `Una escuela quiere saber si ${ctx.es}. ¿Qué plan podría mostrar una causa?`,
    key: { en: 'an experiment with two groups chosen at random', es: 'un experimento con dos grupos elegidos al azar' },
    wrong: [{ en: 'a survey that finds a strong link between the two', es: 'una encuesta que encuentra una relación fuerte entre los dos', tag: 'correlation-as-cause' },
      { en: 'a scatter plot of past data with r close to 1', es: 'un diagrama de dispersión de datos pasados con r cerca de 1', tag: 'correlation-as-cause' },
      { en: 'asking a few students what they think about it', es: 'preguntar a unos pocos estudiantes qué opinan' }],
    why: 'Only a random experiment keeps other causes the same in both groups.', whyEs: 'Solo un experimento al azar mantiene las otras causas iguales en los dos grupos.' });
}
T['stat-correlation-causation'] = [
  { name: 'which statement', level: 1, topic: 'word', moves: ['interpret'], make: (r) => causeBest(r, 'stat-correlation-causation') },
  { name: 'which statement, again', level: 1, topic: 'word', moves: ['interpret'], make: (r) => causeBest(r, 'stat-correlation-causation') },
  { name: 'a news story (story)', level: 1, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const c = pick(r, LINKS);
    return mcStory(r, 'A news story', 'Una noticia', `A news story says that places with ${c.moreA} also have ${c.moreB}. The writer says one causes the other. Is the writer right to say that?`,
      `Una noticia dice que los lugares con ${c.moreAEs} también tienen ${c.moreBEs}. El autor dice que uno causa el otro. ¿Tiene razón el autor al decir eso?`,
      { skill: 'stat-correlation-causation', en: 'Is the writer right to say that?', es: '¿Tiene razón el autor al decir eso?',
        key: { en: 'No, a link in data does not prove a cause', es: 'No, una relación en los datos no prueba una causa' },
        wrong: [{ en: 'Yes, a link in data proves a cause', es: 'Sí, una relación en los datos prueba una causa', tag: 'correlation-as-cause' },
          { en: 'Yes, because the two go up together', es: 'Sí, porque los dos suben juntos', tag: 'correlation-as-cause' },
          { en: 'No, because the two are not linked', es: 'No, porque los dos no están relacionados' }],
        why: `Something else, like ${c.z}, could make both go up.`, whyEs: `Otra cosa, como ${c.zEs}, podría hacer subir a los dos.` });
  } },
  { name: 'does r show a cause', level: 2, topic: 'word', moves: ['interpret'], make: (r) => causeYesNo(r, 'stat-correlation-causation') },
  { name: 'which statement, typical', level: 2, topic: 'word', moves: ['interpret'], make: (r) => causeBest(r, 'stat-correlation-causation') },
  { name: 'a health claim (story)', level: 2, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const rr = ri(r, 70, 90) / 100;
    return mcStory(r, 'Breakfast and grades', 'Desayuno y notas', `A survey of students found r = ${rr} for days a week eating breakfast and grade average. A poster says breakfast raises grades. What can the survey show?`,
      `Una encuesta a estudiantes encontró r = ${rr} entre los días por semana que desayunan y el promedio de notas. Un cartel dice que el desayuno sube las notas. ¿Qué puede mostrar la encuesta?`,
      { skill: 'stat-correlation-causation', en: 'What can the survey show?', es: '¿Qué puede mostrar la encuesta?',
        key: { en: 'a link between the two, but not a cause', es: 'una relación entre los dos, pero no una causa' },
        wrong: [{ en: 'that eating breakfast raises grades', es: 'que desayunar sube las notas', tag: 'correlation-as-cause' },
          { en: 'that good grades make students hungry', es: 'que las buenas notas dan hambre a los estudiantes', tag: 'correlation-as-cause' },
          { en: 'no link at all between the two', es: 'ninguna relación entre los dos' }],
        why: 'A survey can show a link. Other things, like sleep, could affect both.', whyEs: 'Una encuesta puede mostrar una relación. Otras cosas, como el sueño, podrían afectar a los dos.' });
  } },
  { name: 'a study plan', level: 3, topic: 'word', moves: ['interpret'], make: (r) => causeStudy(r, 'stat-correlation-causation') },
  { name: 'does r show a cause, again', level: 3, topic: 'word', moves: ['interpret'], make: (r) => causeYesNo(r, 'stat-correlation-causation') },
  { name: 'a garden test (story)', level: 3, topic: 'word', word: true, moves: ['interpret'], make(r) {
    const n0 = ri(r, 10, 20) * 2;
    return mcStory(r, 'A garden test', 'Una prueba en el huerto', `Ana wants to know if a plant food helps peppers grow. She has ${n0} pepper plants. Which plan could show that the food causes more growth?`,
      `Ana quiere saber si un abono ayuda a crecer a los pimientos. Tiene ${n0} plantas de pimiento. ¿Qué plan podría mostrar que el abono causa más crecimiento?`,
      { skill: 'stat-correlation-causation', en: 'Which plan could show a cause?', es: '¿Qué plan podría mostrar una causa?',
        key: { en: `feed ${n0 / 2} plants picked at random and compare`, es: `dar abono a ${n0 / 2} plantas elegidas al azar y comparar` },
        wrong: [{ en: 'find a link between food and growth in old notes', es: 'buscar una relación entre abono y crecimiento en notas viejas', tag: 'correlation-as-cause' },
          { en: 'feed every plant and see if they all grow', es: 'dar abono a todas las plantas y ver si crecen', tag: 'correlation-as-cause' },
          { en: 'ask a friend which plants look the best', es: 'preguntar a un amigo qué plantas se ven mejor' }],
        why: 'Random groups make the two halves alike, so the food is the only difference.', whyEs: 'Los grupos al azar hacen parecidas las dos mitades, por eso el abono es la única diferencia.' });
  } }
];

// ======================================================================= exponential: which grows faster later on
// a linear amount (m per step, from b) against an exponential one (a times r each step): the exponential starts lower and
// ends higher; the question asks about a later input, checked here
function growthPair(r) {
  const base = pick(r, [2, 3]), a = ri(r, 1, 5), m = ri(r, 20, 60), b = ri(r, 0, 40);
  let cross = -1;
  for (let x = 1; x <= 14; x++) { if (a * Math.pow(base, x) > m * x + b) { cross = x; break; } }
  if (cross < 3 || cross > 9 || a >= b + m) return null;
  return { base, a, m, b, cross, later: cross + ri(r, 2, 4) };
}
function growthSay(r, skill, P) {
  const names = pick(r, [['Mia', 'Leo'], ['Ivy', 'Raj'], ['Nora', 'Sol'], ['Eva', 'Tom']]), lin = names[0], ex = names[1];
  const word = P.base === 2 ? 'doubles' : 'triples', wordEs = P.base === 2 ? 'se duplica' : 'se triplica';
  return mc(r, { skill, en: `${lin}'s savings start at $${P.b} and grow by $${P.m} each week. ${ex}'s savings start at $${P.a} and ${P.base === 2 ? 'double' : 'triple'} each week. Whose savings are larger after week ${P.later}?`,
    es: `Los ahorros de ${lin} empiezan en $${P.b} y crecen $${P.m} cada semana. Los ahorros de ${ex} empiezan en $${P.a} y se ${P.base === 2 ? 'duplican' : 'triplican'} cada semana. ¿Quién tiene más ahorros después de la semana ${P.later}?`,
    key: { en: `${ex}'s, because the amount that ${word} passes the other`, es: `los de ${ex}, porque la cantidad que ${wordEs} pasa a la otra` },
    wrong: [{ en: `${lin}'s, because ${lin} has more in the first weeks`, es: `los de ${lin}, porque ${lin} tiene más en las primeras semanas`, tag: 'early-values-only' },
      { en: `${lin}'s, because adding $${P.m} beats starting at $${P.a}`, es: `los de ${lin}, porque sumar $${P.m} le gana a empezar con $${P.a}`, tag: 'early-values-only' },
      { en: 'Neither, because both amounts go up each week', es: 'Ninguno, porque las dos cantidades suben cada semana' }],
    why: `By week ${P.cross}, the amount that ${word} is already ahead, and it pulls away after that.`, whyEs: `Para la semana ${P.cross}, la cantidad que ${wordEs} ya va adelante, y después se aleja más.` });
}
function growthTable(r, skill, P) {
  const xs = [0, 1, 2, 3], f = xs.map((x) => P.m * x + P.b), g = xs.map((x) => P.a * Math.pow(P.base, x));
  return mc(r, { skill, en: `For x = 0, 1, 2, 3, f(x) is ${f.join(', ')} and g(x) is ${g.join(', ')}. The patterns go on. Which is greater at x = ${P.later}?`,
    es: `Para x = 0, 1, 2, 3, f(x) es ${f.join(', ')} y g(x) es ${g.join(', ')}. Los patrones siguen. ¿Cuál es mayor en x = ${P.later}?`,
    key: { en: `g(x), since it is multiplied by ${P.base} each time`, es: `g(x), porque se multiplica por ${P.base} cada vez` },
    wrong: [{ en: `f(x), since it is greater for the first values`, es: `f(x), porque es mayor en los primeros valores`, tag: 'early-values-only' },
      { en: `f(x), since it goes up by ${P.m} each time`, es: `f(x), porque sube ${P.m} cada vez`, tag: 'early-values-only' },
      { en: `neither, since they will be equal by then`, es: `ninguna, porque para entonces serán iguales` }],
    why: `g(x) is multiplied by ${P.base} each step, while f(x) only adds ${P.m}. g(x) passes f(x) at x = ${P.cross}.`,
    whyEs: `g(x) se multiplica por ${P.base} en cada paso, y f(x) solo suma ${P.m}. g(x) pasa a f(x) en x = ${P.cross}.` });
}
function growthRules(r, skill) {
  const m = ri(r, 3, 9) * 10, base = 2;
  let cross = -1;
  for (let x = 1; x <= 20; x++) { if (Math.pow(base, x) > m * x) { cross = x; break; } }
  if (cross < 0) return null;
  return mc(r, { skill, en: `Compare f(x) = ${m}x and g(x) = 2^x for x ≥ 1. Which statement is true?`, es: `Compara f(x) = ${m}x y g(x) = 2^x para x ≥ 1. ¿Qué afirmación es verdadera?`,
    key: { en: 'g(x) is less at first, but later it is greater', es: 'g(x) es menor al principio, pero después es mayor' },
    wrong: [{ en: 'f(x) is greater at first, so it stays greater', es: 'f(x) es mayor al principio, por eso sigue siendo mayor', tag: 'early-values-only' },
      { en: 'g(x) is greater for every value of x', es: 'g(x) es mayor para todo valor de x' },
      { en: 'f(x) and g(x) are equal for every x', es: 'f(x) y g(x) son iguales para todo x' }],
    why: `f(1) = ${m} is more than g(1) = 2, but g(x) doubles each step and passes f(x) at x = ${cross}.`,
    whyEs: `f(1) = ${m} es más que g(1) = 2, pero g(x) se duplica en cada paso y pasa a f(x) en x = ${cross}.` });
}
T['exp-compare-growth'] = [
  { name: 'two savings plans', level: 1, topic: 'exponential', moves: ['compare', 'interpret'], make(r) { const P = growthPair(r); return P && growthSay(r, 'exp-compare-growth', P); } },
  { name: 'two savings plans, again', level: 1, topic: 'exponential', moves: ['compare', 'interpret'], make(r) { const P = growthPair(r); return P && growthSay(r, 'exp-compare-growth', P); } },
  { name: 'bacteria (story)', level: 1, topic: 'word', word: true, moves: ['compare', 'interpret'], make(r) {
    const m = ri(r, 40, 90), y = ri(r, 9, 12);
    return mcStory(r, 'Two cultures', 'Dos cultivos', `Dish 1 starts with 500 cells and gains ${m} cells each hour. Dish 2 starts with 10 cells and doubles each hour. Which dish has more cells after ${y} hours?`,
      `El plato 1 empieza con 500 células y gana ${m} células cada hora. El plato 2 empieza con 10 células y se duplica cada hora. ¿Qué plato tiene más células después de ${y} horas?`,
      { skill: 'exp-compare-growth', en: `Which dish has more cells after ${y} hours?`, es: `¿Qué plato tiene más células después de ${y} horas?`,
        key: { en: 'Dish 2, because doubling soon passes adding', es: 'el plato 2, porque duplicar pronto supera a sumar' },
        wrong: [{ en: 'Dish 1, because it has more cells at first', es: 'el plato 1, porque tiene más células al principio', tag: 'early-values-only' },
          { en: `Dish 1, because ${m} cells beats doubling 10`, es: `el plato 1, porque ${m} células le gana a duplicar 10`, tag: 'early-values-only' },
          { en: 'Neither, because the two dishes stay equal', es: 'ninguno, porque los dos platos quedan iguales' }],
        why: `After ${y} hours, Dish 2 has 10 · 2^${y} = ${10 * Math.pow(2, y)} cells, more than Dish 1's ${500 + m * y}.`, whyEs: `Después de ${y} horas, el plato 2 tiene 10 · 2^${y} = ${10 * Math.pow(2, y)} células, más que las ${500 + m * y} del plato 1.` });
  } },
  { name: 'two tables', level: 2, topic: 'exponential', moves: ['read-table', 'compare', 'interpret'], make(r) { const P = growthPair(r); return P && growthTable(r, 'exp-compare-growth', P); } },
  { name: 'two savings plans, typical', level: 2, topic: 'exponential', moves: ['compare', 'interpret'], make(r) { const P = growthPair(r); return P && growthSay(r, 'exp-compare-growth', P); } },
  { name: 'a video (story)', level: 2, topic: 'word', word: true, moves: ['compare', 'interpret'], make(r) {
    const m = ri(r, 3, 6) * 100, y = ri(r, 11, 14);
    return mcStory(r, 'Two videos', 'Dos videos', `Video 1 has 2,000 views and gets ${m} more each day. Video 2 has 5 views, and its views double each day. Which video has more views on day ${y}?`,
      `El video 1 tiene 2,000 vistas y gana ${m} más cada día. El video 2 tiene 5 vistas, y sus vistas se duplican cada día. ¿Qué video tiene más vistas el día ${y}?`,
      { skill: 'exp-compare-growth', en: `Which video has more views on day ${y}?`, es: `¿Qué video tiene más vistas el día ${y}?`,
        key: { en: 'Video 2, since doubling soon passes adding', es: 'el video 2, porque duplicar pronto supera a sumar' },
        wrong: [{ en: 'Video 1, since it has more views at first', es: 'el video 1, porque tiene más vistas al principio', tag: 'early-values-only' },
          { en: `Video 1, since ${m} a day beats doubling 5`, es: `el video 1, porque ${m} al día le gana a duplicar 5`, tag: 'early-values-only' },
          { en: 'Neither, since the two videos stay equal', es: 'ninguno, porque los dos videos quedan iguales' }],
        why: `On day ${y}, Video 2 has 5 · 2^${y} = ${(5 * Math.pow(2, y)).toLocaleString('en-US')} views, more than Video 1's ${(2000 + m * y).toLocaleString('en-US')}.`, whyEs: `El día ${y}, el video 2 tiene 5 · 2^${y} = ${(5 * Math.pow(2, y)).toLocaleString('en-US')} vistas, más que las ${(2000 + m * y).toLocaleString('en-US')} del video 1.` });
  } },
  { name: 'two rules', level: 3, topic: 'exponential', moves: ['compare', 'interpret'], make: (r) => growthRules(r, 'exp-compare-growth') },
  { name: 'two tables, again', level: 3, topic: 'exponential', moves: ['read-table', 'compare', 'interpret'], make(r) { const P = growthPair(r); return P && growthTable(r, 'exp-compare-growth', P); } },
  { name: 'two jobs (story)', level: 3, topic: 'word', word: true, moves: ['compare', 'interpret'], make(r) {
    const m = ri(r, 4, 9) * 10, d = ri(r, 12, 16);
    return mcStory(r, 'Two job offers', 'Dos ofertas de trabajo', `Job 1 pays $${m} a day. Job 2 pays 1 cent on day 1, and the pay doubles each day. Which job pays more on day ${d}?`,
      `El trabajo 1 paga $${m} al día. El trabajo 2 paga 1 centavo el día 1, y el pago se duplica cada día. ¿Qué trabajo paga más el día ${d}?`,
      { skill: 'exp-compare-growth', en: `Which job pays more on day ${d}?`, es: `¿Qué trabajo paga más el día ${d}?`,
        key: { en: 'Job 2, because its daily pay keeps doubling', es: 'el trabajo 2, porque su pago diario se sigue duplicando' },
        wrong: [{ en: 'Job 1, because it pays more in the first days', es: 'el trabajo 1, porque paga más los primeros días', tag: 'early-values-only' },
          { en: `Job 1, because $${m} is far more than 1 cent`, es: `el trabajo 1, porque $${m} es mucho más que 1 centavo`, tag: 'early-values-only' },
          { en: 'Neither, because both pay the same by then', es: 'ninguno, porque los dos pagan lo mismo para entonces' }],
        why: `On day ${d}, Job 2 pays 2^${d - 1} cents, which is $${(Math.pow(2, d - 1) / 100).toFixed(2)}.`, whyEs: `El día ${d}, el trabajo 2 paga 2^${d - 1} centavos, que son $${(Math.pow(2, d - 1) / 100).toFixed(2)}.` });
  } }
];

module.exports = { T, helpers: { mc, mcStory } };
