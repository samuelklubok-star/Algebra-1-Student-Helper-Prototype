/*
 * Step A2 templates: the twelve skills whose generated problems used to be arithmetic only ("Simplify 14 − 5" for "is
 * this sequence arithmetic or geometric?"). Each template here asks the skill's own question and grades it; none of them
 * says which procedure to use. See scripts/content-templates-part2.js for the shape of a template.
 *
 * `own: true` on every one: scripts/content-gen.js draws them after every other template, each skill from a stream of its
 * own, so no problem drawn before moves or changes its number. The older arithmetic templates of these skills carry
 * `warmOnly: true`: their problems stay in the pool as warm-ups that count toward nothing, and they write no check-up item.
 *
 * Most answers are one number the student has to decide how to find: the story's words ask the question, and the hidden
 * target is the arithmetic (`Simplify (15 − 9)/(4 − 2)`), which the page never shows. "[uses …]" at the end of a target
 * lists other true work the same story allows (another pair of rows of the table, the differences of the list), so the
 * checker never marks it (src/engine.js readUses). A question a guess could answer (arithmetic or geometric, a choice of
 * meanings) is `practiceOnly: true`: practice, never a check-up item. `examples` are three worked examples per skill,
 * written by hand and checked by the generator; they go to data/examples-pool.json with the generated ones.
 * Original problems only.
 */
'use strict';
const H = require('./content-templates.js').helpers;
const H2 = require('./content-templates-part2.js').helpers;
const { mc, mcStory } = require('./content-templates-part4-ext9.js').helpers;
const { M, n, ri, pick, nz, gcd, fr, lin, tm, story } = H;
const { poly } = H2;
const T = {};
const dec = (v) => n(String(Math.round(v * 1e6) / 1e6));
const pt = (x, y) => `(${n(x)}, ${n(y)})`;
const par = (v) => (v < 0 ? `(${n(v)})` : n(v));   // a negative number after an operation: (−3)
const uses = (list) => ` [uses ${list.join('; ')}]`;
const exact = (v, places) => Math.abs(v * Math.pow(10, places) - Math.round(v * Math.pow(10, places))) < 1e-9;
// a question whose answer is one number: the words, the hidden target, the worked lines and a sample with one slip
// (plant: the line of the slip, when the sample's first line is right work that stops short: "31 − 7", then 24 as the answer)
const ask = (title, titleEs, s, sEs, target, solution, sample, mistake, plant) => Object.assign(story(title, titleEs, s, sEs, target), { solution, sample, mistake }, plant == null ? {} : { plant });
const both = (r, a, b) => (r() < 0.5 ? a : b);

// ======================================================================= sequences: which kind is it?
const LIST = (a, step, mult, k) => Array.from({ length: k }, (_, i) => (mult ? a * Math.pow(step, i) : a + i * step));
const show = (L) => L.map((v) => dec(v)).join(', ');
// a list of terms that adds or multiplies (mult; either way when it is not given), whole numbers all the way (down: it
// gets smaller). The word problems say which, so a skill's set holds every answer and no one word is right each time
function terms(r, k, down, mult) {
  if (mult == null ? r() < 0.5 : !mult) {   // the same number added
    const d = ri(r, 3, 12) * (down ? -1 : 1), a = down ? ri(r, 60, 95) : ri(r, 8, 20);
    return { mult: false, step: d, L: LIST(a, d, false, k) };
  }
  if (down) { const q = pick(r, [2, 3]), last = ri(r, 1, 4); const L = LIST(last, q, true, k).reverse(); return { mult: true, step: 1 / q, div: q, L }; }
  const q = pick(r, [2, 3, 4, 5]), a = ri(r, 2, 7);
  return { mult: true, step: q, L: LIST(a, q, true, k) };
}
const seqText = (L, three) => (three ? `Is the sequence ${show(L)}, … arithmetic, geometric, or neither?` : `Is the sequence ${show(L)}, … arithmetic or geometric?`);
const kind = (t) => (t.mult ? 'geometric' : 'arithmetic');
const otherKind = (t) => (t.mult ? 'arithmetic' : 'geometric');
// the step from one term to the next, for each pair of neighbors, as the student may write it
const pairs = (t, k) => Array.from({ length: k - 1 }, (_, i) => (t.mult ? `${dec(t.L[i + 1])}/${dec(t.L[i])}` : `${dec(t.L[i + 1])} ${M} ${dec(t.L[i])}`));
const onward = (t, x) => (t.mult ? (t.div ? `${x}/${t.div}` : `${x} · ${t.step}`) : t.step < 0 ? `${x} ${M} ${-t.step}` : `${x} + ${t.step}`);
T['seq-identify-type'] = [
  { name: 'arithmetic or geometric', level: 1, topic: 'exponential', own: true, practiceOnly: true, moves: ['compare', 'classify'], make(r) {
    const t = terms(r, 4, false, true);
    return { text: seqText(t.L), solution: [kind(t)], sample: [otherKind(t)], mistake: 'add-vs-multiply' };
  } },
  { name: 'rows or views', level: 1, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['compare', 'classify'], make(r) {
    const t = terms(r, 4, false, r() < 0.2), [a, b, c, d] = t.L;
    const s = t.mult ? ['Views on a video', 'Las vistas de un video', `A video gets ${a} views in hour 1, ${b} in hour 2, ${c} in hour 3 and ${d} in hour 4. Is the sequence of views arithmetic or geometric?`,
      `Un video recibe ${a} vistas en la hora 1, ${b} en la hora 2, ${c} en la hora 3 y ${d} en la hora 4. ¿La sucesión de vistas es aritmética o geométrica?`]
      : ['Seats in a theater', 'Los asientos de un teatro', `In a theater, row 1 has ${a} seats, row 2 has ${b}, row 3 has ${c} and row 4 has ${d}. Is the sequence of seats arithmetic or geometric?`,
        `En un teatro, la fila 1 tiene ${a} asientos, la fila 2 tiene ${b}, la fila 3 tiene ${c} y la fila 4 tiene ${d}. ¿La sucesión de asientos es aritmética o geométrica?`];
    return ask(...s, seqText(t.L), [kind(t)], [otherKind(t)], 'add-vs-multiply');
  } },
  { name: 'the next number', level: 1, topic: 'word', word: true, own: true, moves: ['compare', 'simplify-number'], make(r) {
    const t = terms(r, 5, false), L = t.L.slice(0, 4), last = dec(L[3]), gap = t.L[3] - t.L[2];
    return ask('What comes next', 'Qué sigue', `A sequence starts ${show(L)}, … and keeps the same pattern. What is the next term?`, `Una sucesión empieza ${show(L)}, … y sigue el mismo patrón. ¿Cuál es el término que sigue?`,
      `Simplify ${onward(t, last)}${uses(pairs(t, 4))}`, [onward(t, last), dec(t.L[4])], [t.mult ? `${last} + ${gap}` : `${last} · 2`], 'add-vs-multiply');
  } },
  { name: 'the number it uses', level: 2, topic: 'word', word: true, own: true, moves: ['compare', 'simplify-number'], make(r) {
    const t = terms(r, 4, r() < 0.4), [a, b] = t.L, size = t.mult ? (t.div ? `1/${t.div}` : n(t.step)) : n(t.step);
    return ask('Difference or ratio', 'Diferencia o razón', `The sequence ${show(t.L)}, … has a common difference or a common ratio. What is that number?`, `La sucesión ${show(t.L)}, … tiene una diferencia común o una razón común. ¿Cuál es ese número?`,
      `Simplify ${t.mult ? `${b}/${a}` : `${b} ${M} ${a}`}`, [t.mult ? `${b}/${a}` : `${b} ${M} ${a}`, size], t.mult ? [`${b} ${M} ${a}`] : [`${b} ${M} ${a}`, n(-t.step)], t.mult ? 'add-vs-multiply' : 'sign-slip');
  } },
  { name: 'going down: which kind', level: 2, topic: 'exponential', own: true, practiceOnly: true, moves: ['compare', 'classify'], make(r) {
    const t = terms(r, 4, true);
    return { text: seqText(t.L), solution: [kind(t)], sample: [otherKind(t)], mistake: 'add-vs-multiply' };
  } },
  { name: 'the fifth term by its name', level: 2, topic: 'word', word: true, own: true, moves: ['compare', 'simplify-number'], make(r) {
    const t = terms(r, 5, r() < 0.4), L = t.L.slice(0, 4), last = dec(L[3]);
    if (!Number.isInteger(t.L[4])) return null;
    return ask('A term by its name', 'Un término por su nombre', `In the sequence ${show(L)}, … the first term is a₁ = ${dec(L[0])}. What is a₅?`, `En la sucesión ${show(L)}, … el primer término es a₁ = ${dec(L[0])}. ¿Cuánto vale a₅?`,
      `Simplify ${onward(t, last)}${uses(pairs(t, 4))}`, [onward(t, last), dec(t.L[4])], [last], 'word-setup');
  } },
  { name: 'arithmetic, geometric or neither', level: 3, topic: 'exponential', own: true, practiceOnly: true, moves: ['compare', 'classify'], make(r) {
    // neither: the steps grow (1, 2, 3, …), or the terms are squares
    const a = ri(r, 2, 9), g = ri(r, 2, 5), L = both(r, [a, a + g, a + 2 * g + 1, a + 3 * g + 3], [a * a, (a + 1) * (a + 1), (a + 2) * (a + 2), (a + 3) * (a + 3)]);
    return { text: seqText(L, true), solution: ['neither'], sample: ['arithmetic'], mistake: 'add-vs-multiply' };
  } },
  { name: 'two terms past the list', level: 3, topic: 'word', word: true, own: true, moves: ['compare', 'simplify-number'], make(r) {
    const t = terms(r, 6, false), L = t.L.slice(0, 4), last = dec(L[3]), one = onward(t, last);
    if (t.L[5] > 2500) return null;
    return ask('Two terms past the list', 'Dos términos después de la lista', `A sequence is ${show(L)}, … with first term a₁ = ${dec(L[0])}. What is a₆?`, `Una sucesión es ${show(L)}, … con primer término a₁ = ${dec(L[0])}. ¿Cuánto vale a₆?`,
      `Simplify ${onward(t, one)}${uses(pairs(t, 4).concat(one))}`, [onward(t, one), onward(t, dec(t.L[4])), dec(t.L[5])], [one, dec(t.L[4])], 'word-setup', 1);
  } },
  { name: 'a candle or a ball', level: 3, topic: 'word', word: true, own: true, moves: ['compare', 'simplify-number'], make(r) {
    const mult = r() < 0.5;
    if (mult) {
      const k = pick(r, [3, 4, 5, 6, 8, 10]), L = [k * 32, k * 16, k * 8, k * 4], one = `${k * 4}/2`;
      return ask('A bouncing ball', 'Una pelota que rebota', `A ball bounces ${L[0]} cm high, then ${L[1]} cm, then ${L[2]} cm, then ${L[3]} cm. If the pattern goes on, how high is bounce 6?`, `Una pelota rebota ${L[0]} cm de alto, luego ${L[1]} cm, luego ${L[2]} cm y luego ${L[3]} cm. Si el patrón sigue, ¿qué altura tiene el rebote 6?`,
        `Simplify ${k * 4}/2/2${uses([`${L[1]}/${L[0]}`, `${L[2]}/${L[1]}`, `${L[3]}/${L[2]}`, `${L[0]}/${L[1]}`, `${L[1]}/${L[2]}`, `${L[2]}/${L[3]}`, one])}`, [`${k * 4}/2/2`, `${k * 2}/2`, n(k)], [`${k * 4} ${M} ${k * 4}`, '0'], 'add-vs-multiply');
    }
    const d = ri(r, 2, 4), a = ri(r, 26, 40), L = LIST(a, -d, false, 4), one = `${L[3]} ${M} ${d}`;
    return ask('A burning candle', 'Una vela encendida', `A candle is ${L[0]} cm tall after 1 hour, ${L[1]} cm after 2 hours, ${L[2]} cm after 3 hours and ${L[3]} cm after 4 hours. If the pattern goes on, how tall is it after 6 hours?`, `Una vela mide ${L[0]} cm después de 1 hora, ${L[1]} cm después de 2 horas, ${L[2]} cm después de 3 horas y ${L[3]} cm después de 4 horas. Si el patrón sigue, ¿cuánto mide después de 6 horas?`,
      `Simplify ${one} ${M} ${d}${uses([`${L[1]} ${M} ${L[0]}`, `${L[2]} ${M} ${L[1]}`, `${L[3]} ${M} ${L[2]}`, `${L[0]} ${M} ${L[1]}`, `${L[1]} ${M} ${L[2]}`, `${L[2]} ${M} ${L[3]}`, one])}`, [`${one} ${M} ${d}`, `${L[3] - d} ${M} ${d}`, n(L[3] - 2 * d)], [one, n(L[3] - d)], 'word-setup', 1);
  } }
];
T['seq-identify-type'].examples = [
  { level: 'easy', problem: 'Is the sequence 14, 23, 32, 41, … arithmetic or geometric?', steps: [
    { line: '23 − 14 = 9, 32 − 23 = 9, 41 − 32 = 9', move: 'compare', why: 'Subtract each term from the next one. The change is 9 every time.', whyEs: 'Resta cada término del siguiente. El cambio es 9 cada vez.' },
    { line: 'arithmetic', lineEs: 'aritmética', move: 'classify', why: 'The same number is added each time, so the sequence is arithmetic.', whyEs: 'Se suma el mismo número cada vez, así que la sucesión es aritmética.' }] },
  { level: 'typical', problem: 'Is the sequence 8, 56, 392, … arithmetic or geometric?', steps: [
    { line: '56 − 8 = 48, 392 − 56 = 336', move: 'compare', why: 'The changes are 48 and then 336, so the same number is not added each time.', whyEs: 'Los cambios son 48 y luego 336, así que no se suma el mismo número cada vez.' },
    { line: '56/8 = 7, 392/56 = 7', move: 'compare', why: 'Now divide each term by the one before it. The answer is 7 both times.', whyEs: 'Ahora divide cada término entre el anterior. Da 7 las dos veces.' },
    { line: 'geometric', lineEs: 'geométrica', move: 'classify', why: 'Each term is multiplied by the same number, so the sequence is geometric.', whyEs: 'Cada término se multiplica por el mismo número, así que la sucesión es geométrica.' }] },
  { level: 'harder', problem: 'Is the sequence 96, 81, 66, 51, … arithmetic or geometric?', steps: [
    { line: '81 − 96 = −15, 66 − 81 = −15, 51 − 66 = −15', move: 'compare', why: 'The terms go down. Subtract each term from the next one: the change is −15 every time.', whyEs: 'Los términos bajan. Resta cada término del siguiente: el cambio es −15 cada vez.' },
    { line: 'arithmetic', lineEs: 'aritmética', move: 'classify', why: 'Going down by the same number is still adding the same number, −15. It is arithmetic.', whyEs: 'Bajar siempre lo mismo también es sumar el mismo número, −15. Es aritmética.' }] }
];

// ======================================================================= statistics: the table's own numbers
// Two groups and two choices. Every phrase is written out in both languages so each sentence reads as a person would say it:
// a choice c is [plural, plural es, -ing form, infinitive es, singular, singular es, conditional es].
const TABLES = [
  { en: 'A survey asks how students get to school.', es: 'Una encuesta pregunta cómo llegan los estudiantes a la escuela.', r: [['Ninth grade', 'Noveno grado', 'ninth graders', 'estudiantes de noveno'], ['Tenth grade', 'Décimo grado', 'tenth graders', 'estudiantes de décimo']],
    c: [['walk', 'caminan', 'walking', 'caminar', 'walks', 'camina', 'caminarían'], ['ride the bus', 'van en autobús', 'riding the bus', 'ir en autobús', 'rides the bus', 'va en autobús', 'irían en autobús']], who: ['students', 'estudiantes'] },
  { en: 'A survey asks students about lunch.', es: 'Una encuesta pregunta a los estudiantes por el almuerzo.', r: [['Seventh grade', 'Séptimo grado', 'seventh graders', 'estudiantes de séptimo'], ['Eighth grade', 'Octavo grado', 'eighth graders', 'estudiantes de octavo']],
    c: [['bring lunch', 'traen almuerzo', 'bringing lunch', 'traer almuerzo', 'brings lunch', 'trae almuerzo', 'traerían almuerzo'], ['buy lunch', 'compran almuerzo', 'buying lunch', 'comprar almuerzo', 'buys lunch', 'compra almuerzo', 'comprarían almuerzo']], who: ['students', 'estudiantes'] },
  { en: 'A library asks its readers what they like to read.', es: 'Una biblioteca pregunta a sus lectores qué les gusta leer.', r: [['Teens', 'Jóvenes', 'teens', 'jóvenes'], ['Adults', 'Adultos', 'adults', 'adultos']],
    c: [['choose comics', 'eligen cómics', 'choosing comics', 'elegir cómics', 'chooses comics', 'elige cómics', 'elegirían cómics'], ['choose novels', 'eligen novelas', 'choosing novels', 'elegir novelas', 'chooses novels', 'elige novelas', 'elegirían novelas']], who: ['readers', 'lectores'] },
  { en: 'A gym asks its members when they come.', es: 'Un gimnasio pregunta a sus miembros cuándo vienen.', r: [['New members', 'Miembros nuevos', 'new members', 'miembros nuevos'], ['Long-time members', 'Miembros antiguos', 'long-time members', 'miembros antiguos']],
    c: [['come in the morning', 'vienen por la mañana', 'coming in the morning', 'venir por la mañana', 'comes in the morning', 'viene por la mañana', 'vendrían por la mañana'], ['come at night', 'vienen por la noche', 'coming at night', 'venir por la noche', 'comes at night', 'viene por la noche', 'vendrían por la noche']], who: ['members', 'miembros'] },
  { en: 'A club asks its members what they play.', es: 'Un club pregunta a sus miembros qué tocan.', r: [['Beginners', 'Principiantes', 'beginners', 'principiantes'], ['Advanced', 'Avanzados', 'advanced members', 'miembros avanzados']],
    c: [['play guitar', 'tocan guitarra', 'playing guitar', 'tocar guitarra', 'plays guitar', 'toca guitarra', 'tocarían guitarra'], ['play drums', 'tocan batería', 'playing drums', 'tocar batería', 'plays drums', 'toca batería', 'tocarían batería']], who: ['members', 'miembros'] }
];
// the two rows of a table in words: "Ninth grade: 14 walk and 16 ride the bus. Tenth grade: …"
const rowsEn = (c, v) => `${c.r[0][0]}: ${v[0][0]} ${c.c[0][0]} and ${v[0][1]} ${c.c[1][0]}. ${c.r[1][0]}: ${v[1][0]} ${c.c[0][0]} and ${v[1][1]} ${c.c[1][0]}.`;
const rowsEs = (c, v) => `${c.r[0][1]}: ${v[0][0]} ${c.c[0][1]} y ${v[0][1]} ${c.c[1][1]}. ${c.r[1][1]}: ${v[1][0]} ${c.c[0][1]} y ${v[1][1]} ${c.c[1][1]}.`;
// four counts whose total is a round number; `rows`: both row totals round too (for parts of a row)
function counts(r, rows) {
  if (rows) {
    const a = pick(r, [20, 25, 40, 50]), b = pick(r, [20, 25, 40, 50, 60, 80]), x = ri(r, 3, a - 3), y = ri(r, 3, b - 3);
    return [[x, a - x], [y, b - y]];
  }
  const N = pick(r, [50, 60, 80, 100, 120]), a = ri(r, 8, Math.floor(N / 3)), b = ri(r, 8, Math.floor(N / 3)), c = ri(r, 8, Math.floor(N / 4)), d = N - a - b - c;
  return d >= 6 ? [[a, b], [c, d]] : null;
}
const distinct = (v) => new Set([v[0][0], v[0][1], v[1][0], v[1][1]]).size === 4;
const LOW = ', in lowest terms', LOWes = ', en su forma más simple,';
T['stat-two-way-table'] = [
  { name: 'the empty box', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const c = pick(r, TABLES), v = counts(r); if (!v || !distinct(v)) return null;
    const [[a, b], [d, e]] = v, N = a + b + d + e;
    return ask('The empty box', 'La casilla vacía', `A two-way table shows ${N} ${c.who[0]}. ${c.r[0][0]}: ${a} ${c.c[0][0]} and ${b} ${c.c[1][0]}. ${c.r[1][0]}: ${d} ${c.c[0][0]}, and the box for ${c.c[1][2]} is empty. What number goes in the empty box?`,
      `Una tabla de doble entrada muestra ${N} ${c.who[1]}. ${c.r[0][1]}: ${a} ${c.c[0][1]} y ${b} ${c.c[1][1]}. ${c.r[1][1]}: ${d} ${c.c[0][1]}, y la casilla de ${c.c[1][3]} está vacía. ¿Qué número va en la casilla vacía?`,
      `Simplify ${N} ${M} (${a} + ${b} + ${d})`, [`${N} ${M} (${a} + ${b} + ${d})`, `${N} ${M} ${a + b + d}`, n(e)], [`${N} ${M} (${a} + ${b})`], 'word-setup');
  } },
  { name: 'a total from the boxes', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const c = pick(r, TABLES), v = counts(r); if (!v || !distinct(v)) return null;
    const j = ri(r, 0, 1), k = v[0][j] + v[1][j];
    return ask('A total in the table', 'Un total de la tabla', `${c.en} ${rowsEn(c, v)} How many ${c.who[0]} ${c.c[j][0]} in all?`, `${c.es} ${rowsEs(c, v)} ¿Cuántos ${c.who[1]} ${c.c[j][1]} en total?`,
      `Simplify ${v[0][j]} + ${v[1][j]}`, [`${v[0][j]} + ${v[1][j]}`, n(k)], [`${v[0][0]} + ${v[0][1]}`], 'word-setup');
  } },
  { name: 'one box out of everyone', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const c = pick(r, TABLES), v = counts(r), i = ri(r, 0, 1), j = ri(r, 0, 1); if (!v || !distinct(v)) return null;
    const N = v[0][0] + v[0][1] + v[1][0] + v[1][1], k = v[i][j]; if (gcd(k, N) < 2) return null;
    return ask('A part of everyone', 'Una parte de todos', `A two-way table shows ${N} ${c.who[0]}. ${rowsEn(c, v)} What fraction of all the ${c.who[0]}${LOW}, are ${c.r[i][2]} who ${c.c[j][0]}?`,
      `Una tabla de doble entrada muestra ${N} ${c.who[1]}. ${rowsEs(c, v)} ¿Qué fracción de todos los ${c.who[1]}${LOWes} son ${c.r[i][3]} que ${c.c[j][1]}?`,
      `Simplify ${k}/${N}`, [`${k}/${N}`, fr(k, N)], [`${k}/${v[i][0] + v[i][1]}`], 'word-setup');
  } },
  { name: 'the total is not given', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const c = pick(r, TABLES), v = counts(r), i = ri(r, 0, 1), j = ri(r, 0, 1); if (!v || !distinct(v)) return null;
    const N = v[0][0] + v[0][1] + v[1][0] + v[1][1], k = v[i][j]; if (gcd(k, N) < 2) return null;
    const sum = `${v[0][0]} + ${v[0][1]} + ${v[1][0]} + ${v[1][1]}`;
    return ask('Out of the whole group', 'Del grupo completo', `${c.en} ${rowsEn(c, v)} What fraction of all the ${c.who[0]}${LOW}, are ${c.r[i][2]} who ${c.c[j][0]}?`, `${c.es} ${rowsEs(c, v)} ¿Qué fracción de todos los ${c.who[1]}${LOWes} son ${c.r[i][3]} que ${c.c[j][1]}?`,
      `Simplify ${k}/(${sum})`, [`${k}/(${sum})`, `${k}/${N}`, fr(k, N)], [`${k}/${v[i][0] + v[i][1]}`], 'word-setup');
  } },
  { name: 'a whole column out of everyone', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const c = pick(r, TABLES), v = counts(r), j = ri(r, 0, 1); if (!v || !distinct(v)) return null;
    const N = v[0][0] + v[0][1] + v[1][0] + v[1][1], k = v[0][j] + v[1][j]; if (gcd(k, N) < 2 || k * 2 === N) return null;
    return ask('A share of the total', 'Una parte del total', `A two-way table shows ${N} ${c.who[0]}. ${rowsEn(c, v)} What fraction of all the ${c.who[0]}${LOW}, ${c.c[j][0]}?`, `Una tabla de doble entrada muestra ${N} ${c.who[1]}. ${rowsEs(c, v)} ¿Qué fracción de todos los ${c.who[1]}${LOWes} ${c.c[j][5]}?`,
      `Simplify (${v[0][j]} + ${v[1][j]})/${N}`, [`(${v[0][j]} + ${v[1][j]})/${N}`, `${k}/${N}`, fr(k, N)], [`${v[0][j]}/${N}`], 'word-setup');
  } },
  { name: 'a box from a row total', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const c = pick(r, TABLES), v = counts(r); if (!v || !distinct(v)) return null;
    const [[a, b], [d, e]] = v, N = a + b + d + e, R1 = a + b;
    return ask('A box from two totals', 'Una casilla a partir de dos totales', `A two-way table shows ${N} ${c.who[0]}. Each one ${c.c[0][4]} or ${c.c[1][4]}, not both. ${R1} are ${c.r[0][2]}, and ${a + d} of all the ${c.who[0]} ${c.c[0][0]}. If ${a} ${c.r[0][2]} ${c.c[0][0]}, how many ${c.r[1][2]} ${c.c[1][0]}?`,
      `Una tabla de doble entrada muestra ${N} ${c.who[1]}. Cada uno ${c.c[0][5]} o ${c.c[1][5]}, no las dos cosas. ${R1} son ${c.r[0][3]}, y ${a + d} de todos los ${c.who[1]} ${c.c[0][1]}. Si ${a} ${c.r[0][3]} ${c.c[0][1]}, ¿cuántos ${c.r[1][3]} ${c.c[1][1]}?`,
      `Simplify (${N} ${M} ${R1}) ${M} (${a + d} ${M} ${a})${uses([`${R1} ${M} ${a}`, `${N} ${M} ${a + d}`, `${N - a - d} ${M} ${b}`])}`, [`(${N} ${M} ${R1}) ${M} (${a + d} ${M} ${a})`, `${d + e} ${M} ${d}`, n(e)], [`${N} ${M} ${R1}`, n(d + e)], 'word-setup', 1);
  } },
  { name: 'a share as a decimal', level: 3, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic', 'percent-decimal'], make(r) {
    const c = pick(r, TABLES), v = counts(r), j = ri(r, 0, 1); if (!v || !distinct(v)) return null;
    const N = v[0][0] + v[0][1] + v[1][0] + v[1][1], k = v[0][j] + v[1][j]; if (!exact(k / N, 3) || k * 2 === N) return null;
    const sum = `${v[0][0]} + ${v[0][1]} + ${v[1][0]} + ${v[1][1]}`;
    return ask('A share as a decimal', 'Una parte como decimal', `${c.en} ${rowsEn(c, v)} What part of all the ${c.who[0]}, as a decimal, ${c.c[j][0]}?`, `${c.es} ${rowsEs(c, v)} ¿Qué parte de todos los ${c.who[1]}, como decimal, ${c.c[j][5]}?`,
      `Simplify (${v[0][j]} + ${v[1][j]})/(${sum})`, [`(${v[0][j]} + ${v[1][j]})/(${sum})`, `${k}/${N}`, dec(k / N)], [`${v[0][j]}/${v[0][0] + v[0][1]}`], 'word-setup');
  } },
  { name: 'from the part back to the count', level: 3, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const c = pick(r, TABLES), i = ri(r, 0, 1), j = ri(r, 0, 1), N = pick(r, [60, 80, 120, 140, 160, 200]), p = pick(r, [0.05, 0.15, 0.2, 0.3, 0.35, 0.45]), k = N * p; if (!exact(k, 0)) return null;
    return ask('Back to the count', 'De vuelta a la cantidad', `In a table of ${N} ${c.who[0]}, the ${c.r[i][2]} who ${c.c[j][0]} are ${dec(p)} of the whole group. How many ${c.who[0]} is that?`, `En una tabla de ${N} ${c.who[1]}, los ${c.r[i][3]} que ${c.c[j][1]} son ${dec(p)} del grupo completo. ¿Cuántos ${c.who[1]} son?`,
      `Simplify ${dec(p)} · ${N}`, [`${dec(p)} · ${N}`, n(Math.round(k))], [`${N}/${dec(p)}`], 'word-setup');
  } },
  { name: 'everyone but one box', level: 3, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic', 'percent-decimal'], make(r) {
    const c = pick(r, TABLES), v = counts(r), i = ri(r, 0, 1), j = ri(r, 0, 1); if (!v || !distinct(v)) return null;
    const N = v[0][0] + v[0][1] + v[1][0] + v[1][1], k = v[i][j]; if (!exact(k / N, 3)) return null;
    const sum = `${v[0][0]} + ${v[0][1]} + ${v[1][0]} + ${v[1][1]}`;
    return ask('One box as a decimal', 'Una casilla como decimal', `${c.en} ${rowsEn(c, v)} What part of the whole group, as a decimal, are ${c.r[i][2]} who ${c.c[j][0]}?`, `${c.es} ${rowsEs(c, v)} ¿Qué parte del grupo completo, como decimal, son ${c.r[i][3]} que ${c.c[j][1]}?`,
      `Simplify ${k}/(${sum})`, [`${k}/(${sum})`, `${k}/${N}`, dec(k / N)], [`${k}/${v[0][j] + v[1][j]}`], 'word-setup');
  } }
];
T['stat-two-way-table'].examples = [
  { level: 'easy', problem: 'Simplify 170 − (31 + 47 + 53)', story: 'A two-way table of 170 songs shows 31 old rock songs, 47 new rock songs and 53 old jazz songs. How many are new jazz songs?', storyEs: 'Una tabla de doble entrada de 170 canciones muestra 31 de rock viejo, 47 de rock nuevo y 53 de jazz viejo. ¿Cuántas son de jazz nuevo?', steps: [
    { line: '170 − 131', move: 'read-table', why: 'The four boxes add up to 170. The three we know add up to 131.', whyEs: 'Las cuatro casillas suman 170. Las tres que conocemos suman 131.' },
    { line: '39', move: 'simplify-number', why: 'What is left is the new jazz songs.', whyEs: 'Lo que falta son las canciones de jazz nuevo.' }] },
  { level: 'typical', problem: 'Simplify 34/(34 + 51 + 43 + 42)', story: 'A shelter has 34 young dogs, 51 old dogs, 43 young cats and 42 old cats. What fraction of all the animals are young dogs?', storyEs: 'Un refugio tiene 34 perros jóvenes, 51 perros viejos, 43 gatos jóvenes y 42 gatos viejos. ¿Qué fracción de todos los animales son perros jóvenes?', steps: [
    { line: '34/170', move: 'read-table', why: '"Of all the animals" means the whole table, so add the four boxes: 170.', whyEs: '"De todos los animales" es la tabla completa, así que suma las cuatro casillas: 170.' },
    { line: '1/5', move: 'compute-statistic', why: '34 goes into 170 five times.', whyEs: '34 cabe cinco veces en 170.' }] },
  { level: 'harder', problem: 'Simplify (57 + 79)/(57 + 113 + 79 + 151)', story: 'A store sells 57 red hats, 113 blue hats, 79 red scarves and 151 blue scarves. What part of everything it sells is red, as a decimal?', storyEs: 'Una tienda vende 57 gorros rojos, 113 gorros azules, 79 bufandas rojas y 151 bufandas azules. ¿Qué parte de todo lo que vende es roja, como decimal?', steps: [
    { line: '136/400', move: 'read-table', why: 'Red is two boxes, 57 and 79. Everything is all four boxes, 400.', whyEs: 'Lo rojo son dos casillas, 57 y 79. Todo son las cuatro casillas, 400.' },
    { line: '0.34', move: 'compute-statistic', why: 'Divide the part by the whole to get a decimal.', whyEs: 'Divide la parte entre el total para tener un decimal.' }] }
];

const partOf = (k, N) => `${k}/${N}`;
// two rows whose parts are far apart (or the same), for the association questions
function twoRates(r, same) {
  const A = pick(r, [40, 50, 60, 80]), B = pick(r, [100, 120, 160, 200]), p = pick(r, [0.6, 0.65, 0.7, 0.75, 0.8]), q = same ? p : p - pick(r, [0.3, 0.35, 0.4]);
  const a = A * p, b = B * q; if (!exact(a, 0) || !exact(b, 0) || a >= b) return null;   // the smaller group has the bigger part but the smaller count
  return { A, B, a: Math.round(a), b: Math.round(b), p, q };
}
T['stat-conditional-association'] = [
  { name: 'a part of one row', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const c = pick(r, TABLES), v = counts(r, true), i = ri(r, 0, 1), j = ri(r, 0, 1); if (!distinct(v)) return null;
    const R = v[i][0] + v[i][1], k = v[i][j], N = v[0][0] + v[0][1] + v[1][0] + v[1][1]; if (gcd(k, R) < 2) return null;
    return ask('A part of one group', 'Una parte de un grupo', `${c.en} ${rowsEn(c, v)} What fraction of the ${c.r[i][2]}${LOW}, ${c.c[j][0]}?`, `${c.es} ${rowsEs(c, v)} ¿Qué fracción de los ${c.r[i][3]}${LOWes} ${c.c[j][5]}?`,
      `Simplify ${k}/(${v[i][0]} + ${v[i][1]})`, [`${k}/(${v[i][0]} + ${v[i][1]})`, partOf(k, R), fr(k, R)], [partOf(k, N)], 'word-setup');
  } },
  { name: 'a part of one column', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic'], make(r) {
    const c = pick(r, TABLES), v = counts(r), i = ri(r, 0, 1), j = ri(r, 0, 1); if (!v || !distinct(v)) return null;
    const C = v[0][j] + v[1][j], k = v[i][j]; if (gcd(k, C) < 2) return null;
    return ask('A part of one choice', 'Una parte de una opción', `${c.en} ${rowsEn(c, v)} Of the ${c.who[0]} who ${c.c[j][0]}, what fraction${LOW}, are ${c.r[i][2]}?`, `${c.es} ${rowsEs(c, v)} De los ${c.who[1]} que ${c.c[j][1]}, ¿qué fracción${LOWes} son ${c.r[i][3]}?`,
      `Simplify ${k}/(${v[0][j]} + ${v[1][j]})`, [`${k}/(${v[0][j]} + ${v[1][j]})`, partOf(k, C), fr(k, C)], [partOf(k, v[i][0] + v[i][1])], 'word-setup');
  } },
  { name: 'one row as a decimal', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic', 'percent-decimal'], make(r) {
    const c = pick(r, TABLES), v = counts(r, true), i = ri(r, 0, 1), j = ri(r, 0, 1); if (!distinct(v)) return null;
    const R = v[i][0] + v[i][1], k = v[i][j]; if (!exact(k / R, 3)) return null;
    return ask('One group as a decimal', 'Un grupo como decimal', `${c.en} ${rowsEn(c, v)} What part of the ${c.r[i][2]}, as a decimal, ${c.c[j][0]}?`, `${c.es} ${rowsEs(c, v)} ¿Qué parte de los ${c.r[i][3]}, como decimal, ${c.c[j][5]}?`,
      `Simplify ${k}/(${v[i][0]} + ${v[i][1]})`, [`${k}/(${v[i][0]} + ${v[i][1]})`, partOf(k, R), dec(k / R)], [partOf(k, v[0][j] + v[1][j])], 'word-setup');
  } },
  { name: 'how much more common', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic', 'compare'], make(r) {
    const c = pick(r, TABLES), v = counts(r, true); if (!distinct(v)) return null;
    const A = v[0][0] + v[0][1], B = v[1][0] + v[1][1], p = v[0][0] / A, q = v[1][0] / B; if (A === B || !exact(p, 2) || !exact(q, 2) || p - q < 0.045) return null;
    return ask('More common in which group', 'En qué grupo es más común', `${c.en} ${rowsEn(c, v)} By how much, as a decimal, is ${c.c[0][2]} more common for ${c.r[0][2]} than for ${c.r[1][2]}?`, `${c.es} ${rowsEs(c, v)} Como decimal, ¿cuánto más común es ${c.c[0][3]} entre los ${c.r[0][3]} que entre los ${c.r[1][3]}?`,
      `Simplify ${v[0][0]}/(${v[0][0]} + ${v[0][1]}) ${M} ${v[1][0]}/(${v[1][0]} + ${v[1][1]})`, [`${partOf(v[0][0], A)} ${M} ${partOf(v[1][0], B)}`, `${dec(p)} ${M} ${dec(q)}`, dec(p - q)], [`${v[0][0]} ${M} ${v[1][0]}`], 'word-setup');
  } },
  { name: 'is there an association', level: 2, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['read-table', 'compare', 'interpret'], make(r) {
    const c = pick(r, TABLES), t = twoRates(r, false); if (!t) return null;
    return mcStory(r, 'Does the table show a link', 'La tabla muestra una relación', `${t.a} of ${t.A} ${c.r[0][2]} ${c.c[0][0]}. ${t.b} of ${t.B} ${c.r[1][2]} ${c.c[0][0]}. What does this suggest?`, `${t.a} de ${t.A} ${c.r[0][3]} ${c.c[0][1]}. ${t.b} de ${t.B} ${c.r[1][3]} ${c.c[0][1]}. ¿Qué sugiere esto?`,
      { skill: 'stat-conditional-association', en: 'What does this suggest?', es: '¿Qué sugiere esto?',
        key: { en: `an association: a bigger part of the ${c.r[0][2]} ${c.c[0][0]}`, es: `hay asociación: una parte mayor de los ${c.r[0][3]} ${c.c[0][5]}` },
        wrong: [{ en: `an association: a bigger part of the ${c.r[1][2]} ${c.c[0][0]}`, es: `hay asociación: una parte mayor de los ${c.r[1][3]} ${c.c[0][5]}`, tag: 'word-setup' },
          { en: `no association: the same part of each group ${c.c[0][4]}`, es: `no hay asociación: la misma parte de cada grupo ${c.c[0][5]}` },
          { en: 'no association: the two groups have different sizes', es: 'no hay asociación: los dos grupos tienen distinto tamaño' }],
        why: `Compare the parts: ${dec(t.p)} of one group and ${dec(t.q)} of the other.`, whyEs: `Compara las partes: ${dec(t.p)} de un grupo y ${dec(t.q)} del otro.` });
  } },
  { name: 'one column as a decimal', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic', 'percent-decimal'], make(r) {
    const c = pick(r, TABLES), i = ri(r, 0, 1), j = ri(r, 0, 1), C = pick(r, [40, 50, 80]), k = ri(r, 6, C - 6), o = [ri(r, 9, 40), ri(r, 9, 40)]; if (!exact(k / C, 2) || k * 2 === C) return null;
    const v = [[0, 0], [0, 0]]; v[i][j] = k; v[1 - i][j] = C - k; v[i][1 - j] = o[0]; v[1 - i][1 - j] = o[1]; if (!distinct(v)) return null;
    return ask('One choice as a decimal', 'Una opción como decimal', `${c.en} ${rowsEn(c, v)} Of the ${c.who[0]} who ${c.c[j][0]}, what part, as a decimal, are ${c.r[i][2]}?`, `${c.es} ${rowsEs(c, v)} De los ${c.who[1]} que ${c.c[j][1]}, ¿qué parte, como decimal, son ${c.r[i][3]}?`,
      `Simplify ${k}/(${v[0][j]} + ${v[1][j]})`, [`${k}/(${v[0][j]} + ${v[1][j]})`, partOf(k, C), dec(k / C)], [partOf(k, k + o[0])], 'word-setup');
  } },
  { name: 'if there were no association', level: 3, topic: 'word', word: true, own: true, moves: ['read-table', 'compare', 'simplify-number'], make(r) {
    const c = pick(r, TABLES), A = pick(r, [20, 25, 40, 50]), B = pick(r, [60, 80, 100, 120, 150]), a = ri(r, 4, A - 4), x = a * B / A; if (!exact(x, 0) || a * 2 === A) return null;
    return ask('If the groups were alike', 'Si los grupos fueran iguales', `${a} of ${A} ${c.r[0][2]} ${c.c[0][0]}. There are ${B} ${c.r[1][2]}. If there is no association, how many ${c.r[1][2]} would you expect to ${c.c[0][0]}?`, `${a} de ${A} ${c.r[0][3]} ${c.c[0][1]}. Hay ${B} ${c.r[1][3]}. Si no hay asociación, ¿cuántos ${c.r[1][3]} ${c.c[0][6]}?`,
      `Simplify (${a}/${A}) · ${B}`, [`(${a}/${A}) · ${B}`, `${dec(a / A)} · ${B}`, n(Math.round(x))], [n(a)], 'word-setup');
  } },
  { name: 'no association', level: 3, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['read-table', 'compare', 'interpret'], make(r) {
    const c = pick(r, TABLES), t = twoRates(r, true); if (!t) return null;
    return mcStory(r, 'Look at the parts', 'Mira las partes', `${t.a} of ${t.A} ${c.r[0][2]} ${c.c[0][0]}. ${t.b} of ${t.B} ${c.r[1][2]} ${c.c[0][0]}. What does this suggest?`, `${t.a} de ${t.A} ${c.r[0][3]} ${c.c[0][1]}. ${t.b} de ${t.B} ${c.r[1][3]} ${c.c[0][1]}. ¿Qué sugiere esto?`,
      { skill: 'stat-conditional-association', en: 'What does this suggest?', es: '¿Qué sugiere esto?',
        key: { en: `no association: the same part of each group ${c.c[0][4]}`, es: `no hay asociación: la misma parte de cada grupo ${c.c[0][5]}` },
        wrong: [{ en: `an association: a bigger part of the ${c.r[1][2]} ${c.c[0][0]}`, es: `hay asociación: una parte mayor de los ${c.r[1][3]} ${c.c[0][5]}`, tag: 'word-setup' },
          { en: `an association: a bigger part of the ${c.r[0][2]} ${c.c[0][0]}`, es: `hay asociación: una parte mayor de los ${c.r[0][3]} ${c.c[0][5]}` },
          { en: 'no association: the two groups have different sizes', es: 'no hay asociación: los dos grupos tienen distinto tamaño' }],
        why: `The part is ${dec(t.p)} in each group, so knowing the group tells you nothing new.`, whyEs: `La parte es ${dec(t.p)} en cada grupo, así que saber el grupo no dice nada nuevo.` });
  } },
  { name: 'how much less common', level: 3, topic: 'word', word: true, own: true, moves: ['read-table', 'compute-statistic', 'compare'], make(r) {
    // the bigger group has the bigger count and the smaller part
    const c = pick(r, TABLES), A = pick(r, [60, 80, 100, 120]), B = pick(r, [20, 25, 40, 50]), x = ri(r, 12, A - 20), y = ri(r, 6, B - 4), v = [[A - x, x], [B - y, y]]; if (!distinct(v)) return null;
    const p = x / A, q = y / B; if (!exact(p, 2) || !exact(q, 2) || q - p < 0.045 || x <= y) return null;
    return ask('The counts can fool you', 'Las cantidades pueden engañar', `${c.en} ${rowsEn(c, v)} By how much, as a decimal, is ${c.c[1][2]} more common for ${c.r[1][2]} than for ${c.r[0][2]}?`, `${c.es} ${rowsEs(c, v)} Como decimal, ¿cuánto más común es ${c.c[1][3]} entre los ${c.r[1][3]} que entre los ${c.r[0][3]}?`,
      `Simplify ${v[1][1]}/(${v[1][0]} + ${v[1][1]}) ${M} ${v[0][1]}/(${v[0][0]} + ${v[0][1]})`, [`${partOf(v[1][1], B)} ${M} ${partOf(v[0][1], A)}`, `${dec(q)} ${M} ${dec(p)}`, dec(q - p)], [`${v[0][1]} ${M} ${v[1][1]}`], 'word-setup');
  } }
];
T['stat-conditional-association'].examples = [
  { level: 'easy', problem: 'Simplify 34/(34 + 51)', story: 'A shelter has 34 young dogs, 51 old dogs, 43 young cats and 42 old cats. What fraction of the dogs are young?', storyEs: 'Un refugio tiene 34 perros jóvenes, 51 perros viejos, 43 gatos jóvenes y 42 gatos viejos. ¿Qué fracción de los perros es joven?', steps: [
    { line: '34/85', move: 'read-table', why: '"Of the dogs" means only the dogs count: 34 + 51 is 85.', whyEs: '"De los perros" quiere decir que solo cuentan los perros: 34 + 51 es 85.' },
    { line: '2/5', move: 'compute-statistic', why: '34 and 85 both divide by 17.', whyEs: '34 y 85 se dividen los dos entre 17.' }] },
  { level: 'typical', problem: 'Simplify 57/(57 + 133)', story: 'A store sells 57 red hats, 19 blue hats, 133 red scarves and 31 blue scarves. Of the red things, what part are hats, as a decimal?', storyEs: 'Una tienda vende 57 gorros rojos, 19 gorros azules, 133 bufandas rojas y 31 bufandas azules. De las cosas rojas, ¿qué parte son gorros, como decimal?', steps: [
    { line: '57/190', move: 'read-table', why: '"Of the red things" means only red counts: 57 + 133 is 190.', whyEs: '"De las cosas rojas" quiere decir que solo cuenta lo rojo: 57 + 133 es 190.' },
    { line: '0.3', move: 'compute-statistic', why: 'Divide the part by that total to get a decimal.', whyEs: 'Divide la parte entre ese total para tener un decimal.' }] },
  { level: 'harder', problem: 'Simplify 147/(147 + 63) − 171/(171 + 129)', story: '147 of 210 day trips and 171 of 300 night trips are on time. By how much is being on time more common in the day?', storyEs: '147 de 210 viajes de día y 171 de 300 viajes de noche llegan a tiempo. ¿Por cuánto es más común llegar a tiempo de día?', steps: [
    { line: '147/210 − 171/300', move: 'read-table', why: 'The groups have different sizes, so compare parts, not counts.', whyEs: 'Los grupos tienen distinto tamaño, así que compara partes, no cantidades.' },
    { line: '0.7 − 0.57', move: 'compute-statistic', why: 'Write each part as a decimal.', whyEs: 'Escribe cada parte como decimal.' },
    { line: '0.13', move: 'simplify-number', why: 'The parts are not the same, so time of day and being on time look linked.', whyEs: 'Las partes no son iguales, así que la hora y llegar a tiempo parecen estar relacionadas.' }] }
];

const mean = (L) => L.reduce((a, b) => a + b, 0) / L.length;
const sumOf = (L) => L.reduce((a, b) => a + b, 0);
const sortUp = (L) => L.slice().sort((a, b) => a - b);
function dataList(r, k, lo, hi, even) {
  for (let t = 0; t < 60; t++) {
    const L = Array.from({ length: k }, () => ri(r, lo, hi)), m = mean(L);
    if (new Set(L).size !== k || (even ? !Number.isInteger(m) : !exact(m, 1)) || L.indexOf(m) >= 0) continue;
    return L;
  }
  return null;
}
T['stat-mean-median'] = [
  { name: 'the mean of a list', level: 1, topic: 'number', own: true, moves: ['compute-statistic'], make(r) {
    const L = dataList(r, 4, 60, 99, true); if (!L) return null; const s = sumOf(L);
    return { text: `Find the mean of ${L.join(', ')}.`, solution: [`${L.join(' + ')} = ${s}`, `mean = ${s}/4 = ${s / 4}`], sample: [`mean = ${s}/3`], mistake: 'arithmetic' };
  } },
  { name: 'a mean of quiz scores', level: 1, topic: 'word', word: true, own: true, moves: ['compute-statistic'], make(r) {
    const L = dataList(r, 4, 5, 30, true); if (!L) return null; const s = sumOf(L), S0 = sortUp(L), md = (S0[1] + S0[2]) / 2; if (md === s / 4) return null;
    return ask('Books at a book fair', 'Libros en una feria', `Four classes bought ${L.join(', ')} books at a book fair. What is the mean number of books?`, `Cuatro clases compraron ${L.join(', ')} libros en una feria. ¿Cuál es la media del número de libros?`,
      `Find the mean of ${L.join(', ')}.`, [`${L.join(' + ')} = ${s}`, `mean = ${s}/4 = ${s / 4}`], [`mean = ${dec(md)}`], 'mean-median-mixup');
  } },
  { name: 'the mean of five', level: 2, topic: 'number', own: true, moves: ['compute-statistic'], make(r) {
    const L = dataList(r, 5, 3, 40, true); if (!L) return null; const s = sumOf(L), md = sortUp(L)[2]; if (md === s / 5) return null;
    return { text: `Find the mean of ${L.join(', ')}.`, solution: [`${L.join(' + ')} = ${s}`, `mean = ${s}/5 = ${s / 5}`], sample: [`mean = ${md}`], mistake: 'mean-median-mixup' };
  } },
  { name: 'the mean, a decimal', level: 2, topic: 'number', own: true, moves: ['compute-statistic'], make(r) {
    const L = dataList(r, 4, 10, 60, false); if (!L) return null; const s = sumOf(L); if (s % 4 === 0) return null;
    return { text: `Find the mean of ${L.join(', ')}.`, solution: [`${L.join(' + ')} = ${s}`, `mean = ${s}/4 = ${dec(s / 4)}`], sample: [`mean = ${s}/3`], mistake: 'arithmetic' };
  } },
  { name: 'both, in order', level: 3, topic: 'number', own: true, moves: ['compute-statistic'], make(r) {
    const L = dataList(r, 5, 2, 50, true); if (!L) return null; const s = sumOf(L), S0 = sortUp(L), md = S0[2]; if (md === s / 5 || L[2] === md || L[2] === s / 5) return null;
    return { text: `Find the mean and the median of ${L.join(', ')}.`, solution: [`mean = ${s}/5 = ${s / 5}`, S0.join(', '), `mean = ${s / 5}, median = ${md}`], sample: [`mean = ${s}/5 = ${s / 5}`, `median = ${L[2]}`], mistake: 'median-unsorted' };
  } },
  { name: 'the score still needed', level: 3, topic: 'word', word: true, own: true, moves: ['compute-statistic', 'simplify-number'], make(r) {
    const goal = pick(r, [80, 82, 85, 88, 90]), L = [ri(r, 70, 99), ri(r, 70, 99), ri(r, 70, 99)], x = 4 * goal - sumOf(L); if (x < 60 || x > 100 || x === goal || new Set(L.concat(goal, x)).size !== 5) return null;
    return ask('The score still needed', 'La nota que falta', `Mia wants a mean of ${goal} on four quizzes. Her first three scores are ${L.join(', ')}. What score does she need on the fourth quiz?`, `Mia quiere una media de ${goal} en cuatro pruebas. Sus tres primeras notas son ${L.join(', ')}. ¿Qué nota necesita en la cuarta prueba?`,
      `Simplify 4 · ${goal} ${M} (${L.join(' + ')})`, [`4 · ${goal} ${M} (${L.join(' + ')})`, `${4 * goal} ${M} ${sumOf(L)}`, n(x)], [`3 · ${goal} ${M} (${L.join(' + ')})`], 'word-setup');
  } }
];
T['stat-mean-median'].examples = [
  { level: 'easy', problem: 'Find the median of 47, 21, 68, 33, 59.', steps: [
    { line: '21, 33, 47, 59, 68', move: 'compute-statistic', why: 'The median is the middle number, so put the list in order first.', whyEs: 'La mediana es el número del medio, así que primero ordena la lista.' },
    { line: 'median = 47', move: 'compute-statistic', why: 'Two numbers are below 47 and two are above it.', whyEs: 'Hay dos números antes de 47 y dos después.' }] },
  { level: 'typical', problem: 'Find the mean of 113, 146, 122, 131.', steps: [
    { line: '113 + 146 + 122 + 131 = 512', move: 'compute-statistic', why: 'The mean shares the total equally, so find the total first.', whyEs: 'La media reparte el total en partes iguales, así que primero halla el total.' },
    { line: 'mean = 512/4 = 128', move: 'compute-statistic', why: 'There are 4 numbers, so divide the total by 4.', whyEs: 'Hay 4 números, así que divide el total entre 4.' }] },
  { level: 'harder', problem: 'Find the mean and the median of 118, 44, 73, 109.', steps: [
    { line: 'mean = 344/4 = 86', move: 'compute-statistic', why: 'The numbers add up to 344, and there are 4 of them.', whyEs: 'Los números suman 344, y son 4.' },
    { line: '44, 73, 109, 118', move: 'compute-statistic', why: 'For the median, put the list in order.', whyEs: 'Para la mediana, ordena la lista.' },
    { line: 'mean = 86, median = 91', move: 'compute-statistic', why: 'Two numbers are in the middle, 73 and 109. The median is halfway between them.', whyEs: 'Hay dos números en el medio, 73 y 109. La mediana está justo entre los dos.' }] }
];

// ======================================================================= lines and functions
const rise = (y2, y1) => `${n(y2)} ${M} ${par(y1)}`;
const slopeT = (x1, y1, x2, y2) => `(${rise(y2, y1)})/(${rise(x2, x1)})`;
// every other pair of rows of a table, and each change on its own, both ways round
function rowUses(P) {
  const out = [];
  P.forEach((p, i) => P.forEach((q, j) => { if (i === j) return; out.push(rise(q[1], p[1]), rise(q[0], p[0])); }));
  return Array.from(new Set(out));
}
const table = (P) => [P.map((p) => n(p[0])).join(', '), P.map((p) => n(p[1])).join(', ')];
const slopeSteps = (x1, y1, x2, y2) => { const a = `${n(y2 - y1)}/${n(x2 - x1)}`, b = fr(y2 - y1, x2 - x1); return [slopeT(x1, y1, x2, y2)].concat(a === b ? [b] : [a, b]); };
T['func-avg-rate'] = [
  { name: 'three values of a function', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const a = ri(r, 0, 3), b = a + ri(r, 1, 3), c = b + ri(r, 2, 4), rate = ri(r, 2, 7), fa = ri(r, 1, 12), fc = fa + rate * (c - a), fb = fa + ri(r, 1, rate * (c - a) - 1); if ((fb - fa) * (c - a) === (fc - fa) * (b - a)) return null;
    return ask('Values of a function', 'Valores de una función', `A function has f(${a}) = ${fa}, f(${b}) = ${fb} and f(${c}) = ${fc}. What is its average rate of change from x = ${a} to x = ${c}?`, `Una función tiene f(${a}) = ${fa}, f(${b}) = ${fb} y f(${c}) = ${fc}. ¿Cuál es su tasa de cambio promedio de x = ${a} a x = ${c}?`,
      `Simplify ${slopeT(a, fa, c, fc)}${uses([rise(fa, fc), rise(a, c)])}`, slopeSteps(a, fa, c, fc), [`${rise(fc, fa)}`, n(fc - fa)], 'word-setup', 1);
  } },
  { name: 'a hike', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'unit-rate'], make(r) {
    const a = ri(r, 1, 2), b = a + ri(r, 2, 4), rate = ri(r, 2, 4), da = ri(r, 1, 5), db = da + rate * (b - a);
    return ask('A hike', 'Una caminata', `A hiker is ${da} ${da === 1 ? 'mile' : 'miles'} from camp after ${a} ${a === 1 ? 'hour' : 'hours'} and ${db} miles from camp after ${b} hours. On average, how many miles per hour does the hiker go in between?`, `Una excursionista está a ${da} ${da === 1 ? 'milla' : 'millas'} del campamento después de ${a} ${a === 1 ? 'hora' : 'horas'} y a ${db} millas después de ${b} horas. En promedio, ¿cuántas millas por hora avanza entre esos dos momentos?`,
      `Simplify ${slopeT(a, da, b, db)}${uses([rise(da, db), rise(a, b)])}`, slopeSteps(a, da, b, db), [`${db}/${b}`], 'word-setup');
  } },
  { name: 'a morning warming up', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'unit-rate'], make(r) {
    const a = ri(r, 5, 7), b = a + ri(r, 3, 5), rate = ri(r, 2, 6), ta = ri(r, 38, 55), tb = ta + rate * (b - a);
    return ask('A morning warming up', 'Una mañana que se calienta', `One morning it is ${ta}°F at ${a}:00 and ${tb}°F at ${b}:00. On average, by how many degrees does it warm up each hour?`, `Una mañana hace ${ta} °F a las ${a}:00 y ${tb} °F a las ${b}:00. En promedio, ¿cuántos grados sube la temperatura cada hora?`,
      `Simplify ${slopeT(a, ta, b, tb)}${uses([rise(ta, tb), rise(a, b)])}`, slopeSteps(a, ta, b, tb), [`${rise(tb, ta)}`, n(tb - ta)], 'word-setup', 1);
  } },
  { name: 'from a rule with a square', level: 2, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const k = ri(r, 1, 9), a = ri(r, 0, 3), b = a + ri(r, 2, 4), fa = a * a + k, fb = b * b + k;
    return ask('From the rule', 'A partir de la regla', `Let f(x) = x² + ${k}. What is the average rate of change of f from x = ${a} to x = ${b}?`, `Sea f(x) = x² + ${k}. ¿Cuál es la tasa de cambio promedio de f de x = ${a} a x = ${b}?`,
      `Simplify ((${b}² + ${k}) ${M} (${a}² + ${k}))/(${b} ${M} ${a})`, [`((${b}² + ${k}) ${M} (${a}² + ${k}))/(${b} ${M} ${a})`, `(${fb} ${M} ${fa})/${b - a}`, `${fb - fa}/${b - a}`, n((fb - fa) / (b - a))], [`${fb} ${M} ${fa}`, n(fb - fa)], 'word-setup', 1);
  } },
  { name: 'values going down', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = a + ri(r, 1, 2), c = b + ri(r, 2, 4), rate = ri(r, 2, 6), gc = ri(r, 2, 12), ga = gc + rate * (c - a), gb = gc + ri(r, 1, rate * (c - a) - 1); if ((gb - ga) * (c - a) === (gc - ga) * (b - a)) return null;
    return ask('Values going down', 'Valores que bajan', `A function has g(${a}) = ${ga}, g(${b}) = ${gb} and g(${c}) = ${gc}. What is its average rate of change from x = ${a} to x = ${c}?`, `Una función tiene g(${a}) = ${ga}, g(${b}) = ${gb} y g(${c}) = ${gc}. ¿Cuál es su tasa de cambio promedio de x = ${a} a x = ${c}?`,
      `Simplify ${slopeT(a, ga, c, gc)}${uses([rise(ga, gc), rise(a, c)])}`, slopeSteps(a, ga, c, gc), slopeSteps(a, ga, c, gc).slice(0, 1).concat(`${ga - gc}/${c - a}`), 'sign-slip');
  } },
  { name: 'a phone battery', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'unit-rate'], make(r) {
    const a = ri(r, 1, 3), b = a + ri(r, 2, 5), rate = ri(r, 4, 12), pb = ri(r, 8, 30), pa = pb + rate * (b - a); if (pa > 97) return null;
    return ask('A phone battery', 'La batería de un teléfono', `A phone is at ${pa}% after ${a} ${a === 1 ? 'hour' : 'hours'} and at ${pb}% after ${b} hours. What is the average rate of change of its charge, in percent per hour?`, `Un teléfono está al ${pa}% después de ${a} ${a === 1 ? 'hora' : 'horas'} y al ${pb}% después de ${b} horas. ¿Cuál es la tasa de cambio promedio de su carga, en porcentaje por hora?`,
      `Simplify ${slopeT(a, pa, b, pb)}${uses([rise(pa, pb), rise(a, b)])}`, slopeSteps(a, pa, b, pb), slopeSteps(a, pa, b, pb).slice(0, 1).concat(`${pa - pb}/${b - a}`), 'sign-slip');
  } },
  { name: 'from a rule that multiplies', level: 3, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const q = pick(r, [2, 3]), a = ri(r, 0, 2), b = a + pick(r, [1, 2, 3]), fa = Math.pow(q, a), fb = Math.pow(q, b), k = ri(r, 2, 6); if ((fb - fa) * k % (b - a) || b === a + 1) return null;
    const sup = (e) => ({ 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵' }[e]);
    return ask('A rule that multiplies', 'Una regla que multiplica', `Let f(x) = ${k}(${q})^x. What is the average rate of change of f from x = ${a} to x = ${b}?`, `Sea f(x) = ${k}(${q})^x. ¿Cuál es la tasa de cambio promedio de f de x = ${a} a x = ${b}?`,
      `Simplify (${k}(${q})${sup(b)} ${M} ${k}(${q})${sup(a)})/(${b} ${M} ${a})`, [`(${k}(${q})${sup(b)} ${M} ${k}(${q})${sup(a)})/(${b} ${M} ${a})`, `(${k * fb} ${M} ${k * fa})/${b - a}`, `${k * (fb - fa)}/${b - a}`, n(k * (fb - fa) / (b - a))], [`${k * fb} ${M} ${k * fa}`, n(k * (fb - fa))], 'word-setup', 1);
  } },
  { name: 'a ball in the air', level: 3, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const v = pick(r, [64, 80, 96]), a = ri(r, 0, 1), b = a + ri(r, 1, 2), h = (t) => -16 * t * t + v * t, ha = h(a), hb = h(b); if (hb === ha) return null;
    return ask('A ball in the air', 'Una pelota en el aire', `A ball's height is h(t) = ${M}16t² + ${v}t feet, where t is the time in seconds. What is its average rate of change from t = ${a} to t = ${b}, in feet per second?`, `La altura de una pelota es h(t) = ${M}16t² + ${v}t pies, donde t es el tiempo en segundos. ¿Cuál es su tasa de cambio promedio de t = ${a} a t = ${b}, en pies por segundo?`,
      `Simplify ((${M}16(${b})² + ${v}(${b})) ${M} (${M}16(${a})² + ${v}(${a})))/(${b} ${M} ${a})`, [`((${M}16(${b})² + ${v}(${b})) ${M} (${M}16(${a})² + ${v}(${a})))/(${b} ${M} ${a})`, `(${hb} ${M} ${ha})/${b - a}`].concat(b - a === 1 ? [] : [`${n(hb - ha)}/${b - a}`], n((hb - ha) / (b - a))), [`(${hb} ${M} ${ha})/${b}`].concat(a ? [] : null).filter(Boolean), 'word-setup');
  } }
];
T['func-avg-rate'].examples = [
  { level: 'easy', problem: 'Simplify (97 − 41)/(12 − 5)', story: 'A plant is 41 mm tall on day 5 and 97 mm tall on day 12. How fast does it grow on average?', storyEs: 'Una planta mide 41 mm el día 5 y 97 mm el día 12. ¿Qué tan rápido crece en promedio?', steps: [
    { line: '56/7', move: 'read-table', why: 'It grew 56 mm, and that took 7 days.', whyEs: 'Creció 56 mm, y tardó 7 días.' },
    { line: '8', move: 'unit-rate', why: 'Divide to get the change for one day: 8 mm a day.', whyEs: 'Divide para tener el cambio de un día: 8 mm por día.' }] },
  { level: 'typical', problem: 'Simplify ((7² + 13) − (4² + 13))/(7 − 4)', story: 'Let f(x) = x² + 13. What is the average rate of change of f from x = 4 to x = 7?', storyEs: 'Sea f(x) = x² + 13. ¿Cuál es la tasa de cambio promedio de f de x = 4 a x = 7?', steps: [
    { line: '(62 − 29)/(7 − 4)', move: 'substitute', why: 'Find both outputs first: f(7) is 62 and f(4) is 29.', whyEs: 'Primero halla las dos salidas: f(7) es 62 y f(4) es 29.' },
    { line: '33/3', move: 'simplify-number', why: 'The output changes by 33 while the input changes by 3.', whyEs: 'La salida cambia 33 mientras la entrada cambia 3.' },
    { line: '11', move: 'simplify-number', why: 'On average f goes up by 11 for each step of 1 in x.', whyEs: 'En promedio f sube 11 por cada paso de 1 en x.' }] },
  { level: 'harder', problem: 'Simplify (19 − 82)/(13 − 6)', story: 'A tank holds 82 gallons at minute 6 and 19 gallons at minute 13. What is the average rate of change?', storyEs: 'Un tanque tiene 82 galones en el minuto 6 y 19 galones en el minuto 13. ¿Cuál es la tasa de cambio promedio?', steps: [
    { line: '−63/7', move: 'read-table', why: 'Later take away earlier, top and bottom: the water went down by 63 in 7 minutes.', whyEs: 'Lo de después menos lo de antes, arriba y abajo: el agua bajó 63 en 7 minutos.' },
    { line: '−9', move: 'simplify-number', why: 'The rate is negative because the amount goes down.', whyEs: 'La tasa es negativa porque la cantidad baja.' }] }
];

T['linf-slope-points'] = [
  { name: 'two points', level: 1, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = ri(r, 0, 5), dx = ri(r, 2, 5), m = ri(r, 2, 6), y1 = ri(r, 1, 9), x2 = x1 + dx, y2 = y1 + m * dx; if (x1 === y1) return null;
    return ask('A line through two points', 'Una recta por dos puntos', `A line passes through ${pt(x1, y1)} and ${pt(x2, y2)}. What is its slope?`, `Una recta pasa por ${pt(x1, y1)} y ${pt(x2, y2)}. ¿Cuál es su pendiente?`,
      `Simplify ${slopeT(x1, y1, x2, y2)}${uses([rise(y1, y2), rise(x1, x2)])}`, slopeSteps(x1, y1, x2, y2), [slopeT(y1, x1, y2, x2)], 'slope-flipped');
  } },
  { name: 'a plant by the week', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'unit-rate'], make(r) {
    const a = ri(r, 2, 4), b = a + ri(r, 2, 5), m = ri(r, 2, 7), ya = ri(r, 9, 20), yb = ya + m * (b - a);
    return ask('A plant that grows', 'Una planta que crece', `A plant grows by the same amount every week. It is ${ya} cm tall in week ${a} and ${yb} cm tall in week ${b}. How many centimeters does it grow each week?`, `Una planta crece la misma cantidad cada semana. Mide ${ya} cm en la semana ${a} y ${yb} cm en la semana ${b}. ¿Cuántos centímetros crece cada semana?`,
      `Simplify ${slopeT(a, ya, b, yb)}${uses([rise(ya, yb), rise(a, b)])}`, slopeSteps(a, ya, b, yb), [`${yb}/${b}`], 'word-setup');
  } },
  { name: 'a table, x by ones', level: 1, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const x1 = ri(r, 2, 5), m = ri(r, 3, 9), y1 = ri(r, 1, 12), P = [0, 1, 2].map((i) => [x1 + i, y1 + m * i]), [xs, ys] = table(P);
    return ask('A table of values', 'Una tabla de valores', `The table of a line shows x: ${xs} and y: ${ys}. What is its slope?`, `La tabla de una recta muestra x: ${xs} e y: ${ys}. ¿Cuál es su pendiente?`,
      `Simplify ${slopeT(P[0][0], P[0][1], P[1][0], P[1][1])}${uses(rowUses(P))}`, slopeSteps(P[0][0], P[0][1], P[1][0], P[1][1]), [`${y1}/${x1}`], 'word-setup');
  } },
  { name: 'a falling line', level: 2, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = -ri(r, 1, 5), dx = ri(r, 2, 6), m = -ri(r, 1, 5), y1 = ri(r, 2, 12), x2 = x1 + dx, y2 = y1 + m * dx; if (x2 === -x1) return null;
    return ask('A line with a negative x', 'Una recta con una x negativa', `A line passes through ${pt(x1, y1)} and ${pt(x2, y2)}. What is its slope?`, `Una recta pasa por ${pt(x1, y1)} y ${pt(x2, y2)}. ¿Cuál es su pendiente?`,
      `Simplify ${slopeT(x1, y1, x2, y2)}${uses([rise(y1, y2), rise(x1, x2)])}`, slopeSteps(x1, y1, x2, y2), [`(${rise(y2, y1)})/(${n(x2)} ${M} ${-x1})`], 'sign-slip');
  } },
  { name: 'a table, x by jumps', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const x1 = ri(r, 1, 4), dx = ri(r, 2, 5), m = ri(r, 2, 6), y1 = ri(r, 1, 12), P = [0, 1, 2].map((i) => [x1 + dx * i, y1 + m * dx * i]), [xs, ys] = table(P);
    return ask('A table that skips', 'Una tabla que salta', `The table of a line shows x: ${xs} and y: ${ys}. What is its slope?`, `La tabla de una recta muestra x: ${xs} e y: ${ys}. ¿Cuál es su pendiente?`,
      `Simplify ${slopeT(P[0][0], P[0][1], P[1][0], P[1][1])}${uses(rowUses(P))}`, slopeSteps(P[0][0], P[0][1], P[1][0], P[1][1]), [rise(P[1][1], P[0][1]), n(m * dx)], 'word-setup', 1);
  } },
  { name: 'gigabytes and dollars', level: 2, topic: 'word', word: true, own: true, moves: ['read-table', 'unit-rate'], make(r) {
    const a = ri(r, 2, 5), b = a + ri(r, 2, 5), m = ri(r, 3, 9), fee = ri(r, 8, 25), ya = fee + m * a, yb = fee + m * b;
    return ask('Paying for data', 'Pagar por los datos', `A phone plan has a fee and a price for each gigabyte. ${a} gigabytes cost $${ya} in all and ${b} gigabytes cost $${yb}. What is the price of one more gigabyte?`, `Un plan de teléfono tiene una cuota y un precio por cada gigabyte. ${a} gigabytes cuestan $${ya} en total y ${b} gigabytes cuestan $${yb}. ¿Cuál es el precio de un gigabyte más?`,
      `Simplify ${slopeT(a, ya, b, yb)}${uses([rise(ya, yb), rise(a, b)])}`, slopeSteps(a, ya, b, yb), [`${yb}/${b}`], 'word-setup');
  } },
  { name: 'a fraction, with negatives', level: 3, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = -ri(r, 2, 7), dx = ri(r, 3, 8), dy = nz(r, -9, 9), y1 = -ri(r, 1, 9), x2 = x1 + dx, y2 = y1 + dy; if (dy % dx === 0 || Math.abs(dy) === 1) return null;
    return ask('A slope that is a fraction', 'Una pendiente que es fracción', `A line passes through ${pt(x1, y1)} and ${pt(x2, y2)}. What is its slope?`, `Una recta pasa por ${pt(x1, y1)} y ${pt(x2, y2)}. ¿Cuál es su pendiente?`,
      `Simplify ${slopeT(x1, y1, x2, y2)}${uses([rise(y1, y2), rise(x1, x2)])}`, slopeSteps(x1, y1, x2, y2), [slopeT(y1, x1, y2, x2)], 'slope-flipped');
  } },
  { name: 'a table with uneven jumps', level: 3, topic: 'word', word: true, own: true, moves: ['read-table', 'simplify-number'], make(r) {
    const x1 = ri(r, 0, 3), g = [ri(r, 2, 3), ri(r, 4, 6)], m = pick(r, [-1, 1]) * ri(r, 2, 5), y1 = ri(r, 1, 30), P = [[x1, y1], [x1 + g[0], y1 + m * g[0]], [x1 + g[0] + g[1], y1 + m * (g[0] + g[1])]], [xs, ys] = table(P);
    return ask('A table with uneven steps', 'Una tabla con pasos desiguales', `The table of a line shows x: ${xs} and y: ${ys}. What is its slope?`, `La tabla de una recta muestra x: ${xs} e y: ${ys}. ¿Cuál es su pendiente?`,
      `Simplify ${slopeT(P[0][0], P[0][1], P[1][0], P[1][1])}${uses(rowUses(P))}`, slopeSteps(P[0][0], P[0][1], P[1][0], P[1][1]), [rise(P[1][1], P[0][1]), n(m * g[0])], 'word-setup', 1);
  } },
  { name: 'the point still missing', level: 3, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const x1 = ri(r, 1, 5), dx = ri(r, 2, 5), m = ri(r, 2, 5), y1 = ri(r, 1, 9), k = y1 + m * dx; if (k === y1 + dx) return null;
    return ask('A point still missing', 'Un punto que falta', `A line with slope ${m} passes through ${pt(x1, y1)} and (${x1 + dx}, k). What is k?`, `Una recta de pendiente ${m} pasa por ${pt(x1, y1)} y (${x1 + dx}, k). ¿Cuánto vale k?`,
      `Simplify ${y1} + ${m}(${x1 + dx} ${M} ${x1})`, [`${y1} + ${m}(${x1 + dx} ${M} ${x1})`, `${y1} + ${m * dx}`, n(k)], [`${y1} + ${m}`], 'word-setup');
  } }
];
T['linf-slope-points'].examples = [
  { level: 'easy', problem: 'Simplify (71 − 17)/(13 − 7)', story: 'A line passes through (7, 17) and (13, 71). What is its slope?', storyEs: 'Una recta pasa por (7, 17) y (13, 71). ¿Cuál es su pendiente?', steps: [
    { line: '54/6', move: 'substitute', why: 'From one point to the other, y goes up 54 while x goes up 6.', whyEs: 'De un punto al otro, y sube 54 mientras x sube 6.' },
    { line: '9', move: 'simplify-number', why: 'Slope is the change in y for each step of 1 in x.', whyEs: 'La pendiente es el cambio en y por cada paso de 1 en x.' }] },
  { level: 'typical', problem: 'Simplify (43 − 85)/(18 − 12)', story: 'The table of a line shows x: 12, 18, 24 and y: 85, 43, 1. What is its slope?', storyEs: 'La tabla de una recta muestra x: 12, 18, 24 e y: 85, 43, 1. ¿Cuál es su pendiente?', steps: [
    { line: '−42/6', move: 'read-table', why: 'Look at both rows: y drops by 42 each time x goes up by 6.', whyEs: 'Mira las dos filas: y baja 42 cada vez que x sube 6.' },
    { line: '−7', move: 'simplify-number', why: 'x moves by 6, not by 1, so divide by 6.', whyEs: 'x avanza 6, no 1, así que divide entre 6.' }] },
  { level: 'harder', problem: 'Simplify (17 − (−16))/(11 − (−13))', story: 'A line passes through (−13, −16) and (11, 17). What is its slope?', storyEs: 'Una recta pasa por (−13, −16) y (11, 17). ¿Cuál es su pendiente?', steps: [
    { line: '33/24', move: 'substitute', why: 'Taking away a negative adds: 17 + 16 on top, 11 + 13 on the bottom.', whyEs: 'Restar un negativo es sumar: 17 + 16 arriba, 11 + 13 abajo.' },
    { line: '11/8', move: 'simplify-number', why: '33 and 24 both divide by 3.', whyEs: '33 y 24 se dividen los dos entre 3.' }] }
];

const sideOf = (v, r, lo, hi) => { let k = ri(r, lo, hi); while (k === v) k = ri(r, lo, hi); return k; };
// the missing coordinate is k + 5 or 2k + 1, never k alone: with k alone the answer is read off the question and the work
// has nothing to say ("8 + 0"). Its number comes from the numbers already drawn (seed), so no later draw moves. v is what
// the coordinate equals, o the number the planted slip takes in its place, and no the question's numbers: k is none of
// them, and the slip is no other slip by chance (an operation turned round, the two numbers swapped, a product)
function hidden(seed, v, o, no, ms) {
  for (const top of [12, 22]) for (const m of ms || [1]) for (let i = 0; i < top; i++) {   // (small numbers first)
    const j = (seed + i) % top, c = (j % 2 ? -1 : 1) * (2 + (j >> 1)), k = (v - c) / m, slip = (o - c) / m;
    if (!Number.isInteger(k) || Math.abs(k) < 2 || Math.abs(k) > 18 || no.some((x) => Math.abs(x) === Math.abs(k)) || no.includes(c)) continue;
    if (Math.abs(o - v) === 2 * Math.abs(c) || c * slip + m === v || m * c * slip === v || m * (slip + c) === v || slip === -k || Math.abs(slip) < 2) continue;
    const e = `${m > 1 ? m : ''}k ${c > 0 ? '+' : M} ${Math.abs(c)}`;
    return { e, solution: [`${e} = ${n(v)}`].concat(m > 1 ? [`${m}k = ${n(v - c)}`] : [], [`k = ${n(k)}`]) };
  }
  return null;
}
T['linf-horizontal-vertical'] = [
  { name: 'graph an x line', level: 1, topic: 'linear', own: true, moves: ['graph'], make(r) {
    const a = nz(r, -9, 9), k = ri(r, 2, 5);
    return { text: `Graph x = ${n(a)}.`, solution: [`through ${pt(a, 0)} and ${pt(a, k)}`], sample: [`through ${pt(0, a)} and ${pt(k, a)}`], mistake: 'coordinates-swapped' };
  } },
  { name: 'graph a y line', level: 1, topic: 'linear', own: true, moves: ['graph'], make(r) {
    const b = nz(r, -9, 9), k = ri(r, 2, 5);
    return { text: `Graph y = ${n(b)}.`, solution: [`through ${pt(0, b)} and ${pt(k, b)}`], sample: [`through ${pt(b, 0)} and ${pt(b, k)}`], mistake: 'coordinates-swapped' };
  } },
  { name: 'what is true of the line', level: 1, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['compare', 'interpret'], make(r) {
    const v = r() < 0.6, a = nz(r, -8, 8), b1 = nz(r, -8, 8), b2 = b1 + ri(r, 2, 7), P = v ? [pt(a, b1), pt(a, b2)] : [pt(b1, a), pt(b2, a)];
    const opt = { vu: { en: 'it is vertical, and its slope is undefined', es: 'es vertical, y su pendiente no está definida' }, v0: { en: 'it is vertical, and its slope is zero', es: 'es vertical, y su pendiente es igual a cero' }, h0: { en: 'it is horizontal, and its slope is zero', es: 'es horizontal, y su pendiente es igual a cero' }, hu: { en: 'it is horizontal, and its slope is undefined', es: 'es horizontal, y su pendiente no está definida' } };
    const key = v ? opt.vu : opt.h0, near = v ? opt.v0 : opt.hu, rest = v ? [opt.h0, opt.hu] : [opt.v0, opt.vu];
    return mcStory(r, 'What kind of line', 'Qué tipo de recta', `A line passes through ${P[0]} and ${P[1]}. What is true about it?`, `Una recta pasa por ${P[0]} y ${P[1]}. ¿Qué es cierto sobre ella?`,
      { skill: 'linf-horizontal-vertical', en: 'What is true about it?', es: '¿Qué es cierto sobre ella?', key, wrong: [Object.assign({ tag: 'word-setup' }, near)].concat(rest),
        why: v ? 'x never changes, so the line goes straight up. The change in x is 0, and nothing can be divided by 0.' : 'y never changes, so the line is flat. A change of 0 in y gives a slope of 0.',
        whyEs: v ? 'x nunca cambia, así que la recta va hacia arriba. El cambio en x es 0, y no se puede dividir entre 0.' : 'y nunca cambia, así que la recta es plana. Un cambio de 0 en y da una pendiente de 0.' });
  } },
  { name: 'slope zero, a point missing', level: 2, topic: 'word', word: true, own: true, moves: ['write-equation', 'undo-add-sub'], make(r) {
    const x1 = nz(r, -7, 7), x2 = x1 + ri(r, 2, 8), y = nz(r, -9, 9); if (Math.abs(x1) === Math.abs(y) || Math.abs(x2) === Math.abs(y) || !x2) return null;
    const h = hidden(3 * Math.abs(x1) + x2 + 20 + Math.abs(y), y, x1, [x1, x2, y]); if (!h) return null;   // (slope 0: both points have the same y)
    return ask('A slope of zero', 'Una pendiente de cero', `A line with slope 0 passes through ${pt(x1, y)} and (${n(x2)}, ${h.e}). What is k?`, `Una recta de pendiente 0 pasa por ${pt(x1, y)} y (${n(x2)}, ${h.e}). ¿Cuánto vale k?`,
      `Solve ${h.solution[0]}`, h.solution, [`${h.e} = ${n(x1)}`], 'word-setup');
  } },
  { name: 'slope undefined, a point missing', level: 2, topic: 'word', word: true, own: true, moves: ['write-equation', 'undo-add-sub'], make(r) {
    const y1 = nz(r, -7, 7), y2 = y1 + ri(r, 2, 8), x = nz(r, -9, 9); if (Math.abs(y1) === Math.abs(x) || Math.abs(y2) === Math.abs(x) || !y2) return null;
    const h = hidden(3 * Math.abs(y1) + y2 + 20 + Math.abs(x), x, y2, [y1, y2, x]); if (!h) return null;   // (undefined slope: both points have the same x)
    return ask('A slope that is undefined', 'Una pendiente que no está definida', `The slope of the line through ${pt(x, y1)} and (${h.e}, ${n(y2)}) is undefined. What is k?`, `La pendiente de la recta que pasa por ${pt(x, y1)} y (${h.e}, ${n(y2)}) no está definida. ¿Cuánto vale k?`,
      `Solve ${h.solution[0]}`, h.solution, [`${h.e} = ${n(y2)}`], 'word-setup');
  } },
  { name: 'which equation', level: 2, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['compare', 'interpret'], make(r) {
    const v = r() < 0.5, a = nz(r, -9, 9), b = sideOf(a, r, 1, 9); if (Math.abs(a) === b) return null;
    const o = { xa: `x = ${n(a)}`, yb: `y = ${n(b)}`, ya: `y = ${n(a)}`, xb: `x = ${n(b)}` }, key = v ? o.xa : o.yb, wrong = v ? [o.ya, o.xb, o.yb] : [o.xb, o.ya, o.xa];
    return mcStory(r, 'Which equation is the line', 'Qué ecuación es la recta', `A ${v ? 'vertical' : 'horizontal'} line passes through ${pt(a, b)}. What is its equation?`, `Una recta ${v ? 'vertical' : 'horizontal'} pasa por ${pt(a, b)}. ¿Cuál es su ecuación?`,
      { skill: 'linf-horizontal-vertical', en: 'What is its equation?', es: '¿Cuál es su ecuación?', key: { en: key, es: key }, wrong: wrong.map((w, i) => Object.assign(i ? {} : { tag: 'coordinates-swapped' }, { en: w, es: w })),
        why: v ? 'Every point on a vertical line has the same x.' : 'Every point on a horizontal line has the same y.', whyEs: v ? 'Todos los puntos de una recta vertical tienen la misma x.' : 'Todos los puntos de una recta horizontal tienen la misma y.' });
  } },
  { name: 'graph it from another form', level: 3, topic: 'linear', own: true, moves: ['undo-add-sub', 'graph'], make(r) {
    const x = r() < 0.5, a = nz(r, -9, 9), k = ri(r, 2, 5), v = x ? 'x' : 'y';
    return { text: `Graph ${v} ${a > 0 ? M : '+'} ${Math.abs(a)} = 0.`, solution: [`${v} = ${n(a)}`, x ? `through ${pt(a, 0)} and ${pt(a, k)}` : `through ${pt(0, a)} and ${pt(k, a)}`], sample: [`${v} = ${n(a)}`, x ? `through ${pt(0, a)} and ${pt(k, a)}` : `through ${pt(a, 0)} and ${pt(a, k)}`], mistake: 'coordinates-swapped' };
  } },
  { name: 'two lines that cross', level: 3, topic: 'word', word: true, own: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = nz(r, -9, 9), b = nz(r, -9, 9), o = nz(r, -9, 9), v = r() < 0.5; if (new Set([a, b, o].map(Math.abs)).size !== 3) return null;
    const h = hidden(3 * Math.abs(a) + Math.abs(b) + Math.abs(o), v ? a : b, v ? b : a, [a, b, o], (a + b) % 2 ? [3, 2] : [2, 3]); if (!h) return null;
    return ask('Two lines that cross', 'Dos rectas que se cruzan', `A vertical line and a horizontal line cross at ${pt(a, b)}. The ${v ? 'vertical' : 'horizontal'} line also passes through ${v ? `(${h.e}, ${n(o)})` : `(${n(o)}, ${h.e})`}. What is k?`, `Una recta vertical y una horizontal se cruzan en ${pt(a, b)}. La recta ${v ? 'vertical' : 'horizontal'} también pasa por ${v ? `(${h.e}, ${n(o)})` : `(${n(o)}, ${h.e})`}. ¿Cuánto vale k?`,
      `Solve ${h.solution[0]}`, h.solution, [`${h.e} = ${n(v ? b : a)}`], 'word-setup');
  } },
  { name: 'which slope is undefined', level: 3, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['compare', 'interpret'], make(r) {
    const c = ri(r, 2, 9), v = r() < 0.6, key = v ? `x = ${c}` : `y = ${c}`, near = v ? `y = ${c}` : `x = ${c}`;
    return mcStory(r, v ? 'No slope at all' : 'Flat ground', v ? 'Sin pendiente' : 'Terreno plano', v ? `A wall goes straight up. Which line, like the wall, has an undefined slope?` : `A road is flat. Which line, like the road, has a slope of 0?`, v ? `Una pared va recta hacia arriba. ¿Qué recta, como la pared, tiene una pendiente que no está definida?` : `Una calle es plana. ¿Qué recta, como la calle, tiene pendiente 0?`,
      { skill: 'linf-horizontal-vertical', en: v ? 'Which line has an undefined slope?' : 'Which line has a slope of 0?', es: v ? '¿Qué recta tiene una pendiente que no está definida?' : '¿Qué recta tiene pendiente 0?', key: { en: key, es: key }, wrong: [{ en: near, es: near, tag: 'word-setup' }, { en: `y = ${c}x`, es: `y = ${c}x` }, { en: `x = ${c}y`, es: `x = ${c}y` }],
        why: v ? 'On this line x never changes, so the change in x is 0 and the slope is undefined.' : 'On this line y never changes, so the slope is 0.', whyEs: v ? 'En esta recta x nunca cambia, así que el cambio en x es 0 y la pendiente no está definida.' : 'En esta recta y nunca cambia, así que la pendiente es 0.' });
  } }
];
T['linf-horizontal-vertical'].examples = [
  { level: 'easy', problem: 'Graph x = 13.', steps: [
    { line: '(13, 0)', move: 'graph', why: 'Every point on this line has x = 13. This one is on the x-axis.', whyEs: 'Todos los puntos de esta recta tienen x = 13. Este está en el eje x.' },
    { line: 'through (13, 0) and (13, 11)', lineEs: 'por (13, 0) y (13, 11)', move: 'graph', why: 'Keep x at 13 and change y. The line goes straight up, so its slope is undefined.', whyEs: 'Deja x en 13 y cambia y. La recta va recta hacia arriba, así que su pendiente no está definida.' }] },
  { level: 'typical', problem: 'Graph y = −14.', steps: [
    { line: '(0, −14)', move: 'graph', why: 'Every point on this line has y = −14. This one is on the y-axis.', whyEs: 'Todos los puntos de esta recta tienen y = −14. Este está en el eje y.' },
    { line: 'through (0, −14) and (11, −14)', lineEs: 'por (0, −14) y (11, −14)', move: 'graph', why: 'Keep y at −14 and change x. The line is flat, so its slope is 0.', whyEs: 'Deja y en −14 y cambia x. La recta es plana, así que su pendiente es 0.' }] },
  { level: 'harder', problem: 'Solve k + 6 = −17', story: 'A line with slope 0 passes through (12, −17) and (23, k + 6). What is k?', storyEs: 'Una recta de pendiente 0 pasa por (12, −17) y (23, k + 6). ¿Cuánto vale k?', steps: [
    { line: 'k + 6 = −17', move: 'write-equation', why: 'Slope 0 means the line is flat, so both points have the same y.', whyEs: 'Pendiente 0 quiere decir que la recta es plana, así que los dos puntos tienen la misma y.' },
    { line: 'k = −23', move: 'undo-add-sub', why: 'Take 6 away from both sides to get k alone.', whyEs: 'Resta 6 de los dos lados para dejar k sola.' }] }
];

const at = (m, b, x) => `${m === 1 ? '' : m === -1 ? M : n(m)}(${n(x)}) ${b >= 0 ? '+ ' + b : M + ' ' + -b}`;
T['linf-point-on-line'] = [
  { name: 'the y that fits', level: 1, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), x = ri(r, 2, 7), y = m * x + b; if ([m, b, x, m * x, Math.abs(b)].includes(y) || (y - b) % m) return null;
    return ask('A point on the line', 'Un punto en la recta', `The point (${x}, k) is on the line y = ${lin(m, b, 'x')}. What is k?`, `El punto (${x}, k) está en la recta y = ${lin(m, b, 'x')}. ¿Cuánto vale k?`,
      `Evaluate ${lin(m, b, 'x')} for x = ${x}`, [at(m, b, x), `${m * x} ${b > 0 ? '+ ' + b : M + ' ' + -b}`, n(y)], [at(m, b, x), n(m * x - b)], 'sign-slip');
  } },
  { name: 'which point is on it', level: 1, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['substitute', 'check-answer', 'interpret'], make(r) {
    const m = ri(r, 2, 5), b = nz(r, -7, 7), x = ri(r, 2, 6), y = m * x + b, x2 = x + ri(r, 1, 3), on = (p, q) => q === m * p + b; if (y <= 0 || x === y || on(y, x)) return null;
    const w1 = [y, x], w2 = [x2, m * x2 + b + pick(r, [2, 3])], w3 = [x + 1, m * (x + 1) - b]; if (on(...w2) || on(...w3) || new Set([[x, y], w1, w2, w3].map(String)).size < 4 || w3[1] < 0) return null;
    return mcStory(r, 'Which point is on the line', 'Qué punto está en la recta', `A path on a map follows the line y = ${lin(m, b, 'x')}. Which point is on the path?`, `Un camino en un mapa sigue la recta y = ${lin(m, b, 'x')}. ¿Qué punto está en el camino?`,
      { skill: 'linf-point-on-line', en: 'Which point is on the path?', es: '¿Qué punto está en el camino?', key: { en: pt(x, y), es: pt(x, y) }, wrong: [{ en: pt(...w1), es: pt(...w1), tag: 'coordinates-swapped' }, { en: pt(...w2), es: pt(...w2) }, { en: pt(...w3), es: pt(...w3), tag: 'sign-slip' }],
        why: `Put x = ${x} into the rule: it gives ${n(y)}, the point's own y.`, whyEs: `Pon x = ${x} en la regla: da ${n(y)}, la y del punto.` });
  } },
  { name: 'is it on the line, and why', level: 1, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['substitute', 'check-answer', 'interpret'], make(r) {
    const m = ri(r, 2, 5), b = nz(r, -7, 7), x = ri(r, 2, 6), y = m * x + b, off = r() < 0.5 ? 0 : pick(r, [2, 3, -2]), q = y + off, back = m * q + b; if (q <= 0 || q === x || back === x || back === y || y <= 0) return null;
    const yes = (v) => ({ en: `yes, because the rule gives ${n(v)} at x = ${x}`, es: `sí, porque la regla da ${n(v)} en x = ${x}` }), no = (v, at0) => ({ en: `no, because the rule gives ${n(v)} at x = ${at0}`, es: `no, porque la regla da ${n(v)} en x = ${at0}` });
    return mcStory(r, 'Is the point on the line', 'Está el punto en la recta', `Is the point ${pt(x, q)} on the line y = ${lin(m, b, 'x')}?`, `¿Está el punto ${pt(x, q)} en la recta y = ${lin(m, b, 'x')}?`,
      { skill: 'linf-point-on-line', en: 'Is it on the line?', es: '¿Está en la recta?', key: off ? no(y, x) : yes(y), wrong: [Object.assign({ tag: 'coordinates-swapped' }, no(back, q)), Object.assign({}, off ? yes(q) : no(m * x - b, x)), Object.assign({}, off ? no(m * x - b, x) : no(y + m, x))],
        why: off ? `At x = ${x} the line is at ${n(y)}, not ${n(q)}, so the point is off the line.` : `At x = ${x} the line is at ${n(y)}, and that is the point's y.`, whyEs: off ? `En x = ${x} la recta está en ${n(y)}, no en ${n(q)}, así que el punto no está en la recta.` : `En x = ${x} la recta está en ${n(y)}, y esa es la y del punto.` });
  } },
  { name: 'the x that fits', level: 2, topic: 'word', word: true, own: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), x = nz(r, -6, 8), y = m * x + b; if (Math.abs(x) < 2 || x === y || x === b) return null;
    return ask('The x of a point', 'La x de un punto', `The point (x, ${n(y)}) is on the line y = ${lin(m, b, 'x')}. What is x?`, `El punto (x, ${n(y)}) está en la recta y = ${lin(m, b, 'x')}. ¿Cuánto vale x?`,
      `Solve ${lin(m, b, 'x')} = ${n(y)}`, [`${lin(m, b, 'x')} = ${n(y)}`, `${m}x = ${n(y - b)}`, `x = ${n(x)}`], [`x = ${at(m, b, y)}`], 'word-setup');
  } },
  { name: 'a point of a standard-form line', level: 2, topic: 'word', word: true, own: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 6), x = ri(r, 2, 6), y = ri(r, 2, 8), c = a * x + b * y; if (a === b || x === y) return null;
    return ask('A point on ax + by = c', 'Un punto de ax + by = c', `The point (${x}, y) is on the line ${a}x + ${b}y = ${c}. What is y?`, `El punto (${x}, y) está en la recta ${a}x + ${b}y = ${c}. ¿Cuánto vale y?`,
      `Solve ${a}(${x}) + ${b}y = ${c}`, [`${a}(${x}) + ${b}y = ${c}`, `${a * x} + ${b}y = ${c}`, `${b}y = ${c - a * x}`, `y = ${y}`], [`${b}(${x}) + ${a}y = ${c}`], 'word-setup');
  } },
  { name: 'is it a solution of the inequality', level: 2, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['substitute', 'check-answer', 'interpret'], make(r) {
    const m = ri(r, 2, 4), b = nz(r, -5, 6), x = ri(r, 2, 5), y = m * x + b, strict = r() < 0.6; if (y <= 0 || y === x) return null;
    const s = strict ? '>' : '≥', back = m * y + b, say = (yes, l, sign, rr, holds) => ({ en: `${yes ? 'yes' : 'no'}, because ${n(l)} ${sign} ${n(rr)} is ${holds ? '' : 'not '}true`, es: `${yes ? 'sí' : 'no'}, porque ${n(l)} ${sign} ${n(rr)} ${holds ? '' : 'no '}es cierto` });
    if (back === y || back === x || x >= y || x >= back) return null;
    return mcStory(r, 'On the edge', 'En el borde', `Is ${pt(x, y)} a solution of y ${s} ${lin(m, b, 'x')}?`, `¿Es ${pt(x, y)} una solución de y ${s} ${lin(m, b, 'x')}?`,
      { skill: 'linf-point-on-line', en: 'Is it a solution?', es: '¿Es una solución?', key: strict ? say(false, y, s, y, false) : say(true, y, s, y, true), wrong: [Object.assign({ tag: 'coordinates-swapped' }, say(false, x, s, back, false)), Object.assign({ tag: 'word-setup' }, strict ? say(true, y, '=', y, true) : say(false, y, s, y, false)), say(true, y, s, x, true)],
        why: strict ? `The right side is also ${y}. ${y} > ${y} is not true, so the point is not a solution.` : `The right side is also ${y}. ${y} ≥ ${y} is true, so the point is a solution.`, whyEs: strict ? `El lado derecho también es ${y}. ${y} > ${y} no es cierto, así que el punto no es solución.` : `El lado derecho también es ${y}. ${y} ≥ ${y} es cierto, así que el punto es solución.` });
  } },
  { name: 'the slope that makes it fit', level: 3, topic: 'word', word: true, own: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = nz(r, -6, 7), x = ri(r, 2, 7), b = nz(r, -9, 9), y = k * x + b; if (Math.abs(k) < 2 || k === x || k === b || k === y) return null;
    return ask('The number that fits', 'El número que encaja', `The point ${pt(x, y)} is on the line y = ${lin(1, b, 'kx')}. What is k?`, `El punto ${pt(x, y)} está en la recta y = ${lin(1, b, 'kx')}. ¿Cuánto vale k?`,
      `Solve ${lin(x, b, 'k')} = ${n(y)}`, [`${lin(x, b, 'k')} = ${n(y)}`, `${x}k = ${n(y - b)}`, `k = ${n(k)}`], [`${n(y)}k ${b > 0 ? '+ ' + b : M + ' ' + -b} = ${x}`], 'word-setup');
  } },
  { name: 'a negative x in standard form', level: 3, topic: 'word', word: true, own: true, moves: ['substitute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 2, 5), x = -ri(r, 2, 6), y = ri(r, 2, 9), c = a * x + b * y; if (a === b || !c || -x === y) return null;
    return ask('A point left of the y-axis', 'Un punto a la izquierda del eje y', `The point (${n(x)}, y) is on the line ${a}x + ${b}y = ${n(c)}. What is y?`, `El punto (${n(x)}, y) está en la recta ${a}x + ${b}y = ${n(c)}. ¿Cuánto vale y?`,
      `Solve ${a}(${n(x)}) + ${b}y = ${n(c)}`, [`${a}(${n(x)}) + ${b}y = ${n(c)}`, `${n(a * x)} + ${b}y = ${n(c)}`, `${b}y = ${n(c - a * x)}`, `y = ${y}`], [`${b}(${n(x)}) + ${a}y = ${n(c)}`], 'word-setup');
  } },
  { name: 'does it solve both', level: 3, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['substitute', 'check-answer', 'interpret'], make(r) {
    const x = ri(r, 2, 7), y = ri(r, 1, 6), a = ri(r, 2, 4), s1 = x + y, s2 = a * x - y, which = ri(r, 0, 2), e1 = which === 1 ? s1 + pick(r, [2, 3]) : s1, e2 = which === 2 ? s2 + pick(r, [1, 2]) : s2; if (x === y || !s2 || y + x === y * 2) return null;
    const o = [{ en: 'yes, because it makes both equations true', es: 'sí, porque hace ciertas las dos ecuaciones' }, { en: `no, because only ${a}x ${M} y = ${n(e2)} is true for it`, es: `no, porque solo ${a}x ${M} y = ${n(e2)} es cierta` }, { en: `no, because only x + y = ${e1} is true for it`, es: `no, porque solo x + y = ${e1} es cierta` }, { en: 'no, because neither equation is true for it', es: 'no, porque ninguna de las ecuaciones es cierta' }];
    return mcStory(r, 'Does it solve both', 'Resuelve las dos', `Is ${pt(x, y)} the solution of the system x + y = ${e1} and ${a}x ${M} y = ${n(e2)}?`, `¿Es ${pt(x, y)} la solución del sistema x + y = ${e1} y ${a}x ${M} y = ${n(e2)}?`,
      { skill: 'linf-point-on-line', en: 'Is it the solution?', es: '¿Es la solución?', key: o[which], wrong: [Object.assign({ tag: 'word-setup' }, which ? o[0] : o[3])].concat(o.filter((q, i) => i !== which && i !== (which ? 0 : 3))),
        why: `x + y is ${s1}, and ${a}x ${M} y is ${n(s2)}. A solution has to fit every equation.`, whyEs: `x + y es ${s1}, y ${a}x ${M} y es ${n(s2)}. Una solución tiene que cumplir todas las ecuaciones.` });
  } }
];
T['linf-point-on-line'].examples = [
  { level: 'easy', problem: 'Evaluate 11x − 17 for x = 12', story: 'The point (12, k) is on the line y = 11x − 17. What is k?', storyEs: 'El punto (12, k) está en la recta y = 11x − 17. ¿Cuánto vale k?', steps: [
    { line: '11(12) − 17', move: 'substitute', why: 'A point is on the line when its x and y make the equation true. Put in x = 12.', whyEs: 'Un punto está en la recta cuando su x y su y hacen cierta la ecuación. Pon x = 12.' },
    { line: '132 − 17', move: 'multiply-signed', why: '11 times 12 is 132.', whyEs: '11 por 12 es 132.' },
    { line: '115', move: 'add-signed', why: 'So the point is (12, 115).', whyEs: 'Entonces el punto es (12, 115).' }] },
  { level: 'typical', problem: 'Solve 11(13) + 12y = 311', story: 'The point (13, y) is on the line 11x + 12y = 311. What is y?', storyEs: 'El punto (13, y) está en la recta 11x + 12y = 311. ¿Cuánto vale y?', steps: [
    { line: '143 + 12y = 311', move: 'simplify-number', why: 'The point is on the line, so its x goes in place of x: 11 times 13 is 143.', whyEs: 'El punto está en la recta, así que su x va en lugar de x: 11 por 13 es 143.' },
    { line: '12y = 168', move: 'undo-add-sub', why: 'Take 143 away from both sides.', whyEs: 'Resta 143 de los dos lados.' },
    { line: 'y = 14', move: 'undo-mult-div', why: 'Divide both sides by 12.', whyEs: 'Divide los dos lados entre 12.' }] },
  { level: 'harder', problem: 'Solve 13k + 19 = −124', story: 'The point (13, −124) is on the line y = kx + 19. What is k?', storyEs: 'El punto (13, −124) está en la recta y = kx + 19. ¿Cuánto vale k?', steps: [
    { line: '13k = −143', move: 'undo-add-sub', why: 'With x = 13 and y = −124 the line says 13k + 19 = −124. Take 19 away from both sides.', whyEs: 'Con x = 13 y y = −124 la recta dice 13k + 19 = −124. Resta 19 de los dos lados.' },
    { line: 'k = −11', move: 'undo-mult-div', why: 'Divide both sides by 13.', whyEs: 'Divide los dos lados entre 13.' }] }
];

// ======================================================================= exponential functions
const GROW = [
  { intro: ['A town has', 'Un pueblo tiene'], noun: ['people', 'personas'], unit: ['year', 'año', 'years', 'años'] },
  { intro: ['A lake has', 'Un lago tiene'], noun: ['fish', 'peces'], unit: ['year', 'año', 'years', 'años'] },
  { intro: ['A website has', 'Un sitio web tiene'], noun: ['visitors', 'visitantes'], unit: ['week', 'semana', 'weeks', 'semanas'] },
  { intro: ['A bee farm has', 'Una granja tiene'], noun: ['bees', 'abejas'], unit: ['month', 'mes', 'months', 'meses'] }
];
const LOSE = [
  { s: ['A car is worth', 'Un auto vale'], fresh: 'cuando es nuevo', lo: 120, hi: 480, step: 100 },
  { s: ['A laptop is worth', 'Una computadora vale'], fresh: 'cuando es nueva', lo: 12, hi: 40, step: 50 },
  { s: ['A bike is worth', 'Una bicicleta vale'], fresh: 'cuando es nueva', lo: 8, hi: 36, step: 25 }
];
const price = (r, c) => ri(r, c.lo, c.hi) * c.step;
const cada = (u) => 'cada ' + u;
T['exp-interpret-params'] = [
  { name: 'the amount at the start', level: 1, topic: 'word', word: true, own: true, moves: ['interpret', 'substitute'], make(r) {
    const c = pick(r, GROW.slice(0, 2)), A = ri(r, 12, 95) * 100, p = pick(r, [2, 3, 4, 5, 6, 8]), b = dec(1 + p / 100), yr = pick(r, [2015, 2018, 2020, 2022]);
    return ask('The amount at the start', 'La cantidad al principio', `${c.intro[0]} y = ${A}(${b})^t ${c.noun[0]}, where t is the number of years after ${yr}. How many ${c.noun[0]} were there in ${yr}?`, `${c.intro[1]} y = ${A}(${b})^t ${c.noun[1]}, donde t es el número de años después de ${yr}. ¿${c.noun[1] === 'personas' ? 'Cuántas' : 'Cuántos'} ${c.noun[1]} había en ${yr}?`,
      `Evaluate ${A}(${b})^t for t = 0`, [`${A}(1)`, n(A)], [`${A}(${b})`, dec(A * (1 + p / 100))], 'word-setup');
  } },
  { name: 'what the factor means', level: 1, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['interpret'], make(r) {
    const c = pick(r, GROW), A = ri(r, 12, 95) * 10, p = pick(r, [2, 3, 4, 5, 6, 7, 8]), b = dec(1 + p / 100), [u, ue, us, ues] = c.unit;
    return mcStory(r, 'What the factor means', 'Qué significa el factor', `${c.intro[0]} y = ${A}(${b})^t ${c.noun[0]} after t ${us}. What does ${b} tell you?`, `${c.intro[1]} y = ${A}(${b})^t ${c.noun[1]} después de t ${ues}. ¿Qué te dice ${b}?`,
      { skill: 'exp-interpret-params', en: `What does ${b} tell you?`, es: `¿Qué te dice ${b}?`, key: { en: `the number grows by ${p}% each ${u}`, es: `el número crece un ${p}% ${cada(ue)}` },
        wrong: [{ en: `the number grows by ${100 + p}% each ${u}`, es: `el número crece un ${100 + p}% ${cada(ue)}`, tag: 'growth-factor-rate' }, { en: `the number grows by ${b} each ${u}`, es: `el número crece ${b} ${cada(ue)}` }, { en: `the number starts at ${b}`, es: `el número empieza en ${b}`, tag: 'rate-start-swap' }].map((w, i) => (i === 2 ? Object.assign(w, { en: `the number at the start is ${b}`, es: `el número al principio es ${b}` }) : w)),
        why: `${b} is 1 and ${dec(p / 100)} more: all of it stays, and ${p}% is added.`, whyEs: `${b} es 1 y ${dec(p / 100)} más: todo se queda, y se suma un ${p}%.` });
  } },
  { name: 'the growth rate', level: 1, topic: 'word', word: true, own: true, moves: ['interpret', 'percent-decimal'], make(r) {
    const c = pick(r, GROW), A = ri(r, 12, 95) * 10, p = ri(r, 2, 35), b = dec(1 + p / 100), [u, ue, us, ues] = c.unit; if (p === 10 || p === 20 || p === 30) return null;
    return ask('How fast it grows', 'Qué tan rápido crece', `${c.intro[0]} y = ${A}(${b})^t ${c.noun[0]} after t ${us}. What is the growth rate each ${u}, as a decimal?`, `${c.intro[1]} y = ${A}(${b})^t ${c.noun[1]} después de t ${ues}. ¿Cuál es la tasa de crecimiento ${cada(ue)}, como decimal?`,
      `Simplify ${b} ${M} 1`, [`${b} ${M} 1`, dec(p / 100)], [b], 'word-setup');
  } },
  { name: 'the part it loses', level: 2, topic: 'word', word: true, own: true, moves: ['interpret', 'percent-decimal'], make(r) {
    const c = pick(r, LOSE), A = price(r, c), p = ri(r, 3, 35), b = dec(1 - p / 100); if (p % 10 === 0) return null;
    return ask('How fast it drops', 'Qué tan rápido baja', `${c.s[0]} y = ${A}(${b})^t dollars after t years. What part of its value does it lose each year, as a decimal?`, `${c.s[1]} y = ${A}(${b})^t dólares después de t años. ¿Qué parte de su valor pierde cada año, como decimal?`,
      `Simplify 1 ${M} ${b}`, [`1 ${M} ${b}`, dec(p / 100)], [b], 'word-setup');
  } },
  { name: 'what a factor under 1 means', level: 2, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['interpret'], make(r) {
    const c = pick(r, LOSE), A = price(r, c), p = pick(r, [8, 12, 15, 18, 25, 35]), q = 100 - p, b = dec(q / 100);
    return mcStory(r, 'A factor less than 1', 'Un factor menor que 1', `${c.s[0]} y = ${A}(${b})^t dollars after t years. What does ${b} tell you?`, `${c.s[1]} y = ${A}(${b})^t dólares después de t años. ¿Qué te dice ${b}?`,
      { skill: 'exp-interpret-params', en: `What does ${b} tell you?`, es: `¿Qué te dice ${b}?`, key: { en: `its value drops by ${p}% each year`, es: `su valor baja un ${p}% cada año` },
        wrong: [{ en: `its value drops by ${q}% each year`, es: `su valor baja un ${q}% cada año`, tag: 'growth-factor-rate' }, { en: `its value grows by ${q}% each year`, es: `su valor sube un ${q}% cada año` }, { en: `its value drops by $${b} each year`, es: `su valor baja $${b} cada año` }],
        why: `${b} of the value stays each year, so ${dec(p / 100)} of it is lost.`, whyEs: `Cada año se queda ${b} del valor, así que se pierde ${dec(p / 100)}.` });
  } },
  { name: 'the factor for growth', level: 2, topic: 'word', word: true, own: true, moves: ['interpret', 'percent-decimal'], make(r) {
    const c = pick(r, GROW), A = ri(r, 12, 95) * 10, p = ri(r, 2, 45), [u, ue, us, ues] = c.unit; if (p % 10 === 0) return null;
    return ask('The factor b', 'El factor b', `${c.intro[0]} ${A} ${c.noun[0]} and grows by ${p}% each ${u}, so y = ${A}(b)^t after t ${us}. What is b?`, `${c.intro[1]} ${A} ${c.noun[1]} y crece un ${p}% ${cada(ue)}, así que y = ${A}(b)^t después de t ${ues}. ¿Cuánto vale b?`,
      `Simplify 1 + ${dec(p / 100)}`, [`1 + ${dec(p / 100)}`, dec(1 + p / 100)], [dec(p / 100)], 'word-setup');
  } },
  { name: 'the factor for a drop', level: 3, topic: 'word', word: true, own: true, moves: ['interpret', 'percent-decimal'], make(r) {
    const c = pick(r, LOSE), A = price(r, c), p = ri(r, 3, 45); if (p % 10 === 0) return null;
    return ask('The factor for a drop', 'El factor de una baja', `${c.s[0]} $${A} new and loses ${p}% of its value each year, so y = ${A}(b)^t after t years. What is b?`, `${c.s[1]} $${A} ${c.fresh} y pierde un ${p}% de su valor cada año, así que y = ${A}(b)^t después de t años. ¿Cuánto vale b?`,
      `Simplify 1 ${M} ${dec(p / 100)}`, [`1 ${M} ${dec(p / 100)}`, dec(1 - p / 100)], [dec(p / 100)], 'word-setup');
  } },
  { name: 'which model fits', level: 3, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['interpret', 'compare'], make(r) {
    const A = ri(r, 3, 9) * 100, p = pick(r, [4, 5, 6, 7, 8, 9]), up = r() < 0.4, b = dec(1 + (up ? p : -p) / 100), o = dec(1 + (up ? -p : p) / 100), s = dec(p / 100), y = (a, q) => ({ en: `y = ${a}(${q})^t`, es: `y = ${a}(${q})^t` });
    return mcStory(r, 'Which model fits', 'Qué modelo encaja', `A club has ${A} members and ${up ? 'grows' : 'shrinks'} by ${p}% each year. Which model gives its members after t years?`, `Un club tiene ${A} miembros y ${up ? 'crece' : 'disminuye'} un ${p}% cada año. ¿Qué modelo da sus miembros después de t años?`,
      { skill: 'exp-interpret-params', en: 'Which model gives its members after t years?', es: '¿Qué modelo da sus miembros después de t años?', key: y(A, b), wrong: [Object.assign({ tag: 'growth-factor-rate' }, y(A, s)), y(A, o), Object.assign({ tag: 'rate-start-swap' }, y(b, A))],
        why: up ? `The start goes in front. Growing by ${p}% keeps all of it and adds ${s}.` : `The start goes in front. Losing ${p}% keeps ${b} of it.`, whyEs: up ? `El inicio va delante. Crecer un ${p}% deja todo y suma ${s}.` : `El inicio va delante. Perder un ${p}% deja ${b}.` });
  } },
  { name: 'the first year', level: 3, topic: 'word', word: true, own: true, moves: ['interpret', 'simplify-number'], make(r) {
    const c = pick(r, LOSE), A = price(r, c), p = pick(r, [5, 8, 12, 15, 18, 25]), b = dec(1 - p / 100), d = A * p / 100; if (!exact(d, 0)) return null;
    return ask('The first year', 'El primer año', `${c.s[0]} y = ${A}(${b})^t dollars after t years. How many dollars does it lose in the first year?`, `${c.s[1]} y = ${A}(${b})^t dólares después de t años. ¿Cuántos dólares pierde en el primer año?`,
      `Simplify ${A}(1 ${M} ${b})${uses([`${A} · ${b}`, `${A} ${M} ${n(A - Math.round(d))}`])}`, [`${A}(1 ${M} ${b})`, `${A}(${dec(p / 100)})`, n(Math.round(d))], [`${A} · ${b}`, n(A - Math.round(d))], 'word-setup', 1);
  } }
];
T['exp-interpret-params'].examples = [
  { level: 'easy', problem: 'Simplify 1.37 − 1', story: 'A colony has y = 460(1.37)^t ants after t weeks. What is the growth rate each week, as a decimal?', storyEs: 'Una colonia tiene y = 460(1.37)^t hormigas después de t semanas. ¿Cuál es la tasa de crecimiento cada semana, como decimal?', steps: [
    { line: '0.37', move: 'interpret', why: 'In 1.37 the 1 keeps all the ants. The 0.37 is what is added each week.', whyEs: 'En 1.37 el 1 conserva todas las hormigas. El 0.37 es lo que se suma cada semana.' }] },
  { level: 'typical', problem: 'Simplify 1 − 0.71', story: 'A drum is worth y = 640(0.71)^t dollars after t years. What part of its value does it lose each year?', storyEs: 'Un tambor vale y = 640(0.71)^t dólares después de t años. ¿Qué parte de su valor pierde cada año?', steps: [
    { line: '0.29', move: 'interpret', why: '0.71 of the value stays each year. The rest of the whole, 1, is what it loses.', whyEs: 'Cada año se queda 0.71 del valor. Lo que falta para el total, 1, es lo que pierde.' }] },
  { level: 'harder', problem: 'Simplify 1 − 0.53', story: 'A battery has 870 units of charge and loses 53% each day, so y = 870(b)^t after t days. What is b?', storyEs: 'Una batería tiene 870 unidades de carga y pierde un 53% cada día, así que y = 870(b)^t después de t días. ¿Cuánto vale b?', steps: [
    { line: '0.47', move: 'percent-decimal', why: '53% is 0.53. The factor is what stays each day, so take 0.53 away from 1.', whyEs: '53% es 0.53. El factor es lo que se queda cada día, así que resta 0.53 de 1.' }] }
];

const SUPS = { 2: '²', 3: '³', 4: '⁴' };
const atPow = (A, b, t) => [`${A}(${dec(b)})${SUPS[t]}`, `${A}(${dec(Math.pow(b, t))})`, dec(A * Math.pow(b, t))];
const slipPow = (A, b, t) => [`${A}(${dec(b)})${SUPS[t]}`, `${dec(A * b)}${SUPS[t]}`, dec(Math.pow(A * b, t))];
T['exp-evaluate'] = [
  { name: 'evaluate a square', level: 1, topic: 'exponential', own: true, moves: ['substitute', 'power', 'multiply-signed'], make(r) {
    const A = ri(r, 3, 40) * 10, b = pick(r, [0.5, 0.9, 1.1, 1.2, 1.5, 3, 4]); if (!exact(A * b * b, 2)) return null;
    return { text: `Evaluate ${A}(${dec(b)})^x for x = 2`, solution: atPow(A, b, 2), sample: slipPow(A, b, 2), mistake: 'order-of-operations' };
  } },
  { name: 'views in two days', level: 1, topic: 'word', word: true, own: true, moves: ['substitute', 'power', 'multiply-signed'], make(r) {
    const A = ri(r, 3, 60) * 10, b = pick(r, [2, 3, 4, 5]);
    return ask('Views on a video', 'Vistas de un video', `A video has y = ${A}(${b})^d views d days after it is posted. How many views does it have after 2 days?`, `Un video tiene y = ${A}(${b})^d vistas d días después de publicarse. ¿Cuántas vistas tiene después de 2 días?`,
      `Evaluate ${A}(${b})^d for d = 2`, atPow(A, b, 2), slipPow(A, b, 2), 'order-of-operations');
  } },
  { name: 'in function notation', level: 2, topic: 'exponential', own: true, moves: ['substitute', 'power', 'multiply-signed'], make(r) {
    const A = ri(r, 2, 30) * 10, b = pick(r, [0.5, 0.8, 1.5, 2, 3]), t = pick(r, [2, 3]); if (!exact(A * Math.pow(b, t), 2)) return null;
    return { text: `f(x) = ${A}(${dec(b)})^x. Find f(${t}).`, solution: atPow(A, b, t), sample: slipPow(A, b, t), mistake: 'order-of-operations' };
  } },
  { name: 'rounded to the cent', level: 3, topic: 'exponential', own: true, moves: ['substitute', 'power', 'multiply-signed'], make(r) {
    const A = ri(r, 2, 18) * 50, b = pick(r, [1.02, 1.03, 1.04, 1.06, 0.93, 0.97]), t = pick(r, [3, 4]), v = A * Math.pow(b, t); if (exact(v, 2) || exact(v, 3)) return null;
    return { text: `Evaluate ${A}(${dec(b)})^t for t = ${t}. Round to the nearest hundredth.`, solution: [`${A}(${dec(b)})${SUPS[t]}`, dec(Math.round(v * 100) / 100)], sample: [`${A}(${dec(b)})${SUPS[t]}`, dec(Math.round(v * 10) / 10)], mistake: 'rounding-precision' };
  } }
];
T['exp-evaluate'].examples = [
  { level: 'easy', problem: 'Evaluate 70(4)^x for x = 2', steps: [
    { line: '70(4)²', move: 'substitute', why: 'Put 2 in place of x.', whyEs: 'Pon 2 en lugar de x.' },
    { line: '70(16)', move: 'power', why: 'The power comes first, and it is only on the 4.', whyEs: 'La potencia va primero, y solo es del 4.' },
    { line: '1120', move: 'multiply-signed', why: 'Then multiply by the number in front.', whyEs: 'Luego multiplica por el número de delante.' }] },
  { level: 'typical', problem: 'Evaluate 650(1.4)^t for t = 3', steps: [
    { line: '650(1.4)³', move: 'substitute', why: 'Put 3 in place of t.', whyEs: 'Pon 3 en lugar de t.' },
    { line: '650(2.744)', move: 'power', why: 'Work out the power first: 1.4 · 1.4 · 1.4.', whyEs: 'Primero calcula la potencia: 1.4 · 1.4 · 1.4.' },
    { line: '1783.6', move: 'multiply-signed', why: 'Then multiply by the starting amount, 650.', whyEs: 'Luego multiplica por la cantidad inicial, 650.' }] },
  { level: 'harder', problem: 'Evaluate 730(0.86)^t for t = 4. Round to the nearest hundredth.', steps: [
    { line: '730(0.86)⁴', move: 'substitute', why: 'Put 4 in place of t.', whyEs: 'Pon 4 en lugar de t.' },
    { line: '399.32', move: 'multiply-signed', why: 'Keep every digit until here, then round once to the place the problem asks for.', whyEs: 'Conserva todos los dígitos hasta aquí y luego redondea una sola vez al lugar que pide el problema.' }] }
];

// ======================================================================= quadratics
const discText = (a, b, c) => `(${n(b)})² ${M} 4(${a})(${n(c)})`;
const discMid = (a, b, c) => `${b * b} ${-4 * a * c >= 0 ? '+ ' + -4 * a * c : M + ' ' + 4 * a * c}`;
const quad = (a, b, c) => poly(a, b, c) + ' = 0';
function abc(r, aLo, aHi, cSign) {
  const a = ri(r, aLo, aHi), b = nz(r, -9, 9), c = cSign < 0 ? -ri(r, 1, 9) : cSign > 0 ? ri(r, 1, 9) : nz(r, -9, 9);
  return { a, b, c, D: b * b - 4 * a * c };
}
const how = (r, q, title, titleEs) => {
  const D2 = q.b * q.b + 4 * q.a * q.c, count = q.D > 0 ? 2 : q.D < 0 ? 0 : 1, say = (c, d) => ({ en: `${c}, because b² ${M} 4ac is ${n(d)}`, es: `${c}, porque b² ${M} 4ac es ${n(d)}` });
  const flip = D2 > 0 ? 2 : D2 < 0 ? 0 : 1, others = [2, 1, 0].filter((x) => x !== count);
  return mcStory(r, title, titleEs, `How many real solutions does ${quad(q.a, q.b, q.c)} have?`, `¿Cuántas soluciones reales tiene ${quad(q.a, q.b, q.c)}?`,
    { skill: 'quad-discriminant', en: 'How many real solutions?', es: '¿Cuántas soluciones reales?', key: say(count, q.D), wrong: [Object.assign({ tag: 'discriminant-sign' }, say(flip, D2)), say(others[0], q.D), say(others[1], q.D)],
      why: q.D > 0 ? `${n(q.D)} is more than 0, so it has two different square roots, and each gives a solution.` : q.D < 0 ? `${n(q.D)} is less than 0, and no real number squares to a negative.` : 'The discriminant is 0, so + and − give the same solution.',
      whyEs: q.D > 0 ? `${n(q.D)} es mayor que 0, así que tiene dos raíces cuadradas, y cada una da una solución.` : q.D < 0 ? `${n(q.D)} es menor que 0, y ningún número real al cuadrado da un negativo.` : 'El discriminante es 0, así que + y − dan la misma solución.' });
};
T['quad-discriminant'] = [
  { name: 'from the equation', level: 1, topic: 'word', word: true, own: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const q = abc(r, 1, 1, 0); if (q.D === 0 || Math.abs(q.b) < 2) return null;
    return ask('A discriminant', 'Un discriminante', `What is the discriminant of ${quad(q.a, q.b, q.c)}?`, `¿Cuál es el discriminante de ${quad(q.a, q.b, q.c)}?`,
      `Simplify ${discText(q.a, q.b, q.c)}`, [discText(q.a, q.b, q.c), discMid(q.a, q.b, q.c), n(q.D)], [discText(q.a, q.b, q.c), `${q.b * q.b} ${-4 * q.a * q.c >= 0 ? M + ' ' + -4 * q.a * q.c : '+ ' + 4 * q.a * q.c}`], 'sign-slip');
  } },
  { name: 'how many solutions', level: 1, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['substitute', 'classify', 'interpret'], make(r) {
    // (the three questions of this kind: two solutions here, none at level 2, one at level 3, so no one word is right each time)
    const q = abc(r, 1, 1, 1); return q.D > 0 ? how(r, q, 'How many real solutions', 'Cuántas soluciones reales') : null;
  } },
  { name: 'a negative middle number', level: 1, topic: 'word', word: true, own: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const b = -ri(r, 3, 9), c = ri(r, 1, 8), D = b * b - 4 * c; if (!D) return null;
    return ask('Watch the middle number', 'Cuida el número del medio', `What is the discriminant of ${quad(1, b, c)}?`, `¿Cuál es el discriminante de ${quad(1, b, c)}?`,
      `Simplify ${discText(1, b, c)}`, [discText(1, b, c), discMid(1, b, c), n(D)], [`${n(-b * b)} ${M} ${4 * c}`], 'negative-square');
  } },
  { name: 'a number in front', level: 2, topic: 'word', word: true, own: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const q = abc(r, 2, 5, -1); if (Math.abs(q.b) < 2) return null;
    return ask('A number in front of x²', 'Un número delante de x²', `What is the discriminant of ${quad(q.a, q.b, q.c)}?`, `¿Cuál es el discriminante de ${quad(q.a, q.b, q.c)}?`,
      `Simplify ${discText(q.a, q.b, q.c)}`, [discText(q.a, q.b, q.c), discMid(q.a, q.b, q.c), n(q.D)], [discText(q.a, q.b, q.c), `${q.b * q.b} ${M} ${-4 * q.a * q.c}`], 'sign-slip');
  } },
  { name: 'how many, with a number in front', level: 2, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['substitute', 'classify', 'interpret'], make(r) {
    const q = abc(r, 2, 4, 1); return q.D < 0 ? how(r, q, 'Count the real solutions', 'Cuenta las soluciones reales') : null;
  } },
  { name: 'below zero or not', level: 2, topic: 'word', word: true, own: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const q = abc(r, 2, 4, 1); if (q.D >= 0 || Math.abs(q.b) < 2) return null;
    return ask('All positive numbers', 'Números positivos', `What is the discriminant of ${quad(q.a, Math.abs(q.b), q.c)}?`, `¿Cuál es el discriminante de ${quad(q.a, Math.abs(q.b), q.c)}?`,
      `Simplify ${discText(q.a, Math.abs(q.b), q.c)}`, [discText(q.a, Math.abs(q.b), q.c), discMid(q.a, q.b, q.c), n(q.D)], [discText(q.a, Math.abs(q.b), q.c), discMid(q.a, q.b, q.c), n(-q.D)], 'sign-slip');
  } },
  { name: 'not set to zero yet', level: 3, topic: 'word', word: true, own: true, moves: ['rewrite-form', 'substitute', 'simplify-number'], make(r) {
    const a = ri(r, 1, 3), b = nz(r, -8, 8), k = ri(r, 1, 9), D = b * b + 4 * a * k; if (Math.abs(b) < 2 || b * b === 4 * a * k) return null;
    return ask('Not equal to 0 yet', 'Todavía no es igual a 0', `What is the discriminant of ${poly(a, b, 0)} = ${k}?`, `¿Cuál es el discriminante de ${poly(a, b, 0)} = ${k}?`,
      `Simplify ${discText(a, b, -k)}`, [discText(a, b, -k), discMid(a, b, -k), n(D)], [discText(a, b, k)], 'word-setup');
  } },
  { name: 'exactly one solution', level: 3, topic: 'word', word: true, own: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = pick(r, [1, 1, 2, 4]), h = ri(r, 1, 6), b = 2 * h * (a === 1 ? 1 : 2), k = b * b / (4 * a); if (!Number.isInteger(k) || k === b || k < 2) return null;
    return ask('Exactly one solution', 'Exactamente una solución', `The equation ${tm(a, 'x²')} + ${b}x + k = 0 has exactly one real solution. What is k?`, `La ecuación ${tm(a, 'x²')} + ${b}x + k = 0 tiene exactamente una solución real. ¿Cuánto vale k?`,
      `Solve (${b})² ${M} 4(${a})k = 0`, [`(${b})² ${M} 4(${a})k = 0`, `${b * b} ${M} ${4 * a}k = 0`, `${M}${4 * a}k = ${n(-b * b)}`, `k = ${k}`], [`(${b})² ${M} 4(${a})k = 0`, `${b * b} ${M} ${4 * a}k = 0`, `${M}${4 * a}k = ${b * b}`], 'move-term-sign');
  } },
  { name: 'how many, one is possible', level: 3, topic: 'word', word: true, own: true, practiceOnly: true, moves: ['substitute', 'classify', 'interpret'], make(r) {
    const h = nz(r, -8, 8), a = pick(r, [1, 1, 4]), k = a === 4 ? 2 : 1; if (Math.abs(h) < 2 || (a === 4 && h % 2 === 0)) return null;
    return how(r, { a, b: -2 * h * k, c: h * h, D: 0 }, 'Two, one or none', 'Dos, una o ninguna');
  } }
];
T['quad-discriminant'].examples = [
  { level: 'easy', problem: 'Simplify (13)² − 4(1)(11)', story: 'What is the discriminant of x² + 13x + 11 = 0?', storyEs: '¿Cuál es el discriminante de x² + 13x + 11 = 0?', steps: [
    { line: '169 − 44', move: 'power', why: 'Read the equation: a is 1, b is 13 and c is 11. Then b² is 169 and 4ac is 44.', whyEs: 'Lee la ecuación: a es 1, b es 13 y c es 11. Entonces b² es 169 y 4ac es 44.' },
    { line: '125', move: 'simplify-number', why: '125 is more than 0, so the equation has two real solutions.', whyEs: '125 es mayor que 0, así que la ecuación tiene dos soluciones reales.' }] },
  { level: 'typical', problem: 'Simplify (11)² − 4(6)(−12)', story: 'What is the discriminant of 6x² + 11x − 12 = 0?', storyEs: '¿Cuál es el discriminante de 6x² + 11x − 12 = 0?', steps: [
    { line: '121 + 288', move: 'power', why: 'c is −12, and its minus sign comes along: −4 · 6 · (−12) is +288.', whyEs: 'c es −12, y su signo menos va con él: −4 · 6 · (−12) es +288.' },
    { line: '409', move: 'simplify-number', why: '409 is more than 0, so there are two real solutions.', whyEs: '409 es mayor que 0, así que hay dos soluciones reales.' }] },
  { level: 'harder', problem: 'Simplify (−13)² − 4(7)(15)', story: 'What is the discriminant of 7x² − 13x = −15?', storyEs: '¿Cuál es el discriminante de 7x² − 13x = −15?', steps: [
    { line: '169 − 420', move: 'power', why: 'First make one side 0: 7x² − 13x + 15 = 0. So c is 15, and (−13)² is 169.', whyEs: 'Primero deja un lado en 0: 7x² − 13x + 15 = 0. Entonces c es 15, y (−13)² es 169.' },
    { line: '−251', move: 'simplify-number', why: '−251 is less than 0, so there are no real solutions.', whyEs: '−251 es menor que 0, así que no hay soluciones reales.' }] }
];

const axisT = (a, b) => `${M}(${n(b)})/(2 · ${n(a)})`.replace(/· (−\d+)/, '($1)').replace('2 (', '2(');
const val = (a, b, c, x) => a * x * x + b * x + c;
T['quad-axis-vertex'] = [
  { name: 'the vertex', level: 1, topic: 'quadratic', own: true, moves: ['substitute', 'plot'], make(r) {
    const h = nz(r, -5, 5), b = -2 * h, c = ri(r, -9, 12), k = c - h * h; if (!k || k === h) return null;
    return { text: `Find the vertex of y = ${poly(1, b, c)}`, solution: [`x = ${n(h)}`, `y = ${n(k)}`, pt(h, k)], sample: [`x = ${n(-h)}`], mistake: 'sign-slip' };
  } },
  { name: 'the axis of symmetry', level: 1, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const h = nz(r, -7, 7), b = -2 * h, c = nz(r, -9, 9); if (Math.abs(h) < 2 || Math.abs(c) === Math.abs(h)) return null;
    return ask('The axis of symmetry', 'El eje de simetría', `The graph of y = ${poly(1, b, c)} is symmetric about the line x = k. What is k?`, `La gráfica de y = ${poly(1, b, c)} es simétrica respecto a la recta x = k. ¿Cuánto vale k?`,
      `Simplify ${axisT(1, b)}`, [axisT(1, b), `${n(-b)}/2`, n(h)], [axisT(1, b), `${n(b)}/2`], 'sign-slip');
  } },
  { name: 'two points at one height', level: 1, topic: 'word', word: true, own: true, moves: ['compare', 'simplify-number'], make(r) {
    const h = ri(r, 2, 9), g = ri(r, 2, 7), x1 = h - g, x2 = h + g, y = ri(r, 3, 20); if (!x1) return null;
    return ask('Two points at one height', 'Dos puntos a la misma altura', `A parabola passes through ${pt(x1, y)} and ${pt(x2, y)}. What is the x of its vertex?`, `Una parábola pasa por ${pt(x1, y)} y ${pt(x2, y)}. ¿Cuál es la x de su vértice?`,
      `Simplify (${n(x1)} + ${x2})/2${uses([rise(x2, x1), `${n(x1)} + ${g}`])}`, [`(${n(x1)} + ${x2})/2`, `${x1 + x2}/2`, n(h)], [`(${rise(x2, x1)})/2`], 'word-setup');
  } },
  { name: 'the vertex with a number in front', level: 2, topic: 'quadratic', own: true, moves: ['substitute', 'plot'], make(r) {
    const a = pick(r, [2, 3, 4, -1, -2, -3]), h = nz(r, -4, 4), b = -2 * a * h, c = ri(r, -9, 12), k = val(a, b, c, h); if (!k || k === h) return null;
    return { text: `Find the vertex of y = ${poly(a, b, c)}`, solution: [`x = ${n(h)}`, `y = ${n(k)}`, pt(h, k)], sample: [`x = ${n(-h)}`], mistake: 'sign-slip' };
  } },
  { name: 'the axis with a number in front', level: 2, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 2, 5), h = nz(r, -6, 6), b = -2 * a * h, c = nz(r, -9, 9); if (Math.abs(h) < 2 || Math.abs(c) === Math.abs(h) || a === Math.abs(h)) return null;
    return ask('Folding a parabola', 'Doblar una parábola', `You fold the graph of y = ${poly(a, b, c)} along x = k, and the two halves match. What is k?`, `Doblas la gráfica de y = ${poly(a, b, c)} por x = k, y las dos mitades coinciden. ¿Cuánto vale k?`,
      `Simplify ${axisT(a, b)}`, [axisT(a, b), `${n(-b)}/${2 * a}`, n(h)], [axisT(a, b), `${n(-b)}/${a}`], 'arithmetic');
  } },
  { name: 'when is it highest', level: 2, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const t = pick(r, [1, 2, 3, 4, 5]), v = 32 * t, h0 = ri(r, 2, 40); if (t === 5 || (t === 1 && r() < 0.5)) return null;   // (5 is a number a built-in hint shows)
    return ask('When is it highest', 'Cuándo está más alta', `A ball is thrown up. Its height is y = ${M}16x² + ${v}x + ${h0} feet after x seconds. After how many seconds is it highest?`, `Se lanza una pelota hacia arriba. Su altura es y = ${M}16x² + ${v}x + ${h0} pies después de x segundos. ¿Después de cuántos segundos está más alta?`,
      `Simplify ${M}(${v})/(2(${M}16))`, [`${M}(${v})/(2(${M}16))`, `${M}${v}/(${M}32)`, n(t)], [`${v}/(${M}32)`], 'word-setup');
  } },
  { name: 'the greatest height', level: 3, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const t = pick(r, [1, 2, 3]), v = 32 * t, h0 = ri(r, 3, 60), top = 16 * t * t + h0;
    return ask('The greatest height', 'La mayor altura', `A toy rocket's height is y = ${M}16x² + ${v}x + ${h0} feet after x seconds. What is its greatest height, in feet?`, `La altura de un cohete de juguete es y = ${M}16x² + ${v}x + ${h0} pies después de x segundos. ¿Cuál es su mayor altura, en pies?`,
      `Simplify ${M}16(${t})² + ${v}(${t}) + ${h0}${uses([`${M}(${v})/(2(${M}16))`, `${v}/32`])}`, [`${M}16(${t})² + ${v}(${t}) + ${h0}`, `${n(-16 * t * t)} + ${v * t} + ${h0}`, n(top)], [`${M}16(${t})² + ${v}(${t}) + ${h0}`, `${16 * t * t} + ${v * t} + ${h0}`], 'sign-slip');
  } },
  { name: 'a vertex between whole numbers', level: 3, topic: 'quadratic', own: true, moves: ['substitute', 'plot'], make(r) {
    const b = pick(r, [-7, -5, -3, 3, 5, 7]), c = ri(r, -6, 12), K = 4 * c - b * b;
    return { text: `Find the vertex of y = ${poly(1, b, c)}`, solution: [`x = ${fr(-b, 2)}`, `y = ${fr(K, 4)}`, `(${fr(-b, 2)}, ${fr(K, 4)})`], sample: [`x = ${fr(b, 2)}`], mistake: 'sign-slip' };
  } },
  { name: 'the lowest cost', level: 3, topic: 'word', word: true, own: true, moves: ['substitute', 'simplify-number'], make(r) {
    const a = pick(r, [2, 3]), h = ri(r, 3, 9), b = -2 * a * h, c = a * h * h + ri(r, 5, 60), low = val(a, b, c, h); if (low === h) return null;
    return ask('The lowest cost', 'El costo más bajo', `It costs y = ${poly(a, b, c)} dollars a day to run a shop with x workers. What is the lowest cost, in dollars?`, `Cuesta y = ${poly(a, b, c)} dólares al día tener una tienda con x trabajadores. ¿Cuál es el costo más bajo, en dólares?`,
      `Simplify ${a}(${h})² ${M} ${-b}(${h}) + ${c}${uses([axisT(a, b), `${-b}/${2 * a}`])}`, [`${a}(${h})² ${M} ${-b}(${h}) + ${c}`, `${a * h * h} ${M} ${-b * h} + ${c}`, n(low)], [n(h)], 'word-setup');
  } }
];
T['quad-axis-vertex'].examples = [
  { level: 'easy', problem: 'Find the vertex of y = x² − 26x + 180', steps: [
    { line: 'x = 13', move: 'substitute', why: 'The vertex sits on the axis x = −b/(2a). Here b is −26 and a is 1, so 26/2.', whyEs: 'El vértice está en el eje x = −b/(2a). Aquí b es −26 y a es 1, así que 26/2.' },
    { line: 'y = 11', move: 'simplify-number', why: 'Put 13 back in for x: 169 − 338 + 180.', whyEs: 'Pon 13 en lugar de x: 169 − 338 + 180.' },
    { line: '(13, 11)', move: 'plot', why: 'The vertex is the point with that x and that y.', whyEs: 'El vértice es el punto con esa x y esa y.' }] },
  { level: 'typical', problem: 'Simplify −(−132)/(2 · 6)', story: 'You fold the graph of y = 6x² − 132x + 17 along x = k, and the two halves match. What is k?', storyEs: 'Doblas la gráfica de y = 6x² − 132x + 17 por x = k, y las dos mitades coinciden. ¿Cuánto vale k?', steps: [
    { line: '132/12', move: 'substitute', why: 'The fold is the axis of symmetry, x = −b/(2a), with a = 6 and b = −132.', whyEs: 'El doblez es el eje de simetría, x = −b/(2a), con a = 6 y b = −132.' },
    { line: '11', move: 'simplify-number', why: 'So the graph folds along x = 11.', whyEs: 'Entonces la gráfica se dobla por x = 11.' }] },
  { level: 'harder', problem: 'Find the vertex of y = −5x² − 130x − 832', steps: [
    { line: 'x = −13', move: 'substitute', why: '−b/(2a) is 130/(−10), so watch both minus signs.', whyEs: '−b/(2a) es 130/(−10), así que cuida los dos signos menos.' },
    { line: 'y = 13', move: 'simplify-number', why: 'Put −13 in for x: −845 + 1690 − 832.', whyEs: 'Pon −13 en lugar de x: −845 + 1690 − 832.' },
    { line: '(−13, 13)', move: 'plot', why: 'a is negative, so this is the highest point.', whyEs: 'a es negativa, así que este es el punto más alto.' }] }
];

module.exports = { T };
