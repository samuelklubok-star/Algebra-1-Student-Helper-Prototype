/*
 * Algebra Step Checker: the one config file for the skill tree (src/tree.js, the "Skill tree" tab).
 * T1 holds the layout: sizes in px and the order of the branches. Later steps add their rules here too (the done
 * rule in T2), not in the drawing code. layout(skills, { config }) takes overrides that merge into this file.
 * UMD like src/engine.js: Node require / window.StepCheckTreeConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckTreeConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    layout: {
      nodeW: 176,          // a skill's box; its name wraps onto at most 3 lines (the full name is in its label)
      nodeH: 76,
      gapX: 16,            // between two boxes side by side in one branch
      gapY: 44,            // between rows, room for the lines
      slots: 2,            // most boxes side by side in one branch row; more push the skill a row up
      branchGap: 40,       // between two branches
      bandGap: 64,         // between the lowest branch row and the foundations under it
      labelH: 44,          // room for the branch names above the tree
      pad: 20
    },
    // Branches left to right: the Regents units in teaching order. The grade 6-8 foundations are the roots, a band
    // under all of them. A unit missing here goes on the right.
    roots: 'foundations',
    branches: ['number', 'expressions', 'linear-equations', 'systems', 'functions', 'linear-functions', 'exponential',
      'sequences', 'quadratics', 'statistics']
  };
}));
