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
        // (nor is a label that is the drawn line itself, as the student wrote it: a words problem's first line is already
        // the expression, Part 3 extension 2, and a picture of the student's own line shows nothing they have not written)
        ok(own || /^[a-z]$/i.test(nl) || nl === noSpace(P.body || text) || nl === noSpace(line) || !answers.some((a) => a && a === nl), `${p.id} ${model} "${line}": the label "${l}" is the answer`);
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
    let sc = V.scene({ model: vis.model, mode: vis.mode, line: vis.line, focus: vis.focus, problem: P }, {});
    if (!sc.ok && vis.fallback && V.models.includes(vis.fallback)) sc = V.scene({ model: vis.fallback, line: vis.line, focus: vis.focus, problem: P }, {});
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
  // (part 2 turned nine skills the engine reads only as arithmetic into reason entries: 101 mapped before; Part 4, item 14
  // turned four meaning-question skills into reason entries, a picture of the model would show what the choices ask: 90 before; item 15a turned
  // the 13 mapped graph skills into reason entries, since their picture is the page's grid)
  ok(mapped + none === ids.length && mapped >= 73, `${mapped} skills mapped, ${none} with a stated reason`);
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

// ---------------------------------------------------------------------------- the "same pan vs both pans" balance (Algebra 1 plan, Part 2, item 4)
// The contrast scene: the three modes on the owner's lines and Dulce's line, refusals with a reason, a leak scan of every
// word in both languages (no kind total, no solution, never the next line), the tip direction from the written terms
// alone, draw() with the stand-in DOM (one frame per step, each role img), the config switches, and "What's next?"
// level 3's choice with its fallback.
{
  const DULCE = 'Solve 3x + 5x + 4 = 20', BOTH = 'Solve 4x + 10 = 2x + 16';
  const sceneOf = (vis, opts) => V.scene(Object.assign({ model: 'contrast' }, vis), opts || { width: 520 });
  const frameWords = (sc, lang) => sc.frames.map((f) => V.words(f, say(lang)));
  ok(V.models.includes('contrast') && V.contrastModes.join() === 'same-pan,both-pans,one-pan', 'contrast is a listed model with three modes');
  // 1. scene data for the three modes
  const same = sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' });
  ok(same.ok && same.frames.length === 2 && same.frames[0].kind === 'before' && same.frames[1].mode === 'same-pan' && same.frames[1].tilt === 0 && same.frames[0].tilt === 0,
    `same-pan on Dulce's problem: two frames, both level (${same.ok ? same.frames.map((f) => f.kind + ':' + f.tilt) : same.reason})`);
  ok(same.ok && frameWords(same, 'en').join(' | ') === 'Before. On the left pan: 3x, 5x, 4. On the right pan: 20. The pans are level. | After. On the left pan: 3x, 5x, 4. On the right pan: 20. The pans are level. Together in one ring: 3x, 5x.',
    'same-pan: the words of each frame, the ring named with the chips themselves: ' + (same.ok && frameWords(same, 'en').join(' | ')));
  ok(same.ok && same.labels.join() === '3x,5x,4,20' && same.text.some((t) => t.key === 'vz-contrast-same-pan'), 'same-pan: the labels are the written terms and the sentence is the same-pan one');
  const both = sceneOf({ mode: 'both-pans', line: '4x + 10 = 2x + 16' });
  ok(both.ok && both.frames[1].tilt === 0 && frameWords(both, 'en')[1] === 'After. On the left pan: 4x, 10. On the right pan: 16. Taken off each pan: 2x. The pans are level.',
    'both-pans on 4x + 10 = 2x + 16: the 2x leaves each pan, level: ' + (both.ok && frameWords(both, 'en')[1]));
  const both2 = sceneOf({ mode: 'both-pans', line: '3x + 5x + 4 = 20' });
  ok(both2.ok && frameWords(both2, 'en')[1] === 'After. On the left pan: 3x, 5x. On the right pan: 20. Taken off each pan: 4. The pans are level.', 'both-pans on Dulce\'s problem: the 4 leaves each pan: ' + (both2.ok && frameWords(both2, 'en')[1]));
  const one = sceneOf({ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '2x + 4 = 20' });
  ok(one.ok && one.frames[1].tilt === 1 && frameWords(one, 'en')[1] === 'After. On the left pan: 2x, 4. On the right pan: 20. The left pan went up: it lost some weight.',
    'one-pan on Dulce\'s line: her line on the pans, the left pan up: ' + (one.ok ? frameWords(one, 'en')[1] + ' tilt ' + one.frames[1].tilt : one.reason));
  const one2 = sceneOf({ mode: 'one-pan', line: '4x + 10 = 2x + 16', after: '4x + 10 = 16' });
  ok(one2.ok && one2.frames[1].tilt === -1 && one2.text.some((t) => t.key === 'vz-contrast-up-right'), 'one-pan: the right pan lost the 2x, so it goes up');
  const coach = sceneOf({ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '2x + 4 = 20', also: 'same-pan' });
  ok(coach.ok && coach.frames.length === 3 && coach.frames.map((f) => f.caption).join() === 'vz-contrast-before,vz-contrast-after-one-pan,vz-contrast-after-same-pan' && coach.frames[1].tilt === 1 && coach.frames[2].tilt === 0 &&
    coach.modes.join() === 'one-pan,same-pan', `the coach box scene: before, her line (tips), the same pan (level) (${coach.ok ? coach.frames.map((f) => f.caption + ':' + f.tilt) : coach.reason})`);
  ok(frameWords(coach, 'es').join(' | ') === 'Antes. En el platillo izquierdo: 3x, 5x, 4. En el platillo derecho: 20. Los platillos están nivelados. | Después: un solo platillo. En el platillo izquierdo: 2x, 4. En el platillo derecho: 20. El platillo izquierdo subió: perdió peso. | Después: el mismo platillo. En el platillo izquierdo: 3x, 5x, 4. En el platillo derecho: 20. Los platillos están nivelados. Juntos en un anillo: 3x, 5x.',
    'the coach box scene in Spanish: ' + frameWords(coach, 'es').join(' | '));
  [same, both, both2, one, one2, coach].forEach((sc) => {
    ok(JSON.stringify(JSON.parse(JSON.stringify(sc))) === JSON.stringify(sc), 'contrast: the scene is plain data');
    ok(sc.text.every((t) => V.textKeys.includes(t.key) && T.en[t.key] && T.es[t.key]), 'contrast: every text key is listed and in both languages (' + sc.text.map((t) => t.key) + ')');
    ok(!/solution|answer|"set"|points/.test(JSON.stringify(sc)), 'contrast: no solution in the data');
    ok(sc.frames.every((f) => f.width >= 160 && f.height > 40 && f.height < 300) && sc.width <= 520 && sc.height < 600, `contrast: a sensible size (${sc.width} × ${sc.height})`);
  });
  // 2. refusals, each with a reason as data
  [[{ mode: 'same-pan', line: '6x − 5 = 4x + 7' }, 'negative'], [{ mode: 'both-pans', line: '2x + 10 = 4' }, 'solution'], [{ mode: 'same-pan', line: '3x + 5x + 4' }, 'shape'],
    [{ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '8x + 4 = 16' }, 'both-changed'], [{ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '3x + 5x + 4 = 20' }, 'no-change'],
    [{ mode: 'one-pan', line: 'x + 3 = 5', after: 'x + 3 + 2 = 5' }, 'gained'], [{ mode: 'one-pan', line: 'x + 3 = 5', after: 'x + 9 = 5' }, 'gained'], [{ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '3x + 5x + 4 = 21' }, 'gained'], [{ mode: 'same-pan', line: '4x + 10 = 2x + 16' }, 'no-likes'], [{ mode: 'both-pans', line: '3x = 12' }, 'shape'],
    [{ mode: 'same-pan', line: '2(x + 1) + 3 = 9' }, 'shape'], [{ mode: 'same-pan', line: 'x + x = 0' }, 'negative'], [{ mode: 'same-pan', line: '2x + 3x = 5x' }, 'solution'], [{ mode: 'same-pan', line: 'x + 1 < 3 + x' }, 'shape'],
    [{ mode: 'sideways', line: '3x + 5x + 4 = 20' }, 'shape'], [{ mode: 'one-pan', line: '3x + 5x + 4 = 20' }, 'shape'], [{ mode: 'one-pan', line: '3x + 5x + 4 = 20', after: '2x − 4 = 20' }, 'negative'],
    [{ mode: 'same-pan', line: 'a + b + c + d + e + f + g + h + a = 1' }, 'shape'], [{ mode: 'same-pan', line: 'x + x + x + x + x + x + x + x + x = 18' }, 'too-many']].forEach(([vis, why]) => {
    const sc = sceneOf(vis);
    ok(!sc.ok && sc.reason === why && sc.text && T.en[sc.text[0].key] && T.es[sc.text[0].key], `contrast ${JSON.stringify(vis)}: refused with "${why}" (${sc.ok ? 'drew it' : sc.reason}; words: ${sc.text && sc.text[0].key})`);
  });
  ok(sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 100 }).reason === 'too-narrow', 'contrast: too narrow is refused');
  // 3. the leak scan, English and Spanish: every word, label, caption and text alternative through the guard against
  // the student's problem; never a kind's total, the solution or the next line of the recommended move
  [[DULCE, [same, both2, one, coach], '8x + 4 = 20'], [BOTH, [both, one2], '2x + 10 = 16']].forEach(([prob, scenes, nextLine]) => {
    const P = S.analyzeProblem(prob), pl = ST.plan(P, null, {}), answers = String(P.answerText).split(/\s+or\s+/).map(noSpace);
    const totals = [];
    S.terms(P.body).sides.forEach((s) => s.likes.forEach((lk) => { if (lk.termIds.length > 1) totals.push(S.fmtNum ? String(lk.total.n) + (lk.like === '1' ? '' : lk.like) : ''); }));
    ok(pl.ok && noSpace(nextLine).length > 3, `${prob}: the recommended move is ${pl.move}`);
    scenes.forEach((sc) => {
      ['en', 'es'].forEach((lang) => {
        const all = leakWords(sc, lang), guard = guardWords(sc, lang), doc = V.draw(sc, fakeDoc(), say(lang)), aria = [];
        walk(doc, (e) => { if (e.attrs['aria-label']) aria.push(e.attrs['aria-label']); if (e.tagName === 'text') aria.push(e.text); });
        guard.forEach((w) => { leakChecks++; const leak = S.leakCheck(w, P); ok(!leak, `contrast ${sc.mode} (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); });
        const everything = all.concat(aria).join(' ');
        totals.forEach((tot) => ok(!new RegExp('(^|[^0-9a-z])' + esc(tot) + '($|[^0-9a-z])', 'i').test(everything), `contrast ${sc.mode} (${lang}): the kind total ${tot} appears: ${everything}`));
        ok(!answers.some((a) => everything.split(/[,.:;|]\s*/).map(noSpace).includes(a)), `contrast ${sc.mode} (${lang}): the solution appears: ${everything}`);
        ok(!all.concat(aria).some((w) => holdsLine(w, noSpace(nextLine))), `contrast ${sc.mode} (${lang}): the next line ${nextLine} appears: ${everything}`);
        sc.labels.forEach((l) => ok(!answers.includes(noSpace(l)) && noSpace(l) !== noSpace(nextLine), `contrast ${sc.mode}: the label ${l} is the answer or the next line`));
      });
    });
  });
  ok(!/8x/.test(leakWords(coach, 'en').concat(leakWords(coach, 'es')).join(' ')), 'the coach box scene never says 8x');
  // 4. the tip direction comes from the written terms alone (the solutions would point the other way)
  ok(JSON.stringify(V.contrastChanged('3x + 5x + 4 = 20', '2x + 4 = 20')) === '{"left":true,"right":false}' && JSON.stringify(V.contrastChanged('4x + 10 = 2x + 16', '4x + 10 = 16')) === '{"left":false,"right":true}' &&
    JSON.stringify(V.contrastChanged('4x + 10 = 2x + 16', '2x + 10 = 16')) === '{"left":true,"right":true}' && V.contrastChanged('3x + 5x + 4', '2x + 4') === null, 'contrastChanged: which pans changed, by the terms');
  // 3x + 5x + 4 = 20 solves to 2 and 2x + 4 = 20 to 8 (bigger), yet the left pan went up; 4x + 10 = 2x + 16 solves to 3 and
  // 4x + 10 = 16 to 1.5 (smaller), and the right pan went up: the direction is the changed pan's, not the solution's
  ok(one.frames[1].tilt === 1 && one2.frames[1].tilt === -1, 'the tip follows the pan that changed, whichever way the solutions move');
  {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'visuals.js'), 'utf8');
    const fn = src.slice(src.indexOf('function contrastChanged('), src.indexOf('function copyItems('));
    ok(fn.length > 50 && !/analyzeProblem|check\(|set\.|points|solve/i.test(fn), 'contrastChanged reads S.terms only, never a solution');
  }
  // 5. draw() with the stand-in DOM: one outer group, a role img frame per step with its own words, captions hidden
  // from the reader (its words begin with them), the ring and the crossed chips as shapes, nothing but SVG
  const drawn2 = V.draw(coach, fakeDoc(), say('en'));
  const frames = []; walk(drawn2, (e) => { if (e.tagName === 'svg' && e !== drawn2) frames.push(e); });
  ok(drawn2.tagName === 'svg' && drawn2.attrs.role === 'group' && drawn2.attrs['aria-label'] === 'A balance scale, before and after.' && drawn2.attrs['data-model'] === 'contrast' && drawn2.attrs['data-mode'] === 'one-pan', 'draw: the outer SVG is a labelled group');
  ok(frames.length === 3 && frames.every((f, i) => f.attrs.role === 'img' && f.attrs['aria-label'] === V.words(coach.frames[i], say('en')) && f.attrs['data-tilt'] === String(coach.frames[i].tilt)), `draw: three role img frames with their own words (${frames.map((f) => f.attrs.role + ':' + f.attrs['data-tilt'])})`);
  const caps = drawn2.children.filter((c) => c.tagName === 'text');
  ok(caps.length === 3 && caps.map((c) => c.text).join('|') === 'Before|After: one pan only|After: same pan' && caps.every((c) => c.attrs['aria-hidden'] === 'true'), `draw: the captions are text, hidden from the reader (${caps.map((c) => c.text)})`);
  ok(count(drawn2, (e) => hasClass(e, 'vz-ring')) === 1 && count(frames[2], (e) => hasClass(e, 'vz-ring')) === 1 && count(frames[2], (e) => hasClass(e, 'vz-chip--ring')) === 2, 'draw: one ring around the two ringed chips, in the same-pan frame only');
  const drawnBoth = V.draw(both, fakeDoc(), say('en'));
  ok(count(drawnBoth, (e) => hasClass(e, 'vz-chip--gone')) === 2 && count(drawnBoth, (e) => hasClass(e, 'vz-chip__cross')) === 2 && count(drawnBoth, (e) => e.tagName === 'svg') === 3, 'draw (both pans): the removed chip is crossed out on each pan');
  const texts2 = []; walk(drawn2, (e) => { if (e.tagName === 'text' && !caps.includes(e)) texts2.push(e.text); });
  ok(texts2.every((tx) => coach.labels.includes(tx)), `draw: every drawn text is a listed label (${texts2})`);
  ok(V.texts(coach, say('en')).filter((w) => w === '3x').length === 2 && V.texts(coach, say('en')).filter((w) => w === '20').length === 3, 'texts(): the chips of every frame are in the list the guard reads');
  // 6. the config: the switches live in src/pictures-config.js, and overrides work
  const CC = PC.visuals.contrast;
  ok(CC && CC.autoShowPerVisit === 2 && CC.positiveOnly === true && CC.minFrame > 0 && CC.gap >= 0 && CC.examples['lin-combine-first'] === DULCE && CC.examples['lin-vars-both-sides'] === BOTH && JSON.stringify(PC.visuals.byMistake['inverse-inside-side']) === '["contrast"]',
    'the contrast switches are in src/pictures-config.js, and inverse-inside-side maps to it');
  ok(sceneOf({ mode: 'same-pan', line: '6x − 5 = 4x + 7' }).reason === 'negative' && sceneOf({ mode: 'same-pan', line: '6x − 5x + 1 = 4' }, { width: 520, config: { visuals: { contrast: { positiveOnly: false } } } }).ok, 'config: positiveOnly off lets a minus through');
  ok(sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 324 }).cols === 1 && sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 520 }).cols === 2 &&
    sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 520, config: { visuals: { contrast: { minFrame: 600 } } } }).cols === 1 && sceneOf({ mode: 'same-pan', line: '3x + 5x + 4 = 20' }, { width: 340, config: { visuals: { contrast: { minFrame: 150 } } } }).cols === 2,
    'config: the frames sit side by side when the width allows minFrame, else stacked');
  // the node panels' examples draw in both modes and pass the guard against their own problem (the page's vzSafe)
  Object.keys(CC.examples).forEach((id) => {
    const P = S.analyzeProblem(CC.examples[id]);
    // (the both-sides example has no like terms on one pan, so its panel shows the both-pans mode alone)
    const modes = ['same-pan', 'both-pans'].filter((mode) => {
      const sc = sceneOf({ mode, line: P.body }, { width: 324 });
      if (sc.ok) ['en', 'es'].forEach((lang) => guardWords(sc, lang).forEach((w) => { const leak = S.leakCheck(w, P); ok(!leak, `${id} ${mode} (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); }));
      return sc.ok;
    });
    ok(modes.includes('both-pans') && (id !== 'lin-combine-first' || modes.includes('same-pan')), `${id}: the example draws (${modes})`);
  });
  // 7. "What's next?" level 3: the contrast for combining or undoing on a plain equation, the balance when it refuses
  const v1 = ST.visual(ST.plan(S.analyzeProblem(DULCE), null, {})), v2 = ST.visual(ST.plan(S.analyzeProblem(BOTH), null, {})), v3 = ST.visual(ST.plan(S.analyzeProblem('Solve 2x + 10 = 4'), null, {}));
  ok(v1 && v1.model === 'contrast' && v1.mode === 'same-pan' && v1.fallback === 'balance' && v2 && v2.model === 'contrast' && v2.mode === 'both-pans' && v2.fallback === 'balance', `level 3: contrast same-pan for combining, both-pans for undoing (${JSON.stringify([v1, v2])})`);
  ok(ST.visual(ST.plan(S.analyzeProblem('Simplify 3x + 5x + 4'), null, {})).model === 'termGroups' && ST.visual(ST.plan(S.analyzeProblem('Solve x + 1 < 3'), null, {})).model === 'balance', 'level 3: an expression keeps term groups, an inequality the balance');
  const fb = V.scene({ model: v3.model, mode: v3.mode, line: v3.line, focus: v3.focus }, { width: 324 });
  ok(v3 && v3.model === 'contrast' && !fb.ok && fb.reason === 'solution' && V.scene({ model: v3.fallback, line: v3.line, focus: v3.focus }, { width: 324 }).ok, 'level 3 on 2x + 10 = 4: the contrast refuses (its solution is not positive) and the balance fallback draws');
  // every level-3 pick of the bank with the page's rule (the pick, then its fallback), through the guard in both languages
  let picks = 0, viaContrast = 0, viaFallback = 0;
  D.problems.forEach((p) => {
    const text = p.target || p.text, word = !!p.story, P = S.analyzeProblem(text);
    if (!P.ok) return;
    const sol = p.solution;
    for (let i = 0; i <= sol.length; i++) {
      const pl = ST.plan(P, i ? sol[i - 1] : null, { word, lines: sol.slice(0, i) });
      if (!pl.ok) continue;
      const vis = ST.visual(pl);
      if (!vis || vis.model !== 'contrast') continue;
      picks++;
      let sc = V.scene({ model: 'contrast', mode: vis.mode, line: vis.line, focus: vis.focus, problem: P }, {});
      if (sc.ok) viaContrast++; else { sc = V.scene({ model: vis.fallback, line: vis.line, focus: vis.focus, problem: P }, {}); if (sc.ok) viaFallback++; }
      if (!sc.ok) continue;
      const next = i < sol.length ? noSpace(sol[i]) : null, answers = P.answerText ? String(P.answerText).split(/\s+or\s+/).map(noSpace) : [];
      sc.labels.forEach((l) => ok(!answers.some((a) => a && a === noSpace(l)) && !(next && next.length > 3 && noSpace(l) === next), `${p.id} level 3 ${sc.model}: the label "${l}" is the answer or the next line`));
      ['en', 'es'].forEach((lang) => {
        guardWords(sc, lang).forEach((w) => { leakChecks++; const leak = S.leakCheck(w, P, word ? { model: p.target } : undefined); ok(!leak, `${p.id} level 3 ${sc.model} "${vis.line}" (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); });
        leakWords(sc, lang).forEach((w) => ok(!(next && holdsLine(w, next) && !holdsLine(vis.line, next)), `${p.id} level 3 ${sc.model} (${lang}): "${w}" holds the next line`));
      });
    }
  });
  ok(picks > 50 && viaContrast > 10 && viaFallback > 10, `level 3 over the bank: ${picks} contrast picks, ${viaContrast} drawn as the contrast, ${viaFallback} as the balance fallback`);
  console.log(`  contrast: ${picks} level-3 picks over the bank, ${viaContrast} drawn as the contrast, ${viaFallback} as the balance fallback`);
}

// ---------------------------------------------------------------------------- data plots (Part 4, item 13)
// Every bank problem that names a plot: the scene before the work is done never marks an answer (a box plot or a
// histogram whose shape would show the value asked waits, a dot plot stands in), every word and label goes through the
// leak guard in both languages, a scatter plot has no line of fit and no r, and after the work is done the named plot
// draws. Plain data, drawn with the stand-in DOM.
let dataPlots = 0;
const walkShapes = (list) => (list || []).reduce((out, x) => out.concat([x], walkShapes(x.shapes)), []);
{
  const shows = { histogram: ['count'], box: ['min', 'q1', 'median', 'q3', 'max', 'iqr', 'range'] };
  const seen = {};
  D.problems.forEach((p) => {
    const text = p.target || p.text, P = S.analyzeProblem(text);
    if (!P.ok || P.kind !== 'data' || !P.data.plot) return;
    dataPlots++; seen[P.data.plot] = (seen[P.data.plot] || 0) + 1;
    const sc = V.dataScene(P, {});
    if (!ok(sc && sc.ok, `${p.id}: the ${P.data.plot} plot draws (${sc && sc.reason})`)) return;
    const waits = (shows[P.data.plot] || []).some((a) => P.data.asks.includes(a));
    ok(waits ? sc.later === P.data.plot && sc.model === 'dataPlot' : !sc.later, `${p.id}: the ${P.data.plot} plot ${waits ? 'waits (a dot plot stands in)' : 'draws at once'} (${sc.model}, later ${sc.later})`);
    ok(!walkShapes(sc.shapes).some((x) => x.cls === 'vz-line' || x.cls === 'vz-curve'), `${p.id}: no line of fit or curve in the plot`);
    ['en', 'es'].forEach((lang) => {
      guardWords(sc, lang).forEach((w) => { leakChecks++; const leak = S.leakCheck(w, P, p.story ? { model: p.target } : undefined); ok(!leak, `${p.id} ${sc.model} (${lang}): "${w}" gives away ${leak && (leak.form || leak.value)}`); });
      if (P.data.plot === 'scatter') ok(!leakWords(sc, lang).some((w) => /\br\b|positive|negative|positiva|negativa|strong|weak|fuerte|d[eé]bil/i.test(w)), `${p.id} (${lang}): the scatter plot's words name no r, direction or strength`);
      ok(sc.text.every((t) => V.textKeys.includes(t.key) && T.en[t.key] && T.es[t.key]) && !!T.en[sc.caption] && !!T.es[sc.caption], `${p.id}: every text key and the caption in both languages`);
    });
    const svg = V.draw(sc, fakeDoc(), say('en'));
    ok(svg && svg.getAttribute('role') === 'img' && (svg.getAttribute('aria-label') || '').length > 10, `${p.id}: drawn as an <svg role="img"> with its words as the label`);
    const after = V.dataScene(P, { done: true });
    ok(after && after.ok && !after.later && after.model === { dot: 'dataPlot', histogram: 'histogram', box: 'boxPlot', scatter: 'scatter' }[P.data.plot], `${p.id}: once the work is done the ${P.data.plot} plot itself draws (${after && after.model})`);
  });
  ok(['dot', 'histogram', 'box', 'scatter'].every((k) => seen[k] > 0), `the bank names every plot (${JSON.stringify(seen)})`);
  // a problem that names no plot gets none; a narrow panel and a list over the limit are refused with a reason
  ok(V.dataScene(S.analyzeProblem('Find the median of 3, 8, 5, 10, 2.'), {}) === null, 'a data problem that names no plot: no scene');
  const narrow = V.dataScene(S.analyzeProblem('Make a dot plot of 2, 3, 3, 5, 6. Find the mode.'), { width: 100 });
  ok(narrow && !narrow.ok && narrow.reason === 'too-narrow', 'a panel too narrow for the plot is refused with a reason');
  const box = V.dataScene(S.analyzeProblem('Make a box plot of 4, 7, 9, 12, 15, 18, 21, 24, 30. Find the mean.'), {});
  ok(box && box.ok && box.model === 'boxPlot' && !box.later, 'a box plot whose box shows no asked value (the mean) draws at once');
  ok(PC.visuals.dataPlots && PC.visuals.dataPlots.maxValues > 0 && PC.visuals.dataPlots.histogram.maxBins > 0, 'the data plots\' limits are in src/pictures-config.js');
}

fails.slice(0, 60).forEach((f) => console.log('FAIL visuals: ' + f));
console.log(`  data plots (Part 4, item 13): ${dataPlots} bank problems that name a plot, each through the leak guard in both languages`);
console.log(`Visual hints: 7 renderers, ${drawn} bank lines drawn (${Object.keys(byModel).map((k) => k + ' ' + byModel[k]).join(', ')}), ${planPics} of ${planned} "What's next?" level-3 picks drawn, ${leakChecks} words through the leak guard in English and Spanish; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
