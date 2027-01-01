'use strict';
// The questions the Teacher app prints for the class plan (src/teacher-plan.js): the Friday check-in and the short
// warm-ups on a skill, built once by build.js from data/diagnostic-items.json (the held-out check-up items, never the
// practice problems) and inlined in dist/teacher.html as window.StepCheckCheckinData:
//   { <skill id>: [[text, answer, 1 when the text is a story's words], …] }
// PER questions a skill, from easy to harder: the first `checkin` of them are the check-in's, the rest the warm-up's, so a
// question is never in both. A question whose engine text holds markup (a graph to draw, a meaning question's key) is left
// out; a skill with too few others has no entry, and the sheet says to use problems from its link. Every answer is the
// one the engine gave when the item was made (scripts/content-gen.js). Tested by test/teacher-plan.js.
const ITEMS = require('../data/diagnostic-items.json').items;
const CFG = require('../src/teacher-progress-config.js');
const CHECKIN = CFG.checkin.current + CFG.checkin.older, WARM = CFG.checkin.warm, PER = CHECKIN + WARM;

function build() {
  const by = {}, out = {};
  ITEMS.forEach((x) => {
    const text = x.story || x.text;
    if (!x.answer || /[[\]|{}]/.test(text) || /[[\]|{}]/.test(x.answer) || x.kind === 'interpret' || x.kind === 'graph') return;
    (by[x.skill] = by[x.skill] || []).push([text, String(x.answer)].concat(x.story ? [1] : []).concat({ level: x.level }));
  });
  Object.keys(by).forEach((id) => {
    const seen = {}, list = by[id].filter((x) => (seen[x[0]] ? false : (seen[x[0]] = true))).sort((a, b) => a[a.length - 1].level - b[b.length - 1].level);
    if (list.length < PER) return;
    // spread over the levels: every k-th question, easy first; then the check-in's and the warm-up's take turns
    const pick = Array.from({ length: PER }, (_, i) => list[Math.floor(i * list.length / PER)]), warmAt = Array.from({ length: WARM }, (_, i) => i * 2);
    out[id] = pick.filter((_, i) => warmAt.indexOf(i) < 0).concat(pick.filter((_, i) => warmAt.indexOf(i) >= 0)).map((x) => x.slice(0, -1));
  });
  return out;
}
module.exports = { build, CHECKIN, WARM };
if (require.main === module) { const b = build(); console.log(Object.keys(b).length + ' skills, ' + Math.round(JSON.stringify(b).length / 1024) + ' KB'); console.log(JSON.stringify(b['lin-vars-both-sides'])); console.log(require('../data/skills.json').map((s) => s.id).filter((s) => !b[s]).join(' ')); }
