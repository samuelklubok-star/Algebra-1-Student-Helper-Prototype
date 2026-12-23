/*
 * The templates scripts/content-gen.js draws from (small steps, part 1, section 5): for each skill of the foundations
 * and linear-equations units, a few shapes per level (1 easy, 2 typical, 3 harder), some of them stories (word: true,
 * with the story in English and Spanish). Each make(r) returns a candidate:
 *   { text | story+title+target(+Es), solution: [lines], sample: [lines with one planted mistake], mistake: id }
 * or null when the numbers drawn don't give a clean problem. The generator verifies every candidate with the engine and
 * throws away the ones that fail, so a template may be loose; it must never give the answer away in a story.
 * Quality rules: docs/content-prompts.md. Original problems only.
 */
'use strict';
const M = '−';
const n = (v) => String(v).replace(/-/g, M);
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];
const nz = (r, a, b) => { let v = 0; while (!v) v = ri(r, a, b); return v; };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
const fr = (a, b) => { const g = gcd(a, b) || 1; a /= g; b /= g; if (b < 0) { a = -a; b = -b; } return b === 1 ? n(a) : n(a) + '/' + b; };
// a term "3x", "x", "−x", "−4x"
const tm = (c, v) => c === 1 ? v : c === -1 ? M + v : n(c) + v;
// "ax + b" with the sign of b written as + or −; b = 0 gives "ax"
const lin = (a, b, v) => b === 0 ? tm(a, v) : tm(a, v) + (b > 0 ? ' + ' + b : ' ' + M + ' ' + (-b));
// "b + ax"
const linR = (b, a, v) => (a > 0 ? n(b) + ' + ' + tm(a, v) : n(b) + ' ' + M + ' ' + tm(-a, v));
const eq = (l, rr) => l + ' = ' + rr;
const dec = (v) => n(String(Math.round(v * 100) / 100));
// dollars in a story: whole dollars as they are, else two decimals ("$0.50", "$32.50", never "$0.5")
const cash = (v) => { const c = Math.round(v * 100) / 100; return c % 1 === 0 ? String(c) : c.toFixed(2); };
// the unit after a count: "1 second", "3 seconds" (and "1 segundo", "3 segundos"); a story never says "1 seconds"
const plural = (k, one, many) => (k === 1 ? one : many);
// "a" or "an" before a number said aloud: "an 8-mile ride", "an $80 jacket", "an 11-inch", "a $18,000" is "an" too
const aAn = (k, cap) => { const s = String(k).replace(/,/g, ''); const an = s.charAt(0) === '8' || (s.length % 3 === 2 && /^1[18]/.test(s)); return (cap ? 'A' : 'a') + (an ? 'n' : ''); };
// a worked line that would only repeat the line before ("x = 8" after "x = 8" when the coefficient is 1) is left out;
// formatting only, so no template draws a different number
const seq = (lines) => lines.filter((l, i) => i === 0 || l !== lines[i - 1]);
const T = {};
const dropped = {
  'found-plot-points': 'Plotting a point has no line the engine can check (proposed extension 6).',
  'lin-formula-rearrange': 'The engine reads one letter: "Solve 3x + y = 12 for x" is refused (proposed extension 1).',
  'lin-literal-coef': 'Letter coefficients need two or more letters, which the engine does not read yet (proposed extension 1).'
};
const story = (title, titleEs, s, sEs, target) => ({ story: s, storyEs: sEs, title, titleEs, target });

// ======================================================================= foundations: numbers
T['found-integer-add-sub'] = [
  { name: 'neg plus pos', level: 1, topic: 'number', moves: ['add-signed'], make(r) {
    const a = -ri(r, 3, 12), b = ri(r, 1, 9); if (a + b === 0) return null;
    return { text: `Simplify ${n(a)} + ${b}`, solution: [n(a + b)], sample: [n(a - b)], mistake: 'sign-slip' };
  } },
  { name: 'small minus big', level: 1, topic: 'number', moves: ['add-signed'], make(r) {
    const a = ri(r, 1, 7), b = ri(r, a + 1, 15);
    return { text: `Simplify ${a} ${M} ${b}`, solution: [n(a - b)], sample: [n(b - a)], mistake: 'sign-slip' };
  } },
  { name: 'minus a negative', level: 2, topic: 'number', moves: ['add-signed', 'simplify-number'], make(r) {
    const a = ri(r, 2, 9), b = ri(r, 1, 9);
    return { text: `Simplify ${a} ${M} (${n(-b)})`, solution: [`${a} + ${b}`, n(a + b)], sample: [`${a} ${M} ${b}`, n(a - b)], mistake: 'sign-slip' };
  } },
  { name: 'neg minus pos', level: 2, topic: 'number', moves: ['add-signed'], make(r) {
    const a = -ri(r, 2, 9), b = ri(r, 2, 9);
    return { text: `Simplify ${n(a)} ${M} ${b}`, solution: [n(a - b)], sample: [n(a + b)], mistake: 'sign-slip' };
  } },
  { name: 'three terms', level: 3, topic: 'number', moves: ['add-signed'], make(r) {
    const a = -ri(r, 3, 9), b = ri(r, 2, 7), c = ri(r, 1, 9); if (a - b + c === 0) return null;
    return { text: `Simplify ${n(a)} ${M} ${b} + ${c}`, solution: [`${n(a - b)} + ${c}`, n(a - b + c)], sample: [`${n(a + b)} + ${c}`, n(a + b + c)], mistake: 'sign-slip' };
  } },
  { name: 'temperature', level: 2, topic: 'word', word: true, moves: ['add-signed'], make(r) {
    const a = -ri(r, 3, 12), b = ri(r, 4, 15); if (a + b === 0) return null;
    return Object.assign(story('Morning temperature', 'Temperatura de la mañana', `At dawn the temperature was ${n(a)}°F. By noon it had risen ${b}°F. What was the temperature at noon?`, `Al amanecer la temperatura era de ${n(a)} °F. Para el mediodía había subido ${b} °F. ¿Cuál era la temperatura al mediodía?`, `Simplify ${n(a)} + ${b}`),
      { solution: [`${n(a)} + ${b}`, n(a + b)], sample: [`${n(a)} + ${b}`, n(a - b)], mistake: 'sign-slip' });
  } },
  { name: 'diver', level: 3, topic: 'word', word: true, moves: ['add-signed'], make(r) {
    const a = -ri(r, 8, 20), b = ri(r, 3, 7), c = ri(r, 2, 6);
    return Object.assign(story('A diver', 'Una buceadora', `A diver is at ${n(a)} m. She goes up ${b} m, then down ${c} m. Where is she now?`, `Una buceadora está a ${n(a)} m. Sube ${b} m y luego baja ${c} m. ¿Dónde está ahora?`, `Simplify ${n(a)} + ${b} ${M} ${c}`),
      { solution: [`${n(a)} + ${b} ${M} ${c}`, `${n(a + b)} ${M} ${c}`, n(a + b - c)], sample: [`${n(a)} + ${b} ${M} ${c}`, `${n(a + b)} ${M} ${c}`, n(a + b + c)], mistake: 'sign-slip' });
  } },
  { name: 'account', level: 1, topic: 'word', word: true, moves: ['add-signed'], make(r) {
    const a = ri(r, 10, 40), b = ri(r, a + 5, 70);
    return Object.assign(story('A bank balance', 'Saldo del banco', `Leo has $${a} in his account and spends $${b}. What is his balance now?`, `Leo tiene $${a} en su cuenta y gasta $${b}. ¿Cuál es su saldo ahora?`, `Simplify ${a} ${M} ${b}`),
      { solution: [`${a} ${M} ${b}`, n(a - b)], sample: [`${a} ${M} ${b}`, n(b - a)], mistake: 'sign-slip' });
  } }
];

T['found-integer-mult-div'] = [
  { name: 'neg times pos', level: 1, topic: 'number', moves: ['multiply-signed'], make(r) {
    const a = -ri(r, 2, 9), b = ri(r, 2, 9);
    return { text: `Simplify ${n(a)} · ${b}`, solution: [n(a * b)], sample: [n(-a * b)], mistake: 'sign-slip' };
  } },
  { name: 'neg over neg', level: 1, topic: 'number', moves: ['multiply-signed'], make(r) {
    const q = ri(r, 2, 9), b = -ri(r, 2, 9), a = q * b;
    return { text: `Simplify ${n(a)} ÷ (${n(b)})`, solution: [n(q)], sample: [n(-q)], mistake: 'sign-slip' };
  } },
  { name: 'neg over pos', level: 2, topic: 'number', moves: ['multiply-signed'], make(r) {
    const q = -ri(r, 2, 9), b = ri(r, 2, 9), a = q * b;
    return { text: `Simplify ${n(a)} ÷ ${b}`, solution: [n(q)], sample: [n(-q)], mistake: 'sign-slip' };
  } },
  { name: 'three factors', level: 2, topic: 'number', moves: ['multiply-signed'], make(r) {
    const a = -ri(r, 2, 5), b = -ri(r, 2, 5), c = -ri(r, 1, 3);
    return { text: `Simplify (${n(a)})(${n(b)})(${n(c)})`, solution: [`${a * b} · (${n(c)})`, n(a * b * c)], sample: [`${n(-a * b)} · (${n(c)})`, n(-a * b * c)], mistake: 'sign-slip' };
  } },
  { name: 'product then quotient', level: 3, topic: 'number', moves: ['multiply-signed'], make(r) {
    const a = -ri(r, 2, 6), b = ri(r, 2, 6), d = -pick(r, [2, 3]); if ((a * b) % d) return null;
    return { text: `Simplify (${n(a)})(${b}) ÷ (${n(d)})`, solution: [`${n(a * b)} ÷ (${n(d)})`, n(a * b / d)], sample: [`${n(-a * b)} ÷ (${n(d)})`, n(-a * b / d)], mistake: 'sign-slip' };
  } },
  { name: 'stock', level: 1, topic: 'word', word: true, moves: ['multiply-signed'], make(r) {
    const d = ri(r, 2, 6), k = ri(r, 3, 7);
    return Object.assign(story('A falling price', 'Un precio que baja', `A share price falls $${d} each day for ${k} days. What is the change in price over the ${k} days?`, `El precio de una acción baja $${d} cada día durante ${k} días. ¿Cuál es el cambio de precio en los ${k} días?`, `Simplify ${k} · (${n(-d)})`),
      { solution: [`${k} · (${n(-d)})`, n(-d * k)], sample: [`${k} · (${n(-d)})`, n(d * k)], mistake: 'sign-slip' });
  } },
  { name: 'debt split', level: 2, topic: 'word', word: true, moves: ['multiply-signed'], make(r) {
    const k = ri(r, 2, 5), each = ri(r, 4, 12), total = -k * each;
    return Object.assign(story('Splitting a debt', 'Repartir una deuda', `${k} friends share a debt of $${-total} equally. What is each friend's share, as a signed number?`, `${k} amigos se reparten en partes iguales una deuda de $${-total}. ¿Cuál es la parte de cada uno, como número con signo?`, `Simplify ${n(total)} ÷ ${k}`),
      { solution: [`${n(total)} ÷ ${k}`, n(-each)], sample: [`${n(total)} ÷ ${k}`, n(each)], mistake: 'sign-slip' });
  } },
  { name: 'submarine', level: 3, topic: 'word', word: true, moves: ['multiply-signed'], make(r) {
    const d = ri(r, 4, 9), k = ri(r, 3, 8);
    return Object.assign(story('A submarine', 'Un submarino', `A submarine descends ${d} m every minute for ${k} minutes. Write its change in depth as a signed number.`, `Un submarino desciende ${d} m cada minuto durante ${k} minutos. Escribe su cambio de profundidad como número con signo.`, `Simplify ${k} · (${n(-d)})`),
      { solution: [`${k} · (${n(-d)})`, n(-d * k)], sample: [`${k} · (${n(-d)})`, n(d * k)], mistake: 'sign-slip' });
  } }
];

T['found-inequality-graph'] = [
  { name: 'x plus', level: 1, topic: 'inequality', moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 1, 9), x0 = ri(r, 2, 9), c = a + x0, op = pick(r, ['>', '<']), closed = op === '>' ? '≥' : '≤';
    return { text: `Solve x + ${a} ${op} ${c}`, solution: [`x ${op} ${x0}`], sample: [`x ${closed} ${x0}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'x minus', level: 1, topic: 'inequality', moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 1, 9), x0 = ri(r, -5, 9), c = x0 - a, op = pick(r, ['≤', '≥']), open = op === '≤' ? '<' : '>'; if (x0 === 0) return null;
    return { text: `Solve x ${M} ${a} ${op} ${n(c)}`, solution: [`x ${op} ${n(x0)}`], sample: [`x ${open} ${n(x0)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'number first', level: 2, topic: 'inequality', moves: ['undo-add-sub', 'rewrite-form'], make(r) {
    const a = ri(r, 1, 9), x0 = ri(r, -6, 8), c = x0 + a; if (!x0) return null;
    return { text: `Solve ${n(c)} ≥ x + ${a}`, solution: [`${n(x0)} ≥ x`, `x ≤ ${n(x0)}`], sample: [`${n(x0)} ≥ x`, `x < ${n(x0)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'times', level: 2, topic: 'inequality', moves: ['undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), x0 = ri(r, 2, 9), op = pick(r, ['>', '≤']), other = op === '>' ? '≥' : '<';
    return { text: `Solve ${a}x ${op} ${a * x0}`, solution: [`x ${op} ${x0}`], sample: [`x ${other} ${x0}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'two numbers', level: 3, topic: 'inequality', moves: ['simplify-number', 'undo-add-sub'], make(r) {
    const a = ri(r, 2, 8), b = ri(r, 10, 20), c = ri(r, 1, 6), x0 = b - c - a; if (x0 <= 0) return null;
    return { text: `Solve x + ${a} < ${b} ${M} ${c}`, solution: [`x + ${a} < ${b - c}`, `x < ${x0}`], sample: [`x + ${a} < ${b - c}`, `x ≤ ${x0}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'negative side', level: 3, topic: 'inequality', moves: ['undo-add-sub', 'rewrite-form'], make(r) {
    const c = -ri(r, 1, 6), a = ri(r, 1, 5), x0 = c + a; if (!x0) return null;
    return { text: `Solve ${n(c)} ≤ x ${M} ${a}`, solution: [`${n(x0)} ≤ x`, `x ≥ ${n(x0)}`], sample: [`${n(x0)} ≤ x`, `x > ${n(x0)}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'more money', level: 1, topic: 'word', word: true, moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 3, 9), c = ri(r, 20, 60), x0 = c - a;
    return Object.assign(story('More than enough', 'Más que suficiente', `Leo has x dollars. After he earns ${a} more, he will have more than ${c} dollars. What do we know about x?`, `Leo tiene x dólares. Después de ganar ${a} más, tendrá más de ${c} dólares. ¿Qué sabemos de x?`, `Solve x + ${a} > ${c}`),
      { solution: [`x + ${a} > ${c}`, `x > ${x0}`], sample: [`x + ${a} > ${c}`, `x ≥ ${x0}`], mistake: 'inequality-endpoint' });
  } },
  { name: 'at most', level: 2, topic: 'word', word: true, moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 2, 8), c = ri(r, 12, 30), x0 = c - a;
    return Object.assign(story('Room on the bus', 'Lugar en el autobús', `A bus seats at most ${c} people. ${a} adults ride with x students. What do we know about x?`, `En un autobús caben como máximo ${c} personas. Viajan ${a} adultos con x estudiantes. ¿Qué sabemos de x?`, `Solve x + ${a} ≤ ${c}`),
      { solution: [`x + ${a} ≤ ${c}`, `x ≤ ${x0}`], sample: [`x + ${a} ≤ ${c}`, `x < ${x0}`], mistake: 'inequality-endpoint' });
  } },
  { name: 'at least', level: 3, topic: 'word', word: true, moves: ['undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), x0 = ri(r, 4, 12), c = a * x0;
    return Object.assign(story('Enough chairs', 'Sillas suficientes', `Each of ${a} tables gets x chairs. The room needs at least ${c} chairs in all. What do we know about x?`, `Cada una de ${a} mesas recibe x sillas. La sala necesita al menos ${c} sillas en total. ¿Qué sabemos de x?`, `Solve ${a}x ≥ ${c}`),
      { solution: [`${a}x ≥ ${c}`, `x ≥ ${x0}`], sample: [`${a}x ≥ ${c}`, `x > ${x0}`], mistake: 'inequality-endpoint' });
  } }
];

T['found-gcf'] = [
  { name: 'one step', level: 1, topic: 'number', moves: ['simplify-number', 'factor'], make(r) {
    const g = pick(r, [2, 3, 4, 5, 6]), a = ri(r, 1, 5), b = ri(r, a + 1, 9); if (gcd(a, b) !== 1) return null;
    return { text: `Simplify ${a * g}/${b * g}`, solution: [`${a}/${b}`], sample: [`${a}/${b * g}`], mistake: 'arithmetic' };
  } },
  { name: 'two steps', level: 2, topic: 'number', moves: ['simplify-number', 'factor'], make(r) {
    const g1 = pick(r, [2, 3]), g2 = pick(r, [2, 3, 5]), a = ri(r, 1, 4), b = ri(r, a + 1, 7); if (gcd(a, b) !== 1) return null;
    const N = a * g1 * g2, Dn = b * g1 * g2;
    return { text: `Simplify ${N}/${Dn}`, solution: [`${a * g2}/${b * g2}`, `${a}/${b}`], sample: [`${a * g2}/${b * g2}`, `${a}/${b * g2}`], mistake: 'arithmetic' };
  } },
  { name: 'big numbers', level: 3, topic: 'number', moves: ['simplify-number', 'factor'], make(r) {
    const g = pick(r, [12, 15, 18, 20, 24]), a = ri(r, 1, 4), b = ri(r, a + 1, 6); if (gcd(a, b) !== 1) return null;
    const h = pick(r, [2, 3].filter((x) => g % x === 0));
    return { text: `Simplify ${a * g}/${b * g}`, solution: [`${a * g / h}/${b * g / h}`, `${a}/${b}`], sample: [`${a * g / h}/${b * g / h}`, `${a}/${b * h}`], mistake: 'arithmetic' };
  } },
  { name: 'students', level: 1, topic: 'word', word: true, moves: ['simplify-number'], make(r) {
    const g = pick(r, [2, 3, 4, 6]), a = ri(r, 1, 4), b = ri(r, a + 1, 7); if (gcd(a, b) !== 1) return null;
    return Object.assign(story('Walking to school', 'Caminar a la escuela', `${a * g} of the ${b * g} students in a class walk to school. Write that fraction in simplest form.`, `${a * g} de los ${b * g} estudiantes de una clase caminan a la escuela. Escribe esa fracción en su forma más simple.`, `Simplify ${a * g}/${b * g}`),
      { solution: [`${a * g}/${b * g}`, `${a}/${b}`], sample: [`${a * g}/${b * g}`, `${a}/${b * g}`], mistake: 'arithmetic' });
  } },
  { name: 'pizza', level: 2, topic: 'word', word: true, moves: ['simplify-number'], make(r) {
    const g = pick(r, [2, 3, 4]), a = ri(r, 1, 3), b = ri(r, a + 1, 6); if (gcd(a, b) !== 1) return null;
    return Object.assign(story('Slices left', 'Rebanadas que quedan', `A pizza was cut into ${b * g} equal slices and ${a * g} are left. What fraction of the pizza is left, in simplest form?`, `Una pizza se cortó en ${b * g} rebanadas iguales y quedan ${a * g}. ¿Qué fracción de la pizza queda, en su forma más simple?`, `Simplify ${a * g}/${b * g}`),
      { solution: [`${a * g}/${b * g}`, `${a}/${b}`], sample: [`${a * g}/${b * g}`, `${a * g}/${b}`], mistake: 'arithmetic' });
  } },
  { name: 'minutes', level: 3, topic: 'word', word: true, moves: ['simplify-number'], make(r) {
    const a = pick(r, [15, 20, 24, 36, 40, 45, 48]), b = 60; const g = gcd(a, b);
    return Object.assign(story('Part of an hour', 'Parte de una hora', `A song lasts ${a} minutes out of ${aAn(b)} ${b}-minute hour. What fraction of the hour is that, in simplest form?`, `Una canción dura ${a} minutos de una hora de ${b} minutos. ¿Qué fracción de la hora es, en su forma más simple?`, `Simplify ${a}/${b}`),
      { solution: [`${a}/${b}`, `${a / g}/${b / g}`], sample: [`${a}/${b}`, `${a / g}/${b}`], mistake: 'arithmetic' });
  } }
];

T['found-fraction-add-sub'] = [
  { name: 'same bottom', level: 1, topic: 'number', moves: ['add-signed', 'simplify-number'], make(r) {
    const d = pick(r, [4, 6, 8, 10]), a = ri(r, 1, d - 2), b = ri(r, 1, d - 1 - a); const s = a + b; if (gcd(s, d) === 1) return null;
    return { text: `Simplify ${a}/${d} + ${b}/${d}`, solution: [`${s}/${d}`, fr(s, d)], sample: [`${s}/${2 * d}`, fr(s, 2 * d)], mistake: 'add-across-fractions' };
  } },
  { name: 'one bottom divides the other', level: 2, topic: 'number', moves: ['rewrite-form', 'add-signed'], make(r) {
    const d1 = pick(r, [2, 3, 4]), k = pick(r, [2, 3]), d2 = d1 * k, a = ri(r, 1, d1 - 1), b = ri(r, 1, d2 - 1); if (gcd(b, d2) !== 1 || (a * k + b) % d2 === 0) return null;
    return { text: `Simplify ${a}/${d1} + ${b}/${d2}`, solution: [`${a * k}/${d2} + ${b}/${d2}`, fr(a * k + b, d2)], sample: [fr(a + b, d1 + d2)], mistake: 'add-across-fractions' };
  } },
  { name: 'subtract, new bottom', level: 3, topic: 'number', moves: ['rewrite-form', 'add-signed'], make(r) {
    const d1 = pick(r, [3, 4, 5]), d2 = pick(r, [2, 3, 4].filter((x) => x !== d1)), a = ri(r, 1, d1 - 1), b = ri(r, 1, d2 - 1), L = d1 * d2 / gcd(d1, d2);
    const A = a * L / d1, B = b * L / d2; if (A - B <= 0 || gcd(a, d1) !== 1 || gcd(b, d2) !== 1) return null;
    return { text: `Simplify ${a}/${d1} ${M} ${b}/${d2}`, solution: [`${A}/${L} ${M} ${B}/${L}`, fr(A - B, L)], sample: [fr(a - b, d1 - d2 || 1)], mistake: 'add-across-fractions' };
  } },
  { name: 'recipe', level: 2, topic: 'word', word: true, moves: ['rewrite-form', 'add-signed'], make(r) {
    const d1 = pick(r, [2, 3, 4]), k = 2, d2 = d1 * k, a = 1, b = ri(r, 1, d2 - 1); if (gcd(b, d2) !== 1 || (a * k + b) % d2 === 0) return null;
    return Object.assign(story('Flour for a recipe', 'Harina para una receta', `A recipe uses ${a}/${d1} cup of flour for the dough and ${b}/${d2} cup for dusting. How much flour is that in all?`, `Una receta usa ${a}/${d1} de taza de harina para la masa y ${b}/${d2} de taza para espolvorear. ¿Cuánta harina es en total?`, `Simplify ${a}/${d1} + ${b}/${d2}`),
      { solution: [`${a}/${d1} + ${b}/${d2}`, `${a * k}/${d2} + ${b}/${d2}`, fr(a * k + b, d2)], sample: [`${a}/${d1} + ${b}/${d2}`, fr(a + b, d1 + d2)], mistake: 'add-across-fractions' });
  } },
  { name: 'ribbon', level: 3, topic: 'word', word: true, moves: ['rewrite-form', 'add-signed'], make(r) {
    const d1 = pick(r, [4, 5]), d2 = pick(r, [2, 3]), a = ri(r, 2, d1 - 1), b = 1, L = d1 * d2, A = a * d2, B = b * d1; if (A - B <= 0 || gcd(a, d1) !== 1) return null;
    return Object.assign(story('Ribbon left', 'Cinta que queda', `Mia has ${a}/${d1} yard of ribbon and uses ${b}/${d2} yard. How much ribbon is left?`, `Mia tiene ${a}/${d1} de yarda de cinta y usa ${b}/${d2} de yarda. ¿Cuánta cinta le queda?`, `Simplify ${a}/${d1} ${M} ${b}/${d2}`),
      { solution: [`${a}/${d1} ${M} ${b}/${d2}`, `${A}/${L} ${M} ${B}/${L}`, fr(A - B, L)], sample: [`${a}/${d1} ${M} ${b}/${d2}`, fr(a - b, d1 - d2 || 1)], mistake: 'add-across-fractions' });
  } },
  // unlike bottoms at the easy level (review 4a-12): one bottom twice the other. Added late (scripts/content-gen.js draws
  // `late` templates after every skill from their own stream, so part 1's problems stay as drawn)
  { name: 'halves and fourths', level: 1, topic: 'number', late: true, moves: ['rewrite-form', 'add-signed'], make(r) {
    const d1 = pick(r, [2, 3, 4, 5]), d2 = 2 * d1, a = 1, b = ri(r, 1, d2 - 1); if (gcd(b, d2) !== 1 || 2 * a + b >= d2) return null;
    return { text: `Simplify ${a}/${d1} + ${b}/${d2}`, solution: [`${2 * a}/${d2} + ${b}/${d2}`, fr(2 * a + b, d2)], sample: [fr(a + b, d1 + d2)], mistake: 'add-across-fractions' };
  } },
  { name: 'pizza halves', level: 1, topic: 'word', word: true, moves: ['add-signed', 'simplify-number'], make(r) {
    const d = pick(r, [6, 8]), a = ri(r, 1, 3), b = ri(r, 1, 3); if ((a + b) % 2) return null;
    return Object.assign(story('One pizza', 'Una pizza', `Sam eats ${a}/${d} of a pizza and later ${b}/${d} of the same pizza. What fraction did he eat, in simplest form?`, `Sam come ${a}/${d} de una pizza y luego ${b}/${d} de la misma pizza. ¿Qué fracción comió, en su forma más simple?`, `Simplify ${a}/${d} + ${b}/${d}`),
      { solution: [`${a}/${d} + ${b}/${d}`, `${a + b}/${d}`, fr(a + b, d)], sample: [`${a}/${d} + ${b}/${d}`, `${a + b}/${2 * d}`], mistake: 'add-across-fractions' });
  } }
];

T['found-fraction-mult-div'] = [
  { name: 'times', level: 1, topic: 'number', moves: ['multiply-signed'], make(r) {
    const a = ri(r, 1, 3), b = pick(r, [2, 4, 5]), c = ri(r, 1, 4), d = pick(r, [3, 5, 7]); if (gcd(a, b) !== 1 || gcd(c, d) !== 1 || gcd(a * c, b * d) !== 1) return null;
    return { text: `Simplify (${a}/${b}) · (${c}/${d})`, solution: [`${a * c}/${b * d}`], sample: [fr(a + c, b + d)], mistake: 'arithmetic' };
  } },
  { name: 'divide', level: 2, topic: 'number', moves: ['rewrite-form', 'multiply-signed'], make(r) {
    const a = ri(r, 1, 3), b = pick(r, [2, 4, 5]), c = ri(r, 1, 4), d = pick(r, [3, 5, 7]); if (gcd(a, b) !== 1 || gcd(c, d) !== 1 || c === 1) return null;
    return { text: `Simplify (${a}/${b}) ÷ (${c}/${d})`, solution: [`(${a}/${b}) · (${d}/${c})`, fr(a * d, b * c)], sample: [fr(a * c, b * d)], mistake: 'fraction-divide-flip' };
  } },
  { name: 'fraction times whole', level: 2, topic: 'number', moves: ['multiply-signed', 'simplify-number'], make(r) {
    const a = ri(r, 1, 4), b = pick(r, [3, 4, 5]), k = pick(r, [6, 8, 9, 10, 12]); if (gcd(a, b) !== 1 || (a * k) % b) return null;
    return { text: `Simplify (${a}/${b}) · ${k}`, solution: [`${a * k}/${b}`, n(a * k / b)], sample: [`${a * k}/${b * k}`, fr(a * k, b * k)], mistake: 'arithmetic' };
  } },
  { name: 'negative times', level: 3, topic: 'number', moves: ['multiply-signed', 'simplify-number'], make(r) {
    const a = -ri(r, 1, 3), b = pick(r, [2, 3, 4]), c = ri(r, 2, 9), d = pick(r, [2, 3, 4]); if (gcd(a, b) !== 1 || gcd(c, d) !== 1 || gcd(a * c, b * d) === 1) return null;
    return { text: `Simplify (${n(a)}/${b}) · (${c}/${d})`, solution: [`${n(a * c)}/${b * d}`, fr(a * c, b * d)], sample: [`${n(-a * c)}/${b * d}`, fr(-a * c, b * d)], mistake: 'sign-slip' };
  } },
  { name: 'divide by a whole', level: 3, topic: 'number', moves: ['rewrite-form', 'multiply-signed'], make(r) {
    const a = ri(r, 1, 5), b = pick(r, [2, 3, 4]), k = ri(r, 2, 5); if (gcd(a, b) !== 1 || gcd(a, k) !== 1) return null;
    return { text: `Simplify (${a}/${b}) ÷ ${k}`, solution: [`(${a}/${b}) · (1/${k})`, `${a}/${b * k}`], sample: [fr(a * k, b)], mistake: 'fraction-divide-flip' };
  } },
  { name: 'half of a bag', level: 1, topic: 'word', word: true, moves: ['multiply-signed'], make(r) {
    const c = ri(r, 1, 4), d = pick(r, [5, 7, 9]); if (gcd(c, d) !== 1) return null;
    return Object.assign(story('Half of a bag', 'La mitad de una bolsa', `A bag holds ${c}/${d} pound of rice. Ana uses half of it. How much rice does she use?`, `Una bolsa tiene ${c}/${d} de libra de arroz. Ana usa la mitad. ¿Cuánto arroz usa?`, `Simplify (1/2) · (${c}/${d})`),
      { solution: [`(1/2) · (${c}/${d})`, `${c}/${2 * d}`], sample: [`(1/2) · (${c}/${d})`, fr(1 + c, 2 + d)], mistake: 'arithmetic' });
  } },
  { name: 'servings', level: 2, topic: 'word', word: true, moves: ['rewrite-form', 'multiply-signed'], make(r) {
    const a = ri(r, 2, 5), c = 1, d = pick(r, [3, 4]); if (gcd(a, 1) !== 1) return null;
    return Object.assign(story('Servings in a bowl', 'Porciones en un tazón', `A bowl holds ${a} cups of soup. Each serving is ${c}/${d} cup. How many servings are in the bowl?`, `Un tazón tiene ${a} tazas de sopa. Cada porción es ${c}/${d} de taza. ¿Cuántas porciones hay en el tazón?`, `Simplify ${a} ÷ (${c}/${d})`),
      { solution: [`${a} ÷ (${c}/${d})`, `${a} · ${d}`, n(a * d)], sample: [`${a} ÷ (${c}/${d})`, fr(a, d)], mistake: 'fraction-divide-flip' });
  } },
  { name: 'bottle and jug', level: 3, topic: 'word', word: true, moves: ['rewrite-form', 'multiply-signed'], make(r) {
    const a = ri(r, 1, 3), b = 4, c = ri(r, 2, 3), d = 5; if (gcd(a, b) !== 1) return null;
    return Object.assign(story('Filling a jug', 'Llenar una jarra', `A ${a}/${b}-liter bottle fills ${c}/${d} of a jug. How many liters does the whole jug hold?`, `Una botella de ${a}/${b} de litro llena ${c}/${d} de una jarra. ¿Cuántos litros caben en toda la jarra?`, `Simplify (${a}/${b}) ÷ (${c}/${d})`),
      { solution: [`(${a}/${b}) ÷ (${c}/${d})`, `(${a}/${b}) · (${d}/${c})`, fr(a * d, b * c)], sample: [`(${a}/${b}) ÷ (${c}/${d})`, fr(a * c, b * d)], mistake: 'fraction-divide-flip' });
  } }
];

const SUP = { 2: '²', 3: '³', 4: '⁴' };
T['found-powers'] = [
  { name: 'whole power', level: 1, topic: 'number', moves: ['power'], make(r) {
    const b = ri(r, 2, 6), e = pick(r, [2, 3]), v = Math.pow(b, e); if (b * e === v) return null;
    return { text: `Simplify ${b}${SUP[e]}`, solution: [n(v)], sample: [n(b * e)], mistake: 'arithmetic' };
  } },
  { name: 'negative base in parentheses', level: 2, topic: 'number', moves: ['power', 'multiply-signed'], make(r) {
    const b = -ri(r, 2, 7);
    return { text: `Simplify (${n(b)})²`, solution: [n(b * b)], sample: [n(-b * b)], mistake: 'negative-square' };
  } },
  { name: 'minus a square', level: 2, topic: 'number', moves: ['power'], make(r) {
    const b = ri(r, 2, 7);
    return { text: `Simplify ${M}${b}²`, solution: [n(-b * b)], sample: [n(b * b)], mistake: 'negative-square' };
  } },
  { name: 'negative cube', level: 3, topic: 'number', moves: ['power', 'multiply-signed'], make(r) {
    const b = -ri(r, 2, 4);
    return { text: `Simplify (${n(b)})³`, solution: [n(b * b * b)], sample: [n(-b * b * b)], mistake: 'sign-slip' };
  } },
  { name: 'difference of squares', level: 3, topic: 'number', moves: ['power', 'add-signed'], make(r) {
    const a = ri(r, 4, 9), b = ri(r, 1, a - 1);
    return { text: `Simplify ${a}² ${M} ${b}²`, solution: [`${a * a} ${M} ${b * b}`, n(a * a - b * b)], sample: [`${2 * a} ${M} ${2 * b}`, n(2 * a - 2 * b)], mistake: 'arithmetic' };
  } },
  { name: 'square tile', level: 1, topic: 'word', word: true, moves: ['power'], make(r) {
    const s = ri(r, 4, 12);
    return Object.assign(story('A square tile', 'Una loseta cuadrada', `A square tile is ${s} cm on each side. What is its area, in square centimeters?`, `Una loseta cuadrada mide ${s} cm de lado. ¿Cuál es su área, en centímetros cuadrados?`, `Simplify ${s}²`),
      { solution: [`${s}²`, n(s * s)], sample: [`${s}²`, n(2 * s)], mistake: 'arithmetic' });
  } },
  { name: 'cube box', level: 2, topic: 'word', word: true, moves: ['power'], make(r) {
    const s = ri(r, 2, 5);
    return Object.assign(story('A cube-shaped box', 'Una caja cúbica', `A box is a cube ${s} inches on each edge. What is its volume, in cubic inches?`, `Una caja es un cubo de ${s} pulgadas de arista. ¿Cuál es su volumen, en pulgadas cúbicas?`, `Simplify ${s}³`),
      { solution: [`${s}³`, n(s * s * s)], sample: [`${s}³`, n(3 * s)], mistake: 'arithmetic' });
  } },
  { name: 'temperature squared', level: 3, topic: 'word', word: true, moves: ['power', 'multiply-signed'], make(r) {
    const b = -ri(r, 2, 6);
    return Object.assign(story('A squared reading', 'Una lectura al cuadrado', `A formula squares a temperature reading. The reading is ${n(b)}. What is (${n(b)})²?`, `Una fórmula eleva al cuadrado una lectura de temperatura. La lectura es ${n(b)}. ¿Cuánto es (${n(b)})²?`, `Simplify (${n(b)})²`),
      { solution: [`(${n(b)})²`, n(b * b)], sample: [`(${n(b)})²`, n(-b * b)], mistake: 'negative-square' });
  } }
];

T['found-perfect-square-roots'] = [
  { name: 'one root', level: 1, topic: 'number', moves: ['square-root'], make(r) {
    const s = ri(r, 3, 12);
    return { text: `Simplify √${s * s}`, solution: [n(s)], sample: [dec(s * s / 2)], mistake: 'arithmetic' };
  } },
  { name: 'sum of roots', level: 2, topic: 'number', moves: ['square-root', 'simplify-number'], make(r) {
    const a = ri(r, 2, 10), b = ri(r, 2, 10); if (a === b) return null;
    return { text: `Simplify √${a * a} + √${b * b}`, solution: [`${a} + ${b}`, n(a + b)], sample: [`√${a * a + b * b}`], mistake: 'arithmetic' };
  } },
  { name: 'number times root', level: 2, topic: 'number', moves: ['square-root', 'simplify-number'], make(r) {
    const k = ri(r, 2, 5), s = ri(r, 3, 9);
    return { text: `Simplify ${k}√${s * s}`, solution: [`${k} · ${s}`, n(k * s)], sample: [`√${k * s * s}`], mistake: 'arithmetic' };
  } },
  { name: 'root of a product', level: 3, topic: 'number', moves: ['square-root', 'simplify-number'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 5); if (a === b) return null;
    return { text: `Simplify √(${a * a} · ${b * b})`, solution: [`√${a * a * b * b}`, n(a * b)], sample: [`${a * a} · ${b}`, n(a * a * b)], mistake: 'arithmetic' };
  } },
  { name: 'root minus root', level: 3, topic: 'number', moves: ['square-root', 'simplify-number'], make(r) {
    const a = ri(r, 5, 12), b = ri(r, 2, a - 1);
    return { text: `Simplify √${a * a} ${M} √${b * b}`, solution: [`${a} ${M} ${b}`, n(a - b)], sample: [`√${a * a - b * b}`], mistake: 'arithmetic' };
  } },
  { name: 'square garden', level: 1, topic: 'word', word: true, moves: ['square-root'], make(r) {
    const s = ri(r, 4, 12);
    return Object.assign(story('A square garden', 'Un jardín cuadrado', `A square garden has an area of ${s * s} square feet. How long is each side?`, `Un jardín cuadrado tiene un área de ${s * s} pies cuadrados. ¿Cuánto mide cada lado?`, `Simplify √${s * s}`),
      { solution: [`√${s * s}`, n(s)], sample: [`√${s * s}`, dec(s * s / 2)], mistake: 'arithmetic' });
  } },
  { name: 'two squares', level: 2, topic: 'word', word: true, moves: ['square-root', 'simplify-number'], make(r) {
    const a = ri(r, 3, 9), b = ri(r, 2, a - 1);
    return Object.assign(story('Two square rugs', 'Dos tapetes cuadrados', `Two square rugs have areas of ${a * a} and ${b * b} square feet. Laid side by side, how long are they together?`, `Dos tapetes cuadrados tienen áreas de ${a * a} y ${b * b} pies cuadrados. Puestos uno junto al otro, ¿cuánto miden juntos de largo?`, `Simplify √${a * a} + √${b * b}`),
      { solution: [`√${a * a} + √${b * b}`, `${a} + ${b}`, n(a + b)], sample: [`√${a * a} + √${b * b}`, `√${a * a + b * b}`], mistake: 'arithmetic' });
  } },
  { name: 'fence around a square', level: 3, topic: 'word', word: true, moves: ['square-root', 'simplify-number'], make(r) {
    const s = ri(r, 3, 11);
    return Object.assign(story('Fencing a square', 'Cercar un cuadrado', `A square pen has an area of ${s * s} square meters. How many meters of fence go around it? (Four sides.)`, `Un corral cuadrado tiene un área de ${s * s} metros cuadrados. ¿Cuántos metros de cerca lo rodean? (Cuatro lados.)`, `Simplify 4√${s * s}`),
      { solution: [`4√${s * s}`, `4 · ${s}`, n(4 * s)], sample: [`4√${s * s}`, `√${4 * s * s}`], mistake: 'arithmetic' });
  } }
];

T['found-order-of-operations'] = [
  { name: 'add then times', level: 1, topic: 'number', moves: ['simplify-number'], make(r) {
    const a = ri(r, 2, 9), b = ri(r, 2, 6), c = ri(r, 2, 6);
    return { text: `Simplify ${a} + ${b} · ${c}`, solution: [`${a} + ${b * c}`, n(a + b * c)], sample: [`${a + b} · ${c}`, n((a + b) * c)], mistake: 'order-of-operations' };
  } },
  { name: 'parentheses first', level: 2, topic: 'number', moves: ['simplify-number'], make(r) {
    const a = ri(r, 2, 9), b = ri(r, 2, 6), c = ri(r, 2, 5);
    return { text: `Simplify (${a} + ${b}) · ${c}`, solution: [`${a + b} · ${c}`, n((a + b) * c)], sample: [`${a} + ${b * c}`, n(a + b * c)], mistake: 'order-of-operations' };
  } },
  { name: 'power inside', level: 2, topic: 'number', moves: ['power', 'simplify-number'], make(r) {
    const a = ri(r, 15, 30), b = ri(r, 2, 3), c = ri(r, 2, 3); if (a - b * c * c <= 0) return null;
    return { text: `Simplify ${a} ${M} ${b} · ${c}²`, solution: [`${a} ${M} ${b} · ${c * c}`, `${a} ${M} ${b * c * c}`, n(a - b * c * c)], sample: [`${a} ${M} ${(b * c)}²`, `${a} ${M} ${b * c * b * c}`, n(a - b * c * b * c)], mistake: 'order-of-operations' };
  } },
  { name: 'divide then times', level: 3, topic: 'number', moves: ['simplify-number'], make(r) {
    const b = ri(r, 2, 4), q = ri(r, 2, 6), a = b * q, c = ri(r, 2, 5);
    return { text: `Simplify ${a} ÷ ${b} · ${c}`, solution: [`${q} · ${c}`, n(q * c)], sample: [`${a} ÷ ${b * c}`, fr(a, b * c)], mistake: 'order-of-operations' };
  } },
  { name: 'all four', level: 3, topic: 'number', moves: ['simplify-number', 'power'], make(r) {
    const a = ri(r, 2, 6), k = ri(r, 2, 3), b = ri(r, 4, 9), c = ri(r, 1, b - 2), d = b - c; if (d > 4) return null;
    return { text: `Simplify ${a} + ${k}(${b} ${M} ${c})²`, solution: [`${a} + ${k}(${d})²`, `${a} + ${k} · ${d * d}`, `${a} + ${k * d * d}`, n(a + k * d * d)], sample: [`${a} + ${k}(${d})²`, `${a} + ${(k * d)}²`, `${a} + ${k * d * k * d}`, n(a + k * d * k * d)], mistake: 'order-of-operations' };
  } },
  { name: 'tickets', level: 1, topic: 'word', word: true, moves: ['simplify-number'], make(r) {
    const a = ri(r, 2, 4), pa = ri(r, 6, 12), k = ri(r, 2, 5), pk = ri(r, 3, 7);
    return Object.assign(story('Movie tickets', 'Boletos de cine', `${a} adult tickets cost $${pa} each and ${k} child tickets cost $${pk} each. What is the total cost?`, `${a} boletos de adulto cuestan $${pa} cada uno y ${k} boletos de niño cuestan $${pk} cada uno. ¿Cuál es el costo total?`, `Simplify ${a} · ${pa} + ${k} · ${pk}`),
      { solution: [`${a} · ${pa} + ${k} · ${pk}`, `${a * pa} + ${k * pk}`, n(a * pa + k * pk)], sample: [`${a} · ${pa} + ${k} · ${pk}`, `${a * pa + k} · ${pk}`, n((a * pa + k) * pk)], mistake: 'order-of-operations' });
  } },
  { name: 'split a bill', level: 2, topic: 'word', word: true, moves: ['simplify-number'], make(r) {
    const k = ri(r, 2, 5), tip = ri(r, 4, 12), each = ri(r, 6, 15), bill = k * each + tip;
    return Object.assign(story('Splitting a bill', 'Dividir la cuenta', `A dinner bill is $${bill}. After taking off ${aAn(tip)} $${tip} coupon, ${k} friends split the rest equally. How much does each pay?`, `La cuenta de una cena es de $${bill}. Después de restar un cupón de $${tip}, ${k} amigos se reparten el resto en partes iguales. ¿Cuánto paga cada uno?`, `Simplify (${bill} ${M} ${tip}) ÷ ${k}`),
      { solution: [`(${bill} ${M} ${tip}) ÷ ${k}`, `${bill - tip} ÷ ${k}`, n(each)], sample: [`(${bill} ${M} ${tip}) ÷ ${k}`, `${bill} ${M} ${fr(tip, k)}`], mistake: 'order-of-operations' });
  } },
  { name: 'square field', level: 3, topic: 'word', word: true, moves: ['power', 'simplify-number'], make(r) {
    const s = ri(r, 3, 6), k = ri(r, 2, 4), extra = ri(r, 5, 20);
    return Object.assign(story('Paint for squares', 'Pintura para cuadrados', `A mural has ${k} squares, each ${s} feet on a side, plus ${extra} square feet of border. How many square feet is that in all?`, `Un mural tiene ${k} cuadrados de ${s} pies de lado cada uno, más ${extra} pies cuadrados de borde. ¿Cuántos pies cuadrados son en total?`, `Simplify ${k} · ${s}² + ${extra}`),
      { solution: [`${k} · ${s}² + ${extra}`, `${k} · ${s * s} + ${extra}`, `${k * s * s} + ${extra}`, n(k * s * s + extra)], sample: [`${k} · ${s}² + ${extra}`, `${(k * s)}² + ${extra}`, `${k * s * k * s} + ${extra}`, n(k * s * k * s + extra)], mistake: 'order-of-operations' });
  } }
];


// ======================================================================= foundations: expressions and one-step equations
T['found-evaluate-expression'] = [
  { name: 'linear, positive', level: 1, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 1, 9), x = ri(r, 2, 7);
    return { text: `Evaluate ${a}x + ${b} for x = ${x}`, solution: [`${a}(${x}) + ${b}`, `${a * x} + ${b}`, n(a * x + b)], sample: [`${a}${x} + ${b}`, n(Number(String(a) + String(x)) + b)], mistake: 'arithmetic' };
  } },
  { name: 'negative value', level: 2, topic: 'expression', moves: ['substitute', 'multiply-signed', 'add-signed'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 1, 9), x = -ri(r, 2, 6);
    return { text: `Evaluate ${a}x ${M} ${b} for x = ${n(x)}`, solution: [`${a}(${n(x)}) ${M} ${b}`, `${n(a * x)} ${M} ${b}`, n(a * x - b)], sample: [`${a}(${n(x)}) ${M} ${b}`, `${n(a * x)} ${M} ${b}`, n(a * x + b)], mistake: 'sign-slip' };
  } },
  { name: 'number first', level: 2, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const b = ri(r, 5, 12), a = ri(r, 2, 4), y = ri(r, 2, 5); if (b - a * y === 0) return null;
    return { text: `Evaluate ${b} ${M} ${a}y for y = ${y}`, solution: [`${b} ${M} ${a}(${y})`, `${b} ${M} ${a * y}`, n(b - a * y)], sample: [`${b} ${M} ${a}(${y})`, `${b - a}(${y})`, n((b - a) * y)], mistake: 'order-of-operations' };
  } },
  { name: 'square', level: 3, topic: 'expression', moves: ['substitute', 'power', 'multiply-signed'], make(r) {
    const b = ri(r, 2, 6), x = -ri(r, 2, 4);
    return { text: `Evaluate x² ${M} ${b}x when x = ${n(x)}`, solution: [`(${n(x)})² ${M} ${b}(${n(x)})`, `${x * x} + ${-b * x}`, n(x * x - b * x)], sample: [`(${n(x)})² ${M} ${b}(${n(x)})`, `${n(-x * x)} + ${-b * x}`, n(-x * x - b * x)], mistake: 'negative-square' };
  } },
  { name: 'fraction bar', level: 3, topic: 'expression', moves: ['substitute', 'simplify-number'], make(r) {
    const d = pick(r, [2, 3, 4]), q = ri(r, 2, 6), b = ri(r, 1, 9), a = d * q - b; if (a <= 0) return null;
    return { text: `Evaluate (a + ${b})/${d} for a = ${a}`, solution: [`(${a} + ${b})/${d}`, `${a + b}/${d}`, n(q)], sample: [`(${a} + ${b})/${d}`, `${a} + ${fr(b, d)}`], mistake: 'order-of-operations' };
  } },
  { name: 'taxi', level: 1, topic: 'word', word: true, moves: ['substitute', 'simplify-number'], make(r) {
    const f = ri(r, 2, 5), k = ri(r, 2, 4), m = ri(r, 3, 9);
    return Object.assign(story('Taxi fare', 'Tarifa de taxi', `A taxi charges ${f} + ${k}m dollars for a ride of m miles. What does ${aAn(m)} ${m}-mile ride cost?`, `Un taxi cobra ${f} + ${k}m dólares por un viaje de m millas. ¿Cuánto cuesta un viaje de ${m} millas?`, `Evaluate ${f} + ${k}m for m = ${m}`),
      { solution: [`${f} + ${k}(${m})`, `${f} + ${k * m}`, n(f + k * m)], sample: [`${f} + ${k}(${m})`, `${f + k}(${m})`, n((f + k) * m)], mistake: 'order-of-operations' });
  } },
  { name: 'temperature formula', level: 2, topic: 'word', word: true, moves: ['substitute', 'multiply-signed', 'add-signed'], make(r) {
    const k = pick(r, [2, 3]), c = ri(r, 10, 30), h = -ri(r, 2, 6);
    return Object.assign(story('Temperature with height', 'Temperatura con la altura', `On a mountain the temperature is ${c} + ${k}h degrees, where h is how far you go down, in thousands of feet. A negative h means going up. What is the temperature when h = ${n(h)}?`, `En una montaña la temperatura es ${c} + ${k}h grados, donde h es cuánto bajas, en miles de pies. Una h negativa quiere decir subir. ¿Cuál es la temperatura cuando h = ${n(h)}?`, `Evaluate ${c} + ${k}h for h = ${n(h)}`),
      { solution: [`${c} + ${k}(${n(h)})`, `${c} ${M} ${-k * h}`, n(c + k * h)], sample: [`${c} + ${k}(${n(h)})`, `${c} + ${-k * h}`, n(c - k * h)], mistake: 'sign-slip' });
  } },
  { name: 'falling object', level: 3, topic: 'word', word: true, moves: ['substitute', 'power', 'simplify-number'], make(r) {
    const h0 = pick(r, [80, 100, 150, 200]), t = ri(r, 1, 3); if (h0 - 16 * t * t <= 0) return null;
    return Object.assign(story('A dropped ball', 'Una pelota que cae', `A ball dropped from ${h0} feet is at a height of ${h0} ${M} 16t² feet after t seconds. How high is it after ${t} ${plural(t, 'second', 'seconds')}?`, `Una pelota que se suelta desde ${h0} pies está a una altura de ${h0} ${M} 16t² pies después de t segundos. ¿A qué altura está después de ${t} ${plural(t, 'segundo', 'segundos')}?`, `Evaluate ${h0} ${M} 16t² for t = ${t}`),
      { solution: [`${h0} ${M} 16(${t})²`, `${h0} ${M} 16 · ${t * t}`, `${h0} ${M} ${16 * t * t}`, n(h0 - 16 * t * t)], sample: [`${h0} ${M} 16(${t})²`, `${h0} ${M} ${(16 * t)}²`, `${h0} ${M} ${16 * t * 16 * t}`, n(h0 - 16 * t * 16 * t)], mistake: 'order-of-operations' });
  } }
];

const LETTERS = ['x', 'y', 'n', 'a', 'b', 'm', 'k'];
T['found-term-meaning'] = [
  { name: 'copies of x', level: 1, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), k = ri(r, 3, 5);
    return { text: `Simplify ${Array(k).fill(v).join(' + ')}`, solution: [`${k}${v}`], sample: [`${v}${SUP[k] || '⁵'}`], mistake: 'like-terms-exponent' };
  } },
  { name: 'kx plus x', level: 1, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), k = ri(r, 2, 8);
    return { text: `Simplify ${k}${v} + ${v}`, solution: [`${k + 1}${v}`], sample: [`${k}${v}²`], mistake: 'like-terms-exponent' };
  } },
  { name: 'take one away', level: 2, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), k = ri(r, 3, 9), c = ri(r, 1, 9);
    return { text: `Simplify ${k}${v} ${M} ${v} + ${c}`, solution: [`${k - 1}${v} + ${c}`], sample: [`${k}${v} + ${c}`], mistake: 'dropped-variable' };
  } },
  { name: 'all gone', level: 2, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), k = ri(r, 2, 9), c = ri(r, 1, 9);
    return { text: `Simplify ${k}${v} ${M} ${k}${v} + ${c}`, solution: [n(c)], sample: [`${v} + ${c}`], mistake: 'dropped-variable' };
  } },
  { name: 'mixed copies', level: 3, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), a = ri(r, 2, 4), c = ri(r, 2, 9);
    return { text: `Simplify ${a}${v} + ${v} + ${v} + ${c}`, solution: [`${a + 2}${v} + ${c}`], sample: [`${a + 2}${v} + ${c}${v}`, `${a + 2 + c}${v}`], mistake: 'combine-unlike' };
  } },
  { name: 'copies with a number', level: 3, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), c = ri(r, 2, 9), k = ri(r, 3, 4);
    return { text: `Simplify ${Array(k).fill(v).join(' + ')} + ${c}`, solution: [`${k}${v} + ${c}`], sample: [`${k + c}${v}`], mistake: 'combine-unlike' };
  } },
  { name: 'pencil boxes', level: 1, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const k = ri(r, 2, 4), c = ri(r, 1, 6);
    return Object.assign(story('Boxes of pencils', 'Cajas de lápices', `A box holds x pencils. Jo has ${k} boxes and ${c} ${plural(c, 'loose pencil', 'loose pencils')}. Write how many pencils Jo has, as simply as you can.`, `Una caja tiene x lápices. Jo tiene ${k} cajas y ${c} ${plural(c, 'lápiz suelto', 'lápices sueltos')}. Escribe cuántos lápices tiene Jo, lo más simple que puedas.`, `Simplify ${Array(k).fill('x').join(' + ')} + ${c}`),
      { solution: [`${Array(k).fill('x').join(' + ')} + ${c}`, `${k}x + ${c}`], sample: [`${Array(k).fill('x').join(' + ')} + ${c}`, `${k + c}x`], mistake: 'combine-unlike' });
  } },
  { name: 'bags of marbles', level: 2, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 1, 4);
    return Object.assign(story('Bags of marbles', 'Bolsas de canicas', `Each bag holds n marbles. Ana has ${a} bags and her brother gives her ${b} more ${plural(b, 'bag', 'bags')}. How many marbles does she have, in terms of n?`, `Cada bolsa tiene n canicas. Ana tiene ${a} bolsas y su hermano le da ${b} ${plural(b, 'bolsa', 'bolsas')} más. ¿Cuántas canicas tiene, en términos de n?`, `Simplify ${a}n + ${b}n`),
      { solution: [`${a}n + ${b}n`, `${a + b}n`], sample: [`${a}n + ${b}n`, `${a + b}n²`], mistake: 'like-terms-exponent' });
  } },
  { name: 'tickets given away', level: 3, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 3, 6), c = ri(r, 2, 9);
    return Object.assign(story('Tickets given away', 'Boletos regalados', `Sam has ${a} books of t tickets each and ${c} single tickets. He gives one whole book away. How many tickets does he have left, in terms of t?`, `Sam tiene ${a} talonarios de t boletos cada uno y ${c} boletos sueltos. Regala un talonario entero. ¿Cuántos boletos le quedan, en términos de t?`, `Simplify ${a}t + ${c} ${M} t`),
      { solution: [`${a}t + ${c} ${M} t`, `${a - 1}t + ${c}`], sample: [`${a}t + ${c} ${M} t`, `${a}t + ${c - 1}`], mistake: 'combine-unlike' });
  } }
];

T['found-combine-like-terms'] = [
  { name: 'two x terms', level: 1, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), a = ri(r, 2, 7), b = ri(r, 2, 7);
    return { text: `Simplify ${a}${v} + ${b}${v}`, solution: [`${a + b}${v}`], sample: [`${a + b}${v}²`], mistake: 'like-terms-exponent' };
  } },
  { name: 'minus x terms', level: 1, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), a = ri(r, 5, 9), b = ri(r, 1, a - 1);
    return { text: `Simplify ${a}${v} ${M} ${b}${v}`, solution: [`${a - b}${v}`], sample: [n(a - b)], mistake: 'dropped-variable' };
  } },
  { name: 'two kinds', level: 2, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), a = ri(r, 3, 7), c = ri(r, 2, 9), d = ri(r, 1, 6);
    return { text: `Simplify ${a}${v} + ${c} ${M} ${v} + ${d}`, solution: [`${a - 1}${v} + ${c + d}`], sample: [`${a + 1}${v} + ${c + d}`], mistake: 'sign-slip' };
  } },
  { name: 'number first', level: 2, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), c = ri(r, 1, 6), a = ri(r, 2, 5), d = ri(r, c + 1, 12), b = ri(r, 1, 5);
    return { text: `Simplify ${c} + ${a}${v} ${M} ${d} + ${b}${v}`, solution: [`${a + b}${v} ${M} ${d - c}`], sample: [`${a + b}${v} + ${d - c}`], mistake: 'sign-slip' };
  } },
  { name: 'negative result', level: 3, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const v = pick(r, LETTERS), a = ri(r, 2, 5), b = ri(r, a + 1, 9), c = ri(r, 2, 6), d = ri(r, 1, c - 1);
    return { text: `Simplify ${a}${v} ${M} ${c} ${M} ${b}${v} + ${d}`, solution: [`${n(a - b)}${v} ${M} ${c - d}`], sample: [`${b - a}${v} ${M} ${c - d}`], mistake: 'sign-slip' };
  } },
  { name: 'with squares', level: 3, topic: 'expression', moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 6), c = ri(r, 1, a - 1 || 1), d = ri(r, 1, 6); if (a - c <= 0) return null;
    return { text: `Simplify ${a}x² + ${b}x ${M} ${c === 1 ? '' : c}x² + ${d}x`, solution: [`${a - c === 1 ? '' : a - c}x² + ${b + d}x`], sample: [`${a - c + b + d}x²`], mistake: 'combine-unlike' };
  } },
  { name: 'apples', level: 1, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const b = ri(r, 2, 6), k = ri(r, 2, 4);
    return Object.assign(story('Apples over three days', 'Manzanas en tres días', `Sam buys x apples on Monday. He buys ${b} on Tuesday and ${k}x on Wednesday. Write the total as simply as you can.`, `Sam compra x manzanas el lunes, ${b} manzanas el martes y ${k}x manzanas el miércoles. Escribe el total lo más simple que puedas.`, `Simplify x + ${b} + ${k}x`),
      { solution: [`x + ${b} + ${k}x`, `${k + 1}x + ${b}`], sample: [`x + ${b} + ${k}x`, `${k + 1 + b}x`], mistake: 'combine-unlike' });
  } },
  { name: 'two orders', level: 2, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 2, 5), c = ri(r, 2, 9), b = ri(r, 1, 4), d = ri(r, 1, 5);
    return Object.assign(story('Two lunch orders', 'Dos pedidos de almuerzo', `One order costs ${a}s + ${c} dollars and another costs ${b}s + ${d} dollars, where s is the price of a sandwich. Write the total cost as simply as you can.`, `Un pedido cuesta ${a}s + ${c} dólares y otro cuesta ${b}s + ${d} dólares, donde s es el precio de un sándwich. Escribe el costo total lo más simple que puedas.`, `Simplify ${a}s + ${c} + ${b}s + ${d}`),
      { solution: [`${a}s + ${c} + ${b}s + ${d}`, `${a + b}s + ${c + d}`], sample: [`${a}s + ${c} + ${b}s + ${d}`, `${a + b}s + ${c + d}s`, `${a + b + c + d}s`], mistake: 'combine-unlike' });
  } },
  { name: 'spent and earned', level: 3, topic: 'word', word: true, moves: ['combine-like-terms'], make(r) {
    const a = ri(r, 5, 9), b = ri(r, 1, 4), c = ri(r, 2, 9), d = ri(r, 1, 6);
    return Object.assign(story('Earned and spent', 'Ganado y gastado', `Mia earns ${a}h dollars for h hours, spends ${b}h dollars on bus fare, gets ${aAn(c)} $${c} tip and spends $${d} on lunch. Write what she has left as simply as you can.`, `Mia gana ${a}h dólares por h horas, gasta ${b}h dólares en el autobús, recibe $${c} de propina y gasta $${d} en el almuerzo. Escribe lo que le queda lo más simple que puedas.`, `Simplify ${a}h ${M} ${b}h + ${c} ${M} ${d}`),
      { solution: [`${a}h ${M} ${b}h + ${c} ${M} ${d}`, `${a - b}h + ${c - d === 0 ? 0 : c - d}`.replace(/ \+ 0$/, '').replace(/\+ -(\d)/, `${M} $1`)], sample: [`${a}h ${M} ${b}h + ${c} ${M} ${d}`, `${a + b}h + ${c - d}`.replace(/\+ -(\d)/, `${M} $1`)], mistake: 'sign-slip' });
  } }
];

T['found-distribute'] = [
  { name: 'k(x + b)', level: 1, topic: 'expression', moves: ['distribute'], make(r) {
    const k = ri(r, 2, 6), b = ri(r, 2, 9);
    return { text: `Simplify ${k}(x + ${b})`, solution: [`${k}x + ${k * b}`], sample: [`${k}x + ${b}`], mistake: 'distribute-partial' };
  } },
  { name: 'k(ax − b)', level: 2, topic: 'expression', moves: ['distribute'], make(r) {
    const k = ri(r, 2, 5), a = ri(r, 2, 5), b = ri(r, 1, 9);
    return { text: `Simplify ${k}(${a}x ${M} ${b})`, solution: [`${k * a}x ${M} ${k * b}`], sample: [`${k * a}x ${M} ${b}`], mistake: 'distribute-partial' };
  } },
  { name: 'then a number', level: 2, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const k = ri(r, 2, 6), b = ri(r, 1, 6), c = ri(r, 1, 9);
    return { text: `Simplify ${k}(x + ${b}) + ${c}`, solution: [`${k}x + ${k * b} + ${c}`, `${k}x + ${k * b + c}`], sample: [`${k}x + ${b} + ${c}`, `${k}x + ${b + c}`], mistake: 'distribute-partial' };
  } },
  { name: 'then an x term', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const k = ri(r, 2, 6), b = ri(r, 1, 6), c = ri(r, 1, 5);
    return { text: `Simplify ${k}(x + ${b}) + ${c}x`, solution: [`${k}x + ${k * b} + ${c}x`, `${k + c}x + ${k * b}`], sample: [`${k}x + ${b} + ${c}x`, `${k + c}x + ${b}`], mistake: 'distribute-partial' };
  } },
  { name: 'two groups', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const k = ri(r, 2, 4), a = ri(r, 2, 4), b = ri(r, 1, 5), j = ri(r, 2, 4), c = ri(r, 1, 6);
    return { text: `Simplify ${k}(${a}x + ${b}) + ${j}(x + ${c})`, solution: [`${k * a}x + ${k * b} + ${j}x + ${j * c}`, `${k * a + j}x + ${k * b + j * c}`], sample: [`${k * a}x + ${b} + ${j}x + ${j * c}`, `${k * a + j}x + ${b + j * c}`], mistake: 'distribute-partial' };
  } },
  { name: 'bags of marbles', level: 1, topic: 'word', word: true, moves: ['distribute'], make(r) {
    const k = ri(r, 2, 5), b = ri(r, 2, 6);
    return Object.assign(story('Marbles in bags', 'Canicas en bolsas', `Each of ${k} bags holds x red marbles and ${b} blue marbles. How many marbles are there in all, in terms of x?`, `Cada una de ${k} bolsas tiene x canicas rojas y ${b} azules. ¿Cuántas canicas hay en total, en términos de x?`, `Simplify ${k}(x + ${b})`),
      { solution: [`${k}(x + ${b})`, `${k}x + ${k * b}`], sample: [`${k}(x + ${b})`, `${k}x + ${b}`], mistake: 'distribute-partial' });
  } },
  { name: 'tickets and snacks', level: 2, topic: 'word', word: true, moves: ['distribute'], make(r) {
    const k = ri(r, 3, 6), b = ri(r, 2, 5);
    return Object.assign(story('A trip for friends', 'Un paseo con amigos', `${k} friends each pay t dollars for a ticket and $${b} for a snack. Write the total they pay as simply as you can.`, `${k} amigos pagan cada uno t dólares por una entrada y $${b} por un refrigerio. Escribe el total que pagan lo más simple que puedas.`, `Simplify ${k}(t + ${b})`),
      { solution: [`${k}(t + ${b})`, `${k}t + ${k * b}`], sample: [`${k}(t + ${b})`, `${k}t + ${b}`], mistake: 'distribute-partial' });
  } },
  { name: 'garden rows', level: 3, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const k = ri(r, 2, 4), b = ri(r, 2, 6), c = ri(r, 3, 9);
    return Object.assign(story('Rows of plants', 'Filas de plantas', `A garden has ${k} rows with p plants and ${b} flowers each, plus ${c} extra plants by the gate. Write how many plants and flowers there are, in terms of p.`, `Un jardín tiene ${k} filas con p plantas y ${b} flores cada una, más ${c} plantas extra junto a la puerta. Escribe cuántas plantas y flores hay, en términos de p.`, `Simplify ${k}(p + ${b}) + ${c}`),
      { solution: [`${k}(p + ${b}) + ${c}`, `${k}p + ${k * b} + ${c}`, `${k}p + ${k * b + c}`], sample: [`${k}(p + ${b}) + ${c}`, `${k}p + ${b} + ${c}`, `${k}p + ${b + c}`], mistake: 'distribute-partial' });
  } }
];

T['found-distribute-negative'] = [
  { name: '−k(x + b)', level: 1, topic: 'expression', moves: ['distribute'], make(r) {
    const k = ri(r, 2, 6), b = ri(r, 2, 9);
    return { text: `Simplify ${M}${k}(x + ${b})`, solution: [`${M}${k}x ${M} ${k * b}`], sample: [`${M}${k}x + ${k * b}`], mistake: 'distribute-negative' };
  } },
  { name: '−k(ax − b)', level: 2, topic: 'expression', moves: ['distribute'], make(r) {
    const k = ri(r, 2, 5), a = ri(r, 2, 5), b = ri(r, 1, 9);
    return { text: `Simplify ${M}${k}(${a}x ${M} ${b})`, solution: [`${M}${k * a}x + ${k * b}`], sample: [`${M}${k * a}x ${M} ${k * b}`], mistake: 'distribute-negative' };
  } },
  { name: 'minus a group', level: 2, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const c = ri(r, 5, 12), b = ri(r, 1, 9);
    return { text: `Simplify ${c} ${M} (x ${M} ${b})`, solution: [`${c} ${M} x + ${b}`, `${c + b} ${M} x`], sample: [`${c} ${M} x ${M} ${b}`, `${c - b} ${M} x`.replace(/^0 /, '')], mistake: 'distribute-negative' };
  } },
  { name: 'number minus k group', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const c = ri(r, 5, 12), k = ri(r, 2, 4), b = ri(r, 1, 3); if (c - k * b === 0) return null;
    return { text: `Simplify ${c} ${M} ${k}(x + ${b})`, solution: [`${c} ${M} ${k}x ${M} ${k * b}`, `${n(c - k * b)} ${M} ${k}x`], sample: [`${c} ${M} ${k}x + ${k * b}`, `${c + k * b} ${M} ${k}x`], mistake: 'distribute-negative' };
  } },
  { name: 'minus group plus x', level: 3, topic: 'expression', moves: ['distribute', 'combine-like-terms'], make(r) {
    const a = ri(r, 2, 4), b = ri(r, 1, 6), c = ri(r, a + 1, 7);
    return { text: `Simplify ${M}(${a}x ${M} ${b}) + ${c}x`, solution: [`${M}${a}x + ${b} + ${c}x`, `${tm(c - a, 'x')} + ${b}`], sample: [`${M}${a}x ${M} ${b} + ${c}x`, `${tm(c - a, 'x')} ${M} ${b}`], mistake: 'distribute-negative' };
  } },
  { name: 'gift card', level: 1, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const card = pick(r, [25, 30, 40, 50]), k = ri(r, 2, 4), b = ri(r, 1, 3);
    return Object.assign(story('A gift card', 'Una tarjeta de regalo', `${aAn(card, true)} $${card} gift card pays for ${k} songs that cost x + ${b} dollars each. Write what is left on the card as simply as you can.`, `Una tarjeta de regalo de $${card} paga ${k} canciones que cuestan x + ${b} dólares cada una. Escribe lo que queda en la tarjeta lo más simple que puedas.`, `Simplify ${card} ${M} ${k}(x + ${b})`),
      { solution: [`${card} ${M} ${k}(x + ${b})`, `${card} ${M} ${k}x ${M} ${k * b}`, `${card - k * b} ${M} ${k}x`], sample: [`${card} ${M} ${k}(x + ${b})`, `${card} ${M} ${k}x + ${k * b}`, `${card + k * b} ${M} ${k}x`], mistake: 'distribute-negative' });
  } },
  { name: 'cooler', level: 2, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const c = ri(r, 20, 40), b = ri(r, 2, 6);
    return Object.assign(story('Drinks taken out', 'Bebidas que se sacan', `A cooler holds ${c} drinks. A team takes out a pack of d drinks minus the ${b} that were missing from the pack. Write how many drinks are left, in terms of d.`, `Una hielera tiene ${c} bebidas. Un equipo saca un paquete de d bebidas menos las ${b} que faltaban en el paquete. Escribe cuántas bebidas quedan, en términos de d.`, `Simplify ${c} ${M} (d ${M} ${b})`),
      { solution: [`${c} ${M} (d ${M} ${b})`, `${c} ${M} d + ${b}`, `${c + b} ${M} d`], sample: [`${c} ${M} (d ${M} ${b})`, `${c} ${M} d ${M} ${b}`, `${c - b} ${M} d`], mistake: 'distribute-negative' });
  } },
  { name: 'budget', level: 3, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms'], make(r) {
    const c = pick(r, [60, 80, 100]), k = ri(r, 2, 4), b = ri(r, 2, 5);
    return Object.assign(story('A class budget', 'El presupuesto de la clase', `A class has $${c}. It buys ${k} kits that each cost ${b}m ${M} ${b} dollars, where m is the number of members. Write what is left as simply as you can.`, `Una clase tiene $${c}. Compra ${k} kits que cuestan ${b}m ${M} ${b} dólares cada uno, donde m es el número de miembros. Escribe lo que queda lo más simple que puedas.`, `Simplify ${c} ${M} ${k}(${b}m ${M} ${b})`),
      { solution: [`${c} ${M} ${k}(${b}m ${M} ${b})`, `${c} ${M} ${k * b}m + ${k * b}`, `${c + k * b} ${M} ${k * b}m`], sample: [`${c} ${M} ${k}(${b}m ${M} ${b})`, `${c} ${M} ${k * b}m ${M} ${k * b}`, `${c - k * b} ${M} ${k * b}m`], mistake: 'distribute-negative' });
  } }
];

T['found-one-step-equation'] = [
  { name: 'x + a = c', level: 1, topic: 'linear', moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 2, 9), x = ri(r, 2, 12);
    return { text: `Solve x + ${a} = ${a + x}`, solution: [`x = ${x}`], sample: [`x = ${x + 2 * a}`], mistake: 'move-term-sign' };
  } },
  { name: 'ax = c', level: 1, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const a = ri(r, 2, 9), x = ri(r, 2, 9);
    return { text: `Solve ${a}x = ${a * x}`, solution: [`x = ${x}`], sample: [`x = ${a * x - a}`], mistake: 'inverse-operation' };
  } },
  { name: 'x − a = c', level: 2, topic: 'linear', moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 2, 9), x = ri(r, -6, 9); if (!x || x === a) return null; const c = x - a;
    return { text: `Solve x ${M} ${a} = ${n(c)}`, solution: [`x = ${n(x)}`], sample: [`x = ${n(c - a)}`], mistake: 'move-term-sign' };
  } },
  { name: 'x/a = c', level: 2, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), c = ri(r, 2, 9);
    return { text: `Solve x/${a} = ${c}`, solution: [`x = ${a * c}`], sample: [`x = ${fr(c, a)}`], mistake: 'inverse-operation' };
  } },
  { name: 'negative coefficient', level: 3, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const a = -ri(r, 2, 8), x = ri(r, 2, 9); if (x === 1) return null;
    return { text: `Solve ${n(a)}x = ${n(a * x)}`, solution: [`x = ${x}`], sample: [`x = ${n(-x)}`], mistake: 'sign-slip' };
  } },
  { name: 'number on the left', level: 3, topic: 'linear', moves: ['undo-add-sub', 'rewrite-form'], make(r) {
    const a = ri(r, 2, 9), x = ri(r, 10, 25), c = x - a;
    return { text: `Solve ${c} = x ${M} ${a}`, solution: [`${x} = x`, `x = ${x}`], sample: [`${c - a} = x`, `x = ${c - a}`], mistake: 'move-term-sign' };
  } },
  { name: 'stickers', level: 1, topic: 'word', word: true, moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 3, 9), left = ri(r, 8, 25);
    return Object.assign(story('Stickers given away', 'Calcomanías regaladas', `Mia had s stickers. She gave away ${a} and has ${left} left. How many did she start with?`, `Mia tenía s calcomanías. Regaló ${a} y le quedan ${left}. ¿Con cuántas empezó?`, `Solve s ${M} ${a} = ${left}`),
      { solution: [`s ${M} ${a} = ${left}`, `s = ${left + a}`], sample: [`s ${M} ${a} = ${left}`, `s = ${left - a}`], mistake: 'move-term-sign' });
  } },
  { name: 'split a bill', level: 2, topic: 'word', word: true, moves: ['undo-mult-div'], make(r) {
    const k = ri(r, 2, 6), each = ri(r, 5, 15);
    return Object.assign(story('An even split', 'Una cuenta repartida', `${k} friends split a bill of b dollars evenly and each pays $${each}. What was the bill?`, `${k} amigos se reparten una cuenta de b dólares en partes iguales y cada uno paga $${each}. ¿De cuánto era la cuenta?`, `Solve b/${k} = ${each}`),
      { solution: [`b/${k} = ${each}`, `b = ${k * each}`], sample: [`b/${k} = ${each}`, `b = ${fr(each, k)}`], mistake: 'inverse-operation' });
  } },
  { name: 'packs of pens', level: 3, topic: 'word', word: true, moves: ['undo-mult-div'], make(r) {
    const k = ri(r, 3, 8), p = ri(r, 4, 12);
    return Object.assign(story('Pens in packs', 'Bolígrafos en paquetes', `A teacher buys ${k} packs of pens, p pens in each pack, and gets ${k * p} pens in all. How many pens are in a pack?`, `Una maestra compra ${k} paquetes de bolígrafos. Cada paquete trae p bolígrafos, y en total son ${k * p}. ¿Cuántos bolígrafos hay en un paquete?`, `Solve ${k}p = ${k * p}`),
      { solution: [`${k}p = ${k * p}`, `p = ${p}`], sample: [`${k}p = ${k * p}`, `p = ${k * p - k}`], mistake: 'inverse-operation' });
  } }
];

T['found-unit-rate'] = [
  { name: 'whole quotient', level: 1, topic: 'number', moves: ['unit-rate'], make(r) {
    const k = ri(r, 2, 6), q = ri(r, 8, 40); if (q % 5) return null;
    return { text: `Simplify ${k * q}/${k}`, solution: [n(q)], sample: [n(k * q * k)], mistake: 'arithmetic' };
  } },
  { name: 'decimal quotient', level: 2, topic: 'number', moves: ['unit-rate'], make(r) {
    const k = ri(r, 2, 5), q = pick(r, [1.5, 2.5, 3.5, 4.5, 0.75]); const tot = Math.round(k * q * 100) / 100;
    return { text: `Simplify ${dec(tot)}/${k}`, solution: [dec(q)], sample: [dec(tot * k)], mistake: 'arithmetic' };
  } },
  { name: 'fraction of a unit', level: 3, topic: 'number', moves: ['rewrite-form', 'multiply-signed'], make(r) {
    const a = ri(r, 1, 5), b = pick(r, [2, 3, 4]), d = pick(r, [2, 3]); if (gcd(a, b) !== 1 || b % d === 0) return null;
    return { text: `Simplify (${a}/${b}) ÷ (1/${d})`, solution: [`(${a}/${b}) · ${d}`, fr(a * d, b)], sample: [fr(a, b * d)], mistake: 'fraction-divide-flip' };
  } },
  { name: 'miles per hour', level: 1, topic: 'word', word: true, moves: ['unit-rate'], make(r) {
    const h = ri(r, 2, 6), v = pick(r, [30, 40, 45, 50, 55, 60, 65]);
    return Object.assign(story('Miles per hour', 'Millas por hora', `A car goes ${h * v} miles in ${h} hours at a steady speed. How many miles does it go in one hour?`, `Un auto recorre ${h * v} millas en ${h} horas a velocidad constante. ¿Cuántas millas recorre en una hora?`, `Simplify ${h * v}/${h}`),
      { solution: [`${h * v}/${h}`, n(v)], sample: [`${h * v}/${h}`, n(h * v * h)], mistake: 'arithmetic' });
  } },
  { name: 'cost per item', level: 2, topic: 'word', word: true, moves: ['unit-rate'], make(r) {
    const k = ri(r, 2, 6), p = pick(r, [1.5, 2.25, 2.5, 3.5, 4.25]); const tot = Math.round(k * p * 100) / 100;
    return Object.assign(story('Price of one', 'Precio de uno', `${k} notebooks cost $${cash(tot)} in all. What does one notebook cost?`, `${k} cuadernos cuestan $${cash(tot)} en total. ¿Cuánto cuesta un cuaderno?`, `Simplify ${dec(tot)}/${k}`),
      { solution: [`${dec(tot)}/${k}`, dec(p)], sample: [`${dec(tot)}/${k}`, dec(tot * k)], mistake: 'arithmetic' });
  } },
  { name: 'words per minute', level: 2, topic: 'word', word: true, moves: ['unit-rate'], make(r) {
    const m = ri(r, 3, 8), w = pick(r, [25, 30, 35, 40, 45]);
    return Object.assign(story('Typing speed', 'Velocidad al teclear', `Leo types ${m * w} words in ${m} minutes. How many words per minute is that?`, `Leo escribe ${m * w} palabras en ${m} minutos. ¿Cuántas palabras por minuto son?`, `Simplify ${m * w}/${m}`),
      { solution: [`${m * w}/${m}`, n(w)], sample: [`${m * w}/${m}`, n(m * w - m)], mistake: 'arithmetic' });
  } },
  { name: 'per full batch', level: 3, topic: 'word', word: true, moves: ['rewrite-form', 'multiply-signed'], make(r) {
    const a = ri(r, 1, 3), b = pick(r, [2, 4]), d = pick(r, [2, 3]); if (gcd(a, b) !== 1) return null;
    return Object.assign(story('A whole batch', 'Una tanda completa', `A recipe uses ${a}/${b} cup of sugar for 1/${d} of a batch. How much sugar does a whole batch use?`, `Una receta usa ${a}/${b} de taza de azúcar para 1/${d} de tanda. ¿Cuánta azúcar usa una tanda completa?`, `Simplify (${a}/${b}) ÷ (1/${d})`),
      { solution: [`(${a}/${b}) ÷ (1/${d})`, `(${a}/${b}) · ${d}`, fr(a * d, b)], sample: [`(${a}/${b}) ÷ (1/${d})`, fr(a, b * d)], mistake: 'fraction-divide-flip' });
  } }
];

T['found-percent-of'] = [
  { name: 'percent of', level: 1, topic: 'number', moves: ['percent-decimal'], make(r) {
    const p = pick(r, [10, 20, 25, 30, 40, 50, 60, 75]), w = pick(r, [20, 40, 60, 80, 120, 200]);
    return { text: `Simplify ${dec(p / 100)} · ${w}`, solution: [dec(p * w / 100)], sample: [dec(p * w / 10)], mistake: 'arithmetic' };
  } },
  { name: 'odd percent', level: 2, topic: 'number', moves: ['percent-decimal'], make(r) {
    const p = pick(r, [15, 35, 45, 65, 85]), w = pick(r, [20, 40, 60, 80]);
    return { text: `Simplify ${dec(p / 100)} · ${w}`, solution: [dec(p * w / 100)], sample: [dec(w / (p / 100))], mistake: 'inverse-operation' };
  } },
  { name: 'the whole from a part', level: 3, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const p = pick(r, [10, 20, 25, 40, 50]), w = pick(r, [40, 60, 80, 120, 150]); const part = p * w / 100;
    return { text: `Solve ${dec(p / 100)}x = ${dec(part)}`, solution: [`x = ${w}`], sample: [`x = ${dec(part * p / 100)}`], mistake: 'inverse-operation' };
  } },
  { name: 'discount', level: 1, topic: 'word', word: true, moves: ['percent-decimal'], make(r) {
    const p = pick(r, [10, 20, 25, 30, 50]), w = pick(r, [20, 40, 60, 80]);
    return Object.assign(story('A discount', 'Un descuento', `${aAn(w, true)} $${w} game is ${p}% off. How many dollars is the discount?`, `Un juego de $${w} tiene ${p}% de descuento. ¿De cuántos dólares es el descuento?`, `Simplify ${dec(p / 100)} · ${w}`),
      { solution: [`${dec(p / 100)} · ${w}`, dec(p * w / 100)], sample: [`${dec(p / 100)} · ${w}`, dec(p * w / 10)], mistake: 'arithmetic' });
  } },
  { name: 'tip', level: 2, topic: 'word', word: true, moves: ['percent-decimal'], make(r) {
    const p = pick(r, [15, 20]), w = pick(r, [20, 30, 40, 50, 60]);
    return Object.assign(story('Leaving a tip', 'Dejar propina', `A meal costs $${w}. Ana leaves a ${p}% tip. How much is the tip?`, `Una comida cuesta $${w}. Ana deja ${p}% de propina. ¿De cuánto es la propina?`, `Simplify ${dec(p / 100)} · ${w}`),
      { solution: [`${dec(p / 100)} · ${w}`, dec(p * w / 100)], sample: [`${dec(p / 100)} · ${w}`, dec(w / (p / 100))], mistake: 'inverse-operation' });
  } },
  { name: 'class size', level: 3, topic: 'word', word: true, moves: ['undo-mult-div'], make(r) {
    const p = pick(r, [20, 25, 40, 50]), w = pick(r, [20, 24, 30, 40]); const part = p * w / 100; if (part !== Math.round(part)) return null;
    return Object.assign(story('Riding the bus', 'En autobús', `${part} students ride the bus, and that is ${p}% of the class. Let x be the class size. How many students are in the class?`, `${part} estudiantes van en autobús, y eso es el ${p}% de la clase. Sea x el tamaño de la clase. ¿Cuántos estudiantes hay en la clase?`, `Solve ${dec(p / 100)}x = ${part}`),
      { solution: [`${dec(p / 100)}x = ${part}`, `x = ${w}`], sample: [`${dec(p / 100)}x = ${part}`, `x = ${dec(part * p / 100)}`], mistake: 'inverse-operation' });
  } }
];

T['found-percent-change'] = [
  { name: 'increase', level: 1, topic: 'number', moves: ['percent-decimal'], make(r) {
    const p = pick(r, [10, 20, 25, 50]), w = pick(r, [20, 40, 60, 80]);
    return { text: `Simplify ${w} · ${dec(1 + p / 100)}`, solution: [dec(w * (1 + p / 100))], sample: [dec(w * p / 100)], mistake: 'growth-factor-rate' };
  } },
  { name: 'decrease', level: 2, topic: 'number', moves: ['percent-decimal'], make(r) {
    const p = pick(r, [10, 20, 25, 30, 40]), w = pick(r, [20, 40, 50, 60, 80]);
    return { text: `Simplify ${w} · ${dec(1 - p / 100)}`, solution: [dec(w * (1 - p / 100))], sample: [dec(w * p / 100)], mistake: 'growth-factor-rate' };
  } },
  { name: 'two years', level: 3, topic: 'number', moves: ['percent-decimal', 'simplify-number'], make(r) {
    const p = pick(r, [5, 10, 20]), w = pick(r, [100, 200, 500]); const f = 1 + p / 100, y1 = w * f, y2 = Math.round(y1 * f * 100) / 100;
    return { text: `Simplify ${w} · ${dec(f)} · ${dec(f)}`, solution: [`${dec(y1)} · ${dec(f)}`, dec(y2)], sample: [`${dec(y1)} · ${dec(f)}`, dec(w * (1 + 2 * p / 100))], mistake: 'arithmetic' };
  } },
  { name: 'price goes up', level: 1, topic: 'word', word: true, moves: ['percent-decimal'], make(r) {
    const p = pick(r, [10, 20, 25, 50]), w = pick(r, [20, 40, 60, 80]);
    return Object.assign(story('A price goes up', 'Un precio que sube', `${aAn(w, true)} $${w} jacket goes up ${p}% in price. What is the new price?`, `Una chaqueta de $${w} sube ${p}% de precio. ¿Cuál es el precio nuevo?`, `Simplify ${w} · ${dec(1 + p / 100)}`),
      { solution: [`${w} · ${dec(1 + p / 100)}`, dec(w * (1 + p / 100))], sample: [`${w} · ${dec(1 + p / 100)}`, dec(w * p / 100)], mistake: 'growth-factor-rate' });
  } },
  { name: 'sale', level: 2, topic: 'word', word: true, moves: ['percent-decimal'], make(r) {
    const p = pick(r, [10, 20, 25, 30, 40]), w = pick(r, [20, 40, 50, 60, 80]);
    return Object.assign(story('A sale price', 'Un precio de oferta', `A $${w} pair of shoes is ${p}% off. What is the sale price?`, `Un par de zapatos de $${w} tiene ${p}% de descuento. ¿Cuál es el precio de oferta?`, `Simplify ${w} · ${dec(1 - p / 100)}`),
      { solution: [`${w} · ${dec(1 - p / 100)}`, dec(w * (1 - p / 100))], sample: [`${w} · ${dec(1 - p / 100)}`, dec(w * p / 100)], mistake: 'growth-factor-rate' });
  } },
  { name: 'savings grow', level: 3, topic: 'word', word: true, moves: ['percent-decimal', 'simplify-number'], make(r) {
    const p = pick(r, [5, 10]), w = pick(r, [100, 200, 400]); const f = 1 + p / 100, y1 = w * f, y2 = Math.round(y1 * f * 100) / 100;
    return Object.assign(story('Two years of growth', 'Dos años de crecimiento', `$${w} in an account grows ${p}% each year. How much is in the account after 2 years?`, `$${w} en una cuenta crecen ${p}% cada año. ¿Cuánto hay en la cuenta después de 2 años?`, `Simplify ${w} · ${dec(f)} · ${dec(f)}`),
      { solution: [`${w} · ${dec(f)} · ${dec(f)}`, `${dec(y1)} · ${dec(f)}`, dec(y2)], sample: [`${w} · ${dec(f)} · ${dec(f)}`, `${dec(y1)} · ${dec(f)}`, dec(w * (1 + 2 * p / 100))], mistake: 'arithmetic' });
  } }
];


// ======================================================================= linear equations
// a two-step equation ax + b = c with a whole answer x0; its two solution lines and the samples for the common slips
function twoStep(r, opts) {
  opts = opts || {};
  const a = opts.a || nz(r, 2, 9), x0 = opts.x0 || ri(r, 2, 9) * (opts.negAnswer ? -1 : 1), b = opts.b != null ? opts.b : nz(r, -9, 9), c = a * x0 + b;
  return { a, b, c, x0, text: `Solve ${lin(a, b, 'x')} = ${n(c)}`, solution: [`${tm(a, 'x')} = ${n(c - b)}`, `x = ${n(x0)}`] };
}
const SLIPS = {
  'move-term-sign': (e) => [`${tm(e.a, 'x')} = ${n(e.c + e.b)}`, `x = ${fr(e.c + e.b, e.a)}`],
  'inverse-operation': (e) => [`${tm(e.a, 'x')} = ${n(e.c - e.b)}`, `x = ${n(e.c - e.b - e.a)}`],
  'divide-one-term': (e) => [`x ${e.b >= 0 ? '+ ' + e.b : M + ' ' + (-e.b)} = ${fr(e.c, e.a)}`],
  'one-side-only': (e) => [`${tm(e.a, 'x')} = ${n(e.c)}`, `x = ${fr(e.c, e.a)}`],
  'sign-slip': (e) => [`${tm(e.a, 'x')} = ${n(e.c - e.b)}`, `x = ${n(-e.x0)}`]
};
T['lin-two-step'] = [
  { name: 'ax + b = c', level: 1, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const e = twoStep(r, { b: ri(r, 1, 9) }), m = pick(r, ['move-term-sign', 'inverse-operation']); if (e.a < 0) return null;
    return { text: e.text, solution: e.solution, sample: SLIPS[m](e), mistake: m };
  } },
  { name: 'ax − b = c', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const e = twoStep(r, { b: -ri(r, 1, 9) }), m = pick(r, ['move-term-sign', 'divide-one-term', 'one-side-only']); if (e.a < 0) return null;
    return { text: e.text, solution: e.solution, sample: SLIPS[m](e), mistake: m };
  } },
  { name: 'c = ax + b', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 8), x0 = ri(r, 2, 9), b = nz(r, -9, 9), c = a * x0 + b;
    return { text: `Solve ${n(c)} = ${lin(a, b, 'x')}`, solution: [`${n(c - b)} = ${a}x`, `x = ${x0}`], sample: [`${n(c + b)} = ${a}x`, `x = ${fr(c + b, a)}`], mistake: 'move-term-sign' };
  } },
  { name: 'b − ax = c', level: 3, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), x0 = pick(r, [-5, -4, -3, -2, 2, 3, 4]), b = ri(r, 2, 15), c = b - a * x0;
    return { text: `Solve ${linR(b, -a, 'x')} = ${n(c)}`, solution: [`${M}${a}x = ${n(c - b)}`, `x = ${n(x0)}`], sample: [`${M}${a}x = ${n(c - b)}`, `x = ${n(-x0)}`], mistake: 'sign-slip' };
  } },
  { name: 'negative answer', level: 3, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const e = twoStep(r, { negAnswer: true, b: ri(r, 1, 9) }), m = pick(r, ['move-term-sign', 'inverse-operation']); if (e.a < 0) return null;
    return { text: e.text, solution: e.solution, sample: SLIPS[m](e), mistake: m };
  } },
  { name: 'gym', level: 1, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [10, 15, 20, 25]), k = ri(r, 5, 12), m = ri(r, 3, 9), tot = f + k * m;
    return Object.assign(story('A gym membership', 'Una membresía de gimnasio', `A gym charges $${f} to join and $${k} a month. Let m be the number of months. After how many months has Sam paid $${tot}?`, `Un gimnasio cobra $${f} por inscribirse y $${k} al mes. Sea m el número de meses. ¿Después de cuántos meses ha pagado Sam $${tot}?`, `Solve ${f} + ${k}m = ${tot}`),
      { solution: [`${f} + ${k}m = ${tot}`, `${k}m = ${tot - f}`, `m = ${m}`], sample: [`${f} + ${k}m = ${tot}`, `${k}m = ${tot + f}`, `m = ${fr(tot + f, k)}`], mistake: 'move-term-sign' });
  } },
  { name: 'taxi ride', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const f = ri(r, 2, 5), k = ri(r, 2, 4), d = ri(r, 4, 12), tot = f + k * d;
    return Object.assign(story('A taxi ride', 'Un viaje en taxi', `A taxi costs $${f} plus $${k} per mile. Let d be the miles. How many miles is a $${tot} ride?`, `Un taxi cuesta $${f} más $${k} por milla. Sea d el número de millas. ¿Cuántas millas tiene un viaje de $${tot}?`, `Solve ${f} + ${k}d = ${tot}`),
      { solution: [`${f} + ${k}d = ${tot}`, `${k}d = ${tot - f}`, `d = ${d}`], sample: [`${f} + ${k}d = ${tot}`, `d = ${tot - f - k}`], mistake: 'inverse-operation' });
  } },
  { name: 'phone battery', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const start = pick(r, [80, 90, 100]), k = ri(r, 5, 12), h = ri(r, 3, 7), left = start - k * h; if (left <= 0) return null;
    return Object.assign(story('Phone battery', 'Batería del teléfono', `A phone starts at ${start}% battery and loses ${k}% each hour. Let h be the hours. After how many hours is it at ${left}%?`, `Un teléfono empieza con ${start}% de batería y pierde ${k}% cada hora. Sea h el número de horas. ¿Después de cuántas horas está en ${left}%?`, `Solve ${start} ${M} ${k}h = ${left}`),
      { solution: [`${start} ${M} ${k}h = ${left}`, `${M}${k}h = ${n(left - start)}`, `h = ${h}`], sample: [`${start} ${M} ${k}h = ${left}`, `${M}${k}h = ${n(left - start)}`, `h = ${n(-h)}`], mistake: 'sign-slip' });
  } }
];

T['lin-combine-first'] = [
  { name: 'ax + bx = c', level: 1, topic: 'linear', moves: ['combine-like-terms', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 1, 5), x0 = ri(r, 2, 9), c = (a + b) * x0;
    return { text: `Solve ${a}x + ${b}x = ${c}`, solution: [`${a + b}x = ${c}`, `x = ${x0}`], sample: [`${a + b}x² = ${c}`], mistake: 'like-terms-exponent' };
  } },
  { name: 'ax + d − bx = c', level: 2, topic: 'linear', moves: ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 4, 9), b = ri(r, 1, a - 2), d = ri(r, 1, 9), x0 = ri(r, 2, 8), k = a - b, c = k * x0 + d;
    return { text: `Solve ${a}x + ${d} ${M} ${b}x = ${c}`, solution: [`${tm(k, 'x')} + ${d} = ${c}`, `${tm(k, 'x')} = ${c - d}`, `x = ${x0}`], sample: [`${a + b}x + ${d} = ${c}`, `${a + b}x = ${c - d}`, `x = ${fr(c - d, a + b)}`], mistake: 'sign-slip' };
  } },
  { name: 'c = ax + d + bx', level: 2, topic: 'linear', moves: ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 1, 4), d = ri(r, 1, 9), x0 = ri(r, 2, 7), c = (a + b) * x0 + d;
    return { text: `Solve ${c} = ${a}x + ${d} + ${b}x`, solution: [`${c} = ${a + b}x + ${d}`, `${c - d} = ${a + b}x`, `x = ${x0}`], sample: [`${c} = ${a + b + d}x`, `x = ${fr(c, a + b + d)}`], mistake: 'combine-unlike' };
  } },
  { name: 'numbers both ends', level: 3, topic: 'linear', moves: ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), d1 = ri(r, 2, 9), d2 = ri(r, 1, 9), x0 = ri(r, 2, 8), c = a * x0 + d1 + d2;
    return { text: `Solve ${d1} + ${a}x + ${d2} = ${c}`, solution: [`${a}x + ${d1 + d2} = ${c}`, `${a}x = ${c - d1 - d2}`, `x = ${x0}`], sample: [`${a}x + ${d1 + d2} = ${c}`, `${a}x = ${c - d1 - d2}`, `x = ${c - d1 - d2 - a}`], mistake: 'inverse-operation' };
  } },
  { name: 'both sides, combine first', level: 3, topic: 'linear', moves: ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const d1 = ri(r, 2, 9), a = ri(r, 1, 3), d2 = ri(r, 1, 6), b = ri(r, a + 2, 8), x0 = ri(r, 2, 6), k = a + b, c = k * x0 - d1 - d2;
    if (c <= 0) return null;
    return { text: `Solve ${d1} ${M} ${a}x + ${d2} = ${b}x ${M} ${c}`, solution: [`${d1 + d2} ${M} ${tm(a, 'x')} = ${b}x ${M} ${c}`, `${d1 + d2} = ${k}x ${M} ${c}`, `${d1 + d2 + c} = ${k}x`, `x = ${x0}`], sample: [`${d1 + d2} ${M} ${tm(a, 'x')} = ${b}x ${M} ${c}`, `${d1 + d2} = ${b - a}x ${M} ${c}`], mistake: 'move-term-sign' };
  } },
  { name: 'three friends', level: 1, topic: 'word', word: true, moves: ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 3), e = ri(r, 2, 9), x0 = ri(r, 3, 12), tot = (2 + k) * x0 + e;
    return Object.assign(story('Three friends share', 'Tres amigos comparten', `Al has n stickers, Bo has ${k}n and Cy has ${e} more than Al. Together they have ${tot}. How many does Al have?`, `Al tiene n calcomanías, Bo tiene ${k}n y Cy tiene ${e} más que Al. Juntos tienen ${tot}. ¿Cuántas tiene Al?`, `Solve n + ${k}n + n + ${e} = ${tot}`),
      { solution: [`n + ${k}n + n + ${e} = ${tot}`, `${2 + k}n + ${e} = ${tot}`, `${2 + k}n = ${tot - e}`, `n = ${x0}`], sample: [`n + ${k}n + n + ${e} = ${tot}`, `${2 + k + e}n = ${tot}`], mistake: 'combine-unlike' });
  } },
  { name: 'two shifts', level: 2, topic: 'word', word: true, moves: ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 3, 6), b = ri(r, 2, 5), tip = ri(r, 5, 20), h = ri(r, 2, 6), tot = (a + b) * h + tip;
    return Object.assign(story('Two shifts', 'Dos turnos', `Mia works h hours at $${a} an hour and the same h hours at $${b} an hour, plus a $${tip} tip. She earns $${tot}. How many hours is h?`, `Mia trabaja h horas a $${a} la hora y las mismas h horas a $${b} la hora, más una propina de $${tip}. Gana $${tot}. ¿Cuántas horas es h?`, `Solve ${a}h + ${b}h + ${tip} = ${tot}`),
      { solution: [`${a}h + ${b}h + ${tip} = ${tot}`, `${a + b}h + ${tip} = ${tot}`, `${a + b}h = ${tot - tip}`, `h = ${h}`], sample: [`${a}h + ${b}h + ${tip} = ${tot}`, `${a + b}h + ${tip} = ${tot}`, `${a + b}h = ${tot + tip}`, `h = ${fr(tot + tip, a + b)}`], mistake: 'move-term-sign' });
  } },
  { name: 'garden fence', level: 3, topic: 'word', word: true, moves: ['combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 6), w = ri(r, 3, 9), P = 2 * w + 2 * (w + k);
    return Object.assign(story('A garden fence', 'La cerca de un jardín', `A garden is w meters wide and ${k} meters longer than it is wide. Its perimeter is ${P} meters. Find w.`, `Un jardín mide w metros de ancho y ${k} metros más de largo que de ancho. Su perímetro es de ${P} metros. Halla w.`, `Solve w + w + ${k} + w + w + ${k} = ${P}`),
      { solution: [`w + w + ${k} + w + w + ${k} = ${P}`, `4w + ${2 * k} = ${P}`, `4w = ${P - 2 * k}`, `w = ${w}`], sample: [`w + w + ${k} + w + w + ${k} = ${P}`, `${4 + 2 * k}w = ${P}`], mistake: 'combine-unlike' });
  } }
];

T['lin-distribute'] = [
  { name: 'k(x + b) = c', level: 1, topic: 'linear', moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 6), b = ri(r, 1, 6), x0 = ri(r, 2, 8), c = k * (x0 + b);
    return { text: `Solve ${k}(x + ${b}) = ${c}`, solution: [`${k}x + ${k * b} = ${c}`, `${k}x = ${c - k * b}`, `x = ${x0}`], sample: [`${k}x + ${b} = ${c}`, `${k}x = ${c - b}`, `x = ${fr(c - b, k)}`], mistake: 'distribute-partial' };
  } },
  { name: 'k(ax − b) = c', level: 2, topic: 'linear', moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 4), a = ri(r, 2, 4), b = ri(r, 1, 6), x0 = ri(r, 2, 7), c = k * (a * x0 - b);
    return { text: `Solve ${k}(${a}x ${M} ${b}) = ${n(c)}`, solution: [`${k * a}x ${M} ${k * b} = ${n(c)}`, `${k * a}x = ${n(c + k * b)}`, `x = ${x0}`], sample: [`${k * a}x ${M} ${k * b} = ${n(c)}`, `${k * a}x = ${n(c - k * b)}`, `x = ${fr(c - k * b, k * a)}`], mistake: 'move-term-sign' };
  } },
  { name: 'k(x − b) = ax + c', level: 2, topic: 'linear', moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 3, 6), a = ri(r, 1, k - 1), b = ri(r, 1, 5), x0 = ri(r, 2, 8), c = k * (x0 - b) - a * x0, d = k - a;
    return { text: `Solve ${k}(x ${M} ${b}) = ${lin(a, c, 'x')}`, solution: [`${k}x ${M} ${k * b} = ${lin(a, c, 'x')}`, `${tm(d, 'x')} ${M} ${k * b} = ${n(c)}`, `${tm(d, 'x')} = ${n(c + k * b)}`, `x = ${x0}`], sample: [`${k}x ${M} ${b} = ${lin(a, c, 'x')}`], mistake: 'distribute-partial' };
  } },
  { name: 'd − k(x + b) = c', level: 3, topic: 'linear', moves: ['distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const d = ri(r, 5, 12), k = ri(r, 2, 4), b = ri(r, 1, 4), x0 = pick(r, [-4, -3, -2, 2, 3]), c = d - k * (x0 + b); if (d - k * b === 0) return null;
    return { text: `Solve ${d} ${M} ${k}(x + ${b}) = ${n(c)}`, solution: [`${d} ${M} ${k}x ${M} ${k * b} = ${n(c)}`, `${n(d - k * b)} ${M} ${k}x = ${n(c)}`, `${M}${k}x = ${n(c - d + k * b)}`, `x = ${n(x0)}`], sample: [`${d} ${M} ${k}x + ${k * b} = ${n(c)}`, `${d + k * b} ${M} ${k}x = ${n(c)}`], mistake: 'distribute-negative' };
  } },
  { name: 'two groups', level: 3, topic: 'linear', moves: ['distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 4), b = ri(r, 1, 5), j = ri(r, 1, 3), e = ri(r, 1, 5), x0 = ri(r, 2, 6), c = k * (x0 + b) + j * (x0 - e);
    return { text: `Solve ${k}(x + ${b}) + ${j === 1 ? '' : j}(x ${M} ${e}) = ${c}`, solution: [`${k}x + ${k * b} + ${tm(j, 'x')} ${M} ${j * e} = ${c}`, `${k + j}x + ${n(k * b - j * e)} = ${c}`.replace(/\+ -(\d+)/, `${M} $1`), `${k + j}x = ${c - k * b + j * e}`, `x = ${x0}`], sample: [`${k}x + ${k * b} + ${tm(j, 'x')} + ${j * e} = ${c}`], mistake: 'distribute-negative' };
  } },
  { name: 'tickets and snacks', level: 1, topic: 'word', word: true, moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 5), b = ri(r, 1, 4), t = ri(r, 4, 12), tot = k * (t + b);
    return Object.assign(story('Tickets and snacks', 'Entradas y refrigerios', `Each of ${k} friends buys a ticket for t dollars and a $${b} snack. They spend $${tot} in all. What does a ticket cost?`, `Cada uno de ${k} amigos compra una entrada de t dólares y un refrigerio de $${b}. Gastan $${tot} en total. ¿Cuánto cuesta una entrada?`, `Solve ${k}(t + ${b}) = ${tot}`),
      { solution: [`${k}(t + ${b}) = ${tot}`, `${k}t + ${k * b} = ${tot}`, `${k}t = ${tot - k * b}`, `t = ${t}`], sample: [`${k}(t + ${b}) = ${tot}`, `${k}t + ${b} = ${tot}`, `${k}t = ${tot - b}`, `t = ${fr(tot - b, k)}`], mistake: 'distribute-partial' });
  } },
  { name: 'rectangle perimeter', level: 2, topic: 'word', word: true, moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 6), w = ri(r, 3, 10), P = 2 * (w + w + k);
    return Object.assign(story('Perimeter of a rectangle', 'Perímetro de un rectángulo', `A rectangle is w inches wide. It is ${k} inches longer than it is wide. Its perimeter is ${P} inches. Find w.`, `Un rectángulo mide w pulgadas de ancho. Su largo es ${k} pulgadas más que el ancho. Su perímetro es de ${P} pulgadas. Halla w.`, `Solve 2(w + w + ${k}) = ${P}`),
      { solution: [`2(w + w + ${k}) = ${P}`, `2(2w + ${k}) = ${P}`, `4w + ${2 * k} = ${P}`, `4w = ${P - 2 * k}`, `w = ${w}`], sample: [`2(w + w + ${k}) = ${P}`, `2(2w + ${k}) = ${P}`, `4w + ${k} = ${P}`, `4w = ${P - k}`, `w = ${fr(P - k, 4)}`], mistake: 'distribute-partial' });
  } },
  { name: 'refund', level: 3, topic: 'word', word: true, moves: ['distribute', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const d = pick(r, [40, 50, 60]), k = ri(r, 2, 4), b = ri(r, 1, 3), p = ri(r, 4, 9), left = d - k * (p + b); if (left <= 0) return null;
    return Object.assign(story('Money left', 'Dinero que queda', `Jo has $${d} and buys ${k} books that each cost p dollars plus $${b} tax. She has $${left} left. What is p?`, `Jo tiene $${d} y compra ${k} libros que cuestan p dólares más $${b} de impuesto cada uno. Le quedan $${left}. ¿Cuánto es p?`, `Solve ${d} ${M} ${k}(p + ${b}) = ${left}`),
      { solution: [`${d} ${M} ${k}(p + ${b}) = ${left}`, `${d} ${M} ${k}p ${M} ${k * b} = ${left}`, `${d - k * b} ${M} ${k}p = ${left}`, `${M}${k}p = ${n(left - d + k * b)}`, `p = ${p}`], sample: [`${d} ${M} ${k}(p + ${b}) = ${left}`, `${d} ${M} ${k}p + ${k * b} = ${left}`], mistake: 'distribute-negative' });
  } }
];

T['lin-vars-both-sides'] = [
  { name: 'ax = bx + c', level: 1, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const b = ri(r, 1, 5), a = ri(r, b + 2, 9), x0 = ri(r, 2, 8), c = (a - b) * x0;
    return { text: `Solve ${a}x = ${b}x + ${c}`, solution: [`${a - b}x = ${c}`, `x = ${x0}`], sample: [`${a + b}x = ${c}`, `x = ${fr(c, a + b)}`], mistake: 'move-term-sign' };
  } },
  { name: 'ax + b = cx + d', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const c = ri(r, 1, 4), a = ri(r, c + 1, 8), b = ri(r, 1, 9), x0 = ri(r, 2, 8), d = (a - c) * x0 + b, k = a - c;
    return { text: `Solve ${a}x + ${b} = ${lin(c, d, 'x')}`, solution: seq([`${tm(k, 'x')} + ${b} = ${d}`, `${tm(k, 'x')} = ${d - b}`, `x = ${x0}`]), sample: seq([`${tm(k, 'x')} + ${b} = ${d}`, `${tm(k, 'x')} = ${d + b}`, `x = ${fr(d + b, k)}`]), mistake: 'move-term-sign' };
  } },
  { name: 'ax − b = d − cx', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), c = ri(r, 1, 4), b = ri(r, 1, 9), x0 = ri(r, 2, 7), d = (a + c) * x0 - b;
    return { text: `Solve ${a}x ${M} ${b} = ${linR(d, -c, 'x')}`, solution: [`${a + c}x ${M} ${b} = ${n(d)}`, `${a + c}x = ${n(d + b)}`, `x = ${x0}`], sample: [`${tm(a - c, 'x')} ${M} ${b} = ${n(d)}`], mistake: 'move-term-sign' };
  } },
  { name: 'k(x − b) = cx + d', level: 3, topic: 'linear', moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 3, 6), c = ri(r, 1, k - 1), b = ri(r, 1, 5), x0 = ri(r, 2, 9), d = k * (x0 - b) - c * x0, m = k - c;
    return { text: `Solve ${k}(x ${M} ${b}) = ${lin(c, d, 'x')}`, solution: [`${k}x ${M} ${k * b} = ${lin(c, d, 'x')}`, `${tm(m, 'x')} ${M} ${k * b} = ${n(d)}`, `${tm(m, 'x')} = ${n(d + k * b)}`, `x = ${x0}`], sample: [`${k}x ${M} ${k * b} = ${lin(c, d, 'x')}`, `${tm(m, 'x')} ${M} ${k * b} = ${n(d)}`, `${tm(m, 'x')} = ${n(d - k * b)}`, `x = ${fr(d - k * b, m)}`], mistake: 'move-term-sign' };
  } },
  { name: 'negative answer both sides', level: 3, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const c = ri(r, 1, 4), a = ri(r, c + 1, 8), b = ri(r, 1, 9), x0 = -ri(r, 2, 6), d = (a - c) * x0 + b, k = a - c;
    return { text: `Solve ${a}x + ${b} = ${lin(c, d, 'x')}`, solution: seq([`${tm(k, 'x')} + ${b} = ${n(d)}`, `${tm(k, 'x')} = ${n(d - b)}`, `x = ${n(x0)}`]), sample: [`${tm(k, 'x')} + ${b} = ${n(d)}`].concat(k === 1 ? [] : [`${tm(k, 'x')} = ${n(d - b)}`], [`x = ${n(-x0)}`]), mistake: 'sign-slip' };
  } },
  { name: 'two plans', level: 1, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [12, 20, 24, 30]), a = ri(r, 2, 5), b = a + pick(r, [2, 3, 4, 5]); if (f % (b - a)) return null; const m = f / (b - a);
    return Object.assign(story('Two phone plans', 'Dos planes de teléfono', `Plan A costs $${f} plus $${a} a month. Plan B costs $${b} a month. Let m be the months. After how many months do they cost the same?`, `El plan A cuesta $${f} más $${a} al mes. El plan B cuesta $${b} al mes. Sea m el número de meses. ¿Después de cuántos meses cuestan lo mismo?`, `Solve ${f} + ${a}m = ${b}m`),
      { solution: [`${f} + ${a}m = ${b}m`, `${f} = ${b - a}m`, `m = ${m}`], sample: [`${f} + ${a}m = ${b}m`, `${f} = ${a + b}m`, `m = ${fr(f, a + b)}`], mistake: 'move-term-sign' });
  } },
  { name: 'two tanks', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const s1 = ri(r, 20, 40), a = ri(r, 2, 4), s2 = ri(r, 2, 10), b = a + ri(r, 2, 4), t = ri(r, 3, 9); const s2b = s1 + a * t - b * t; if (s2b <= 0) return null;
    return Object.assign(story('Two tanks filling', 'Dos tanques que se llenan', `Tank A has ${s1} liters and gains ${a} liters a minute. Tank B has ${s2b} liters and gains ${b} liters a minute. Let t be the minutes. When do they hold the same amount?`, `El tanque A tiene ${s1} litros y gana ${a} litros por minuto. El tanque B tiene ${s2b} litros y gana ${b} litros por minuto. Sea t el número de minutos. ¿Cuándo tienen la misma cantidad?`, `Solve ${s1} + ${a}t = ${s2b} + ${b}t`),
      { solution: [`${s1} + ${a}t = ${s2b} + ${b}t`, `${s1} = ${s2b} + ${b - a}t`, `${s1 - s2b} = ${b - a}t`, `t = ${t}`], sample: [`${s1} + ${a}t = ${s2b} + ${b}t`, `${s1} = ${s2b} + ${b + a}t`], mistake: 'move-term-sign' });
  } },
  { name: 'ages', level: 3, topic: 'word', word: true, also: ['lin-distribute'], moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = pick(r, [2, 3]), d = ri(r, 2, 6), x0 = ri(r, 4, 12), c = k * (x0 + d) - x0 - d; if (c <= 0) return null;
    // (the letter is n, never a: "Lia is a years old" reads as the word "a", above all on paper)
    return Object.assign(story('Ages in a few years', 'Edades en unos años', `Lia is n years old, and her uncle is ${c} years older. In ${d} years he will be ${k} times as old as she will be then. How old is Lia now?`, `Lia tiene n años, y su tío tiene ${c} años más que ella. En ${d} años él tendrá ${k} veces la edad que ella tendrá entonces. ¿Cuántos años tiene Lia ahora?`, `Solve ${k}(n + ${d}) = n + ${d} + ${c}`),
      { solution: seq([`${k}(n + ${d}) = n + ${d} + ${c}`, `${k}n + ${k * d} = n + ${d + c}`, `${tm(k - 1, 'n')} + ${k * d} = ${d + c}`, `${tm(k - 1, 'n')} = ${d + c - k * d}`, `n = ${x0}`]), sample: [`${k}(n + ${d}) = n + ${d} + ${c}`, `${k}n + ${d} = n + ${d + c}`], mistake: 'distribute-partial' });
  } }
];

T['lin-fractions-decimals'] = [
  { name: 'x/a + b = c', level: 1, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), q = ri(r, 2, 9), b = ri(r, 1, 9), c = q + b;
    return { text: `Solve x/${a} + ${b} = ${c}`, solution: [`x/${a} = ${q}`, `x = ${a * q}`], sample: [`x/${a} = ${q}`, `x = ${fr(q, a)}`], mistake: 'inverse-operation' };
  } },
  { name: 'decimals', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = pick(r, [0.5, 0.2, 0.4, 1.5, 2.5]), x0 = ri(r, 2, 9), b = pick(r, [0.5, 1.5, 2.5, 3.5]), c = Math.round((a * x0 + b) * 100) / 100;
    return { text: `Solve ${dec(a)}x + ${dec(b)} = ${dec(c)}`, solution: [`${dec(a)}x = ${dec(c - b)}`, `x = ${x0}`], sample: [`${dec(a)}x = ${dec(c - b)}`, `x = ${dec((c - b) * a)}`], mistake: 'inverse-operation' };
  } },
  { name: 'fraction coefficient', level: 2, topic: 'linear', moves: ['undo-mult-div'], make(r) {
    const d = pick(r, [2, 3, 4, 5]), nn = ri(r, 1, d - 1), x0 = d * ri(r, 2, 5), c = nn * x0 / d; if (gcd(nn, d) !== 1) return null;
    return { text: `Solve (${nn}/${d})x = ${c}`, solution: [`x = ${x0}`], sample: [`x = ${fr(c * nn, d)}`], mistake: 'inverse-operation' };
  } },
  { name: 'clear the fractions', level: 3, topic: 'linear', moves: ['clear-fractions', 'combine-like-terms', 'undo-mult-div'], make(r) {
    const p = pick(r, [[2, 3], [3, 4], [2, 5], [4, 5]]), a = p[0], b = p[1], L = a * b, x0 = L * ri(r, 1, 3) / gcd(L, a + b) * 1; const k = (b + a), c = k * x0 / L; if (c !== Math.round(c)) return null;
    return { text: `Solve x/${a} + x/${b} = ${c}`, solution: [`${b}x + ${a}x = ${c * L}`, `${k}x = ${c * L}`, `x = ${x0}`], sample: [`${b}x + ${a}x = ${c}`, `${k}x = ${c}`, `x = ${fr(c, k)}`], mistake: 'fraction-clearing' };
  } },
  { name: 'decimal both sides', level: 3, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = pick(r, [0.5, 1.5, 2.5]), b = pick(r, [0.2, 0.3, 0.4]), x0 = ri(r, 2, 9), d = Math.round((a - b) * x0 * 10) / 10, k = Math.round((a - b) * 10) / 10;
    return { text: `Solve ${dec(a)}x = ${dec(b)}x + ${dec(d)}`, solution: [`${dec(k)}x = ${dec(d)}`, `x = ${x0}`], sample: [`${dec(a + b)}x = ${dec(d)}`, `x = ${dec(Math.round(d / (a + b) * 100) / 100)}`], mistake: 'move-term-sign' };
  } },
  { name: 'a third of the class', level: 1, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const d = pick(r, [2, 3, 4]), q = ri(r, 4, 9), b = ri(r, 1, 4), c = q + b;
    return Object.assign(story('Part of a class', 'Parte de una clase', `A ${['', '', 'half', 'third', 'quarter'][d]} of a class of x students plus ${b} helpers makes ${c} people. How many students are in the class?`, `${['', '', 'La mitad', 'Un tercio', 'Un cuarto'][d]} de una clase de x estudiantes más ${b} ayudantes son ${c} personas. ¿Cuántos estudiantes hay en la clase?`, `Solve x/${d} + ${b} = ${c}`),
      { solution: [`x/${d} + ${b} = ${c}`, `x/${d} = ${q}`, `x = ${d * q}`], sample: [`x/${d} + ${b} = ${c}`, `x/${d} = ${q}`, `x = ${fr(q, d)}`], mistake: 'inverse-operation' });
  } },
  { name: 'gas money', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = pick(r, [0.5, 0.4, 0.25]), f = pick(r, [2, 3, 5]), m = pick(r, [20, 40, 60]), c = Math.round((a * m + f) * 100) / 100;
    return Object.assign(story('A delivery fee', 'Una tarifa de entrega', `A courier charges $${cash(a)} per mile plus a $${f} fee. Let m be the miles. A delivery cost $${cash(c)}. How many miles was it?`, `Un mensajero cobra $${cash(a)} por milla más una tarifa de $${f}. Sea m el número de millas. Una entrega costó $${cash(c)}. ¿Cuántas millas fueron?`, `Solve ${dec(a)}m + ${f} = ${dec(c)}`),
      { solution: [`${dec(a)}m + ${f} = ${dec(c)}`, `${dec(a)}m = ${dec(c - f)}`, `m = ${m}`], sample: [`${dec(a)}m + ${f} = ${dec(c)}`, `${dec(a)}m = ${dec(c + f)}`, `m = ${dec((c + f) / a)}`], mistake: 'move-term-sign' });
  } },
  { name: 'two thirds of a trip', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const d = pick(r, [3, 4, 5]), nn = d - 1, x0 = d * ri(r, 4, 9), done = nn * x0 / d, left = x0 - done;
    return Object.assign(story('Most of a trip', 'La mayor parte de un viaje', `A trip is t miles long. After driving ${nn}/${d} of it, ${left} miles are left. How long is the trip?`, `Un viaje tiene t millas. Después de manejar ${nn}/${d} del viaje, quedan ${left} millas. ¿Cuánto mide el viaje?`, `Solve t ${M} (${nn}/${d})t = ${left}`),
      { solution: [`t ${M} (${nn}/${d})t = ${left}`, `(1/${d})t = ${left}`, `t = ${x0}`], sample: [`t ${M} (${nn}/${d})t = ${left}`, `(1/${d})t = ${left}`, `t = ${fr(left, d)}`], mistake: 'inverse-operation' });
  } }
];

T['lin-special-cases'] = [
  { name: 'no solution, simple', level: 1, topic: 'linear', moves: ['undo-add-sub', 'classify'], make(r) {
    const a = ri(r, 1, 9), b = ri(r, a + 1, 15), k = ri(r, 1, 5);
    return { text: `Solve ${tm(k, 'x')} + ${a} = ${tm(k, 'x')} + ${b}`, solution: [`${a} = ${b}`, 'no solution'], sample: [`${a} = ${b}`, `x = ${b - a}`], mistake: 'special-case-mixup' };
  } },
  { name: 'identity with parentheses', level: 2, topic: 'linear', moves: ['distribute', 'classify'], make(r) {
    const k = ri(r, 2, 5), b = ri(r, 1, 6);
    return { text: `Solve ${k}(x + ${b}) = ${k}x + ${k * b}`, solution: [`${k}x + ${k * b} = ${k}x + ${k * b}`, 'all real numbers'], sample: [`${k}x + ${k * b} = ${k}x + ${k * b}`, 'x = 0'], mistake: 'special-case-mixup' };
  } },
  { name: 'no solution with parentheses', level: 2, topic: 'linear', moves: ['distribute', 'undo-add-sub', 'classify'], make(r) {
    const k = ri(r, 2, 5), b = ri(r, 1, 6), c = ri(r, 1, 9); if (c === k * b) return null;
    return { text: `Solve ${k}(x + ${b}) = ${k}x + ${c}`, solution: [`${k}x + ${k * b} = ${k}x + ${c}`, `${k * b} = ${c}`, 'no solution'], sample: [`${k}x + ${k * b} = ${k}x + ${c}`, `${k * b} = ${c}`, 'all real numbers'], mistake: 'special-case-mixup' };
  } },
  { name: 'identity, longer', level: 3, topic: 'linear', moves: ['distribute', 'combine-like-terms', 'classify'], make(r) {
    const k = ri(r, 2, 4), b = ri(r, 1, 5), e = ri(r, 1, 6), j = 2, c = (k * b + e);
    if (c % j) return null;
    return { text: `Solve ${k}(x + ${b}) + ${e} = ${j}(${fr(k, j)}x + ${c / j})`, solution: [`${k}x + ${k * b} + ${e} = ${k}x + ${c}`, `${k}x + ${c} = ${k}x + ${c}`, 'all real numbers'], sample: [`${k}x + ${k * b} + ${e} = ${k}x + ${c}`, `${k}x + ${c} = ${k}x + ${c}`, 'no solution'], mistake: 'special-case-mixup' };
  } },
  { name: 'no solution, longer', level: 3, topic: 'linear', moves: ['distribute', 'combine-like-terms', 'undo-add-sub', 'classify'], make(r) {
    const k = ri(r, 2, 4), b = ri(r, 1, 5), e = ri(r, 1, 6), c = ri(r, 1, 9); const left = -k * b + e; if (left === -c) return null;
    return { text: `Solve ${k}(x ${M} ${b}) + ${e} = ${k}x ${M} ${c}`, solution: [`${k}x ${M} ${k * b} + ${e} = ${k}x ${M} ${c}`, `${k}x ${left >= 0 ? '+ ' + left : M + ' ' + (-left)} = ${k}x ${M} ${c}`, `${n(left)} = ${n(-c)}`, 'no solution'], sample: [`${k}x ${M} ${k * b} + ${e} = ${k}x ${M} ${c}`, `${k}x ${left >= 0 ? '+ ' + left : M + ' ' + (-left)} = ${k}x ${M} ${c}`, `${n(left)} = ${n(-c)}`, `x = ${n(-c - left)}`], mistake: 'special-case-mixup' };
  } },
  { name: 'plans never equal', level: 1, topic: 'word', word: true, moves: ['undo-add-sub', 'classify'], make(r) {
    const a = ri(r, 10, 20), b = ri(r, a + 1, 30), k = ri(r, 3, 9);
    return Object.assign(story('Two plans, same rate', 'Dos planes, misma tarifa', `Plan A costs $${a} plus $${k} a month and Plan B costs $${b} plus $${k} a month. Let m be the months. When do the plans cost the same?`, `El plan A cuesta $${a} más $${k} al mes y el plan B cuesta $${b} más $${k} al mes. Sea m el número de meses. ¿Cuándo cuestan lo mismo los planes?`, `Solve ${a} + ${k}m = ${b} + ${k}m`),
      { solution: [`${a} + ${k}m = ${b} + ${k}m`, `${a} = ${b}`, 'no solution'], sample: [`${a} + ${k}m = ${b} + ${k}m`, `${a} = ${b}`, `m = ${b - a}`], mistake: 'special-case-mixup' });
  } },
  { name: 'always equal', level: 2, topic: 'word', word: true, moves: ['distribute', 'classify'], make(r) {
    const k = ri(r, 2, 4), b = ri(r, 2, 6);
    return Object.assign(story('Two ways to pay', 'Dos formas de pagar', `A print costs p dollars plus $${b} for handling. Shop A writes the bill for ${k} prints as ${k}(p + ${b}) dollars, and Shop B writes it as ${k}p + ${k * b} dollars. For which p are the two bills equal?`, `Una impresión cuesta p dólares más $${b} de manejo. La tienda A escribe la cuenta de ${k} impresiones como ${k}(p + ${b}) dólares, y la tienda B la escribe como ${k}p + ${k * b} dólares. ¿Para qué p son iguales las dos cuentas?`, `Solve ${k}(p + ${b}) = ${k}p + ${k * b}`),
      { solution: [`${k}(p + ${b}) = ${k}p + ${k * b}`, `${k}p + ${k * b} = ${k}p + ${k * b}`, 'all real numbers'], sample: [`${k}(p + ${b}) = ${k}p + ${k * b}`, `${k}p + ${k * b} = ${k}p + ${k * b}`, 'p = 0'], mistake: 'special-case-mixup' });
  } },
  { name: 'two tanks never meet', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'classify'], make(r) {
    const a = ri(r, 10, 30), b = ri(r, a + 5, 60), k = ri(r, 2, 6);
    return Object.assign(story('Two tanks, same rate', 'Dos tanques, misma velocidad', `Tank A holds ${a} liters and tank B holds ${b} liters. Both gain ${k} liters a minute. Let t be the minutes. When do they hold the same amount?`, `El tanque A tiene ${a} litros y el tanque B tiene ${b} litros. Los dos ganan ${k} litros por minuto. Sea t el número de minutos. ¿Cuándo tienen la misma cantidad?`, `Solve ${a} + ${k}t = ${b} + ${k}t`),
      { solution: [`${a} + ${k}t = ${b} + ${k}t`, `${a} = ${b}`, 'no solution'], sample: [`${a} + ${k}t = ${b} + ${k}t`, `${a} = ${b}`, 'all real numbers'], mistake: 'special-case-mixup' });
  } }
];

T['lin-justify-steps'] = [
  { name: 'one step, addition property', level: 1, topic: 'linear', moves: ['undo-add-sub'], make(r) {
    const a = ri(r, 2, 9), x0 = ri(r, 10, 25), c = x0 - a;
    return { text: `Solve x ${M} ${a} = ${c}`, solution: [`x = ${x0}`], sample: [`x = ${c - a}`], mistake: 'move-term-sign' };
  } },
  { name: 'two steps, named properties', level: 2, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const e = twoStep(r, { b: ri(r, 1, 9) }); if (e.a < 0) return null; const m = pick(r, ['inverse-operation', 'move-term-sign']);
    return { text: e.text, solution: e.solution, sample: SLIPS[m](e), mistake: m };
  } },
  { name: 'distributive then equality properties', level: 3, topic: 'linear', moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 5), b = ri(r, 1, 6), x0 = ri(r, 2, 9), c = k * (x0 + b);
    return { text: `Solve ${k}(x + ${b}) = ${c}`, solution: [`${k}x + ${k * b} = ${c}`, `${k}x = ${c - k * b}`, `x = ${x0}`], sample: [`${k}x + ${k * b} = ${c}`, `${k}x = ${c + k * b}`, `x = ${fr(c + k * b, k)}`], mistake: 'move-term-sign' };
  } },
  { name: 'both sides, properties', level: 3, topic: 'linear', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const c = ri(r, 1, 4), a = ri(r, c + 1, 8), b = ri(r, 1, 9), x0 = ri(r, 2, 8), d = (a - c) * x0 + b, k = a - c;
    return { text: `Solve ${a}x + ${b} = ${lin(c, d, 'x')}`, solution: seq([`${tm(k, 'x')} + ${b} = ${d}`, `${tm(k, 'x')} = ${d - b}`, `x = ${x0}`]), sample: [`${tm(k, 'x')} + ${b} = ${d}`].concat(k === 1 ? [] : [`${tm(k, 'x')} = ${d - b}`], [`x = ${d - b - k}`]), mistake: 'inverse-operation' };
  } },
  { name: 'allowance', level: 1, topic: 'word', word: true, moves: ['undo-mult-div'], make(r) {
    const k = ri(r, 3, 9), w = ri(r, 4, 12);
    return Object.assign(story('Weekly allowance', 'Mesada semanal', `Jo saves her whole allowance of a dollars a week. After ${w} weeks she has $${k * w}. Find a, and name the property you use.`, `Jo ahorra toda su mesada de a dólares por semana. Después de ${w} semanas tiene $${k * w}. Halla a y di qué propiedad usas.`, `Solve ${w}a = ${k * w}`),
      { solution: [`${w}a = ${k * w}`, `a = ${k}`], sample: [`${w}a = ${k * w}`, `a = ${k * w - w}`], mistake: 'inverse-operation' });
  } },
  { name: 'club dues', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const f = ri(r, 5, 15), k = ri(r, 2, 6), m = ri(r, 3, 10), tot = f + k * m;
    return Object.assign(story('Club dues', 'Cuotas del club', `A club charges $${f} to join and $${k} per meeting. Let m be the meetings. Pat paid $${tot} in all. Find m, naming the property for each step.`, `Un club cobra $${f} por inscribirse y $${k} por reunión. Sea m el número de reuniones. Pat pagó $${tot} en total. Halla m y nombra la propiedad de cada paso.`, `Solve ${f} + ${k}m = ${tot}`),
      { solution: [`${f} + ${k}m = ${tot}`, `${k}m = ${tot - f}`, `m = ${m}`], sample: [`${f} + ${k}m = ${tot}`, `${k}m = ${tot}`, `m = ${fr(tot, k)}`], mistake: 'one-side-only' });
  } },
  { name: 'boxes of pears', level: 3, topic: 'word', word: true, moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 5), b = ri(r, 1, 4), p = ri(r, 3, 9), tot = k * (p + b);
    return Object.assign(story('Boxes of pears', 'Cajas de peras', `${k} boxes each hold p pears and ${b} apples, ${tot} pieces of fruit in all. Find p, naming the property for each step.`, `${k} cajas tienen cada una p peras y ${b} manzanas, ${tot} frutas en total. Halla p y nombra la propiedad de cada paso.`, `Solve ${k}(p + ${b}) = ${tot}`),
      { solution: [`${k}(p + ${b}) = ${tot}`, `${k}p + ${k * b} = ${tot}`, `${k}p = ${tot - k * b}`, `p = ${p}`], sample: [`${k}(p + ${b}) = ${tot}`, `${k}p + ${b} = ${tot}`, `${k}p = ${tot - b}`, `p = ${fr(tot - b, k)}`], mistake: 'distribute-partial' });
  } }
];

// stories only: writing the equation is the skill
T['lin-create-equation'] = [
  { name: 'saving', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const s = ri(r, 10, 40), k = ri(r, 3, 12), w = ri(r, 4, 12), g = s + k * w;
    return Object.assign(story('Saving each week', 'Ahorrar cada semana', `Ana has $${s} and saves $${k} every week. Let w be the number of weeks. After how many weeks will she have $${g}?`, `Ana tiene $${s} y ahorra $${k} cada semana. Sea w el número de semanas. ¿Después de cuántas semanas tendrá $${g}?`, `Solve ${s} + ${k}w = ${g}`),
      { solution: [`${s} + ${k}w = ${g}`, `${k}w = ${g - s}`, `w = ${w}`], sample: [`${k} + ${s}w = ${g}`, `${s}w = ${g - k}`, `w = ${fr(g - k, s)}`], mistake: 'rate-start-swap' });
  } },
  { name: 'tickets with a fee', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const p = ri(r, 5, 15), f = ri(r, 2, 6), t = ri(r, 2, 8), tot = p * t + f;
    return Object.assign(story('Tickets plus a fee', 'Entradas más una tarifa', `Concert tickets cost $${p} each plus one $${f} service fee for the order. Let t be the number of tickets. An order came to $${tot}. How many tickets were bought?`, `Las entradas a un concierto cuestan $${p} cada una más una tarifa de servicio de $${f} por pedido. Sea t el número de entradas. Un pedido salió en $${tot}. ¿Cuántas entradas se compraron?`, `Solve ${p}t + ${f} = ${tot}`),
      { solution: [`${p}t + ${f} = ${tot}`, `${p}t = ${tot - f}`, `t = ${t}`], sample: [`${p}t ${M} ${f} = ${tot}`, `${p}t = ${tot + f}`, `t = ${fr(tot + f, p)}`], mistake: 'setup-wrong-operation' });
  } },
  { name: 'perimeter', level: 2, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 7), w = ri(r, 3, 10), P = 2 * (2 * w + k);
    return Object.assign(story('A rectangle\'s width', 'El ancho de un rectángulo', `A rectangle is w meters wide. Its length is ${k} meters more than its width, and its perimeter is ${P} meters. Find w.`, `Un rectángulo mide w metros de ancho. Su largo es ${k} metros más que el ancho, y su perímetro es de ${P} metros. Halla w.`, `Solve 2(w + w + ${k}) = ${P}`),
      { solution: [`2(w + w + ${k}) = ${P}`, `2(2w + ${k}) = ${P}`, `4w + ${2 * k} = ${P}`, `4w = ${P - 2 * k}`, `w = ${w}`], sample: [`w + w + ${k} = ${P}`, `2w + ${k} = ${P}`, `2w = ${P - k}`, `w = ${fr(P - k, 2)}`], mistake: 'word-setup' });
  } },
  { name: 'consecutive numbers', level: 2, topic: 'word', word: true, moves: ['write-equation', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const x0 = ri(r, 5, 30), s = 3 * x0 + 3;
    return Object.assign(story('Three in a row', 'Tres seguidos', `Three consecutive whole numbers add up to ${s}. Let n be the smallest. Find n.`, `Tres números enteros consecutivos suman ${s}. Sea n el menor. Halla n.`, `Solve n + n + 1 + n + 2 = ${s}`),
      { solution: [`n + n + 1 + n + 2 = ${s}`, `3n + 3 = ${s}`, `3n = ${s - 3}`, `n = ${x0}`], sample: [`n + n + n = ${s}`, `3n = ${s}`, `n = ${fr(s, 3)}`], mistake: 'word-setup' });
  } },
  { name: 'temperature drop', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const s = ri(r, 40, 70), k = ri(r, 2, 5), h = ri(r, 3, 9), e = s - k * h;
    return Object.assign(story('A cooling evening', 'Una tarde que se enfría', `At 5 pm it was ${s}°F. The temperature fell ${k}°F each hour. Let h be the hours after 5 pm. When was it ${e}°F?`, `A las 5 pm había ${s} °F. La temperatura bajó ${k} °F cada hora. Sea h el número de horas después de las 5 pm. ¿Cuándo hubo ${e} °F?`, `Solve ${s} ${M} ${k}h = ${e}`),
      { solution: [`${s} ${M} ${k}h = ${e}`, `${M}${k}h = ${n(e - s)}`, `h = ${h}`], sample: [`${s} + ${k}h = ${e}`, `${k}h = ${n(e - s)}`, `h = ${fr(e - s, k)}`], mistake: 'setup-wrong-operation' });
  } },
  { name: 'shared cost', level: 3, topic: 'word', word: true, moves: ['write-equation', 'distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 3, 6), b = ri(r, 2, 5), c = ri(r, 6, 14), tot = k * (c + b);
    return Object.assign(story('A group order', 'Un pedido en grupo', `${k} friends each order a meal that costs c dollars plus a $${b} drink. The bill is $${tot}. What does a meal cost?`, `${k} amigos piden cada uno una comida que cuesta c dólares más una bebida de $${b}. La cuenta es de $${tot}. ¿Cuánto cuesta una comida?`, `Solve ${k}(c + ${b}) = ${tot}`),
      { solution: [`${k}(c + ${b}) = ${tot}`, `${k}c + ${k * b} = ${tot}`, `${k}c = ${tot - k * b}`, `c = ${c}`], sample: [`${k}c + ${b} = ${tot}`, `${k}c = ${tot - b}`, `c = ${fr(tot - b, k)}`], mistake: 'word-setup' });
  } },
  { name: 'two part trip', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const v = pick(r, [40, 50, 60]), first = pick(r, [20, 30, 45, 60]), h = ri(r, 2, 5), tot = first + v * h;
    return Object.assign(story('A trip in two parts', 'Un viaje en dos partes', `Leo drives ${first} miles to the highway, then ${v} miles per hour for h hours. The whole trip is ${tot} miles. How many hours was he on the highway?`, `Leo maneja ${first} millas hasta la autopista y luego ${v} millas por hora durante h horas. El viaje completo es de ${tot} millas. ¿Cuántas horas estuvo en la autopista?`, `Solve ${first} + ${v}h = ${tot}`),
      { solution: [`${first} + ${v}h = ${tot}`, `${v}h = ${tot - first}`, `h = ${h}`], sample: [`${v} + ${first}h = ${tot}`, `${first}h = ${tot - v}`, `h = ${fr(tot - v, first)}`], mistake: 'rate-start-swap' });
  } },
  { name: 'ages add up', level: 3, topic: 'word', word: true, moves: ['write-equation', 'combine-like-terms', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const d = ri(r, 2, 8), a = ri(r, 6, 14), s = 2 * a + d;
    // (the letter is n, never a: "Mia is a years old" reads as the word "a")
    return Object.assign(story('Two ages', 'Dos edades', `Mia is n years old and her brother is ${d} years older. Their ages add up to ${s}. How old is Mia?`, `Mia tiene n años y su hermano es ${d} años mayor. Sus edades suman ${s}. ¿Cuántos años tiene Mia?`, `Solve n + n + ${d} = ${s}`),
      { solution: [`n + n + ${d} = ${s}`, `2n + ${d} = ${s}`, `2n = ${s - d}`, `n = ${a}`], sample: [`n + ${d} = ${s}`, `n = ${s - d}`], mistake: 'word-setup' });
  } },
  { name: 'phone plan', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [15, 20, 25, 30]), k = pick(r, [5, 8, 10]), g = ri(r, 2, 9), tot = f + k * g;
    return Object.assign(story('A data plan', 'Un plan de datos', `A phone plan costs $${f} a month plus $${k} for each gigabyte over the limit. Let g be the extra gigabytes. The bill was $${tot}. How many extra gigabytes were used?`, `Un plan de teléfono cuesta $${f} al mes más $${k} por cada gigabyte extra. Sea g el número de gigabytes extra. La cuenta fue de $${tot}. ¿Cuántos gigabytes extra se usaron?`, `Solve ${f} + ${k}g = ${tot}`),
      { solution: [`${f} + ${k}g = ${tot}`, `${k}g = ${tot - f}`, `g = ${g}`], sample: [`${f}g + ${k} = ${tot}`, `${f}g = ${tot - k}`, `g = ${fr(tot - k, f)}`], mistake: 'rate-start-swap' });
  } }
];

const INEQ = { '<': { word: 'less than', es: 'menos de' }, '≤': { word: 'at most', es: 'como máximo' }, '>': { word: 'more than', es: 'más de' }, '≥': { word: 'at least', es: 'al menos' } };
const flipOf = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
const openOf = { '<': '≤', '>': '≥', '≤': '<', '≥': '>' };
T['lin-ineq-two-step'] = [
  { name: 'ax + b op c', level: 1, topic: 'inequality', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 1, 9), x0 = ri(r, 2, 9), op = pick(r, ['<', '>']), c = a * x0 + b;
    return { text: `Solve ${a}x + ${b} ${op} ${c}`, solution: [`${a}x ${op} ${c - b}`, `x ${op} ${x0}`], sample: [`${a}x ${op} ${c - b}`, `x ${openOf[op]} ${x0}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'ax − b op c', level: 2, topic: 'inequality', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 1, 9), x0 = ri(r, 2, 9), op = pick(r, ['≤', '≥']), c = a * x0 - b;
    return { text: `Solve ${a}x ${M} ${b} ${op} ${n(c)}`, solution: [`${a}x ${op} ${c + b}`, `x ${op} ${x0}`], sample: [`${a}x ${op} ${n(c - b)}`, `x ${op} ${fr(c - b, a)}`], mistake: 'move-term-sign' };
  } },
  { name: 'c op ax − b', level: 2, topic: 'inequality', moves: ['undo-add-sub', 'undo-mult-div', 'rewrite-form'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 1, 6), x0 = ri(r, 2, 8), op = pick(r, ['≤', '<']), c = a * x0 - b;
    return { text: `Solve ${n(c)} ${op} ${a}x ${M} ${b}`, solution: [`${c + b} ${op} ${a}x`, `${x0} ${op} x`, `x ${flipOf[op]} ${x0}`], sample: [`${c + b} ${op} ${a}x`, `${x0} ${op} x`, `x ${openOf[flipOf[op]]} ${x0}`], mistake: 'inequality-endpoint' };
  } },
  { name: 'divide one term', level: 3, topic: 'inequality', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 8), x0 = ri(r, 2, 7), op = pick(r, ['>', '≥']), c = a * x0 + b;
    return { text: `Solve ${a}x + ${b} ${op} ${c}`, solution: [`${a}x ${op} ${c - b}`, `x ${op} ${x0}`], sample: [`x + ${b} ${op} ${fr(c, a)}`], mistake: 'divide-one-term' };
  } },
  { name: 'negative answer', level: 3, topic: 'inequality', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 6), b = ri(r, 2, 9), x0 = -ri(r, 2, 6), op = pick(r, ['<', '≥']), c = a * x0 + b;
    return { text: `Solve ${a}x + ${b} ${op} ${n(c)}`, solution: [`${a}x ${op} ${n(c - b)}`, `x ${op} ${n(x0)}`], sample: [`${a}x ${op} ${n(c)}`, `x ${op} ${fr(c, a)}`], mistake: 'one-side-only' };
  } },
  { name: 'tickets budget', level: 1, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const p = ri(r, 3, 9), f = ri(r, 2, 6), t = ri(r, 3, 9), c = p * t + f;
    return Object.assign(story('Tickets on a budget', 'Entradas con presupuesto', `Tickets cost $${p} each plus a $${f} fee for the order. Let t be the tickets. Mia can spend at most $${c}. How many tickets can she buy?`, `Las entradas cuestan $${p} cada una más una tarifa de $${f} por pedido. Sea t el número de entradas. Mia puede gastar como máximo $${c}. ¿Cuántas entradas puede comprar?`, `Solve ${p}t + ${f} ≤ ${c}`),
      { solution: [`${p}t + ${f} ≤ ${c}`, `${p}t ≤ ${c - f}`, `t ≤ ${t}`], sample: [`${p}t + ${f} ≤ ${c}`, `${p}t ≤ ${c - f}`, `t < ${t}`], mistake: 'inequality-endpoint' });
  } },
  { name: 'plumber', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [20, 25, 30, 40]), k = pick(r, [10, 15, 20]), h = ri(r, 3, 8), c = f + k * h;
    return Object.assign(story('A repair bill', 'Una cuenta de reparación', `A plumber charges $${f} plus $${k} an hour. Let h be the hours. For which h is the bill more than $${c}?`, `Un plomero cobra $${f} más $${k} por hora. Sea h el número de horas. ¿Para qué h la cuenta pasa de $${c}?`, `Solve ${f} + ${k}h > ${c}`),
      { solution: [`${f} + ${k}h > ${c}`, `${k}h > ${c - f}`, `h > ${h}`], sample: [`${f} + ${k}h > ${c}`, `${k}h > ${c + f}`, `h > ${fr(c + f, k)}`], mistake: 'move-term-sign' });
  } },
  { name: 'score needed', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 70, 85), b = ri(r, 70, 90), goal = pick(r, [80, 85]); const need = 3 * goal - a - b; if (need > 100 || need < 50) return null;
    return Object.assign(story('The score she needs', 'La nota que necesita', `Ana scored ${a} and ${b} on two tests. Let s be her third score. What must s be for her average of the three to be at least ${goal}?`, `Ana sacó ${a} y ${b} en dos exámenes. Sea s su tercera nota. ¿Cuánto debe ser s para que su promedio de las tres sea al menos ${goal}?`, `Solve (${a} + ${b} + s)/3 ≥ ${goal}`),
      { solution: [`(${a} + ${b} + s)/3 ≥ ${goal}`, `${a} + ${b} + s ≥ ${3 * goal}`, `${a + b} + s ≥ ${3 * goal}`, `s ≥ ${need}`], sample: [`(${a} + ${b} + s)/3 ≥ ${goal}`, `${a} + ${b} + s ≥ ${goal}`], mistake: 'one-side-only' });
  } }
];

T['lin-ineq-flip'] = [
  { name: '−ax op c', level: 1, topic: 'inequality', moves: ['flip-inequality'], make(r) {
    const a = ri(r, 2, 6), x0 = ri(r, 2, 9), op = pick(r, ['≤', '>', '<', '≥']), c = -a * x0;
    return { text: `Solve ${M}${a}x ${op} ${n(c)}`, solution: [`x ${flipOf[op]} ${x0}`], sample: [`x ${op} ${x0}`], mistake: 'inequality-flip' };
  } },
  { name: 'b − ax op c', level: 2, topic: 'inequality', moves: ['undo-add-sub', 'flip-inequality'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 2, 12), x0 = ri(r, 2, 7), op = pick(r, ['>', '≤']), c = b - a * x0;
    return { text: `Solve ${linR(b, -a, 'x')} ${op} ${n(c)}`, solution: [`${M}${a}x ${op} ${n(c - b)}`, `x ${flipOf[op]} ${x0}`], sample: [`${M}${a}x ${op} ${n(c - b)}`, `x ${op} ${x0}`], mistake: 'inequality-flip' };
  } },
  { name: 'negative, negative answer', level: 2, topic: 'inequality', moves: ['undo-add-sub', 'flip-inequality'], make(r) {
    const a = ri(r, 2, 5), b = ri(r, 1, 9), x0 = -ri(r, 2, 6), op = pick(r, ['<', '≥']), c = -a * x0 + b;
    return { text: `Solve ${M}${a}x + ${b} ${op} ${n(c)}`, solution: [`${M}${a}x ${op} ${n(c - b)}`, `x ${flipOf[op]} ${n(x0)}`], sample: [`${M}${a}x ${op} ${n(c - b)}`, `x ${flipOf[op]} ${n(-x0)}`], mistake: 'sign-slip' };
  } },
  { name: '−(x + b) op c', level: 3, topic: 'inequality', moves: ['distribute', 'undo-add-sub', 'flip-inequality'], make(r) {
    const b = ri(r, 1, 6), x0 = pick(r, [-9, -8, -7, -6, 2, 3]), op = pick(r, ['≥', '<']), c = -(x0 + b);
    return { text: `Solve ${M}(x + ${b}) ${op} ${n(c)}`, solution: [`${M}x ${M} ${b} ${op} ${n(c)}`, `${M}x ${op} ${n(c + b)}`, `x ${flipOf[op]} ${n(x0)}`], sample: [`${M}x + ${b} ${op} ${n(c)}`], mistake: 'distribute-negative' };
  } },
  { name: 'both sides, flip', level: 3, topic: 'inequality', moves: ['undo-add-sub', 'flip-inequality'], make(r) {
    const a = ri(r, 1, 3), b = ri(r, a + 2, 7), x0 = ri(r, 2, 7), c = ri(r, 1, 9), op = pick(r, ['<', '≤']), d = (a - b) * x0 + c;
    return { text: `Solve ${tm(a, 'x')} + ${c} ${op} ${lin(b, d, 'x')}`, solution: [`${tm(a - b, 'x')} + ${c} ${op} ${n(d)}`, `${tm(a - b, 'x')} ${op} ${n(d - c)}`, `x ${flipOf[op]} ${x0}`], sample: [`${tm(a - b, 'x')} + ${c} ${op} ${n(d)}`, `${tm(a - b, 'x')} ${op} ${n(d - c)}`, `x ${op} ${x0}`], mistake: 'inequality-flip' };
  } },
  { name: 'tank draining', level: 1, topic: 'word', word: true, moves: ['undo-add-sub', 'flip-inequality'], make(r) {
    const s = pick(r, [60, 80, 90, 120]), k = ri(r, 3, 8), d = ri(r, 4, 10), left = s - k * d; if (left <= 0) return null;
    return Object.assign(story('A draining tank', 'Un tanque que se vacía', `A tank holds ${s} gallons and loses ${k} gallons a day. Let d be the days. For how many days does it keep at least ${left} gallons?`, `Un tanque tiene ${s} galones y pierde ${k} galones al día. Sea d el número de días. ¿Durante cuántos días conserva al menos ${left} galones?`, `Solve ${s} ${M} ${k}d ≥ ${left}`),
      { solution: [`${s} ${M} ${k}d ≥ ${left}`, `${M}${k}d ≥ ${n(left - s)}`, `d ≤ ${d}`], sample: [`${s} ${M} ${k}d ≥ ${left}`, `${M}${k}d ≥ ${n(left - s)}`, `d ≥ ${d}`], mistake: 'inequality-flip' });
  } },
  { name: 'gift card', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'flip-inequality'], make(r) {
    const s = pick(r, [40, 50, 60]), k = ri(r, 2, 6), c = ri(r, 3, 8), left = s - k * c; if (left <= 0) return null;
    return Object.assign(story('Coffee on a gift card', 'Café con una tarjeta', `A $${s} gift card buys coffees at $${k} each. Let c be the coffees. For how many coffees does more than $${left} stay on the card?`, `Una tarjeta de regalo de $${s} compra cafés a $${k} cada uno. Sea c el número de cafés. ¿Para cuántos cafés quedan más de $${left} en la tarjeta?`, `Solve ${s} ${M} ${k}c > ${left}`),
      { solution: [`${s} ${M} ${k}c > ${left}`, `${M}${k}c > ${n(left - s)}`, `c < ${c}`], sample: [`${s} ${M} ${k}c > ${left}`, `${M}${k}c > ${n(left - s)}`, `c > ${c}`], mistake: 'inequality-flip' });
  } },
  { name: 'elevator', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'flip-inequality'], make(r) {
    const top = pick(r, [30, 40, 50]), k = ri(r, 2, 4), f = ri(r, 5, 12), under = top - k * f;
    return Object.assign(story('Going down', 'Bajando', `An elevator starts at floor ${top} and goes down ${k} floors every second. Let s be the seconds. When is it below floor ${under}?`, `Un elevador empieza en el piso ${top} y baja ${k} pisos cada segundo. Sea s el número de segundos. ¿Cuándo está por debajo del piso ${under}?`, `Solve ${top} ${M} ${k}s < ${under}`),
      { solution: [`${top} ${M} ${k}s < ${under}`, `${M}${k}s < ${n(under - top)}`, `s > ${f}`], sample: [`${top} ${M} ${k}s < ${under}`, `${M}${k}s < ${n(under - top)}`, `s < ${f}`], mistake: 'inequality-flip' });
  } }
];

T['lin-ineq-create'] = [
  { name: 'at most tickets', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div'], make(r) {
    const p = ri(r, 3, 9), t = ri(r, 3, 9), c = p * t;
    return Object.assign(story('How many tickets', 'Cuántas entradas', `Tickets cost $${p} each. Let t be the number of tickets. Sam can spend at most $${c}. Write and solve an inequality for t.`, `Las entradas cuestan $${p} cada una. Sea t el número de entradas. Sam puede gastar como máximo $${c}. Escribe y resuelve una desigualdad para t.`, `Solve ${p}t ≤ ${c}`),
      { solution: [`${p}t ≤ ${c}`, `t ≤ ${t}`], sample: [`${p}t < ${c}`, `t < ${t}`], mistake: 'inequality-words' });
  } },
  { name: 'more than a bill', level: 1, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [15, 20, 25, 30]), k = pick(r, [8, 10, 12]), h = ri(r, 3, 8), c = f + k * h;
    return Object.assign(story('When the bill passes', 'Cuando la cuenta pasa', `A repair costs $${f} plus $${k} an hour. Let h be the hours. For which h is the bill more than $${c}? Write and solve an inequality.`, `Una reparación cuesta $${f} más $${k} por hora. Sea h el número de horas. ¿Para qué h la cuenta pasa de $${c}? Escribe y resuelve una desigualdad.`, `Solve ${f} + ${k}h > ${c}`),
      { solution: [`${f} + ${k}h > ${c}`, `${k}h > ${c - f}`, `h > ${h}`], sample: [`${f} + ${k}h ≥ ${c}`, `${k}h ≥ ${c - f}`, `h ≥ ${h}`], mistake: 'inequality-words' });
  } },
  { name: 'at least savings', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const s = ri(r, 10, 40), k = ri(r, 5, 12), w = ri(r, 4, 10), g = s + k * w;
    return Object.assign(story('Saving for a goal', 'Ahorrar para una meta', `Jo has $${s} and saves $${k} a week. Let w be the weeks. When will she have at least $${g}? Write and solve an inequality.`, `Jo tiene $${s} y ahorra $${k} por semana. Sea w el número de semanas. ¿Cuándo tendrá al menos $${g}? Escribe y resuelve una desigualdad.`, `Solve ${s} + ${k}w ≥ ${g}`),
      { solution: [`${s} + ${k}w ≥ ${g}`, `${k}w ≥ ${g - s}`, `w ≥ ${w}`], sample: [`${k} + ${s}w ≥ ${g}`, `${s}w ≥ ${g - k}`], mistake: 'rate-start-swap' });
  } },
  { name: 'under a weight limit', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const base = pick(r, [20, 30, 40]), k = ri(r, 5, 15), b = ri(r, 3, 9), limit = base + k * b;
    return Object.assign(story('An elevator limit', 'El límite de un elevador', `An elevator carries a ${base}-kilogram cart plus boxes of ${k} kilograms each. Let b be the boxes. The total must stay at most ${limit} kilograms. Write and solve an inequality for b.`, `Un elevador lleva un carrito de ${base} kilogramos más cajas de ${k} kilogramos cada una. Sea b el número de cajas. El total debe quedar como máximo en ${limit} kilogramos. Escribe y resuelve una desigualdad para b.`, `Solve ${base} + ${k}b ≤ ${limit}`),
      { solution: [`${base} + ${k}b ≤ ${limit}`, `${k}b ≤ ${limit - base}`, `b ≤ ${b}`], sample: [`${base} + ${k}b ≤ ${limit}`, `${k}b ≤ ${limit + base}`], mistake: 'move-term-sign' });
  } },
  { name: 'fewer than', level: 2, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const f = ri(r, 2, 5), k = ri(r, 2, 4), c = ri(r, 10, 30); const t = (c - f) / k; if (t !== Math.round(t) || t < 2) return null;
    return Object.assign(story('A short ride', 'Un viaje corto', `A ride costs $${f} plus $${k} a mile. Let m be the miles. For which m does the ride cost less than $${c}? Write and solve an inequality.`, `Un viaje cuesta $${f} más $${k} por milla. Sea m el número de millas. ¿Para qué m el viaje cuesta menos de $${c}? Escribe y resuelve una desigualdad.`, `Solve ${f} + ${k}m < ${c}`),
      { solution: [`${f} + ${k}m < ${c}`, `${k}m < ${c - f}`, `m < ${t}`], sample: [`${f} + ${k}m ≤ ${c}`, `${k}m ≤ ${c - f}`, `m ≤ ${t}`], mistake: 'inequality-words' });
  } },
  { name: 'draining, at least', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'flip-inequality'], make(r) {
    const s = pick(r, [60, 80, 100]), k = ri(r, 3, 8), d = ri(r, 4, 10), left = s - k * d; if (left <= 0) return null;
    return Object.assign(story('A pool draining', 'Una piscina que se vacía', `A pool holds ${s} gallons and loses ${k} gallons a day. Let d be the days. For which d does it still hold at least ${left} gallons? Write and solve an inequality.`, `Una piscina tiene ${s} galones y pierde ${k} galones al día. Sea d el número de días. ¿Para qué d todavía tiene al menos ${left} galones? Escribe y resuelve una desigualdad.`, `Solve ${s} ${M} ${k}d ≥ ${left}`),
      { solution: [`${s} ${M} ${k}d ≥ ${left}`, `${M}${k}d ≥ ${n(left - s)}`, `d ≤ ${d}`], sample: [`${s} + ${k}d ≥ ${left}`], mistake: 'setup-wrong-operation' });
  } },
  { name: 'average needed', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-mult-div', 'undo-add-sub'], make(r) {
    const a = ri(r, 70, 85), b = ri(r, 72, 90), goal = pick(r, [80, 85]); const need = 3 * goal - a - b; if (need > 100 || need < 50) return null;
    return Object.assign(story('A test average', 'Un promedio de exámenes', `Leo scored ${a} and ${b}. Let s be his third score. For his average of three tests to be at least ${goal}, what must s be? Write and solve an inequality.`, `Leo sacó ${a} y ${b}. Sea s su tercera nota. Para que su promedio de tres exámenes sea al menos ${goal}, ¿cuánto debe ser s? Escribe y resuelve una desigualdad.`, `Solve (${a} + ${b} + s)/3 ≥ ${goal}`),
      { solution: [`(${a} + ${b} + s)/3 ≥ ${goal}`, `${a} + ${b} + s ≥ ${3 * goal}`, `s ≥ ${need}`], sample: [`(${a} + ${b} + s)/3 > ${goal}`, `${a} + ${b} + s > ${3 * goal}`, `s > ${need}`], mistake: 'inequality-words' });
  } },
  { name: 'phone minutes', level: 3, topic: 'word', word: true, moves: ['write-equation', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [10, 15, 20]), k = pick(r, [0.5, 0.25, 0.2]), budget = pick(r, [20, 30, 40]); const m = (budget - f) / k; if (m !== Math.round(m)) return null;
    return Object.assign(story('Minutes on a budget', 'Minutos con presupuesto', `A phone plan costs $${f} plus $${cash(k)} a minute. Let m be the minutes. Keep the bill at most $${budget}. Write and solve an inequality for m.`, `Un plan de teléfono cuesta $${f} más $${cash(k)} por minuto. Sea m el número de minutos. Mantén la cuenta como máximo en $${budget}. Escribe y resuelve una desigualdad para m.`, `Solve ${f} + ${dec(k)}m ≤ ${budget}`),
      { solution: [`${f} + ${dec(k)}m ≤ ${budget}`, `${dec(k)}m ≤ ${budget - f}`, `m ≤ ${m}`], sample: [`${f} + ${dec(k)}m ≤ ${budget}`, `${dec(k)}m ≤ ${budget - f}`, `m ≤ ${dec((budget - f) * k)}`], mistake: 'inverse-operation' });
  } }
];

T['lin-interpret-solution'] = [
  { name: 'weeks saved', level: 1, topic: 'word', word: true, moves: ['undo-mult-div'], make(r) {
    const k = ri(r, 4, 12), w = ri(r, 4, 10);
    return Object.assign(story('Weeks of saving', 'Semanas de ahorro', `Sam saves $${k} a week. Let w be the weeks. After how many weeks does he have $${k * w}? Say what your answer means in the story.`, `Sam ahorra $${k} por semana. Sea w el número de semanas. ¿Después de cuántas semanas tiene $${k * w}? Di qué significa tu respuesta en la historia.`, `Solve ${k}w = ${k * w}`),
      { solution: [`${k}w = ${k * w}`, `w = ${w}`], sample: [`${k}w = ${k * w}`, `w = ${k * w - k}`], mistake: 'inverse-operation' });
  } },
  { name: 'miles for the money', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [10, 12, 15]), k = pick(r, [2, 2.5, 3]), m = ri(r, 4, 12), tot = f + k * m;
    return Object.assign(story('Miles for the money', 'Millas por el dinero', `A taxi costs $${f} plus $${cash(k)} a mile. Let m be the miles. How many miles does $${cash(tot)} buy? Say what the answer means (a distance, not dollars).`, `Un taxi cuesta $${f} más $${cash(k)} por milla. Sea m el número de millas. ¿Cuántas millas compran $${cash(tot)}? Di qué significa la respuesta (una distancia, no dólares).`, `Solve ${f} + ${dec(k)}m = ${dec(tot)}`),
      { solution: [`${f} + ${dec(k)}m = ${dec(tot)}`, `${dec(k)}m = ${dec(tot - f)}`, `m = ${m}`], sample: [`${f} + ${dec(k)}m = ${dec(tot)}`, `${dec(k)}m = ${dec(tot + f)}`], mistake: 'move-term-sign' });
  } },
  { name: 'hours of battery', level: 2, topic: 'word', word: true, also: ['lin-ineq-flip'], moves: ['undo-add-sub', 'flip-inequality'], make(r) {
    const s = pick(r, [90, 120, 150]), k = pick(r, [10, 15, 20]), h = ri(r, 3, 6), left = s - k * h; if (left <= 0) return null;
    return Object.assign(story('Battery that lasts', 'Batería que dura', `A phone has ${s} minutes of battery and uses ${k} minutes of it each hour. Let h be the hours. For how long does it keep at least ${left} minutes? Say what the answer means: hours can't be negative.`, `Un teléfono tiene ${s} minutos de batería y gasta ${k} minutos de batería por hora. Sea h el número de horas. ¿Durante cuánto tiempo conserva al menos ${left} minutos? Di qué significa la respuesta: las horas no pueden ser negativas.`, `Solve ${s} ${M} ${k}h ≥ ${left}`),
      { solution: [`${s} ${M} ${k}h ≥ ${left}`, `${M}${k}h ≥ ${n(left - s)}`, `h ≤ ${h}`], sample: [`${s} ${M} ${k}h ≥ ${left}`, `${M}${k}h ≥ ${n(left - s)}`, `h ≥ ${h}`], mistake: 'inequality-flip' });
  } },
  { name: 'people on a trip', level: 1, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const bus = pick(r, [100, 150, 200]), p = ri(r, 8, 15), k = ri(r, 10, 30), tot = bus + p * k;
    return Object.assign(story('A field trip', 'Una excursión', `A field trip costs $${bus} for the bus plus $${p} per student, and this trip cost $${tot}. Let s be the students. How many went, and what does s count?`, `Una excursión cuesta $${bus} por el autobús más $${p} por estudiante, y esta excursión costó $${tot}. Sea s el número de estudiantes. ¿Cuántos fueron, y qué cuenta s?`, `Solve ${bus} + ${p}s = ${tot}`),
      { solution: [`${bus} + ${p}s = ${tot}`, `${p}s = ${tot - bus}`, `s = ${k}`], sample: [`${bus} + ${p}s = ${tot}`, `${p}s = ${tot - bus}`, `s = ${tot - bus - p}`], mistake: 'inverse-operation' });
  } },
  { name: 'temperature time', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const s = ri(r, 10, 30), k = ri(r, 2, 5), h = ri(r, 3, 9), e = s - k * h;
    return Object.assign(story('Below zero', 'Bajo cero', `At noon it was ${s}°F and the temperature fell ${k}°F an hour. Let h be the hours after noon. When was it ${n(e)}°F? Say what h means as a time of day.`, `Al mediodía había ${s} °F y la temperatura bajó ${k} °F por hora. Sea h el número de horas después del mediodía. ¿Cuándo hubo ${n(e)} °F? Di qué significa h como hora del día.`, `Solve ${s} ${M} ${k}h = ${n(e)}`),
      { solution: [`${s} ${M} ${k}h = ${n(e)}`, `${M}${k}h = ${n(e - s)}`, `h = ${h}`], sample: [`${s} ${M} ${k}h = ${n(e)}`, `${M}${k}h = ${n(e - s)}`, `h = ${n(-h)}`], mistake: 'sign-slip' });
  } },
  { name: 'rows of chairs', level: 3, topic: 'word', word: true, also: ['lin-distribute'], moves: ['distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 4, 9), b = ri(r, 1, 3), c = ri(r, 6, 12), tot = k * (c + b);
    return Object.assign(story('Chairs in rows', 'Sillas en filas', `A hall has ${k} rows with c chairs each plus ${b} extra chairs per row, ${tot} chairs in all. What is c? Say what your answer counts.`, `Un salón tiene ${k} filas con c sillas cada una más ${b} sillas extra por fila, ${tot} sillas en total. ¿Cuánto es c? Di qué cuenta tu respuesta.`, `Solve ${k}(c + ${b}) = ${tot}`),
      { solution: [`${k}(c + ${b}) = ${tot}`, `${k}c + ${k * b} = ${tot}`, `${k}c = ${tot - k * b}`, `c = ${c}`], sample: [`${k}(c + ${b}) = ${tot}`, `${k}c + ${b} = ${tot}`], mistake: 'distribute-partial' });
  } },
  { name: 'pages left', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const total = pick(r, [180, 240, 300]), k = pick(r, [15, 20, 30]), d = ri(r, 3, 8), left = total - k * d;
    return Object.assign(story('Pages left to read', 'Páginas por leer', `A book has ${total} pages and Mia reads ${k} a day. Let d be the days. After how many days are ${left} pages left, and what does d count?`, `Un libro tiene ${total} páginas y Mia lee ${k} al día. Sea d el número de días. ¿Después de cuántos días quedan ${left} páginas, y qué cuenta d?`, `Solve ${total} ${M} ${k}d = ${left}`),
      { solution: [`${total} ${M} ${k}d = ${left}`, `${M}${k}d = ${n(left - total)}`, `d = ${d}`], sample: [`${total} ${M} ${k}d = ${left}`, `${M}${k}d = ${n(left + total)}`], mistake: 'move-term-sign' });
  } },
  { name: 'equal plans', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const f = pick(r, [12, 18, 24, 36]), a = ri(r, 2, 5), b = a + pick(r, [2, 3, 4, 6]); if (f % (b - a)) return null; const m = f / (b - a);
    return Object.assign(story('Same cost, which month', 'Mismo costo, qué mes', `Plan A costs $${f} plus $${a} a month and Plan B costs $${b} a month. Let m be the months. When do they cost the same? Say what the answer means for a person choosing a plan.`, `El plan A cuesta $${f} más $${a} al mes y el plan B cuesta $${b} al mes. Sea m el número de meses. ¿Cuándo cuestan lo mismo? Di qué significa la respuesta para alguien que elige un plan.`, `Solve ${f} + ${a}m = ${b}m`),
      { solution: [`${f} + ${a}m = ${b}m`, `${f} = ${b - a}m`, `m = ${m}`], sample: [`${f} + ${a}m = ${b}m`, `${f} = ${b + a}m`], mistake: 'move-term-sign' });
  } }
];

T['lin-ineq-compound'] = [
  { name: 'add in the middle', level: 1, topic: 'inequality', moves: ['undo-add-sub'], make(r) {
    const b = ri(r, 1, 6), lo = -ri(r, 1, 5), hi = ri(r, 2, 8);
    return { text: `Solve ${n(lo + b)} < x + ${b} < ${hi + b}`, solution: [`${n(lo)} < x < ${hi}`], sample: [`${n(lo)} < x < ${hi + b}`], mistake: 'one-side-only' };
  } },
  { name: 'two steps in the middle', level: 2, topic: 'inequality', moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const a = ri(r, 2, 4), b = ri(r, 1, 6), lo = ri(r, 1, 4), hi = ri(r, lo + 2, 9);
    return { text: `Solve ${n(a * lo - b)} < ${a}x ${M} ${b} ≤ ${a * hi - b}`, solution: [`${a * lo} < ${a}x ≤ ${a * hi}`, `${lo} < x ≤ ${hi}`], sample: [`${a * lo} < ${a}x ≤ ${a * hi}`, `${lo} < x ≤ ${a * hi}`], mistake: 'one-side-only' };
  } },
  { name: 'negative coefficient', level: 3, topic: 'inequality', moves: ['undo-add-sub', 'flip-inequality', 'rewrite-form'], make(r) {
    const a = ri(r, 2, 3), b = ri(r, 1, 6), lo = -ri(r, 2, 5), hi = ri(r, 2, 5); const L = -a * hi + b, H = -a * lo + b;
    return { text: `Solve ${n(L)} ≤ ${M}${a}x + ${b} < ${n(H)}`, solution: [`${n(L - b)} ≤ ${M}${a}x < ${n(H - b)}`, `${hi} ≥ x > ${n(lo)}`, `${n(lo)} < x ≤ ${hi}`], sample: [`${n(L - b)} ≤ ${M}${a}x < ${n(H - b)}`, `${n(-hi)} ≤ x < ${n(-lo)}`], mistake: 'inequality-flip' };
  } },
  { name: 'guests', level: 1, topic: 'word', word: true, moves: ['undo-add-sub'], make(r) {
    const s = ri(r, 2, 6), lo = pick(r, [20, 25, 30]), hi = pick(r, [50, 60, 80]);
    return Object.assign(story('Guests and staff', 'Invitados y personal', `A room holds more than ${lo} and at most ${hi} people. ${s} staff are there with g guests. What do we know about g?`, `En un salón caben más de ${lo} y como máximo ${hi} personas. Hay ${s} miembros del personal con g invitados. ¿Qué sabemos de g?`, `Solve ${lo} < g + ${s} ≤ ${hi}`),
      { solution: [`${lo} < g + ${s} ≤ ${hi}`, `${lo - s} < g ≤ ${hi - s}`], sample: [`${lo} < g + ${s} ≤ ${hi}`, `${lo - s} < g ≤ ${hi}`], mistake: 'one-side-only' });
  } },
  { name: 'pool temperature', level: 2, topic: 'word', word: true, moves: ['undo-add-sub', 'undo-mult-div'], make(r) {
    const k = ri(r, 2, 3), b = ri(r, 1, 5), lo = ri(r, 1, 4), hi = ri(r, lo + 2, 8);
    return Object.assign(story('Hours of heating', 'Horas de calentamiento', `A heater warms a pool ${b} degrees as soon as it starts, then ${k} degrees each hour. Let h be the hours. The total rise must be more than ${k * lo + b} and at most ${k * hi + b} degrees. What do we know about h?`, `Un calentador calienta una piscina ${b} grados en cuanto empieza, y luego ${k} grados cada hora. Sea h el número de horas. La subida total debe ser más de ${k * lo + b} y como máximo ${k * hi + b} grados. ¿Qué sabemos de h?`, `Solve ${k * lo + b} < ${k}h + ${b} ≤ ${k * hi + b}`),
      { solution: [`${k * lo + b} < ${k}h + ${b} ≤ ${k * hi + b}`, `${k * lo} < ${k}h ≤ ${k * hi}`, `${lo} < h ≤ ${hi}`], sample: [`${k * lo + b} < ${k}h + ${b} ≤ ${k * hi + b}`, `${k * lo} < ${k}h ≤ ${k * hi}`, `${lo} ≤ h ≤ ${hi}`], mistake: 'inequality-endpoint' });
  } },
  { name: 'cooling', level: 3, topic: 'word', word: true, moves: ['undo-add-sub', 'flip-inequality', 'rewrite-form'], make(r) {
    const s = pick(r, [60, 70, 80]), k = ri(r, 2, 4), lo = ri(r, 2, 4), hi = ri(r, lo + 2, 8); const L = s - k * hi, H = s - k * lo;
    return Object.assign(story('A cooling drink', 'Una bebida que se enfría', `A drink starts at ${s}°F and cools ${k}°F a minute. Let m be the minutes. When is it at least ${L}°F and less than ${H}°F?`, `Una bebida empieza a ${s} °F y se enfría ${k} °F por minuto. Sea m el número de minutos. ¿Cuándo está al menos a ${L} °F y a menos de ${H} °F?`, `Solve ${L} ≤ ${s} ${M} ${k}m < ${H}`),
      { solution: [`${L} ≤ ${s} ${M} ${k}m < ${H}`, `${n(L - s)} ≤ ${M}${k}m < ${n(H - s)}`, `${hi} ≥ m > ${lo}`, `${lo} < m ≤ ${hi}`], sample: [`${L} ≤ ${s} ${M} ${k}m < ${H}`, `${n(L - s)} ≤ ${M}${k}m < ${n(H - s)}`, `${n(-hi)} ≤ m < ${n(-lo)}`], mistake: 'inequality-flip' });
  } }
];

module.exports = T;
module.exports.dropped = dropped;
module.exports.helpers = { M, n, ri, pick, nz, gcd, fr, tm, lin, linR, eq, dec, cash, story, SUP, plural, seq, aAn };
// part 2 (the other units): scripts/content-templates-part2*.js reuse the helpers above, so they load after the exports
[require('./content-templates-part2.js'), require('./content-templates-part2-quad.js'), require('./content-templates-part2-rest.js'),
  require('./content-templates-part3-ext2.js'),
  require('./content-templates-part3-ext7.js'),
  require('./content-templates-part3-ext7b.js'),
  require('./content-templates-part3-ext10.js'),
  require('./content-templates-part3-ext11.js'),
  require('./content-templates-part3-ext12.js')].forEach((part) => {
  Object.keys(part.T || {}).forEach((id) => { T[id] = part.T[id]; });
  Object.keys(part.dropped || {}).forEach((id) => { dropped[id] = part.dropped[id]; });
});
[require('./content-templates-part3-ext1.js')].forEach((part) => { Object.keys(part.T || {}).forEach((id) => { T[id] = (Object.prototype.hasOwnProperty.call(T, id) ? T[id] : []).concat(part.T[id]); delete dropped[id]; }); Object.keys(part.dropped || {}).forEach((id) => { dropped[id] = part.dropped[id]; }); });   // part 3, extension 1 (equations with more than one letter)
((part) => { Object.keys(part.T).forEach((id) => { T[id] = part.T[id]; delete dropped[id]; }); })(require('./content-templates-part3-ext8.js'));   // part 3, extension 8 (rounding)
((part) => { Object.keys(part.T).forEach((id) => { T[id] = part.T[id]; delete dropped[id]; }); })(require('./content-templates-part4-ext13.js'));   // part 4, extension 13 (data lists)
((part) => { Object.keys(part.T).forEach((id) => { T[id] = part.T[id]; delete dropped[id]; }); })(require('./content-templates-part4-ext9.js'));   // part 4, item 14 (extension 9: meaning questions)
((part) => { Object.keys(part.T).forEach((id) => { T[id] = part.T[id]; delete dropped[id]; }); })(require('./content-templates-part4-ext6.js'));   // Part 4, item 15a, extension 6 (graphs)
// step A2: the twelve skills' own questions (`own: true`), after every other template of the skill; `examples`: three written worked examples
((part) => { Object.keys(part.T).forEach((id) => { T[id] = T[id].concat(part.T[id]); T[id].ownExamples = part.T[id].examples; }); })(require('./content-templates-a2.js'));
