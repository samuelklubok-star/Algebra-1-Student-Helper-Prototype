/*
 * A region of the skill tree as a teacher's list names it (step Q14): the name every student reads (src/strings.js,
 * `branch-…`) and, where it has one, its grade band ("Ground work (grades 6–8)", branchBands in src/tree-config.js).
 * A student never reads the band. Used by scripts/teacher-data.js, scripts/link-maker-data.js, scripts/teacher-links.js
 * and scripts/tree-explorer-data.js; the student page's own teacher view has branchNameT() in src/app.js.
 */
'use strict';
const STR = require('../src/strings.js');
const BANDS = require('../src/tree-config.js').branchBands || {};

module.exports = function regionName(unit, lang) {
  const lg = lang || 'en', name = (STR[lg] && STR[lg]['branch-' + unit]) || STR.en['branch-' + unit] || unit, band = BANDS[unit];
  return band ? name + ' (' + (band[lg] || band.en) + ')' : name;
};
