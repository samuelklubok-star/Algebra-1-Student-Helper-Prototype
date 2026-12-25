/*
 * Core mode (the Simplify review's version 1, a prototype): K08's one order for a skill's problems, K21's picker lists,
 * K16's switch (the ids the page reads are the config's), and, on the built page in Chromium, K19's calm budget (at most
 * test/calm-budget.json's controls in the first window (10 since the "Marked Work" redesign brought line 1, Check and the hint door into it; 8 since the tree, the check-up and Today's session came back; 5 before), and Check in it unless the budget's checkInView is false and at most 60 words above line 1, at 390 and 1366 px, English and Spanish, on the
 * opening problem, a picked story problem and a teacher's set), the review's flows, the door's last rung on the panel's
 * cases (V1-05), main's features added after the proof on both pages, and the switch matrix (core off, core on as
 * shipped, all off, each of the 50 ids kept with its needs, each id off alone, a few bundles: the page's featureOn is the
 * switch's rule, every keep row turns its id on, 0 page errors, Check works, the door or the coach's hint works). The
 * static part also checks each new id's core choice and that CLAUDE.md and the review's 3.8 list name it. The browser
 * part is left out, with a line saying so, when dist/standalone.html or Chromium is missing, or with CORE_NO_BROWSER=1;
 * CORE_ONLY=calm,flows,fixer,aria,new,matrix runs only those parts of it (aria: the core page's own screen-reader snapshots,
 * test/aria-core/*.yml, re-recorded on purpose with CORE_ARIA_UPDATE=1 CORE_ONLY=aria node test/core.js; fixer: the fixer's review of version 1 after the
 * merge: the leak guard on an empty sheet, the door's words and example, the door again under a rung, the math keys on
 * a phone, Check over the grid, a note line's number, K17's card words, the teacher page on the core build).
 * The switch matrix opens its rows' pages CORE_MATRIX_PAR (default 4) at a time and checks them in order afterwards.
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
    // (the warm-ups, `warmOnly`, step A2: after every problem that counts, easiest first among themselves)
    ok(!(a.warmOnly && !b.warmOnly), 'a problem that counts never comes after a warm-up in ' + id, [o[i - 1], o[i]]);
    if (!!a.warmOnly === !!b.warmOnly) ok(PG.problemLevel(a) <= PG.problemLevel(b), 'levels never go down in ' + id, [o[i - 1], o[i]]);
    if (!!a.warmOnly === !!b.warmOnly && PG.problemLevel(a) === PG.problemLevel(b)) ok(!(a.story && !b.story), 'plain before story within a level in ' + id, [o[i - 1], o[i]]);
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
// 31 of resolved K16 and K20's solve-kind, then 17 of main's features added after the proof (the step after the merge) and
// step B's winter looks
const NEW_IDS = ['cardcode', 'save-line', 'learn', 'pacing', 'print-recheck', 'print-skill', 'print-exit', 'print-find', 'link-maker', 'answer-only',
  'check-work', 'school', 'brief', 'regents-day', 'projector', 'auto-first', 'note-words', 'season'];
ok(coreIds.length === 32 + NEW_IDS.length, 'the 32 feature ids of version 1 and the 18 added after the proof', coreIds.length);
ok(NEW_IDS.every((id) => coreIds.indexOf(id) >= 0), 'every feature added after the proof has its id', NEW_IDS.filter((id) => coreIds.indexOf(id) < 0));
ok([...ids].every((id) => coreIds.indexOf(id) >= 0), 'every id the page reads is one of CORE_IDS', [...ids].filter((id) => coreIds.indexOf(id) < 0));
// read by featureOn directly, or through helpOff (HELP_IDS: see-example, idle-offers)
const helpIds = new Set(((app.match(/var HELP_IDS = (\{[^}]+\})/) || [0, ''])[1].match(/'([a-z0-9-]+)'/g) || []).map((s) => s.slice(1, -1)));
ok(coreIds.every((id) => ids.has(id) || helpIds.has(id) || id === 'which' || id === 'full-checkup'), 'every id of CORE_IDS is read by the page (the two cut ids aside)', coreIds.filter((id) => !ids.has(id) && !helpIds.has(id)));
const commentPart = lookSrc.split('core: {')[0];
const named = coreIds.filter((id) => new RegExp('(^|[\\s,])' + id.replace(/-/g, '\\-') + '([\\s,]|$)', 'm').test(commentPart));
ok(named.length === coreIds.length, 'every feature id is named in the config comment', coreIds.filter((id) => named.indexOf(id) < 0));
ok(LC.core && LC.core.on === false && Array.isArray(LC.core.keep), 'core is off by default since December 18, 2026 (the student pages are the full app), with a keep list for version 1');
(LC.core.keep || []).forEach((id) => ok(ids.has(id), 'a kept id is one the page reads: ' + id));
Object.keys(LC.core.needs || {}).forEach((id) => (LC.core.needs[id] || []).forEach((n) => ok(coreIds.indexOf(n) >= 0, 'a needed id is real: ' + n)));
// the core choices of the 17 (docs/review-2026-12-simplify.md 3.8, "added after the proof"): the teacher's things kept
const KEPT_NEW = ['print-skill', 'print-exit', 'print-find', 'link-maker', 'school', 'brief', 'note-words'];
// note-words is a line mark (a line's status in words and an icon, rule 6): kept on every page, never off as shipped
ok(LC.core.keep.indexOf('note-words') >= 0, 'note-words is kept on the core page (a line mark: rule 6 needs its icon and words)');
NEW_IDS.forEach((id) => ok((LC.core.keep.indexOf(id) >= 0) === (KEPT_NEW.indexOf(id) >= 0), 'the core choice of ' + id + ' is the one written down (' + (KEPT_NEW.indexOf(id) >= 0 ? 'kept' : 'off') + ')'));
// the teacher page's own features: no core switch there, so never read by the student page; named in the comment
(LC.core.teacherPage || []).forEach((id) => {
  ok(!ids.has(id) && coreIds.indexOf(id) < 0, 'a teacher-page feature is not switched on the student page: ' + id);
  ok(new RegExp('(^|\\s)' + id + '(\\s|$)', 'm').test(commentPart), 'a teacher-page feature is named in the config comment: ' + id);
});
ok((LC.core.teacherPage || []).indexOf('reteach') >= 0, '"What to reteach tomorrow" is listed as the teacher page\'s');
// each choice and its reason are written into CLAUDE.md's core section and the review's 3.8 list
const claude = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8'), review = fs.readFileSync(path.join(ROOT, 'docs/review-2026-12-simplify.md'), 'utf8');
NEW_IDS.concat(LC.core.teacherPage || []).forEach((id) => {
  ok(claude.indexOf('`' + id + '`') >= 0, 'CLAUDE.md names the core choice of ' + id);
  ok(review.indexOf('`' + id + '`') >= 0, 'the review\'s 3.8 list names the core choice of ' + id);
});
// the switch's rule in Node, the page's featureOn: kept (or core off), the old key not off, and every needed id on
const NEEDS = LC.core.needs || {};
const closure = (id, acc) => { acc = acc || new Set(); if (acc.has(id)) return acc; acc.add(id); (NEEDS[id] || []).forEach((n) => closure(n, acc)); return acc; };
const expectOn = (coreOnNow, keep) => { const k = new Set(keep), out = {}; const on = (id, seen) => { if (!coreOnNow) return true; if (!k.has(id)) return false; seen = seen || {}; if (seen[id]) return true; seen[id] = true; return (NEEDS[id] || []).every((n) => on(n, seen)); }; coreIds.forEach((id) => { out[id] = on(id); }); return out; };
// no needs cycle, and every id kept with its needs comes on
coreIds.forEach((id) => ok(expectOn(true, [...closure(id)])[id] === true, 'keeping ' + id + ' with its needs turns it on'));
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
    // "Trail", step R2: after a solve Check is away until a line changes; a flow that checks finished work again first
    // writes the last line again as it is (test/e2e.js ensureCheck does the same)
    const P = Object.getPrototypeOf(page);
    if (!P.__checkPatched) { P.__checkPatched = true; ['click', 'focus', 'press'].forEach((m) => { const f = P[m]; P[m] = async function (sel) { if (sel === '#btn-check') await this.evaluate(() => { const w = document.getElementById('work'), b = document.getElementById('btn-check'); if (!w || !b || !w.classList.contains('is-solved') || b.getClientRects().length) return; const rows = document.querySelectorAll('#lines .line-input'), last = rows[rows.length - 1]; if (last) last.dispatchEvent(new Event('input', { bubbles: true })); }).catch(() => {}); return f.apply(this, arguments); }; }); }
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('https://core.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: o.teacher ? fs.readFileSync(path.join(ROOT, 'dist/teacher.html'), 'utf8') : o.full ? pages.full : pages.core }));
    await page.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: mathjs }));
    await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await page.route('https://fonts.gstatic.com/**', (r) => r.fulfill({ status: 404, body: '' }));
    if (o.voice) await page.addInitScript('(() => { const v = [{ name: "Local", lang: "en-US", localService: true, voiceURI: "local-en", default: true }, { name: "Local es", lang: "es-US", localService: true, voiceURI: "local-es", default: false }]; const sy = { speaking: false, pending: false, paused: false, getVoices() { return v; }, speak() {}, cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}, onvoiceschanged: null }; try { Object.defineProperty(window, "speechSynthesis", { configurable: true, get() { return sy; } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; } catch (e) {} })();');
    else await page.addInitScript('(() => { try { Object.defineProperty(window, "speechSynthesis", { configurable: true, get() { return undefined; } }); } catch (e) {} })();');
    if (o.init) await page.addInitScript(o.init);
    // the opening check-up and "open skills only" (the owner's decisions of December 20, 2026) are the full page's only;
    // the core page opens as version 1 did either way. The full page's checks here (flows 5, the merge's links, the
    // matrix's "core off" row) start on Practice and pick any problem, as they were written: both off for them (test/e2e.js
    // has the same opt-outs, NO_OPEN_CHECKUP and NO_OPEN_ONLY, and the opening's own section)
    await page.addInitScript('(() => { let v; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return v; }, set(x) { if (x && x.diagnostic) x.diagnostic.openOnLoad = false; if (x && x.progress) x.progress.practiceOpenOnly = false; v = x; } }); })();');
    // version 1 (core on) is no longer the pages' default (December 18, 2026): a core page turns it on here, a matrix row sets its own
    if (!o.cfg && !o.full && !o.teacher) o = Object.assign({}, o, { cfg: 'x.core.on = true;' });
    if (o.teacher && !o.fullTeacher) await page.addInitScript('(() => { Object.defineProperty(window, "StepCheckStudentPage", { configurable: true, get() { return { core: true, cardcode: false, pacing: false }; }, set(v) {} }); })();');
    if (o.cfg) await page.addInitScript('(() => { let v; Object.defineProperty(window, "StepCheckLookConfig", { configurable: true, get() { return v; }, set(x) { if (x && x.core) { ' + o.cfg + ' } v = x; } }); })();');
    await page.goto('https://core.test/' + (o.teacher ? 'teacher' : '') + (o.query || ''), { waitUntil: 'domcontentloaded' });
    if (o.teacher) { await page.waitForSelector('#t-main section'); return { page, ctx, errors }; }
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
  // CORE_ONLY=calm,flows,new,matrix runs only those parts of the browser checks (all of them without it)
  const only = (process.env.CORE_ONLY || '').split(',').filter(Boolean), part = (n) => !only.length || only.indexOf(n) >= 0;
  const rows = [], BUD = JSON.parse(fs.readFileSync(path.join(__dirname, 'calm-budget.json'), 'utf8'));
  for (const sz of (part('calm') ? [{ w: 390, h: 844, touch: true }, { w: 1366, h: 768 }] : [])) {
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
        if (BUD.checkInView !== false) ok(m.inView, 'Check is in the first window (' + sz.w + ' px, ' + lang + ', ' + kind + ')');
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
  if (part('calm')) console.log('Calm budget: ' + rows.join('; '));
  // The full page's opening Practice view (core off, the opening check-up off): "Trail", step R2, item 4. Its own budget
  // (test/calm-budget.json "full"): task controls in the first window, the page's words above line 1, and Check my work
  // inside the window, at 390 x 844 and 1366 x 768, in English and Spanish. What waits until the first Check (the rows'
  // delete buttons, the two links under the sheet, ...) is listed in docs/design-system.md, "The opening Practice view".
  const frows = [];
  for (const sz of (part('calm-full') && pages.full && BUD.full ? [{ w: 390, h: 844, touch: true }, { w: 1366, h: 768 }] : [])) {
    for (const lang of ['en', 'es']) {
      const o = await open(Object.assign({ full: true, query: '?lang=' + lang }, sz));
      await o.page.evaluate(() => window.scrollTo(0, 0));
      await o.page.waitForTimeout(300);
      const m = await measure(o.page);
      // "Trail", step R3: the opening leads with the "You are here" card. Its filled Start is in the first window and
      // Check my work is not on the page yet (nothing to check); the first key in a line brings Check, inside the window.
      const lead = await o.page.evaluate(() => { const s = document.getElementById('ss-start'), c = document.getElementById('btn-check'), box = document.getElementById('ss-box'), r = s ? s.getBoundingClientRect() : null;
        return { form: box ? box.getAttribute('data-form') : null, startIn: !!r && s.getClientRects().length > 0 && r.top >= 0 && r.bottom <= window.innerHeight, startFilled: !!s && s.classList.contains('btn--primary'), checkShown: c.getClientRects().length > 0 }; });
      await o.page.focus('#line-1'); await o.page.keyboard.press('End'); await o.page.keyboard.type(' ');
      await o.page.waitForFunction(() => document.getElementById('btn-check').getClientRects().length > 0, null, { timeout: 5000 }).catch(() => {});
      const after = await o.page.evaluate(() => { const c = document.getElementById('btn-check'), r = c.getBoundingClientRect(); return { shown: c.getClientRects().length > 0, inWin: r.top >= 0 && r.bottom <= window.innerHeight, filled: c.classList.contains('btn--primary') }; });
      frows.push(sz.w + ' ' + lang + ': ' + m.ctrls.length + ' controls (+' + m.read.length + ' read aloud, +' + m.dotted.length + ' dotted), ' + m.words + ' words, Start ' + (lead.startIn ? 'in' : 'below') + ' the window, Check ' + (after.inWin ? 'in' : 'below') + ' the window after the first key');
      if (process.env.CALM_LIST) console.log('  ' + sz.w + ' ' + lang + ': ' + JSON.stringify(m.ctrls));
      ok(m.ctrls.length <= BUD.full.controls, 'full page: at most ' + BUD.full.controls + ' controls in the first window of the opening Practice view (' + sz.w + ' px, ' + lang + ')', m.ctrls);
      ok(m.words <= BUD.full.words, 'full page: at most ' + BUD.full.words + ' words above line 1 (' + sz.w + ' px, ' + lang + ')', m.words);
      ok(lead.form === 'card' && lead.startIn && lead.startFilled && !lead.checkShown, 'full page: the opening leads with the "You are here" card: its filled Start is in the first window and Check my work is not on the page yet (' + sz.w + ' px, ' + lang + ')', lead);
      ok(after.shown && after.inWin && after.filled, 'full page: after the first key in a line Check my work is on the page, filled and inside the window (' + sz.w + ' px, ' + lang + ')', after);
      ok(o.errors.length === 0, 'no page errors (calm-full, ' + sz.w + ', ' + lang + ')', o.errors);
      await o.ctx.close();
    }
  }
  if (frows.length) console.log('Calm budget, the full page: ' + frows.join('; '));
  if (part('flows')) { await reviewFlows(open); await mergeFlows(open); await fixFlows(open); await doorFlows(open); }
  if (part('fixer')) await fixerFlows(open);
  if (part('aria')) await coreAria(open);
  if (part('new')) await newIdFlows(open);
  if (!part('matrix')) { await br.close(); return; }
  // the switch matrix (K16; the Simplify review's part 10.5 (h)): core off; core on as shipped; all off; every id kept
  // with its needs (so every such row turns its id on, and the page agrees); every id off alone (core on, every other id
  // kept: it goes off with what needs it, and every other id stays on); and a few bundles. Each row: 0 page errors, Check
  // flags a slip, and the door's or the coach's first hint works.
  const bundles = [['tree', 'explain', 'game'], ['session', 'tree', 'explain', 'game'], ['find', 'tree', 'explain', 'projector'], ['ai', 'photo'],
    ['other-ways', 'topic-pills', 'path'], ['regents', 'regents-day', 'tree', 'explain', 'game'], ['print-recheck', 'print-skill', 'print-exit', 'print-find', 'tree', 'explain']];
  const rowOf = (name, coreOnNow, keep) => ({ name, coreOnNow, keep, cfg: 'x.core.on = ' + coreOnNow + ';' + (keep ? ' x.core.keep = ' + JSON.stringify(keep) + ';' : '') });
  const settings = [rowOf('core off', false, null), rowOf('core on, as shipped', true, null), rowOf('all off', true, [])]
    .concat(coreIds.map((id) => rowOf('keep ' + id + ' with its needs', true, [...closure(id)].sort())))
    .concat(coreIds.map((id) => rowOf('off alone: ' + id, true, coreIds.filter((x) => x !== id))))
    .concat(bundles.map((b) => rowOf('keep ' + b.join('+'), true, b)));
  let matrixOk = 0, turnsOn = 0, keepRows = 0;
  // each row is its own page; CORE_MATRIX_PAR (default 4) rows run at once (the rows mostly wait for a page to load and
  // for Check and the hint to settle), and the checks below then run in the rows' own order, so the output is the same
  const runRow = async (row) => {
    const o = await open({ w: 1366, h: 900, cfg: row.cfg });
    const r = await o.page.evaluate(async (all) => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const on = {}; all.forEach((id) => { on[id] = window.StepCheckCore.featureOn(id); });
      const clear = document.getElementById('btn-clear'); if (clear) clear.click();
      const set = (i, v) => { const el = document.getElementById('line-' + i); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
      const prob = document.getElementById('problem-line').innerText;
      set(0, '9x = 32'); document.getElementById('btn-check').click(); await wait(200);
      const flagged = !!document.querySelector('#lines .row .look-line, #lines .is-wrong, #lines [class*="wrong"]') || /line 1/i.test(document.getElementById('feedback').innerText);
      const door = document.getElementById('btn-hint') || document.querySelector('[data-fk="pm-hint"]');
      if (door) { door.click(); await wait(300); }
      const hinted = !!document.querySelector('[data-fk="hint-1"]');
      return { prob, flagged, hinted, on };
    }, coreIds);
    const errors = o.errors.slice();
    await o.ctx.close();
    return { r, errors };
  };
  const par = Math.max(1, Number(process.env.CORE_MATRIX_PAR) || 4), results = new Array(settings.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(par, settings.length) }, async () => {
    while (next < settings.length) { const i = next++; results[i] = await runRow(settings[i]); }
  }));
  settings.forEach((row, i) => {
    const r = results[i].r, o = { errors: results[i].errors };
    const want = expectOn(row.coreOnNow, row.keep || (row.coreOnNow ? LC.core.keep : []));
    const differ = coreIds.filter((id) => r.on[id] !== want[id]);
    ok(differ.length === 0, 'matrix ' + row.name + ': the page\'s featureOn is the switch\'s rule', differ.map((id) => id + '=' + r.on[id]));
    const lit = coreIds.filter((id) => r.on[id]);
    if (/^keep /.test(row.name)) {
      keepRows++;
      const id = row.name.replace(/^keep /, '').replace(/ with its needs$/, '').split('+')[0];
      ok(r.on[id] === true, 'matrix ' + row.name + ': the row turns ' + id + ' on', lit);
      if (r.on[id]) turnsOn++;
    }
    if (/^off alone: /.test(row.name)) {
      const id = row.name.slice('off alone: '.length), dependents = coreIds.filter((x) => closure(x).has(id));
      ok(r.on[id] === false, 'matrix ' + row.name + ': the row turns ' + id + ' off', lit);
      ok(coreIds.filter((x) => dependents.indexOf(x) < 0).every((x) => r.on[x]), 'matrix ' + row.name + ': every id that does not need ' + id + ' stays on', coreIds.filter((x) => dependents.indexOf(x) < 0 && !r.on[x]));
    }
    if (row.name === 'all off') ok(lit.length === 0, 'matrix all off: nothing is on', lit);
    ok(o.errors.length === 0, 'matrix ' + row.name + ': no page errors', o.errors);
    ok(r.flagged, 'matrix ' + row.name + ': Check flags a slip', r);
    ok(r.hinted || !/9x \+ 7 = 25/.test(r.prob), 'matrix ' + row.name + ': the hint works', { prob: r.prob, hinted: r.hinted });
    if (!o.errors.length && r.flagged) matrixOk++;
  });
  console.log('Switch matrix: ' + matrixOk + ' of ' + settings.length + ' settings with 0 page errors and Check working; ' + turnsOn + ' of ' + keepRows + ' keep rows turn their id on; ' +
    coreIds.length + ' off-alone rows');
  await br.close();
}

// ---- V1-05 / V1-03 (the Simplify review's part 10.5 (b)): ladders A' and B end on K07's shared example choice, also
// when "What's next?" can't plan the line. The panel's cases: x = 18/9 (the plan's reason "unknown"), a graph story, an
// empty quadratic sheet and Simplify 6(x + 2) with an unnamed slip (never the template "Solve 5(x + 4) = 40"); each
// ladder has at least 2 rungs, its last one a worked example of the student's problem's kind, never the problem itself
async function doorFlows(open) {
  const T = require(path.join(ROOT, 'src/strings.js'));
  const settle = (page, ms) => page.waitForTimeout(ms || 300);
  const cases = [
    // x = 18/9: the plan names "simplify the number" now (src/steps.js 1b), and the example simplifies a fraction
    { name: 'x = 18/9', id: 'pool-lin-two-step-2', lines: ['9x = 18', 'x = 18/9'], want: /^Solve \d+x = \d+$/ },
    { name: 'a graph story', id: 'pool-linf-graph-slope-intercept-1', lines: ['through (0, 22) and (1, 25)'], want: /^Graph / },
    { name: 'an empty quadratic sheet', id: 'pool-quad-complete-square-2', lines: [], want: /^Solve x² / },
    { name: 'Simplify 6(x + 2), unnamed slip', id: 'pool-found-distribute-3', lines: ['x + 12'], want: /^Simplify / },
  ];
  for (const lang of ['en', 'es']) {
    for (const sz of (lang === 'en' ? [{ w: 1366, h: 768 }, { w: 390, h: 844, touch: true }] : [{ w: 390, h: 844, touch: true }])) {
      for (const c of cases) {
        const tag = 'door ' + c.name + ' (' + lang + ', ' + sz.w + ')';
        const o = await open(Object.assign({ query: '?set=' + c.id + '&lang=' + lang }, sz)), p = o.page;
        for (let i = 0; i < c.lines.length; i++) { if (i) await p.press('#line-' + (i - 1), 'Enter'); await p.fill('#line-' + i, c.lines[i]); }
        if (c.lines.length) { await p.click('#btn-check'); await settle(p); }
        const seen = [];
        for (let k = 0; k < 6; k++) {
          const st = await p.evaluate(() => { const d = document.getElementById('btn-hint'); return d && !d.hidden && !d.disabled; });
          if (!st) break;
          await p.click('#btn-hint'); await settle(p, 450);
          seen.push(await p.evaluate(() => {
            const c2 = document.getElementById('door-count'), l1 = document.querySelector('#feedback-body .next [data-fk="nx-level-1"]');
            const ex = Array.from(document.querySelectorAll('#feedback-body .next [data-fk="nx-level-4"] .ex-problem')).map((e) => e.textContent.replace(/\s+/g, ' ').trim());
            return { count: c2 && !c2.hidden ? c2.textContent.trim() : '', ex, l1: l1 ? l1.textContent.replace(/\s+/g, ' ').trim() : '' };
          }));
        }
        const last = seen[seen.length - 1] || { ex: [] }, problem = await p.evaluate(() => document.getElementById('problem-line').textContent.replace(/\s+/g, ' ').trim());
        const max = Number((/(\d+)\D*$/.exec(last.count || '') || [0, 0])[1]);
        ok(seen.length >= 2 && max >= 2, tag + ': the ladder has at least 2 rungs (never "1 of 1")', seen.map((x) => x.count));
        ok(last.ex.length === 1, tag + ': the last rung is a worked example', last);
        if (lang === 'en') ok(c.want.test(last.ex[0] || ''), tag + ': the example is of the problem\'s kind', last.ex[0]);
        ok(!/5\(x \+ 4\) = 40/.test(last.ex[0] || ''), tag + ': never the template "Solve 5(x + 4) = 40"', last.ex[0]);
        ok(last.ex[0] && problem.indexOf(last.ex[0].replace(/^\S+\s+/, '')) < 0, tag + ': the example is not the student\'s own problem', [problem, last.ex[0]]);
        if (c.unknown) ok(seen[0] && seen[0].l1 === T[lang]['door-unknown'], tag + ': rung 1 says the move can\'t be named and a similar example can help', seen[0] && seen[0].l1);
        ok(o.errors.length === 0, tag + ': no page errors', o.errors);
        await o.ctx.close();
      }
    }
  }
}

// ---- main's features added after the proof, on the page: what core keeps shows, what it turns off does not, and the
// full page shows each as main does
async function newIdFlows(open) {
  const settle = (page, ms) => page.waitForTimeout(ms || 300);
  const has = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!(e && !e.hidden && e.getClientRects().length); }, sel);
  for (const full of [false, true]) {
    const tag = full ? 'full page' : 'core page';
    // the teacher view (the teacher's link): the Print and "More to print" rows, the adult brief, "Read a card code"
    // (on the core page a set link is an assignment: no teacher row with it, K24 §4; so the opening problem there)
    let o = await open({ w: 1366, h: 900, full, query: full ? '?teacher=1&set=lin-8' : '?teacher=1' }), p = o.page;
    await p.fill('#line-0', full ? '5x = 36' : '9x = 32'); await p.click('#btn-check'); await settle(p);
    if (!full) { await p.click('#btn-hint'); await settle(p, 400); } else { const b = await p.$('[data-fk="pm-hint"]'); if (b) { await b.click(); await settle(p, 400); } }
    await p.evaluate(() => { const tg = document.getElementById('teacher-toggle'); if (tg && !tg.checked) tg.click(); });
    await settle(p, 400);
    const tv = await p.evaluate(() => ({ print: !!document.getElementById('prn-skill'), exit: !!document.getElementById('prn-exit'), reader: !!document.getElementById('tv-cc-title'), brief: !!document.getElementById('adult-brief'), view: !!document.getElementById('teacher') && !document.getElementById('teacher').hidden }));
    ok(tv.view, tag + ': the teacher view opens with the teacher\'s link', tv);
    ok(tv.print, tag + ': the teacher view has "Print" (print-skill)', tv);
    ok(tv.exit, tag + ': the teacher view has "More to print" (print-exit)', tv);
    ok(tv.brief, tag + ': the teacher view has the adult brief under the flagged line (brief)', tv);
    ok(tv.reader === full, tag + ': "Read a card code" ' + (full ? 'is' : 'is not') + ' in the teacher view (cardcode)', tv);
    ok(await has(p, '#mk-open'), tag + ': "Make a link for my class" is under For teachers (link-maker)');
    ok(o.errors.length === 0, tag + ': no page errors (teacher view)', o.errors);
    await o.ctx.close();
    // a note line (messy work) keeps its mark and words on both pages (note-words)
    o = await open({ w: 1366, h: 900, full, query: '?set=lin-8' }); p = o.page;
    await p.fill('#line-0', 'subtract 3 from both sides'); await p.click('#btn-check'); await settle(p);
    ok(await has(p, '#row-note-0'), tag + ': a note line has its mark and words (note-words)');
    // two answers tried with no work: the "one step first" line is the full page's only (answer-only)
    for (const v of ['x = 7', 'x = 9', 'x = 11']) { await p.fill('#line-0', v); await p.click('#btn-check'); await settle(p); }
    ok((await has(p, '[data-fk="ao-nudge"]')) === full, tag + ': the answer-only line ' + (full ? 'shows' : 'stays away') + ' (answer-only)');
    ok(o.errors.length === 0, tag + ': no page errors (note line, answer only)', o.errors);
    await o.ctx.close();
    // ?unit= pacing: an unknown unit's line is the full page's only (pacing)
    o = await open({ w: 1366, h: 900, full, query: '?unit=no-such-unit' }); p = o.page;
    ok((await p.evaluate(() => !!document.getElementById('unit-none'))) === full, tag + ': the unknown unit line ' + (full ? 'shows' : 'stays away') + ' (pacing)');
    // the steps box of "Check my work" in "My own problem" (check-work)
    // (step R8, changed on purpose: the box waits behind "I already have my steps on paper", so it is opened first; without
    // check-work the button is not there either)
    const own = await p.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      if (document.getElementById('core-pick-btn')) { document.getElementById('core-pick-btn').click(); await wait(200); const w = document.getElementById('pick-own'); if (w) { (w.querySelector('button') || w).click(); await wait(300); } }
      else { const b = document.getElementById('tab-custom'); if (b) { b.click(); await wait(300); } }
      const more = document.getElementById('own-steps'), closed = !document.getElementById('own-work');
      if (more) { more.click(); await wait(200); }
      return { box: !!document.getElementById('custom-problem'), work: closed && !!document.getElementById('own-work'), more: !!more };
    });
    ok(own.box, tag + ': "My own problem" opens', own);
    ok(own.work === full && own.more === full, tag + ': the steps box of "Check my work" ' + (full ? 'is' : 'is not') + ' in "My own problem" (check-work)', own);
    ok(o.errors.length === 0, tag + ': no page errors (unit, own problem)', o.errors);
    await o.ctx.close();
  }
  // core with the off ids kept: each comes back on screen (cardcode in the teacher view; check-work's steps box;
  // answer-only's line; pacing's unknown-unit line, with the tree it needs)
  const keepMore = 'x.core.on = true; x.core.keep = x.core.keep.concat(["cardcode", "check-work", "answer-only", "pacing", "tree", "explain"]);';
  let o = await open({ w: 1366, h: 900, query: '?teacher=1', cfg: keepMore }), p = o.page;
  await p.evaluate(() => { const tg = document.getElementById('teacher-toggle'); if (tg && !tg.checked) tg.click(); });
  await settle(p, 400);
  ok(await p.evaluate(() => !!document.getElementById('tv-cc-title')), 'core with cardcode kept: "Read a card code" is in the teacher view');
  ok(o.errors.length === 0, 'core with cardcode kept: no page errors', o.errors);
  await o.ctx.close();
  o = await open({ w: 1366, h: 900, query: '?set=lin-8', cfg: keepMore }); p = o.page;
  for (const v of ['x = 7', 'x = 9', 'x = 11']) { await p.fill('#line-0', v); await p.click('#btn-check'); await settle(p); }
  ok(await has(p, '[data-fk="ao-nudge"]'), 'core with answer-only kept: the "one step first" line shows after answers with no work');
  ok(o.errors.length === 0, 'core with answer-only kept: no page errors', o.errors);
  await o.ctx.close();
  o = await open({ w: 1366, h: 900, query: '?unit=no-such-unit', cfg: keepMore }); p = o.page;
  ok(await p.evaluate(() => !!document.getElementById('unit-none')), 'core with pacing kept (and the tree): the unknown unit line shows');
  const own2 = await p.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    if (document.getElementById('core-pick-btn')) { document.getElementById('core-pick-btn').click(); await wait(200); const w = document.getElementById('pick-own'); if (w) { (w.querySelector('button') || w).click(); await wait(300); } }
    const more = document.getElementById('own-steps');
    if (more) { more.click(); await wait(200); }
    return { box: !!document.getElementById('custom-problem'), work: !!document.getElementById('own-work') };
  });
  ok(own2.box && own2.work, 'core with check-work kept: the steps box is in "My own problem"', own2);
  ok(o.errors.length === 0, 'core with pacing and check-work kept: no page errors', o.errors);
  await o.ctx.close();
}

// ---- the review's flows (raw/c/build/ui-review.md, problems 1 to 5, 8, 9, 12): on the core page the old pick panel
// never comes back after a Check, a door press or a solve; the worksheet level has "All topics" after Next and a language
// switch; the check-first line shows no "Try a different problem"; ladder B's rung 1 says "Look at" only with a part
// marked; one counter per ladder; "Card for your teacher" before "See what you found"; and on the full page a problem whose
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
      // a solve: Next, then "Card for your teacher", then "See what you found" (review 9)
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
      ok(order.next && order.ho && order.nextBeforeHo && order.hoBeforeFound !== false, tag + ': after a solve, Next, then "Card for your teacher", then the found picture', order);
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

// ---- what a screen reader is given on the core page (dist/standalone.html, core on): test/e2e.js's snapshots
// (test/aria/) are of the full page, so the core page has its own, in test/aria-core/, made the same way
// (locator.ariaSnapshot() once the region stops changing, a fixed run of random numbers and a fixed date, a device
// voice). A change made on purpose re-records them: CORE_ARIA_UPDATE=1 CORE_ONLY=aria node test/core.js (say so in the
// commit message; never to make a failure go away). Every file in the folder must be used by a flow here.
const CORE_ARIA_DIR = path.join(__dirname, 'aria-core');
const CORE_ARIA_FIX = '(() => { let s = 20261110; Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; ' +
  'const Real = Date, t0 = Real.now(), base = new Real(2026, 10, 10, 10, 0, 0).getTime(), now = () => base + (Real.now() - t0); ' +
  'function Fixed(...a) { return new.target ? (a.length ? new Real(...a) : new Real(now())) : new Real(now()).toString(); } ' +
  'Fixed.prototype = Real.prototype; Fixed.now = now; Fixed.parse = Real.parse; Fixed.UTC = Real.UTC; window.Date = Fixed; })();';
async function coreAria(open) {
  fs.mkdirSync(CORE_ARIA_DIR, { recursive: true });
  const used = [];
  const read = async (page, sel) => {
    let last = await page.locator(sel).ariaSnapshot();
    for (let i = 0; i < 20; i++) { await page.waitForTimeout(120); const now = await page.locator(sel).ariaSnapshot(); if (now === last) return now.replace(/\s+$/, '') + '\n'; last = now; }
    return last.replace(/\s+$/, '') + '\n';
  };
  const snap = async (page, name, sel, what) => {
    const file = path.join(CORE_ARIA_DIR, name + '.yml'), rel = 'test/aria-core/' + name + '.yml', got = await read(page, sel);
    used.push(name + '.yml');
    const heads = await page.evaluate(() => Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).filter((e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]')).map((e) => [Number(e.tagName.slice(1)), e.textContent.trim().slice(0, 40)]));
    const skip = heads.findIndex((x, i) => x[0] > (i ? heads[i - 1][0] : 0) + 1);
    ok(skip < 0, 'core aria: ' + what + ': the page\'s headings never skip a level', skip < 0 ? '' : heads.slice(Math.max(0, skip - 1), skip + 1));
    if (process.env.CORE_ARIA_UPDATE) { fs.writeFileSync(file, got); console.log('core aria: recorded ' + rel); return; }
    const want = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    if (want !== null && want !== got) {
      const a = want.split('\n'), b = got.split('\n'); let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
      console.log('core aria: ' + rel + ' differs at line ' + (i + 1) + '\n  expected: ' + (a[i] || '(end)') + '\n  got:      ' + (b[i] || '(end)') + '\n  Changed on purpose? CORE_ARIA_UPDATE=1 CORE_ONLY=aria node test/core.js, and say so in the commit message.');
    }
    ok(want === got, 'core aria: ' + what + ' reads as recorded in ' + rel, want === null ? 'no such file; record it: CORE_ARIA_UPDATE=1 CORE_ONLY=aria node test/core.js' : 'differs');
  };
  const settle = (page, ms) => page.waitForTimeout(ms || 400);
  const typeLines = async (p, lines) => { for (let i = 0; i < lines.length; i++) { if (i) await p.press('#line-' + (i - 1), 'Enter'); await p.fill('#line-' + i, lines[i]); } };
  const press = async (p) => { await p.click('#btn-hint'); await settle(p, 600); };
  // (1) ladder B on an empty sheet the plan can't read: rung 1 says so "for this problem", then the example rung
  let o = await open({ w: 1366, h: 900, voice: true, init: CORE_ARIA_FIX, query: '?set=pool-func-transform-vertical-6' }), p = o.page;
  await press(p);
  await snap(p, 'core-1-door-unknown', '#work', 'the door\'s rung 1 when it can\'t name the first move (the sheet and the door)');
  await snap(p, 'core-1-door-unknown-feedback', '#feedback', 'the door\'s rung 1 when it can\'t name the first move (the feedback)');
  if (await p.evaluate(() => { const d = document.getElementById('btn-hint'); return !!(d && !d.hidden); })) { await press(p); await snap(p, 'core-2-door-example', '#feedback', 'the door\'s example rung'); }
  ok(o.errors.length === 0, 'core aria (1): no page errors', o.errors);
  await o.ctx.close();
  // (2) a named slip with a picture after hint 2: the door again under the newest rung
  o = await open({ w: 1366, h: 768, voice: true, init: CORE_ARIA_FIX, query: '?set=pool-lin-two-step-2' }); p = o.page;
  await p.fill('#line-0', '9x = 32'); await p.click('#btn-check'); await settle(p);
  await press(p); await press(p);
  await snap(p, 'core-3-hint-2-door-again', '#feedback', 'hint 2 on a named slip, with the door again under it');
  ok(o.errors.length === 0, 'core aria (2): no page errors', o.errors);
  await o.ctx.close();
  // (3) K17's card after the door's example and a solve
  o = await open({ w: 1366, h: 900, voice: true, init: CORE_ARIA_FIX, query: '?set=lin-8,pool-lin-two-step-2' }); p = o.page;
  for (let k = 0; k < 4; k++) { if (!(await p.evaluate(() => { const d = document.getElementById('btn-hint'); return !!(d && !d.hidden && !d.disabled); }))) break; await press(p); }
  await typeLines(p, ['5x = 35', 'x = 7']); await p.click('#btn-check'); await settle(p, 600);
  await p.click('#ho-show'); await settle(p);
  await snap(p, 'core-4-hand-off-card', '#ho-card', 'K17\'s card after the door\'s example and a solve');
  ok(o.errors.length === 0, 'core aria (3): no page errors', o.errors);
  await o.ctx.close();
  const extra = fs.readdirSync(CORE_ARIA_DIR).filter((f) => /\.yml$/.test(f) && used.indexOf(f) < 0);
  ok(extra.length === 0, 'core aria: every file in test/aria-core/ is used by a flow', extra);
}

// ---- the fixer's review of version 1 (after the merge with main), on the core page
async function fixerFlows(open) {
  const T = require(path.join(ROOT, 'src/strings.js'));
  const MV = require(path.join(ROOT, 'data/moves.json'));
  const settle = (page, ms) => page.waitForTimeout(ms || 350);
  const txt = (page, sel) => page.evaluate((s2) => { const e = document.querySelector(s2); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
  const press = async (p) => { await p.click('#btn-hint'); await settle(p, 500); };
  const typeLines = async (p, lines) => { for (let i = 0; i < lines.length; i++) { if (i) await p.press('#line-' + (i - 1), 'Enter'); await p.fill('#line-' + i, lines[i]); } };
  // (1) rule 2: the leak guard's second lock runs on an empty sheet too (ladder B's picture and example rungs), counted
  // by wrapping StepCheck.leakCheck after the page started
  {
    const o = await open({ w: 1366, h: 900, query: '?set=expr-13' }), p = o.page;
    await p.evaluate(() => { const S = window.StepCheck, f = S.leakCheck; window.__lc = 0; S.leakCheck = function () { window.__lc++; return f.apply(this, arguments); }; });
    const counts = [];
    for (let k = 0; k < 3; k++) {
      const up = await p.evaluate(() => { const d = document.getElementById('btn-hint'); return !!(d && !d.hidden && !d.disabled); });
      if (!up) break;
      await p.evaluate(() => { window.__lc = 0; });
      await press(p);
      counts.push(await p.evaluate(() => ({ lc: window.__lc, level: (Array.from(document.querySelectorAll('#feedback-body .next [data-fk^="nx-level-"]')).pop() || {}).getAttribute ? Array.from(document.querySelectorAll('#feedback-body .next [data-fk^="nx-level-"]')).pop().getAttribute('data-fk') : '', pic: !!document.querySelector('#feedback-body .next .next-pic'), lines: document.getElementById('line-0').value })));
    }
    const pic = counts.filter((c) => c.level === 'nx-level-3')[0], ex = counts.filter((c) => c.level === 'nx-level-4')[0];
    ok(counts.length >= 2 && counts.every((c) => c.lines === ''), 'empty sheet (expr-13): ladder B ran with nothing written', counts);
    ok(!pic || (pic.pic && pic.lc > 0), 'empty sheet: the picture rung ran the leak guard against the student\'s problem (' + (pic ? pic.lc : 0) + ' calls)', counts);
    ok(!!ex && ex.lc > 0, 'empty sheet: the example rung ran the leak guard against the student\'s problem (' + (ex ? ex.lc : 0) + ' calls)', counts);
    ok(o.errors.length === 0, 'empty sheet leak guard: no page errors', o.errors);
    await o.ctx.close();
  }
  // (2) x = 18/9: rung 1 names "simplify the number", and the example simplifies a fraction (an equation that ends the same way)
  for (const lang of ['en', 'es']) {
    const o = await open({ w: 1366, h: 900, query: '?set=pool-lin-two-step-2&lang=' + lang }), p = o.page;
    await typeLines(p, ['9x = 18', 'x = 18/9']);
    await p.click('#btn-check'); await settle(p);
    const seen = [];
    for (let k = 0; k < 5; k++) {
      const up = await p.evaluate(() => { const d = document.getElementById('btn-hint'); return !!(d && !d.hidden && !d.disabled); });
      if (!up) break;
      await press(p);
      seen.push(await p.evaluate(() => ({ l1: (document.querySelector('#feedback-body .next [data-fk="nx-level-1"]') || {}).textContent || '',
        ex: Array.from(document.querySelectorAll('#feedback-body .next [data-fk="nx-level-4"] .exm-line, #feedback-body .next [data-fk="nx-level-4"] .exm-steps li')).map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
        exP: (document.querySelector('#feedback-body .next [data-fk="nx-level-4"] .ex-problem') || {}).textContent || '' })));
    }
    const mv = MV.filter((m) => m.id === 'simplify-number')[0] || {}, name = lang === 'es' ? mv.es : mv.name, last = seen[seen.length - 1] || { ex: [] };
    ok(seen[0] && name && seen[0].l1.indexOf(name) >= 0 && seen[0].l1.indexOf(T[lang]['door-unknown']) < 0, 'x = 18/9 (' + lang + '): rung 1 names the move "' + name + '"', seen[0] && seen[0].l1.slice(0, 200));
    ok(/^(Solve|Resuelve) \d+x = \d+$/.test(last.exP.replace(/\s+/g, ' ').trim()) && last.ex.some((l) => /\d\/\d/.test(l)), 'x = 18/9 (' + lang + '): the example works an equation to a fraction and simplifies it', last);
    ok(!last.ex.some((l) => /x = 2$/.test(l)) && last.exP.indexOf('25') < 0, 'x = 18/9 (' + lang + '): the example is never the answer x = 2 or the student\'s problem', last);
    ok(o.errors.length === 0, 'x = 18/9 (' + lang + '): no page errors', o.errors);
    await o.ctx.close();
  }
  // (3) "for this problem" on an empty sheet the plan can't read (rung 1), never "for this line"
  for (const lang of ['en', 'es']) {
    const o = await open({ w: 1366, h: 900, query: '?set=pool-func-transform-vertical-6&lang=' + lang }), p = o.page;
    await press(p);
    const l1 = await txt(p, '#feedback-body .next [data-fk="nx-level-1"]');
    ok(l1 === T[lang]['door-unknown-problem'] || l1 === T[lang]['door-unknown-end-problem'], 'empty sheet the plan can\'t read (' + lang + '): rung 1 says "this problem", not "this line"', l1);
    ok(o.errors.length === 0, 'door-unknown-problem (' + lang + '): no page errors', o.errors);
    await o.ctx.close();
  }
  // (4) a note line before the math: the solve's sentence names the line on screen
  {
    const o = await open({ w: 1366, h: 900, query: '?set=pool-lin-two-step-2' }), p = o.page;
    await typeLines(p, ['subtract 7 from both sides', '9x = 18', 'x = 2']);
    await p.click('#btn-check'); await settle(p, 500);
    const mv = await txt(p, '.cele__move');
    ok(!mv || /\bLine 2\b/.test(mv), 'a note line, then 9x = 18: the solve\'s sentence says line 2 (the move\'s line on screen)', mv);
    ok(!!mv, 'a note line, then the work: the solve names one move', mv);
    ok(o.errors.length === 0, 'note line number: no page errors', o.errors);
    await o.ctx.close();
  }
  // (5) the door again under the newest rung: a slip with a picture at both widths; one door in the window at a time
  for (const sz of [{ w: 1366, h: 768 }, { w: 390, h: 844, touch: true }]) {
    const o = await open(Object.assign({ query: '?set=pool-lin-two-step-2' }, sz)), p = o.page;
    await p.fill('#line-0', '9x = 32'); await p.click('#btn-check'); await settle(p, 500);
    if (sz.touch) ok(await p.evaluate(() => { const k = document.getElementById('keys'); return !k || getComputedStyle(k).display === 'none'; }), sz.w + ': the math keys step aside on Check (phone)');
    const views = [];
    for (let k = 0; k < 2; k++) {
      await press(p); await settle(p, 300);
      views.push(await p.evaluate(() => {
        const inWin = (el) => { if (!el || el.hidden || !el.getClientRects().length) return false; if (el.closest('.is-quiet:not(:focus-within)')) return false;   /* ("Marked Work": a quiet copy is clipped to 1 px; its button's own box is not what shows) */ for (let q = el; q; q = q.parentElement) { if (q.hidden) return false; } const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.top >= 0 && r.bottom <= innerHeight; };
        const a = document.getElementById('btn-hint'), b = document.getElementById('btn-hint-again');
        return { door: inWin(a), again: inWin(b), againThere: !!(b && !document.getElementById('door-again').hidden), label: b ? b.textContent : '', doorLabel: a ? a.textContent : '' };
      }));
    }
    ok(views.every((v) => v.againThere && v.label === v.doorLabel), sz.w + ': after each hint, the door again sits under the newest rung with the door\'s own words', views);
    ok(views.every((v) => (v.door ? 1 : 0) + (v.again ? 1 : 0) <= 1), sz.w + ': never two doors in the window', views);
    ok(views.every((v) => v.door || v.again), sz.w + ': a door is in the window after each hint', views);
    // by keyboard: from the newest hint, the next Tab past its own dotted math words is the door again
    const tab = await p.evaluate(() => { const hs = document.querySelectorAll('#feedback-body [data-fk^="hint-"]'); const last = hs[hs.length - 1]; if (last) last.focus(); return !!last; });
    let fid = '';
    for (let k = 0; tab && k < 6; k++) {
      await p.keyboard.press('Tab');
      fid = await p.evaluate(() => { const a = document.activeElement; return a ? (a.classList.contains('gl-term') ? 'gl-term' : a.id || a.tagName + '.' + a.className) : ''; });
      if (fid !== 'gl-term') break;
    }
    ok(!tab || fid === 'btn-hint-again', sz.w + ': one Tab from the newest hint (past its dotted math words) reaches the door again', fid);
    if (sz.touch) {
      await p.focus('#line-0'); await settle(p, 200);
      ok(await p.evaluate(() => { const k = document.getElementById('keys'); return !!k && getComputedStyle(k).display !== 'none'; }), sz.w + ': the math keys come back when a line takes the focus');
    }
    ok(o.errors.length === 0, sz.w + ': door again: no page errors', o.errors);
    await o.ctx.close();
  }
  // (6) a graph story: Check and the door right under the lines, over the grid
  for (const sz of [{ w: 1366, h: 768 }, { w: 390, h: 844, touch: true }]) {
    const o = await open(Object.assign({ query: '?set=pool-sys-graph-solve-1' }, sz)), p = o.page;
    const g = await p.evaluate(() => { const c = document.getElementById('btn-check').getBoundingClientRect(), gp = document.getElementById('grid-panel'), gr = gp && !gp.hidden ? gp.getBoundingClientRect() : null; return { check: c.bottom + scrollY, grid: gr ? gr.top + scrollY : null, ih: innerHeight }; });
    ok(g.grid !== null && g.check < g.grid, sz.w + ': a graph story: Check comes before the grid', g);
    ok(o.errors.length === 0, sz.w + ': graph story: no page errors', o.errors);
    await o.ctx.close();
  }
  // (7) K17's card (version 1's per-problem card): a clean solve is "Done with no help asked"; the door's example rung,
  // then the solve, names "What's next? step 4" (moved here from test/e2e.js dec-3, which runs on the full page)
  {
    const o = await open({ w: 1366, h: 900, query: '?set=lin-8,pool-lin-two-step-2' }), p = o.page;
    for (let k = 0; k < 4; k++) { const up = await p.evaluate(() => { const d = document.getElementById('btn-hint'); return !!(d && !d.hidden && !d.disabled); }); if (!up) break; await press(p); }
    const ex = await p.evaluate(() => !!document.querySelector('#feedback-body .next [data-fk="nx-level-4"] .ex-problem'));
    await typeLines(p, ['5x = 35', 'x = 7']); await p.click('#btn-check'); await settle(p, 500);
    await p.click('#ho-show'); await settle(p);
    const card = await txt(p, '#ho-card');
    ok(ex && /done with help: [^.]*What's next\? step 4/.test(card) && !/Done with no help asked/.test(card), 'K17 card: the door\'s example, then the solve: "done with help: What\'s next? step 4"', card.slice(0, 300));
    ok(o.errors.length === 0, 'K17 card (help): no page errors', o.errors);
    await o.ctx.close();
    const o2 = await open({ w: 1366, h: 900, query: '?set=lin-8' }), p2 = o2.page;
    await typeLines(p2, ['5x = 35', 'x = 7']); await p2.click('#btn-check'); await settle(p2, 500);
    await p2.click('#ho-show'); await settle(p2);
    const card2 = await txt(p2, '#ho-card');
    ok(/Done with no help asked/.test(card2), 'K17 card: a clean solve: "Done with no help asked"', card2.slice(0, 300));
    await o2.ctx.close();
  }
  // (8) the teacher page on the core build: no card code reader and no Unit (the core page makes no code and reads no
  // ?unit=), the two makers named apart, words true on the core page
  {
    const o = await open({ w: 1366, h: 900, teacher: true }), p = o.page;
    await settle(p, 400);
    const tp = await p.evaluate(() => ({ sp: window.StepCheckStudentPage, cc: !!document.getElementById('cc-panel'), unit: !!document.getElementById('lk-unit'),
      maker: (document.getElementById('maker-title') || {}).textContent || '', lk: (document.getElementById('lk-title') || {}).textContent || '', sub: (document.querySelector('#lk .t-sub') || {}).textContent || '' }));
    ok(tp.sp && tp.sp.core === true && tp.sp.cardcode === false && tp.sp.pacing === false, 'teacher page: it knows the student page at / is the core page', tp.sp);
    ok(!tp.cc, 'teacher page (core build): no "Read a card code" (the core card makes no code)', tp);
    ok(!tp.unit, 'teacher page (core build): no Unit picker (the core page reads no ?unit=)', tp);
    ok(tp.maker && tp.lk && tp.maker.trim() !== tp.lk.trim() && !/Make a link for (your|my) class/.test(tp.maker), 'teacher page: the two link makers have names apart', [tp.maker, tp.lk]);
    ok(tp.sub && !/Practice tab/.test(tp.sub) && !/unit/i.test(tp.sub), 'teacher page (core build): the maker\'s words say nothing the core page does not do', tp.sub);
    // step R9, "Start at problem": the core page reads from=, so its link keeps the whole list and says where to start;
    // and the two options only the core page reads ("Large text", "A worked example first") are offered here
    await p.click('#t-unit li:nth-child(4) button');
    await p.click('#t-skill li:first-child button');
    await p.waitForSelector('#t-from');
    const ids = await p.$$eval('.mk-problems input[type="checkbox"]', (els) => els.slice(0, 4).map((e) => e.id));
    for (const id of ids) await p.check('#' + id);
    await p.selectOption('#t-from', '3');
    await p.waitForFunction(() => /^Students start at problem 3 of 4\./.test(document.getElementById('t-from-note').textContent));
    await p.check('#t-large');
    await p.check('#t-example');
    const mk = await p.evaluate(() => ({ link: document.getElementById('t-set-link').value, note: document.getElementById('t-from-note').textContent, large: !!document.getElementById('t-large'), example: !!document.getElementById('t-example'), path: document.getElementById('t-path').textContent }));
    ok(/[?&]set=([a-z0-9-]+,){3}[a-z0-9-]+&from=3&example=1&text=large$/.test(mk.link) && mk.note === 'Students start at problem 3 of 4. Problems 1 to 2 are still in the list.',
      'teacher page (core build): "Start at problem" 3 keeps the four problems in the link and adds from=3, which the core page reads; "Large text" and "A worked example first" are offered and written', mk);
    ok(/→ problems 3 to 4/.test(mk.path), 'teacher page (core build): the pick path names the problems the students do (3 to 4)', mk.path);
    ok(o.errors.length === 0, 'teacher page (core build): no page errors', o.errors);
    await o.ctx.close();
  }
}

browser().then(() => {
  console.log('Core: ' + checks + ' checks: ' + (failed ? failed + ' failed' : 'all pass'));
  process.exit(failed ? 1 : 0);
}, (e) => { console.log('FAIL core: ' + e.message); process.exit(1); });
