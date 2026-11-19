/*
 * Part 3 templates, extension 12: function notation and transformations (Algebra 1 plan, Part 3, item 12). The engine
 * reads "f(x) = … and g(x) = f(x) + k. Write g(x)." as the plain Simplify problem g's rule stands for (src/engine.js,
 * readFunc), checks each "g(x) = …" line as an expression in x and finishes at g(x) written simplified. It also reads
 * the verb-first form "Simplify g(x) for f(x) = … and g(x) = …" (the form content-gen makes worked examples from),
 * "f(x) = … If g(x) = f(x) + k and g(a) = v, find k." (a Solve problem in k) and "g(x) = f(x + 2). How does the graph
 * of g compare to the graph of f?" (one short phrase: up / down / left / right k, stretched / compressed by k).
 *
 * The typed half of func-transform-vertical, func-transform-horizontal and func-transform-stretch (write the new rule,
 * find k from a value, name the effect on the graph); the graph half (read k off two graphs) comes in Part 4.
 * Planted mistakes: sign-slip (a shift combined with the opposite sign; "down" for "up"), shift-direction (f(x + c)
 * moved the other way), distribute-partial (the number reaches only part of the rule), arithmetic (a value of f
 * worked out off by one). func-evaluate gets no template here (it is not a fill skill: its draws come from the shared
 * stream). Original problems only.
 *
 * A template with `itemOnly: true` is a check-up item only (never a practice problem or a worked example): the
 * comparison "stretched by 3" has no slip the engine names, so it can't be a practice problem with a planted mistake,
 * and "What's next?" has no plan for "find k" when k multiplies f (the plain problem k·(…) = v; src/steps.js).
 */
'use strict';
const H = require('./content-templates.js').helpers;
const { M, n, ri, pick, nz, fr, tm, lin, story, aAn } = H;
const T = {};
const plus = (c) => (c > 0 ? '+ ' + c : M + ' ' + (-c));   // "+ 3" / "− 3"
// "x² + bx + c" (a the number in front of x², b or c may be 0)
const quad = (a, b, c) => tm(a, 'x²') + (b ? ' ' + (b > 0 ? '+ ' : M + ' ') + tm(Math.abs(b), 'x') : '') + (c ? ' ' + plus(c) : '');
// the shift inside f( ): "x + 3" / "x − 3"
const inX = (c) => 'x ' + plus(c);
// a number in an input: "3" / "−3" in parentheses when negative
const par = (v) => (v < 0 ? '(' + n(v) + ')' : String(v));
const ASK = ['How does the graph of g compare to the graph of f?', 'How is the graph of g related to the graph of f?'];
const vertPhrase = (c) => (c > 0 ? 'up ' + c : 'down ' + (-c));
const horizPhrase = (c) => (c > 0 ? 'left ' + c : 'right ' + (-c));

// ======================================================================= functions: f(x) + k
T['func-transform-vertical'] = [
  // ---------------------------------------------------------------- easy: write g(x) for a linear f
  { name: 'write g(x) = f(x) + k', level: 1, topic: 'expression', moves: ['substitute', 'combine-like-terms'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), c = nz(r, -9, 9); if (b + c === 0 || b - c === 0) return null;
    return { text: `f(x) = ${lin(m, b, 'x')} and g(x) = f(x) ${plus(c)}. Write g(x).`,
      solution: [`g(x) = ${lin(m, b, 'x')} ${plus(c)}`, `g(x) = ${lin(m, b + c, 'x')}`],
      sample: [`g(x) = ${lin(m, b, 'x')} ${plus(c)}`, `g(x) = ${lin(m, b - c, 'x')}`], mistake: 'sign-slip' };
  } },
  { name: 'simplify g(x) = f(x) + k', level: 1, topic: 'expression', moves: ['substitute', 'combine-like-terms'], make(r) {
    const m = ri(r, 2, 7), b = nz(r, -9, 9), c = nz(r, -9, 9); if (b + c === 0 || b - c === 0 || Math.abs(b) === Math.abs(c)) return null;
    return { text: `Simplify g(x) for f(x) = ${lin(m, b, 'x')} and g(x) = f(x) ${plus(c)}`,
      solution: [`g(x) = ${lin(m, b, 'x')} ${plus(c)}`, `g(x) = ${lin(m, b + c, 'x')}`],
      sample: [`g(x) = ${lin(m, b, 'x')} ${plus(c)}`, `g(x) = ${lin(m, b - c, 'x')}`], mistake: 'sign-slip' };
  } },
  { name: 'simplify g(x) = k + f(x)', level: 1, topic: 'expression', moves: ['substitute', 'combine-like-terms'], make(r) {
    const m = ri(r, 2, 7), b = -ri(r, 1, 9), c = ri(r, 2, 9); if (b + c === 0 || b - c === 0 || -b === c) return null;
    return { text: `Simplify g(x) for f(x) = ${lin(m, b, 'x')} and g(x) = ${c} + f(x)`,
      solution: [`g(x) = ${c} + ${lin(m, b, 'x')}`, `g(x) = ${lin(m, b + c, 'x')}`],
      sample: [`g(x) = ${c} + ${lin(m, b, 'x')}`, `g(x) = ${lin(m, b - c, 'x')}`], mistake: 'sign-slip' };
  } },
  { name: 'a taller plant (story)', level: 1, topic: 'word', word: true, moves: ['substitute', 'combine-like-terms'], make(r) {
    const m = ri(r, 2, 4), b = ri(r, 3, 9), c = ri(r, 2, 8); if (b === c) return null;
    return Object.assign(story('Two plants', 'Dos plantas',
      `A plant is f(x) = ${lin(m, b, 'x')} cm tall after x weeks. A second plant is always ${c} cm taller, so its height is g(x) = f(x) + ${c}. Write g(x).`,
      `Una planta mide f(x) = ${lin(m, b, 'x')} cm después de x semanas. Una segunda planta siempre mide ${c} cm más, así que su altura es g(x) = f(x) + ${c}. Escribe g(x).`,
      `f(x) = ${lin(m, b, 'x')} and g(x) = f(x) + ${c}. Write g(x).`),
    { solution: [`g(x) = ${lin(m, b, 'x')} + ${c}`, `g(x) = ${lin(m, b + c, 'x')}`],
      sample: [`g(x) = ${lin(m, b, 'x')} + ${c}`, `g(x) = ${lin(m, b - c, 'x')}`], mistake: 'sign-slip' });
  } },
  // ---------------------------------------------------------------- typical: a quadratic f, a shift down, the graph
  { name: 'quadratic f, shift down', level: 2, topic: 'expression', moves: ['substitute', 'combine-like-terms'], make(r) {
    const b = nz(r, -6, 6), c = nz(r, -9, 9), d = ri(r, 2, 9); if (c - d === 0 || c + d === 0 || Math.abs(c) === d) return null;
    return { text: `Simplify g(x) for f(x) = ${quad(1, b, c)} and g(x) = f(x) ${M} ${d}`,
      solution: [`g(x) = ${quad(1, b, c)} ${M} ${d}`, `g(x) = ${quad(1, b, c - d)}`],
      sample: [`g(x) = ${quad(1, b, c)} ${M} ${d}`, `g(x) = ${quad(1, b, c + d)}`], mistake: 'sign-slip' };
  } },
  { name: 'negative shift of a linear f', level: 2, topic: 'expression', moves: ['substitute', 'combine-like-terms'], make(r) {
    const m = nz(r, -6, 6), b = -ri(r, 1, 9), c = -ri(r, 2, 9); if (m === 1 || m === -1 || b === c) return null;
    return { text: `f(x) = ${lin(m, b, 'x')} and g(x) = f(x) ${plus(c)}. Write g(x).`,
      solution: [`g(x) = ${lin(m, b, 'x')} ${plus(c)}`, `g(x) = ${lin(m, b + c, 'x')}`],
      sample: [`g(x) = ${lin(m, b, 'x')} ${plus(c)}`, `g(x) = ${lin(m, b - c, 'x')}`], mistake: 'sign-slip' };
  } },
  { name: 'up or down on the graph', level: 2, topic: 'expression', moves: ['compare'], make(r) {
    const c = nz(r, -9, 9), front = r() < 0.3 && c > 0; if (Math.abs(c) < 2) return null;
    const rule = front ? `${c} + f(x)` : `f(x) ${plus(c)}`;
    return { text: `g(x) = ${rule}. ${pick(r, ASK)}`, solution: [vertPhrase(c)], sample: [vertPhrase(-c)], mistake: 'sign-slip' };
  } },
  // ---------------------------------------------------------------- harder: find k, a longer quadratic
  // find k: the solution puts f(a) into the equation; the sample works f(a) out on a line of its own (a number fact the
  // engine checks) and is one off there, which the engine names arithmetic
  { name: 'find k for f(x) + k', level: 3, topic: 'linear', moves: ['substitute', 'undo-add-sub'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), a = ri(r, 1, 5), k = nz(r, -9, 9), fa = m * a + b, v = fa + k;
    if (fa === 0 || v === 0 || [a, m, b, fa, v].includes(k) || [a, m].includes(fa)) return null;
    return { text: `f(x) = ${lin(m, b, 'x')}. If g(x) = f(x) + k and g(${a}) = ${n(v)}, find k.`,
      solution: [`${n(v)} = ${m}(${a}) ${plus(b)} + k`, `${n(v)} = ${n(fa)} + k`, `k = ${n(k)}`],
      sample: [`f(${a}) = ${n(fa + 1)}`, `${n(v)} = ${n(fa + 1)} + k`, `k = ${n(k - 1)}`], mistake: 'arithmetic', plant: 0 };
  } },
  { name: 'find k with a squared input', level: 3, topic: 'linear', moves: ['substitute', 'power', 'undo-add-sub'], make(r) {
    const a = -ri(r, 1, 4), c = nz(r, -6, 9), k = nz(r, -9, 9), fa = a * a + c, v = fa + k;
    if (fa === 0 || v === 0 || [a, -a, c, fa, v, a * a].includes(k) || c === -a * a + c) return null;
    return { text: `f(x) = ${quad(1, 0, c)}. If g(x) = f(x) + k and g(${n(a)}) = ${n(v)}, find k.`,
      solution: [`${n(v)} = (${n(a)})² ${plus(c)} + k`, `${n(v)} = ${n(fa)} + k`, `k = ${n(k)}`],
      sample: [`f(${n(a)}) = (${n(a)})² ${plus(c)}`, `f(${n(a)}) = ${n(-a * a + c)}`, `${n(v)} = ${n(-a * a + c)} + k`, `k = ${n(v + a * a - c)}`], mistake: 'arithmetic', plant: 1 };
  } },
  { name: 'simplify, longer quadratic', level: 3, topic: 'expression', moves: ['substitute', 'combine-like-terms'], make(r) {
    const a = ri(r, 2, 4), b = nz(r, -7, 7), c = nz(r, -9, 9), d = nz(r, -9, 9); if (c + d === 0 || c - d === 0 || Math.abs(c) === Math.abs(d) || Math.abs(b) === a) return null;
    return { text: `Simplify g(x) for f(x) = ${quad(a, b, c)} and g(x) = f(x) ${plus(d)}`,
      solution: [`g(x) = ${quad(a, b, c)} ${plus(d)}`, `g(x) = ${quad(a, b, c + d)}`],
      sample: [`g(x) = ${quad(a, b, c)} ${plus(d)}`, `g(x) = ${quad(a, b, c - d)}`], mistake: 'sign-slip' };
  } },
  { name: 'a night fare (story)', level: 3, topic: 'word', word: true, moves: ['substitute', 'undo-add-sub'], make(r) {
    const m = ri(r, 2, 3), b = ri(r, 2, 5), a = ri(r, 3, 8), k = ri(r, 2, 6), fa = m * a + b, v = fa + k;
    if ([a, m, b].includes(k)) return null;
    return Object.assign(story('A night fare', 'Una tarifa de noche',
      `A taxi ride of x miles costs f(x) = ${lin(m, b, 'x')} dollars. At night the ride costs k dollars more, so g(x) = f(x) + k. ${aAn(a, true)} ${a}-mile ride at night costs $${v}. What is k?`,
      `Un viaje en taxi de x millas cuesta f(x) = ${lin(m, b, 'x')} dólares. De noche el viaje cuesta k dólares más, así que g(x) = f(x) + k. Un viaje de ${a} millas de noche cuesta $${v}. ¿Cuánto vale k?`,
      `f(x) = ${lin(m, b, 'x')}. If g(x) = f(x) + k and g(${a}) = ${v}, find k.`),
    { solution: [`${v} = ${m}(${a}) + ${b} + k`, `${v} = ${fa} + k`, `k = ${k}`],
      sample: [`f(${a}) = ${fa + 1}`, `${v} = ${fa + 1} + k`, `k = ${k - 1}`], mistake: 'arithmetic', plant: 0 });
  } }
];

// ======================================================================= functions: f(x + k)
T['func-transform-horizontal'] = [
  // ---------------------------------------------------------------- easy: write g(x) for a linear f
  { name: 'write g(x) = f(x + k)', level: 1, topic: 'expression', moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), c = nz(r, -6, 6), t = m * c + b; if (t === 0 || m * c - b === 0 || Math.abs(c) === m || b - m * c === 0) return null;
    return { text: `f(x) = ${lin(m, b, 'x')} and g(x) = f(${inX(c)}). Write g(x).`,
      solution: [`g(x) = ${m}(${inX(c)}) ${plus(b)}`, `g(x) = ${m}x ${plus(m * c)} ${plus(b)}`, `g(x) = ${lin(m, t, 'x')}`],
      sample: [`g(x) = ${m}(${inX(-c)}) ${plus(b)}`, `g(x) = ${m}x ${plus(-m * c)} ${plus(b)}`, `g(x) = ${lin(m, b - m * c, 'x')}`], mistake: 'shift-direction', plant: 0 };
  } },
  { name: 'simplify g(x) = f(x − k), the number reaches one term', level: 1, topic: 'expression', moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), c = -ri(r, 1, 6), t = m * c + b; if (t === 0 || b + c === 0 || -c === m || Math.abs(b) === Math.abs(t)) return null;
    return { text: `Simplify g(x) for f(x) = ${lin(m, b, 'x')} and g(x) = f(${inX(c)})`,
      solution: [`g(x) = ${m}(${inX(c)}) ${plus(b)}`, `g(x) = ${m}x ${plus(m * c)} ${plus(b)}`, `g(x) = ${lin(m, t, 'x')}`],
      sample: [`g(x) = ${m}(${inX(c)}) ${plus(b)}`, `g(x) = ${m}x ${plus(c)} ${plus(b)}`, `g(x) = ${lin(m, b + c, 'x')}`], mistake: 'distribute-partial', plant: 1 };
  } },
  { name: 'simplify g(x) = f(x + k)', level: 1, topic: 'expression', moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const m = ri(r, 2, 6), b = nz(r, -9, 9), c = ri(r, 1, 6), t = m * c + b; if (t === 0 || b - m * c === 0 || c === m || Math.abs(b) === Math.abs(t)) return null;
    return { text: `Simplify g(x) for f(x) = ${lin(m, b, 'x')} and g(x) = f(${inX(c)})`,
      solution: [`g(x) = ${m}(${inX(c)}) ${plus(b)}`, `g(x) = ${m}x ${plus(m * c)} ${plus(b)}`, `g(x) = ${lin(m, t, 'x')}`],
      sample: [`g(x) = ${m}(${inX(-c)}) ${plus(b)}`, `g(x) = ${m}x ${plus(-m * c)} ${plus(b)}`, `g(x) = ${lin(m, b - m * c, 'x')}`], mistake: 'shift-direction', plant: 0 };
  } },
  { name: 'a candle lit later (story)', level: 1, topic: 'word', word: true, moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const H0 = pick(r, [20, 24, 30, 36]), m = ri(r, 2, 3), c = ri(r, 2, 4);
    return Object.assign(story('Two candles', 'Dos velas',
      `A candle is f(x) = ${H0} ${M} ${m}x cm tall x hours after it is lit. A second candle just like it is lit ${c} hours later, so its height is g(x) = f(x ${M} ${c}). Write g(x).`,
      `Una vela mide f(x) = ${H0} ${M} ${m}x cm x horas después de encenderla. Una segunda vela igual se enciende ${c} horas más tarde, así que su altura es g(x) = f(x ${M} ${c}). Escribe g(x).`,
      `f(x) = ${H0} ${M} ${m}x and g(x) = f(x ${M} ${c}). Write g(x).`),
    { solution: [`g(x) = ${H0} ${M} ${m}(x ${M} ${c})`, `g(x) = ${H0} ${M} ${m}x + ${m * c}`, `g(x) = ${H0 + m * c} ${M} ${m}x`],
      sample: [`g(x) = ${H0} ${M} ${m}(x ${M} ${c})`, `g(x) = ${H0} ${M} ${m}x ${M} ${c}`, `g(x) = ${H0 - c} ${M} ${m}x`], mistake: 'distribute-partial', plant: 1 });
  } },
  // ---------------------------------------------------------------- typical: a quadratic f, a negative slope, the graph
  { name: 'quadratic f, shift inside', level: 2, topic: 'expression', moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const d = nz(r, -5, 5), c = nz(r, -9, 9), cc = d * d + c; if (Math.abs(d) < 2 || cc === 0 || Math.abs(c) === Math.abs(d)) return null;
    return { text: `Simplify g(x) for f(x) = ${quad(1, 0, c)} and g(x) = f(${inX(d)})`,
      solution: [`g(x) = (${inX(d)})² ${plus(c)}`, `g(x) = ${quad(1, 2 * d, d * d)} ${plus(c)}`, `g(x) = ${quad(1, 2 * d, cc)}`],
      sample: [`g(x) = (${inX(-d)})² ${plus(c)}`, `g(x) = ${quad(1, -2 * d, d * d)} ${plus(c)}`, `g(x) = ${quad(1, -2 * d, cc)}`], mistake: 'shift-direction', plant: 0 };
  } },
  { name: 'negative slope, shift inside', level: 2, topic: 'expression', moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const m = -ri(r, 2, 5), b = nz(r, -9, 9), c = nz(r, -5, 5), t = m * c + b; if (t === 0 || b - m * c === 0 || Math.abs(c) === -m || Math.abs(b) === Math.abs(t)) return null;
    return { text: `f(x) = ${lin(m, b, 'x')} and g(x) = f(${inX(c)}). Write g(x).`,
      solution: [`g(x) = ${n(m)}(${inX(c)}) ${plus(b)}`, `g(x) = ${n(m)}x ${plus(m * c)} ${plus(b)}`, `g(x) = ${lin(m, t, 'x')}`],
      sample: [`g(x) = ${n(m)}(${inX(-c)}) ${plus(b)}`, `g(x) = ${n(m)}x ${plus(-m * c)} ${plus(b)}`, `g(x) = ${lin(m, b - m * c, 'x')}`], mistake: 'shift-direction', plant: 0 };
  } },
  { name: 'left or right on the graph', level: 2, topic: 'expression', moves: ['compare'], make(r) {
    const c = nz(r, -9, 9); if (Math.abs(c) < 2) return null;
    return { text: `g(x) = f(${inX(c)}). ${pick(r, ASK)}`, solution: [horizPhrase(c)], sample: [horizPhrase(-c)], mistake: 'shift-direction' };
  } },
  // ---------------------------------------------------------------- harder: find k, a quadratic with an x term
  { name: 'find k for f(x − k)', level: 3, topic: 'linear', moves: ['substitute', 'distribute', 'undo-add-sub', 'undo-mult-div'], make(r) {
    const m = ri(r, 2, 5), b = nz(r, -9, 9), a = ri(r, 3, 8), k = ri(r, 1, 6), v = m * (a - k) + b, s = m * a + b;
    if (v === 0 || s === v || [a, m, b, v, s].includes(k) || k === a) return null;
    return { text: `f(x) = ${lin(m, b, 'x')}. If g(x) = f(x ${M} k) and g(${a}) = ${n(v)}, find k.`,
      solution: [`${n(v)} = ${m}(${a} ${M} k) ${plus(b)}`, `${n(v)} = ${m * a} ${M} ${m}k ${plus(b)}`, `${n(v)} = ${n(s)} ${M} ${m}k`, `${m}k = ${n(s - v)}`, `k = ${k}`],
      sample: [`${n(v)} = ${m}(${a} ${M} k) ${plus(b)}`, `${n(v)} = ${m * a} ${M} k ${plus(b)}`, `${n(v)} = ${n(s)} ${M} k`, `k = ${n(s - v)}`], mistake: 'distribute-partial', plant: 1 };
  } },
  { name: 'quadratic with an x term, shift inside', level: 3, topic: 'expression', moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const b = ri(r, 2, 6), c = nz(r, -9, 9), d = nz(r, -4, 4), bx = 2 * d + b, cc = d * d + b * d + c;
    if (bx === 0 || cc === 0 || Math.abs(d) === b || Math.abs(d) < 2) return null;
    return { text: `Simplify g(x) for f(x) = ${quad(1, b, c)} and g(x) = f(${inX(d)})`,
      solution: [`g(x) = (${inX(d)})² + ${b}(${inX(d)}) ${plus(c)}`, `g(x) = ${quad(1, 2 * d, d * d)} + ${b}x ${plus(b * d)} ${plus(c)}`, `g(x) = ${quad(1, bx, cc)}`],
      sample: [`g(x) = (${inX(d)})² + ${b}(${inX(d)}) ${plus(c)}`, `g(x) = ${quad(1, 2 * d, d * d)} + ${b}x ${plus(d)} ${plus(c)}`, `g(x) = ${quad(1, bx, d * d + d + c)}`], mistake: 'distribute-partial', plant: 1 };
  } },
  { name: 'a tank that started early (story)', level: 3, topic: 'word', word: true, moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const m = ri(r, 3, 6), b = pick(r, [10, 15, 20, 25]), c = ri(r, 2, 5);
    return Object.assign(story('An early start', 'Un comienzo temprano',
      `A tank holds f(x) = ${m}x + ${b} liters of water x minutes after a pump starts. A second tank just like it started filling ${c} minutes earlier, so it holds g(x) = f(x + ${c}). Write g(x).`,
      `Un tanque tiene f(x) = ${m}x + ${b} litros de agua x minutos después de que arranca una bomba. Un segundo tanque igual empezó a llenarse ${c} minutos antes, así que tiene g(x) = f(x + ${c}). Escribe g(x).`,
      `f(x) = ${m}x + ${b} and g(x) = f(x + ${c}). Write g(x).`),
    { solution: [`g(x) = ${m}(x + ${c}) + ${b}`, `g(x) = ${m}x + ${m * c} + ${b}`, `g(x) = ${m}x + ${m * c + b}`],
      sample: [`g(x) = ${m}(x + ${c}) + ${b}`, `g(x) = ${m}x + ${c} + ${b}`, `g(x) = ${m}x + ${c + b}`], mistake: 'distribute-partial', plant: 1 });
  } }
];

// ======================================================================= functions: k·f(x)
T['func-transform-stretch'] = [
  // ---------------------------------------------------------------- easy: write g(x) = k·f(x) for a linear f
  { name: 'simplify g(x) = k·f(x)', level: 1, topic: 'expression', moves: ['substitute', 'distribute'], make(r) {
    const c = ri(r, 2, 5), m = ri(r, 2, 6), b = nz(r, -9, 9); if (Math.abs(b) === c || c === m) return null;
    return { text: `Simplify g(x) for f(x) = ${lin(m, b, 'x')} and g(x) = ${c}f(x)`,
      solution: [`g(x) = ${c}(${lin(m, b, 'x')})`, `g(x) = ${lin(c * m, c * b, 'x')}`],
      sample: [`g(x) = ${c}(${lin(m, b, 'x')})`, `g(x) = ${lin(c * m, b, 'x')}`], mistake: 'distribute-partial' };
  } },
  { name: 'write g(x) = k·f(x)', level: 1, topic: 'expression', moves: ['substitute', 'distribute'], make(r) {
    const c = ri(r, 2, 6), m = ri(r, 1, 5), b = -ri(r, 1, 9); if (-b === c || c === m) return null;
    return { text: `f(x) = ${lin(m, b, 'x')} and g(x) = ${c}f(x). Write g(x).`,
      solution: [`g(x) = ${c}(${lin(m, b, 'x')})`, `g(x) = ${lin(c * m, c * b, 'x')}`],
      sample: [`g(x) = ${c}(${lin(m, b, 'x')})`, `g(x) = ${lin(c * m, b, 'x')}`], mistake: 'distribute-partial' };
  } },
  { name: 'simplify g(x) = k·f(x), a minus inside', level: 1, topic: 'expression', moves: ['substitute', 'distribute'], make(r) {
    const c = ri(r, 2, 5), m = ri(r, 2, 6), b = -ri(r, 1, 9); if (-b === c || c === m || -b === m) return null;
    return { text: `Simplify g(x) for f(x) = ${lin(m, b, 'x')} and g(x) = ${c}f(x)`,
      solution: [`g(x) = ${c}(${lin(m, b, 'x')})`, `g(x) = ${lin(c * m, c * b, 'x')}`],
      sample: [`g(x) = ${c}(${lin(m, b, 'x')})`, `g(x) = ${lin(c * m, -c * b, 'x')}`], mistake: 'sign-slip' };
  } },
  { name: 'a family plan (story)', level: 1, topic: 'word', word: true, moves: ['substitute', 'distribute'], make(r) {
    const m = pick(r, [5, 8, 10, 12]), b = pick(r, [15, 20, 25, 30]), c = pick(r, [2, 3]);
    const times = { 2: ['twice as much', 'el doble'], 3: ['three times as much', 'el triple'] }[c];
    return Object.assign(story('A family plan', 'Un plan familiar',
      `A phone plan costs f(x) = ${m}x + ${b} dollars for x months. A family plan always costs ${times[0]}, so g(x) = ${c}f(x). Write g(x).`,
      `Un plan de teléfono cuesta f(x) = ${m}x + ${b} dólares por x meses. Un plan familiar siempre cuesta ${times[1]}, así que g(x) = ${c}f(x). Escribe g(x).`,
      `f(x) = ${m}x + ${b} and g(x) = ${c}f(x). Write g(x).`),
    { solution: [`g(x) = ${c}(${m}x + ${b})`, `g(x) = ${c * m}x + ${c * b}`],
      sample: [`g(x) = ${c}(${m}x + ${b})`, `g(x) = ${c * m}x + ${b}`], mistake: 'distribute-partial' });
  } },
  // ---------------------------------------------------------------- typical: a quadratic f, a fraction in front
  { name: 'quadratic f times k', level: 2, topic: 'expression', moves: ['substitute', 'distribute'], make(r) {
    const c = ri(r, 2, 5), b = nz(r, -6, 6), cc = nz(r, -9, 9); if (Math.abs(b) === c || Math.abs(cc) === c || Math.abs(b) === Math.abs(cc)) return null;
    return { text: `Simplify g(x) for f(x) = ${quad(1, b, cc)} and g(x) = ${c}f(x)`,
      solution: [`g(x) = ${c}(${quad(1, b, cc)})`, `g(x) = ${quad(c, c * b, c * cc)}`],
      sample: [`g(x) = ${c}(${quad(1, b, cc)})`, `g(x) = ${quad(c, b, cc)}`], mistake: 'distribute-partial' };
  } },
  { name: 'half of f', level: 2, topic: 'expression', moves: ['substitute', 'distribute'], make(r) {
    const d = pick(r, [2, 3]), m = ri(r, 1, 4), b = nz(r, -6, 6); if (Math.abs(b) === m || d * b === -1) return null;
    return { text: `Simplify g(x) for f(x) = ${lin(d * m, d * b, 'x')} and g(x) = (1/${d})f(x)`,
      solution: [`g(x) = (1/${d})(${lin(d * m, d * b, 'x')})`, `g(x) = ${lin(m, b, 'x')}`],
      sample: [`g(x) = (1/${d})(${lin(d * m, d * b, 'x')})`, `g(x) = ${lin(m, d * b, 'x')}`], mistake: 'distribute-partial' };
  } },
  { name: 'k·f(x) and a shift', level: 2, topic: 'expression', moves: ['substitute', 'distribute', 'combine-like-terms'], make(r) {
    const c = ri(r, 2, 4), m = ri(r, 2, 5), b = nz(r, -7, 7), d = nz(r, -9, 9); if (c * b + d === 0 || b + d === 0 || Math.abs(b) === c || Math.abs(d) === c || Math.abs(b) === Math.abs(d)) return null;
    return { text: `f(x) = ${lin(m, b, 'x')} and g(x) = ${c}f(x) ${plus(d)}. Write g(x).`,
      solution: [`g(x) = ${c}(${lin(m, b, 'x')}) ${plus(d)}`, `g(x) = ${lin(c * m, c * b, 'x')} ${plus(d)}`, `g(x) = ${lin(c * m, c * b + d, 'x')}`],
      sample: [`g(x) = ${c}(${lin(m, b, 'x')}) ${plus(d)}`, `g(x) = ${lin(c * m, b, 'x')} ${plus(d)}`, `g(x) = ${lin(c * m, b + d, 'x')}`], mistake: 'distribute-partial', plant: 1 };
  } },
  { name: 'write g(x) = k·f(x) for a quadratic', level: 2, topic: 'expression', moves: ['substitute', 'distribute'], make(r) {
    const c = ri(r, 2, 4), a = ri(r, 2, 3), cc = nz(r, -9, 9); if (Math.abs(cc) === c || Math.abs(cc) === a) return null;
    return { text: `f(x) = ${quad(a, 0, cc)} and g(x) = ${c}f(x). Write g(x).`,
      solution: [`g(x) = ${c}(${quad(a, 0, cc)})`, `g(x) = ${quad(c * a, 0, c * cc)}`],
      sample: [`g(x) = ${c}(${quad(a, 0, cc)})`, `g(x) = ${quad(c * a, 0, cc)}`], mistake: 'distribute-partial' };
  } },
  { name: 'stretched or compressed on the graph', level: 2, topic: 'expression', moves: ['compare'], itemOnly: true, make(r) {
    const half = r() < 0.4, c = half ? pick(r, [2, 3, 4]) : ri(r, 2, 6);
    const rule = half ? `(1/${c})f(x)` : `${c}f(x)`;
    return { text: `g(x) = ${rule}. ${pick(r, ASK)}`, solution: [half ? `compressed by 1/${c}` : `stretched by ${c}`], sample: [half ? `stretched by ${c}` : `compressed by ${c}`], mistake: 'other' };
  } },
  // ---------------------------------------------------------------- harder: find k, f(kx), a story
  // a check-up item only (see the top of this file)
  { name: 'find k for k·f(x)', level: 3, topic: 'linear', moves: ['substitute', 'undo-mult-div'], itemOnly: true, make(r) {
    const m = ri(r, 2, 5), b = nz(r, -7, 7), a = ri(r, 1, 4), k = ri(r, 2, 6), fa = m * a + b, v = k * fa;
    if (fa <= 1 || [a, m, b, fa, v].includes(k) || m * a === fa) return null;
    return { text: `f(x) = ${lin(m, b, 'x')}. If g(x) = k·f(x) and g(${a}) = ${v}, find k.`,
      solution: [`${v} = k(${m}(${a}) ${plus(b)})`, `${v} = ${fa}k`, `k = ${k}`],
      sample: [`${v} = k(${m}(${a}) ${plus(b)})`, `${v} = ${m * a}k ${plus(b)}`, `${m * a}k = ${n(v - b)}`, `k = ${fr(v - b, m * a)}`], mistake: 'distribute-partial', plant: 1 };
  } },
  { name: 'f(kx) for a quadratic', level: 3, topic: 'expression', moves: ['substitute', 'power', 'multiply-signed'], make(r) {
    const c = ri(r, 2, 3), b = ri(r, 2, 6), cc = nz(r, 1, 9); if (b === c || cc === c || cc === b) return null;
    return { text: `Simplify g(x) for f(x) = ${quad(1, -b, cc)} and g(x) = f(${c}x)`,
      solution: [`g(x) = (${c}x)² ${M} ${b}(${c}x) + ${cc}`, `g(x) = ${quad(c * c, -b * c, cc)}`],
      sample: [`g(x) = (${c}x)² ${M} ${b}(${c}x) + ${cc}`, `g(x) = ${quad(c * c, b * c, cc)}`], mistake: 'sign-slip' };
  } },
  { name: 'a fraction times a quadratic', level: 3, topic: 'expression', moves: ['substitute', 'distribute'], make(r) {
    const d = pick(r, [2, 3]), a = ri(r, 1, 2), b = nz(r, -4, 4), cc = nz(r, -4, 4); if (Math.abs(b) === Math.abs(cc) || Math.abs(b) === a) return null;
    return { text: `Simplify g(x) for f(x) = ${quad(d * a, d * b, d * cc)} and g(x) = (1/${d})f(x)`,
      solution: [`g(x) = (1/${d})(${quad(d * a, d * b, d * cc)})`, `g(x) = ${quad(a, b, cc)}`],
      sample: [`g(x) = (1/${d})(${quad(d * a, d * b, d * cc)})`, `g(x) = ${quad(a, d * b, d * cc)}`], mistake: 'distribute-partial' };
  } },
  { name: 'a smaller tank (story)', level: 3, topic: 'word', word: true, moves: ['substitute', 'distribute'], make(r) {
    const m = pick(r, [4, 6, 8, 10]), b = pick(r, [20, 30, 40, 50]);
    return Object.assign(story('A smaller tank', 'Un tanque más pequeño',
      `A big tank holds f(x) = ${m}x + ${b} liters of water after x minutes. A small tank always holds half as much, so g(x) = (1/2)f(x). Write g(x).`,
      `Un tanque grande tiene f(x) = ${m}x + ${b} litros de agua después de x minutos. Un tanque pequeño siempre tiene la mitad, así que g(x) = (1/2)f(x). Escribe g(x).`,
      `f(x) = ${m}x + ${b} and g(x) = (1/2)f(x). Write g(x).`),
    { solution: [`g(x) = (1/2)(${m}x + ${b})`, `g(x) = ${m / 2}x + ${b / 2}`],
      sample: [`g(x) = (1/2)(${m}x + ${b})`, `g(x) = ${m / 2}x + ${b}`], mistake: 'distribute-partial' });
  } }
];

module.exports = { T };
