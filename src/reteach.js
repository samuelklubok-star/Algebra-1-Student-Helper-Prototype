/*
 * "What to reteach tomorrow" (ideas step 4): the teacher dashboard's box over the mistakes table, from the class totals
 * the server already sends (the last 7 days' count of problems per mistake type, nothing per student).
 *   pick(mistakes, config, { label, has }) gives { total, need, enough, rows: [{ id, n }] }: the `top` types by count
 *     (ties in the order of their labels, as the mistakes table has them), once the slips of the types it can name add
 *     up to `minSlips` (else no rows, and `total` says how many there were). A type in `skip` ("Other or unclear") or one
 *     `has(id)` says has no warm-ups is left out of both. Counts that are not whole numbers above 0 are left out.
 *   ask(question) gives a catalog question (src/problems.js) as the teacher asks it at the board: a student's own line
 *     is not there, so "{n}" is "the new line" and "{p}" "the line before", and the first letter is a capital.
 * The warm-up questions and their answers are data built once with the engine (scripts/reteach-data.js, inlined in
 * dist/teacher.html as window.StepCheckReteachData); the numbers are the `reteach` section of src/steps-config.js. English
 * only, like the teacher page. UMD (window.StepCheckReteach), plain ES5, no DOM, storage, clock or network. Tested by
 * test/reteach.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckReteach = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // a catalog question's line placeholders, said for the whole class (no one student's line number)
  var LINE_WORDS = { n: 'the new line', p: 'the line before' };

  function pick(mistakes, config, opts) {
    var c = config, o = opts || {}, rows = [], total = 0;
    var label = o.label || function (id) { return id; };
    Object.keys(mistakes || {}).forEach(function (id) {
      var n = mistakes[id];
      if (typeof n !== 'number' || !(n > 0) || Math.floor(n) !== n) return;
      if ((c.skip || []).indexOf(id) >= 0 || (o.has && !o.has(id))) return;
      total += n;
      rows.push({ id: id, n: n, label: String(label(id)) });
    });
    rows.sort(function (a, b) { return b.n - a.n || a.label.localeCompare(b.label); });
    var enough = total >= c.minSlips;
    return { total: total, need: c.minSlips, enough: enough, rows: enough ? rows.slice(0, c.top).map(function (r) { return { id: r.id, n: r.n }; }) : [] };
  }

  function ask(question) {
    var s = String(question == null ? '' : question).replace(/\{n\}/g, LINE_WORDS.n).replace(/\{p\}/g, LINE_WORDS.p);
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  return { pick: pick, ask: ask, LINE_WORDS: LINE_WORDS };
}));
