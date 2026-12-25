/*
 * Algebra Step Checker: the line icons of the friendly look. One rounded set: a 24 by 24 view box, stroke currentColor,
 * stroke width 2, round caps and joins, no fill except a dot that needs one. Icons are always decorative: the words
 * beside them carry the meaning, so every drawn icon is aria-hidden and never takes focus.
 *   names()                 the icon names
 *   svg(name)               plain data { viewBox, paths: [{ d, fill? }] } (a fresh copy), or null for an unknown name
 *   draw(name, doc, opts)   an <svg> element built with doc.createElementNS and setAttribute only, or null
 *                           opts.size (default '1.25em'), opts.className (extra classes)
 * No DOM at load time, no storage, network, clock or console. Colors come from currentColor only.
 * UMD: Node require / window.StepCheckIcons. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckIcons = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var VIEW_BOX = '0 0 24 24';

  // a closed circle as a path (two arcs), so every icon is paths only
  function circle(cx, cy, r) {
    return 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0z';
  }
  function dot(cx, cy, r) { return { d: circle(cx, cy, r), fill: 'currentColor' }; }
  function round1(n) { return Math.round(n * 100) / 100; }
  // a five-point star (rounded by the round line joins)
  function star(cx, cy, outer, inner) {
    var d = '', i, a, r;
    for (i = 0; i < 10; i++) {
      a = -Math.PI / 2 + i * Math.PI / 5;
      r = i % 2 ? inner : outer;
      d += (i ? 'L' : 'M') + round1(cx + r * Math.cos(a)) + ' ' + round1(cy + r * Math.sin(a));
    }
    return d + 'z';
  }

  var SPEAKER = 'M4 9.5h3.5L12 5.5v13l-4.5-4H4z';

  var ICONS = {
    // checks out
    check: ['M5 12.5l4.5 4.5L19 7.5'],
    // look again: a soft magnifier with a dot, never an X or a warning sign
    look: [circle(10.5, 10.5, 6), 'M15 15l4.5 4.5', dot(10.5, 10.5, 1.25)],
    // not checked yet: a hollow circle
    pending: [circle(12, 12, 7.5)],
    'speaker-on': [SPEAKER, 'M15.5 9a4 4 0 0 1 0 6'],
    'speaker-off': [SPEAKER, 'M16 9.5l5 5', 'M21 9.5l-5 5'],
    // read aloud: the speaker with two waves
    'read-aloud': [SPEAKER, 'M15.5 9a4 4 0 0 1 0 6', 'M18 6.5a7.5 7.5 0 0 1 0 11'],
    // two sliders
    settings: ['M4 7h9', 'M17 7h3', circle(15, 7, 2), 'M4 17h3', 'M11 17h9', circle(9, 17, 2)],
    stop: ['M8 7h8a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z'],
    close: ['M6.5 6.5l11 11', 'M17.5 6.5l-11 11'],
    // a lightbulb
    hint: ['M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z', 'M9.5 19h5', 'M10.5 21.5h3'],
    // an open book
    example: ['M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z', 'M12 6.5v13'],
    next: ['M5 12h14', 'M13 6l6 6-6 6'],
    back: ['M19 12H5', 'M11 6l-6 6 6 6'],
    // a trunk with two branches, each ending in a node
    tree: ['M12 21V7', circle(12, 5, 2), 'M12 16l-4.6-4.6', circle(6, 10, 2), 'M12 13l4.5-3.7', circle(18, 8, 2)],
    // a pencil
    practice: ['M4 20l1-4L15.5 5.5a2.1 2.1 0 0 1 3 3L8 19z', 'M13.5 7.5l3 3'],
    toolbox: ['M4 9h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M9 9V6.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V9', 'M4 13h6', 'M14 13h6', 'M10 12h4v2.5h-4z'],
    star: [star(12, 12.5, 8.5, 3.8)],
    sparkle: ['M12 4c.7 4.5 3.5 7.3 8 8c-4.5.7-7.3 3.5-8 8c-.7-4.5-3.5-7.3-8-8c4.5-.7 7.3-3.5 8-8z', 'M19.5 2.5v3', 'M18 4h3'],
    info: [circle(12, 12, 9), 'M12 11v5.5', dot(12, 7.75, 1.1)],
    lock: ['M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z', 'M8 11V8a4 4 0 0 1 8 0v3'],
    unlock: ['M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z', 'M8 11V8a4 4 0 0 1 7.7-1.5'],
    rocket: ['M12 3c3 2.5 4.5 6 4.5 10l-2 3h-5l-2-3c0-4 1.5-7.5 4.5-10z', circle(12, 10, 1.5), 'M7.6 12.5L5 15.5V19l4.5-3', 'M16.4 12.5L19 15.5V19l-4.5-3', 'M10.5 19.5L12 22l1.5-2.5'],
    // a folded map
    map: ['M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z', 'M9 4.5v13', 'M15 6.5v13'],
    plus: ['M12 5v14', 'M5 12h14'],
    minus: ['M5 12h14'],
    // a choice that was tried: a ring with a bar, set aside (never an X)
    aside: [circle(12, 12, 8), 'M8.5 12h7'],
    // more for the skill tree, the check-up, the session, the review and Regents practice (Friendly look, part B)
    // stop for now: two rounded bars (a pause, never a stop sign)
    pause: ['M9 6.5v11', 'M15 6.5v11'],
    // not sure: a question mark
    question: ['M9 9a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 1.8v.5', dot(12, 18, 1.2)],
    // done today, check again another day (step C2): a calendar page with a tick
    day: ['M5.5 6h13a1 1 0 0 1 1 1v11.5a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z', 'M8.5 3.5V8', 'M15.5 3.5V8', 'M8.5 13.5l2.5 2.5 4.5-5'],
    // ready for a refresh: a circle of arrows
    refresh: ['M19 12a7 7 0 1 1-2.05-4.95', 'M19.5 4.5v3.5H16'],
    // where you are now: a ring with its middle filled
    current: [circle(12, 12, 7.5), dot(12, 12, 3)],
    // a streak: a soft flame
    flame: ['M12 21c-3.6 0-6-2.4-6-5.6c0-3.2 2.4-5 3.4-7.9c.3 1.6 1.2 2.6 2.1 3c0-3 1.2-5.6 3.4-7.5c-.2 3 1 5 2.1 6.6c.6.9 1 1.9 1 3.4C18 18.6 15.6 21 12 21z'],
    // a freeze day: a snowflake
    snow: ['M12 3v18', 'M4.2 7.5l15.6 9', 'M4.2 16.5l15.6-9', 'M9.5 4.5L12 6.5l2.5-2', 'M9.5 19.5l2.5-2 2.5 2'],
    // today's quest: a target
    target: [circle(12, 12, 8.5), circle(12, 12, 4.5), dot(12, 12, 1.4)],
    // you are here: a map pin
    pin: ['M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z', circle(12, 10, 2.3)],
    // a balance (the "Balance" tool)
    scale: ['M12 4v16', 'M8 20h8', 'M5 7h14', 'M5 7l-2.5 6a2.5 2.5 0 0 0 5 0z', 'M19 7l-2.5 6a2.5 2.5 0 0 0 5 0z'],
    // flip the group: two arrows, one up and one down
    swap: ['M8 19V5', 'M4.5 8.5L8 5l3.5 3.5', 'M16 5v14', 'M12.5 15.5L16 19l3.5-3.5'],
    // the calculator (a Regents question with a calculator)
    calculator: ['M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M9 7h6', dot(9.5, 12, 1), dot(14.5, 12, 1), dot(9.5, 16.5, 1), dot(14.5, 16.5, 1)],
    // graph paper (a Regents question with a grid)
    grid: ['M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M4 9.3h16', 'M4 14.7h16', 'M9.3 4v16', 'M14.7 4v16'],
    // "Trail", step R2: the sheet's own actions
    // what's next: a compass
    compass: [circle(12, 12, 8.5), 'M15.5 8.5l-2 5-5 2 2-5z'],
    // the math keys: a small keyboard
    keys: ['M4.5 7h15a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5v-7A1.5 1.5 0 0 1 4.5 7z', dot(7.5, 10.75, 0.9), dot(12, 10.75, 0.9), dot(16.5, 10.75, 0.9), 'M8.5 14h7'],
    // pick from a list
    list: [dot(5, 7, 1.1), 'M9 7h11', dot(5, 12, 1.1), 'M9 12h11', dot(5, 17, 1.1), 'M9 17h11'],
    // the formula sheet: a page with lines
    sheet: ['M7 3h7l4 4v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M14 3v4h4', 'M9 12h6', 'M9 16h6'],
    // what a skill needs (down the map) and what it opens (up the map), beside the words "Needed first" / "Opens"
    down: ['M12 4.5v15', 'M6.5 14l5.5 5.5 5.5-5.5'],
    up: ['M12 19.5v-15', 'M6.5 10l5.5-5.5 5.5 5.5'],
    // a skill a problem used (the same diamond as on the small map), beside its name
    diamond: ['M12 3.5l8.5 8.5-8.5 8.5-8.5-8.5z'],
    // naming the skills: "close" (nearly the same skill) and "a different skill"
    approx: ['M4.5 9.5c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0', 'M4.5 15.5c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0'],
    apart: ['M3.5 12h17', 'M7.5 8l-4 4 4 4', 'M16.5 8l4 4-4 4'],
    // "Trail", step R6: the check-up's answers and the save code
    // a choice that goes on when pressed
    chevron: ['M9 6l6 6-6 6'],
    // not sure: a small wave (no question mark: it is an answer, not a test)
    wave: ['M4 13c2-4 5-4 8 0s6 4 8 0'],
    // new to me: a sprout
    sprout: ['M12 20v-9', 'M12 11c0-4 3-6 7-6c0 4-3 6-7 6z', 'M12 14c0-3-2.5-5-6-5c0 3 2.5 5 6 5z'],
    // a save code
    key: [circle(8, 14, 4), 'M11 11l8-8', 'M16 6l3 3', 'M14 8l2 2'],
    // the end of a trail: a flag
    flag: ['M7 20.5V4', { d: 'M7 4.5h10.5l-2.6 3.75 2.6 3.75H7z', fill: 'currentColor' }]
  };
  var NAMES = [];
  (function () { var k; for (k in ICONS) if (Object.prototype.hasOwnProperty.call(ICONS, k)) NAMES.push(k); }());

  function has(name) { return typeof name === 'string' && Object.prototype.hasOwnProperty.call(ICONS, name); }

  function names() { return NAMES.slice(); }

  function svg(name) {
    if (!has(name)) return null;
    var paths = [], list = ICONS[name], i, p;
    for (i = 0; i < list.length; i++) {
      p = list[i];
      paths.push(typeof p === 'string' ? { d: p } : { d: p.d, fill: p.fill });
    }
    return { viewBox: VIEW_BOX, paths: paths };
  }

  function draw(name, doc, opts) {
    var data = svg(name);
    if (!data || !doc || typeof doc.createElementNS !== 'function') return null;
    opts = opts || {};
    var size = opts.size != null ? String(opts.size) : '1.25em';
    var el = doc.createElementNS(SVG_NS, 'svg');
    el.setAttribute('viewBox', data.viewBox);
    el.setAttribute('width', size);
    el.setAttribute('height', size);
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke', 'currentColor');
    el.setAttribute('stroke-width', '2');
    el.setAttribute('stroke-linecap', 'round');
    el.setAttribute('stroke-linejoin', 'round');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('focusable', 'false');
    el.setAttribute('class', 'icon icon--' + name + (opts.className ? ' ' + String(opts.className) : ''));
    var i, p, path;
    for (i = 0; i < data.paths.length; i++) {
      p = data.paths[i];
      path = doc.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', p.d);
      if (p.fill) path.setAttribute('fill', p.fill);
      el.appendChild(path);
    }
    return el;
  }

  // Icons by role ("Trail", step R2; docs/design-system.md, "Icons"): what a control or a mark does decides its icon,
  // so the same job never gets two drawings. A control with no row here has no icon (Check my work, a plain choice).
  // "look again" is the glass with a dot, shown on an amber disc: a mark on a line, never the search glass of a box.
  var ROLES = {
    'go-on': 'next', 'go-back': 'back', 'close': 'close', 'add': 'plus', 'stop-for-now': 'pause',
    'follows': 'check', 'look-again': 'look', 'not-checked': 'pending', 'tried': 'aside',
    'read-aloud': 'read-aloud', 'stop-reading': 'stop',
    'hint': 'hint', 'example': 'example', 'whats-next': 'compass', 'math-keys': 'keys', 'pick': 'list',
    'display': 'settings', 'can-do': 'check', 'not-sure': 'wave', 'new-to-me': 'sprout', 'save-code': 'key', 'trail-end': 'flag',
    'locked': 'lock', 'open': 'unlock', 'you-are-here': 'pin', 'refresh': 'refresh',
    'done-today': 'day'
  };
  function role(name) { return Object.prototype.hasOwnProperty.call(ROLES, name) ? ROLES[name] : null; }
  function roles() { var out = [], k; for (k in ROLES) if (Object.prototype.hasOwnProperty.call(ROLES, k)) out.push(k); return out; }

  return { names: names, svg: svg, draw: draw, role: role, roles: roles };
}));
