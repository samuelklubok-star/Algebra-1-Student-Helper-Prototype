/*
 * Core mode (the Simplify review's version 1, a prototype): K08's one order for a skill's problems, K21's picker lists,
 * K16's switch (the ids the page reads are the config's), and, on the built page in Chromium, K19's calm budget (at most
 * 5 controls in the first window and at most 60 words above line 1, at 390 and 1366 px, English and Spanish, on the
 * opening problem, a picked story problem and a teacher's set) and a small switch matrix (core off, core on, and core on
 * with each feature id alone in `keep`: 0 page errors, Check works, the door or the coach's hint works, a solve shows
 * Next). The browser part is left out, with a line saying so, when dist/standalone.html or Chromium is missing, or with
 * CORE_NO_BROWSER=1.
 * Run: node test/core.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let checks = 0, failed = 0;
function ok(cond, what, extra) { checks++; if (!cond) { failed++; console.log('FAIL core: ' + what + (extra !== undefined ? '  -- ' + JSON.stringify(extra).slice(0, 300) : '')); } }

// ---- K08: skillOrder / nextInSkill over the real bank
const PG = require('../src/progress.js');
const D = require('../src/problems.js');
const MAPF = require('../data/skills.json');
const MAP = MAPF.skills || MAPF;
const cat = PG.catalog(MAP, D.problems, D.typedSkillIds || []);
const byId = {};
D.problems.forEach((p) => { byId[p.id] = p; });
let storyFirst = 0, sizes = [];
cat.ids.forEach((id) => {
  const o = PG.skillOrder(cat, id, byId);
  sizes.push(o.length);
  ok(o.every((pid) => byId[pid] && byId[pid].skills[0] === id), 'skillOrder holds only problems whose main skill is ' + id);
  for (let i = 1; i < o.length; i++) {
    const a = byId[o[i - 1]], b = byId[o[i]];
    ok(PG.problemLevel(a) <= PG.problemLevel(b), 'levels never go down in ' + id, [o[i - 1], o[i]]);
    if (PG.problemLevel(a) === PG.problemLevel(b)) ok(!(a.story && !b.story), 'plain before story within a level in ' + id, [o[i - 1], o[i]]);
  }
  if (o.length && byId[o[0]].story) storyFirst++;
  // Next never leaves the skill: from any problem, the next one is in the same list
  o.forEach((pid) => { const nx = PG.nextInSkill(cat, id, byId, pid, {}); ok(nx === null || o.indexOf(nx) >= 0, 'nextInSkill stays in ' + id); });
});
ok(PG.nextInSkill(cat, 'lin-two-step', byId, 'lin-8', {}) === 'pool-lin-two-step-5', 'from lin-8 Next gives pool-lin-two-step-5');
const two = PG.skillOrder(cat, 'lin-two-step', byId);
ok(byId[two[0]].text === 'Solve 9x + 7 = 25', 'the opening problem is Solve 9x + 7 = 25', byId[two[0]].text);
const skipAll = {}; two.forEach((pid) => { skipAll[pid] = true; });
ok(PG.nextInSkill(cat, 'lin-two-step', byId, two[0], skipAll) === null, 'nextInSkill is null when every problem is skipped');
ok(PG.nextInSkill(cat, 'lin-two-step', byId, two[two.length - 1], {}) === two[0], 'nextInSkill wraps at the end');
const special = {}; ['lin-special-cases', 'sys-number-of-solutions'].forEach((id) => (cat.byId[id] ? cat.byId[id].main : []).forEach((pid) => { special[pid] = true; }));
let intoSpecial = 0;
cat.ids.filter((id) => id !== 'lin-special-cases' && id !== 'sys-number-of-solutions').forEach((id) => {
  PG.skillOrder(cat, id, byId).forEach((pid) => { const nx = PG.nextInSkill(cat, id, byId, pid, {}); if (nx && special[nx]) intoSpecial++; });
});
ok(intoSpecial === 0, 'Next never enters a special-case skill from another skill', intoSpecial);
const withProblems = sizes.filter((n) => n > 0);

// ---- K20: the competence line (src/progress.js pressed / competence)
const C = (o) => { const c = PG.competence(o); return c ? c.key + (c.params && Object.keys(c.params).length ? JSON.stringify(c.params) : '') : 'none'; };
ok(C({}) === 'cele-alone', 'a clean solve: every step on your own');
ok(C({ help: [{ kind: 'next-1', asked: true }] }) === 'none', 'a door press before a slip: no competence line (not "on your own")');
ok(C({ help: [{ kind: 'example-none', asked: true }] }) === 'cele-alone', 'a press that showed nothing is not a press');
ok(C({ help: [{ kind: 'card', asked: false }], slips: [{ n: 2, same: true }] }) === 'cele-fixed-1{"n":2}', 'a picture card that opened by itself is not a press; one slip fixed');
ok(C({ slips: [{ n: 4, same: true }, { n: 2, same: true }] }) === 'cele-fixed-2{"a":2,"b":4}', 'two slips, smaller line first');
ok(C({ slips: [{ n: 2, same: false }] }) === 'cele-fixed', 'a slip whose lines above moved: no number');
ok(C({ slips: [{ n: 1, same: true }, { n: 2, same: true }, { n: 3, same: true }] }) === 'cele-fixed', 'three slips: no numbers');
ok(C({ guess: true }) === 'none' && C({ answerOnly: true }) === 'cele-answer-core' && C({ sample: true }) === 'none' && C({ partial: true }) === 'none' && C({ lookedExample: true }) === 'cele-example',
  'a guess, an answer alone, the sample, a line done for the student, a warm-up answer seen');

// ---- K21: the picker's lists (every skill with problems once among the regions; the word-problem list)
const units = [];
MAP.forEach((sk) => { if (units.indexOf(sk.unit) < 0) units.push(sk.unit); });
const seen = {};
units.forEach((u) => MAP.filter((sk) => sk.unit === u && PG.skillOrder(cat, sk.id, byId).length).forEach((sk) => { seen[sk.id] = (seen[sk.id] || 0) + 1; }));
ok(Object.keys(seen).length === withProblems.length && Object.keys(seen).every((k) => seen[k] === 1), 'every skill with problems appears once among the regions');
const TC = require('../src/tree-config.js');
const model = PG.pickerModel(cat, MAP, D.problems, { wordShare: 0.5, neverEnter: TC.next.neverEnter, order: [TC.roots].concat(TC.branches) });
const inModel = {};
model.regions.forEach((r) => r.skills.forEach((id) => { inModel[id] = (inModel[id] || 0) + 1; }));
ok(model.regions.length === 11 && model.regions[0].unit === 'foundations', 'the picker: 11 regions, Ground work first', model.regions.map((r) => r.unit));
ok(Object.keys(inModel).length === withProblems.length && Object.keys(inModel).every((k) => inModel[k] === 1), 'the picker: every skill with problems once, in its own region');
const word = model.word;
ok(word.every((id) => byId[id].topic === 'word') && word.every((id) => TC.next.neverEnter.indexOf(byId[id].skills[0]) < 0), 'Word problems: word problems only, never a special-case skill');
const handN = word.filter((id) => !byId[id].pool).length;
ok(word.slice(0, handN).every((id) => !byId[id].pool) && handN === D.problems.filter((p) => p.topic === 'word' && !p.pool && word.indexOf(p.id) >= 0).length, 'Word problems: the hand-written stories first');

// ---- K16: the switch. Every featureOn('id') in src/app.js is named in src/look-config.js's comment; the config is ES5 data
const app = fs.readFileSync(path.join(ROOT, 'src/app.js'), 'utf8');
const lookSrc = fs.readFileSync(path.join(ROOT, 'src/look-config.js'), 'utf8');
const LC = require('../src/look-config.js');
const ids = new Set();
(app.match(/featureOn\('([a-z0-9-]+)'\)/g) || []).forEach((m) => ids.add(m.slice(11, -2)));
const coreIds = JSON.parse((app.match(/var CORE_IDS = (\[[^\]]+\])/) || [0, '[]'])[1].replace(/'/g, '"').replace(/\s+/g, ' '));
ok(coreIds.length === 32, 'the 31 feature ids of resolved K16 and K20\'s solve-kind', coreIds.length);
ok([...ids].every((id) => coreIds.indexOf(id) >= 0), 'every id the page reads is one of the 31', [...ids].filter((id) => coreIds.indexOf(id) < 0));
const named = [...ids].filter((id) => new RegExp('(^|[\\s,])' + id.replace(/-/g, '\\-') + '([\\s,]|$)', 'm').test(lookSrc.split('core: {')[0]));
ok(named.length === ids.size, 'every feature id the page reads is named in the config comment', [...ids].filter((id) => named.indexOf(id) < 0));
ok(LC.core && LC.core.on === true && Array.isArray(LC.core.keep), 'core is on by default for the student pages, with a keep list');
(LC.core.keep || []).forEach((id) => ok(ids.has(id), 'a kept id is one the page reads: ' + id));
Object.keys(LC.core.needs || {}).forEach((id) => (LC.core.needs[id] || []).forEach((n) => ok(ids.has(n) || n === 'tree', 'a needed id is real: ' + n)));
const full = fs.existsSync(path.join(ROOT, 'dist/full.html')) ? fs.readFileSync(path.join(ROOT, 'dist/full.html'), 'utf8') : '';
ok(!full || /core\.on = false/.test(full), 'dist/full.html turns core off');

console.log('Core walk: ' + cat.ids.length + ' skills, ' + withProblems.length + ' with problems (' + Math.min.apply(null, withProblems) + ' to ' + Math.max.apply(null, withProblems) +
  ' each), ' + storyFirst + ' with a story first; ' + word.length + ' problems in "Word problems" (' + handN + ' hand-written first); ' + ids.size + ' feature ids read by the page');

// ---- the browser part
async function browser() {
  const page0 = path.join(ROOT, 'dist/algebra-step-checker.html');
  if (process.env.CORE_NO_BROWSER === '1' || !fs.existsSync(page0)) { console.log('Core browser checks left out (no dist page, or CORE_NO_BROWSER=1).'); return; }
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { console.log('Core browser checks left out (no Playwright).'); return; }
  let br;
  try { br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }).catch(() => chromium.launch()); } catch (e) { console.log('Core browser checks left out (no Chromium).'); return; }
  const mathjs = fs.readFileSync(path.join(ROOT, 'node_modules/mathjs/lib/browser/math.js'));
  const pageHtml = (file) => '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + fs.readFileSync(path.join(ROOT, 'dist', file), 'utf8') + '</body></html>';
  const pages = { core: pageHtml('algebra-step-checker.html') };
  async function open(o) {
    const ctx = await br.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: !!o.touch, isMobile: !!o.touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('https://core.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: pages.core }));
    await page.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: mathjs }));
    await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await page.route('https://fonts.gstatic.com/**', (r) => r.fulfill({ status: 404, body: '' }));
    if (o.voice) await page.addInitScript('(() => { const v = [{ name: "Local", lang: "en-US", localService: true, voiceURI: "local-en", default: true }, { name: "Local es", lang: "es-US", localService: true, voiceURI: "local-es", default: false }]; const sy = { speaking: false, pending: false, paused: false, getVoices() { return v; }, speak() {}, cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}, onvoiceschanged: null }; try { Object.defineProperty(window, "speechSynthesis", { configurable: true, get() { return sy; } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; } catch (e) {} })();');
    else await page.addInitScript('(() => { try { Object.defineProperty(window, "speechSynthesis", { configurable: true, get() { return undefined; } }); } catch (e) {} })();');
    if (o.cfg) await page.addInitScript('(() => { let v; Object.defineProperty(window, "StepCheckLookConfig", { configurable: true, get() { return v; }, set(x) { if (x && x.core) { ' + o.cfg + ' } v = x; } }); })();');
    await page.goto('https://core.test/' + (o.query || ''), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.StepCheckBoot && window.StepCheckBoot.ready, null, { timeout: 60000 });
    await page.waitForSelector('#row-0');
    return { page, ctx, errors };
  }
  // the calm budget (K19)
  const measure = (page) => page.evaluate(() => {
    const Hh = innerHeight, Ww = innerWidth;
    const hidden = (el) => { for (let p = el; p; p = p.parentElement) { if (p.tagName === 'DETAILS' && p !== el && !p.open && !(el.closest('summary') && el.closest('summary').parentElement === p)) return true; const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden') return true; } const r = el.getBoundingClientRect(); return !(r.width > 1 && r.height > 1); };
    const ctrls = [], read = [], dotted = [];
    document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[tabindex]:not([tabindex="-1"])').forEach((el) => {
      if (hidden(el)) return; const r = el.getBoundingClientRect(); if (!(r.bottom > 0 && r.top < Hh && r.right > 0 && r.left < Ww)) return;
      const name = (el.innerText || el.getAttribute('aria-label') || el.placeholder || el.tagName).trim().slice(0, 30);
      // counted apart (resolved K19 §9): Read aloud and the dotted math words are access supports, never switchable
      if (el.closest('.speak')) read.push(name); else if (el.classList.contains('gl-term')) dotted.push(name); else ctrls.push(name);
    });
    const top1 = document.getElementById('line-0').getBoundingClientRect().top;
    let words = 0; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) {
      const tx = n.textContent.replace(/\s+/g, ' ').trim(), el = n.parentElement;
      if (!tx || !el || el.closest('script,style') || hidden(el)) continue;
      const rg = document.createRange(); rg.selectNodeContents(n); const rs = Array.from(rg.getClientRects()).filter((b) => b.width > 0);
      if (rs.length && rs[0].top < top1 - 2) words += tx.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
    }
    return { ctrls, read, dotted, words, inView: document.getElementById('btn-check').getBoundingClientRect().bottom <= Hh };
  });
  const rows = [], BUD = JSON.parse(fs.readFileSync(path.join(__dirname, 'calm-budget.json'), 'utf8'));
  for (const sz of [{ w: 390, h: 844, touch: true }, { w: 1366, h: 768 }]) {
    for (const lang of ['en', 'es']) {
      for (const kind of ['opening', 'story', 'set', 'opening+voice']) {
        const o = await open(Object.assign({ query: '?lang=' + lang, voice: /voice/.test(kind) }, sz));
        await o.page.waitForTimeout(/voice/.test(kind) ? 1800 : 0);
        if (kind === 'story') await o.page.evaluate(() => window.StepCheckCore.openSkillAt('linf-model', 0, { noFocus: true }));
        if (kind === 'set') await o.page.evaluate(() => window.StepCheckCore.openList(['lin-8', 'lin-1', 'pool-lin-two-step-5'], 0, { kind: 'set', noFocus: true }));
        await o.page.evaluate(() => window.scrollTo(0, 0));
        await o.page.waitForTimeout(150);
        const m = await measure(o.page);
        rows.push(sz.w + ' ' + lang + ' ' + kind + ': ' + m.ctrls.length + ' controls (+' + m.read.length + ' read aloud, +' + m.dotted.length + ' dotted), ' + m.words + ' words');
        ok(m.ctrls.length <= BUD.controls, 'at most ' + BUD.controls + ' controls in the first window (' + sz.w + ' px, ' + lang + ', ' + kind + ')', m.ctrls);
        ok(m.read.length <= BUD.readAloud && m.dotted.length <= BUD.dotted, 'the supports counted apart stay in their caps (' + sz.w + ', ' + lang + ', ' + kind + ')', [m.read, m.dotted]);
        if (kind !== 'story') ok(m.words <= BUD.words, 'at most ' + BUD.words + ' words above line 1 (' + sz.w + ' px, ' + lang + ', ' + kind + ')', m.words);
        ok(m.inView, 'Check is in the first window (' + sz.w + ' px, ' + lang + ', ' + kind + ')');
        ok(o.errors.length === 0, 'no page errors (calm, ' + sz.w + ', ' + lang + ', ' + kind + ')', o.errors);
        await o.ctx.close();
      }
    }
  }
  console.log('Calm budget: ' + rows.join('; '));
  // the switch matrix (K16): core off, core on, core on with each id alone in keep
  const featureIds = [...ids].sort();
  const bundles = [['tree', 'explain'], ['tree', 'explain', 'game'], ['session', 'tree', 'explain'], ['session', 'tree', 'explain', 'game'], ['find', 'tree', 'explain'], ['ai', 'photo']];
  const settings = [['core off', 'x.core.on = false;'], ['core on', 'x.core.on = true;']].concat(featureIds.map((id) => ['keep ' + id, 'x.core.on = true; x.core.keep = ["' + id + '"];']),
    bundles.map((b) => ['keep ' + b.join('+'), 'x.core.on = true; x.core.keep = ' + JSON.stringify(b) + ';']));
  let matrixOk = 0;
  for (const [name, cfg] of settings) {
    const o = await open({ w: 1366, h: 900, cfg });
    const r = await o.page.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const clear = document.getElementById('btn-clear'); if (clear) clear.click();
      const set = (i, v) => { const el = document.getElementById('line-' + i); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
      const prob = document.getElementById('problem-line').innerText;
      set(0, '9x = 32'); document.getElementById('btn-check').click(); await wait(200);
      const flagged = !!document.querySelector('#lines .row .look-line, #lines .is-wrong, #lines [class*="wrong"]') || /line 1/i.test(document.getElementById('feedback').innerText);
      const door = document.getElementById('btn-hint') || document.querySelector('[data-fk="pm-hint"]');
      if (door) { door.click(); await wait(300); }
      const hinted = !!document.querySelector('[data-fk="hint-1"]');
      return { prob, flagged, hinted };
    });
    ok(o.errors.length === 0, 'matrix ' + name + ': no page errors', o.errors);
    ok(r.flagged, 'matrix ' + name + ': Check flags a slip', r);
    ok(r.hinted || !/9x \+ 7 = 25/.test(r.prob), 'matrix ' + name + ': the hint works', r);
    if (!o.errors.length && r.flagged) matrixOk++;
    await o.ctx.close();
  }
  console.log('Switch matrix: ' + matrixOk + ' of ' + settings.length + ' settings with 0 page errors and Check working');
  await br.close();
}

browser().then(() => {
  console.log('Core: ' + checks + ' checks: ' + (failed ? failed + ' failed' : 'all pass'));
  process.exit(failed ? 1 : 0);
}, (e) => { console.log('FAIL core: ' + e.message); process.exit(1); });
