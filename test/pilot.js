/*
 * Checks the V5 like-terms pilot (src/problems.js, the problems with `pilot`) in Node.
 * Usage: node test/pilot.js
 *
 *  - ten problems, numbered 1-10, each a Simplify problem the engine reads (one "Subtract A from B");
 *  - the solution checks complete; the sample's flagged line has the planted mistake (the first likely one);
 *  - every likely mistake: the engine flags it, names the listed mistake id, and src/explore.js gives the listed
 *    picture card (or none); every card passes the answer-leak guard in English and Spanish (its caption, its
 *    demo words and the line it draws hold neither the answer nor the corrected line);
 *  - the mistake ids are commonMistakes of the problem's skills or the skills under them;
 *  - docs/like-terms-pilot.md is up to date (node scripts/pilot-review.js).
 */
'use strict';
const fs = require('fs');
const S = require('../src/engine.js');
const E = require('../src/explore.js');
const P = require('../src/pictures.js');
const D = require('../src/problems.js');
const STR = require('../src/strings.js');
const R = require('../scripts/pilot-review.js');
const skills = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const tr = (lang) => (k, p) => S.fillMessage(STR[lang][k] != null ? STR[lang][k] : '{missing:' + k + '}', p);
const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
// a skill's mistakes, with those of the skills under it (its prerequisites, all the way down)
function mistakesUnder(ids) {
  const out = new Set(), seen = new Set();
  const walk = (id) => { if (seen.has(id) || !byId[id]) return; seen.add(id); (byId[id].commonMistakes || []).forEach((m) => out.add(m)); (byId[id].prerequisites || []).forEach(walk); };
  ids.forEach(walk);
  return out;
}

const pilots = D.problems.filter((p) => p.pilot).sort((a, b) => a.pilot - b.pilot);
ok(pilots.length === 10 && pilots.every((p, i) => p.pilot === i + 1), `ten pilot problems numbered 1-10 (${pilots.map((p) => p.pilot).join(',')})`);
ok(new Set(pilots.map((p) => p.text)).size === pilots.length, 'no pilot problem twice');
ok(pilots.filter((p) => /^Subtract /.test(p.text)).length === 1, 'one "Subtract A from B" problem');
let slips = 0, cards = 0;
pilots.forEach((p) => {
  const A = S.analyzeProblem(p.text), w = p.id + ' (' + p.text + ')';
  ok(A.ok && A.kind === 'expr' && A.verb === 'simplify', `${w}: a Simplify problem the engine reads`);
  ok(p.topic === 'expression' && Array.isArray(p.likely) && p.likely.length >= 2 && p.likely.length <= 3, `${w}: under Simplify & factor, with 2 or 3 likely mistakes`);
  const sol = S.check(p.text, p.solution);
  ok(sol.ok && sol.state === 'complete', `${w}: the solution checks complete (${sol.state})`);
  const smp = S.check(p.text, p.sample);
  ok(smp.ok && smp.state === 'wrong' && D.pickMistake(smp) === p.likely[0].mistake, `${w}: the sample's flagged line has the planted mistake ${p.likely[0].mistake} (${D.pickMistake(smp)})`);
  const allowed = mistakesUnder(p.skills);
  p.likely.forEach((l, i) => {
    const r = S.check(p.text, l.lines), lw = `${w} likely ${i + 1} (${l.lines.join(' → ')})`;
    slips++;
    if (!ok(r.ok && r.state === 'wrong', `${lw}: the engine flags it (${r.state})`)) return;
    ok(D.pickMistake(r) === l.mistake, `${lw}: named ${l.mistake} (${D.pickMistake(r)})`);
    ok(allowed.has(l.mistake), `${lw}: ${l.mistake} is a common mistake of ${p.skills.join(', ')} or the skills under them`);
    const c = E.forMistake(r), got = c ? c.kind + '/' + c.model : null;
    ok(got === l.picture, `${lw}: picture ${l.picture} (${got})`);
    if (l.picture) ok(!!R.PICTURE_WORDS[l.picture], `${lw}: the review sheet has words for ${l.picture}`);
    if (!c) return;
    cards++;
    // the card shows the line before as written: never the answer or the corrected line
    const prev = r.lines[r.firstWrong].prevIndex, before = S.terms(prev >= 0 ? r.lines[prev] : A.body).normalized;
    ok(c.line === before && S.normalize(c.line) !== S.normalize(A.answerText), `${lw}: the card draws the line before as written (${c.line})`);
    ['en', 'es'].forEach((lang) => {
      const words = P.words([c.caption], tr(lang)) + (c.demo ? ' ' + P.words(c.demo.words, tr(lang)) : '');
      ok(!/\{[\w:.-]+\}|undefined/.test(words), `${lw}: the caption fills every placeholder (${lang})`);
      ok(!S.leakCheck(words, A), `${lw}: the card's words give nothing away (${lang}): ${words}`);
    });
  });
});
// the review sheet
const want = R.build();
ok(fs.existsSync(R.FILE) && fs.readFileSync(R.FILE, 'utf8') === want, 'docs/like-terms-pilot.md is up to date: run node scripts/pilot-review.js');
ok(pilots.every((p) => want.includes('## ' + p.pilot + '. ' + p.text)), 'the review sheet has a section per problem');
ok((want.match(/\*\*OK \/ change:\*\*/g) || []).length === 10, 'the review sheet has an OK / change line per problem');

fails.forEach((f) => console.log('FAIL pilot: ' + f));
console.log(`Like-terms pilot: ${pilots.length} problems, ${slips} likely mistakes (${cards} with a picture card), ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
