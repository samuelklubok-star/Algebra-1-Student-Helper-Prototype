/*
 * Checks "What's next?" (src/steps.js, small steps part 1, section 2) in Node.
 * Usage: node test/steps.js
 *
 *  - for every problem in the bank and every correct prefix of its solution, the plan names a move (or says the work
 *    is finished when the engine does), the highlighted part is a piece of the line and never the answer, the menu
 *    holds the right move among 3 or 4 in a seeded order, the picture choice names a kind, and the example is a
 *    different problem with different numbers that the engine finishes step by step;
 *  - leak tests: every word of every level, in English and Spanish (the level sentences, the move names, the "why"
 *    sentence, the example's problem and steps) passes StepCheck.leakCheck and never holds the student's next
 *    solution line or the answer;
 *  - the config file holds the numbers; ES5, no DOM, storage, network or clock.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const ST = require('../src/steps.js');
const CFG = require('../src/steps-config.js');
const MOVES = require('../data/moves.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const moveById = Object.fromEntries(MOVES.map((m) => [m.id, m]));
const fill = (tpl, params) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (params && params[k] != null ? params[k] : '{' + k + '}'));
const t = (lang, key, params) => fill(lang === 'es' ? (T.es[key] || T.en[key]) : T.en[key], params);

let plans = 0, finished = 0, examples = 0, leakChecks = 0, sameAcrossSeeds = 0;
// a word holds a line when the line appears whole in it (not "x = 2" inside "5x = 25"), spaces aside
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const holdsLine = (w, line) => { const l = String(line).replace(/\s+/g, ''); return l.length > 3 && new RegExp('(^|[^0-9a-z.])' + esc(l) + '($|[^0-9a-z.])', 'i').test(String(w).replace(/\s+/g, '')); };
const byMove = {};
D.problems.forEach((p) => {
  const text = p.target || p.text, word = !!p.story, P = S.analyzeProblem(text);
  if (!ok(P.ok, `${p.id}: reads`)) return;
  const sol = p.solution, leakOpts = word ? { model: p.target } : undefined;
  for (let i = 0; i <= sol.length; i++) {
    const from = i === 0 ? null : sol[i - 1], lines = sol.slice(0, i), where = `${p.id} from ${from || 'the problem'}`;
    const pl = ST.plan(P, from, { word, lines });
    plans++;
    const engineDone = S.check(text, lines, word ? { word: true } : undefined).state === 'complete';
    if (!pl.ok) {
      ok(pl.reason === 'finished' && engineDone, `${where}: no plan (${pl.reason}); the engine says ${engineDone ? 'finished' : 'not finished'}`);
      if (pl.reason === 'finished') finished++;
      continue;
    }
    ok(!engineDone, `${where}: a plan (${pl.move}) although the work is finished`);
    ok(!!moveById[pl.move], `${where}: the move ${pl.move} is in data/moves.json`);
    byMove[pl.move] = (byMove[pl.move] || 0) + 1;
    // level 1: the highlighted part is a piece of the line, never the answer, never the next line
    const part = pl.text.slice(pl.focus.start, pl.focus.end);
    if (word && from == null) ok(pl.kind === 'word' && pl.text === '' && pl.move === 'write-equation', `${where}: a story from the start: write the equation, and its hidden equation is not the text`);
    else ok(pl.focus.start >= 0 && pl.focus.end <= pl.text.length && pl.focus.end > pl.focus.start, `${where}: the focus is inside the line`);
    const next = i < sol.length ? S.normalize(sol[i]) : null;
    ok(!(next && S.normalize(part) === next && part.length < pl.text.length), `${where}: the highlighted part is not the next line`);
    ok(!(P.answerText && pl.focus.end - pl.focus.start < pl.text.length && S.normalize(part) === S.normalize(P.answerText)), `${where}: the highlighted part is not the answer`);
    // level 2: the menu
    const m = ST.menu(pl, 7, CFG.next.menuSize);
    ok(m.length >= 3 && m.length <= CFG.next.menuSize && m.includes(pl.move) && new Set(m).size === m.length && m.every((id) => moveById[id]), `${where}: a menu of 3 to ${CFG.next.menuSize} moves holding ${pl.move} (${m})`);
    ok(ST.menu(pl, 7, CFG.next.menuSize).join() === m.join() && (ST.menu(pl, 8, CFG.next.menuSize).join() !== m.join() || ST.menu(pl, 9, CFG.next.menuSize).join() !== m.join() || m.length < 3), `${where}: the order depends on the seed`);
    // level 3: a picture kind
    const vis = ST.visual(pl);
    ok(vis === null || (typeof vis.model === 'string' && vis.line === pl.text), `${where}: the picture choice names a kind`);
    // level 4: the example
    const ex = ST.example(pl, P, 3);
    if (ok(!!ex, `${where}: an example for ${pl.move}`)) {
      examples++;
      const v = S.verifyExample(ex.problem, ex.steps, P);
      ok(v.ok, `${where}: the example "${ex.problem}" checks out (${v.reason})`);
      ok(S.normalize(ex.problem) !== S.normalize(text), `${where}: the example is not the student's problem`);
      ok(T.en[ex.point.key] && T.es[ex.point.key], `${where}: the "why" sentence ${ex.point.key} exists in both languages`);
      const others = [4, 5, 6, 7, 8, 9].map((sd) => ST.example(pl, P, sd)).filter(Boolean);
      if (!others.some((e2) => e2.problem !== ex.problem)) sameAcrossSeeds++;
    }
    // the words of every level through the leak guard, in both languages
    ['en', 'es'].forEach((lang) => {
      const words = [from == null ? t(lang, 'nx-l1-problem') : t(lang, 'nx-l1', { n: i }), t(lang, 'nx-l2'), t(lang, 'nx-right'), t(lang, 'nx-wrong'), t(lang, 'nx-l3'), t(lang, 'nx-l4')]
        .concat(m.map((id) => lang === 'es' ? moveById[id].es : moveById[id].name), m.map((id) => lang === 'es' ? moveById[id].descriptionEs : moveById[id].description));
      if (ex) words.push(ex.problem, ...ex.steps, t(lang, ex.point.key, ex.point.params), ex.story ? t(lang, ex.story.key, ex.story.params) : '');
      words.filter(Boolean).forEach((w) => {
        leakChecks++;
        const leak = S.leakCheck(w, P, leakOpts);
        ok(!leak, `${where} (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`);
        ok(!(next && holdsLine(w, next)), `${where} (${lang}): "${w}" holds the next line`);
      });
    });
  }
});
ok(sameAcrossSeeds <= examples * 0.2, `other seeds give other numbers for most examples (${sameAcrossSeeds} of ${examples} had only one set of numbers that fits)`);
ok(Object.keys(byMove).length >= 12, `the bank exercises at least 12 moves (${Object.keys(byMove).join(', ')})`);

// the sentences of each level are short and kind
Object.keys(T.en).filter((k) => /^(nx-|why-|copy-|keys-)/.test(k)).forEach((k) => {
  ['en', 'es'].forEach((lang) => {
    const s = t(lang, k);
    ok(s.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length <= 2 && !/\b(wrong|incorrect|failed|incorrecto|mal hecho|fallaste)\b/i.test(s), `${k} (${lang}): at most two sentences, no banned words: "${s}"`);
  });
});

// config and code
ok(CFG.next.levels === 4 && CFG.next.menuSize >= 3 && CFG.next.idleSeconds > 0 && CFG.tries.name < CFG.tries.warm && CFG.warm.questions === 3, 'the config holds the numbers');
['steps.js', 'steps-config.js'].forEach((f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), `${f} is plain ES5`);
  ok(!/document|window\.|localStorage|fetch\(|Date\.now|new Date\(\)/.test(src), `${f}: no DOM, storage, network or clock`);
});

fails.slice(0, 30).forEach((f) => console.log('FAIL steps: ' + f));
console.log(`What's next?: ${plans} plans over ${D.problems.length} problems (${finished} finished), ${examples} examples finished by the engine, ${leakChecks} words through the leak guard in English and Spanish, moves: ${Object.keys(byMove).map((k) => k + ' ' + byMove[k]).join(', ')}; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
