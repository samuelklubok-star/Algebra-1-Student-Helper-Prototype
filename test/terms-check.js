/*
 * Checks for StepCheck.terms() (the written terms the pictures are drawn from), used by test/run.js.
 *  - summary(T): the result as short strings, the same form the hand cases in test/cases.js use.
 *  - problems(T, input): every rule a result must keep (spans, values, groups, kinds); [] when all hold.
 *  - generated(n, seed): n expressions written the way students write them, from known terms; terms() must
 *    give back the same terms, and every result must keep the rules.
 *  - corpus(): every line of the practice problems and of the real-work set is either read (keeping the
 *    rules) or refused with a known reason, never 'mismatch'.
 */
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');

const REASONS = ['product-of-groups', 'letter-times-group', 'power-of-group', 'nested-groups', 'letter-in-denominator',
  'divide-by-zero', 'exponent', 'two-letters-in-term', 'function', 'number', 'several-parts', 'words', 'not-equal',
  'empty', 'mismatch'];
const knownReason = (r) => REASONS.includes(r) || /^unreadable:[a-z-]+$/.test(r);

const q = (x) => (x.d === 1 ? String(x.n) : x.n + '/' + x.d);
const allTerms = (T) => T.sides.reduce((a, sd) => a.concat(sd.terms), []);
const allGroups = (T) => T.sides.reduce((a, sd) => a.concat(sd.groups), []);

// "text | coef | like | value | notes": value only when it differs from coef; notes start with how the
// number was written when that isn't a whole number
function termLine(t) {
  const notes = (t.written !== 'integer' ? [t.written] : []).concat(t.notes);
  const out = [t.text, q(t.coef), t.like];
  if (q(t.value) !== q(t.coef) || notes.length) out.push(q(t.value) !== q(t.coef) ? q(t.value) : '');
  if (notes.length) out.push(notes.join(', '));
  return out.join(' | ').replace(/ \|  \| /, ' | | ');
}
// "text | sign | multiplier | term ids | flags"
function groupLine(T, g) {
  const flags = (g.paren ? [] : ['no-paren']).concat(g.divided ? ['divided'] : []);
  return [T.normalized.slice(g.start, g.end), String(g.sign), q(g.multiplier), g.termIds.join(' ')].concat(flags.length ? [flags.join(', ')] : []).join(' | ');
}
// a group's numbers as written, "text | value | flags": "4 | 4", "2 | 2 | divide", "0.5 | 1/2 | decimal"
function numberLine(T, k) {
  const flags = (k.den ? ['divide'] : []).concat(k.written !== 'integer' ? [k.written] : []);
  return [T.normalized.slice(k.start, k.end), q(k.q)].concat(flags.length ? [flags.join(', ')] : []).join(' | ');
}
function summary(T) {
  if (!T.ok) return { reason: T.reason, at: T.normalized.slice(T.at.start, T.at.end) };
  return {
    kind: T.kind,
    sides: T.sides.map((sd) => sd.terms.map(termLine)),
    groups: allGroups(T).map((g) => groupLine(T, g)),
    numbers: allGroups(T).map((g) => (g.numbers || []).map((k) => numberLine(T, k))),
    likes: T.sides.map((sd) => sd.likes.map((k) => k.like + ' | ' + q(k.total)))
  };
}
// one line of text for the report
function oneLine(T) {
  if (!T.ok) return 'refused: ' + T.reason + (T.at && T.at.end > T.at.start ? ' at "' + T.normalized.slice(T.at.start, T.at.end) + '"' : '');
  const groupOf = {};
  allGroups(T).forEach((g) => { groupOf[g.id] = g; });
  return T.sides.map((sd) => {
    const out = [];
    let open = null;
    sd.terms.forEach((t) => {
      if (t.group !== open) {
        if (open) out.push(']');
        open = t.group;
        if (open) { const g = groupOf[open]; out.push('[' + (g.sign < 0 ? '−' : '+') + (q(g.multiplier) !== '1' ? '×' + q(g.multiplier) : '') + (g.divided ? ' divided' : '') + (g.paren ? '' : ' no parentheses') + ':'); }
      }
      const val = q(t.value) !== q(t.coef) ? ' → ' + q(t.value) : '';
      out.push('“' + t.text + '” ' + q(t.coef) + (t.like === '1' ? '' : ' ' + t.like) + val + (t.notes.length ? ' (' + t.notes.join(', ') + ')' : ''));
    });
    if (open) out.push(']');
    return out.join(' ');
  }).join('  ' + T.ops.join(' ') + '  ');
}

const lowest = (x) => x && Number.isInteger(x.n) && Number.isInteger(x.d) && x.d > 0 && gcd(x.n, x.d) === 1;
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
const mul = (a, b) => ({ n: a.n * b.n, d: a.d * b.d });
const same = (a, b) => a.n * b.d === b.n * a.d;

// Every rule a result must keep. input: what terms() was given (to compare with the engine's own reading).
function problems(T, input) {
  const out = [];
  if (!T || typeof T !== 'object') return ['no result'];
  if (!T.ok) {
    if (!knownReason(T.reason)) out.push('unknown reason ' + T.reason);
    if (!T.at || T.at.start < 0 || T.at.end > T.normalized.length || T.at.start > T.at.end) out.push('bad at');
    return out;
  }
  const s = T.normalized, owner = new Array(s.length).fill(null);
  const mark = (a, b, who) => {
    if (a < 0 || b > s.length || a > b) { out.push(who + ' span out of the line'); return; }
    for (let i = a; i < b; i++) { if (owner[i] !== null) out.push(`overlap at ${i}: ${owner[i]} and ${who}`); owner[i] = who; }
  };
  if (T.version !== 1) out.push('version');
  const letters = [...new Set(allTerms(T).filter((t) => t.variable).map((t) => t.variable))].sort();
  if (letters.join() !== T.variables.join()) out.push('variables');
  if (T.ops.length !== T.sides.length - 1 || T.kind !== (T.sides.length === 1 ? 'expr' : T.ops.every((o) => o === '=') ? 'equation' : 'inequality')) out.push('kind / ops');
  const ids = new Set();
  T.sides.forEach((sd, si) => {
    const groupOf = {};
    sd.groups.forEach((g, gi) => {
      if (g.id !== 'g' + si + '.' + gi) out.push('group id ' + g.id);
      groupOf[g.id] = g;
      if (g.sign !== 1 && g.sign !== -1) out.push(g.id + ' sign');
      if (!lowest(g.multiplier) || !lowest(g.factor) || !same(g.factor, { n: g.sign * g.multiplier.n, d: g.multiplier.d })) out.push(g.id + ' factor is not sign × multiplier');
      if (g.parent !== null) out.push(g.id + ' parent');
      if (g.paren !== (g.open >= 0) || (g.open >= 0) !== (g.close >= 0)) out.push(g.id + ' parentheses');
      if (g.open >= 0 && (s[g.open] !== '(' || s[g.close] !== ')')) out.push(g.id + ' open/close are not parentheses');
      if (!g.termIds.length) out.push(g.id + ' has no terms');
      // the numbers written next to the parentheses, in written order: they multiply (or divide, den) to the
      // multiplier, each sits in the group outside its parentheses, and only a group with parentheses has any
      if (!Array.isArray(g.numbers)) out.push(g.id + ' numbers');
      else {
        let prod = { n: 1, d: 1 }, at = g.start;
        g.numbers.forEach((k, ki) => {
          const where = g.id + ' number ' + ki;
          if (!lowest(k.q) || (k.den && k.q.n === 0)) out.push(where + ' value');
          if (!['integer', 'decimal', 'fraction'].includes(k.written)) out.push(where + ' written');
          if (k.den !== true && k.den !== false) out.push(where + ' den');
          if (!(k.start >= at && k.end > k.start && k.end <= g.end) || (g.open >= 0 && k.start < g.close + 1 && k.end > g.open)) out.push(where + ' span');
          if (!/[0-9]/.test(s.slice(k.start, k.end))) out.push(where + ' span has no number');
          at = k.end;
          prod = k.den ? { n: prod.n * k.q.d * Math.sign(k.q.n), d: prod.d * Math.abs(k.q.n) } : mul(prod, k.q);
        });
        if (!same(prod, g.multiplier)) out.push(g.id + ' numbers do not multiply to the multiplier');
        if (g.divided !== g.numbers.some((k) => k.den)) out.push(g.id + ' divided but no number divides');
        if (!g.paren && g.numbers.length) out.push(g.id + ' numbers without parentheses');
      }
      const first = sd.terms.find((t) => t.id === g.termIds[0]);
      mark(g.start, g.open >= 0 ? g.open + 1 : (first ? first.start : g.end), g.id);
      if (g.close >= 0) mark(g.close, g.end, g.id);
    });
    sd.terms.forEach((t, ti) => {
      if (t.id !== 't' + si + '.' + ti) out.push('term id ' + t.id);
      ids.add(t.id);
      mark(t.start, t.end, t.id);
      if (s.slice(t.start, t.end) !== t.text) out.push(t.id + ' text is not its span');
      if (t.start < sd.start || t.end > sd.end) out.push(t.id + ' outside its side');
      if (!lowest(t.coef) || !lowest(t.value)) out.push(t.id + ' numbers not in lowest terms');
      const g = t.group === null ? null : groupOf[t.group];
      if (t.group !== null && (!g || !g.termIds.includes(t.id))) out.push(t.id + ' group');
      if (g && (t.start < g.start || t.end > g.end)) out.push(t.id + ' outside its group');
      if (!same(t.value, g ? mul(t.coef, g.factor) : t.coef)) out.push(t.id + ' value is not coef × factor');
      const like = t.power === 0 ? '1' : t.variable + (t.power === 1 ? '' : '^' + t.power);
      if (t.like !== like || (t.power === 0) !== (t.variable === null)) out.push(t.id + ' like');
      if (!['integer', 'decimal', 'fraction'].includes(t.written)) out.push(t.id + ' written');
    });
    sd.groups.forEach((g) => g.termIds.forEach((id) => { const t = sd.terms.find((x) => x.id === id); if (!t || t.group !== g.id) out.push(g.id + ' termIds'); }));
    // groups hold terms next to each other, in written order
    sd.groups.forEach((g) => {
      const idx = g.termIds.map((id) => sd.terms.findIndex((x) => x.id === id));
      if (idx.some((v, i) => i && v !== idx[i - 1] + 1)) out.push(g.id + ' terms not together');
    });
    // kinds: every term once, totals are the sums of the values (summed with BigInt, so big numbers stay exact)
    const seen = new Set();
    sd.likes.forEach((k) => {
      let tn = 0n, td = 1n;
      k.termIds.forEach((id) => {
        const t = sd.terms.find((x) => x.id === id);
        if (!t || t.like !== k.like || seen.has(id)) out.push('like ' + k.like + ' terms');
        seen.add(id);
        if (t) { tn = tn * BigInt(t.value.d) + BigInt(t.value.n) * td; td *= BigInt(t.value.d); }
      });
      if (!lowest(k.total) || tn * BigInt(k.total.d) !== BigInt(k.total.n) * td) out.push('like ' + k.like + ' total');
    });
    if (seen.size !== sd.terms.length) out.push('likes miss a term');
    const order = [];
    sd.terms.forEach((t) => { if (!order.includes(t.like)) order.push(t.like); });
    if (order.join() !== sd.likes.map((k) => k.like).join()) out.push('likes not in first-appearance order');
  });
  // relation signs belong to no side
  const re = /(<=|>=|!=|<|>|=)/g;
  let m;
  while ((m = re.exec(s))) mark(m.index, m.index + m[0].length, 'relation');
  for (let i = 0; i < s.length; i++) if (owner[i] === null && s[i] !== ' ') out.push(`"${s[i]}" at ${i} is in no term`);
  // the values agree with the engine's own evaluation of the line
  const L = typeof input === 'string' ? S.parseLine(input) : null;
  if (L && L.normalized === s) {
    const exs = L.kind === 'expr' ? [L] : (L.parts && L.parts[0] ? L.parts[0].sides : []);
    if (exs.length !== T.sides.length) out.push('number of sides');
    else exs.forEach((ex, si) => {
      [-2.5, -1, 0, 1, 2, 3.7].forEach((v) => {
        const want = S._internal.evalAt(ex, v);
        const got = T.sides[si].terms.reduce((a, t) => a + (t.value.n / t.value.d) * Math.pow(v, t.power), 0);
        if (!(Math.abs(want - got) <= 1e-9 * Math.max(1, Math.abs(want)))) out.push(`side ${si} at ${v}: engine ${want}, terms ${got}`);
      });
    });
  }
  return [...new Set(out)];
}

// ------------------------------------------------------------------ generated expressions
// mulberry32: a small random number generator with a fixed seed, so every run makes the same expressions
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generated(N, seed) {
  const r = rng(seed);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const MINUS = ['-', '-', '−', '–'];
  const sp = () => pick(['', ' ', ' ']);
  // coefficients as written: whole numbers (some 0 and ±1), decimals, fractions
  const COEFS = [1, 1, 1, 2, 3, 4, 5, 7, 12, 0, '0.5', '1.5', '2.5', '0.25', '0.1', '1/2', '2/3', '3/4'];
  const exact = (c) => {
    if (typeof c === 'number') return { n: c, d: 1 };
    if (c.indexOf('/') >= 0) { const [n, d] = c.split('/').map(Number); return { n, d }; }
    const frac = c.split('.')[1] || '';
    const d = Math.pow(10, frac.length), n = Math.round(Number(c) * d), g = gcd(n, d);
    return { n: n / g, d: d / g };
  };
  // one term without its sign: { text, coef (positive, exact), power }
  function body(v) {
    const c = pick(COEFS), p = pick([0, 1, 1, 1, 2, 2, 3]);
    const vp = p === 0 ? '' : p === 1 ? v : p === 2 ? pick([v + '^2', v + '²', v + '*' + v, v + '·' + v]) : pick([v + '^3', v + '³']);
    let text;
    if (p === 0) text = c === '1/2' ? pick(['1/2', '½']) : String(c);
    else if (c === 1) text = vp;
    else if (typeof c === 'number') text = c + pick(['', '', ' ', '*', '·']) + vp;
    else if (c === '1/2') text = pick(['1/2' + vp, '½' + vp, '(1/2)' + vp, ...(p === 1 ? [v + '/2'] : [])]);
    else if (c === '2/3') text = pick(['(2/3)' + vp, '2' + vp + '/3']);
    else if (c === '3/4') text = '(3/4)' + vp;
    else text = c + vp;
    return { text, coef: exact(c), power: p };
  }
  // one term with its sign: the first term of a sum gets only a minus, later ones + or − in several ways
  function signed(v, first) {
    const b = body(v), neg = r() < 0.4;
    const coef = neg ? { n: -b.coef.n, d: b.coef.d } : b.coef;
    let text;
    if (first) text = (neg ? pick(MINUS) : '') + b.text;
    else if (!neg) text = sp() + '+' + sp() + b.text;
    else {
      const form = r();
      if (form < 0.75) text = sp() + pick(MINUS) + sp() + b.text;
      else if (form < 0.88) text = sp() + '+' + sp() + pick(MINUS) + b.text;        // + −3 (double sign)
      else text = sp() + '+' + sp() + '(' + pick(MINUS) + b.text + ')';               // + (−3)
    }
    return { text, coef, power: b.power };
  }
  // the terms of a sum, written one after another; returns { text, terms: [{ coef, power }] }
  function sum(v, n) {
    let text = '';
    const terms = [];
    for (let k = 0; k < n; k++) { const t = signed(v, k === 0); text += t.text; terms.push({ coef: t.coef, power: t.power, group: null }); }
    return { text, terms };
  }
  // one side: loose terms, groups and flips
  function side(v) {
    let text = '';
    const terms = [];
    const n = 1 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const kind = r(), first = k === 0;
      if (kind < 0.55 || (first && kind < 0.7) || (first && kind >= 0.85)) {
        const t = signed(v, first);
        text += t.text;
        terms.push({ coef: t.coef, power: t.power, group: null });
      } else if (kind < 0.85) {
        // a group: sign, number, parentheses
        let inner = sum(v, 1 + Math.floor(r() * 3));
        // (2/3) on its own is one number, not a group (see wtFractionParen in the engine): give it company
        if (/^\d+\/\d+$/.test(inner.text)) inner = sum(v, 2);
        const form = pick(['paren', 'minus', 'k', 'k', 'negk', 'divided']);
        const k1 = pick([2, 3, 5]);
        let gtext, sign = 1, mult = { n: 1, d: 1 }, lead = first ? '' : sp() + '+' + sp();
        if (form === 'paren') gtext = '(' + inner.text + ')';
        else if (form === 'minus') { sign = -1; gtext = (first ? pick(MINUS) : '') + '(' + inner.text + ')'; if (!first) lead = sp() + pick(MINUS) + sp(); }
        else if (form === 'k') {
          if (r() < 0.5) { sign = -1; if (first) gtext = pick(MINUS) + k1 + '(' + inner.text + ')'; else { lead = sp() + pick([pick(MINUS) + sp(), '+' + sp() + pick(MINUS)]); gtext = k1 + '(' + inner.text + ')'; } }
          else gtext = k1 + pick(['', '*']) + '(' + inner.text + ')';
          mult = { n: k1, d: 1 };
        } else if (form === 'negk') { gtext = '(' + pick(MINUS) + k1 + ')(' + inner.text + ')'; mult = { n: -k1, d: 1 }; }
        else { gtext = '(' + inner.text + ')/' + k1; mult = { n: 1, d: k1 }; if (!first && r() < 0.5) { lead = sp() + pick(MINUS) + sp(); sign = -1; } }
        text += lead + gtext;
        // one term in plain parentheses, (−3), is a term, not a group
        const plain = form === 'paren' && inner.terms.length === 1;
        inner.terms.forEach((t) => terms.push({ coef: t.coef, power: t.power, group: plain ? null : { sign, mult } }));
      } else {
        // a flip: x − (−3), x − (3x), x − −3
        const b = body(v), neg = r() < 0.6;
        const coef = neg ? { n: -b.coef.n, d: b.coef.d } : b.coef;
        if (neg && r() < 0.4) text += sp() + pick(MINUS) + sp() + pick(MINUS) + b.text;
        else text += sp() + pick(MINUS) + sp() + '(' + (neg ? pick(MINUS) : '') + b.text + ')';
        // x − (2/3) subtracts one number: a plain term
        if (!neg && /^\d+\/\d+$/.test(b.text)) terms.push({ coef: { n: -coef.n, d: coef.d }, power: b.power, group: null });
        else terms.push({ coef, power: b.power, group: { sign: -1, mult: { n: 1, d: 1 } } });
      }
    }
    return { text, terms };
  }
  const fails = [];
  let ok = 0;
  for (let it = 0; it < N; it++) {
    const v = pick(['x', 'x', 'x', 'y', 'n']);
    const sides = [side(v)];
    let text = sides[0].text;
    if (r() < 0.15) { const op = pick(['=', '=', '<', '<=', '>', '>=', '≤', '≥']); const b = side(v); sides.push(b); text += ' ' + op + ' ' + b.text; }
    const T = S.terms(text);
    const why = [];
    if (!T.ok) why.push('refused: ' + T.reason);
    else {
      why.push(...problems(T, text));
      if (T.sides.length !== sides.length) why.push('sides');
      else T.sides.forEach((sd, si) => {
        const want = sides[si].terms;
        if (sd.terms.length !== want.length) { why.push(`side ${si}: ${sd.terms.length} terms, want ${want.length}`); return; }
        sd.terms.forEach((t, i) => {
          const w = want[i], g = t.group ? sd.groups.find((x) => x.id === t.group) : null;
          const wv = w.group ? mul(w.coef, { n: w.group.sign * w.group.mult.n, d: w.group.mult.d }) : w.coef;
          if (!same(t.coef, w.coef) || t.power !== w.power || !same(t.value, wv)) why.push(`${t.id} "${t.text}": coef ${q(t.coef)} power ${t.power} value ${q(t.value)}, want ${q(w.coef)} ${w.power} ${q(wv)}`);
          if (!!g !== !!w.group || (g && (g.sign !== w.group.sign || !same(g.multiplier, w.group.mult)))) why.push(`${t.id} "${t.text}": group ${g ? g.sign + ' ' + q(g.multiplier) : 'none'}, want ${w.group ? w.group.sign + ' ' + q(w.group.mult) : 'none'}`);
        });
      });
    }
    if (why.length) fails.push(JSON.stringify(text) + ': ' + why.slice(0, 3).join('; '));
    else ok++;
  }
  return { n: N, ok, fails };
}

// shapes that must be refused, each with its reason, around ordinary terms
function refusals(N, seed) {
  const r = rng(seed);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const inner = () => pick(['x + 1', 'x - 2', '2x + 3', 'x^2 - x', '3 - x', '-x + 4']);
  const FORMS = [
    () => ['(' + inner() + ')(' + inner() + ')', 'product-of-groups'],
    () => [pick(['', '2', '-3']) + '(' + inner() + ')(' + inner() + ')', 'product-of-groups'],
    () => [pick(['x', '2x', '-x']) + '(' + inner() + ')', 'letter-times-group'],
    () => ['(' + inner() + ')' + pick(['x', '*x']), 'letter-times-group'],
    () => ['(' + inner() + ')' + pick(['^2', '²', '^3']), 'power-of-group'],
    () => [pick(['2', '-', '']) + '(' + inner() + ' + ' + pick(['3', '']) + '(' + inner() + '))', 'nested-groups'],
    () => ['2(x ' + pick(['-', '−']) + ' ' + pick(['-3', '(-3)', '(3)', '-x']) + ')', 'nested-groups'],
    () => ['x ' + pick(['-', '−']) + ' ' + pick(['-', '−']) + '(' + inner() + ')', 'nested-groups'],
    () => [pick(['x/x', '3/x', '2x/x', 'x/2x', '3/(x + 1)', 'x/(2x)']), 'letter-in-denominator'],
    () => [pick(['x', '3x']) + '/0', 'divide-by-zero'],
    () => ['x^' + pick(['-1', '(1 + 1)', '0.5', 'x']), 'exponent'],
    () => [pick(['xy', 'x·y', '2x*y', 'x^2y']), null],
    () => [pick(['√x', 'sqrt(x)', 'abs(x)', 'sqrt(4)x']), 'function'],
    () => [pick(['pi x', '2e3x', '3pi']), 'number']
  ];
  const fails = [];
  let ok = 0;
  for (let it = 0; it < N; it++) {
    const f = pick(FORMS)();
    let text = f[0], want = f[1];
    if (want === null) want = /xy/.test(text) ? 'unreadable:symbol' : 'two-letters-in-term';
    const before = pick(['', '3x + ', '-2 + ', 'x - ']), after = pick(['', ' + 4', ' - x']);
    text = before + text + after;
    const T = S.terms(text);
    const why = problems(T, text);
    if (T.ok) why.push('read, want refused ' + want);
    else if (T.reason !== want) why.push('reason ' + T.reason + ', want ' + want);
    if (why.length) fails.push(JSON.stringify(text) + ': ' + why.join('; '));
    else ok++;
  }
  return { n: N, ok, fails };
}

// ------------------------------------------------------------------ the corpus
function corpus() {
  const lines = [];
  D.problems.forEach((p) => {
    const text = p.target || p.text;
    const P = S.analyzeProblem(text);
    if (P.ok && P.body) lines.push({ src: p.id + ' problem', text: P.body });
    ['sample', 'solution'].forEach((k) => {
      const opts = p.story ? { word: true } : undefined;
      const res = S.check(text, p[k], opts);
      (p[k] || []).forEach((l, i) => lines.push({ src: p.id + ' ' + k + ' line ' + (i + 1), text: l, line: res.ok ? res.lines[i] : null }));
    });
  });
  const dir = path.join(__dirname, 'real', 'work');
  fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().forEach((f) => {
    const w = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const res = S.check(w.problem, w.lines);
    (w.lines || []).forEach((l, i) => lines.push({ src: f + ' line ' + (i + 1), text: l, line: res.ok ? res.lines[i] : null }));
  });
  const reasons = {}, fails = [];
  let ok = 0, refused = 0;
  lines.forEach((l) => {
    const T = S.terms(l.text);
    const why = problems(T, l.text);
    if (!T.ok && (T.reason === 'mismatch' || !knownReason(T.reason))) why.push('refused with ' + T.reason);
    // a line from check() gives the same result as its text
    if (l.line && typeof l.line.normalized === 'string') {
      const U = S.terms(l.line);
      if (U.normalized !== l.line.normalized) why.push('line object: normalized text differs');
      else if (S.normalize(l.text) === l.line.normalized && JSON.stringify(U) !== JSON.stringify(T)) why.push('line object reads differently');
    }
    if (T.ok) ok++; else { refused++; reasons[T.reason] = (reasons[T.reason] || 0) + 1; }
    if (why.length) fails.push(l.src + ' ' + JSON.stringify(l.text) + ': ' + why.join('; '));
  });
  return { n: lines.length, ok, refused, reasons, fails };
}

module.exports = { REASONS, knownReason, summary, oneLine, problems, generated, refusals, corpus };
