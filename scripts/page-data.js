/*
 * The data the student page carries, and how build.js packs it (page size and speed, item 7a).
 *
 * The page used to hold its data as plain text inside its code: about 2.1 MB of practice problems, check-up items, worked
 * examples, Regents-format questions and the skill map. Now build.js compresses each piece with Node's own zlib (gzip),
 * writes it into the page as base64 text, and the page unpacks it with the browser's own DecompressionStream before any
 * of its code runs (src/boot.js). No dependency, still one file.
 *
 * BLOBS is the one list of those pieces: the global the page reads it from, the file in data/ it comes from, and, for a
 * few, `pick`: the part of the file the page needs (the rest is for the tests and the generators and stays out).
 * build.js, scripts/size-report.js, test/build.js and the browser checks (test/e2e.js, E2E_ONLY=size) all read this list,
 * so a new data file is added in one place.
 *
 * Usage: const PD = require('./scripts/page-data.js');
 *   PD.values()        [{ name, file, whole, value }]: each piece as the page gets it (`whole`: the file as it is)
 *   PD.pack(value)     the base64 text of the gzipped JSON
 *   PD.unpack(text)    back to the value (Node's side of the round trip)
 *   PD.derived(map)    { StepCheckSkills, StepCheckSkillPrereqs }: the two small lists the page builds from the skill map
 *                      in the browser, where build.js used to write them a second time
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const DATA = path.join(__dirname, '..', 'data');

const BLOBS = [
  // the generated practice pool and the check-up items (section 5): src/problems.js appends the pool to the bank
  { name: 'StepCheckProblemPool', file: 'problems-pool.json' },
  // the hand-written problems' kinds (step Q10: src/problems.js puts them on; the pool and the items carry their own)
  { name: 'StepCheckBankKinds', file: 'bank-kinds.json', pick: (f) => f.kinds },
  { name: 'StepCheckDiagnosticItems', file: 'diagnostic-items.json' },
  // the skill tree (T1) draws every skill with the fields its boxes and details panel show
  { name: 'StepCheckSkillMap', file: 'skills.json', pick: (skills) => skills.map((s) => ({ id: s.id, name: s.name, shortName: s.shortName, unit: s.unit, order: s.order, standards: s.standards,
    studentDescription: s.studentDescription, prerequisites: s.prerequisites || [], commonMistakes: s.commonMistakes || [], engineSupport: s.engineSupport,
    reviewNotes: s.reviewNotes || '', moves: s.moves || [] })) },
  // the skill names and student descriptions in Spanish (T6)
  { name: 'StepCheckSkillMapEs', file: 'skills-es.json' },
  // the moves (small steps, part 1): one name for each kind of change from one line to the next
  { name: 'StepCheckMoves', file: 'moves.json' },
  // the warm-up questions for each mistake type (section 1d)
  { name: 'StepCheckWarmups', file: 'warmups.json' },
  // the skill → visual map (section 3)
  { name: 'StepCheckSkillVisuals', file: 'skill-visuals.json' },
  // the worked examples (section 4) and the generated ones (part 2, section 5)
  { name: 'StepCheckExamplesData', file: 'examples.json' },
  { name: 'StepCheckExamplesPool', file: 'examples-pool.json' },
  // the glossary behind "math words you can tap": the skip phrases and the terms; the file's note to its readers
  // (`about`) stays out of the page
  { name: 'StepCheckGlossaryData', file: 'glossary.json', pick: (g) => ({ version: g.version, skip: g.skip, terms: g.terms }) },
  // the sort items of "Which move comes first?": the ids, equations and bins only; the example first lines and the
  // solutions are for test/which.js and never reach the page
  { name: 'StepCheckWhichItems', file: 'which-move.json', pick: (w) => ({ bins: w.bins, items: w.items.map((it) => ({ id: it.id, text: it.text, bins: it.bins })) }) },
  // "Regents practice": the items (each item's `template` and `seed` are the generator's and stay out of the page, like
  // the file's note) and our own layout of NYSED's reference sheet
  { name: 'StepCheckRegentsItems', file: 'regents-items.json', pick: (f) => ({ version: f.version, items: f.items.map((it) => { const o = Object.assign({}, it); delete o.template; delete o.seed; return o; }) }) },
  { name: 'StepCheckRegentsReference', file: 'regents-reference.json' },
  // the Learn step's lines of "Today's session" (ideas step 8): { skill: { en: [...], es: [...] } }; the file's note to
  // its writers (`about`) stays out of the page
  { name: 'StepCheckLearn', file: 'learn.json', pick: (f) => f.skills }
];

function values() {
  return BLOBS.map((b) => {
    const whole = JSON.parse(fs.readFileSync(path.join(DATA, b.file), 'utf8'));
    return { name: b.name, file: 'data/' + b.file, whole: !b.pick, value: b.pick ? b.pick(whole) : whole };
  });
}
// gzip at its strongest level; the text is the JSON with no spaces, as the page held it before
function pack(value) { return zlib.gzipSync(Buffer.from(JSON.stringify(value), 'utf8'), { level: 9 }).toString('base64'); }
function unpack(text) { return JSON.parse(zlib.gunzipSync(Buffer.from(text, 'base64')).toString('utf8')); }
// skill names for the teacher view ({ id: name }) and each skill's prerequisites (only the skills that have any)
function derived(map) {
  const names = {}, pre = {};
  map.forEach((s) => { names[s.id] = s.name; if ((s.prerequisites || []).length) pre[s.id] = s.prerequisites; });
  return { StepCheckSkills: names, StepCheckSkillPrereqs: pre };
}

module.exports = { BLOBS: BLOBS, values: values, pack: pack, unpack: unpack, derived: derived };
