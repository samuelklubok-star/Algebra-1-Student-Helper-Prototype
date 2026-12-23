/*
 * Slip families (Simplify review K06, piece 7; two more in step Q3): 26 families of common struggling-student slips, 40 synthetic lines each
 * from a fixed seed, and how often the engine names each (never test/real/). The test fails when a family's named count
 * goes below test/slip-families-baseline.json, or its count of wrong names goes above it. `--record` re-records the
 * baseline on purpose (say so in the commit), like test/size-budget.json. Usage: node test/slip-families.js [--record]
 */
'use strict';
const S = require('../src/engine.js');
const D = require('../src/problems.js');
let seed = 20261210;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function judge(text, lines, opts) {
  let r;
  try { r = S.check(text, lines, opts); } catch (e) { return { st: 'throw' }; }
  if (!r.ok) return { st: 'unreadable-problem' };
  const i = r.firstWrong >= 0 ? r.firstWrong : r.firstUnreadable;
  if (i == null || i < 0) return { st: r.state };
  const ln = r.lines[i] || {};
  return { st: r.state, line: i + 1, reason: ln.reason || '', named: r.firstWrong >= 0 ? D.pickMistake(r) : null, msg: (ln.message || '').slice(0, 70) };
}
// each family: gen() -> [problem, lines, expected mistake ids (any), lineOfSlip]
const F = {
  'move-term-sign (ax+b=c -> ax=c+b)': { exp: ['move-term-sign'], gen() { const a = ri(2, 9), x = ri(2, 9), b = ri(2, 12); return [`Solve ${a}x + ${b} = ${a * x + b}`, [`${a}x = ${a * x + b} + ${b}`]]; } },
  'upside-down division (ax=c -> x=a/c)': { exp: ['inverse-operation', 'fraction-divide-flip', 'divided-other-order'], gen() { const a = ri(2, 9), x = ri(2, 9); return [`Solve ${a}x + ${ri(1, 9)} = 0`.replace(/.*/, `Solve ${a}x = ${a * x}`), [`x = ${a}/${a * x}`]]; } },
  'upside-down after a step (ax+b=c; ax=d; x=a/d)': { exp: ['inverse-operation', 'fraction-divide-flip', 'divided-other-order'], gen() { const a = ri(2, 9), x = ri(2, 9), b = ri(2, 12); return [`Solve ${a}x + ${b} = ${a * x + b}`, [`${a}x = ${a * x}`, `x = ${a}/${a * x}`]]; } },
  'distribute first term only': { exp: ['distribute-partial'], gen() { const a = ri(2, 6), b = ri(2, 9), x = ri(1, 6); return [`Solve ${a}(x + ${b}) = ${a * (x + b)}`, [`${a}x + ${b} = ${a * (x + b)}`]]; } },
  'distribute a negative, sign kept': { exp: ['distribute-negative'], gen() { const a = ri(2, 6), b = ri(2, 9), x = ri(1, 6); const c = -a * (x - b); return [`Solve -${a}(x - ${b}) = ${c}`, [`-${a}x - ${a * b} = ${c}`]]; } },
  'combine unlike (ax + b -> (a+b)x)': { exp: ['combine-unlike'], gen() { const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9); return [`Simplify ${a}x + ${b} + ${c}x`, [`${a + b + c}x`]]; } },
  'inequality not flipped': { exp: ['inequality-flip'], gen() { const a = ri(2, 6), x = ri(1, 6), b = ri(1, 9); return [`Solve -${a}x + ${b} < ${-a * x + b}`, [`-${a}x < ${-a * x}`, `x < ${x}`]]; } },
  'divide one term only': { exp: ['divide-one-term'], gen() { const a = ri(2, 6), x = ri(1, 6), b = a * ri(1, 4) + ri(1, a - 1); const c = a * x + b; const q = c % a === 0 ? String(c / a) : c + '/' + a; return [`Solve ${a}x + ${b} = ${c}`, [`x + ${b} = ${q}`]]; } },
  'move x term without its sign (ax+b=cx+d -> (a+c)x+b=d)': { exp: ['move-term-sign'], gen() { const a = ri(4, 9), c = ri(1, 3), x = ri(1, 6), b = ri(1, 9); const d = a * x + b - c * x; return [`Solve ${a}x + ${b} = ${c}x + ${d}`, [`${a + c}x + ${b} = ${d}`]]; } },
  'integer: same sign subtract as opposite (-a - b -> b-a)': { exp: ['sign-slip'], gen() { const a = ri(2, 20), b = ri(2, 20); return [`Simplify -${a} - ${b}`, [`${b - a}`]]; } },
  'integer: dropped negative (a - b, b>a -> b-a)': { exp: ['sign-slip'], gen() { const a = ri(2, 30), b = a + ri(2, 40); return [`Simplify ${a} - ${b}`, [`${b - a}`]]; } },
  'answer only, sign of moved term (ax+b=c -> x=(c+b)/a)': { exp: ['move-term-sign'], gen() { const a = ri(2, 6), x = ri(1, 6), b = a * ri(1, 4); return [`Solve ${a}x + ${b} = ${a * x + b}`, [`x = ${(a * x + 2 * b) / a}`]]; } },
  'product rule: multiplied exponents': { exp: ['exponent-rules'], gen() { const m = ri(2, 6), n = ri(2, 6); return [`Simplify x^${m} · x^${n}`, [`x^${m * n}`]]; } },
  'product rule with coefficients, multiplied exponents': { exp: ['exponent-rules'], gen() { const a = ri(2, 5), b = ri(2, 5), m = ri(2, 5), n = ri(2, 5); return [`Simplify (${a}x^${m})(${b}x^${n})`, [`${a * b}x^${m * n}`]]; } },
  'power of a power: added exponents': { exp: ['exponent-rules'], gen() { const m = ri(2, 6), n = ri(2, 4); return [`Simplify (x^${m})^${n}`, [`x^${m + n}`]]; } },
  'coefficient not raised: (ax^m)^n -> ax^mn': { exp: ['power-skipped-coefficient'], gen() { const a = ri(2, 5), m = ri(2, 4), n = ri(2, 3); return [`Simplify (${a}x^${m})^${n}`, [`${a}x^${m * n}`]]; } },
  'zero exponent as 0': { exp: ['zero-power-is-zero'], gen() { const a = ri(2, 5), k = ri(2, 4), m = ri(2, 5); return [`Simplify (${a * k}x^${m}) ÷ (${k}x^${m})`, [`${a}x^0`, `0`]]; } },
  'fraction coefficient: multiplied by it (p/q x = c -> x = c*p/q)': { exp: ['inverse-operation', 'fraction-clearing'], gen() { const p = ri(2, 4), q = p + ri(1, 3), x = q * ri(1, 4); return [`Solve (${p}/${q})x = ${p * x / q}`, [`x = ${p * x / q * p}/${q}`]]; } },
  'fraction coefficient: divided by the top only': { exp: ['inverse-operation'], gen() { const p = ri(2, 4), q = p + ri(1, 3), x = q * ri(1, 4); const c = p * x / q; return [`Solve (${p}/${q})x = ${c}`, [`x = ${c}/${p}`]]; } },
  'x/a = b -> x = b/a': { exp: ['inverse-operation'], gen() { const a = ri(2, 9), b = ri(2, 9); return [`Solve x/${a} = ${b}`, [`x = ${b}/${a}`]]; } },
  'x - a = b -> x = b - a': { exp: ['move-term-sign', 'inverse-operation'], gen() { const a = ri(2, 9), b = ri(2, 9); return [`Solve x - ${a} = ${b}`, [`x = ${b} - ${a}`]]; } },
  'order of operations: add before multiply': { exp: ['order-of-operations'], gen() { const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9); return [`Simplify ${a} + ${b} · ${c}`, [`${(a + b) * c}`]]; } },
  'evaluate: coefficient squared with the base': { exp: ['order-of-operations', 'negative-square'], gen() { const a = ri(2, 5), v = ri(2, 4); return [`Evaluate ${a}x^2 for x = ${v}`, [`${a * v}^2`]]; } },
  'negative squared without parentheses': { exp: ['negative-square'], gen() { const a = ri(2, 5), v = ri(2, 5); return [`Evaluate x^2 + ${a} for x = -${v}`, [`${-v * v + a}`]]; } },
  // Step Q3 (help-1): the plain numbers of one side put together to another total, the letter terms and the other side
  // right. Last in the list, so the families above draw the numbers they always drew. (b is never c or 2c: −b + c would
  // then be 0, a side that lost its numbers, or −c, the line with −b taken off, which keeps its name one-side-only.)
  'plain numbers, one sign flipped (ax - b - c = d -> ax + (c-b) = d)': { exp: ['combine-numbers'], gen() { const a = ri(2, 9), x = ri(2, 9), c = ri(2, 9); let b = ri(2, 12); while (b === c || b === 2 * c) b = ri(2, 12); const d = a * x - b - c, e = c - b; return [`Solve ${a}x - ${b} - ${c} = ${d}`, [`${a}x ${e > 0 ? '+ ' + e : '- ' + -e} = ${d}`]]; } },
  'plain numbers after combining x terms (ax - b - cx - e = 0 -> (a-c)x - (e-b) = 0)': { exp: ['combine-numbers'], gen() { const c = ri(2, 5), a = c + ri(1, 4), b = ri(2, 6); let e = b + ri(1, 6); while (e === 2 * b) e = b + ri(1, 6); return [`Solve ${a}x - ${b} - ${c}x - ${e} = 0`, [`${a - c === 1 ? '' : a - c}x - ${e - b} = 0`]]; } },
};
const out = {}; const examples = {};
for (const name of Object.keys(F)) {
  const f = F[name]; const tally = { n: 0, flagged: 0, named: 0, catchAll: 0, other: 0, wrongName: 0, notFlagged: 0, unreadable: 0 }; const names = {};
  for (let k = 0; k < 40; k++) {
    const [t, l] = f.gen(); const j = judge(t, l);
    tally.n++;
    if (j.st === 'throw' || j.st === 'unreadable-problem') { tally.unreadable++; continue; }
    if (!j.named) { if (j.reason && /unread/.test(j.st)) tally.unreadable++; else tally.notFlagged++; if (!examples[name]) examples[name] = [t, l, j]; continue; }
    tally.flagged++; names[j.named] = (names[j.named] || 0) + 1;
    if (f.exp.indexOf(j.named) >= 0) tally.named++;
    else if (j.named === 'other') tally.other++;
    else if (j.named === 'sign-slip' || j.named === 'arithmetic') tally.catchAll++;
    else tally.wrongName++;
    if (!examples[name]) examples[name] = [t, l, j];
  }
  out[name] = { ...tally, names };
}
const fs = require('fs'), path = require('path');
const BASE = path.join(__dirname, 'slip-families-baseline.json');
let sumRate = 0, fam = 0;
for (const k of Object.keys(out)) { const o = out[k]; const rate = o.flagged ? o.named / o.flagged : 0; sumRate += rate; fam++; console.log((rate * 100).toFixed(0).padStart(4) + '%  ' + k + '  ' + JSON.stringify(o.names) + (o.notFlagged ? ' notFlagged:' + o.notFlagged : '') + (o.unreadable ? ' unreadable:' + o.unreadable : '')); }
console.log('Slip families: ' + fam + ' families, mean naming rate over flagged lines ' + (sumRate / fam * 100).toFixed(1) + '%');
const now = {}; Object.keys(out).forEach((k) => { now[k] = { named: out[k].named, wrongName: out[k].wrongName }; });
if (process.argv.includes('--record')) { fs.writeFileSync(BASE, JSON.stringify(now, null, 2) + '\n'); console.log('recorded ' + BASE); process.exit(0); }
const base = JSON.parse(fs.readFileSync(BASE, 'utf8')), fails = [];
Object.keys(base).forEach((k) => {
  if (!now[k]) { fails.push(k + ': the family is gone'); return; }
  if (now[k].named < base[k].named) fails.push(`${k}: named ${now[k].named}, below the baseline ${base[k].named}`);
  if (now[k].wrongName > base[k].wrongName) fails.push(`${k}: wrong names ${now[k].wrongName}, above the baseline ${base[k].wrongName}`);
});
fails.forEach((f) => console.log('FAIL ' + f));
console.log(fails.length ? fails.length + ' families got worse (node test/slip-families.js --record re-records on purpose, said in the commit)' : 'Slip families: no family named less or misnamed more than the baseline: all pass');
process.exit(fails.length ? 1 : 0);
