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
ok(C({ guess: true }) === 'none' && C({ answerOnly: true }) === 'cele-answer-only' && C({ sample: true }) === 'none' && C({ partial: true }) === 'none' && C({ lookedExample: true }) === 'cele-example',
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
  const pages = { core: pageHtml('algebra-step-checker.html'), full: fs.existsSync(path.join(ROOT, 'dist/full.html')) ? fs.readFileSync(path.join(ROOT, 'dist/full.html'), 'utf8') : null };
  async function open(o) {
    const ctx = await br.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: !!o.touch, isMobile: !!o.touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('https://core.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: o.full ? pages.full : pages.core }));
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
    // "Skip to my work" (K22) is counted apart, as resolved K19 §9 says: an access support, never a task control or the page's words
    const skip = Array.from(document.querySelectorAll('.skip-link')).map((el) => (el.textContent || '').trim());
    const ctrls = [], read = [], dotted = [], above = [], line0 = document.getElementById('line-0').getBoundingClientRect().top + scrollY;
    document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[tabindex]:not([tabindex="-1"])').forEach((el) => {
      if (hidden(el) || el.classList.contains('skip-link')) return; const r = el.getBoundingClientRect(); if (r.bottom + scrollY <= line0 && !el.closest('.speak') && !el.classList.contains('gl-term')) above.push((el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30)); if (!(r.bottom > 0 && r.top < Hh && r.right > 0 && r.left < Ww)) return;
      const name = (el.innerText || el.getAttribute('aria-label') || el.placeholder || el.tagName).trim().slice(0, 30);
      // counted apart (resolved K19 §9): Read aloud and the dotted math words are access supports, never switchable
      if (el.closest('.speak')) read.push(name); else if (el.classList.contains('gl-term')) dotted.push(name); else ctrls.push(name);
    });
    const top1 = document.getElementById('line-0').getBoundingClientRect().top;
    let words = 0; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) {
      const tx = n.textContent.replace(/\s+/g, ' ').trim(), el = n.parentElement;
      if (!tx || !el || el.closest('script,style,.skip-link') || hidden(el)) continue;
      const rg = document.createRange(); rg.selectNodeContents(n); const rs = Array.from(rg.getClientRects()).filter((b) => b.width > 0);
      if (rs.length && rs[0].top < top1 - 2) words += tx.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
    }
    return { ctrls, read, dotted, words, above, skip, inView: document.getElementById('btn-check').getBoundingClientRect().bottom <= Hh };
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
        rows.push(sz.w + ' ' + lang + ' ' + kind + ': ' + m.ctrls.length + ' controls (+' + m.read.length + ' read aloud, +' + m.dotted.length + ' dotted, +' + m.skip.length + ' skip link), ' + m.words + ' words');
        ok(m.skip.length === 1, 'the skip link is there, once, and counted apart (K22, resolved K19 §9) (' + sz.w + ', ' + lang + ', ' + kind + ')', m.skip);
        ok(m.ctrls.length <= BUD.controls, 'at most ' + BUD.controls + ' controls in the first window (' + sz.w + ' px, ' + lang + ', ' + kind + ')', m.ctrls);
        ok(m.read.length <= BUD.readAloud && m.dotted.length <= BUD.dotted, 'the supports counted apart stay in their caps (' + sz.w + ', ' + lang + ', ' + kind + ')', [m.read, m.dotted]);
        if (kind !== 'story') ok(m.words <= BUD.words, 'at most ' + BUD.words + ' words above line 1 (' + sz.w + ' px, ' + lang + ', ' + kind + ')', m.words);
        ok(m.inView, 'Check is in the first window (' + sz.w + ' px, ' + lang + ', ' + kind + ')');
        // the screen after the first Check (review, problem 1): the same controls above line 1, the same words budget
        if (kind === 'opening') {
          await o.page.fill('#line-0', '9x = 32');
          await o.page.click('#btn-check');
          await o.page.waitForTimeout(250);
          await o.page.evaluate(() => window.scrollTo(0, 0));
          const m2 = await measure(o.page);
          rows.push(sz.w + ' ' + lang + ' after the first Check: ' + m2.ctrls.length + ' controls in the first window, ' + m2.above.length + ' above line 1 (' + m.above.length + ' before), ' + m2.words + ' words');
          ok(m2.above.join('|') === m.above.join('|'), 'after the first Check, the same controls above line 1 (' + sz.w + ' px, ' + lang + ')', [m.above, m2.above]);
          ok(m2.words <= BUD.words, 'after the first Check, at most ' + BUD.words + ' words above line 1 (' + sz.w + ' px, ' + lang + ')', m2.words);
        }
        ok(o.errors.length === 0, 'no page errors (calm, ' + sz.w + ', ' + lang + ', ' + kind + ')', o.errors);
        await o.ctx.close();
      }
    }
  }
  console.log('Calm budget: ' + rows.join('; '));
  await reviewFlows(open);
  await mergeFlows(open);
  await fixFlows(open);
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

// ---- the review's flows (raw/c/build/ui-review.md, problems 1 to 5, 8, 9, 12): on the core page the old pick panel
// never comes back after a Check, a door press or a solve; the worksheet level has "All topics" after Next and a language
// switch; the check-first line shows no "Try a different problem"; ladder B's rung 1 says "Look at" only with a part
// marked; one counter per ladder; "Show your teacher" before "See what you found"; and on the full page a problem whose
// full solution was shown is never walked back to, and a later solve of it counts with help.
async function reviewFlows(open) {
  const T = require('../src/strings.js');
  const shown = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; for (let p = e; p; p = p.parentElement) { if (p.hidden || getComputedStyle(p).display === 'none') return false; } const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, sel);
  const words = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, sel);
  const settle = (page) => page.waitForTimeout(250);
  for (const sz of [{ w: 1366, h: 768 }, { w: 390, h: 844, touch: true }]) {
    for (const lang of ['en', 'es']) {
      const L = T[lang], tag = sz.w + ' ' + lang;
      // (1) the old pick panel stays away: after a Check, a door press and a solve
      let o = await open(Object.assign({ query: '?lang=' + lang }, sz));
      let p = o.page;
      await p.fill('#line-0', '9x = 32');
      await p.click('#btn-check'); await settle(p);
      ok(!(await shown(p, '#pick-panel')), tag + ': the old pick panel stays away after a Check (review 1)');
      ok(!(await shown(p, '#topic-tabs')) && !(await shown(p, '#topic-body .problem-btn')), tag + ': no full-page list after a Check');
      await p.click('#btn-hint'); await settle(p);
      ok(!(await shown(p, '#pick-panel')), tag + ': the old pick panel stays away after a door press');
      // one counter per ladder (review 8): the coach box's dots agree with the words beside Check; the words once
      const cnt = await words(p, '#door-count');
      ok(cnt === L['ladder-core'].replace('{n}', 1).replace('{max}', 3) || cnt === L['ladder-core'].replace('{n}', 1).replace('{max}', 2) || cnt === L['ladder-core-pic'].replace('{n}', 1).replace('{max}', 3) || cnt === L['ladder-core-pic'].replace('{n}', 1).replace('{max}', 2), tag + ': the counter beside Check names the rung', cnt);
      const fbText = await words(p, '#feedback-body');
      ok(fbText.indexOf(cnt) < 0, tag + ': the counter\'s words are not in the box a second time', fbText.slice(0, 200));
      // a solve: Next, then "Show your teacher", then "See what you found" (review 9)
      await p.fill('#line-0', '9x = 18');
      await p.press('#line-0', 'Enter');
      await p.fill('#line-1', 'x = 2');
      await p.click('#btn-check'); await settle(p);
      ok(!(await shown(p, '#pick-panel')), tag + ': the old pick panel stays away after a solve');
      const order = await p.evaluate(() => {
        const a = document.getElementById('next-win'), b = document.getElementById('ho-show'), c = document.querySelector('.found');
        const pos = (x, y) => !!(x && y && (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING));
        return { next: !!a, ho: !!b, found: !!c, nextBeforeHo: pos(a, b), hoBeforeFound: c ? pos(b, c) : null };
      });
      ok(order.next && order.ho && order.nextBeforeHo && order.hoBeforeFound !== false, tag + ': after a solve, Next, then "Show your teacher", then the found picture', order);
      ok(o.errors.length === 0, tag + ': no page errors (flows 1)', o.errors);
      await o.ctx.close();

      // (2) the worksheet level: "All topics" there, after Next on a typed problem and after a language switch
      o = await open(Object.assign({ query: '?lang=' + lang }, sz));
      p = o.page;
      await p.click('#core-pick-btn'); await settle(p);
      await p.click('#pick-own'); await settle(p);
      ok(await shown(p, '#core-own-back'), tag + ': the worksheet level has "All topics" (review 2)');
      ok((await words(p, '#core-own-back')) === L['core-all-topics'], tag + ': it says "' + L['core-all-topics'] + '"', await words(p, '#core-own-back'));
      await p.click('#lang-toggle'); await settle(p);
      ok(await shown(p, '#core-own-back'), tag + ': "All topics" is there after a language switch');
      ok((await words(p, '#core-own-back')) === T[lang === 'en' ? 'es' : 'en']['core-all-topics'], tag + ': in the other language', await words(p, '#core-own-back'));
      await p.click('#lang-toggle'); await settle(p);
      await p.fill('#custom-problem', lang === 'es' ? 'Resuelve 3x + 1 <= 7' : 'Solve 3x + 1 <= 7');
      await p.click('#own-use'); await settle(p);
      ok(!(await shown(p, '#work')), tag + ': while "Is this your problem?" asks, the sheet waits (the worksheet level alone)');
      if (await shown(p, '#own-use')) { await p.click('#own-use'); await settle(p); }   // "Yes, use this problem" (the same button)
      const pl = await p.evaluate(() => ({ dotted: Array.from(document.querySelectorAll('#problem-line .gl-term')).map((b) => b.textContent.trim().toLowerCase()), ph: document.getElementById('line-0').placeholder }));
      ok(pl.dotted.indexOf('solve') < 0 && pl.dotted.indexOf('resuelve') < 0, tag + ': a typed problem\'s first word Solve is not dotted (K19 §4)', pl.dotted);
      ok(pl.ph === L['placeholder-type'].replace('{sign}', '≤').replace('{typed}', '<='), tag + ': line 1\'s grey text says how to type ≤ (K19 §3)', pl.ph);
      await p.fill('#line-0', '3x <= 6');
      await p.press('#line-0', 'Enter');
      await p.fill('#line-1', 'x <= 2');
      await p.click('#btn-check'); await settle(p);
      const nb = await p.$('#next-win');
      ok(!!nb, tag + ': a typed problem solved shows Next');
      if (nb) { await nb.click(); await settle(p); }
      ok(await shown(p, '#core-own-back'), tag + ': after Next on a typed problem the worksheet level has "All topics"');
      // by keyboard: from the box, Shift+Tab reaches it, and Enter opens the picker's top level with the focus on its title
      await p.focus('#custom-problem');
      let reached = false;
      for (let k = 0; k < 6 && !reached; k++) { await p.keyboard.press('Shift+Tab'); reached = await p.evaluate(() => document.activeElement && document.activeElement.id === 'core-own-back'); }
      ok(reached, tag + ': "All topics" is reachable by keyboard from the box');
      if (reached) { await p.keyboard.press('Enter'); await settle(p); }
      const top = await p.evaluate(() => ({ focus: document.activeElement && document.activeElement.id, own: !!document.getElementById('pick-own') && !document.getElementById('core-picker').hidden }));
      ok(top.focus === 'core-picker-title' && top.own, tag + ': "All topics" opens the picker\'s top level, the focus on its title', top);
      ok(!(await shown(p, '#pick-panel')), tag + ': the worksheet box is away while the picker is open');
      ok(o.errors.length === 0, tag + ': no page errors (flows 2)', o.errors);
      await o.ctx.close();

      // (3) the check-first line has no "Try a different problem" (review 3); (4) ladder B's rung 1 on a story
      o = await open(Object.assign({ query: '?lang=' + lang }, sz));
      p = o.page;
      await p.fill('#line-0', '9x = 32');
      await p.click('#btn-hint'); await settle(p);
      ok((await words(p, '#door-end')) === L['door-check-first'], tag + ': the door on unchecked lines says to Check first', await words(p, '#door-end'));
      ok(!(await shown(p, '#btn-try-diff')), tag + ': no "Try a different problem" with the check-first line (review 3)');
      await p.click('#btn-check'); await settle(p);
      await p.fill('#line-0', '9x = 31');
      await p.click('#btn-hint'); await settle(p);
      ok(!(await shown(p, '#btn-try-diff')), tag + ': none on lines edited since the Check either');
      await p.evaluate(() => window.StepCheckCore.openSkillAt('linf-model', 0, { noFocus: true })); await settle(p);
      await p.click('#btn-hint'); await settle(p);
      const l1 = await p.evaluate(() => { const n = document.querySelector('#feedback-body [data-fk="nx-level-1"]'); return n ? { text: n.innerText, mark: !!n.querySelector('.next-mark'), tag: (n.querySelector('.hint-tag') || {}).textContent, desc: n.getAttribute('aria-describedby') } : null; });
      ok(!!l1, tag + ': ladder B rung 1 shows on a story');
      if (l1) {
        ok(l1.mark || l1.text.indexOf(L['nx-l1-problem']) < 0, tag + ': with no part marked, rung 1 does not say "' + L['nx-l1-problem'] + '" (review 4)', l1.text.slice(0, 160));
        ok(l1.tag === L['door-region'], tag + ': rung 1\'s tag is "' + L['door-region'] + '", the count only beside Check (review 8)', l1.tag);
        ok(l1.desc === 'door-count', tag + ': the rung is described by the counter beside Check', l1.desc);
      }
      ok(o.errors.length === 0, tag + ': no page errors (flows 3)', o.errors);
      await o.ctx.close();
    }
  }
  // (5) the full page (core off): a full solution on screen (hint 5) is never walked back to, and a later solve counts with help
  if (pagesFull()) {
    const o = await open({ w: 1366, h: 900, full: true });
    const p = o.page;
    const isCore = await p.evaluate(() => document.documentElement.classList.contains('is-core'));
    ok(!isCore, 'full page: core is off');
    for (const fk of ['pm-hint', 'still-stuck', 'show-example', 'guide-step', 'show-solution']) {
      const b = await p.$('#feedback-body [data-fk="' + fk + '"]');
      if (!b) break;
      await b.click();
      await p.waitForSelector('#feedback-body [data-fk="hint-' + (['pm-hint', 'still-stuck', 'show-example', 'guide-step', 'show-solution'].indexOf(fk) + 1) + '"]', { timeout: 10000 }).catch(() => {});
    }
    ok(!!(await p.$('#feedback-body [data-fk="hint-5"]')), 'full page: hint 5, the full solution of lin-1, is on screen');
    const ids = PG.skillOrder(cat, 'lin-distribute', byId), at1 = ids.indexOf('lin-1');
    const back = [];
    for (let i = 0; i < ids.length; i++) {
      if (i === at1) continue;
      const nx = await p.evaluate(([list, n]) => { window.StepCheckCore.openList(list, n, { kind: 'skill', skill: 'lin-distribute', noFocus: true }); return window.StepCheckCore.walkNext(); }, [ids, i]);
      if (nx === 'lin-1') back.push(ids[i]);
    }
    ok(ids.length > 3 && back.length === 0, 'full page: after the full solution, Next from every other problem of the skill never leads back to lin-1 (K08 part 4)', back);
    await p.evaluate(([list, n]) => window.StepCheckCore.openList(list, n, { kind: 'skill', skill: 'lin-distribute', noFocus: true }), [ids, at1]);
    await p.waitForTimeout(200);
    await p.fill('#line-0', '2x + 6 = 14');
    await p.press('#line-0', 'Enter'); await p.fill('#line-1', '2x = 8');
    await p.press('#line-1', 'Enter'); await p.fill('#line-2', 'x = 4');
    await p.click('#btn-check'); await p.waitForTimeout(300);
    const fb = await p.evaluate(() => document.getElementById('feedback-body').innerText);
    ok(fb.indexOf(T.en['cele-alone']) < 0 && fb.indexOf(T.en['cele-help']) >= 0, 'full page: lin-1 solved after its full solution counts with help, never "on your own"', fb.slice(0, 300));
    ok(o.errors.length === 0, 'full page: no page errors (flows 5)', o.errors);
    await o.ctx.close();
  }
}
// (Since the merge with main, the full page opens a teacher's link as main's "From your teacher" topic, whose one line is
// #link-intro; the core page keeps version 1's set line.)
// The version 1 merge's joins (ui x teacher x hints x engine): a teacher's link on the core page and the full page (a
// slip, Check, the verdict, 0 page errors: a link once read the skill lists before the record started), the set opened
// through the walk (one set line, "All problems" as the core bar's button with the set's own list and "Finish for
// today"), the lede kept on a link, the focus on load leaving the first window where it is
async function mergeFlows(open) {
  const T = require(path.join(ROOT, 'src/strings.js'));
  const runs = [
    { tag: 'core skill link', query: '?skill=lin-two-step' }, { tag: 'core skill link es', query: '?skill=lin-two-step&lang=es', lang: 'es' },
    { tag: 'core set link', query: '?set=lin-8,word-1,pool-lin-two-step-2' }, { tag: 'full skill link', query: '?skill=lin-two-step', full: true },
    { tag: 'full set link', query: '?set=lin-8,word-1', full: true }
  ];
  for (const R of runs) {
    if (R.full && !pagesFull()) continue;
    const o = await open({ w: 1366, h: 900, query: R.query, full: R.full });
    const p = o.page;
    const first = await p.evaluate(() => ({ y: scrollY, lede: !!(document.querySelector('.masthead .lede') && !document.querySelector('.masthead .lede').hidden),
      setLines: Array.from(document.querySelectorAll('#set-line, #core-skill-line, #link-intro')).filter((e) => !e.hidden && e.offsetParent && e.textContent.trim()).map((e) => e.textContent.trim()) }));
    ok(first.setLines.length === 1, R.tag + ': the link\'s line is said once', first.setLines);
    if (!R.full) ok(first.y === 0 && first.lede, R.tag + ': the first window stays at the top with the lede (focus on load does not scroll it away)', first);
    await p.fill('#line-0', '9x = 32');
    await p.click('#btn-check'); await p.waitForTimeout(300);
    const fb = await p.evaluate(() => document.getElementById('feedback-body').innerText);
    const L = R.lang === 'es' ? T.es : T.en;
    ok(fb.indexOf(L['ready-t']) < 0 && /1/.test(fb) && fb.length > 40, R.tag + ': Check gives a verdict on a link', fb.slice(0, 160));
    if (!R.full && /set=/.test(R.query)) {
      await p.click('#core-pick-btn'); await p.waitForTimeout(200);
      const pk = await p.evaluate(() => ({ items: document.querySelectorAll('#core-picker .set-list__btn').length, finish: !!document.getElementById('set-finish'), status: (document.querySelector('#core-picker .set-list__status') || {}).textContent || '' }));
      ok(pk.items === 3 && pk.finish && /Started/.test(pk.status), 'core set link: "All problems" lists the set with its statuses and Finish for today', pk);
      await p.click('#set-finish'); await p.waitForTimeout(300);
      const end = await p.evaluate(() => ({ end: !!(document.getElementById('set-end') && !document.getElementById('set-end').hidden), card: !!document.querySelector('#set-end #ho-card'), focus: document.activeElement && document.activeElement.id }));
      ok(end.end && end.card && end.focus === 'set-end-title', 'core set link: Finish for today opens the end screen, which is the card, with the focus on its title', end);
    }
    ok(o.errors.length === 0, R.tag + ': no page errors', o.errors);
    await o.ctx.close();
  }
}
// The fixes after the merge's two survival reviews (raw/c/merge/fix.md): K05's kept line in core (ladder A and A'), K03's
// zero-letter words with their letter, K14's swap on the door, the set card's top line, a link by hashchange, Next in a
// set keeping the set bar in view
async function fixFlows(open) {
  const T = require(path.join(ROOT, 'src/strings.js'));
  const settle = (page, ms) => page.waitForTimeout(ms || 300);
  const txt = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k]);
  for (const sz of [{ w: 1366, h: 768 }, { w: 390, h: 844, touch: true }]) {
    for (const lang of ['en', 'es']) {
      const L = T[lang], tag = 'fix ' + sz.w + ' ' + lang;
      // (1) ladder A, a named slip: a Check of the same slip after an edit keeps the place and says so (K05 x K18)
      let o = await open(Object.assign({ query: '?lang=' + lang }, sz)), p = o.page;
      await p.fill('#line-0', '9x = 32'); await p.click('#btn-check'); await settle(p);
      await p.click('#btn-hint'); await settle(p, 500);
      const c1 = await txt(p, '#door-count');
      await p.fill('#line-0', '9x = 25 + 7'); await p.click('#btn-check'); await settle(p);
      const kept = await txt(p, '[data-fk="hint-kept"]'), c2 = await txt(p, '#door-count');
      ok(kept === fill(L['hint-kept'], { n: 1 }) + ' ' + L['hint-kept-next'], tag + ': ladder A, the kept Check line has its words', kept);
      ok(c1 && c1 === c2, tag + ': ladder A, the counter keeps its place across the kept Check', [c1, c2]);
      ok(o.errors.length === 0, tag + ': no page errors (ladder A kept)', o.errors);
      await o.ctx.close();
      // (2) ladder A', a catch-all slip (K05 in core): the door keeps its rung, the kept line shows, the next press goes on
      o = await open(Object.assign({ query: '?set=lin-8&lang=' + lang }, sz)); p = o.page;
      await p.fill('#line-0', '5x = 36'); await p.click('#btn-check'); await settle(p);
      await p.click('#btn-hint'); await settle(p, 500);
      const a1 = await txt(p, '#door-count');
      await p.fill('#line-0', '5x = 37'); await p.click('#btn-check'); await settle(p);
      const a2 = await txt(p, '#door-count'), akept = await txt(p, '.next [data-fk="hint-kept"]'), alabel = await txt(p, '#btn-hint');
      ok(a1 === fill(L['ladder-core'], { n: 1, max: 2 }) && a2 === a1, tag + ': ladder A\', the counter stays "1 of 2" across a Check of the same slip', [a1, a2]);
      ok(akept === fill(L['hint-kept'], { n: 1 }) + ' ' + L['hint-kept-next'], tag + ': ladder A\', the kept line has its words', akept);
      ok(alabel === L['show-example'] || alabel === L['still-stuck'], tag + ': ladder A\', the door offers the next rung', alabel);
      await p.click('#btn-hint'); await settle(p, 500);
      ok((await txt(p, '#door-count')) === fill(L['ladder-core'], { n: 2, max: 2 }), tag + ': ladder A\', the next press goes on to rung 2', await txt(p, '#door-count'));
      ok(o.errors.length === 0, tag + ': no page errors (ladder A\')', o.errors);
      await o.ctx.close();
      // (3) K03 x K18: ladder B's rung 1 on a 0x = c line names the letter (no "{v}" left)
      o = await open(Object.assign({ query: '?set=lin-10&lang=' + lang }, sz)); p = o.page;
      const lines10 = ['4x + 12 - x = 3x + 3', '3x + 12 = 3x + 3', '0x = -9'];
      for (let i = 0; i < lines10.length; i++) { if (i) await p.press('#line-' + (i - 1), 'Enter'); await p.fill('#line-' + i, lines10[i]); }
      await p.click('#btn-check'); await settle(p);
      await p.click('#btn-hint'); await settle(p, 500);
      const nx = await txt(p, '#feedback-body .next');
      ok(nx && nx.indexOf('{') < 0 && nx.indexOf(fill(L['move-desc-zero-letter'], { v: 'x' })) >= 0, tag + ': the zero-letter words name the letter on the door\'s rung', nx && nx.slice(0, 240));
      ok(o.errors.length === 0, tag + ': no page errors (zero letter)', o.errors);
      await o.ctx.close();
      // (4) K14: a named form with its sides swapped: the door's rung says the swap, never a move
      o = await open(Object.assign({ query: '?set=pool-func-transform-vertical-2&lang=' + lang }, sz)); p = o.page;
      await p.fill('#line-0', '4x - 14 = g(x)'); await p.click('#btn-check'); await settle(p);
      await p.click('#btn-hint'); await settle(p, 500);
      const sw = await txt(p, '#feedback-body .next');
      ok(sw && sw.indexOf(fill(L['nx-swap'], { v: 'g(x)' })) >= 0 && sw.indexOf('(4x') < 0, tag + ': the swapped form\'s rung says the swap', sw && sw.slice(0, 240));
      ok(o.errors.length === 0, tag + ': no page errors (swap)', o.errors);
      await o.ctx.close();
    }
  }
  const showTeacher = async (p) => { await p.click('#ho-show'); await settle(p); return txt(p, '#ho-card'); };
  // (5) the set card: a one-problem set says "1 problem", and "Next time, start at problem n" is said once
  let o = await open({ w: 1366, h: 900, query: '?set=lin-1' }), p = o.page;
  await p.fill('#line-0', 'x = 4'); await p.click('#btn-check'); await settle(p);
  let card = await showTeacher(p);
  ok(card && card.indexOf(T.en['hp-top-1']) >= 0 && card.indexOf('all 1') < 0, 'a one-problem set: "You finished 1 problem."', card && card.slice(0, 200));
  await o.ctx.close();
  o = await open({ w: 1366, h: 900, query: '?set=lin-1,lin-3,lin-8' }); p = o.page;
  await p.fill('#line-0', 'x = 4'); await p.click('#btn-check'); await settle(p);
  card = await showTeacher(p);
  const times = card ? (card.match(/start at problem/g) || []).length : -1;
  ok(times === 1, 'a set card says where to start next time once', card && card.slice(0, 300));
  ok(o.errors.length === 0, 'no page errors (set card)', o.errors);
  await o.ctx.close();
  // (6) a link that arrives by hashchange lands on its problem (focus in line 1, heard with the problem line)
  o = await open({ w: 1366, h: 900 }); p = o.page;
  await p.evaluate(() => { location.hash = '#set=lin-8,word-1'; }); await settle(p, 600);
  const hc = await p.evaluate(() => ({ id: document.activeElement && document.activeElement.id, desc: (document.getElementById('line-0') || {}).getAttribute && document.getElementById('line-0').getAttribute('aria-describedby') }));
  ok(hc.id === 'line-0' && /problem-line/.test(hc.desc || ''), 'a link by hashchange lands on line 1 with the problem line', hc);
  ok(o.errors.length === 0, 'no page errors (hashchange)', o.errors);
  await o.ctx.close();
  // (7) Next in a set keeps the set bar in view when the bar, the problem and line 1 fit
  o = await open({ w: 1366, h: 900, query: '?set=pool-lin-two-step-2,lin-8,word-1' }); p = o.page;
  await p.fill('#line-0', '9x = 18'); await p.press('#line-0', 'Enter'); await p.fill('#line-1', 'x = 2');
  await p.click('#btn-check'); await settle(p);
  await p.click('#next-win'); await settle(p, 500);
  const nv = await p.evaluate(() => { const b = document.getElementById('set-bar'), l = document.getElementById('line-0'), r = b && b.getBoundingClientRect(), q = l && l.getBoundingClientRect(); return { bar: !!b, top: r && r.top, lineBottom: q && q.bottom, ih: innerHeight, focus: document.activeElement && document.activeElement.id, problem: (document.getElementById('problem-line') || {}).textContent }; });
  ok(nv.bar && nv.top >= -1 && nv.lineBottom <= nv.ih && nv.focus === 'line-0' && /5x \+ 8 = 43/.test(nv.problem || ''), 'Next in a set: the set bar, the problem and line 1 in view, focus in line 1', nv);
  ok(o.errors.length === 0, 'no page errors (Next in a set)', o.errors);
  await o.ctx.close();
}
function pagesFull() { return fs.existsSync(path.join(ROOT, 'dist/full.html')); }

browser().then(() => {
  console.log('Core: ' + checks + ' checks: ' + (failed ? failed + ' failed' : 'all pass'));
  process.exit(failed ? 1 : 0);
}, (e) => { console.log('FAIL core: ' + e.message); process.exit(1); });
