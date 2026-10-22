/* Runs the engine test cases and writes test/REPORT.md. Usage: node test/run.js */
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const { steps, terms: termCases, leaks, examples } = require('./cases.js');
const TC = require('./terms-check.js');

const rows = [];
let locationPass = 0, statePass = 0, tagChecks = 0, tagPass = 0, allPass = 0;

for (const c of steps) {
  const r = S.check(c.problem, c.lines, c.opts);
  if (!r.ok) {
    rows.push({ c, pass: false, why: 'problem not read: ' + r.problem.message });
    continue;
  }
  const e = c.expect;
  const locOk = r.firstWrong === e.firstWrong && (e.firstUnreadable === undefined || r.firstUnreadable === e.firstUnreadable);
  // optional: the message on the first unreadable line, and the problem's answer text (teacher view)
  const unreadKey = r.firstUnreadable >= 0 ? r.lines[r.firstUnreadable].messageKey : undefined;
  const lineKeyOk = e.lineMessageKey === undefined || unreadKey === e.lineMessageKey;
  const answerOk = e.answerText === undefined || r.problem.answerText === e.answerText;
  const finishOk = r.state === e.state && (e.messageKey === undefined || r.messageKey === e.messageKey);
  const stateOk = finishOk && lineKeyOk && answerOk;
  let tagsOk = true, tags = [];
  if (r.firstWrong >= 0) tags = r.lines[r.firstWrong].diag ? r.lines[r.firstWrong].diag.tags : [];
  // optional: tags that must not be there, the reason on the first wrong line (or the first unreadable
  // line when none is wrong), and the mistake type the page would pick (problems.js pickMistake)
  const lineAt = r.firstWrong >= 0 ? r.lines[r.firstWrong] : (r.firstUnreadable >= 0 ? r.lines[r.firstUnreadable] : null);
  const reason = lineAt ? lineAt.reason : undefined;
  const mistake = D.pickMistake(r);
  const notTagsOk = !e.notTags || e.notTags.every((t) => !tags.includes(t));
  const reasonOk = e.reason === undefined || reason === e.reason;
  const mistakeOk = e.mistake === undefined || mistake === e.mistake;
  // optional: facts the wrong line's diagnosis must leave out, and the solution shown for the wrong line
  const facts = r.firstWrong >= 0 && r.lines[r.firstWrong].diag ? r.lines[r.firstWrong].diag.facts || {} : {};
  const noFactsOk = !e.noFacts || (r.firstWrong >= 0 && e.noFacts.every((k) => !(k in facts)));
  const wrongSolution = r.firstWrong >= 0 ? r.lines[r.firstWrong].solution : undefined;
  const solutionOk = e.wrongSolution === undefined || wrongSolution === e.wrongSolution;
  if (e.tags || e.notTags || e.reason !== undefined || e.mistake !== undefined || e.noFacts || e.wrongSolution !== undefined) {
    tagChecks++;
    tagsOk = (!e.tags || e.tags.every((t) => tags.includes(t))) && notTagsOk && reasonOk && mistakeOk && noFactsOk && solutionOk;
    if (tagsOk) tagPass++;
  }
  if (locOk) locationPass++;
  if (stateOk) statePass++;
  const pass = locOk && stateOk && tagsOk;
  if (pass) allPass++;
  rows.push({
    c, r, pass, tags,
    why: pass ? '' : [
      !locOk ? `first wrong line ${r.firstWrong + 1 || 'none'} (expected ${e.firstWrong + 1 || 'none'})` : '',
      !finishOk ? `state ${r.state}${e.messageKey ? ' / ' + r.messageKey : ''} (expected ${e.state}${e.messageKey ? ' / ' + e.messageKey : ''})` : '',
      !lineKeyOk ? `unreadable line message ${unreadKey} (expected ${e.lineMessageKey})` : '',
      !answerOk ? `answer text ${r.problem.answerText} (expected ${e.answerText})` : '',
      e.tags && !e.tags.every((t) => tags.includes(t)) ? `tags [${tags.join(', ')}] (expected ${e.tags.join(', ')})` : '',
      !notTagsOk ? `tags [${tags.join(', ')}] (expected none of ${e.notTags.join(', ')})` : '',
      !reasonOk ? `reason ${reason} (expected ${e.reason})` : '',
      !mistakeOk ? `mistake ${mistake} (expected ${e.mistake})` : '',
      !noFactsOk ? `facts [${Object.keys(facts).join(', ')}] (expected none of ${e.noFacts.join(', ')})` : '',
      !solutionOk ? `wrong line's solution ${wrongSolution} (expected ${e.wrongSolution})` : ''
    ].filter(Boolean).join('; ')
  });
}

// Problem bank: every problem reads, every sample has a planted mistake, every solution finishes cleanly,
// and the planted mistake is one the problem's skills, or the skills under them, list in data/skills.json
// (commonMistakes): a slip from a prerequisite skill is a fair planted mistake too.
const SKILLS = Object.fromEntries(require('../data/skills.json').map((k) => [k.id, k]));
const withPrerequisites = (ids) => {
  const seen = new Set();
  const visit = (id) => { if (seen.has(id) || !SKILLS[id]) return; seen.add(id); SKILLS[id].prerequisites.forEach(visit); };
  ids.forEach(visit);
  return [...seen];
};
const bankRows = D.problems.map((p) => {
  const text = p.target || p.text, opts = p.story ? { word: true } : undefined;
  const a = S.check(text, p.sample, opts);
  const b = S.check(text, p.solution, opts);
  const tags = a.ok && a.firstWrong >= 0 ? (a.lines[a.firstWrong].diag || { tags: [] }).tags : [];
  const mistake = D.pickMistake(a) || 'other';
  const skillMistakes = withPrerequisites(p.skills || []).flatMap((id) => SKILLS[id].commonMistakes);
  const fits = mistake === 'other' || skillMistakes.indexOf(mistake) >= 0;
  const pass = a.ok && b.ok && a.state === 'wrong' && b.state === 'complete' && fits;
  return { p, pass, fits, wrongLine: a.ok ? a.firstWrong + 1 : null, tags, mistake, solState: b.ok ? b.state : 'unreadable' };
});

const leakRows = leaks.map((g) => {
  const P = S.analyzeProblem(g.problem);
  const found = !!S.leakCheck(g.text, P, g.opts);
  return { g, pass: found === g.leak, found };
});
const exRows = examples.map((v) => {
  const res = S.verifyExample(v.problem, v.steps, S.analyzeProblem(v.student));
  return { v, pass: res.ok === v.ok, res };
});

// StepCheck.terms(): hand cases, generated expressions (fixed seeds), shapes that must be refused, and every
// line of the practice problems and the real-work set (test/terms-check.js)
const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const termRows = termCases.map((c) => {
  const T = S.terms(c.input), m = TC.summary(T), why = TC.problems(T, c.input);
  if (c.reason !== undefined) {
    if (T.ok) why.push('read, expected refused: ' + c.reason);
    else {
      if (m.reason !== c.reason) why.push(`reason ${m.reason} (expected ${c.reason})`);
      const at = c.at === undefined ? T.normalized : c.at;
      if (m.at !== at) why.push(`points at "${m.at}" (expected "${at}")`);
    }
  } else if (!T.ok) why.push('refused: ' + T.reason);
  else {
    const sides = c.sides || [c.terms];
    if (m.kind !== (c.kind || 'expr')) why.push(`kind ${m.kind} (expected ${c.kind || 'expr'})`);
    if (!sameList(m.sides, sides)) why.push('terms ' + JSON.stringify(m.sides.length === 1 ? m.sides[0] : m.sides));
    if (!sameList(m.groups, c.groups || [])) why.push('groups ' + JSON.stringify(m.groups));
    if (c.likes && !sameList(m.likes[0], c.likes)) why.push('likes ' + JSON.stringify(m.likes[0]));
    if (c.numbers && !sameList(m.numbers, c.numbers)) why.push('numbers ' + JSON.stringify(m.numbers));
  }
  return { c, T, pass: !why.length, why: why.join('; ') };
});
const termGen = TC.generated(2000, 20261022);
const termRefuse = TC.refusals(300, 7);
const termCorpus = TC.corpus();

const n = steps.length;
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 100) + '%';
const summary = [
  `Step cases: ${n}`,
  `  First wrong step found in the right place: ${locationPass}/${n} (${pct(locationPass, n)})`,
  `  Finished / unfinished state correct: ${statePass}/${n} (${pct(statePass, n)})`,
  `  Mistake type detected (where specified): ${tagPass}/${tagChecks} (${pct(tagPass, tagChecks)})`,
  `  Cases fully passing: ${allPass}/${n} (${pct(allPass, n)})`,
  `Answer-leak guard: ${leakRows.filter((x) => x.pass).length}/${leakRows.length}`,
  `Example verifier: ${exRows.filter((x) => x.pass).length}/${exRows.length}`,
  `Problem bank: ${bankRows.filter((x) => x.pass).length}/${bankRows.length} problems valid; samples with a detected mistake type: ${bankRows.filter((x) => x.mistake !== 'other').length}/${bankRows.length}; planted mistake listed by its skills: ${bankRows.filter((x) => x.fits).length}/${bankRows.length}`,
  `Written terms (StepCheck.terms): hand cases ${termRows.filter((x) => x.pass).length}/${termRows.length}; generated expressions ${termGen.ok}/${termGen.n}; shapes that must be refused ${termRefuse.ok}/${termRefuse.n}`,
  `  Practice and real-work lines: ${termCorpus.n - termCorpus.fails.length}/${termCorpus.n} pass (${termCorpus.ok} read, ${termCorpus.refused} refused with a known reason, ${termCorpus.reasons.mismatch || 0} mismatches)`
].join('\n');
console.log(summary);
rows.filter((x) => !x.pass).forEach((x) => console.log('FAIL', x.c.id, x.c.note, '->', x.why));
leakRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL leak', x.g.id, x.g.text, 'found=', x.found));
exRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL example', x.v.id, JSON.stringify(x.res)));
termRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL terms', x.c.id, JSON.stringify(x.c.input), '->', x.why));
termGen.fails.concat(termRefuse.fails).slice(0, 20).forEach((f) => console.log('FAIL terms generated', f));
termCorpus.fails.forEach((f) => console.log('FAIL terms corpus', f));
bankRows.forEach((x) => console.log((x.pass ? 'bank ' : 'FAIL bank ') + x.p.id.padEnd(7) + ' sample wrong at line ' + x.wrongLine + ' -> ' + x.mistake + ' [' + x.tags.join(', ') + '] solution: ' + x.solState + (x.fits ? '' : ' (mistake not in the commonMistakes of skills ' + (x.p.skills || []).join(', ') + ' or the skills under them)')));

// Markdown report
const esc = (s) => String(s).replace(/\|/g, '\\|');
let md = `# Math checker test report\n\nEngine version ${S.version}, run ${new Date().toISOString().slice(0, 10)}.\n\n`;
md += '```\n' + summary + '\n```\n\n';
md += 'Real student work: how often the engine agrees with a teacher\'s marking is in [real/REPORT.md](real/REPORT.md).\n\n';
md += '## Step cases\n\n| ID | Topic | What it tests | Expected first wrong line | Found | Mistake tags | Result |\n| --- | --- | --- | --- | --- | --- | --- |\n';
for (const x of rows) {
  const exp = x.c.expect.firstWrong >= 0 ? `line ${x.c.expect.firstWrong + 1}` : (x.c.expect.firstUnreadable >= 0 ? `unreadable line ${x.c.expect.firstUnreadable + 1}` : 'none');
  const got = !x.r ? 'n/a' : (x.r.firstWrong >= 0 ? `line ${x.r.firstWrong + 1}` : (x.r.firstUnreadable >= 0 ? `unreadable line ${x.r.firstUnreadable + 1}` : 'none')) + ` (${x.r.state})`;
  md += `| ${x.c.id} | ${x.c.group} | ${esc(x.c.note)} | ${exp} | ${got} | ${esc((x.tags || []).join(', '))} | ${x.pass ? 'pass' : 'FAIL: ' + esc(x.why)} |\n`;
}
md += '\n## Answer-leak guard\n\n| ID | Hint text | Should block | Blocked | Result |\n| --- | --- | --- | --- | --- |\n';
for (const x of leakRows) md += `| ${x.g.id} | ${esc(x.g.text)} | ${x.g.leak ? 'yes' : 'no'} | ${x.found ? 'yes' : 'no'} | ${x.pass ? 'pass' : 'FAIL'} |\n`;
md += '\n## AI example verifier\n\n| ID | Case | Should accept | Accepted | Result |\n| --- | --- | --- | --- | --- |\n';
for (const x of exRows) md += `| ${x.v.id} | ${esc(x.v.note)} | ${x.v.ok ? 'yes' : 'no'} | ${x.res.ok ? 'yes' : 'no (' + x.res.reason + ')'} | ${x.pass ? 'pass' : 'FAIL'} |\n`;
md += '\n## Practice problems\n\n| ID | Problem | Skills | Sample work: first wrong line | Mistake detected | Correct solution accepted | Result |\n| --- | --- | --- | --- | --- | --- | --- |\n';
for (const x of bankRows) md += `| ${x.p.id} | ${esc(x.p.story ? x.p.title + ' (story; equation ' + x.p.target + ')' : x.p.text)} | ${esc((x.p.skills || []).join(', '))} | line ${x.wrongLine} | ${x.mistake}${x.fits ? '' : ' (not a mistake of these skills)'} | ${x.solState === 'complete' ? 'yes' : 'no (' + x.solState + ')'} | ${x.pass ? 'pass' : 'FAIL'} |\n`;
md += '\n## Written terms (StepCheck.terms)\n\nThe visual models are drawn from this: each line split into its terms as written, never combined. A number after → is the term once its group is opened. ';
md += `Also checked: ${termGen.n} generated expressions (${termGen.ok} pass), ${termRefuse.n} shapes that must be refused (${termRefuse.ok} pass), and ${termCorpus.n} lines from the practice problems and the real-work set (${termCorpus.ok} read, ${termCorpus.refused} refused: ${Object.keys(termCorpus.reasons).sort().map((k) => k + ' ' + termCorpus.reasons[k]).join(', ')}; ${termCorpus.fails.length} problems).\n\n`;
md += '| ID | Group | Line | Read as | Result |\n| --- | --- | --- | --- | --- |\n';
for (const x of termRows) md += `| ${x.c.id} | ${x.c.group} | ${esc(x.c.input)} | ${esc(TC.oneLine(x.T))} | ${x.pass ? 'pass' : 'FAIL: ' + esc(x.why)} |\n`;
fs.writeFileSync(path.join(__dirname, 'REPORT.md'), md);

const failed = rows.some((x) => !x.pass) || leakRows.some((x) => !x.pass) || exRows.some((x) => !x.pass) || bankRows.some((x) => !x.pass) ||
  termRows.some((x) => !x.pass) || termGen.fails.length > 0 || termRefuse.fails.length > 0 || termCorpus.fails.length > 0;
process.exitCode = failed ? 1 : 0;
