/*
 * Messy work (build step 1): does the engine read right work the way students write it on paper?
 *
 * Every bank problem whose lines are math (Solve, Simplify, Factor, Evaluate, systems, literal equations) and whose
 * worked solution the engine finishes is written again in each of the ways below. Each way keeps the math right; only
 * the writing changes. For every way the test counts:
 *   - false flags: a line of right work marked "look again" (the worst case: a teacher sees right work marked wrong);
 *   - can't read: a line the engine can't read (the student is asked to write it again);
 *   - not finished: the work no longer reads as finished.
 * The ways in READ must have no false flags and nothing unread. The ways in KNOWN are measured and printed but not
 * required: the engine does not read them yet, and the report says so.
 * Writes docs/messy-work.md (a table per way, with an example). `npm test` fails while that file is out of date.
 * No student work: every line here is made from the bank's own worked solutions.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');

const ROOT = path.join(__dirname, '..');
const DOC = path.join(ROOT, 'docs', 'messy-work.md');
const write = process.argv.includes('--write');

const dashes = (s) => s.replace(/-/g, '−');
const hasComp = (s) => /[=<>≤≥≠]/.test(s);
const lastIs = (L, f) => L.map((x, i) => (i === L.length - 1 ? f(x) : x));

// Each way: id, what it looks like, and a function from the solution's lines to the messy lines (null: not for this one)
const READ = [
  { id: 'spaces-out', what: 'no spaces around signs: "2x+3=11"', make: (L) => L.map((x) => x.replace(/\s+/g, (m, i, str) => /[A-Za-z0-9]/.test(str[i - 1] || '') && /[A-Za-z0-9]/.test(str[i + m.length] || '') ? ' ' : '')) },
  { id: 'spaces-in', what: 'extra spaces', make: (L) => L.map((x) => '  ' + x.replace(/ /g, '   ') + '  ') },
  { id: 'capital', what: 'a capital letter for the variable', make: (L) => L.map((x) => x.replace(/\b([a-z])\b/g, (m) => m.toUpperCase())) },
  { id: 'unicode-minus', what: 'a long minus sign (−) for every minus', make: (L) => L.map(dashes) },
  { id: 'numbered', what: 'step numbers in front: "1) ", "2) "', make: (L) => L.map((x, i) => (i + 1) + ') ' + x) },
  { id: 'step-label', what: '"Step 1: " in front', make: (L) => L.map((x, i) => 'Step ' + (i + 1) + ': ' + x) },
  { id: 'bullet', what: 'a bullet in front: "• "', make: (L) => L.map((x) => '• ' + x) },
  { id: 'note-lines', what: 'a line of words before each step: "simplify both sides"', make: (L) => L.reduce((a, x) => a.concat(['simplify both sides', x]), []) },
  { id: 'both-sides-lines', what: 'the operation written under both sides between steps: "/2 /2"', make: (L) => L.length < 2 ? null : L.reduce((a, x, i) => a.concat(i ? ['/2 /2', x] : [x]), []) },
  { id: 'paren-note', what: 'a note in parentheses after each step: "(simplify)"', make: (L) => L.map((x) => x + ' (simplify)') },
  { id: 'word-note', what: 'a note in words after each step: "  simplify both sides"', make: (L) => L.map((x) => /\d/.test(x) ? x + '  simplify both sides' : x) },
  { id: 'answer-words', what: '"is the answer" after the last line', make: (L) => hasComp(L[L.length - 1]) ? lastIs(L, (x) => x + ' is the answer') : null },
  { id: 'answer-arrow', what: '"<-- answer" after the last line', make: (L) => lastIs(L, (x) => x + '  <-- answer') },
  { id: 'units', what: 'a unit after the last line: "units"', make: (L) => hasComp(L[L.length - 1]) && !/,|\bor\b|\band\b/.test(L[L.length - 1]) ? lastIs(L, (x) => x + ' units') : null },
  { id: 'check-mark', what: 'a check mark after the last line: " ✓"', make: (L) => lastIs(L, (x) => x + ' ✓') },
  { id: 'exclaim', what: '"!" after the last line', make: (L) => /[0-9a-z)]$/i.test(L[L.length - 1]) ? lastIs(L, (x) => x + '!') : null },
  { id: 'so', what: '"so " in front of the last line', make: (L) => lastIs(L, (x) => 'so ' + x) },
  { id: 'arrow-join', what: 'two steps on one line joined by an arrow: "a → b" (not on a story, where line 1 is the equation, or a system, where a dropped step can hold a value)', make: (L, p) => (p.opts && p.opts.word) || p.kind === 'system' || L.length < 2 || !L.every(hasComp) || L.some((x) => /,|\bor\b|\band\b/.test(x)) ? null : L.reduce((a, x, i) => (i % 2 ? (a[a.length - 1] += ' → ' + x, a) : a.concat([x])), []) },
];
// measured only: the engine does not read these yet
const KNOWN = [
  { id: 'equals-word', what: '"equals" in words for "="', make: (L) => hasComp(L[L.length - 1]) && / = /.test(L[L.length - 1]) ? lastIs(L, (x) => x.replace(' = ', ' equals ')) : null },
  { id: 'trailing-pipe', what: 'the step named after a bar: "2x = 8 | −3"', make: (L) => L.length < 2 ? null : L.map((x, i) => (i < L.length - 1 && hasComp(x) ? x + ' | /2' : x)) },
];

const problems = D.problems.map((p) => {
  const text = p.target || p.text, opts = p.story ? { word: true } : undefined;
  let P;
  try { P = S.analyzeProblem(text); } catch (e) { return null; }
  if (!P.ok || !['statement', 'expr', 'system', 'literal'].includes(P.kind)) return null;
  let base;
  try { base = S.check(text, p.solution, opts); } catch (e) { return null; }
  if (!base.ok || base.state !== 'complete') return null;
  let slip = -1;
  if (Array.isArray(p.sample)) {
    try { slip = S.check(text, p.sample, opts).lines.findIndex((l) => l.status === 'wrong'); } catch (e) { slip = -1; }
  }
  return { id: p.id, text, opts, kind: P.kind, lines: p.solution.slice(), sample: slip >= 0 ? p.sample.slice() : null, slip };
}).filter(Boolean);

function measure(way) {
  const row = { id: way.id, what: way.what, problems: 0, lines: 0, flagged: 0, unread: 0, unfinished: 0, firstFlag: null, firstUnread: null, firstOpen: null, example: null };
  problems.forEach((p) => {
    const L = way.make(p.lines, p);
    if (!L) return;
    let r;
    try { r = S.check(p.text, L, p.opts); } catch (e) { r = { ok: false, error: String(e) }; }
    row.problems++;
    if (!row.example) row.example = { problem: p.text, lines: L };
    if (!r.ok) { row.unfinished++; return; }
    r.lines.forEach((ln) => {
      if (!String(ln.raw).trim()) return;
      row.lines++;
      if (ln.status === 'wrong') { row.flagged++; if (!row.firstFlag) row.firstFlag = { id: p.id, problem: p.text, line: ln.raw }; }
      if (ln.status === 'unreadable') { row.unread++; if (!row.firstUnread) row.firstUnread = { id: p.id, problem: p.text, line: ln.raw }; }
    });
    if (r.state !== 'complete') { row.unfinished++; if (!row.firstOpen) row.firstOpen = { id: p.id, problem: p.text, line: L.join(' | ') }; }
  });
  return row;
}

// The planted slips must stay flagged, on the same line, when the work around them is messy (the ways that keep
// one step per line)
const SAME_LINES = READ.filter((w) => !['note-lines', 'both-sides-lines', 'arrow-join'].includes(w.id));
const slips = { checked: 0, lost: 0, first: null };
problems.forEach((p) => {
  if (!p.sample) return;
  SAME_LINES.forEach((way) => {
    const L = way.make(p.sample, p);
    if (!L || L.length !== p.sample.length) return;
    let at = -1;
    try { at = S.check(p.text, L, p.opts).lines.findIndex((l) => l.status === 'wrong'); } catch (e) { at = -1; }
    slips.checked++;
    if (at !== p.slip) { slips.lost++; if (!slips.first) slips.first = { id: p.id, way: way.id, lines: L, at, want: p.slip }; }
  });
});

const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '–');
const read = READ.map(measure), known = KNOWN.map(measure);
const tot = (rows, k) => rows.reduce((a, r) => a + r[k], 0);

function table(rows) {
  return ['| Way | Problems | Lines | Flagged as a slip | Can\'t read | Not finished |', '|---|---|---|---|---|---|']
    .concat(rows.map((r) => `| ${r.what} | ${r.problems} | ${r.lines} | ${r.flagged} (${pct(r.flagged, r.lines)}) | ${r.unread} (${pct(r.unread, r.lines)}) | ${r.unfinished} |`)).join('\n');
}
const ex = (r) => r.example ? '- **' + r.what + '** (' + r.example.problem + '): ' + r.example.lines.map((x) => '`' + x.replace(/`/g, '') + '`').join(', ') : '';

const doc = `# Messy work: how the engine reads right work written the way students write it

Written by \`node test/messy.js --write\` (\`npm test\` runs \`node test/messy.js\` and fails while this file is out of date).

The engine decides every line by exact math, but real work on paper is not typed like a textbook. This page measures
how often it gets in the way of **right** work. Every bank problem whose lines are math (Solve, Simplify, Factor,
Evaluate, systems, literal equations) and whose worked solution the engine finishes (${problems.length} problems) is
written again in each way below. Only the writing changes; the math stays right. So every flag counted here is a
false flag, and every line it can't read is one a student would be asked to write again.

No student work is used: every line is made from the bank's own worked solutions. A teacher-written set of real
work is still the better test (\`test/real/\`), and the rates there may differ.

## The ways it reads (required: no false flags, nothing unread)

${table(read)}

Total: ${tot(read, 'lines')} lines, ${tot(read, 'flagged')} flagged as a slip (${pct(tot(read, 'flagged'), tot(read, 'lines'))}), ${tot(read, 'unread')} it can't read (${pct(tot(read, 'unread'), tot(read, 'lines'))}).

How each way looks, on the first problem it applies to:

${read.map(ex).filter(Boolean).join('\n')}

## Slips stay flagged

Each bank problem's planted sample (a slip on a known line) was written again in each way above that keeps one step
per line: ${slips.checked} messy samples, ${slips.lost} with the slip no longer flagged on its line. Cleaning never hides a slip.

## Not read yet (measured, not required)

${table(known)}

${known.map(ex).filter(Boolean).join('\n')}

## Also not read yet

- A rounded decimal the problem didn't ask for (\`x = 3.33\` for 3x = 10) is flagged; the exact answer, or rounding the
  problem asks for, is read. \`≈\` is not read.
- A line that turns an answer down (\`x = 3 (extraneous)\`, \`x = 4 is not the answer\`) keeps its words on purpose and is
  not read, so a rejected answer is never taken as the student's answer.
- Math written in words (\`x is four\`, \`x squared\`) is not read.
`;

let fails = 0;
if (slips.lost) { fails++; console.log(`FAIL messy: ${slips.lost} of ${slips.checked} messy samples lost their slip; first ${slips.first.id} (${slips.first.way}) flagged line ${slips.first.at + 1}, want ${slips.first.want + 1}: ${JSON.stringify(slips.first.lines)}`); }
read.forEach((r) => {
  if (r.flagged || r.unread || r.unfinished) {
    fails++;
    console.log(`FAIL messy: ${r.id}: ${r.flagged} flagged, ${r.unread} unread, ${r.unfinished} not finished` +
      (r.firstFlag ? `; first flag ${r.firstFlag.id} "${r.firstFlag.line}"` : '') + (r.firstUnread ? `; first unread ${r.firstUnread.id} "${r.firstUnread.line}"` : '') +
      (r.firstOpen ? `; first not finished ${r.firstOpen.id} "${r.firstOpen.line}"` : ''));
  }
});
read.concat(known).forEach((r) => console.log(`${r.id.padEnd(17)} problems ${String(r.problems).padStart(4)}  lines ${String(r.lines).padStart(5)}  flagged ${r.flagged}  unread ${r.unread}  unfinished ${r.unfinished}`));
if (write) { fs.writeFileSync(DOC, doc); console.log('wrote ' + path.relative(ROOT, DOC)); }
else if (!fs.existsSync(DOC) || fs.readFileSync(DOC, 'utf8') !== doc) { fails++; console.log('FAIL messy: docs/messy-work.md is out of date (run node test/messy.js --write)'); }
console.log(`Messy work: ${problems.length} problems, ${READ.length} ways required, ${KNOWN.length} measured; ${fails ? fails + ' failed' : 'all pass'}`);
process.exit(fails ? 1 : 0);
