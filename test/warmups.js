/*
 * Checks the warm-up questions (data/warmups.json, small steps part 1, section 1d) in Node.
 * Usage: node test/warmups.js
 *
 *  - every catalog mistake has at least 3 questions, ordered easier to harder (level 1, 2, 3), with no repeats;
 *  - the engine reads every question and finds a correct final answer complete (a word item: the equation checks out);
 *  - no question is a practice problem of the bank (the student is sent back to their own problem after);
 *  - for the mistake types with a planted slip in the bank, that slip typed as a warm-up answer is named the same;
 *  - step D3: for every mistake type on every problem of the bank, the questions the page asks (src/steps.js warmSet)
 *    start at the easiest and none is above the open problem's level; and when a repeated slip opens the warm-up early
 *    (slipRepeats).
 */
'use strict';
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const W = require('../data/warmups.json');
const ST = require('../src/steps.js');
const PG = require('../src/progress.js');
const DG = require('../src/diagnostic.js');
const NXC = require('../src/steps-config.js');
const STR = require('../src/strings.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const ids = Object.keys(W).filter((k) => k !== '_about');
const bank = new Set(D.problems.map((p) => S.normalize(p.target || p.text)));
// the bank and pool problems as src/steps.js reads them: a question that is one of them with its terms in another
// order ("Simplify 1/4 + 1/2" for "Simplify 1/2 + 1/4") is the same problem, and its shown answer would be the student's
const bankRead = D.problems.map((p) => ({ id: p.id, P: ST.readProblem(p.target || p.text) }));
let items = 0;

D.mistakes.forEach((m) => ok(ids.includes(m.id), `${m.id}: has warm-up questions`));
ids.forEach((id) => ok(D.mistakes.some((m) => m.id === id), `${id}: is a catalog mistake`));

// a correct final answer for an item: the engine's own answer text (a solve), the simplified form (an expression),
// the factored form, or the equation itself for a story
function answerFor(P, item) {
  if (item.answer) return item.answer;
  if (item.story) return item.check;
  if (P.kind === 'system') return P.sys.type === 'one' ? `${P.variables[0]} = ${S.fmtNum(P.sys.point[0])}, ${P.variables[1]} = ${S.fmtNum(P.sys.point[1])}` : (P.sys.type === 'none' ? 'no solution' : 'infinitely many solutions');
  if (P.kind === 'expr') return P.answerText;
  if (P.exact) return P.exact.text;
  return P.answerText;
}
ids.forEach((id) => {
  const list = W[id];
  ok(Array.isArray(list) && list.length >= 3, `${id}: at least 3 questions (${list.length})`);
  const levels = list.map((x) => x.level);
  ok(levels.every((l, i) => i === 0 || l >= levels[i - 1]) && levels[0] === 1 && levels.includes(2) && levels.includes(3), `${id}: levels run 1 to 3 (${levels})`);
  ok(new Set(list.map((x) => S.normalize(x.check || x.text))).size === list.length, `${id}: no repeated question`);
  list.forEach((item, i) => {
    items++;
    const text = item.check || item.text, where = `${id} #${i + 1} "${item.story || text}"`;
    const P = S.analyzeProblem(text);
    if (!ok(P.ok, `${where}: reads (${P.messageKey})`)) return;
    ok(!bank.has(S.normalize(text)), `${where}: not a practice problem of the bank`);
    const RP = ST.readProblem(text), same = bankRead.filter((b) => ST.sameProblem(RP, b.P)).map((b) => b.id);
    ok(!same.length, `${where}: not the same problem as a bank or pool problem (${same.join(', ')})`);
    ok(!!item.story === !!item.check, `${where}: a story comes with its check equation`);
    const ans = answerFor(P, item), r = S.check(text, [ans], item.story ? { word: true } : undefined);
    if (item.story) ok(r.ok && r.firstWrong < 0 && r.firstUnreadable < 0 && r.modelIndex === 0, `${where}: its own equation checks out (${r.state})`);
    else ok(r.ok && r.state === 'complete', `${where}: the answer "${ans}" is complete (${r.state})`);
  });
});

// in Spanish: a story has its Spanish (storyEs, the same numbers and letter), a question that is words has its Spanish
// words (textEs) the engine reads to the same answer; any other question is shown through src/examples.js esProblem
// (test/examples.js checks those)
ids.forEach((id) => W[id].forEach((item, i) => {
  const where = `${id} #${i + 1}`;
  if (item.story) {
    if (!ok(typeof item.storyEs === 'string' && item.storyEs.trim() && item.storyEs !== item.story, `${where}: the story in Spanish (storyEs)`)) return;
    const nums = (s) => (String(s).replace(/,(?=\d{3})/g, '').match(/\d+(?:\.\d+)?/g) || []).join(' ');
    ok(nums(item.story) === nums(item.storyEs), `${where}: the Spanish story keeps the numbers (${nums(item.story)} / ${nums(item.storyEs)})`);
    const letter = (/[=<>≤≥]/.test(item.check) && (item.check.match(/[a-z]/g) || [])[0]) || '';
    ok(!letter || new RegExp('\\b' + letter + '\\b').test(item.storyEs), `${where}: the Spanish story names the letter ${letter}`);
  } else if (/^\s*Write an expression for\b/i.test(item.text)) {
    if (!ok(typeof item.textEs === 'string', `${where}: words in Spanish (textEs)`)) return;
    const A = S.analyzeProblem(item.text), B = S.analyzeProblem(item.textEs);
    ok(A.ok && B.ok && B.lang === 'es' && A.answerText === B.answerText, `${where}: "${item.textEs}" reads to the same expression (${A.answerText} / ${B.answerText})`);
  } else ok(item.textEs === undefined && item.storyEs === undefined, `${where}: Spanish only on a story or on words`);
}));

// the planted slips of the bank, typed as one-line answers to a warm-up question of the same type, are named the same
const PLANTED = [
  ['distribute-partial', 'Simplify 3(x + 2)', '3x + 2'],
  ['distribute-negative', 'Simplify −2(x − 3)', '−2x − 6'],
  ['combine-unlike', 'Simplify 5x + 2 + 3x', '10x'],
  ['like-terms-exponent', 'Simplify 4x + 3x', '7x²'],
  ['sign-slip', 'Simplify −8 + 5', '−13'],
  ['one-side-only', 'Solve x + 8 = 15', 'x = 15'],
  ['divide-one-term', 'Solve 3x + 6 = 21', 'x + 6 = 7'],
  ['order-of-operations', 'Simplify 5 + 2 × 3', '21'],
  ['inequality-flip', 'Solve −3x ≤ 12', 'x ≤ −4'],
  ['dropped-variable', 'Simplify 7x − 4x', '3']
];
PLANTED.forEach(([id, problem, line]) => {
  ok(W[id].some((x) => S.normalize(x.text || '') === S.normalize(problem)), `${id}: "${problem}" is one of its warm-ups`);
  const r = S.check(problem, [line]);
  ok(r.ok && r.firstWrong === 0 && D.pickMistake(r) === id, `${id}: the slip "${line}" on "${problem}" is named ${r.ok ? D.pickMistake(r) : 'unread'}`);
});

// the answer guard (Simplify review K06, rules guard R3; src/steps.js warmLeak, which the page calls): a warm-up that
// is "Solve" plus a line of a bank or pool problem's worked solution is refused while that problem is open with the line
// on the sheet (its shown answer would be the next step of the student's own work), and an item whose answer the leak
// guard refuses against the open problem is refused. STILL: the same item with an empty sheet and an open problem it
// has nothing to do with is offered.
let guarded = 0, sheetHits = 0;
{
  const solves = [];
  ids.forEach((id) => W[id].forEach((it) => { if (!it.story && /^Solve\b/i.test(it.check || it.text)) solves.push(it); }));
  const read = solves.map((it) => ST.readProblem(it.check || it.text));
  D.problems.forEach((p) => {
    const sheet = (p.solution || []).slice(0, -1);
    sheet.forEach((l) => {
      if (!/=/.test(l) || /[<>≤≥]/.test(l)) return;
      const L = ST.readProblem('Solve ' + l);
      if (!L || !L.ok) return;
      solves.forEach((it, k) => {
        let same = false; try { same = ST.sameProblem(L, read[k]); } catch (e) { same = false; }
        if (!same) return;
        sheetHits++;
        ok(ST.warmLeak(it, p.text, sheet), `warm-up "${it.check || it.text}" is refused while ${p.id} is open with "${l}" on the sheet`);
      });
    });
  });
  // the leak guard against the open problem: an item whose answer is the open problem's answer is refused
  solves.slice(0, 40).forEach((it) => {
    const Q = S.check(it.check || it.text, []).problem, ans = it.answer || (Q && Q.answerText);
    if (!ans || !Q || !Q.ok || Q.kind !== 'statement') return;
    guarded++;
    ok(ST.warmLeak(it, it.check || it.text, []), `warm-up "${it.check || it.text}": refused when its own problem is open (its answer ${ans})`);
    ok(!ST.warmLeak(it, 'Simplify 7a + 2a - 3', []), `warm-up "${it.check || it.text}": offered next to an unrelated problem with an empty sheet`);
  });
  // the case the rules guard found: inverse-operation's "Solve 6x = 42" and pool-lin-justify-steps-5's line 1
  const io = (W['inverse-operation'] || []).find((x) => S.normalize(x.text || '') === S.normalize('Solve 6x = 42'));
  const pj = D.problems.find((p) => p.id === 'pool-lin-justify-steps-5');
  if (io && pj) ok(ST.warmLeak(io, pj.text, [pj.solution[0]]), `"Solve 6x = 42" is refused with ${pj.id}'s line 1 (${pj.solution[0]}) on the sheet`);
  else console.log('  (the rules guard\'s case is not in the data any more: skipped)');
  ok(sheetHits > 0, `warm-ups equal to a solution line were found (${sheetHits})`);
}

// ---- step D3, item 2: the warm-up starts at the easiest question and is never harder than the open problem, in both
// sources: a mistake type's own set (data/warmups.json) and, for a slip with no kind of step of its own, the bank's
// problems of the open problem's skill. The page's own pick (src/steps.js warmSet, called by src/app.js warmItems).
const OWN = { arithmetic: true, 'sign-slip': true, other: true }, LV = PG.problemLevel, byId = {}, reach = { 1: [0, 0, 0, 0], 2: [0, 0, 0, 0], 3: [0, 0, 0, 0] };
D.problems.forEach((p) => { byId[p.id] = p; });
// (the engine reads the same problems and questions many thousand times here: each reading is kept, the answers are its own)
const kept = (fn) => { const by = new Map(); return function () { const k = JSON.stringify(Array.from(arguments)); if (!by.has(k)) by.set(k, fn.apply(null, arguments)); return by.get(k); }; };
const guessable = kept(DG.guessable), engine = { check: S.check, analyzeProblem: S.analyzeProblem };
S.check = kept(S.check); S.analyzeProblem = kept(S.analyzeProblem);
const WANT = NXC.warm.questions;
const ask = (type, open, o) => ST.warmSet(Object.assign({ type, set: W[type], want: WANT, open: open.target || open.text, level: LV(open), seen: {}, refuse: () => false,
  own: !!OWN[type], skill: (open.skills || [])[0], problems: D.problems, levelOf: LV, guessable, skip: (q) => q.id === open.id }, o || {}));
const levelOfRow = (x) => (x.id.indexOf('problem:') === 0 ? LV(byId[x.id.slice(8)]) : W[x.id.split('#')[0]][+x.id.split('#')[1]].level);
let picks = 0;
{
  const above = [], order = [], easiest = [], empty = [], many = [], marked = [];
  D.problems.forEach((p) => {
    const top = LV(p), easy = {};
    ids.forEach((id) => {
      const q = ask(id, p), lv = q.map(levelOfRow), at = id + ' on ' + p.id + ' (level ' + top + '): ' + q.map((x) => x.id);
      picks++;
      reach[top][q.length]++;
      if (lv.some((l) => l > top)) above.push(at);
      if (lv.some((l, i) => i > 0 && l < lv[i - 1])) order.push(at);
      if (!q.length) empty.push(at);
      if (q.length > WANT || new Set(q.map((x) => x.id)).size !== q.length) many.push(at);
      if (q.some((x, i) => x.item.level !== lv[i])) marked.push(at);
      // the easiest there is: no question of its source that was left out is easier than the first one asked
      if (q.length && q[0].id.indexOf('#') > 0 && lv[0] !== W[id][0].level) easiest.push(at);
      if (q.length && q[0].id.indexOf('problem:') === 0) {
        const sk = p.skills[0];
        easy[sk] = easy[sk] || Math.min.apply(null, D.problems.filter((x) => x.text && !x.story && x.skills && x.skills[0] === sk && x.id !== p.id && !guessable(x.text)).map(LV));
        if (lv[0] !== easy[sk]) easiest.push(at);
      }
    });
  });
  const none = (list, what) => ok(!list.length, what + ': ' + list.length + ' of ' + picks + ', first ' + list.slice(0, 3).join(' | '));
  none(above, 'a warm-up question above the open problem\'s level');
  none(order, 'warm-up questions not from easier to harder');
  none(easiest, 'a warm-up that does not start at the easiest question');
  none(empty, 'a type with no question easy enough');
  none(many, 'more than ' + WANT + ' questions, or one twice');
  none(marked, 'a question whose own level is not its source\'s');
}
// the hand-written problems have no level: they are read as everywhere on the page (the length of the worked solution),
// so "−3(x − 4) + 2x = 10" (lin-3) no longer comes first (the audit's case: it opened the warm-up of "2(x + 3) = 14")
{
  const hand = D.problems.filter((p) => !p.level);
  ok(hand.length > 0 && hand.every((p) => LV(p) >= 1 && LV(p) <= 3), 'the ' + hand.length + ' problems with no level have one by their solution');
  const lin3 = byId['lin-3'], opens = D.problems.filter((p) => p.skills && p.skills[0] === lin3.skills[0] && LV(p) < LV(lin3));
  ok(LV(lin3) === 3 && opens.length > 0, 'lin-3 is a level 3 problem with easier ones beside it');
  opens.forEach((p) => Object.keys(OWN).forEach((id) => ok(!ask(id, p).some((x) => x.id === 'problem:lin-3'), id + ' on ' + p.id + ': lin-3 is not asked')));
  const q = ST.warmSet({ type: 'other', set: W.other, want: WANT, open: 'Solve 2(x + 3) = 14', level: null, seen: {}, refuse: (it) => ST.warmLeak(it, 'Solve 2(x + 3) = 14', []), own: true, skill: lin3.skills[0],
    problems: D.problems, levelOf: LV, guessable: DG.guessable, skip: () => false });
  ok(q.length > 0 && levelOfRow(q[0]) === 1 && q.every((x) => levelOfRow(x) === 1 || ST.signCount(x.item.text) <= 2), 'the audit\'s case, typed: "Solve 2(x + 3) = 14" warms up on ' + q.map((x) => x.item.text).join(' / '));
}
// the guard on the student's own answer stays on every question (the page passes its own: warmIsOpen, which is warmLeak and
// the same problem): each problem with its planted slip and its worked lines on the sheet, and every type on some of them
{
  let left = 0, asked = 0;
  const one = (p, id, sheet) => {
    const text = p.target || p.text, P = ST.readProblem(text), opts = p.story ? { model: p.target } : undefined, refuse = (it) => { const Q = ST.readProblem(it.check || it.text); return (P && Q && ST.sameProblem(P, Q)) || ST.warmLeak(it, text, sheet, opts); };
    const q = ask(id, p, { refuse });
    asked++;
    if (!q.length) left++;
    ok(q.every((x) => !refuse(x.item) && levelOfRow(x) <= LV(p)), id + ' on ' + p.id + ': no question gives the open problem away');
  };
  D.problems.forEach((p) => { if (p.mistake && W[p.mistake]) one(p, p.mistake, (p.solution || []).slice(0, -1)); });
  D.problems.filter((p, i) => i % 60 === 0).forEach((p) => ids.forEach((id) => one(p, id, (p.solution || []).slice(0, -1))));
  guarded += asked;
  console.log('  the guard on: ' + asked + ' warm-ups, ' + left + ' with no question left (then the page keeps the hint ladder, src/app.js warmStart)');
}
Object.assign(S, engine);
// a refused, seen or missing question is never replaced by a harder one; with nothing left there is no warm-up
{
  const p1 = D.problems.find((p) => LV(p) === 1 && p.skills && p.skills[0] === 'lin-distribute') || D.problems.find((p) => LV(p) === 1), id = 'distribute-partial';
  ok(ask(id, p1, { refuse: (it) => it.level === 1 }).length === 0, 'the only easy question refused: no warm-up, not a harder question');
  ok(ask(id, p1, { seen: { [id + '#0']: true }, fresh: true }).length === 0, 'an early warm-up asks new questions only: the easy one already asked, no warm-up');
  ok(ask(id, p1, { seen: { [id + '#0']: true } }).map((x) => x.id).join() === id + '#0', 'the warm-up at the third try may ask it once more');
  ok(ask(id, p1).length === W[id].filter((x) => x.level === 1).length, 'an easy problem gets the easy questions only');
}
// a problem with no level (typed by the student, or made by "Like terms practice"): the level 1 questions, and a harder one
// only when it has no more signs than the problem
[['Solve x + 3 = 5', 'move-term-sign', ['Solve x + 5 = 12']], ['Solve 2(x + 3) = 14', 'distribute-partial', ['Simplify 3(x + 2)', 'Solve 5(x + 2) = 35']], ['Find the mean: 3, 5, 10', 'arithmetic', ['Simplify 17 − 9']]].forEach(([open, id, want]) => {
  const q = ST.warmSet({ type: id, set: W[id], want: WANT, open, level: null, seen: {}, refuse: () => false }).map((x) => x.item.text);
  ok(q.join(' | ') === want.join(' | '), 'typed "' + open + '", ' + id + ': ' + q.join(' | '));
});
[['Solve x + 3 = 5', 1], ['Solve 2(x + 3) = 14', 2], ['Simplify −2(x − 3)', 3], ['Simplify 3x² + 2x', 4], ['Solve √(x) = 3', 0], ['Write an expression for 5 less than x', null]].forEach(([x, n]) => ok(ST.signCount(x) === n, 'signs in "' + x + '": ' + ST.signCount(x) + ', not ' + n));

// ---- step D3, item 1: the same named slip on tries.repeatWarm problems in a row, then its first time on the next one
{
  ok(NXC.tries.repeatWarm === 2 && NXC.tries.warm === 3, 'two problems in a row (tries.repeatWarm) and three tries on one line (tries.warm)');
  const T = 'sign-slip', row = (key, type, line) => ({ spot: key + '#' + (line || 0), type }), due = (o) => ST.slipRepeats(Object.assign({ type: T, times: 2, key: 'C', checked: ['A', 'B', 'C'], cameUp: [row('A', T), row('B', T)] }, o));
  const CASES = [
    ['the same slip on A and B: due on C', true, {}],
    ['one problem only', false, { checked: ['B', 'C'], cameUp: [row('B', T)] }],
    ['the first problem of the visit', false, { checked: ['C'], cameUp: [] }],
    ['twice on one problem is one problem', false, { checked: ['B', 'C'], cameUp: [row('B', T), row('B', T, 1)] }],
    ['a problem between them with no slip', false, { checked: ['A', 'X', 'B', 'C'] }],
    ['a problem after them with no slip', false, { checked: ['A', 'B', 'X', 'C'] }],
    ['another slip on B', false, { cameUp: [row('A', T), row('B', 'arithmetic')] }],
    ['two other slips', false, { cameUp: [row('A', 'arithmetic'), row('B', 'arithmetic')] }],
    ['not its first time on C', false, { cameUp: [row('A', T), row('B', T), row('C', T, 1)] }],
    ['another slip came first on C', true, { cameUp: [row('A', T), row('B', T), row('C', 'arithmetic')] }],
    ['the slip on B was read as another one after the next try', true, { cameUp: [row('A', T), { spot: 'B#0', type: 'arithmetic', types: [T, 'arithmetic'] }] }],
    ['A, B, then back on A', false, { key: 'A', checked: ['B', 'A'], cameUp: [row('B', T)] }],
    ['the last two count, not older ones', true, { checked: ['X', 'Y', 'A', 'B', 'C'] }],
    ['a slip with no name, or a bare guess', false, { type: 'other', cameUp: [row('A', 'other'), row('B', 'other')] }],
    ['a key that holds a #', true, { key: 'z', checked: ['typed:a#1', 'typed:b', 'z'], cameUp: [row('typed:a#1', T), row('typed:b', T, 3)] }],
    ['a key that starts like another', false, { checked: ['pool-1', 'pool-12', 'C'], cameUp: [row('pool-12', T), row('pool-12', T, 1)] }],
    ['times 3: two are not enough', false, { times: 3 }],
    ['times 3: three are', true, { times: 3, checked: ['Z', 'A', 'B', 'C'], cameUp: [row('Z', T), row('A', T), row('B', T)] }],
    ['times 0 turns it off', false, { times: 0 }],
    ['no number: off', false, { times: undefined }]
  ];
  CASES.forEach(([what, want, o]) => ok(due(o) === want, 'a repeated slip, ' + what + ': ' + want));
  ok(ST.slipRepeats({ type: T, times: 2, key: 'C' }) === false, 'a repeated slip, nothing recorded yet: false');
}
// the first words say how many questions there are, and why the warm-up opened when it opened early; kind, in both languages
['en', 'es'].forEach((lang) => {
  const G = STR[lang];
  ok(['1', '2', '3', 'more'].every((n) => typeof G['warm-n-' + n] === 'string') && WANT <= 3 && G['warm-intro'].indexOf('{q}') === 0, lang + ': the number of questions in words');
  ok(/\{n\}/.test(G['warm-intro-repeat']) && /\{q\}/.test(G['warm-intro-repeat']) && !/\b(again|otra vez|de nuevo|mistakes?|slips?|error(es)?|desliz)\b/i.test(G['warm-intro-repeat']), lang + ': why it opened now, with no reproach: ' + G['warm-intro-repeat']);
});

fails.slice(0, 30).forEach((f) => console.log('FAIL warmups: ' + f));
console.log(`Warm-ups: ${ids.length} mistake types, ${items} questions, each read and finished by the engine; the answer guard on ${sheetHits} sheet lines and ${guarded} items; step D3: ${picks} type and problem pairs, warm-ups of 0 / 1 / 2 / 3 questions on level 1: ${reach[1].join(' / ')}, level 2: ${reach[2].join(' / ')}, level 3: ${reach[3].join(' / ')}; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
