/*
 * Algebra Step Checker: small decorative pictures of the friendly look. Simple, geometric and warm, never cute: no
 * faces, no characters, and no digits or text of any kind, so a picture can never show an answer.
 *   stars     a few rounded stars of different sizes
 *   plane     a folded paper plane with a dashed flight path
 *   notebook  an open notebook with a few soft lines (empty states)
 *   burst     short rounded rays and dots (a finished skill)
 *   sparkle   a tiny cluster of four-point sparkles (the solve check)
 * Colors are the page's custom properties in the fill and stroke attributes (var(--celebrate), var(--sun), var(--go),
 * var(--ink-3), var(--sheet)), and every shape also has a class (art-celebrate, art-mark, art-pen, art-ink, art-sheet;
 * the class names are the older ones, kept as hooks) so forced-colors CSS can override it.
 * The decision on pictures ("Trail", step R1; docs/design-direction.md, "Pictures"): the page keeps small pictures, and
 * they speak the trail's language: hills, a sun, a flag, a pin and a dotted path, drawn from the picture-only tokens
 * (--sun, --hill-1 to --hill-3, --sky) and --here for the pin and the flag. A picture never uses the amber of "look
 * again" (the sun is its own yellow) or the student's pen colour, never shows a face, a digit or a word, and there is
 * at most one on a screen. The five pieces below stay as they are until the screens that hold them are rebuilt: the
 * solved and finished moments in step R5, the check-up, the first run and the session in step R6. No animation inside the SVG: CSS animates the .art class, and reduced motion
 * can stop it.
 *   names()                 the piece names
 *   scene(name)             plain data { viewBox, width, height, shapes: [{ tag, attrs }] } (a fresh copy), or null
 *   draw(name, doc, opts)   an <svg> element built with doc.createElementNS and setAttribute only, or null
 *                           opts.width / opts.height (default the scene's), opts.className (extra classes)
 * No DOM at load time, no storage, network, clock or console. UMD: Node require / window.StepCheckArt. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckArt = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var COLOR = { celebrate: 'var(--celebrate)', mark: 'var(--sun)', pen: 'var(--go)', ink: 'var(--ink-3)', sheet: 'var(--sheet)' };

  function r1(n) { return String(Math.round(n * 10) / 10); }
  function starPath(cx, cy, outer, inner) {
    var d = '', i, a, r;
    for (i = 0; i < 10; i++) {
      a = -Math.PI / 2 + i * Math.PI / 5;
      r = i % 2 ? inner : outer;
      d += (i ? 'L' : 'M') + r1(cx + r * Math.cos(a)) + ' ' + r1(cy + r * Math.sin(a));
    }
    return d + 'Z';
  }
  // a four-point sparkle: curved sides meeting at the four tips
  function sparklePath(cx, cy, s) {
    var k = s * 0.18;
    return 'M' + r1(cx) + ' ' + r1(cy - s) +
      'Q' + r1(cx + k) + ' ' + r1(cy - k) + ' ' + r1(cx + s) + ' ' + r1(cy) +
      'Q' + r1(cx + k) + ' ' + r1(cy + k) + ' ' + r1(cx) + ' ' + r1(cy + s) +
      'Q' + r1(cx - k) + ' ' + r1(cy + k) + ' ' + r1(cx - s) + ' ' + r1(cy) +
      'Q' + r1(cx - k) + ' ' + r1(cy - k) + ' ' + r1(cx) + ' ' + r1(cy - s) + 'Z';
  }
  // a filled shape with a matching round stroke (the stroke rounds its corners)
  function solid(tag, attrs, color) {
    attrs.fill = COLOR[color];
    attrs.stroke = COLOR[color];
    attrs['stroke-width'] = attrs['stroke-width'] || '2';
    attrs['stroke-linejoin'] = 'round';
    attrs['class'] = 'art-' + color;
    return { tag: tag, attrs: attrs };
  }
  function line(d, color, width, extra) {
    var attrs = { d: d, fill: 'none', stroke: COLOR[color], 'stroke-width': width || '2', 'stroke-linecap': 'round',
      'stroke-linejoin': 'round', 'class': 'art-' + color };
    var k;
    for (k in extra || {}) if (Object.prototype.hasOwnProperty.call(extra, k)) attrs[k] = extra[k];
    return { tag: 'path', attrs: attrs };
  }
  function dot(cx, cy, r, color) {
    return { tag: 'circle', attrs: { cx: r1(cx), cy: r1(cy), r: r1(r), fill: COLOR[color], 'class': 'art-' + color } };
  }

  function stars() {
    return { viewBox: '0 0 96 64', width: 96, height: 64, shapes: [
      solid('path', { d: starPath(30, 34, 17, 7.5), 'stroke-width': '3' }, 'mark'),
      solid('path', { d: starPath(66, 20, 10, 4.5) }, 'celebrate'),
      solid('path', { d: starPath(74, 48, 6.5, 3) }, 'pen'),
      dot(52, 44, 2, 'ink'),
      dot(12, 14, 1.6, 'celebrate'),
      dot(86, 32, 1.6, 'mark')
    ] };
  }

  function plane() {
    return { viewBox: '0 0 120 72', width: 120, height: 72, shapes: [
      line('M8 62C26 44 44 64 58 46', 'ink', '2', { 'stroke-dasharray': '2 7' }),
      { tag: 'path', attrs: { d: 'M108 12L64 30L80 37Z', fill: COLOR.sheet, stroke: COLOR.pen, 'stroke-width': '2',
        'stroke-linejoin': 'round', 'class': 'art-sheet' } },
      { tag: 'path', attrs: { d: 'M108 12L80 37L86 52Z', fill: COLOR.sheet, stroke: COLOR.pen, 'stroke-width': '2',
        'stroke-linejoin': 'round', 'class': 'art-sheet' } },
      line('M80 37L76 46L86 52', 'pen', '2'),
      dot(30, 20, 1.8, 'mark'),
      dot(46, 12, 1.4, 'celebrate')
    ] };
  }

  function notebook() {
    var shapes = [
      { tag: 'path', attrs: { d: 'M60 18C48 12 30 11 14 14V70C30 67 48 68 60 74Z', fill: COLOR.sheet, stroke: COLOR.ink,
        'stroke-width': '2', 'stroke-linejoin': 'round', 'class': 'art-sheet' } },
      { tag: 'path', attrs: { d: 'M60 18C72 12 90 11 106 14V70C90 67 72 68 60 74Z', fill: COLOR.sheet, stroke: COLOR.ink,
        'stroke-width': '2', 'stroke-linejoin': 'round', 'class': 'art-sheet' } },
      { tag: 'rect', attrs: { x: '68', y: '25', width: '24', height: '7', rx: '3.5', fill: COLOR.mark, opacity: '0.55',
        'class': 'art-mark' } }
    ];
    var ys = [30, 40, 50, 60], i;
    for (i = 0; i < ys.length; i++) {
      shapes.push(line('M22 ' + ys[i] + 'H' + (i === 3 ? 40 : 52), 'ink', '1.5', { opacity: '0.6' }));
      if (i) shapes.push(line('M68 ' + ys[i] + 'H' + (i === 2 ? 86 : 98), 'ink', '1.5', { opacity: '0.6' }));
    }
    shapes.push(line('M60 18V74', 'pen', '2'));
    return { viewBox: '0 0 120 84', width: 120, height: 84, shapes: shapes };
  }

  function burst() {
    var shapes = [], n = 12, i, a, c, cx = 48, cy = 48;
    for (i = 0; i < n; i++) {
      a = -Math.PI / 2 + i * 2 * Math.PI / n;
      c = i % 2 ? 'mark' : 'celebrate';
      shapes.push(line('M' + r1(cx + 20 * Math.cos(a)) + ' ' + r1(cy + 20 * Math.sin(a)) +
        'L' + r1(cx + (i % 2 ? 29 : 33) * Math.cos(a)) + ' ' + r1(cy + (i % 2 ? 29 : 33) * Math.sin(a)), c, '4'));
      a += Math.PI / n;
      shapes.push(dot(cx + 40 * Math.cos(a), cy + 40 * Math.sin(a), i % 3 ? 1.6 : 2.4, i % 3 ? 'pen' : 'celebrate'));
    }
    shapes.push({ tag: 'circle', attrs: { cx: '48', cy: '48', r: '9', fill: 'none', stroke: COLOR.pen, 'stroke-width': '3',
      'class': 'art-pen' } });
    return { viewBox: '0 0 96 96', width: 96, height: 96, shapes: shapes };
  }

  function sparkle() {
    return { viewBox: '0 0 48 48', width: 48, height: 48, shapes: [
      solid('path', { d: sparklePath(20, 26, 13), 'stroke-width': '1.5' }, 'mark'),
      solid('path', { d: sparklePath(37, 12, 7), 'stroke-width': '1.5' }, 'celebrate'),
      solid('path', { d: sparklePath(39, 37, 4.5), 'stroke-width': '1.5' }, 'pen'),
      dot(8, 8, 1.6, 'celebrate')
    ] };
  }

  var PIECES = { stars: stars, plane: plane, notebook: notebook, burst: burst, sparkle: sparkle };
  var NAMES = ['stars', 'plane', 'notebook', 'burst', 'sparkle'];

  function names() { return NAMES.slice(); }

  function scene(name) {
    if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(PIECES, name)) return null;
    return PIECES[name]();
  }

  function draw(name, doc, opts) {
    var sc = scene(name);
    if (!sc || !doc || typeof doc.createElementNS !== 'function') return null;
    opts = opts || {};
    var el = doc.createElementNS(SVG_NS, 'svg');
    el.setAttribute('viewBox', sc.viewBox);
    el.setAttribute('width', String(opts.width != null ? opts.width : sc.width));
    el.setAttribute('height', String(opts.height != null ? opts.height : sc.height));
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('focusable', 'false');
    el.setAttribute('class', 'art art--' + name + (opts.className ? ' ' + String(opts.className) : ''));
    var i, s, k, child;
    for (i = 0; i < sc.shapes.length; i++) {
      s = sc.shapes[i];
      child = doc.createElementNS(SVG_NS, s.tag);
      for (k in s.attrs) if (Object.prototype.hasOwnProperty.call(s.attrs, k)) child.setAttribute(k, String(s.attrs[k]));
      el.appendChild(child);
    }
    return el;
  }

  return { names: names, scene: scene, draw: draw };
}));
