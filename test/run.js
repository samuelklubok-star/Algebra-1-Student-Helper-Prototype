/* Runs the engine test cases and writes test/REPORT.md. Usage: node test/run.js */
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const { steps, terms: termCases, rewrites: rewriteCases, leaks, examples, phrases, windows } = require('./cases.js');
const TC = require('./terms-check.js');

const rows = [];
let locationPass = 0, statePass = 0, tagChecks = 0, tagPass = 0, allPass = 0;
// JSON with the keys in order, so two facts compare the same whatever order the engine built them in
const stable = (x) => x === undefined ? '(none)' : JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.keys(v).sort().reduce((o, kk) => { o[kk] = v[kk]; return o; }, {}) : v);
// The picture facts (group, merged, picture) are public: every string in them is a term id or a term as written,
// never the corrected line or the answer. Checked on every wrong line of every case and sample.
const PICTURE_FACTS = ['group', 'merged', 'picture'];
const factLeaks = [];
function checkPictureFacts(where, r) {
  if (!r.ok || r.firstWrong < 0) return;
  const line = r.lines[r.firstWrong], f = (line.diag && line.diag.facts) || {};
  // (a words problem's answer, like 2(n + 3), may be the student's own line before: that one is written, not given)
  const written = r.problem.kind === 'words' ? r.lines.filter((l) => l.status === 'ok').map((l) => S.normalize(l.raw)) : [];
  const banned = [f.previousSimplified, r.problem.answerText].filter(Boolean).map((s) => S.normalize(s)).filter((s) => written.indexOf(s) < 0);
  const strings = [];
  const walk = (v) => { if (typeof v === 'string') strings.push(v); else if (v && typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k])); };
  PICTURE_FACTS.forEach((k) => walk(f[k]));
  strings.forEach((s) => { if (banned.indexOf(S.normalize(s)) >= 0) factLeaks.push(`${where}: public fact holds "${s}"`); });
  // every id is a term of the line before as terms() reads it, and a group's text is a piece of that line as written
  const prevText = line.prevIndex >= 0 ? r.lines[line.prevIndex].normalized : r.problem.normalized;
  const T = S.terms(prevText);
  if (T.ok && T.kind === 'expr') {
    const ids = T.sides[0].terms.map((t) => t.id);
    PICTURE_FACTS.forEach((k) => ((f[k] && f[k].termIds) || []).forEach((id) => { if (ids.indexOf(id) < 0) factLeaks.push(`${where}: ${k}.termIds names ${id}, not a term of the line before`); }));
    if (f.group && f.group.groupId && T.normalized.indexOf(f.group.text) < 0) factLeaks.push(`${where}: group.text "${f.group.text}" is not written in the line before`);
  }
  Object.keys(f).forEach((k) => { if (/_SECRET$/.test(k) && PICTURE_FACTS.indexOf(k.replace(/_SECRET$/, '')) < 0) factLeaks.push(`${where}: unexpected secret fact ${k}`); });
}

for (const c of steps) {
  const r = S.check(c.problem, c.lines, c.opts);
  // expect.problemError: the problem itself is refused with this message (words outside the grammar of Part 3,
  // extension 2); counted in every total like any other case
  if (c.expect.problemError !== undefined) {
    const pass = !r.ok && r.problem.messageKey === c.expect.problemError;
    if (pass) { locationPass++; statePass++; allPass++; }
    rows.push({ c, pass, tags: [], why: pass ? '' : `problem ${r.ok ? 'read' : 'refused with ' + r.problem.messageKey} (expected it refused with ${c.expect.problemError})` });
    continue;
  }
  // expect.problemUnreadable: a guard that a problem stays unread (function notation in a story, extension 12)
  if (c.expect.problemUnreadable && !r.ok) { rows.push({ c, pass: true, why: '' }); allPass++; locationPass++; statePass++; continue; }
  // expect.refused: the problem must not be read, with this message key (a guard that a shape stays refused)
  if (c.expect.refused !== undefined || !r.ok) {
    const pass = !r.ok && r.problem.messageKey === c.expect.refused;
    if (pass) { locationPass++; statePass++; allPass++; }
    rows.push({ c, r: r.ok ? r : undefined, pass, tags: [], why: pass ? '' : (r.ok ? 'problem read as ' + r.problem.kind + ' (expected refused: ' + c.expect.refused + ')' : 'problem not read: ' + r.problem.message + (c.expect.refused ? ' (expected ' + c.expect.refused + ', got ' + r.problem.messageKey + ')' : '')) });
    continue;
  }
  if (c.expect.problemUnreadable) { rows.push({ c, pass: false, why: 'problem read, expected not read' }); continue; }
  checkPictureFacts('step ' + c.id, r);
  const e = c.expect;
  const locOk = r.firstWrong === e.firstWrong && (e.firstUnreadable === undefined || r.firstUnreadable === e.firstUnreadable) &&
    // optional (a story): the first counted line, the student's own equation for the story
    (e.modelIndex === undefined || r.modelIndex === e.modelIndex);
  // optional: the message on the first unreadable line, and the problem's answer text (teacher view)
  const unreadKey = r.firstUnreadable >= 0 ? r.lines[r.firstUnreadable].messageKey : undefined;
  const lineKeyOk = e.lineMessageKey === undefined || unreadKey === e.lineMessageKey;
  const answerOk = e.answerText === undefined || r.problem.answerText === e.answerText;
  const finishOk = r.state === e.state && (e.messageKey === undefined || r.messageKey === e.messageKey);
  // optional (classify problems, extension 7): the key of the one right reason the result carries
  const rightReasons = (r.reasons || []).filter((x) => x.right);
  const reasonsOk = (e.reasons === undefined || (rightReasons.length === 1 && rightReasons[0].key === e.reasons)) &&
    // optional: the right reason's numbers (the words the student must pick never state a false number)
    (e.reasonParams === undefined || (rightReasons.length === 1 && Object.keys(e.reasonParams).every((k) => String(rightReasons[0].params[k]) === String(e.reasonParams[k]))));
  // optional (Part 4, item 14): the message on the first wrong line (a meaning question's nudge)
  const wrongKeyOk = e.wrongMessageKey === undefined || (r.firstWrong >= 0 && r.lines[r.firstWrong].messageKey === e.wrongMessageKey);
  // optional: each line's note ('side calculation', ...), in order (undefined for a line with no note)
  const notesOk = e.notes === undefined || e.notes.every((n, k) => r.lines[k] && r.lines[k].note === n);
  // optional (ideas step 1): each line's readAs (how a decimal comma or a bare number was read), in order
  const readAsOk = e.readAs === undefined || e.readAs.every((n, k) => r.lines[k] && r.lines[k].readAs === n);
  // optional: where the first wrong line went wrong (StepCheck.locate, as the page calls it: the line before it, or the
  // problem), as { level, part } with part the marked text of the normalized line
  let lookGot = null;
  if (e.look !== undefined && r.firstWrong >= 0) {
    const wl = r.lines[r.firstWrong];
    try { const L = S.locate(r.problem, wl.prevIndex >= 0 ? r.lines[wl.prevIndex].raw : null, wl.raw); lookGot = { level: L.level, part: L.text.slice(L.start, L.end) }; } catch (err) { lookGot = { level: 'error', part: String(err) }; }
  }
  const lookOk = e.look === undefined || (!!lookGot && lookGot.level === e.look.level && lookGot.part === e.look.part);
  const stateOk = finishOk && lineKeyOk && answerOk && reasonsOk && wrongKeyOk && notesOk && readAsOk && lookOk;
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
  // optional: facts the wrong line's diagnosis must hold, exactly (the picture facts: ids and written terms only)
  const factsOk = !e.facts || (r.firstWrong >= 0 && Object.keys(e.facts).every((k) => stable(facts[k]) === stable(e.facts[k])));
  const wrongSolution = r.firstWrong >= 0 ? r.lines[r.firstWrong].solution : undefined;
  const solutionOk = e.wrongSolution === undefined || wrongSolution === e.wrongSolution;
  if (e.tags || e.notTags || e.reason !== undefined || e.mistake !== undefined || e.noFacts || e.facts || e.wrongSolution !== undefined) {
    tagChecks++;
    tagsOk = (!e.tags || e.tags.every((t) => tags.includes(t))) && notTagsOk && reasonOk && mistakeOk && noFactsOk && factsOk && solutionOk;
    if (tagsOk) tagPass++;
  }
  if (locOk) locationPass++;
  if (stateOk) statePass++;
  const pass = locOk && stateOk && tagsOk;
  if (pass) allPass++;
  rows.push({
    c, r, pass, tags,
    why: pass ? '' : [
      !locOk ? `first wrong line ${r.firstWrong + 1 || 'none'} (expected ${e.firstWrong + 1 || 'none'})${e.modelIndex !== undefined ? ', model line ' + r.modelIndex + ' (expected ' + e.modelIndex + ')' : ''}` : '',
      !finishOk ? `state ${r.state}${e.messageKey ? ' / ' + r.messageKey : ''} (expected ${e.state}${e.messageKey ? ' / ' + e.messageKey : ''})` : '',
      !lineKeyOk ? `unreadable line message ${unreadKey} (expected ${e.lineMessageKey})` : '',
      !lookOk ? `look mark ${JSON.stringify(lookGot)} (expected ${JSON.stringify(e.look)})` : '',
      !notesOk ? `line notes ${JSON.stringify(r.lines.map((x) => x.note))} (expected ${JSON.stringify(e.notes)})` : '',
      !readAsOk ? `read as ${JSON.stringify(r.lines.map((x) => x.readAs))} (expected ${JSON.stringify(e.readAs)})` : '',
      !answerOk ? `answer text ${r.problem.answerText} (expected ${e.answerText})` : '',
      !reasonsOk ? `right reason ${rightReasons.map((x) => x.key + ' ' + JSON.stringify(x.params)).join(', ') || 'none'} (expected ${e.reasons}${e.reasonParams ? ' ' + JSON.stringify(e.reasonParams) : ''})` : '',
      e.tags && !e.tags.every((t) => tags.includes(t)) ? `tags [${tags.join(', ')}] (expected ${e.tags.join(', ')})` : '',
      !notTagsOk ? `tags [${tags.join(', ')}] (expected none of ${e.notTags.join(', ')})` : '',
      !reasonOk ? `reason ${reason} (expected ${e.reason})` : '',
      !mistakeOk ? `mistake ${mistake} (expected ${e.mistake})` : '',
      !noFactsOk ? `facts [${Object.keys(facts).join(', ')}] (expected none of ${e.noFacts.join(', ')})` : '',
      !factsOk ? Object.keys(e.facts).filter((k) => stable(facts[k]) !== stable(e.facts[k])).map((k) => `facts.${k} ${stable(facts[k])} (expected ${stable(e.facts[k])})`).join('; ') : '',
      !solutionOk ? `wrong line's solution ${wrongSolution} (expected ${e.wrongSolution})` : ''
    ].filter(Boolean).join('; ')
  });
}

// Step A1 (rounding): the two switches of the `rounding` section of src/steps-config.js, which the engine reads each
// time it checks a rounded problem.
// (1) strictLast: false with exactFinishes: true gives every case of the rounding group the verdict it had before the
//     step. `was` on a case is a copy of that verdict (RD4, RD15, RD18, RD22 and the A1- cases that changed); a case
//     with no `was` did not change, so its `expect` is the old verdict too. (The A1b- cases of the follow-up step
//     are about a line written after the answer, which no switch brings back: their `was` is the verdict with the
//     switches set back, where the answer above such a line may be unrounded and still finish the work.)
// (2) Each switch alone, and no `rounding` section at all (the strict rule).
// The config object is the one the engine reads, so it is put back in a finally: nothing after this section sees it.
const SC = require('../src/steps-config.js');
const RD_FIELDS = ['firstWrong', 'firstUnreadable', 'lineMessageKey', 'state', 'messageKey', 'reason', 'tags', 'notTags', 'mistake', 'answerText', 'refused', 'notes'];
function rdWhy(c, e) {
  const unknown = Object.keys(e).filter((k) => RD_FIELDS.indexOf(k) < 0);
  if (unknown.length) return 'the switch check does not read expect.' + unknown.join(', ');
  const r = S.check(c.problem, c.lines, c.opts);
  if (e.refused !== undefined || !r.ok) return !r.ok && r.problem.messageKey === e.refused ? '' : 'problem ' + (r.ok ? 'read' : 'refused with ' + r.problem.messageKey);
  const w = r.firstWrong >= 0 ? r.lines[r.firstWrong] : null, tags = w && w.diag ? w.diag.tags : [];
  const why = [];
  if (r.firstWrong !== e.firstWrong) why.push(`first wrong line ${r.firstWrong + 1 || 'none'} (expected ${e.firstWrong + 1 || 'none'})`);
  if (e.firstUnreadable !== undefined && r.firstUnreadable !== e.firstUnreadable) why.push(`first unreadable line ${r.firstUnreadable + 1 || 'none'} (expected ${e.firstUnreadable + 1 || 'none'})`);
  if (e.lineMessageKey !== undefined && (r.firstUnreadable >= 0 ? r.lines[r.firstUnreadable].messageKey : undefined) !== e.lineMessageKey) why.push(`unreadable line message ${r.firstUnreadable >= 0 ? r.lines[r.firstUnreadable].messageKey : undefined} (expected ${e.lineMessageKey})`);
  if (r.state !== e.state) why.push(`state ${r.state} (expected ${e.state})`);
  if (e.messageKey !== undefined && r.messageKey !== e.messageKey) why.push(`message ${r.messageKey} (expected ${e.messageKey})`);
  if (e.reason !== undefined && (w ? w.reason : undefined) !== e.reason) why.push(`reason ${w ? w.reason : undefined} (expected ${e.reason})`);
  if (e.tags && !e.tags.every((t) => tags.includes(t))) why.push(`tags [${tags.join(', ')}] (expected ${e.tags.join(', ')})`);
  if (e.notTags && !e.notTags.every((t) => !tags.includes(t))) why.push(`tags [${tags.join(', ')}] (expected none of ${e.notTags.join(', ')})`);
  if (e.mistake !== undefined && D.pickMistake(r) !== e.mistake) why.push(`mistake ${D.pickMistake(r)} (expected ${e.mistake})`);
  if (e.answerText !== undefined && r.problem.answerText !== e.answerText) why.push(`answer text ${r.problem.answerText}`);
  if (e.notes !== undefined && !e.notes.every((n, k) => r.lines[k] && r.lines[k].note === n)) why.push(`line notes ${JSON.stringify(r.lines.map((x) => x.note))}`);
  return why.join('; ');
}
const rdCases = steps.filter((c) => c.group === 'rounding');
const rdChanged = rdCases.filter((c) => c.was);
const rdSwitchFails = [];
const rdKeep = SC.rounding;
if (!rdKeep || rdKeep.strictLast !== true || rdKeep.exactFinishes !== false) rdSwitchFails.push('src/steps-config.js rounding is not { strictLast: true, exactFinishes: false }: ' + JSON.stringify(rdKeep));
if (rdChanged.length < 20) rdSwitchFails.push('only ' + rdChanged.length + ' rounding cases carry the verdict before the step (`was`)');
steps.filter((c) => c.was && c.group !== 'rounding').forEach((c) => rdSwitchFails.push(c.id + ': `was` is read on rounding cases only'));
try {
  // as shipped: the strict rule (the main loop above checked every `expect`; here, that each `was` really differs)
  rdChanged.forEach((c) => { if (!rdWhy(c, c.was)) rdSwitchFails.push(c.id + ': the verdict before the step still holds with the switches as shipped'); });
  // (1) the switches set back: every rounding case as it was
  SC.rounding = { strictLast: false, exactFinishes: true };
  rdCases.forEach((c) => { const why = rdWhy(c, c.was || c.expect); if (why) rdSwitchFails.push(c.id + ' with strictLast: false, exactFinishes: true -> ' + why); });
  // (2) each switch alone: [the switches, problem, lines, the state]
  const P10 = 'Solve 3x = 10. Round to the nearest tenth.', R62 = 'Round 62.1504 to the nearest hundredth.';
  [
    [{ strictLast: true, exactFinishes: true }, P10, ['x = 10/3'], 'complete'], [{ strictLast: true, exactFinishes: true }, P10, ['x = 3.33'], 'incomplete'],
    [{ strictLast: true, exactFinishes: true }, P10, ['x = 3.3'], 'complete'], [{ strictLast: true, exactFinishes: true }, P10, ['x = 3.4'], 'wrong'],
    [{ strictLast: true, exactFinishes: true }, R62, ['62.1504'], 'incomplete'], [{ strictLast: true, exactFinishes: true }, R62, ['62.150'], 'incomplete'],
    [{ strictLast: false, exactFinishes: false }, P10, ['x = 10/3'], 'incomplete'], [{ strictLast: false, exactFinishes: false }, P10, ['x = 3.33'], 'complete'],
    [{ strictLast: false, exactFinishes: false }, P10, ['x = 3.3'], 'complete'], [{ strictLast: false, exactFinishes: false }, P10, ['x = 3.4'], 'wrong'],
    [{ strictLast: false, exactFinishes: false }, R62, ['62.1504'], 'incomplete'], [{ strictLast: false, exactFinishes: false }, R62, ['62.150'], 'complete'],
    [{ strictLast: false, exactFinishes: true }, R62, ['62.1504'], 'incomplete'],   // "Round 62.1504 …" never took the number as given
    [{}, P10, ['x = 3.33'], 'incomplete'], [{}, P10, ['x = 10/3'], 'incomplete'], [{}, P10, ['x = 3.3'], 'complete'],   // a key left out: the strict rule
    [undefined, P10, ['x = 3.33'], 'incomplete'], [undefined, P10, ['x = 10/3'], 'incomplete'], [undefined, P10, ['x = 3.3'], 'complete']   // no section at all
  ].forEach((x) => {
    SC.rounding = x[0];
    const r = S.check(x[1], x[2]);
    if (!r.ok || r.state !== x[3]) rdSwitchFails.push(`${JSON.stringify(x[0])}: ${x[1]} with ${x[2].join(' | ')} is ${r.ok ? r.state : 'refused'} (expected ${x[3]})`);
  });
} finally { SC.rounding = rdKeep; }

// Classify problems (extension 7): the "Why?" reasons are plain data, 2 or 3 of them with exactly one right, in the
// same order on every check, each a key with English and Spanish words in src/strings.js; their words (filled in, both
// languages) never hold the answer word and pass the answer-leak guard, so the reasons never give the word away.
const STR = require('../src/strings.js');
const plainWord = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const clFails = [];
let clCount = 0;
for (const x of rows) {
  if (!x.r || x.r.problem.kind !== 'classify') continue;
  clCount++;
  const P = x.r.problem, list = x.r.reasons || [], again = S.check(x.c.problem, x.c.lines, x.c.opts).reasons || [];
  if (list.length < 2 || list.length > 3 || list.filter((y) => y.right).length !== 1) clFails.push(`${x.c.id}: ${list.length} reasons, ${list.filter((y) => y.right).length} right`);
  if (JSON.stringify(list) !== JSON.stringify(again)) clFails.push(`${x.c.id}: the reasons come in a different order on a second check`);
  const words = [P.classify.answer, P.classify.answerEs].map(plainWord);
  list.forEach((y) => ['en', 'es'].forEach((lg) => {
    const tpl = STR[lg][y.key];
    if (typeof tpl !== 'string') { clFails.push(`${x.c.id}: no ${lg} words for ${y.key}`); return; }
    const text = S.fillMessage(tpl, y.params);
    if (/\{\w+\}/.test(text)) clFails.push(`${x.c.id}: ${lg} ${y.key} leaves a hole: ${text}`);
    const plain = ' ' + plainWord(text).replace(/[^a-z0-9ñ]+/g, ' ') + ' ';
    words.forEach((w) => { if (plain.indexOf(' ' + w.replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' ') >= 0) clFails.push(`${x.c.id}: ${lg} ${y.key} holds the answer word "${w}": ${text}`); });
    if (S.leakCheck(text, P)) clFails.push(`${x.c.id}: ${lg} ${y.key} fails the leak guard: ${text}`);
  }));
}

// src/engine.js stays ES5: the classify shuffle's 32-bit multiply is written out, never Math.imul (ES2015)
if (/Math\.imul\s*\(/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'engine.js'), 'utf8'))) clFails.push('src/engine.js calls Math.imul (ES2015); the engine stays ES5');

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
  checkPictureFacts('sample ' + p.id, a);
  const tags = a.ok && a.firstWrong >= 0 ? (a.lines[a.firstWrong].diag || { tags: [] }).tags : [];
  const mistake = D.pickMistake(a) || 'other';
  const skillMistakes = withPrerequisites(p.skills || []).flatMap((id) => SKILLS[id].commonMistakes);
  const fits = mistake === 'other' || skillMistakes.indexOf(mistake) >= 0;
  const pass = a.ok && b.ok && a.state === 'wrong' && b.state === 'complete' && fits;
  return { p, pass, fits, wrongLine: a.ok ? a.firstWrong + 1 : null, tags, mistake, solState: b.ok ? b.state : 'unreadable' };
});

// graphs (Part 4, item 15a; extension 6): the graph reader leaves the other kinds alone (function notation, "is it a
// function?", data plots, equations and systems to solve), whatever reads them
{
  const notGraph = ['f(x) = 2x + 1. Find f(3).', 'f(x) = 5x + 6. If g(x) = f(x) + k and g(1) = 20, find k.', 'g(x) = f(x + 7). How is the graph of g related to the graph of f?',
    'Is this relation a function? {(1, 2), (2, 3), (1, 4)}', 'Make a scatter plot of (1, 2), (2, 4), (3, 5).', 'Make a dot plot of 3, 5, 5, 7.', 'Solve the system by graphing: y = x + 1 and y = −x + 5',
    'Solve 3x + y = 12 for x', 'Find the vertex of y = (x − 2)² + 3', 'Solve 2x + 1 < 7'];
  const graphOnes = notGraph.filter((t) => { const P = S.analyzeProblem(t); return P && P.kind === 'graph'; });
  if (graphOnes.length) { console.log('FAIL graph reader took: ' + graphOnes.join(' | ')); process.exitCode = 1; }
  // every graph problem's own answer text (the teacher view's "Answer", the warm-up fallback) finishes it, in English
  // and in Spanish: the bank, the check-up items and the graph cases
  const items = require('../data/diagnostic-items.json').items;
  const gTexts = Array.from(new Set(D.problems.map((p) => p.text).concat(items.map((x) => x.text), steps.filter((c) => c.group === 'graph').map((c) => c.problem))));
  const short = [];
  let gCount = 0;
  gTexts.forEach((t) => {
    const P = S.analyzeProblem(t);
    if (!P.ok || P.kind !== 'graph') return;
    gCount++;
    [P.answerText, P.answerTextEs].forEach((a) => { const r = S.check(t, [a]); if (!r.ok || r.state !== 'complete') short.push(`${t} -> "${a}" is ${r.ok ? r.state : 'refused'}`); });
  });
  if (short.length) { console.log('FAIL graph answer texts that do not finish their problem:\n  ' + short.join('\n  ')); process.exitCode = 1; }
  else console.log(`Graph answer texts: all ${gCount} graph problems (bank, check-up, cases) finish with their own answer, EN and ES`);
}
const leakRows = leaks.map((g) => {
  const P = S.analyzeProblem(g.problem);
  const found = !!S.leakCheck(g.text, P, g.opts);
  return { g, pass: found === g.leak, found };
});
// an answer line in the other language's words (StepCheck.dataPhrase, StepCheck.graphPhrase), read back by check()
const phraseRows = phrases.map((c) => {
  const why = [];
  let got;
  try { got = S[c.fn](c.text, c.lang); } catch (e) { got = 'threw ' + e.message; }
  if (got !== c.expect) why.push(`gives ${JSON.stringify(got)} (expected ${JSON.stringify(c.expect)})`);
  if (c.problem && typeof got === 'string') {
    const r = S.check(c.problem, [got]);
    if (!r.ok || r.lines[0].status !== 'ok') why.push(`check() does not take "${got}": ${r.ok ? r.lines[0].status : 'problem not read'}`);
  }
  return { c, got, pass: !why.length, why: why.join('; ') };
});
// the picture of a graph the problem tells of: its window, and the points the problem names (the ones it marks)
const windowRows = windows.map((c) => {
  const P = S.analyzeProblem(c.problem), D0 = P.ok && P.graph && P.graph.draw, w = D0 && D0.window, fn = D0 && (D0.fns || [])[0], why = [];
  if (!w) why.push('no picture');
  else {
    const got = [w.xmin, w.xmax, w.ymin, w.ymax], named = fn && fn.named ? fn.named.map((p) => [p.x, p.y]) : null;
    if (JSON.stringify(got) !== JSON.stringify(c.window)) why.push(`window ${JSON.stringify(got)} (expected ${JSON.stringify(c.window)})`);
    if (JSON.stringify(named) !== JSON.stringify(c.named)) why.push(`names ${JSON.stringify(named)} (expected ${JSON.stringify(c.named)})`);
  }
  return { c, pass: !why.length, why: why.join('; ') };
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

// StepCheck.rewrite(): the lines the pictures write in explore mode. Every line written must be a line check()
// marks ok (it is checked again on the page, like a typed line), have the same value as the line before, read
// back with terms(), and take exactly 2 tiles away for each zero pair.
const REWRITE_REASONS = ['unreadable', 'not-an-expression', 'unknown-op', 'no-such-term', 'too-few', 'same-term', 'in-group',
  'not-like', 'zero-term', 'same-sign', 'not-whole', 'count', 'written-form', 'double-sign', 'already', 'number'];
const idMapText = (m) => Object.keys(m).map((k) => k + '>' + (m[k] || '-')).join(' ');
// what every written line must keep: [] when it does, else what went wrong
function rewriteProblems(problem, before, beforeLines, r, op) {
  const why = [];
  if (S.normalize(r.text) !== r.normalized) why.push(`text "${r.text}" doesn't normalize to "${r.normalized}"`);
  const T0 = S.terms(before), T1 = S.terms(r.normalized);
  if (!T1.ok) { why.push('terms() refuses the line written: ' + T1.reason); return why; }
  if (!S.sameExpr(S.parseLine(T0.normalized), S.parseLine(r.normalized))) why.push('not the same value as the line before');
  const res = S.check(problem, beforeLines.concat([r.text]));
  if (!res.ok) why.push('problem not read');
  else if (res.lines.some((l) => l.status !== 'ok')) why.push('check(): ' + res.lines.map((l) => l.status).join(', '));
  // per kind of term the total is the same, and each zero pair takes 2 tiles (one from each term)
  const totals = (T) => T.sides[0].likes.filter((L) => L.total.n !== 0).map((L) => L.like + ' ' + L.total.n + '/' + L.total.d).sort().join(', ');
  if (totals(T0) !== totals(T1)) why.push(`kind totals ${totals(T0)} -> ${totals(T1)}`);
  const whole = (T) => T.sides[0].terms.every((t) => t.value.d === 1);
  const tiles = (T) => T.sides[0].terms.reduce((a, t) => a + Math.abs(t.value.n), 0);
  if (whole(T0) && whole(T1)) {
    if (op.type === 'zero-pair' && tiles(T0) - tiles(T1) !== 2 * r.pairs) why.push(`tiles ${tiles(T0)} -> ${tiles(T1)} for ${r.pairs} pair(s)`);
    if (op.type === 'group' && tiles(T0) !== tiles(T1)) why.push(`tiles ${tiles(T0)} -> ${tiles(T1)} when only moving terms`);
    if (op.type === 'combine' && tiles(T0) < tiles(T1)) why.push(`tiles ${tiles(T0)} -> ${tiles(T1)} when putting terms together`);
  }
  // every term of the line before is in the id map, and the ids it points to are terms of the new line
  const newIds = T1.sides[0].terms.map((t) => t.id), olds = T0.sides[0].terms.map((t) => t.id);
  const targets = olds.map((k) => r.idMap[k]).filter(Boolean);
  if (!olds.every((k) => k in r.idMap) || targets.some((k) => newIds.indexOf(k) < 0) || new Set(targets).size !== targets.length) why.push('id map ' + idMapText(r.idMap));
  return why;
}
const rewriteRows = rewriteCases.map((c) => {
  const T = S.terms(c.input);
  if (c.tamper) c.tamper(T);
  const r = S.rewrite(T, c.op), why = [];
  if (c.reason !== undefined) {
    if (r.ok) why.push(`wrote "${r.text}", expected refused: ${c.reason}`);
    else if (r.reason !== c.reason) why.push(`reason ${r.reason} (expected ${c.reason})`);
  } else if (!r.ok) why.push('refused: ' + r.reason);
  else {
    const problem = c.problem || 'Simplify ' + c.input, before = c.before || [];
    if (r.text !== c.text) why.push(`wrote "${r.text}" (expected "${c.text}")`);
    why.push(...rewriteProblems(problem, c.input, before, r, c.op));
    const res = S.check(problem, before.concat([r.text]));
    if (c.state && res.ok && res.state !== c.state) why.push(`state ${res.state} (expected ${c.state})`);
    if (c.pairs !== undefined && r.pairs !== c.pairs) why.push(`pairs ${r.pairs} (expected ${c.pairs})`);
    if (c.idMap !== undefined && idMapText(r.idMap) !== c.idMap) why.push(`id map ${idMapText(r.idMap)} (expected ${c.idMap})`);
  }
  return { c, r, pass: !why.length, why: why.join('; ') };
});
// Fixed-seed fuzz: like-terms lines in the forms students write (x and x² terms and numbers, 3x, 3*x, 3·x, 3 x,
// + −3, + (−3x), with and without spaces, now and then 0.5x, (1/2)x, 2x·3), every action on every pair of terms,
// and the explore flow: one line per zero pair, then putting each kind together, until the work is finished.
function rewriteFuzz(N, seed) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const out = { lines: 0, ops: 0, written: 0, refused: {}, flows: 0, flowLines: 0, fails: [] };
  const fail = (s) => { if (out.fails.length < 30) out.fails.push(s); };
  for (let it = 0; it < N; it++) {
    const v = pick(['x', 'x', 'x', 'n', 'y']), compact = rnd() < 0.2, sp = compact ? '' : ' ';
    const n = 2 + Math.floor(rnd() * 6);
    let line = '';
    for (let k = 0; k < n; k++) {
      const kind = pick(['x', 'x', 'x2', '1', '1']), neg = rnd() < 0.45, c = pick([1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 9, 12]);
      const lp = kind === 'x' ? v : kind === 'x2' ? pick([v + '²', v + '^2']) : '';
      const style = rnd();
      let body;
      if (!lp) body = style < 0.05 ? pick(['0.5', '1.5']) : String(c);
      else if (style < 0.04) body = pick(['0.5', '1.5', '(1/2)']) + lp;
      else if (style < 0.07 && kind === 'x') body = '2' + v + '·' + c;
      else if (c === 1) body = lp;
      else body = c + pick(['', '', '', '', '*', '·', ' ']) + lp;
      if (k === 0) line += (neg ? '−' : '') + body;
      else if (!neg) line += sp + '+' + sp + body;
      else { const f = rnd(); line += f < 0.8 ? sp + '−' + sp + body : f < 0.9 ? sp + '+' + sp + '−' + body : sp + '+' + sp + '(−' + body + ')'; }
    }
    if (line.indexOf(v) < 0) continue;   // numbers only: not a problem the page takes
    const problem = 'Simplify ' + line, P = S.analyzeProblem(problem);
    if (!P.ok) { fail(`problem not read: ${problem}`); continue; }
    const T = S.terms(P.body);
    if (!T.ok) { fail(`terms() refuses ${P.body}: ${T.reason}`); continue; }
    out.lines++;
    const ts = T.sides[0].terms;
    const run = (op) => {
      out.ops++;
      const r = S.rewrite(T, op);
      if (!r.ok) {
        out.refused[r.reason] = (out.refused[r.reason] || 0) + 1;
        if (REWRITE_REASONS.indexOf(r.reason) < 0) fail(`${JSON.stringify(P.body)} ${JSON.stringify(op)}: refused ${r.reason}${r.tried ? ' "' + r.tried + '"' : ''}${r.error ? ' ' + r.error : ''}`);
        return;
      }
      out.written++;
      const why = rewriteProblems(problem, P.body, [], r, op);
      if (why.length) fail(`${JSON.stringify(P.body)} ${JSON.stringify(op)} -> ${JSON.stringify(r.text)}: ${why.join('; ')}`);
    };
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      run({ type: 'zero-pair', a: ts[i].id, b: ts[j].id });
      run({ type: 'zero-pair', a: ts[j].id, b: ts[i].id, count: 'all' });
      run({ type: 'combine', ids: [ts[i].id, ts[j].id] });
    }
    T.sides[0].likes.forEach((L) => { if (L.termIds.length > 2) run({ type: 'combine', ids: L.termIds.slice() }); });
    run({ type: 'group' });
    run({ type: 'group', order: 'power' });
    // the flow: a random zero pair while there is one, then each kind put together; every line checked in order
    const lines = [];
    let cur = P.body, guard = 0;
    for (;;) {
      if (++guard > 60) { fail(`flow does not end: ${problem}`); break; }
      const C = S.terms(cur), cs = C.sides[0].terms, pairs = [];
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
        if (cs[i].like !== cs[j].like || (cs[i].value.n < 0) === (cs[j].value.n < 0)) continue;
        const r = S.rewrite(C, { type: 'zero-pair', a: cs[i].id, b: cs[j].id });
        if (r.ok) pairs.push(r);
      }
      let r = pairs.length ? pick(pairs) : null;
      if (!r) {
        const L = C.sides[0].likes.find((k) => k.termIds.length > 1);
        if (!L) break;
        r = S.rewrite(C, { type: 'combine', ids: L.termIds.slice() });
        if (!r.ok) { fail(`flow: can't put together ${L.like} in ${JSON.stringify(cur)}: ${r.reason}`); break; }
      }
      lines.push(r.text);
      cur = r.normalized;
    }
    if (lines.length) {
      out.flows++;
      out.flowLines += lines.length;
      // finished, unless a term left on its own is written in a form that still needs simplifying (2x·3)
      const plain = S.terms(cur).sides[0].terms.every((t) => t.notes.every((x) => ['coefficient-1', 'coefficient-minus-1', 'double-sign', 'parentheses'].indexOf(x) >= 0));
      const res = S.check(problem, lines);
      if (!res.ok || res.lines.some((l) => l.status !== 'ok') || (plain && res.state !== 'complete')) fail(`flow ${problem} | ${JSON.stringify(lines)}: ${res.ok ? res.state + ' ' + res.lines.map((l) => l.status).join(',') : 'not read'}`);
    }
  }
  return out;
}
const rewriteGen = rewriteFuzz(Number(process.env.REWRITE_FUZZ) || 200, 20261023);   // REWRITE_FUZZ=5000 for a longer run

const n = steps.length;
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 100) + '%';
const summary = [
  `Step cases: ${n}`,
  `  First wrong step found in the right place: ${locationPass}/${n} (${pct(locationPass, n)})`,
  `  Finished / unfinished state correct: ${statePass}/${n} (${pct(statePass, n)})`,
  `  Mistake type detected (where specified): ${tagPass}/${tagChecks} (${pct(tagPass, tagChecks)})`,
  `  Cases fully passing: ${allPass}/${n} (${pct(allPass, n)})`,
  `Rounding switches (Step A1): ${rdCases.length} rounding cases as they were before the step with strictLast: false and exactFinishes: true (${rdChanged.length} of them with another verdict as shipped), each switch alone, and no config: ${rdSwitchFails.length ? rdSwitchFails.length + ' problems' : 'all pass'}`,
  `Answer-leak guard: ${leakRows.filter((x) => x.pass).length}/${leakRows.length}; picture facts (group, merged, picture) hold ids and written terms only: ${factLeaks.length ? factLeaks.length + ' problems' : 'all pass'}`,
  `Example verifier: ${exRows.filter((x) => x.pass).length}/${exRows.length}`,
  `Answer lines in the other language (dataPhrase, graphPhrase): ${phraseRows.filter((x) => x.pass).length}/${phraseRows.length}`,
  `Windows and named points of a given graph's picture: ${windowRows.filter((x) => x.pass).length}/${windowRows.length}`,
  `Classify reasons (extension 7): ${clCount} classify cases, reasons right, deterministic, worded in both languages and never holding the answer word: ${clFails.length ? clFails.length + ' problems' : 'all pass'}`,
  `Problem bank: ${bankRows.filter((x) => x.pass).length}/${bankRows.length} problems valid; samples with a detected mistake type: ${bankRows.filter((x) => x.mistake !== 'other').length}/${bankRows.length}; planted mistake listed by its skills: ${bankRows.filter((x) => x.fits).length}/${bankRows.length}`,
  `Written terms (StepCheck.terms): hand cases ${termRows.filter((x) => x.pass).length}/${termRows.length}; generated expressions ${termGen.ok}/${termGen.n}; shapes that must be refused ${termRefuse.ok}/${termRefuse.n}`,
  `  Practice and real-work lines: ${termCorpus.n - termCorpus.fails.length}/${termCorpus.n} pass (${termCorpus.ok} read, ${termCorpus.refused} refused with a known reason, ${termCorpus.reasons.mismatch || 0} mismatches)`,
  `Lines the pictures write (StepCheck.rewrite): hand cases ${rewriteRows.filter((x) => x.pass).length}/${rewriteRows.length}; fuzz ${rewriteGen.lines} lines, ${rewriteGen.ops} actions, ${rewriteGen.written} lines written, ${rewriteGen.flows} explore flows (${rewriteGen.flowLines} lines): ${rewriteGen.fails.length ? rewriteGen.fails.length + ' problems' : 'all pass'}`
].join('\n');
console.log(summary);
rows.filter((x) => !x.pass).forEach((x) => console.log('FAIL', x.c.id, x.c.note, '->', x.why));
rdSwitchFails.forEach((f) => console.log('FAIL rounding switch', f));
leakRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL leak', x.g.id, x.g.text, 'found=', x.found));
factLeaks.forEach((s) => console.log('FAIL picture facts', s));
clFails.forEach((s) => console.log('FAIL classify reasons', s));
exRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL example', x.v.id, JSON.stringify(x.res)));
windowRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL window', x.c.id, x.c.problem, '->', x.why));
phraseRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL phrase', x.c.id, x.c.fn, JSON.stringify(x.c.text), '->', x.why));
termRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL terms', x.c.id, JSON.stringify(x.c.input), '->', x.why));
termGen.fails.concat(termRefuse.fails).slice(0, 20).forEach((f) => console.log('FAIL terms generated', f));
termCorpus.fails.forEach((f) => console.log('FAIL terms corpus', f));
rewriteRows.filter((x) => !x.pass).forEach((x) => console.log('FAIL rewrite', x.c.id, JSON.stringify(x.c.input), JSON.stringify(x.c.op), '->', x.why));
rewriteGen.fails.forEach((f) => console.log('FAIL rewrite fuzz', f));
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
md += '\n## Lines the pictures write (StepCheck.rewrite)\n\nIn explore mode each picture action (take away a zero pair, put terms of one kind together, move each kind together) writes the next line. Each line written is checked with check() like a typed line, has the same value as the line before, and takes exactly 2 tiles away for each zero pair. ';
md += `Also checked: ${rewriteGen.lines} generated like-terms lines, ${rewriteGen.ops} actions (${rewriteGen.written} lines written; refused: ${Object.keys(rewriteGen.refused).sort().map((k) => k + ' ' + rewriteGen.refused[k]).join(', ')}) and ${rewriteGen.flows} explore flows, one line per zero pair until the work is finished (${rewriteGen.flowLines} lines; ${rewriteGen.fails.length} problems).\n\n`;
md += '| ID | Group | Line | Action | Line written | Result |\n| --- | --- | --- | --- | --- | --- |\n';
const opText = (op) => op.type + (op.a ? ' ' + op.a + ', ' + op.b : '') + (op.count !== undefined ? ' (' + op.count + ')' : '') + (op.ids ? ' ' + op.ids.join(', ') : '') + (op.order ? ' (' + op.order + ')' : '');
for (const x of rewriteRows) md += `| ${x.c.id} | ${x.c.group} | ${esc(x.c.input.length > 40 ? x.c.input.slice(0, 37) + '...' : x.c.input)} | ${esc(opText(x.c.op).length > 40 ? opText(x.c.op).slice(0, 37) + '...' : opText(x.c.op))} | ${x.r.ok ? esc(x.r.text) : 'refused: ' + x.r.reason} | ${x.pass ? 'pass' : 'FAIL: ' + esc(x.why)} |\n`;
fs.writeFileSync(path.join(__dirname, 'REPORT.md'), md);

// normalize(text, { keepVerb: true }) keeps the problem's verb (the page keys a typed problem by it, review fix 5b-5's
// follow-up): "Factor 6x + 9" and "Simplify 6x + 9" are two keys, while a line copied with its verb reads as its math
const keyFails = [
  [S.normalize('Factor 6x + 9', { keepVerb: true }), 'factor 6x + 9'], [S.normalize('Simplify 6x + 9', { keepVerb: true }), 'simplify 6x + 9'],
  [S.normalize('Solve for y: 2x + y = 4', { keepVerb: true }), 'solve for y: 2x + y = 4'], [S.normalize('Factor 6x + 9'), '6x + 9'], [S.normalize('Solve 2(x + 3) = 14'), '2(x + 3) = 14'],
].filter((x) => x[0] !== x[1]);
keyFails.forEach((x) => console.log('FAIL normalize keepVerb: got "' + x[0] + '", wanted "' + x[1] + '"'));
const failed = keyFails.length > 0 || rdSwitchFails.length > 0 || rows.some((x) => !x.pass) || leakRows.some((x) => !x.pass) || factLeaks.length > 0 || clFails.length > 0 || exRows.some((x) => !x.pass) || phraseRows.some((x) => !x.pass) || windowRows.some((x) => !x.pass) || bankRows.some((x) => !x.pass) ||
  termRows.some((x) => !x.pass) || termGen.fails.length > 0 || termRefuse.fails.length > 0 || termCorpus.fails.length > 0 ||
  rewriteRows.some((x) => !x.pass) || rewriteGen.fails.length > 0;
process.exitCode = failed ? 1 : 0;
