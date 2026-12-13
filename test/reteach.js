/*
 * "What to reteach tomorrow" (ideas step 4, src/reteach.js and scripts/reteach-data.js) in Node: the config, pick() on
 * hand cases (the top types by count, ties by label, the threshold, "Other or unclear" and types with no warm-ups left
 * out, counts that are not whole numbers above 0 ignored), ask() on every catalog question (no {n} or {p}, a capital
 * first, at most two sentences, never an answer of the warm-ups it goes with), the warm-up data (every catalog type but
 * the skipped ones, the first questions of data/warmups.json easiest first, no engine markup, every answer the engine's
 * own, a meaning question's key with its words, a story's equation), the built teacher page carrying the data as it is
 * built now, and ES5.
 * Usage: node test/reteach.js
 */
const fs = require('fs');
const path = require('path');
const R = require('../src/reteach.js');
const RD = require('../scripts/reteach-data.js');
const D = require('../src/problems.js');
const S = require('../src/engine.js');
const W = require('../data/warmups.json');
const CFG = require('../src/steps-config.js').reteach;

let pass = 0, fail = 0;
function ok(cond, name, detail) {
  if (cond) pass++;
  else { fail++; console.log('FAIL reteach: ' + name + (detail !== undefined ? ' -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
}
const label = (id) => D.mistakeById(id).label;
const ids = (r) => r.rows.map((x) => x.id).join(',');

// ---- 1. the config
ok(CFG && (CFG.period === '7' || CFG.period === '30') && CFG.top >= 1 && CFG.minSlips >= 1 && CFG.warmups >= 1 && Array.isArray(CFG.skip), 'the reteach section of src/steps-config.js', CFG);
ok(CFG.skip.every((id) => D.mistakes.some((m) => m.id === id)), 'every skipped type is a catalog mistake', CFG.skip);

// ---- 2. pick()
{
  const c = Object.assign({}, CFG, { top: 3, minSlips: 5, skip: ['other'] });
  const counts = { 'distribute-negative': 4, 'move-term-sign': 3, 'combine-unlike': 2, 'sign-slip': 2, other: 9 };
  const r = R.pick(counts, c, { label });
  ok(ids(r) === 'distribute-negative,move-term-sign,combine-unlike', 'the top 3 by count, the tie by label, "Other or unclear" left out though it came up most', r);
  ok(r.total === 11 && r.enough && r.need === 5, 'the total counts the named types only', r);
  ok(r.rows.every((x) => Object.keys(x).join() === 'id,n') && r.rows[0].n === 4, 'a row is an id and a count, nothing else', r.rows);
  ok(JSON.stringify(counts) === JSON.stringify({ 'distribute-negative': 4, 'move-term-sign': 3, 'combine-unlike': 2, 'sign-slip': 2, other: 9 }), 'the counts are not changed');
  ok(ids(R.pick({ 'sign-slip': 2, 'combine-unlike': 2, arithmetic: 2 }, Object.assign({}, c, { minSlips: 1 }), { label })) === [['sign-slip', label('sign-slip')], ['combine-unlike', label('combine-unlike')], ['arithmetic', label('arithmetic')]]
    .sort((a, b) => a[1].localeCompare(b[1])).map((x) => x[0]).join(','), 'a tie goes by label, as the mistakes table has it');
  const four = R.pick({ arithmetic: 2, 'sign-slip': 2, other: 30 }, c, { label });
  ok(!four.enough && four.total === 4 && four.rows.length === 0, 'under the threshold: not enough, no rows, the total of the named types', four);
  const five = R.pick({ arithmetic: 3, 'sign-slip': 2 }, c, { label });
  ok(five.enough && five.total === 5 && ids(five) === 'arithmetic,sign-slip', 'at the threshold: enough, and fewer types than the top shows them all', five);
  ok(!R.pick({}, c, { label }).enough && R.pick(null, c, { label }).total === 0, 'no counts: nothing');
  const odd = R.pick({ arithmetic: 0, 'sign-slip': -2, 'combine-unlike': 1.5, factoring: '6', 'exponent-rules': null, 'move-term-sign': 5 }, c, { label });
  ok(odd.total === 5 && ids(odd) === 'move-term-sign', 'counts that are not whole numbers above 0 are ignored', odd);
  const has = R.pick({ arithmetic: 9, 'sign-slip': 1 }, Object.assign({}, c, { minSlips: 1 }), { label, has: (id) => id !== 'arithmetic' });
  ok(ids(has) === 'sign-slip' && has.total === 1, 'a type with no warm-ups is left out of the rows and the total', has);
  ok(ids(R.pick({ a: 1, b: 9, c: 3, d: 5 }, Object.assign({}, c, { top: 2, skip: [] }))) === 'b,d', 'top and skip come from the config; without labels the ids sort ties');
}

// ---- 3. ask(): every catalog question as asked at the board
const data = RD.build();
{
  const bad = [];
  D.mistakes.forEach((m) => {
    const a = R.ask(m.question);
    const sentences = (a.match(/[.?!](\s|$)/g) || []).length;
    if (/[{}]/.test(a) || !/^[A-Z“"(−0-9]/.test(a) || sentences > 2 || sentences < 1) bad.push(m.id + ': ' + a);
    if (/\{n\}/.test(m.question) && a.toLowerCase().indexOf(R.LINE_WORDS.n) < 0) bad.push(m.id + ': {n} not said as "' + R.LINE_WORDS.n + '"');
    if (/\{p\}/.test(m.question) && a.toLowerCase().indexOf(R.LINE_WORDS.p) < 0) bad.push(m.id + ': {p} not said as "' + R.LINE_WORDS.p + '"');
    if (!/\{[np]\}/.test(m.question) && a.slice(1) !== m.question.slice(1)) bad.push(m.id + ': a question with no line changed');
    // rule 2: the question never gives the answer of a warm-up it is printed with
    (data[m.id] || []).forEach((it) => {
      const W1 = (W[m.id] || []).find((w) => (w.story || w.text) === it.text || (w.text || '').indexOf(it.text) === 0);
      const P = S.analyzeProblem(W1 ? (W1.check || W1.text) : it.text);
      if (P && P.ok && S.leakCheck(a, P, W1 && W1.story ? { model: W1.check } : undefined)) bad.push(m.id + ': the question gives the answer of "' + it.text + '"');
    });
  });
  ok(bad.length === 0, 'every catalog question: no {n} or {p}, a capital first, one or two sentences, never a warm-up\'s answer', bad.slice(0, 8));
  ok(R.ask('Compare {n} with {p}.') === 'Compare the new line with the line before.' && R.ask('{n} has more.') === 'The new line has more.', 'the line words, and a capital when the question starts with one');
}

// ---- 4. the warm-up data (scripts/reteach-data.js)
{
  const want = D.mistakes.map((m) => m.id).filter((id) => CFG.skip.indexOf(id) < 0);
  ok(Object.keys(data).join() === want.join(), 'one entry for every catalog mistake but the skipped ones, in the catalog\'s order', Object.keys(data).filter((x) => want.indexOf(x) < 0));
  const bad = [];
  let n = 0;
  want.forEach((id) => {
    const list = data[id] || [];
    const first = (W[id] || []).map((it, i) => ({ it, i })).sort((a, b) => (a.it.level || 0) - (b.it.level || 0) || a.i - b.i).slice(0, CFG.warmups).map((x) => x.it);
    if (list.length !== CFG.warmups) bad.push(id + ': ' + list.length + ' warm-ups');
    list.forEach((it, i) => {
      n++;
      const w = first[i];
      if (!w) { bad.push(id + ' #' + i + ': no warm-up in data/warmups.json'); return; }
      if (it.level !== (w.level || 0) || (i && list[i - 1].level > it.level)) bad.push(id + ' #' + i + ': not easiest first');
      const all = [it.text, it.answer].concat(it.choices || []).join(' ');
      if (/\[(?:es|key|tag|skill)\b/.test(all)) bad.push(id + ' #' + i + ': engine markup on the sheet: ' + all.slice(0, 80));
      Object.keys(it).forEach((k) => { if (['level', 'text', 'prose', 'choices', 'story', 'answer', 'answerProse'].indexOf(k) < 0) bad.push(id + ' #' + i + ': an unknown field ' + k); });
      const P = S.check(w.check || w.text, []).problem;
      if (w.story) {
        if (it.text !== w.story || !it.prose) bad.push(id + ' #' + i + ': a story shows its words');
        if (!w.answer && (it.answer !== w.check || !it.story)) bad.push(id + ' #' + i + ': a story\'s answer is its equation');
      } else if (P.kind === 'interpret') {
        const I = P.interpret;
        if (it.text !== I.stem.en || !it.prose || (it.choices || []).length !== I.options.length) bad.push(id + ' #' + i + ': a meaning question shows its English stem and choices');
        if (it.answer !== '(' + I.key + ') ' + I.keyText.en || !it.answerProse) bad.push(id + ' #' + i + ': a meaning question\'s key is its letter and words: ' + it.answer);
        if (it.text.indexOf(I.key + ']') >= 0) bad.push(id + ' #' + i + ': the key in sight');
      } else {
        if (it.text !== w.text || it.prose) bad.push(id + ' #' + i + ': the problem as written');
        // the answer finishes the problem, as the engine checks a warm-up answer on the student page
        const r = S.check(w.text, [it.answer]);
        if (!(r.ok && r.state === 'complete')) bad.push(id + ' #' + i + ': the engine does not finish "' + w.text + '" with "' + it.answer + '" (' + (r.state || r.message) + ')');
        if (!w.answer && it.answer !== P.answerText) bad.push(id + ' #' + i + ': not the engine\'s own answer');
      }
      // nothing on the board's page gives the answer away (a key's answer written in its question)
      if (!it.story && !it.answerProse && /=/.test(it.answer) && it.answer.length >= 5 && it.text.indexOf(it.answer) >= 0) bad.push(id + ' #' + i + ': the answer is in the question');
    });
  });
  ok(bad.length === 0, 'every warm-up: the first ' + CFG.warmups + ' of data/warmups.json easiest first, as shown with no markup, its answer the engine\'s (' + n + ' questions)', bad.slice(0, 10));
  ok(Object.keys(data).every((id) => data[id].every((it) => Object.keys(it).every((k) => ['string', 'number', 'boolean'].indexOf(typeof it[k]) >= 0 || Array.isArray(it[k])))), 'the data is words, levels and switches: nothing about a student');
  console.log('reteach: ' + Object.keys(data).length + ' mistake types with ' + n + ' warm-up questions (' + data[want[0]].length + ' each), ' + (JSON.stringify(data).length / 1024).toFixed(1) + ' KB on the teacher page');
}

// ---- 5. the built teacher page carries the module and the data as they are now
{
  const f = path.join(__dirname, '..', 'dist', 'teacher.html');
  if (!fs.existsSync(f)) console.log('reteach: dist/teacher.html is not built: run npm run build to check it');
  else {
    const html = fs.readFileSync(f, 'utf8');
    ok(html.indexOf('root.StepCheckReteachData = ' + JSON.stringify(data) + ';') >= 0, 'dist/teacher.html holds the warm-up data as scripts/reteach-data.js builds it now (run npm run build)');
    ok(html.indexOf(fs.readFileSync(path.join(__dirname, '..', 'src', 'reteach.js'), 'utf8').trim()) >= 0, 'dist/teacher.html holds src/reteach.js as it is now (run npm run build)');
    ok(/reteach:\s*\{\s*period:/.test(html) && html.indexOf('What to reteach tomorrow') >= 0, 'dist/teacher.html holds the reteach config and the box');
  }
}

// ---- 6. ES5
{
  const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'reteach.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`|\.includes\(|\.find\(|Object\.assign/.test(code), 'src/reteach.js is plain ES5');
}

console.log('reteach: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
