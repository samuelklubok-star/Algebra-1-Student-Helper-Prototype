/*
 * The skill tree explorer's data, built from the real files (read only, never written):
 *   data/skills.json, data/skills-es.json, src/strings.js (branch names, English and Spanish), src/problems.js (the
 *   hand-written bank, the generated pool and the mistake catalog), data/diagnostic-items.json, data/examples.json and
 *   data/examples-pool.json, data/warmups.json, docs/content-report.md ("## Dropped" and "## Proposed engine
 *   extensions") and data/nys-algebra1-standards.json.
 * build() returns one plain object; build.js inlines it into dist/tree-explorer.html as window.StepCheckTreeExplorerData,
 * scripts/tree-audit.js writes docs/tree-audit.md from it and test/tree-explorer.js tests the model on it.
 * The planted mistake of a pool problem is its `mistake`; a hand-written bank problem has none written down, so it is
 * the mistake the engine names on its sample (src/engine.js check + src/problems.js pickMistake, as test/run.js reads
 * it). That runs here at build time: the page itself needs no math.js.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const json = (f) => JSON.parse(read(f));

// "## Dropped" lines: "- skill-id (items) | reason (n)"; (items) when the candidate was a check-up item
function parseDropped(md) {
  const out = {};
  const at = md.indexOf('\n## Dropped');
  if (at < 0) return out;
  const end = md.indexOf('\n## ', at + 5);
  md.slice(at, end < 0 ? md.length : end).split('\n').forEach((line) => {
    const m = /^- ([a-z0-9-]+)( \(items\))? \| (.+) \((\d+)\)\s*$/.exec(line);
    if (!m) return;
    (out[m[1]] = out[m[1]] || []).push({ reason: m[3], items: !!m[2], n: Number(m[4]) });
  });
  return out;
}
// "## Proposed engine extensions": "N. **Title** (done in …). … `skill-id` …"; the skills each names
function parseExtensions(md, ids) {
  const out = [];
  const at = md.indexOf('\n## Proposed engine extensions');
  if (at < 0) return out;
  const end = md.indexOf('\n## ', at + 5);
  md.slice(at, end < 0 ? md.length : end).split('\n').forEach((line) => {
    const m = /^(\d+)\. \*\*(.+?)\*\*(.*)$/.exec(line);
    if (!m) return;
    const skills = [];
    (m[3].match(/`([a-z0-9-]+)`/g) || []).forEach((t) => { const id = t.slice(1, -1); if (ids.has(id) && skills.indexOf(id) < 0) skills.push(id); });
    out.push({ n: Number(m[1]), title: m[2].replace(/\s+$/, ''), done: /\(done in /.test(m[3]), skills });
  });
  return out;
}

function build() {
  const skills = json('data/skills.json');
  const ids = new Set(skills.map((s) => s.id));
  const es = json('data/skills-es.json');
  const regionName = require('./region-names.js');   // (the explorer is for teachers: with the grade band)
  const D = require('../src/problems.js');
  const S = require('../src/engine.js');
  const items = json('data/diagnostic-items.json').items;
  const ex = json('data/examples.json'), exPool = json('data/examples-pool.json');
  const warm = json('data/warmups.json');
  const report = read('docs/content-report.md');
  const units = Array.from(new Set(skills.map((s) => s.unit)));
  const branchNames = { en: {}, es: {} };
  units.forEach((u) => { branchNames.en[u] = regionName(u, 'en'); branchNames.es[u] = regionName(u, 'es'); });
  const count = (list, key) => { const c = {}; list.forEach((x) => { c[x[key]] = (c[x[key]] || 0) + 1; }); return c; };
  const exCount = {};
  [ex.skills || {}, exPool.skills || {}].forEach((m) => Object.keys(m).forEach((id) => { exCount[id] = (exCount[id] || 0) + (m[id] || []).length; }));
  const warmCount = {};
  Object.keys(warm).filter((k) => k !== '_about' && Array.isArray(warm[k])).forEach((k) => { warmCount[k] = warm[k].length; });
  const problems = D.problems.map((p) => {
    let mistake = p.mistake || null;
    if (!p.pool) {
      const r = S.check(p.target || p.text, p.sample, p.story ? { word: true } : undefined);
      mistake = D.pickMistake(r) || 'other';
    }
    const o = { id: p.id, text: p.text || p.target || '', skills: (p.skills || []).slice(), mistake };
    if (p.title) o.title = p.title;
    if (p.story) o.story = p.story;
    if (p.pool) o.pool = true;
    return o;
  });
  const mistakes = {};
  D.mistakes.forEach((m) => { mistakes[m.id] = { label: m.label, skill: m.skill || null }; });
  return {
    skills: skills.map((s) => ({ id: s.id, name: s.name, shortName: s.shortName || '', unit: s.unit, order: s.order, standards: s.standards || [], studentDescription: s.studentDescription || '',
      prerequisites: s.prerequisites || [], commonMistakes: s.commonMistakes || [], engineSupport: s.engineSupport || 'not-yet', reviewNotes: s.reviewNotes || '' })),
    skillsEs: es,
    branchNames,
    problems,
    mistakes,
    counts: { items: count(items, 'skill'), examples: exCount, warmups: warmCount },
    typedSkillIds: (D.typedSkillIds || []).slice(),
    dropped: parseDropped(report),
    extensions: parseExtensions(report, ids),
    standards: json('data/nys-algebra1-standards.json')
  };
}

module.exports = { build, parseDropped, parseExtensions };
