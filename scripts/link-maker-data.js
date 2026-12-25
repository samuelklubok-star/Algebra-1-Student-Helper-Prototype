'use strict';
// The link maker's data (ideas step 2): what "Make a link to a standard, a worksheet or a unit" on the teacher page (src/teacher.js) needs to
// list and check, built once by build.js from the real files (read only) and inlined in dist/teacher.html as
// window.StepCheckLinkMaker:
//   units       [{ id, name }]: the skill map's branches in its order, with their English names (src/strings.js)
//   skills      [{ id, name, unit, n, find }]: every skill a ?skill= link opens, in the map's order, n = how many problems
//               it opens (src/links.js resolve(), the rule the student page runs); find: 1 when "Find the mistake" has a
//               round of it (src/find.js has(), what a ?find= link opens)
//   standards   [{ code, title, n, skills }]: every NYS Algebra I standard a ?standard= link opens
//   ids         every problem id a ?set= link can name (the hand-written bank and the generated pool)
// Nothing about a student: skill names, standard titles and problem ids only.
const L = require('../src/links.js');
const D = require('../src/problems.js');
const CFG = require('../src/steps-config.js');
const SK = require('../data/skills.json');
const NYS = require('../data/nys-algebra1-standards.json');
const STR = require('../src/strings.js');
const regionName = require('./region-names.js');   // (a teacher's list: with the grade band)
const F = require('../src/find.js');

function build() {
  const skills = Array.isArray(SK) ? SK : SK.skills;
  const config = CFG.links;
  const data = { problems: D.problems, skills, config };
  const out = { units: [], skills: [], standards: [], ids: D.problems.map((p) => p.id) };
  skills.forEach((s) => { if (!out.units.some((u) => u.id === s.unit)) out.units.push({ id: s.unit, name: regionName(s.unit) }); });
  skills.forEach((s) => {
    const r = L.resolve({ kind: 'skill', values: [s.id] }, data, config);
    if (!r.ids.length) return;
    const row = { id: s.id, name: s.name, unit: s.unit, n: r.ids.length };
    if (F.has(s.id, { es: STR.es.mistakes || null })) row.find = 1;
    out.skills.push(row);
  });
  (NYS.standards || []).forEach((st) => {
    if (!st || !st.code) return;
    const r = L.resolve({ kind: 'standard', values: [st.code] }, data, config);
    if (r.ids.length) out.standards.push({ code: st.code, title: st.title || '', n: r.ids.length, skills: r.skills.length });
  });
  return out;
}

module.exports = { build };
if (require.main === module) {
  const d = build();
  console.log('link maker: ' + d.skills.length + ' skills, ' + d.standards.length + ' standards, ' + d.ids.length + ' problem ids');
}
