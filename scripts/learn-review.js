/*
 * docs/learn-review.md: every skill's Learn lines (ideas step 8, data/learn.json) on one page, for a teacher to skim.
 * By unit in teaching order, each skill by its name: each English line with its Spanish line under it, and a skill with no
 * lines yet marked as such. `npm test` (test/learn.js) fails while the page is out of date.
 * Usage: node scripts/learn-review.js            writes docs/learn-review.md
 *        require('./scripts/learn-review.js')     { markdown, UNITS, FILE }
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'docs', 'learn-review.md');
// the units in teaching order, with the names scripts/skill-map-review.js gives them
const UNITS = [
  ['foundations', 'Foundations (grades 6-8)'], ['number', 'Number and quantity'], ['expressions', 'Expressions and polynomials'],
  ['linear-equations', 'Linear equations and inequalities'], ['functions', 'Functions'], ['linear-functions', 'Linear functions'],
  ['systems', 'Systems'], ['exponential', 'Exponential functions'], ['sequences', 'Sequences'], ['quadratics', 'Quadratics'],
  ['statistics', 'Statistics']
];

// a line as the page shows it: the math between backticks stays in backticks (code in the Markdown), nothing else is changed
function cell(text) { return String(text).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim(); }

function markdown(opts) {
  const o = opts || {};
  const skills = o.skills || JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'skills.json'), 'utf8'));
  const data = o.data || JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'learn.json'), 'utf8'));
  const L = data.skills || {};
  const has = (id) => !!(L[id] && Array.isArray(L[id].en) && L[id].en.length && Array.isArray(L[id].es) && L[id].es.length);
  const done = skills.filter((s) => has(s.id)).length;
  const out = [];
  out.push('# The Learn lines, for a teacher to skim');
  out.push('');
  out.push('Written by `node scripts/learn-review.js` from `data/learn.json` (ideas step 8); `npm test` fails while it is out of');
  out.push('date. In "Today\'s session", the Learn step shows a skill\'s 2 or 3 lines above its worked example, and nowhere else.');
  out.push('Each English line is followed by its Spanish line. Math is in `code`. `test/learn.js` holds every line to at most 12');
  out.push('words, no word like "wrong", math the engine reads (the same in both languages) and the leak guard against every');
  out.push('practice problem of the skill; a person still reads them for sense, tone and the Spanish.');
  out.push('');
  out.push(done + ' of ' + skills.length + ' skills have their lines' + (done < skills.length ? ' (the rest are marked "No lines yet").' : '.'));
  out.push('');
  UNITS.forEach(([unit, title]) => {
    const list = skills.filter((s) => s.unit === unit);
    if (!list.length) return;
    out.push('## ' + title + ' (' + list.filter((s) => has(s.id)).length + ' of ' + list.length + ')');
    out.push('');
    list.forEach((s) => {
      out.push('**' + cell(s.name) + '** (`' + s.id + '`)');
      out.push('');
      if (!has(s.id)) { out.push('- No lines yet.'); out.push(''); return; }
      const en = L[s.id].en, es = L[s.id].es;
      for (let i = 0; i < Math.max(en.length, es.length); i++) {
        out.push('- ' + cell(en[i] == null ? '(no English line)' : en[i]));
        out.push('  <br>*' + cell(es[i] == null ? '(no Spanish line)' : es[i]) + '*');
      }
      out.push('');
    });
  });
  // skills in the file that are not on the map (test/learn.js fails on these too)
  const extra = Object.keys(L).filter((id) => !skills.some((s) => s.id === id));
  if (extra.length) { out.push('## Not on the skill map'); out.push(''); extra.forEach((id) => out.push('- `' + id + '`')); out.push(''); }
  return out.join('\n');
}

module.exports = { markdown: markdown, UNITS: UNITS, FILE: FILE };

if (require.main === module) {
  fs.writeFileSync(FILE, markdown());
  console.log('wrote ' + path.relative(ROOT, FILE));
}
