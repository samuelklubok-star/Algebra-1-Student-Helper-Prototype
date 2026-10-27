/*
 * Content generator (small steps, part 1, section 5; the pipeline is docs/content-prompts.md).
 * Usage: node scripts/content-gen.js
 *
 * Writes data/problems-pool.json (practice problems with a planted mistake in each sample), data/diagnostic-items.json
 * (short final-answer questions for the check-up) and docs/content-report.md (what every skill of the foundations and
 * linear-equations units got, what the engine checks, what was dropped and why, and the engine extensions that would
 * close the gaps). Deterministic: one seed, the same output on every run until a template or the engine changes.
 *
 * Every candidate is verified before it is kept: the engine reads the problem and finishes the solution step by step,
 * the sample is flagged exactly at its planted line, and the text is new (not in the hand-written bank, the worked
 * examples, the pool so far or the items). The templates are in scripts/content-templates.js.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const EX = require('../data/examples.json');
const SKILLS = require('../data/skills.json');
const TEMPLATES = require('./content-templates.js');

const ROOT = path.join(__dirname, '..');
const SEED = 20261027;
const PER_LEVEL = 3, WORDS = 3, ITEMS = 8;

// ---------------------------------------------------------------- helpers
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const norm = (s) => S.normalize(String(s || '')).replace(/\s+/g, '');
const body = (s) => String(s || '').replace(/^\s*[A-Za-zÁÉÍÓÚáéíóúñ]+\s*/, '');
const UNITS = ['foundations', 'linear-equations'];
const unitSkills = SKILLS.filter((s) => UNITS.includes(s.unit));

// ---------------------------------------------------------------- verification
function verify(c) {
  const word = !!c.story, text = c.story ? c.target : c.text, opts = word ? { word: true } : undefined;
  if (!text || !c.solution || !c.solution.length || !c.sample || !c.sample.length) return { ok: false, why: 'incomplete candidate' };
  const P = S.analyzeProblem(text);
  if (!P.ok) return { ok: false, why: 'the engine cannot read "' + text + '"' };
  const r = S.check(text, c.solution, opts);
  if (!r.ok || r.firstUnreadable >= 0) return { ok: false, why: 'a solution line is unreadable' };
  if (r.firstWrong >= 0) return { ok: false, why: 'solution line ' + (r.firstWrong + 1) + ' (' + c.solution[r.firstWrong] + ') is not accepted' };
  if (r.state !== 'complete') return { ok: false, why: 'the solution is not finished (' + r.state + ')' };
  let plant = c.plant;
  if (plant == null) { plant = 0; while (plant < c.sample.length && plant < c.solution.length && norm(c.sample[plant]) === norm(c.solution[plant])) plant++; }
  const rs = S.check(text, c.sample, opts);
  if (!rs.ok) return { ok: false, why: 'the sample is unreadable' };
  if (rs.firstWrong !== plant) return { ok: false, why: 'the sample is flagged at line ' + (rs.firstWrong + 1) + ', not the planted line ' + (plant + 1) };
  const named = D.pickMistake(rs);
  return { ok: true, named, plant, P };
}
function okText(c) {
  const t = c.story ? c.target : c.text;
  if (/\b(wrong|incorrect|failed)\b/i.test((c.story || '') + ' ' + (c.title || ''))) return false;
  // a story: at most three short sentences plus the question (the setting, the letter, the question, and for the
  // interpretation skill one more asking what the answer means), in both languages
  if (c.story && (c.story.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length > 4 || !c.storyEs || !c.titleEs || !c.title)) return false;
  return !!t;
}

// ---------------------------------------------------------------- generation
const seen = new Set();
D.base.forEach((p) => { seen.add(norm(body(p.target || p.text))); });
Object.values(EX.skills).forEach((list) => list.forEach((ex) => seen.add(norm(body(ex.problem)))));
const rng = mulberry(SEED);
const pool = [], items = [], report = [], dropped = [];
let dupes = 0;
const byMove = {};

function tryTemplates(list, want, accept, label, maxTries) {
  // round-robin over the templates until `want` are accepted (or the templates run dry)
  let got = 0, round = 0, dry = 0;
  while (got < want && round < (maxTries || 60)) {
    let any = false;
    for (const tpl of list) {
      if (got >= want) break;
      let c = null;
      try { c = tpl.make(rng); } catch (e) { c = null; }
      if (!c) continue;
      c.template = tpl.name;
      const key = norm(body(c.story ? c.target : c.text));
      if (seen.has(key)) { dupes++; continue; }
      if (!okText(c)) { dropped.push({ skill: label, level: tpl.level, template: tpl.name, text: c.story ? c.target : c.text, why: 'the story is too long or has no Spanish' }); continue; }
      const v = verify(c);
      if (!v.ok) { dropped.push({ skill: label, level: tpl.level, template: tpl.name, text: c.story ? c.target : c.text, why: v.why }); continue; }
      seen.add(key);
      accept(c, v, tpl);
      got++; any = true;
    }
    if (!any) dry++; else dry = 0;
    if (dry >= 8) break;
    round++;
  }
  return got;
}

unitSkills.forEach((skill) => {
  const T = TEMPLATES[skill.id];
  const row = { id: skill.id, name: skill.name, unit: skill.unit, support: skill.engineSupport, levels: [0, 0, 0], words: 0, items: 0, caught: 0, named: 0, total: 0, mistakes: {}, existing: D.base.filter((p) => (p.skills || []).includes(skill.id)).length };
  report.push(row);
  if (!T) { row.reason = TEMPLATES.dropped[skill.id] || 'no templates'; return; }
  const mine = [];
  const accept = (c, v, tpl) => {
    const p = { id: 'pool-' + skill.id + '-' + (mine.length + 1), topic: tpl.topic, level: tpl.level, pool: true, skills: [skill.id].concat(tpl.also || []) };
    if (c.story) { p.title = c.title; p.titleEs = c.titleEs; p.story = c.story; p.storyEs = c.storyEs; p.target = c.target; } else p.text = c.text;
    p.sample = c.sample; p.solution = c.solution; p.mistake = c.mistake; p.plant = v.plant; p.named = v.named;
    mine.push(p); pool.push(p);
    row.levels[tpl.level - 1]++; row.total++; if (c.story) row.words++;
    if (v.named === c.mistake) row.named++;
    row.caught++;
    row.mistakes[c.mistake] = (row.mistakes[c.mistake] || 0) + 1;
    (tpl.moves || []).forEach((m) => { byMove[m] = (byMove[m] || 0) + 1; });
  };
  for (let level = 1; level <= 3; level++) {
    const tpls = T.filter((t) => t.level === level);
    // the story templates of this level first (so the word count is reached inside the nine), then the rest
    const words = tpls.filter((t) => t.word), rest = tpls.filter((t) => !t.word);
    const wantWords = Math.min(words.length ? 1 : 0, PER_LEVEL);
    let n = wantWords ? tryTemplates(words, wantWords, accept, skill.id) : 0;
    n += tryTemplates(rest.length ? rest : words, PER_LEVEL - n, accept, skill.id);
  }
  // at least WORDS stories in all: more story templates until reached
  const wordTpls = T.filter((t) => t.word);
  if (row.words < WORDS && wordTpls.length) tryTemplates(wordTpls, WORDS - row.words, accept, skill.id);
  // the check-up items: final-answer questions, new texts; from the non-story templates, or the stories for a skill
  // that is all stories (the check-up then shows the story and takes the final answer)
  const itemTpls = T.filter((t) => !t.word).length ? T.filter((t) => !t.word) : T;
  tryTemplates(itemTpls, ITEMS, (c, v, tpl) => {
    const it = { skill: skill.id, text: c.story ? c.target : c.text, answer: c.solution[c.solution.length - 1], level: tpl.level };
    if (c.story) { it.story = c.story; it.storyEs = c.storyEs; }
    items.push(it);
    row.items++;
  }, skill.id + ' (items)');
});

// ---------------------------------------------------------------- output
const poolOut = { _about: 'Generated practice problems (small steps, part 1, section 5) for the foundations and linear-equations units: node scripts/content-gen.js writes this file from scripts/content-templates.js and verifies every problem with the engine (the solution finishes step by step; the sample is flagged exactly at its planted line, `plant`, with the mistake `mistake`; `named` is what the engine calls it). Original problems, not copied from any exam or book. Loaded by src/problems.js after the hand-written bank, each marked pool: true; the page keeps them behind "More practice". Checked by test/content.js. Do not edit by hand: change a template and rerun.', seed: SEED, problems: pool };
fs.writeFileSync(path.join(ROOT, 'data', 'problems-pool.json'), JSON.stringify(poolOut, null, 1) + '\n');
const itemsOut = { _about: 'Check-up items (section 5): short final-answer questions per skill, at least 8 where the engine can check the answer, so a retake gets new ones. Generated and verified by scripts/content-gen.js; checked by test/content.js.', items };
fs.writeFileSync(path.join(ROOT, 'data', 'diagnostic-items.json'), JSON.stringify(itemsOut, null, 1) + '\n');

// the report
let md = '# Content report: foundations and linear equations (small steps, part 1, section 5)\n\n';
md += `Written by \`node scripts/content-gen.js\` (seed ${SEED}) from \`scripts/content-templates.js\`; the pipeline and its rules are \`docs/content-prompts.md\`. Every problem below was verified by the engine before it was kept: the solution finishes one move per line, and the sample's planted mistake is flagged on exactly that line. "Named" is how often the engine also names the planted mistake type (the hint and the warm-up then match it; otherwise the student gets the general hint for a line that doesn't follow).\n\n`;
const totals = report.reduce((a, r) => ({ problems: a.problems + r.total, words: a.words + r.words, items: a.items + r.items, named: a.named + r.named }), { problems: 0, words: 0, items: 0, named: 0 });
md += `**In all:** ${totals.problems} practice problems (${totals.words} stories) and ${totals.items} check-up items over ${report.filter((r) => r.total).length} skills; the engine named the planted mistake in ${totals.named} of ${totals.problems} samples. ${report.filter((r) => !r.total).length} skills got nothing (listed below with the reason).\n\n`;
md += '## By skill\n\n| Skill | Engine | Easy / typical / harder | Stories | Items | Named | Mistake types planted | Step checking |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n';
report.forEach((r) => {
  const steps = !r.total ? '—' : r.support === 'checkable' ? 'every step' : r.support === 'partial' ? 'every line is checked against the line before it; the final form is what the engine can judge' : 'every line is checked; the skill itself (the reasoning) is in the hints';
  md += `| ${r.name}<br><sub>\`${r.id}\`</sub> | ${r.support} | ${r.levels.join(' / ')}${r.existing ? ` (+${r.existing} in the bank)` : ''} | ${r.words} | ${r.items} | ${r.total ? Math.round(100 * r.named / r.total) + '%' : '—'} | ${Object.keys(r.mistakes).map((m) => `${m} (${r.mistakes[m]})`).join(', ') || '—'} | ${steps} |\n`;
});
md += '\n## Dropped\n\n';
const none = report.filter((r) => !r.total);
if (none.length) { md += 'Skills with no verifiable problem (nothing shipped; the engine extension below would unblock each):\n\n'; none.forEach((r) => { md += `- **${r.name}** (\`${r.id}\`): ${r.reason}\n`; }); md += '\n'; }
const byWhy = {};
dropped.forEach((d) => { const k = d.skill + ' | ' + d.why.replace(/"[^"]*"/g, '"…"').replace(/line \d+ \([^)]*\)/, 'line n'); byWhy[k] = (byWhy[k] || 0) + 1; });
md += `Candidates the generator made and threw away because a check failed: ${dropped.length} (the templates then made another), plus ${dupes} that repeated a problem already in the bank, the examples or the pool. By skill and reason:\n\n`;
Object.keys(byWhy).sort().forEach((k) => { md += `- ${k} (${byWhy[k]})\n`; });
md += '\n## Where step checking works and where only the final answer can be judged\n\n';
md += '- **Checkable skills** (`engineSupport: checkable`): every line is checked against the line before it, the finished form is recognized, and the underlining, "What\'s next?" and the warm-ups work on every step.\n';
md += '- **Partial skills**: every line is still checked for equivalence with the line before it (so a slip is flagged on its line), but the engine judges the finished form more loosely (a number-only problem is finished at one simple number; a fraction is finished when it is in lowest terms) and names fewer mistake types. The planted-mistake naming rate above shows where the hint will be general rather than specific.\n';
md += '- **Not-yet skills** that still got problems (`lin-justify-steps`, `lin-interpret-solution`): the lines are ordinary equation steps, so the engine checks them; the justification or the interpretation lives in the hints, the whys of the worked examples and the story, not in a line the engine can judge.\n';
md += '- **Nothing shipped**: see Dropped above.\n\n';
md += '## Proposed engine extensions (biggest gaps first)\n\n';
md += '1. **Equations with two or more letters** (`lin-formula-rearrange`, `lin-literal-coef`): read "Solve 3x + y = 12 for x", check each line by substituting random values for the other letters (the same second check `test/examples.js` runs), and recognize "x = …" with the other letters as finished. Unblocks 2 skills, their check-up items and their examples on the page.\n';
md += '2. **Expressions from words** (`found-write-expression`, part of `lin-create-equation`): a small grammar for "five more than twice a number", "the product of…", "… less than …" so a typed expression can be checked against the words, the way a story\'s equation is checked against its target now. Unblocks 1 skill and makes the setup step of every story checkable from the words.\n';
md += '3. **Compound inequalities, one side only**: name the slip when a step changes one part of a < x + b < c but not the others (`one-side-only` for three parts). Raises the naming rate for `lin-ineq-compound`.\n';
md += '4. **Special cases**: name `special-case-mixup` when a true statement with no letter is followed by "no solution" (or a false one by "all real numbers" or an x value). Raises the naming rate for `lin-special-cases`.\n';
md += '5. **Roots and powers**: name `extra-solution` for "±7" as the value of √49, and `exponent-rules` for 3⁴ written as 12 (base times exponent). Raises the naming rate for `found-powers` and `found-perfect-square-roots`.\n';
md += '6. **Points and graphs** (`found-plot-points`, `found-inequality-graph` as a graph): a typed point "(2, 3)" or a number-line description "open circle at 3, shaded right" checked against the equation. Unblocks 1 skill and the graph half of another.\n';
md += '7. **Classifying numbers** (`found-classify-rational`): read "rational" / "irrational" as an answer and judge it for roots, fractions and decimals. Unblocks 1 skill.\n';
fs.writeFileSync(path.join(ROOT, 'docs', 'content-report.md'), md);
console.log(`content-gen: ${pool.length} problems (${totals.words} stories), ${items.length} items, ${dropped.length} candidates dropped, ${none.length} skills with nothing; moves: ${Object.keys(byMove).join(', ')}`);
report.forEach((r) => { if (r.total && (r.total < 9 || r.words < WORDS || r.levels.some((n) => n < PER_LEVEL) || r.items < ITEMS)) console.log('  short: ' + r.id + ' levels ' + r.levels.join('/') + ' words ' + r.words + ' items ' + r.items); });
