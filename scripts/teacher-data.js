/*
 * The teacher page's data (Classroom-ready version 1, K24 / K25 / K26), built once by build.js from the real files.
 * dist/teacher.html no longer carries src/problems.js (its stories' hidden equations, the meaning questions' keys in
 * markup and every worked solution in plain text, one click from the student page); it carries this instead:
 *   problems: { id: [name, topic label, main skill, level, story 0/1, guessable 0/1, 1 for practice only] }   (practice only,
 *             step A2, `warmOnly`: arithmetic that counts for no skill; its name says so, and the warm-up link never picks it) a name for EVERY problem (a story
 *             by its title, a meaning question by its question only, a plain problem by its text; a name two problems
 *             share gets the main skill's name, then a number)
 *   answers:  { id: answer }   the engine's own answerText (never a solution's last line); shown only behind "Show answers"
 *             on the private dashboard link, after the server accepted its key
 *   skills:   { id: name }, pickNames: { id: [the name students see, the Spanish one] }, units: [[unit, region name, [skill ids in the map's order], Spanish
 *             region name]], mistakes: { id: label }, mistakeSkills: { id: home skill } (for the warm-up link, K26)
 * Ids, names and answers only. Nothing about a student.
 */
'use strict';
const path = require('path');

function build() {
  global.math = global.math || require('mathjs');
  const S = require(path.join(__dirname, '..', 'src', 'engine.js'));
  const D = require(path.join(__dirname, '..', 'src', 'problems.js'));
  const T = require(path.join(__dirname, '..', 'src', 'strings.js'));
  const regionName = require(path.join(__dirname, 'region-names.js'));
  const CFG = require(path.join(__dirname, '..', 'src', 'tree-config.js'));
  const MAP = require(path.join(__dirname, '..', 'data', 'skills.json'));
  const skillsList = Array.isArray(MAP) ? MAP : (MAP.skills || []);
  const guessKinds = (CFG.diagnostic && CFG.diagnostic.guessKinds) || [];
  const topicLabel = {};
  D.topics.forEach((t) => { topicLabel[t.id] = t.label; });
  const skills = {}, unitOrder = [], unitSkills = {};
  skillsList.forEach((s) => {
    skills[s.id] = String(s.name).replace(/\s*\[enrichment\]\s*$/, '');
    if (!unitSkills[s.unit]) { unitSkills[s.unit] = []; unitOrder.push(s.unit); }
    unitSkills[s.unit].push(s.id);
  });
  const level = (p) => p.level || ((p.solution || []).length <= 1 ? 1 : (p.solution || []).length === 2 ? 2 : 3);
  const problems = {}, answers = {}, names = {};
  D.problems.forEach((p) => {
    let P = null;
    try { P = S.analyzeProblem(p.target || p.text); } catch (e) { P = null; }
    let name;
    if (p.story) name = p.title || 'A story problem';
    else if (P && P.ok && P.kind === 'interpret' && S.interpretShow) name = S.interpretShow(p.text, 'en').stem;
    else name = String(p.text || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
    const guess = !!(P && P.ok && (guessKinds.indexOf(P.kind) >= 0 || guessKinds.indexOf(P.guessAs || '') >= 0));
    problems[p.id] = [name, topicLabel[p.topic] || '', (p.skills || [])[0] || '', level(p), p.story ? 1 : 0, guess ? 1 : 0].concat(p.warmOnly ? [1] : []);
    (names[name] = names[name] || []).push(p.id);
    if (P && P.ok && P.answerText) answers[p.id] = String(P.answerText);
  });
  // a name two problems share: the main skill's name, then a number
  Object.keys(names).forEach((n) => {
    if (names[n].length < 2) return;
    const bySkill = {};
    names[n].forEach((id) => { const sk = problems[id][2]; (bySkill[sk] = bySkill[sk] || []).push(id); });
    Object.keys(bySkill).forEach((sk) => {
      bySkill[sk].forEach((id, i) => { problems[id][0] = n + ' · ' + (skills[sk] || sk) + (bySkill[sk].length > 1 ? ' · ' + (i + 1) : ''); });
    });
  });
  D.problems.forEach((p) => { if (p.warmOnly) problems[p.id][0] += ' (practice only)'; });   // (it counts for no skill: a teacher who picks it sees that)
  // (a region's name for the teacher, with its grade band; then its skills; then the names a student sees, Spanish and English)
  const units = unitOrder.map((u) => [u, regionName(u), unitSkills[u], (T.es['branch-' + u] || T.en['branch-' + u] || u), (T.en['branch-' + u] || u)]);
  // the pick path in English and Spanish (K24), with the names the students' own list shows: the short ones (step Q16;
  // tree.shortNames in src/tree-config.js). Everything else on the teacher page keeps the long names.
  let es = {};
  try { es = require(path.join(__dirname, '..', 'data', 'skills-es.json')); } catch (e) { es = {}; }
  const esMap = es.skills || es;
  const short = !!(CFG.tree && CFG.tree.shortNames), pickNames = {};
  MAP.forEach((s) => { const x = esMap[s.id] || {}; pickNames[s.id] = [(short && s.shortName) || skills[s.id], (short && x.shortName) || x.name || skills[s.id]]; });
  const mistakes = {}, mistakeSkills = {};
  D.mistakes.forEach((m) => { mistakes[m.id] = m.label; if (m.skill) mistakeSkills[m.id] = m.skill; });
  return { problems, answers, skills, pickNames, units, mistakes, mistakeSkills };
}

module.exports = { build };
