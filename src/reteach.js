/*
 * "What to reteach tomorrow" (ideas step 4): the teacher dashboard's box over the mistakes table, from the class totals
 * the server already sends (the last 7 days' count of problems per mistake type, nothing per student).
 *   pick(mistakes, config, { label, has }) gives { total, need, each, enough, rows: [{ id, n }] }: the `top` types by
 *     count (ties in the order of their labels, as the mistakes table has them) among the types that came up in at least
 *     `minEach` problems (`each`), once the slips of the types it can name add up to `minSlips` (`need`). Else no rows:
 *     `total` under `need` means too few slips; `total` at `need` or more means no one type came up `each` times. A type
 *     in `skip` ("Other or unclear") or one `has(id)` says has no warm-ups is left out of the rows and the total. Counts
 *     that are not whole numbers above 0 are left out.
 *   ask(question, board) gives a catalog question (src/problems.js) as it is asked at the board, a capital first. A
 *     catalog question that points at a student's own line ("{n}", "{p}") has nothing to point at on the board, so its
 *     board question (`board`, from scripts/reteach-data.js) is asked in its place; with none, '' (the build refuses it).
 * The warm-up questions and their answers, each type's name for the board and its question are data built once with the
 * engine (scripts/reteach-data.js, inlined in dist/teacher.html as window.StepCheckReteachData); the numbers are the
 * `reteach` section of src/steps-config.js. English only, like the teacher page. UMD (window.StepCheckReteach), plain
 * ES5, no DOM, storage, clock or network. Tested by test/reteach.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckReteach = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // a catalog question that points at the student's own line: "{n}" the line checked, "{p}" the line before it
  var LINE_REF = /\{[np]\}/;

  function pick(mistakes, config, opts) {
    var c = config, o = opts || {}, rows = [], total = 0, each = c.minEach > 1 ? c.minEach : 1;
    var label = o.label || function (id) { return id; };
    Object.keys(mistakes || {}).forEach(function (id) {
      var n = mistakes[id];
      if (typeof n !== 'number' || !(n > 0) || Math.floor(n) !== n) return;
      if ((c.skip || []).indexOf(id) >= 0 || (o.has && !o.has(id))) return;
      total += n;
      if (n >= each) rows.push({ id: id, n: n, label: String(label(id)) });
    });
    rows.sort(function (a, b) { return b.n - a.n || a.label.localeCompare(b.label); });
    var enough = total >= c.minSlips && rows.length > 0;
    return { total: total, need: c.minSlips, each: each, enough: enough,
      rows: enough ? rows.slice(0, c.top).map(function (r) { return { id: r.id, n: r.n }; }) : [] };
  }

  function ask(question, board) {
    var s = String(question == null ? '' : question);
    if (LINE_REF.test(s)) s = board == null ? '' : String(board);
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  return { pick: pick, ask: ask, LINE_REF: LINE_REF };
}));
