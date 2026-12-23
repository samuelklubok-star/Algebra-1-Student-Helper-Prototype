/*
 * Algebra Step Checker: the one config file for the skill tree explorer (src/tree-explorer.js, dist/tree-explorer.html),
 * a clickable mockup of a redesigned skill tree for auditing the map. Every number, list and token name the explorer
 * uses lives here, not in the code. The explorer only reads the map, the problems and the content counts; it never
 * stores or sends anything.
 * UMD like src/tree-config.js: Node require / window.StepCheckTreeExplorerConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckTreeExplorerConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    // The world map's tiers, bottom up. Tier 0 is Ground work, the wide base every road starts from (no road is drawn
    // from it). Within a tier the cards start in this order; src/tree-explorer.js then sorts each tier above the first
    // by where its roads come from (the barycenter rule) and leaves a lane wherever a road passes a tier, so roads
    // never cross and never run under a card (test/tree-explorer.js checks both on the real map).
    tiers: [
      ['foundations'],
      ['number', 'expressions', 'linear-equations', 'functions'],
      ['systems', 'linear-functions', 'exponential', 'sequences'],
      ['quadratics', 'statistics']
    ],
    tierNames: ['Ground work', 'First tier', 'Second tier', 'Top tier'],

    // Roads between regions, from the cross-branch prerequisite counts in data/skills.json. A main road has at least
    // `main` links (either direction). A region with no main road gets its strongest road to any region but Ground work;
    // a tie goes to the region that comes first in src/tree-config.js `branches` (the student tree's branch order), then
    // by id. Ground work's links are counted on its card, never drawn.
    roads: { main: 3 },

    // The map board, in map units (the board is drawn at any size: the cards are placed in percent of the board, the
    // roads in an SVG whose viewBox is these units). Below `listBelow` px of view width the map becomes a list by tier.
    map: {
      width: 100,        // board width
      cardW: 17.5,       // a region card
      laneW: 2.6,        // the gap a road keeps when it passes a tier
      minGap: 1,         // between two cards or lanes side by side
      rowH: 26,          // a tier's cards
      rowGap: 10,        // between tiers (the roads curve here)
      groundGap: 8,      // between the first tier and Ground work
      groundH: 14,       // Ground work's card
      samples: 16,       // points per curve when roads are checked for crossings
      listBelow: 760
    },

    // The branch view: rows of skills by their depth among same-branch prerequisites (bottom row = depth 0)
    branch: { lineSamples: 12 },

    // Each region's color (CSS custom properties in src/tree-explorer.css, a light and a dark value each) and its icon,
    // drawn in code: a text glyph, or small SVG paths in a 24 × 24 box. Color is never the only signal: every card
    // and node also carries the region's name and icon.
    regions: {
      foundations: { token: '--r-foundations', color: 'stone', icon: { text: '±' } },
      number: { token: '--r-number', color: 'amber', icon: { text: '√' } },
      expressions: { token: '--r-expressions', color: 'teal', icon: { text: 'x²' } },
      'linear-equations': { token: '--r-linear-equations', color: 'blue', icon: { text: '=' } },
      systems: { token: '--r-systems', color: 'indigo', icon: { paths: ['M3 19L21 5', 'M3 7L21 17'], dot: [12, 11.7] } },
      functions: { token: '--r-functions', color: 'violet', icon: { text: 'f(x)' } },
      'linear-functions': { token: '--r-linear-functions', color: 'green', icon: { paths: ['M3 20L21 4', 'M3 21h18', 'M3 21V3'] } },
      exponential: { token: '--r-exponential', color: 'rust', icon: { paths: ['M3 20C11 20 15 17 21 3', 'M3 21h18'] } },
      sequences: { token: '--r-sequences', color: 'rose', icon: { text: '1,2,3' } },
      quadratics: { token: '--r-quadratics', color: 'red', icon: { paths: ['M3 4C7 26 17 26 21 4', 'M3 21h18'] } },
      statistics: { token: '--r-statistics', color: 'cyan', icon: { bars: [[4, 12], [9, 6], [14, 15], [19, 9]] } }
    },

    // The student page's tree tab ("Trail", step R7; src/tree-explorer.js in student mode). A card shows ONE of each kind
    // of marker, the first in its list that applies; the others stay in the card's label and in the skill's drawer.
    student: {
      // a region's card on the world map: one state chip ...
      chips: ['done', 'lit', 'here', 'quest', 'mission-ready', 'mission-launched', 'locked'],
      // ... and, on a region that is done, one line under it (its mission; "You are here" while a session there is still on)
      doneLine: ['here', 'mission-ready', 'mission-launched', 'quest'],
      // a skill's card: one flag on its top edge (while the tree is a picker or a skill is lit, the tag that says so
      // comes first; else where the student is) ...
      flags: ['used', 'role', 'start', 'here', 'next'],
      // a skill's name: how many lines it may take on its card, and at a large text size (from `largePx`, the page's root
      // size). A longer name is cut between two words, never inside one, and two cards of a region never read the same
      // (src/tree-explorer.js fitNames)
      nameLines: { normal: 3, large: 4, largePx: 20 },
      // the drawer beside the climb: it is as tall as the window lets it be, `edge` rem clear of the window's edges, and
      // after a pick at least `room` rem of it are inside the window (its title and its button, then the start of what it
      // says; the page scrolls just enough for that, the picked card staying in view)
      drawer: { room: 28, edge: .75 },
      // ... and one mark under its status (a thing that just happened comes before a standing fact)
      // (`gap`, step Q9: missed in the check-up and worth practicing)
      marks: ['justused', 'named', 'suggest', 'gap', 'bonus'],
      // the page's own marks (opts.decorate adds them to the button): which class is which flag or mark
      pageFlags: { 'tree-node__start': 'start' },
      pageMarks: { 'tree-node__justused': 'justused', 'tree-node__named': 'named', 'tree-node__suggest': 'suggest', 'tree-node__gap': 'gap' }
    },

    // Problems panel: rows shown at a time (then "Show more")
    problemsPage: 40,
    // Search: results shown under the box
    searchResults: 8,

    // "See it as a student": labeled example progress (not real data), built by sending real events through
    // src/progress.js with the rules of src/tree-config.js. `day` is the date the examples are read on (no clock).
    // midway: Ground work done except its last `skipFoundations` skills by order (none of them under the working skill),
    // the working skill's prerequisites done, `clean` problems of it solved with no help, and one stumble on `stumble`
    // (a mistake whose home skill is the working skill).
    examples: {
      day: '2026-11-04',
      list: [
        { id: 'new', label: 'A new student' },
        { id: 'midway', label: 'A student midway' }
      ],
      midway: { skipFoundations: 3, working: 'lin-combine-first', clean: 2, stumble: 'inverse-inside-side' }
    },

    // The filters (one at a time)
    filters: [
      { id: 'soon', label: 'Coming soon only' },
      { id: 'practice', label: 'Practice now' },
      { id: 'no-problems', label: 'No problems yet' },
      { id: 'flagged', label: 'Has an audit flag' }
    ],

    // Student states: the words and icons shown with each (never color alone)
    states: {
      // icon: the mark on the audit page; svg: the line icon of the friendly look (src/look-icons.js) on the student page
      done: { label: 'Done', icon: '✓', svg: 'check' },
      refresh: { label: 'Ready for a refresh', icon: '↻', svg: 'refresh' },
      open: { label: 'Open', icon: '○', svg: 'next' },   // (an arrow, "go": never a padlock, which is the locked skill's mark)
      working: { label: 'In progress', icon: '…', svg: 'practice' },
      locked: { label: 'Locked', icon: '🔒︎', svg: 'lock' },
      soon: { label: 'Coming soon', icon: '◌', svg: 'pending' }
    }
  };
}));
