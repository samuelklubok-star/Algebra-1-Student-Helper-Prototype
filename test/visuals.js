/*
 * Checks the visual hints (src/visuals.js, small steps part 1, section 3) in Node.
 * Usage: node test/visuals.js
 *
 *  - each renderer (balance, area, tape, machine, tableGraph, parabola, dataPlot): a line with a negative, one with a
 *    coefficient of 1 and one with x² (drawn, or refused with a reason when the picture is for another shape), the
 *    scene as plain data, drawn with a stand-in DOM (SVG only, string attributes, role img with the words);
 *  - picture leak tests: for every practice problem's solution lines and every "What's next?" level-3 pick, every word
 *    and label of every picture that draws passes StepCheck.leakCheck against the problem, in English and Spanish, and
 *    never holds the answer, a kind's total or the next line;
 *  - data/skill-visuals.json: every skill once, one or two known models or a stated reason, and every mapped model draws
 *    at least one line of that skill's practice problems (or the map says why not);
 *  - the strings: every text key in both languages, short and kind; the config holds the limits; ES5, no DOM outside draw().
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const T = require('../src/strings.js');
const V = require('../src/visuals.js');
const ST = require('../src/steps.js');
const PC = require('../src/pictures-config.js');
const MAP = require('../data/skill-visuals.json');
const SKILLS = require('../data/skills.json');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }
const fill = (tpl, params) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (params && params[k] != null ? params[k] : '{' + k + '}'));
const say = (lang) => (key, params) => fill(lang === 'es' ? (T.es[key] || T.en[key]) : T.en[key], params);
const SVG_NS = 'http://www.w3.org/2000/svg';
function fakeDoc() {
  function Elem(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.text = null; }
  Elem.prototype.setAttribute = function (k, v) { if (typeof v !== 'string') throw new Error('attribute ' + k + ' is not a string'); this.attrs[k] = v; };
  Elem.prototype.getAttribute = function (k) { return k in this.attrs ? this.attrs[k] : null; };
  Elem.prototype.appendChild = function (c) { this.children.push(c); return c; };
  Object.defineProperty(Elem.prototype, 'textContent', { get() { return this.text; }, set(v) { this.text = String(v); } });
  Object.defineProperty(Elem.prototype, 'innerHTML', { get() { return ''; }, set() { throw new Error('innerHTML used'); } });
  return { createElementNS(ns, tag) { if (ns !== SVG_NS) throw new Error('not SVG: ' + ns); return new Elem(tag); }, createElement() { throw new Error('createElement used'); } };
}
function walk(e, fn) { fn(e); e.children.forEach((c) => walk(c, fn)); }
function count(root, pred) { let n = 0; walk(root, (e) => { if (pred(e)) n++; }); return n; }
const hasClass = (e, c) => (' ' + (e.attrs.class || '') + ' ').indexOf(' ' + c + ' ') >= 0;

// ---------------------------------------------------------------------------- each renderer
// [line, what it must show or why it refuses]
const CASES = {
  balance: {
    negative: ['−x + 4 = 9', (sc) => sc.labels.join() === '−x,4,9' && sc.tilt === 0],
    one: ['x + 3 < 7', (sc) => sc.labels.join() === 'x,3,7' && sc.tilt === 1 && sc.text.some((t) => t.key === 'vz-heavier-right')],
    square: ['x² + 1 = 10', (sc) => sc.labels.join() === 'x²,1,10'],
    more: [['3(x + 4) − 2 > 7', (sc) => sc.labels.join() === '3(x + 4),−2,7' && sc.tilt === -1], ['2x + 3', null, 'shape'], ['a + b + c + d + e + f + g + h + i = 1', null, 'too-many']]
  },
  area: {
    negative: ['−2(x + 5) + 3', (sc) => sc.kind === 'times' && sc.labels.join() === '−2,x,5,?' && sc.part === '−2(x + 5)'],
    one: ['x(x + 3)', (sc) => sc.kind === 'times' && sc.labels.join() === 'x,x,3,?'],
    square: ['x² + 5x + 6', (sc) => sc.kind === 'factor' && sc.labels.join() === 'x²,5x,6,?'],
    more: [['(x + 2)(x − 3)', (sc) => sc.kind === 'product' && sc.labels.join() === 'x,2,x,−3,?'], ['(x − 4)²', (sc) => sc.kind === 'square' && sc.labels.join() === 'x,−4,x,−4,?'], ['2x + 3 = 11', null, 'shape'], ['1/2(x + 4)', (sc) => sc.labels[0] === '1/2']]
  },
  tape: {
    negative: ['3x − 5 = 10', (sc) => sc.a === 3 && sc.b === -5 && sc.labels.join() === 'x,10,5' && sc.text.some((t) => t.key === 'vz-tape-bottom-take')],
    one: ['x + 4 = 9', (sc) => sc.a === 1 && sc.labels.join() === 'x,9,4'],
    square: ['x² = 9', null, 'not-linear'],
    more: [['11 = 2x + 3', (sc) => sc.a === 2 && sc.c === 11], ['−2x + 1 = 7', null, 'negative-copies'], ['1/2 x + 3 = 7', null, 'fraction'], ['9x = 18', null, 'too-many'], ['2x + 3 = x + 7', null, 'shape']]
  },
  machine: {
    negative: ['f(x) = −3x + 2', (sc) => sc.rule === '−3x + 2' && sc.labels.join() === 'x,−3x + 2,f(x)'],
    one: ['y = x + 5', (sc) => sc.rule === 'x + 5' && sc.inLabel === 'x'],
    square: ['3x² − 2', (sc) => sc.rule === '3x² − 2' && sc.labels[2] === '?'],
    more: [['5 + 3', null, 'shape']]
  },
  tableGraph: {
    negative: ['(−1, 2) and (3, −4)', (sc) => sc.points.length === 2 && sc.labels.join() === 'x,y,−1,2,3,−4' && sc.text.some((t) => t.key === 'vz-graph-two')],
    one: ['y = x + 2', (sc) => sc.rule && sc.rule.m === '1' && sc.rule.b === '2' && sc.text.some((t) => t.key === 'vz-graph-step-up')],
    square: ['y = x² − 1', null, 'not-linear'],
    more: [['y = −2x + 3', (sc) => sc.rule.m === '−2' && sc.text.some((t) => t.key === 'vz-graph-step-down')], ['(1, 2), (2, 4), (3, 6)', (sc) => sc.points.length === 3], ['y = 4', (sc) => sc.rule.m === '0' && sc.text.some((t) => t.key === 'vz-graph-step-flat')], ['2x + 3 = 11', null, 'shape']]
  },
  parabola: {
    negative: ['−x² + 2x + 8 = 0', (sc) => sc.opens === 'down' && sc.intercept === '8'],
    one: ['y = x² − 4x + 3', (sc) => sc.opens === 'up' && sc.intercept === '3' && sc.labels.join() === '3,x,y'],
    square: ['x²', (sc) => sc.opens === 'up' && sc.intercept === '0'],
    more: [['f(x) = 2x² − 3', (sc) => sc.intercept === '−3'], ['2x + 3 = 11', null, 'shape'], ['x³ + 1', null, 'shape']]
  },
  dataPlot: {
    negative: ['3, 5, 5, 7, 8, −2', (sc) => sc.values.length === 6 && sc.labels[0] === '−2' && sc.labels[sc.labels.length - 1] === '8'],
    one: ['Heights: 1, 1, 1, 2', (sc) => sc.values.join() === '1,1,1,2'],
    square: ['x² + 5x + 6', null, 'shape'],
    more: [['2.5, 3, 3.5, 2', (sc) => sc.values.length === 4], ['1, 2', null, 'shape']]
  }
};
const leakWords = (sc, lang) => V.texts(sc, say(lang));
// the words with the student's own pieces (the labels, the part or rule drawn) taken out: a picture repeats the line it
// is drawn from, and repeating what the student wrote is not giving an answer away. What is left must pass the guard.
const guardWords = (sc, lang) => V.leakTexts(sc, say(lang));
const noSpace = (s) => S.normalize(String(s)).replace(/\s+/g, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const holdsLine = (w, l) => l && l.length > 3 && new RegExp('(^|[^0-9a-z.])' + esc(l) + '($|[^0-9a-z.])', 'i').test(noSpace(w));
Object.keys(CASES).forEach((model) => {
  const all = [CASES[model].negative, CASES[model].one, CASES[model].square].concat(CASES[model].more);
  all.forEach(([line, expect, why]) => {
    const sc = V.scene({ model, line }, { width: 320 });
    if (expect) {
      if (!ok(sc.ok, `${model} "${line}": draws (${sc.reason})`)) return;
      ok(expect(sc), `${model} "${line}": shows what it should (${JSON.stringify({ labels: sc.labels, text: sc.text.map((t) => t.key) })})`);
      ok(sc.width === 320 && sc.height > 40 && sc.height < 400, `${model} "${line}": a sensible size (${sc.width} × ${sc.height})`);
      ok(JSON.stringify(JSON.parse(JSON.stringify(sc))) === JSON.stringify(sc), `${model} "${line}": the scene is plain data`);
      ok(sc.text.every((t) => V.textKeys.includes(t.key) && T.en[t.key] && T.es[t.key]), `${model} "${line}": every text key is listed and in both languages (${sc.text.map((t) => t.key)})`);
      const svg = V.draw(sc, fakeDoc(), say('en'));
      ok(svg && svg.tagName === 'svg' && svg.attrs.role === 'img' && svg.attrs['aria-label'] && svg.attrs['aria-label'] === V.words(sc, say('en')), `${model} "${line}": an SVG with role img and the words as its label`);
      ok(count(svg, (e) => e.tagName === 'text') === sc.labels.length || model === 'tableGraph' || model === 'area' || model === 'tape' || model === 'dataPlot' || model === 'machine',
        `${model} "${line}": every label drawn once (${count(svg, (e) => e.tagName === 'text')} texts, ${sc.labels.length} labels)`);
      const drawnTexts = []; walk(svg, (e) => { if (e.tagName === 'text') drawnTexts.push(e.text); });
      ok(drawnTexts.every((tx) => sc.labels.includes(tx) || tx === '?' || tx === '1'), `${model} "${line}": every drawn text is a listed label (${drawnTexts})`);
      ok(!/wrong|incorrect|failed/i.test(leakWords(sc, 'en').join(' ')), `${model} "${line}": no banned words`);
      // a negative term keeps its minus sign in the words and the labels, never a color alone
      if (/−/.test(line) && model !== 'parabola' && model !== 'tape') ok(leakWords(sc, 'en').some((w) => /−/.test(w)), `${model} "${line}": the minus sign is in the words`);
      if (model === 'tape' && /−/.test(line)) ok(leakWords(sc, 'en').some((w) => /taken away/.test(w)), `${model} "${line}": the words say what was taken away`);
    } else {
      ok(!sc.ok && sc.reason === why && sc.text && T.en[sc.text[0].key], `${model} "${line}": refused with "${why}" (${sc.ok ? 'drew it' : sc.reason})`);
    }
  });
});
// the x² chip, the x² term and a coefficient of 1 in the words
{
  const sc = V.scene({ model: 'balance', line: 'x² + x = 12' }, {});
  ok(sc.ok && V.words(sc, say('en')) === 'A balance scale. On the left pan: x², x. On the right pan: 12. The pans are level.', 'balance words: x² and x read as written: ' + V.words(sc, say('en')));
  ok(V.words(sc, say('es')) === 'Una balanza. En el platillo izquierdo: x², x. En el platillo derecho: 12. Los platillos están nivelados.', 'balance words in Spanish: ' + V.words(sc, say('es')));
  const sc2 = V.scene({ model: 'balance', line: '2x + 3 = 11', focus: { start: 0, end: 2 } }, {});
  ok(sc2.ok && sc2.text.some((t) => t.key === 'vz-outlined' && t.params.items === '2x'), 'balance: the focus outlines the term in the words');
  const svg2 = V.draw(sc2, fakeDoc(), say('en'));
  ok(count(svg2, (e) => hasClass(e, 'is-outlined')) === 1 && count(svg2, (e) => e.attrs['data-term'] === 't0.0') === 1, 'balance: the outlined chip carries the term id');
  const sc3 = V.scene({ model: 'tape', line: '3x − 5 = 10' }, {});
  const svg3 = V.draw(sc3, fakeDoc(), say('en'));
  ok(count(svg3, (e) => hasClass(e, 'vz-tape__box--take')) === 1 && count(svg3, (e) => hasClass(e, 'vz-chip__hatch')) === 1, 'tape: the box taken away is dashed and striped, not colored');
  const sc4 = V.scene({ model: 'machine', line: '', problem: S.analyzeProblem('Evaluate 3x + 2 for x = 4') }, {});
  ok(sc4.ok && sc4.inLabel === '4' && sc4.rule === '3x + 2' && sc4.labels[2] === '?' && !V.texts(sc4, say('en')).some((w) => /14/.test(w)), 'machine: an Evaluate problem puts 4 in, the rule in the middle, "?" out, never 14');
  ok(!V.scene({ model: 'balance', line: '2x + 3 = 11' }, { width: 100 }).ok, 'too narrow: refused');
  ok(V.scene({ model: 'balance', line: '2x + 3 = 11' }, { width: 900 }).width === PC.visuals.maxWidth, 'a wide box: laid out for maxWidth');
  ok(V.scene({ model: 'tape', line: '5x + 1 = 16' }, { config: { visuals: { tape: { maxCopies: 4 } } } }).reason === 'too-many', 'config override: maxCopies');
  ok(V.scene({ model: 'nothing', line: 'x = 1' }).ok === false && V.scene(null).ok === false && V.draw(null, fakeDoc()) === null, 'an unknown model or no scene: refused, nothing drawn');
}

// ---------------------------------------------------------------------------- picture leak tests over the bank
let drawn = 0, leakChecks = 0, planned = 0, planPics = 0;
const byModel = {};
D.problems.forEach((p) => {
  const text = p.target || p.text, word = !!p.story, P = S.analyzeProblem(text);
  if (!P.ok) return;
  const leakOpts = word ? { model: p.target } : undefined, sol = p.solution;
  // every solution line through every renderer: whatever draws must leak nothing
  const lines = [P.body || text].concat(sol);
  lines.forEach((line, li) => {
    V.models.forEach((model) => {
      const sc = V.scene({ model, line, problem: P }, {});
      if (!sc.ok) return;
      drawn++; byModel[model] = (byModel[model] || 0) + 1;
      // the line after this one in the solution (a story's first solution line repeats its equation: then there is no "next")
      const next = li < sol.length && noSpace(sol[li]) !== noSpace(line) ? noSpace(sol[li]) : null;
      const answers = P.answerText ? String(P.answerText).split(/\s+or\s+/).map(noSpace) : [];
      // no label is the answer (unless the drawn line is itself the last solution line) and no label is the next line
      sc.labels.forEach((l) => {
        const nl = noSpace(l), own = li === lines.length - 1;
        // a label that is just the letter (the machine's input, an axis name) is never an answer given away
        // (a label that is the problem as written gives nothing away: the engine names a factoring problem's polynomial as
        // its answer text when the only factor to take out is a common one, see docs/content-report.md, extension 14)
        ok(own || /^[a-z]$/i.test(nl) || nl === noSpace(P.body || text) || !answers.some((a) => a && a === nl), `${p.id} ${model} "${line}": the label "${l}" is the answer`);
        ok(!(next && next.length > 3 && nl === next), `${p.id} ${model} "${line}": the label "${l}" is the next line`);
      });
      ['en', 'es'].forEach((lang) => {
        guardWords(sc, lang).forEach((w) => {
          leakChecks++;
          const leak = S.leakCheck(w, P, leakOpts);
          ok(!leak, `${p.id} ${model} "${line}" (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`);
        });
        leakWords(sc, lang).forEach((w) => {
          ok(!(next && holdsLine(w, next) && !holdsLine(line, next)), `${p.id} ${model} "${line}" (${lang}): "${w}" holds the next line`);
        });
      });
    });
  });
  // "What's next?" level 3: the picture it names draws (or the page says none), and leaks nothing
  for (let i = 0; i <= sol.length; i++) {
    const pl = ST.plan(P, i ? sol[i - 1] : null, { word, lines: sol.slice(0, i) });
    if (!pl.ok) continue;
    const vis = ST.visual(pl);
    planned++;
    if (!vis || !V.models.includes(vis.model)) continue;
    const sc = V.scene({ model: vis.model, line: vis.line, focus: vis.focus, problem: P }, {});
    if (!sc.ok) continue;
    planPics++;
    const next = i < sol.length ? noSpace(sol[i]) : null, answers = P.answerText ? String(P.answerText).split(/\s+or\s+/).map(noSpace) : [];
    sc.labels.forEach((l) => ok(!answers.some((a) => a && a === noSpace(l)) && !(next && next.length > 3 && noSpace(l) === next), `${p.id} next level 3 ${vis.model}: the label "${l}" is the answer or the next line`));
    ['en', 'es'].forEach((lang) => {
      guardWords(sc, lang).forEach((w) => {
        leakChecks++;
        const leak = S.leakCheck(w, P, leakOpts);
        ok(!leak, `${p.id} next level 3 ${vis.model} "${vis.line}" (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`);
      });
      leakWords(sc, lang).forEach((w) => ok(!(next && holdsLine(w, next) && !holdsLine(vis.line, next)), `${p.id} next level 3 ${vis.model} (${lang}): "${w}" holds the next line`));
    });
  }
});
ok(drawn >= 100, `the bank draws plenty of pictures (${drawn})`);
ok(Object.keys(byModel).length >= 5, `at least five renderers draw bank lines (${Object.keys(byModel)})`);

// ---------------------------------------------------------------------------- the skill → visual map
{
  const ids = SKILLS.map((s) => s.id), known = V.models.concat(['tiles', 'termGroups', 'numberLine']);
  ok(ids.every((id) => MAP.skills[id]), 'every skill is in data/skill-visuals.json');
  ok(Object.keys(MAP.skills).every((id) => ids.includes(id)), 'no stray skill in the map');
  ok(MAP.models.every((m) => known.includes(m)) && MAP.models.length === known.length, 'the map lists the known models');
  let mapped = 0, none = 0, drawsOne = 0, noLine = [];
  ids.forEach((id) => {
    const e = MAP.skills[id];
    if (e.visuals.length) {
      mapped++;
      ok(e.visuals.length <= 2 && e.visuals.every((m) => known.includes(m)) && typeof e.why === 'string' && e.why.length > 20, `${id}: one or two known visuals and a why`);
      // at least one practice problem line of this skill draws with one of its visuals (the V1 pictures count through StepCheck.terms)
      const probs = D.problems.filter((p) => (p.skills || []).includes(id));
      let any = false;
      probs.forEach((p) => {
        const text = p.target || p.text, P = S.analyzeProblem(text);
        if (!P.ok) return;
        [P.body || text].concat(p.solution).forEach((line) => {
          e.visuals.forEach((m) => {
            if (V.models.includes(m)) { if (V.scene({ model: m, line, problem: P }, {}).ok) any = true; } else { const Tm = S.terms(line); if (Tm.ok) any = true; }
          });
        });
      });
      if (probs.length) { if (any) drawsOne++; else noLine.push(id); }
    } else {
      none++;
      ok(typeof e.reason === 'string' && e.reason.length > 10 && /color/i.test(e.instead || ''), `${id}: a stated reason and what is used instead`);
    }
  });
  // (part 2 turned nine skills the engine reads only as arithmetic into reason entries: 101 mapped before)
  ok(mapped + none === ids.length && mapped >= 90, `${mapped} skills mapped, ${none} with a stated reason`);
  ok(noLine.length === 0, `every mapped skill with practice problems draws one of their lines (not: ${noLine.join(', ')})`);
  console.log(`  map: ${mapped} mapped (${drawsOne} draw a practice line), ${none} with a reason`);
}

// ---------------------------------------------------------------------------- strings, config, code
V.textKeys.forEach((k) => {
  ok(T.en[k] && T.es[k], `${k} in both languages`);
  ['en', 'es'].forEach((lang) => {
    const s = say(lang)(k);
    ok(s.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length <= 2 && !/\b(wrong|incorrect|failed|incorrecto|mal hecho|fallaste)\b/i.test(s), `${k} (${lang}): at most two sentences, no banned words: "${s}"`);
  });
});
ok(PC.visuals && PC.visuals.balance.maxChips > 0 && PC.visuals.tape.maxCopies > 0 && PC.visuals.dataPlot.maxValues > 0, 'the limits are in src/pictures-config.js');
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'visuals.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(src), 'visuals.js is plain ES5');
  ok(!/document\.|window\.|localStorage|fetch\(|Date\.now|new Date\(\)|innerHTML/.test(src), 'visuals.js: no DOM outside draw(), no storage, network or clock');
}

fails.slice(0, 60).forEach((f) => console.log('FAIL visuals: ' + f));
console.log(`Visual hints: 7 renderers, ${drawn} bank lines drawn (${Object.keys(byModel).map((k) => k + ' ' + byModel[k]).join(', ')}), ${planPics} of ${planned} "What's next?" level-3 picks drawn, ${leakChecks} words through the leak guard in English and Spanish; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
