/*
 * End-to-end test of the built page in Chromium, with and without a mock of Claude's `sample` capability,
 * plus the teacher page and the hidden dev page for the pictures (dist/pictures-dev.html).
 * Usage: node test/e2e.js   (screenshots go to test/screens/)
 */
const fs = require('fs');
const path = require('path');
const SKILL_NAME = Object.fromEntries(require('../data/skills.json').map((s) => [s.id, s.name]));
const ES_SKILLS = require('../data/skills-es.json');
// Use the Playwright that matches the preinstalled Chromium; fall back to a local install elsewhere.
let chromium;
try { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); } catch (e) { ({ chromium } = require('playwright')); }

const ROOT = path.join(__dirname, '..');
const SHOTS = path.join(__dirname, 'screens');
fs.mkdirSync(SHOTS, { recursive: true });
const content = fs.readFileSync(path.join(ROOT, 'dist', 'algebra-step-checker.html'), 'utf8');
// Same kind of skeleton the Artifact host wraps around the page.
const page_html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<style>:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif;background:#fafaf9}img{max-width:100%}[hidden]{display:none!important}</style>' +
  '</head><body>' + content + '</body></html>';
// The hidden dev page for the pictures: a complete document, loaded as it is.
const devHtml = fs.readFileSync(path.join(ROOT, 'dist', 'pictures-dev.html'), 'utf8');
const MATHJS = path.join(ROOT, 'node_modules/mathjs/lib/browser/math.js');
const FONT_DIR = path.join(ROOT, 'node_modules/@fontsource');
const fontCss = [
  ['Lexend', 400, 'normal', 'lexend/files/lexend-latin-400-normal.woff2'],
  ['Lexend', 600, 'normal', 'lexend/files/lexend-latin-600-normal.woff2'],
  ['Lexend', 700, 'normal', 'lexend/files/lexend-latin-700-normal.woff2'],
  ['Bricolage Grotesque', 500, 'normal', 'bricolage-grotesque/files/bricolage-grotesque-latin-500-normal.woff2'],
  ['Bricolage Grotesque', 700, 'normal', 'bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff2'],
  ['Caveat', 600, 'normal', 'caveat/files/caveat-latin-600-normal.woff2']
].map(([fam, w, st, f]) => `@font-face{font-family:'${fam}';font-weight:${w};font-style:${st};font-display:swap;src:url(https://fonts.gstatic.com/local/${f}) format('woff2')}`).join('\n');

const MOCK = `
(() => {
  const calls = window.__calls = [];
  let exampleCalls = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const sample = async () => ({ text: 'ok', truncated: false, modelTierApplied: 'default' });
  sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 5, maxInputBytes: 20000000, mediaTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] }, tools: { maxCount: 8 } });
  sample.json = async (input, opts) => {
    opts = opts || {};
    let kind = 'other';
    if (input.includes('Transcribe the math EXACTLY')) kind = 'transcribe';
    else if (input.includes('Write the PROBLEM exactly')) kind = 'problem';   // a photo of the problem (Part B)
    else if (input.includes('Write a SHORT worked example')) kind = 'example';
    else if (input.includes('guiding question')) kind = 'hint1';
    else if (input.includes('specific nudge')) kind = 'hint2';
    else if (input.includes('explained one step')) kind = 'explain';
    else if (input.includes('why two terms go together')) kind = 'why';
    calls.push({ kind, task: opts.task, modelTier: opts.modelTier, images: !!opts.images, input });
    await wait(window.__aiDelay || 400);   // a test can make the coach slow (the rapid-hints clock check)
    if (opts.signal && opts.signal.aborted) throw { code: 'cancelled', message: 'stopped' };
    if (window.__failNext) { window.__failNext = false; throw { code: 'rate_limited', message: 'slow down' }; }
    switch (kind) {
      case 'transcribe': return { problem: null, lines: ['2x + 3 = 14', '2x = 11', 'x = 5.5'], unclear: [1] };
      case 'problem': return window.__problemReply || { problem: 'Solve 3x + 5x + 4 = 20', sure: true };
      case 'hint1': return { misconception: 'distribute-partial', message: 'In line 1, the 2 is outside the parentheses. Which terms inside should it multiply?' };
      case 'hint2': return window.__hint2 ? { misconception: 'sign-slip', message: window.__hint2 } : { misconception: 'distribute-partial', message: 'Look at the 3 in line 1. So x = 4.' };
      case 'example':
        exampleCalls++;
        if (exampleCalls === 1) return { misconception: 'distribute-partial', example_problem: 'Solve 3(x - 2) = 9', example_steps: ['3x - 2 = 9', 'x = 11/3'], point: 'See the 3?' };
        return { misconception: 'distribute-partial', example_problem: 'Solve 3(x - 2) = 9', example_steps: ['3x - 6 = 9', '3x = 15', 'x = 5'], point: 'Notice that the 3 multiplies both the x and the 2.' };
      case 'explain': return { verdict: 'good', feedback: 'Yes! Subtracting 6 from both sides keeps the equation balanced.' };
      case 'why': return { verdict: 'good', feedback: 'Yes! 3x and −x are both x terms, so they count the same thing.' };
      default: return {};
    }
  };
  window.claude = { use: async (name) => { await wait(50); return name === 'sample' ? sample : null; } };
})();`;

const results = [];
const T0 = Date.now();
function dbg(m) { if (process.env.VERBOSE) console.log(((Date.now() - T0) / 1000).toFixed(1) + 's ' + m); }
function ok(name, cond, detail) {
  results.push({ name, pass: !!cond, detail: cond ? '' : (detail || '') });
  if (process.env.VERBOSE) console.log((cond ? 'pass ' : 'FAIL ') + name);
}

// Step N: the page's default check-up is the quick one (diagnostic.mode 'quick'). Every check written before it runs the
// full check-up, through this init script (it wraps an opts.init override of the same config, if there is one); the quick
// check-up's own checks (4v) pass { mode: 'quick' } and get the page's default.
const FULL_MODE = '(() => { const prev = Object.getOwnPropertyDescriptor(window, "StepCheckTreeConfig"); let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return prev && prev.get ? prev.get() : c; }, set(v) { if (v && v.diagnostic) v.diagnostic.mode = "full"; if (prev && prev.set) prev.set(v); else c = v; } }); })();';
// "Read aloud" (six improvements, Part 1): headless Chromium has speechSynthesis with no voices, so the page would wait
// speech.voiceWaitMs and then show its "needs a voice" line, in the middle of whatever a check is doing. Every check that
// is not about reading aloud runs with no speech in the browser instead: the same line, there from the start. The
// read-aloud checks (4x) pass { speech: true } and bring their own mocked speechSynthesis (and the real wait, by the clock).
const NO_SPEECH = '(() => { try { Object.defineProperty(window, "speechSynthesis", { configurable: true, get() { return undefined; } }); } catch (e) { /* as it is */ } })();';
async function newPage(browser, opts) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, colorScheme: opts.dark ? 'dark' : 'light', deviceScaleFactor: opts.scale || 1,
    forcedColors: opts.forced ? 'active' : 'none', reducedMotion: opts.reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.route('https://artifact.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: page_html }));
  await page.route('https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(MATHJS) }));
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: fontCss }));
  await page.route('https://fonts.gstatic.com/local/**', async (r) => {
    const rel = r.request().url().split('/local/')[1];
    if (opts.fontDelay) await new Promise((res) => setTimeout(res, opts.fontDelay));   // fonts that arrive late, as on a slow runner
    r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(FONT_DIR, rel)) });
  });
  if (opts.mock) await page.addInitScript(MOCK);
  if (!opts.speech) await page.addInitScript(NO_SPEECH);
  if (opts.init) await page.addInitScript(opts.init);   // a script that runs before the page's own (a config override)
  if (opts.mode !== 'quick') await page.addInitScript(FULL_MODE);   // step N: the checks written for the full check-up run it (4h, 4o, the plan)
  if (opts.before) { await page.route('https://other.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p id="other">another page</p>' })); await page.goto('https://other.test/'); }   // a page before the app in the history
  if (opts.clock) await page.clock.install({ time: new Date('2026-10-01T09:00:00Z') });   // timers move only when the test says
  dbg('goto');
  await page.goto('https://artifact.test/' + (opts.query || ''), { waitUntil: 'domcontentloaded' });
  dbg('loaded');
  await page.waitForSelector('#row-0', { state: /#(map|branch-|skill-)/.test(opts.query || '') ? 'attached' : 'visible' });   // a tree link opens the tree tab (Part A)
  dbg('rows');
  await page.evaluate(() => Promise.race([document.fonts.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))]));
  dbg('fonts');
  return { page, ctx, errors };
}

async function text(page, sel) { return (await page.textContent(sel)) || ''; }
// The student tree (Part A: src/tree-explorer.js student mode on the tree tab). A skill shows only in its own region's
// climb, so a check that reads or taps a skill first shows that region through its hash link (#branch-…), the way a
// shared link opens it; the tree tab opens first if it is hidden (switching tabs only hides and shows).
const SKILL_UNIT = Object.fromEntries(require('../data/skills.json').map((s) => [s.id, s.unit]));
async function treeShow(page, id) {
  await page.evaluate((u) => {
    if (document.getElementById('view-tree').hidden) document.getElementById('view-tab-tree').click();
    if (!document.querySelector('#tree-explorer .te-branch[data-unit="' + u + '"]')) location.hash = '#branch-' + u;
  }, SKILL_UNIT[id]);
  await page.waitForSelector('#tree-explorer .tree-node[data-id="' + id + '"]', { state: 'visible' });
}
// tap a skill on the tree: its panel opens in the drawer
async function treeOpen(page, id) {
  await treeShow(page, id);
  await page.click('#tree-explorer .tree-node[data-id="' + id + '"]');
  await page.waitForFunction((x) => document.getElementById('tree-explorer').getAttribute('data-shown') === '#skill-' + x && !!document.getElementById('tree-details'), id);
}
// every skill's state as the tree shows it ({ id: status }), region by region; the tab that was open comes back after
async function treeAllStatus(page) {
  const onPractice = await page.evaluate(() => document.getElementById('view-tree').hidden);
  const out = {};
  for (const u of Array.from(new Set(Object.values(SKILL_UNIT)))) {
    const one = Object.keys(SKILL_UNIT).find((id) => SKILL_UNIT[id] === u);
    await treeShow(page, one);
    Object.assign(out, await page.evaluate(() => Object.fromEntries(Array.from(document.querySelectorAll('#tree-explorer .tree-node')).map((b) => [b.dataset.id, b.dataset.status]))));
  }
  if (onPractice) await page.click('#view-tab-practice');
  return out;
}
const doneOf = (all) => Object.keys(all).filter((id) => all[id] === 'done').sort();
// a skill's state as the tree shows it (data-status), read on the tree tab; the tab that was open comes back after
async function treeStatus(page, id, withText) {
  const onPractice = await page.evaluate(() => document.getElementById('view-tree').hidden);
  await treeShow(page, id);
  const v = await page.$eval('#tree-explorer .tree-node[data-id="' + id + '"]', (b, w) => w ? b.dataset.status + '|' + b.textContent : b.dataset.status, !!withText);
  if (onPractice) await page.click('#view-tab-practice');
  return v;
}
// A bank problem solved on the page the way a student does: its solution lines, then Check (a meaning question, Part 4
// item 14: then its own words saved). A one-word classification
// (extension 7) is solved only once its reason is picked too: the right reason is worked out here in Node with the engine
// (the page never marks it before the pick) and put into words with src/strings.js the way src/app.js does, then the radio
// with that label is picked and "Check my reason" pressed.
async function solveOnPage(page, prob, lang) {
  for (let i = 0; i < prob.solution.length; i++) { if (i) await page.click('#btn-add'); await page.fill('#line-' + i, prob.solution[i]); }
  await page.click('#btn-check');
  const ENG = require('../src/engine.js'), STR = require('../src/strings.js');
  const r = ENG.check(prob.target || prob.text, prob.solution);
  // a meaning question (Part 4, item 14) is solved once the student's own words are saved
  if (r && r.ok && r.problem && r.problem.kind === 'interpret') {
    await page.waitForSelector('#in-words');
    await page.fill('#in-words', 'It means the part that fits the story');
    await page.click('[data-fk="in-words-save"]');
    await page.waitForSelector('.in-words.is-saved');
    return;
  }
  if (!(r && r.ok && r.problem && r.problem.kind === 'classify' && r.reasons && r.reasons.length)) return;
  const right = r.reasons.find((x) => x.right);
  const table = STR[lang || 'en'] || STR.en;
  const words = ENG.fillMessage(table[right.key] != null ? table[right.key] : STR.en[right.key], right.params);
  await page.waitForSelector('input[name="cl-why"]');
  const id = await page.$$eval('input[name="cl-why"]', (rs, w) => {
    const hit = rs.find((x) => { const l = document.querySelector('label[for="' + x.id + '"]'); return l && l.textContent.trim() === w; });
    return hit ? hit.id : null;
  }, words);
  if (!id) throw new Error('solveOnPage: no reason labeled "' + words + '" for ' + prob.id);
  await page.check('#' + id);
  await page.click('[data-fk="cl-why-check"]');
  await page.waitForSelector('.cl-why.is-done');
}
// The skills "Next on your path" and the day's quest start from on a new visit, the way the page works them out
// (gamePath in src/app.js: GM.path over the catalog, the Regents weights and each skill's status), with the skills in
// `stuck` left out the way the wheel-spinning guard leaves them out.
function pathOnNewVisit(stuck) {
  const GMN = require('../src/game.js'), PGN = require('../src/progress.js'), PDN = require('../src/problems.js'), MAPN = require('../data/skills.json');
  const cat = PGN.catalog(MAPN, PDN.problems, PDN.typedSkillIds || []), prog = PGN.init();
  const d = new Date(), today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  return GMN.path(cat.ids, GMN.weights(MAPN), (id) => PGN.status(cat, prog, id, today), (id) => (stuck || []).indexOf(id) >= 0);
}
// What the first n lines show next to them: the row's status class, the icon (its first path), the
// screen-reader label and the short note. The icons are the check mark and the "!" of src/app.js.
const ICON_CHECK = 'M4 12.5l5 5L20 6.5', ICON_LOOK = 'M12 5v9';
async function marks(page, n) {
  return page.evaluate((n) => Array.from({ length: n }, (_, i) => {
    const row = document.getElementById('row-' + i), mark = document.getElementById('mark-' + i);
    const p = mark && mark.querySelector('.ico svg path');
    return {
      status: ['ok', 'side', 'wrong', 'unreadable'].filter((s) => row.classList.contains('is-' + s)).join(','),
      icon: p ? p.getAttribute('d') : null,
      sr: (mark && mark.querySelector('.sr-only') || {}).textContent || '',
      note: (row.querySelector('.row-note') || {}).textContent || ''
    };
  }), n);
}
const isOkMark = (m) => m.status === 'ok' && m.icon === ICON_CHECK && m.sr === 'Correct step' && m.note === '';
// since small steps section 1 a flagged line is only marked: the look icon, "look again", and the screen-reader words name the line (and the part)
const isWrongMark = (m) => m.status === 'wrong' && m.icon === ICON_LOOK && /^Take another look at line \d+(, at .+)?\.$/.test(m.sr) && m.note === 'look again';
// Section 1 of small steps: the first check marks the line, names the slip and opens the coach box (the picture card, the
// hint ladder waiting behind "I'd like a hint"); the third try (an edit, then Check) on the same line that doesn't work
// opens the warm-up. (tries.name in src/steps-config.js: 1 now, 2 in part 1.) These helpers walk that flow.
async function flaggedIndex(page) { return page.evaluate(() => { const r = document.querySelector('.row.is-wrong'); return r ? Number(r.id.slice(4)) : -1; }); }
// a try that leaves the flagged line as it is (the same text, edited): one more try on the same spot
async function tryAgain(page) { const i = await flaggedIndex(page); if (i < 0) return; const v = await page.inputValue('#line-' + i); await page.fill('#line-' + i, v.trimEnd() + ' '); await page.click('#btn-check'); }
// the student asks for a hint: "I'd like a hint" in the coach box (pm-hint; look-hint when the line is only marked)
async function askHint(page) { await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]'); await page.waitForSelector('text=Hint 1'); }
// through the warm-up without answering: skip each question, then back to the problem
// skip the three warm-up questions; a skip shows the item's answer first ("Answer" tag), so each step is recorded
async function warmThrough(page) {
  const shown = [];
  for (let i = 0; i < 3; i++) {
    await page.click('[data-fk="warm-skip"]');
    shown.push(await page.evaluate(() => { const a = document.querySelector('.warm-shown'), m = document.querySelector('[data-fk="warm-msg"]'); return (m ? m.textContent : '') + '|' + (a ? a.textContent : ''); }));
    await page.click(i < 2 ? '[data-fk="warm-next"]' : '[data-fk="warm-back"]');
  }
  return shown;
}

// A page from a running server/index.js (math.js and fonts served locally, as in newPage).
async function serverPage(browser, url, opts) {
  opts = opts || {};
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, colorScheme: opts.dark ? 'dark' : 'light', deviceScaleFactor: opts.scale || 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  // A 404 the test asks for (an unknown class code, a deleted class) is expected; anything else is an error.
  page.on('console', (m) => { if (m.type() === 'error' && !/status of 404/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route('https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(MATHJS) }));
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: fontCss }));
  await page.route('https://fonts.gstatic.com/local/**', (r) => {
    const rel = r.request().url().split('/local/')[1];
    r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(FONT_DIR, rel)) });
  });
  if (opts.mode !== 'quick') await page.addInitScript(FULL_MODE);   // step N, as in newPage
  await page.addInitScript(NO_SPEECH);   // as in newPage
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => Promise.race([document.fonts.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))]));
  return { page, ctx, errors };
}

// The dev page for the pictures, served like the main page (math.js and fonts served locally).
// opts.forced emulates forced colors (Windows high contrast).
async function devPage(browser, opts) {
  opts = opts || {};
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, colorScheme: opts.dark ? 'dark' : 'light',
    forcedColors: opts.forced ? 'active' : 'none', deviceScaleFactor: opts.scale || 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.route('https://dev.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: devHtml }));
  await page.route('https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(MATHJS) }));
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: fontCss }));
  await page.route('https://fonts.gstatic.com/local/**', (r) => {
    const rel = r.request().url().split('/local/')[1];
    r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(FONT_DIR, rel)) });
  });
  await page.goto('https://dev.test/pictures-dev.html' + (opts.query || ''), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#pd-out article[data-done="1"]');
  await page.evaluate(() => Promise.race([document.fonts.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))]));
  return { page, ctx, errors };
}
// Type an expression into the dev page's labelled box with the keyboard and wait until it is drawn.
async function devDraw(page, expr) {
  const before = await page.$eval('#pd-out', (o) => Number(o.dataset.render));
  await page.getByLabel('Expression', { exact: true }).focus();
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.type(expr);
  await page.keyboard.press('Enter');
  await page.waitForFunction(([e, n]) => {
    const o = document.getElementById('pd-out'), a = o.querySelector('article');
    return Number(o.dataset.render) > n && a && a.dataset.expr === e && a.dataset.done === '1';
  }, [expr, before]);
}
// Every picture on the dev page: what it is, what it says, and its shapes counted by data-term and data-sign.
function devFigures() {
  return Array.from(document.querySelectorAll('#pd-out figure[data-pic]')).map((f) => {
    const svg = f.querySelector('svg'), counts = {};
    if (svg) svg.querySelectorAll('[data-term]').forEach((e) => { const k = e.getAttribute('data-term') + '|' + (e.getAttribute('data-sign') || ''); counts[k] = (counts[k] || 0) + 1; });
    const neg = svg ? Array.from(svg.querySelectorAll('g.tile--neg')) : [], pos = svg ? Array.from(svg.querySelectorAll('g.tile--pos')) : [];
    return {
      pic: f.dataset.pic, state: f.dataset.state, like: f.dataset.like || null, variant: f.dataset.variant || '', extra: f.dataset.opts ? JSON.parse(f.dataset.opts) : null,
      width: Number(f.dataset.width), ok: f.dataset.ok === '1', reason: f.dataset.reason || null,
      svgs: f.querySelectorAll('svg').length, role: svg && svg.getAttribute('role'), label: svg && svg.getAttribute('aria-label'),
      desc: (f.querySelector('.pd-desc span[lang]') || {}).textContent || '', why: (f.querySelector('.pd-why') || {}).textContent || '',
      descHidden: !svg || (f.querySelector('.pd-desc') || { getAttribute: () => null }).getAttribute('aria-hidden') === 'true',
      counts, neg: neg.length, pos: pos.length,
      negMarked: neg.every((g) => g.querySelector('.tile__minus') && g.querySelectorAll('.tile__hatch').length > 0),
      posClean: pos.every((g) => !g.querySelector('.tile__minus') && !g.querySelector('.tile__hatch'))
    };
  });
}
// The colors of every tile on the dev page, as the browser computes them, and the background behind the picture.
function devTileColors() {
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c)) return c; }
    return 'rgb(255, 255, 255)';
  };
  return Array.from(document.querySelectorAll('#pd-out figure[data-pic="tiles"] svg g.tile:not(.tile--empty)')).map((g) => {
    const face = getComputedStyle(g.querySelector('.tile__face')), minus = g.querySelector('.tile__minus'), hatch = g.querySelector('.tile__hatch');
    return {
      kind: /tile--(x2|x|1)\b/.exec(g.getAttribute('class'))[1], neg: g.classList.contains('tile--neg'), bg: bgOf(g.closest('figure')), face: face.fill, edge: face.stroke,
      hatch: hatch ? getComputedStyle(hatch).stroke : null, minus: minus ? getComputedStyle(minus).fill : null,
      back: minus ? getComputedStyle(minus.previousElementSibling).fill : null
    };
  });
}
// Geometry of every picture on the dev page, with the real fonts: text inside its picture and its chip, no text over
// other text; on number lines the tick labels are painted last (on their patches), no jump runs through a jump
// label, no arrowhead hides under a label or the end ring, and the start dot is painted over the end ring.
function devGeometry() {
  const out = [];
  const inter = (a, b, pad) => a.x < b.x + b.width - pad && b.x < a.x + a.width - pad && a.y < b.y + b.height - pad && b.y < a.y + a.height - pad;
  const inBox = (p, b) => p.x > b.x + 0.5 && p.x < b.x + b.width - 0.5 && p.y > b.y + 1 && p.y < b.y + b.height - 1;
  document.querySelectorAll('#pd-out figure[data-pic] svg').forEach((svg) => {
    const fig = svg.closest('figure'), where = fig.closest('article').dataset.expr + ' ' + fig.dataset.pic + ' ' + fig.dataset.state + (fig.dataset.like ? ' ' + fig.dataset.like : '');
    const vb = svg.viewBox.baseVal, texts = Array.from(svg.querySelectorAll('text')).map((t) => ({ t, b: t.getBBox() }));
    texts.forEach(({ t, b }) => {
      if (b.x < -0.5 || b.y < -0.5 || b.x + b.width > vb.width + 0.5 || b.y + b.height > vb.height + 0.5) out.push(where + ': text "' + t.textContent + '" outside the picture');
      const g = t.parentNode;
      if (g.classList.contains('pic-chip') && !g.classList.contains('pic-chip--plain')) {
        const r = g.querySelector('.pic-chip__box').getBBox();
        if (b.x < r.x - 0.5 || b.x + b.width > r.x + r.width + 0.5 || b.y < r.y - 0.5 || b.y + b.height > r.y + r.height + 0.5) out.push(where + ': chip text "' + t.textContent + '" past its box');
      }
    });
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      if (inter(texts[i].b, texts[j].b, 1)) out.push(where + ': "' + texts[i].t.textContent + '" and "' + texts[j].t.textContent + '" overlap');
    }
    if (fig.dataset.pic !== 'numberLine') return;
    const labels = svg.querySelector('.pic-nl__labels');
    if (!labels || svg.lastElementChild !== labels) out.push(where + ': tick labels not painted last');
    const jumpLabels = Array.from(svg.querySelectorAll('.pic-nl__jump-label')).map((t) => ({ t: t.textContent, b: t.getBBox() }));
    const tickLabels = Array.from(svg.querySelectorAll('.pic-nl__tick-label')).map((t) => ({ t: t.textContent, b: t.getBBox() }));
    svg.querySelectorAll('path.pic-nl__jump').forEach((p) => {
      const len = p.getTotalLength(), own = p.parentNode.querySelector('.pic-nl__jump-label').textContent, hit = {};
      for (let s = 0; s <= len; s += 0.5) { const pt = p.getPointAtLength(s); jumpLabels.forEach((l) => { if (inBox(pt, l.b)) hit[l.t] = 1; }); }
      if (Object.keys(hit).length) out.push(where + ': jump ' + own + ' runs through the label ' + Object.keys(hit).join(', '));
    });
    const end = svg.querySelector('.pic-nl__end'), start = svg.querySelector('.pic-nl__start');
    svg.querySelectorAll('.pic-nl__arrow').forEach((a) => {
      const pts = a.getAttribute('points').split(' ').map((q) => { const v = q.split(',').map(Number); return { x: v[0], y: v[1] }; });
      const own = a.parentNode.querySelector('.pic-nl__jump-label').textContent;
      jumpLabels.concat(tickLabels).forEach((l) => { if (pts.some((pt) => inBox(pt, l.b))) out.push(where + ': the arrowhead of ' + own + ' is under the label ' + l.t); });
      if (end && (a.compareDocumentPosition(end) & Node.DOCUMENT_POSITION_FOLLOWING)) out.push(where + ': the end ring is painted over the arrowhead of ' + own);
    });
    if (end && start && (end.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_PRECEDING)) out.push(where + ': the end ring is painted over the start dot');
  });
  return out;
}
// The frames around parentheses on the dev page: frame, minus tab and "1 of 3" badge colors, and the page behind.
function devFrameColors() {
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c)) return c; }
    return 'rgb(255, 255, 255)';
  };
  return Array.from(document.querySelectorAll('#pd-out figure[data-pic="tiles"][data-state="written"] svg g.pic-bracket')).map((g) => {
    const cs = (sel, prop) => { const e = g.querySelector(sel); return e ? getComputedStyle(e)[prop] : null; };
    return { bg: bgOf(g.closest('figure')), frame: cs('.pic-bracket__frame', 'stroke'), tab: cs('.pic-bracket__tab', 'fill'), tabEdge: cs('.pic-bracket__tab', 'stroke'),
      minus: cs('.pic-bracket__minus', 'fill'), badge: cs('.pic-bracket__badge', 'fill'), badgeEdge: cs('.pic-bracket__badge', 'stroke'), badgeText: cs('.pic-bracket__badge-text', 'fill'),
      minusW: Number((g.querySelector('.pic-bracket__minus') || { getAttribute: () => 0 }).getAttribute('width')),
      tileMinusW: Math.max(...Array.from(g.ownerSVGElement.querySelectorAll('.tile__minus')).map((m) => Number(m.getAttribute('width')))) };
  });
}
// frame parts below 3:1 (badge text below 4.5:1), or a group minus sign no bigger than a tile's
function lowFrames(list) {
  const low = [];
  list.forEach((c, i) => {
    if (!(contrast(c.frame, c.bg) >= 3)) low.push(i + ' frame ' + contrast(c.frame, c.bg).toFixed(2));
    if (!(contrast(c.tabEdge, c.bg) >= 3)) low.push(i + ' tab edge ' + contrast(c.tabEdge, c.bg).toFixed(2));
    if (!(contrast(c.minus, c.tab) >= 3)) low.push(i + ' minus ' + contrast(c.minus, c.tab).toFixed(2));
    if (!(contrast(c.badgeEdge, c.bg) >= 3)) low.push(i + ' badge edge ' + contrast(c.badgeEdge, c.bg).toFixed(2));
    if (!(contrast(c.badgeText, c.badge) >= 4.5)) low.push(i + ' badge text ' + contrast(c.badgeText, c.badge).toFixed(2));
    if (!(c.minusW > c.tileMinusW)) low.push(i + ' minus ' + c.minusW + ' px, a tile minus ' + c.tileMinusW + ' px');
  });
  return low;
}
// WCAG contrast ratio of two computed colors ("rgb(r, g, b)"); NaN when either is missing, so a check of >= 3 fails
function contrast(a, b) {
  const lum = (rgb) => {
    const m = String(rgb).match(/[\d.]+/g);
    if (!/^rgba?\(/.test(String(rgb)) || !m || m.length < 3) return NaN;
    const c = m.slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}


// ------------------------------------------------ the picture helper ("Explore with pictures", V2)
// What the panel shows, read in the page: prompt, notes, status line, picture, term chips and the buttons over the
// picture (pressed or not, with the check icon), the sheet's lines and badges, and where focus is.
function exploreView() {
  const $ = (s) => document.querySelector(s), all = (s) => Array.from(document.querySelectorAll(s));
  const frame = $('#explore-pic .pic-frame'), a = document.activeElement;
  return {
    open: !$('#explore').hidden, entry: !$('#btn-explore').hidden, offer: !$('#explore-offer').hidden ? $('#explore-offer').textContent : null,
    prompt: ($('#explore-prompt') || {}).textContent || '', notes: all('.explore-notes p').map((p) => p.textContent),
    status: $('#explore-status').textContent.trim(), pic: frame ? frame.dataset.pic : null, session: ($('.explore-session') || {}).textContent || '',
    chips: all('.explore-chip').map((b) => ({ id: b.dataset.term, text: b.textContent, pressed: b.getAttribute('aria-pressed') === 'true', check: !!b.querySelector('.ico svg'), tab: b.tabIndex, label: b.getAttribute('aria-label'), outlined: b.classList.contains('is-outlined') })),
    hits: all('.explore-hit').map((b) => ({ id: b.dataset.term, label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed') === 'true', check: !!b.querySelector('.explore-hit__check svg'), tab: b.tabIndex, outlined: b.classList.contains('is-outlined') })),
    marked: all('#explore-pic svg [data-term].is-marked').map((g) => g.dataset.term), outlinedTiles: all('#explore-pic svg [data-term].is-outlined').map((g) => g.dataset.term),
    textareas: all('textarea').filter((x) => x.offsetParent !== null).length, nextButtons: all('button').filter((b) => b.offsetParent !== null && b.textContent.trim() === 'Try another problem').length,
    buttons: all('#explore-content button').map((b) => b.textContent.trim()).filter(Boolean),
    lines: all('.line-input').map((i) => i.value), badges: all('.row-badge').map((b) => b.id + ':' + b.textContent),
    focus: a ? (a.getAttribute('data-fk') || a.id || a.tagName) : null, focusText: a ? a.textContent.trim() : '',
    lives: all('#explore [aria-live], #explore [role="status"], #explore [role="alert"]').map((e) => e.id), feedbackLive: $('#feedback-body').getAttribute('aria-live')
  };
}
const exView = (page) => page.evaluate(exploreView);
async function chipId(page, text) { return page.$$eval('.explore-chip', (bs, t) => { const b = bs.find((x) => x.textContent === t); return b ? b.dataset.term : null; }, text); }
async function tapChip(page, text) { const id = await chipId(page, text); await page.click('.explore-chip[data-term="' + id + '"]'); }
// the button over a term's tiles (the same term ids as the chips)
async function pickTile(page, text) { const id = await chipId(page, text); await page.click('.explore-hit[data-term="' + id + '"]'); }
async function exBtn(page, fk) { await page.click('#explore [data-fk="' + fk + '"]'); }
async function guessTiles(page, count, sign) {
  await page.fill('#explore-count', String(count));
  if (sign != null) await page.check('input[name="explore-sign"][value="' + sign + '"]');
  await exBtn(page, 'guess-go');
}
async function pickProblem(page, text) {
  await page.click('#tab-expression');
  await page.click('.problem-btn:has-text("' + text + '")');
}
// "My own problem": the student presses "Use this problem", sees how the checker read it under "Is this your problem?",
// and presses "Yes, use this problem" (Part B review: a typed problem never starts before the student confirms it)
async function useTyped(page) {
  await page.click('#own-use');
  if (await page.$('#own-box[data-stage="confirm"] #own-reading')) await page.click('#own-use');
}
async function customProblem(page, text) {
  await page.click('#tab-custom');
  await page.fill('#custom-problem', text);
  await useTyped(page);
}
// "Simplify 3x + 5 − x + 2" (expr-13) all the way with the mouse: sort, guess, one zero pair, put the units together
async function explore13(page) {
  await pickProblem(page, '3x + 5 − x + 2');
  await page.click('#btn-explore');
  for (const c of ['3x', '−x', '5', '2']) await tapChip(page, c);
  await guessTiles(page, 2, 1);
  await pickTile(page, '3x');
  await pickTile(page, '−x');
  await exBtn(page, 'removePair');
  await guessTiles(page, 7);
  await exBtn(page, 'join');
}
// One press of Tab (or Shift+Tab) as the checks written before "math words you can tap" mean it: on to the next control
// of the page. A math word with a dotted underline is a button inside a sentence, so it is a stop of its own between two
// controls; these checks step over it (the glossary's own checks, 4y, press the key itself and land on the words).
async function tabKey(page, back) {
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
    if (!(await page.evaluate(() => !!document.activeElement && document.activeElement.classList.contains('gl-term')))) return;
  }
}
async function tabUntil(page, pred, back) {
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(pred)) return true;
    await tabKey(page, back);
  }
  return page.evaluate(pred);
}
const EX13_LINES = ['3x − x + 5 + 2', '2x + 5 + 2', '2x + 7'];

// ------------------------------------------------ the skill tree explorer (dist/tree-explorer.html, src/tree-explorer.js)
// An audit mockup, a complete document loaded as it is (fonts served locally, no math.js). The model the page draws is
// the one src/tree-explorer.js gives in Node for the same data (scripts/tree-explorer-data.js).
async function explorerPage(browser, opts) {
  opts = opts || {};
  const html = fs.readFileSync(path.join(ROOT, 'dist', 'tree-explorer.html'), 'utf8');
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, colorScheme: opts.dark ? 'dark' : 'light',
    forcedColors: opts.forced ? 'active' : 'none', reducedMotion: opts.reduced ? 'reduce' : 'no-preference', deviceScaleFactor: opts.scale || 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [], requests = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(explorer\.test|fonts\.googleapis\.com|fonts\.gstatic\.com)\//.test(u) && !/^data:/.test(u)) requests.push(r.method() + ' ' + u); });
  await page.route('https://explorer.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: html }));
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: fontCss }));
  await page.route('https://fonts.gstatic.com/local/**', (r) => {
    const rel = r.request().url().split('/local/')[1];
    r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(FONT_DIR, rel)) });
  });
  await page.goto('https://explorer.test/tree-explorer.html' + (opts.query || '') + (opts.hash || ''), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#te-view section');
  await page.evaluate(() => Promise.race([document.fonts.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))]));
  return { page, ctx, errors, requests };
}
async function explorerChecks(browser) {
  // wait until the page has drawn the view its link names (see data-shown in src/tree-explorer.js)
  const shown = (page) => page.waitForFunction(() => { const r = document.getElementById('te-root'); return r && r.getAttribute('data-shown') === location.hash; });
  const TE = require('../src/tree-explorer.js');
  const XM = TE.model(require('../scripts/tree-explorer-data.js').build());
  const XS = TE.model(require('../scripts/tree-explorer-data.js').build(), { lang: 'es' });
  const allErrors = [];
  const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  const hashNow = (page) => page.evaluate(() => location.hash);
  const focusKey = (page) => page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('data-key') || document.activeElement.id));

  // the world map, then each branch: every skill once, every same-branch line, every chip
  {
    const { page, ctx, errors, requests } = await explorerPage(browser, {});
    const map = await page.evaluate(() => ({
      cards: Array.from(document.querySelectorAll('.te-board .te-card')).map((b) => ({ unit: b.dataset.unit, tag: b.tagName, label: b.getAttribute('aria-label') || '' })),
      roads: Array.from(document.querySelectorAll('.te-board path.te-road')).map((p) => p.dataset.a + '~' + p.dataset.b + ':' + p.dataset.count),
      numbers: Array.from(document.querySelectorAll('.te-board .te-road__n')).map((n) => n.textContent),
      board: getComputedStyle(document.querySelector('.te-board')).display, list: getComputedStyle(document.querySelector('.te-list')).display,
      ground: (document.querySelector('.te-card--ground') || {}).textContent || ''
    }));
    ok('explorer: the world map shows 11 region cards as buttons with labels (Ground work and the ten branches)', map.cards.length === 11 && map.cards.every((c) => c.tag === 'BUTTON' && /skills?, .* practice now, .* coming soon, .* practice problems?/.test(c.label)) && map.board !== 'none' && map.list === 'none', JSON.stringify(map).slice(0, 300));
    ok('explorer: the map draws exactly the computed roads, each with its link count, none from Ground work', JSON.stringify(map.roads.slice().sort()) === JSON.stringify(XM.map.roads.map((r) => r.a + '~' + r.b + ':' + r.count).sort()) &&
      map.numbers.slice().sort().join() === XM.map.roads.map((r) => String(r.count)).sort().join() && map.roads.every((r) => r.indexOf('foundations') < 0), JSON.stringify(map.roads));
    ok('explorer: Ground work says everything starts there', /Everything starts here/.test(map.ground));
    const views = [];
    for (const u of XM.units) {
      await page.evaluate((h) => { location.hash = h; }, '#branch-' + u);
      await shown(page);
      await page.waitForFunction((x) => { const s = document.querySelector('.te-branch'); return s && s.dataset.unit === x && document.querySelectorAll('.te-line').length >= 0; }, u);
      await page.waitForTimeout(60);
      const v = await page.evaluate(() => ({
        skills: Array.from(document.querySelectorAll('.te-branch .te-skill')).map((b) => b.dataset.id),
        lines: Array.from(document.querySelectorAll('.te-branch .te-line')).map((p) => p.dataset.from + '>' + p.dataset.to),
        chips: Array.from(document.querySelectorAll('.te-branch .te-chip')).map((c) => c.closest('.te-node').dataset.id + '>' + c.dataset.needs),
        labeled: Array.from(document.querySelectorAll('.te-branch .te-skill, .te-branch .te-chip')).every((b) => b.tagName === 'BUTTON' && (b.getAttribute('aria-label') || '').length > 10),
        boss: !!document.querySelector('.te-boss'), title: document.getElementById('te-branch-title').textContent
      }));
      const want = XM.regions[u].skills.slice().sort(), edges = XM.edges.filter((e) => e.unit === u).map((e) => e.from + '>' + e.to).sort(), chips = XM.chips.filter((c) => XM.skills[c.skill].unit === u).map((c) => c.skill + '>' + c.needs).sort();
      views.push({ u, ok: JSON.stringify(v.skills.slice().sort()) === JSON.stringify(want) && JSON.stringify(v.lines.slice().sort()) === JSON.stringify(edges) && JSON.stringify(v.chips.slice().sort()) === JSON.stringify(chips) && v.labeled && v.boss === !!XM.regions[u].boss && v.title.slice(-XM.regions[u].name.length) === XM.regions[u].name, v });
    }
    const badViews = views.filter((x) => !x.ok);
    ok('explorer: each branch view shows its skills exactly once, every same-branch line, every cross-branch chip, labeled buttons, and its boss at the top (all 11 regions)', !badViews.length, badViews.map((x) => x.u + ' ' + JSON.stringify(x.v).slice(0, 200)).join(' | '));
    ok('explorer: lines across the 11 branches = same-branch links, chips = cross-branch links', views.reduce((n, x) => n + x.v.lines.length, 0) === XM.links.same && views.reduce((n, x) => n + x.v.chips.length, 0) === XM.links.cross);
    // previous / next region and back to the map
    await page.evaluate(() => { location.hash = '#branch-quadratics'; });
    await shown(page);
    await page.waitForSelector('.te-branch[data-unit="quadratics"]');
    await page.click('[data-key="nav-next"]');
    await shown(page);
    await page.waitForSelector('.te-branch[data-unit="statistics"]');
    await page.click('[data-key="nav-prev"]');
    await shown(page);
    await page.waitForSelector('.te-branch[data-unit="quadratics"]');
    await page.click('[data-key="nav-map"]');
    await shown(page);
    await page.waitForSelector('.te-map');
    ok('explorer: "Next region", "Previous region" and "World map" move between views with one hash link each', (await hashNow(page)) === '#map');
    // a chip jumps to its region and selects its skill; the drawer shows it
    await page.evaluate(() => { location.hash = '#branch-linear-equations'; });
    await shown(page);
    await page.waitForSelector('.te-branch[data-unit="linear-equations"]');
    await page.click('.te-node[data-id="lin-combine-first"] .te-chip[data-needs="found-combine-like-terms"]');
    await shown(page);
    await page.waitForSelector('.te-branch[data-unit="foundations"]');
    const jumped = await page.evaluate(() => ({ hash: location.hash, sel: !!document.querySelector('.te-node.is-selected[data-id="found-combine-like-terms"]'), title: document.getElementById('te-panel-title').textContent, focus: document.activeElement.id }));
    ok('explorer: tapping a chip jumps to that region and selects that skill', jumped.hash === '#skill-found-combine-like-terms' && jumped.sel && jumped.title === XM.skills['found-combine-like-terms'].name && jumped.focus === 'te-panel-title', JSON.stringify(jumped));
    // selecting lights what it needs and what it opens, across branches (chips and map regions too)
    await page.evaluate(() => { location.hash = '#skill-lin-combine-first'; });
    await shown(page);
    await page.waitForSelector('.te-node.is-selected[data-id="lin-combine-first"]');
    const L = TE.light(XM, 'skill', 'lin-combine-first');
    const lit = await page.evaluate(() => ({ need: Array.from(document.querySelectorAll('.te-node.is-need')).map((n) => n.dataset.id), opens: Array.from(document.querySelectorAll('.te-node.is-opens')).map((n) => n.dataset.id),
      dim: document.querySelectorAll('.te-node.is-dim').length, chipLit: !!document.querySelector('.te-node[data-id="lin-combine-first"] .te-chip.is-lit'), tags: Array.from(document.querySelectorAll('.te-node.is-need .te-tag--need')).length,
      drawer: document.getElementById('te-panel').textContent }));
    const inUnit = (role) => Object.keys(L.roles).filter((x) => L.roles[x] === role && XM.skills[x].unit === 'linear-equations').sort().join();
    ok('explorer: selecting a skill lights what it needs (↓ Needed) and what it opens (↑ Opens), dims the rest, and lights its chips', lit.need.sort().join() === inUnit('need') && lit.opens.sort().join() === inUnit('opens') && lit.dim > 0 && lit.chipLit && lit.tags === lit.need.length, JSON.stringify(lit).slice(0, 300));
    ok('explorer: the drawer holds the name, description, branch, standards, engine support, needs and opens, mistakes with catalog labels, the counts and a note field',
      ['Solve a linear equation that needs like terms combined first', 'AI-A.REI.3', 'Engine support', 'What it needs', 'What it opens', 'Common mistakes', 'Practice problems where it is the main skill', 'Check-up items', 'Worked examples', 'Warm-ups for its mistakes', 'Your note on this skill',
        require('../src/problems.js').mistakes.find((m) => m.id === 'inverse-inside-side').label].every((w) => lit.drawer.indexOf(w) >= 0), lit.drawer.slice(0, 300));
    await page.evaluate(() => { location.hash = '#map'; });
    await shown(page);
    await page.waitForSelector('.te-map');
    ok('explorer: leaving the skill clears its highlight on the map', await page.evaluate(() => !document.querySelector('.te-board .te-card.is-lit')));
    // set as goal: the route, numbered
    await page.evaluate(() => { location.hash = '#skill-quad-formula-irrational'; });
    await shown(page);
    await page.waitForSelector('[data-key="goal"]');
    await page.click('[data-key="goal"]');
    await shown(page);
    const rt = TE.route(XM, 'quad-formula-irrational');
    const goal = await page.evaluate(() => ({ steps: Array.from(document.querySelectorAll('.te-route li button')).map((b) => b.dataset.id), nums: Array.from(document.querySelectorAll('.te-node .te-tag--route, .te-node .te-tag--goal')).map((t) => t.textContent), pressed: document.querySelector('[data-key="goal"]').getAttribute('aria-pressed') }));
    ok('explorer: "Set as goal" lists the route from the bottom of the map up as numbered steps that can be tapped, and numbers the route on the climb', goal.pressed === 'true' && goal.steps.join() === rt.join() && goal.nums.some((t) => /Step \d+/.test(t)) && goal.nums.some((t) => /Goal, step \d+/.test(t)), JSON.stringify(goal).slice(0, 300));
    await page.click('.te-route li:first-child button');
    await shown(page);
    await page.waitForFunction((id) => location.hash === '#skill-' + id && document.querySelector('.te-node.is-selected[data-id="' + id + '"]'), rt[0]);
    ok('explorer: a route step jumps to its skill', (await hashNow(page)) === '#skill-' + rt[0]);
    ok('explorer: no requests beyond the page and its fonts, nothing stored', requests.length === 0 && await page.evaluate(() => localStorage.length === 0 && sessionStorage.length === 0 && document.cookie === ''), requests.join(' | '));
    allErrors.push(...errors);
    await ctx.close();
  }

  // keyboard only: a region, the climb with the arrow keys, the drawer and Escape, the search box
  {
    const { page, ctx, errors } = await explorerPage(browser, {});
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) { await tabKey(page); reached = (await focusKey(page)) === 'card-expressions'; }
    ok('explorer, keyboard: Tab reaches a region card', reached);
    await page.keyboard.press('Enter');
    await shown(page);
    await page.waitForSelector('.te-branch[data-unit="expressions"]');
    const first = await focusKey(page);
    await page.keyboard.press('ArrowRight');
    const right = await focusKey(page);
    await page.keyboard.press('ArrowUp');
    const up = await focusKey(page);
    await page.keyboard.press('ArrowDown');
    const down = await focusKey(page);
    const rowOf = (k) => k && XM.skills[k.replace(/^skill-/, '')] ? XM.skills[k.replace(/^skill-/, '')].depth : -1;
    ok('explorer, keyboard: Enter on a region opens its climb with focus on a bottom skill; the arrow keys move along a row and up and down rows', /^skill-/.test(first) && rowOf(first) === 0 && /^skill-/.test(right) && right !== first && rowOf(right) === 0 && rowOf(up) === 1 && rowOf(down) === 0, [first, right, up, down].join(' '));
    await page.keyboard.press('Enter');
    await shown(page);
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'te-panel-title');
    const opened = await page.evaluate(() => ({ hash: location.hash, hidden: document.getElementById('te-panel').hidden }));
    await page.keyboard.press('Escape');
    const closed = await page.evaluate(() => ({ hidden: document.getElementById('te-panel').hidden, focus: document.activeElement.getAttribute('data-key') }));
    ok('explorer, keyboard: Enter opens the drawer (focus on its title, one hash link), Escape closes it and returns focus to the skill', opened.hash === '#skill-' + down.replace(/^skill-/, '') && !opened.hidden && closed.hidden && closed.focus === down, JSON.stringify([opened, closed]));
    await page.focus('#te-search');
    await page.keyboard.type('slope');
    const hits = await page.$$eval('#te-search-list button', (bs) => bs.map((b) => b.dataset.id));
    await page.keyboard.press('ArrowDown');
    const onHit = await page.evaluate(() => document.activeElement.dataset.id);
    await page.keyboard.press('Enter');
    await shown(page);
    await page.waitForFunction((id) => location.hash === '#skill-' + id && document.querySelector('.te-node.is-selected[data-id="' + id + '"]'), onHit);
    ok('explorer, keyboard: typing "slope" lists the slope skills, the down arrow picks one and Enter jumps to it', hits.join() === TE.search(XM, 'slope').join() && onHit === hits[0], JSON.stringify(hits));
    await page.focus('#te-search');
    await page.keyboard.type('factor');
    await page.keyboard.press('Enter');
    await shown(page);
    const fac = TE.search(XM, 'factor')[0];
    await page.waitForFunction((id) => location.hash === '#skill-' + id && document.querySelector('.te-node.is-selected[data-id="' + id + '"]'), fac);
    ok('explorer, keyboard: "factor" then Enter jumps to the first factoring skill', (await hashNow(page)) === '#skill-' + fac);
    // filters by keyboard
    await page.focus('[data-key="filter-flagged"]');
    await page.keyboard.press('Enter');
    await shown(page);
    await page.waitForSelector('.te-results__line');
    const fl = await page.evaluate(() => ({ line: document.querySelector('.te-results__line').textContent, pressed: document.querySelector('[data-key="filter-flagged"]').getAttribute('aria-pressed'), match: Array.from(document.querySelectorAll('.te-node.is-match')).map((n) => n.dataset.id) }));
    const want = TE.filter(XM, 'flagged');
    ok('explorer, keyboard: "Has an audit flag" marks the flagged skills and says how many', fl.pressed === 'true' && fl.line.indexOf(want.length + ' skill') === 0, JSON.stringify(fl));
    for (const f of ['soon', 'practice', 'no-problems']) {
      await page.click('[data-key="filter-' + f + '"]');
      await shown(page);
      const n = await page.evaluate(() => (document.querySelector('.te-results__line') || {}).textContent || '');
      ok('explorer: the filter "' + f + '" says how many skills match (' + TE.filter(XM, f).length + ')', n.indexOf(TE.filter(XM, f).length + ' skill') === 0, n);
    }
    await page.click('[data-key="filter-no-problems"]');
    await shown(page);
    allErrors.push(...errors);
    await ctx.close();
  }

  // problems on the tree, the "Solve it" demo, standards, the student preview, notes
  {
    const { page, ctx, errors, requests } = await explorerPage(browser, { hash: '#problem-lin-4' });
    await page.waitForSelector('.te-picked');
    const P = XM.problemById['lin-4'];
    const pick = await page.evaluate(() => ({ note: document.querySelector('.te-lightnote').textContent, picked: document.querySelector('.te-picked').textContent, pressed: (document.querySelector('[data-key="problem-lin-4"]') || {}).getAttribute && document.querySelector('[data-key="problem-lin-4"]').getAttribute('aria-pressed'),
      lit: Array.from(document.querySelectorAll('.te-board .te-card.is-lit')).map((c) => c.dataset.unit) }));
    const PL = TE.light(XM, 'problem', 'lin-4');
    ok('explorer: picking a problem says in words what it practices and lights its regions on the map', pick.note.indexOf(TE.practiceWords(XM, P)) === 0 && pick.pressed === 'true' && pick.lit.sort().join() === Object.keys(PL.regions).sort().join(), JSON.stringify(pick).slice(0, 300));
    await page.evaluate(() => { location.hash = '#branch-linear-equations'; });
    await shown(page);
    await page.waitForSelector('.te-branch');
    await page.evaluate(() => { location.hash = '#problem-lin-4'; });
    await shown(page);
    await page.waitForSelector('.te-node.is-main');
    const roles = await page.evaluate(() => ({ main: Array.from(document.querySelectorAll('.te-node.is-main')).map((n) => n.dataset.id), route: Array.from(document.querySelectorAll('.te-node.is-route')).map((n) => n.dataset.id) }));
    ok('explorer: in the branch view a picked problem lights its main skill and the route under it', roles.main.join() === P.skills[0] && roles.route.sort().join() === Object.keys(PL.roles).filter((x) => PL.roles[x] === 'route' && XM.skills[x].unit === 'linear-equations').sort().join(), JSON.stringify(roles));
    await page.click('[data-key="solve-demo"]');
    await shown(page);
    const demo = await page.evaluate(() => { const f = document.querySelector('.te-practiced'); const svg = f && f.querySelector('svg'); return { role: svg && svg.getAttribute('role'), label: svg && svg.getAttribute('aria-label'), lit: svg ? svg.querySelectorAll('.te-mini__dot.is-lit').length : 0, line: (f.querySelector('.te-practiced__line') || {}).textContent }; });
    ok('explorer: "Solve it" plays "What you just practiced": a mini-map of the branch with the skill lit, one line naming it and its branch', demo.role === 'img' && /^Mini-map of /.test(demo.label) && demo.lit === 1 && demo.line === 'You practiced ' + XM.skills[P.skills[0]].name + ' in ' + XM.regions[XM.skills[P.skills[0]].unit].name + '.', JSON.stringify(demo));
    await page.click('[data-key="open-tree"]');
    await shown(page);
    await page.waitForFunction((id) => location.hash === '#skill-' + id && document.querySelector('.te-node.is-selected[data-id="' + id + '"]'), P.skills[0]);
    ok('explorer: "Open it on your tree" opens the skill', await page.evaluate(() => document.getElementById('te-panel-title').textContent) === XM.skills[P.skills[0]].name);
    // the problems list: search, branch filter, flagged only
    await page.evaluate(() => { location.hash = '#map'; });
    await shown(page);
    await page.waitForSelector('.te-map');
    await page.waitForFunction(() => document.getElementById('te-panel').hidden);
    await page.click('[data-key="tool-problems"]');
    await shown(page);
    await page.waitForSelector('#te-pq');
    await page.fill('#te-pq', 'pool-exp-evaluate');
    await page.check('#te-pf');
    const flagged = await page.$$eval('.te-problem', (bs) => bs.map((b) => b.dataset.id));
    ok('explorer: the problems list searches, and "Audit flags only" keeps the flagged ones', flagged.sort().join() === XM.flags.flaggedProblems.filter((id) => id.indexOf('pool-exp-evaluate') === 0).sort().join() && flagged.length > 0, flagged.join());
    await page.uncheck('#te-pf');
    await page.fill('#te-pq', '');
    await page.selectOption('#te-pu', 'statistics');
    const statCount = await page.evaluate(() => document.querySelector('.te-plist .te-note').textContent);
    ok('explorer: the problems list filters by branch', statCount.indexOf(XM.problems.filter((q) => q.unit === 'statistics').length + ' problem') === 0, statCount);
    // standards
    await page.evaluate(() => { location.hash = '#standard-A.REI.4b'; });
    await shown(page);
    await page.waitForSelector('.te-methods');
    const sd = await page.evaluate(() => ({ rows: document.querySelectorAll('.te-methods tbody tr').length, stds: document.querySelectorAll('.te-std').length, lit: Array.from(document.querySelectorAll('.te-board .te-card.is-lit')).map((c) => c.dataset.unit),
      text: document.getElementById('te-panel').textContent }));
    ok('explorer: the Standards panel lists every standard, its coverage, the A.REI.4b methods (6), the Algebra II code and the scope notes; tapping a standard lights its skills on the map',
      sd.rows === 6 && sd.stds === XM.standards.list.length && sd.lit.join() === 'quadratics' && sd.text.indexOf('AII-A.SSE.3a') >= 0 && sd.text.indexOf('not on the Algebra I Regents') >= 0 && sd.text.indexOf('no grouping, no cubes') >= 0 && sd.text.indexOf('n − 1') >= 0, JSON.stringify(sd).slice(0, 300));
    // the student preview
    await page.evaluate(() => { location.hash = '#branch-linear-equations'; });
    await shown(page);
    await page.waitForSelector('.te-branch');
    await page.click('[data-key="mode-student"]');
    await shown(page);
    await page.selectOption('#te-example', 'midway');
    const S1 = TE.studentStates(XM, 'midway');
    const stu = await page.evaluate(() => ({ note: document.querySelector('.te-example-note').textContent, working: (document.querySelector('.te-node[data-id="lin-combine-first"]') || {}).textContent || '',
      states: Array.from(document.querySelectorAll('.te-branch .te-node')).map((n) => n.dataset.id + ':' + (n.className.match(/te-st-(\w+)/) || [])[1]) }));
    const wantStates = XM.regions['linear-equations'].skills.map((id) => id + ':' + S1.status[id]).sort().join();
    ok('explorer: "See it as a student" shows labeled example progress from the real rules: each state in words, "2 of 3 on your own" with three dots', stu.note === 'Example progress, not real data' && /In progress/.test(stu.working) && /●●○ 2 of 3 on your own/.test(stu.working) && stu.states.sort().join() === wantStates, JSON.stringify(stu).slice(0, 400));
    await page.click('[data-key="nav-map"]');
    await shown(page);
    await page.waitForSelector('.te-map .te-board .te-badge--here');
    const here = await page.evaluate(() => Array.from(document.querySelectorAll('.te-board .te-badge--here')).map((b) => b.closest('.te-card').dataset.unit));
    ok('explorer: the student preview puts "You are here" and a progress ring on the map', here.join() === 'linear-equations' && await page.evaluate(() => document.querySelectorAll('.te-board .te-ring').length === 11));
    // the student tab's own styles (src/tree-explorer.css, src/style.css) stay under .te-student: none reaches this page
    const leak = await page.evaluate(() => {
      const box = document.createElement('div');
      box.innerHTML = '<div class="te-st-refresh"><button class="te-skill" aria-pressed="true"></button><button class="te-skill"></button></div><div class="te-boss"></div><span class="te-badge te-badge--here"></span>';
      document.getElementById('te-root').appendChild(box);
      const cs = (sel) => getComputedStyle(box.querySelector(sel)), b = box.querySelectorAll('.te-skill');
      const r = { glow: cs('.te-skill').animationName, pressed: getComputedStyle(b[0]).boxShadow === getComputedStyle(b[1]).boxShadow, wrap: cs('.te-boss').flexWrap, here: cs('.te-badge--here').display };
      box.remove();
      return r;
    });
    ok('explorer: the student tab\'s own styles never reach this page (no refresh glow, no pressed ring, the boss row and "You are here" as before)', leak.glow === 'none' && leak.pressed && leak.wrap === 'nowrap' && leak.here !== 'inline-flex', JSON.stringify(leak));
    await page.selectOption('#te-example', 'new');
    await page.evaluate(() => { location.hash = '#branch-foundations'; });
    await shown(page);
    await page.waitForSelector('.te-branch[data-unit="foundations"]');
    const S0 = TE.studentStates(XM, 'new');
    ok('explorer: a new student has the recommended next glowing and labeled', await page.evaluate((id) => { const n = document.querySelector('.te-node.is-next'); return !!n && n.dataset.id === id && /Recommended next/.test(n.textContent); }, S0.next));
    await page.click('[data-key="mode-student"]');
    await shown(page);
    // notes: kept in memory, copied as plain text (or selectable text when copying is blocked)
    await page.evaluate(() => { location.hash = '#skill-lin-combine-first'; });
    await shown(page);
    await page.waitForSelector('#te-note-skills-lin-combine-first');
    await page.fill('#te-note-skills-lin-combine-first', 'OK as is');
    await page.click('[data-key="ptab-notes"]');
    await shown(page);
    await page.click('[data-key="copy-notes"]');
    await shown(page);
    await page.waitForFunction(() => document.querySelector('.te-copy-status').textContent.length > 0);
    const cp = await page.evaluate(() => ({ status: document.querySelector('.te-copy-status').textContent, fb: document.getElementById('te-copy-text'), pre: document.querySelector('.te-notes-preview').textContent }));
    const fbText = await page.evaluate(() => { const t = document.getElementById('te-copy-text'); return t.hidden ? '' : t.value; });
    ok('explorer: "Copy all notes" copies them as plain text (skill id, name, note), or selects them when copying is blocked', /^Copied|Copying is blocked/.test(cp.status) && cp.pre.indexOf('lin-combine-first | Solve a linear equation that needs like terms combined first | OK as is') >= 0 && (/^Copied/.test(cp.status) || fbText.indexOf('OK as is') >= 0), JSON.stringify(cp.status));
    ok('explorer: notes are kept in memory only: nothing stored, nothing sent', requests.length === 0 && await page.evaluate(() => localStorage.length === 0 && sessionStorage.length === 0 && document.cookie === ''), requests.join(' | '));
    allErrors.push(...errors);
    await ctx.close();
  }

  // phone and narrow widths: no sideways scroll; the map becomes a list by tier; the drawer is a bottom sheet
  {
    const { page, ctx, errors } = await explorerPage(browser, { viewport: { width: 390, height: 844 }, scale: 2 });
    const phone = await page.evaluate(() => ({ board: getComputedStyle(document.querySelector('.te-board')).display, list: getComputedStyle(document.querySelector('.te-list')).display,
      tiers: Array.from(document.querySelectorAll('.te-tier__name')).map((h) => h.textContent), cards: document.querySelectorAll('.te-list .te-card').length, roads: Array.from(document.querySelectorAll('.te-road')).filter((r) => r.getBoundingClientRect().width > 0).length }));
    ok('explorer, phone 390 px: the map is a list grouped by tier (11 regions), with no roads drawn', phone.board === 'none' && phone.list === 'flex' && phone.cards === 11 && phone.roads === 0 && phone.tiers.join() === 'Top tier,Second tier,First tier,Ground work', JSON.stringify(phone));
    await page.screenshot({ path: path.join(SHOTS, 'explorer-phone-map.png'), fullPage: true });
    const widths = [];
    for (const w of [320, 390, 768, 1024, 1280]) {
      await page.setViewportSize({ width: w, height: 800 });
      for (const h of ['#map', '#branch-quadratics', '#skill-lin-combine-first', '#problem-lin-4', '#standard-A.REI.4b']) {
        await page.evaluate((x) => { location.hash = x; }, h);
        await shown(page);
        await page.waitForTimeout(80);
        if (!(await noSideScroll(page))) widths.push(w + ' ' + h + ' ' + (await page.evaluate(() => document.documentElement.scrollWidth)));
      }
    }
    ok('explorer: no sideways page scroll from 320 to 1,280 px (map, branch, skill drawer, problems, standards)', !widths.length, widths.join(' | '));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { location.hash = '#skill-lin-combine-first'; });
    await shown(page);
    await page.waitForTimeout(150);
    const sheet = await page.evaluate(() => { const p = document.getElementById('te-panel'), r = p.getBoundingClientRect(), n = document.querySelector('.te-node[data-id="lin-combine-first"] .te-skill').getBoundingClientRect(); return { pos: getComputedStyle(p).position, bottom: Math.round(r.bottom), top: r.top, h: window.innerHeight, nodeTop: n.top, nodeBottom: n.bottom }; });
    ok('explorer, phone: the drawer is a bottom sheet and the selected skill stays in view above it', sheet.pos === 'fixed' && sheet.bottom === sheet.h && sheet.nodeTop >= 0 && sheet.nodeBottom <= sheet.top + 1, JSON.stringify(sheet));
    await page.screenshot({ path: path.join(SHOTS, 'explorer-phone-sheet.png') });
    allErrors.push(...errors);
    await ctx.close();
  }

  // dark mode and region colors; forced colors; reduced motion; Spanish
  {
    const colors = async (page) => page.evaluate((units) => {
      const cs = getComputedStyle(document.documentElement), probe = document.createElement('span');
      document.body.appendChild(probe);
      const rgb = (v) => { probe.style.color = v; return getComputedStyle(probe).color; };
      const sheet = rgb(cs.getPropertyValue('--sheet').trim());
      const out = units.map((u) => ({ u, strong: rgb(cs.getPropertyValue('--r-' + u).trim()), soft: rgb(cs.getPropertyValue('--r-' + u + '-soft').trim()), ink: rgb(cs.getPropertyValue('--ink').trim()), sheet }));
      probe.remove();
      return { out, body: getComputedStyle(document.body).backgroundColor };
    }, XM.units);
    for (const dark of [false, true]) {
      const { page, ctx, errors } = await explorerPage(browser, { dark });
      const c = await colors(page);
      const low = c.out.filter((x) => !(contrast(x.strong, x.sheet) >= 3) || !(contrast(x.ink, x.soft) >= 4.5)).map((x) => x.u + ' ' + contrast(x.strong, x.sheet).toFixed(2) + '/' + contrast(x.ink, x.soft).toFixed(2));
      ok('explorer, ' + (dark ? 'dark' : 'light') + ': each region color clears 3:1 on the sheet and text clears 4.5:1 on its soft fill; 11 different colors', !low.length && new Set(c.out.map((x) => x.strong)).size === 11 && (dark ? contrast(c.body, 'rgb(0, 0, 0)') < 2 : contrast(c.body, 'rgb(255, 255, 255)') < 1.3), low.join(', ') + ' body ' + c.body);
      await page.screenshot({ path: path.join(SHOTS, 'explorer-map-' + (dark ? 'dark' : 'light') + '.png'), fullPage: true });
      if (dark) {
        await page.evaluate(() => { location.hash = '#skill-lin-combine-first'; });
        await shown(page);
        await page.waitForSelector('.te-node.is-selected');
        await page.screenshot({ path: path.join(SHOTS, 'explorer-branch-dark.png'), fullPage: true });
      }
      allErrors.push(...errors);
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await explorerPage(browser, { forced: true, hash: '#skill-lin-combine-first' });
      await page.waitForSelector('.te-node.is-selected');
      const f = await page.evaluate(() => {
        const probe = document.createElement('span'); probe.style.color = 'CanvasText'; document.body.appendChild(probe);
        const ct = getComputedStyle(probe).color; probe.style.color = 'Highlight'; const hl = getComputedStyle(probe).color; probe.remove();
        const sel = document.querySelector('.te-node.is-selected .te-skill'), card = document.querySelector('.te-skill');
        return { active: matchMedia('(forced-colors: active)').matches, border: getComputedStyle(card).borderTopColor, ct, outline: getComputedStyle(sel).outlineColor, hl, tag: (document.querySelector('.te-node.is-selected .te-tag--selected') || {}).textContent };
      });
      ok('explorer, forced colors: skills take the system text color for borders, the selection a system highlight outline and its word', f.active && f.border === f.ct && f.outline === f.hl && f.tag === '● Selected', JSON.stringify(f));
      await page.screenshot({ path: path.join(SHOTS, 'explorer-forced.png') });
      allErrors.push(...errors);
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await explorerPage(browser, { reduced: true });
      ok('explorer, reduced motion: no transitions', await page.evaluate(() => getComputedStyle(document.querySelector('.te-card')).transitionDuration.split(',').every((d) => parseFloat(d) === 0)));
      allErrors.push(...errors);
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await explorerPage(browser, { query: '?lang=es', hash: '#skill-lin-combine-first' });
      await page.waitForSelector('.te-node.is-selected');
      const es = await page.evaluate(() => ({ title: document.getElementById('te-branch-title').textContent, name: document.querySelector('.te-node[data-id="lin-combine-first"] .te-skill__name').textContent, lang: document.querySelector('.te-node[data-id="lin-combine-first"] .te-skill__name span').getAttribute('lang'),
        drawer: document.getElementById('te-panel-title').textContent, desc: document.querySelector('.te-panel__desc').textContent, audit: document.getElementById('te-panel').textContent, h1: document.querySelector('h1').textContent, back: document.querySelector('[data-key="nav-map"]').textContent }));
      ok('explorer, ?lang=es: skill names, descriptions and branch names are Spanish (lang="es"); the audit text stays English',
        es.title.slice(-XS.regions['linear-equations'].name.length) === XS.regions['linear-equations'].name && es.name === XS.skills['lin-combine-first'].name && es.lang === 'es' && es.drawer === XS.skills['lin-combine-first'].name && es.desc === XS.skills['lin-combine-first'].desc &&
        es.audit.indexOf('Common mistakes') >= 0 && es.h1 === 'Skill tree explorer' && es.back === '← World map' && es.name !== XM.skills['lin-combine-first'].name, JSON.stringify(es));
      await page.evaluate(() => { location.hash = '#map'; });
      await shown(page);
      ok('explorer, ?lang=es: the map cards use the Spanish branch names', await page.evaluate((n) => document.querySelector('.te-board .te-card[data-unit="quadratics"] .te-card__name').textContent === n, XS.regions.quadratics.name));
      allErrors.push(...errors);
      await ctx.close();
    }
  }
  ok('explorer: no page errors in any view', allErrors.length === 0, allErrors.join(' | '));
}

// ------------------------------------------------ 4s. Part B: "My own problem" and naming the skills on the tree
// A student types (or photographs) a problem of their own, solves it as any problem, then names the skill of each step
// on the skill tree itself, then the whole problem, and checks. E2E_ONLY=own runs these checks alone.
const OWN_SHOTS = process.env.PARTB_SHOTS || null;   // a folder for the review screenshots (not part of the checks)
async function ownShot(page, name) { if (OWN_SHOTS) { fs.mkdirSync(OWN_SHOTS, { recursive: true }); await page.screenshot({ path: path.join(OWN_SHOTS, name + '.png'), fullPage: false }); } }
const OWN_PROBLEM = '3x + 5x + 4 = 20', OWN_LINES = ['8x + 4 = 20', '8x = 16', 'x = 2'];
async function ownType(page, problem) {
  await page.click('#tab-custom');
  await page.fill('#custom-problem', problem || OWN_PROBLEM);
  await useTyped(page);
}
async function ownSolve(page, lines) {
  lines = lines || OWN_LINES;
  for (let i = 0; i < lines.length; i++) { if (i) await page.press('#line-' + (i - 1), 'Enter'); await page.fill('#line-' + i, lines[i]); }
  await page.click('#btn-check');
  await page.waitForSelector('#nm-open');
}
const ownShown = (page) => page.evaluate(() => document.getElementById('tree-explorer').getAttribute('data-shown'));
// tap a skill on the tree while naming: its region through the map (or the region already shown), the skill, the drawer
async function ownTap(page, id) {
  const u = SKILL_UNIT[id];
  if (!(await page.$('#tree-explorer .te-branch[data-unit="' + u + '"]'))) {
    if (!(await page.$('#tree-explorer .te-map'))) await page.click('#tree-explorer [data-key="nav-map"]');
    const card = (await page.$('#tree-explorer .te-board [data-unit="' + u + '"]:visible')) || (await page.$('#tree-explorer .te-lcard[data-unit="' + u + '"]:visible'));
    await card.click();
  }
  await page.click('#tree-explorer .tree-node[data-id="' + id + '"]');
  await page.waitForSelector('#tree-details #nm-use, #tree-details #nm-remove-it');
}
async function ownPick(page, id) { await ownTap(page, id); await page.click('#nm-use'); await page.waitForSelector('#tree-name .nm-chip[data-id="' + id + '"]'); }
async function ownChecks(browser) {
  const SK = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]\s*$/, '');
  // ---- no AI coach: the box, the kind note, the photo option hidden; type, solve, name each step, the whole, check
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = [];
    page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'off');
    ok('own: the Practice tab has "My own problem"', (await text(page, '#tab-custom')) === 'My own problem');
    // the button on the tree tab opens the box, ready to type in
    await page.click('#view-tab-tree');
    await page.waitForSelector('#tree-explorer .te-map');
    const mapBtn = await page.evaluate(() => { const b = document.getElementById('tree-own'); return b ? { text: b.textContent.trim(), visible: b.offsetParent !== null, note: document.getElementById(b.getAttribute('aria-describedby')).textContent } : null; });
    ok('own: the tree tab (the world map) has a labeled "My own problem" button', mapBtn && mapBtn.visible && mapBtn.text.includes('My own problem') && mapBtn.note.includes('problem from class'), JSON.stringify(mapBtn));
    await page.click('#tree-own');
    const opened = await page.evaluate(() => ({ practice: !document.getElementById('view-practice').hidden, tab: document.getElementById('tab-custom').getAttribute('aria-selected'), focus: document.activeElement.id, label: document.querySelector('label[for="custom-problem"]').textContent }));
    ok('own: the button opens Practice on "My own problem" with the box focused and labeled', opened.practice && opened.tab === 'true' && opened.focus === 'custom-problem' && opened.label === 'Type your problem', JSON.stringify(opened));
    ok('own: with the AI coach off there is no photo option for the problem', !(await page.$('#own-photo')) && !(await page.$('#own-photo-input')));
    // the engine can't read it: a kind note, three forms it reads (each one the engine reads), never "wrong"
    await page.fill('#custom-problem', 'hello there');
    await page.click('#own-use');
    const cant = await page.evaluate(() => ({ msg: document.getElementById('own-msg').textContent, alert: (document.querySelector('#own-msg [role="alert"]') || {}).textContent || '', ex: Array.from(document.querySelectorAll('#own-msg .own-ex')).map((b) => ({ k: b.dataset.ex, label: b.getAttribute('aria-label') })), sheet: document.getElementById('problem-line').textContent }));
    ok('own: a problem the engine can\'t read gets a kind note and three example forms, and the sheet waits', cant.alert.includes('can’t read that one yet') && cant.ex.length === 3 && !/wrong|incorrect|failed/i.test(cant.msg) && cant.sheet.includes('Type your own problem'), JSON.stringify(cant));
    const exReads = await page.evaluate(() => ['own-ex-1', 'own-ex-2', 'own-ex-3'].map((k) => ['en', 'es'].map((l) => window.StepCheck.analyzeProblem(window.StepCheckStrings[l][k]).ok)).every((x) => x[0] && x[1]));
    ok('own: each example form is one the engine reads, in English and Spanish', exReads);
    await page.click('#own-msg .own-ex[data-ex="own-ex-2"]');
    ok('own: an example form fills the box (it still waits for the student)', (await page.inputValue('#custom-problem')) === 'Simplify 2(x + 4) − x' && (await text(page, '#problem-line')).includes('Type your own problem'));
    await ownShot(page, 'own-cant-read-1280-light-en');
    // the student always confirms a typed problem: Enter (or the button) shows how the checker read it, and waits
    await page.fill('#custom-problem', 'x^2 - 4 = 0');
    await page.press('#custom-problem', 'Enter');
    const cf = await page.evaluate(() => ({ stage: document.getElementById('own-box').dataset.stage, label: document.getElementById('own-label').textContent, reading: (document.getElementById('own-reading') || {}).textContent || '', sup: !!document.querySelector('#own-reading sup'),
      btn: document.getElementById('own-use').textContent, focus: document.activeElement.id, value: document.getElementById('custom-problem').value, described: document.getElementById('custom-problem').getAttribute('aria-describedby'), sheet: document.getElementById('problem-line').textContent, lines: document.querySelectorAll('#lines .line-input').length }));
    ok('own: a typed problem shows how the checker read it under "Is this your problem?" (x² as a power), the box still editable, and nothing starts', cf.stage === 'confirm' && cf.label === 'Is this your problem?' && cf.reading.startsWith('The checker reads:') && cf.sup && cf.btn === 'Yes, use this problem' &&
      cf.focus === 'custom-problem' && cf.value === 'x^2 - 4 = 0' && cf.described === 'own-reading own-msg' && cf.sheet.includes('Type your own problem'), JSON.stringify(cf));
    await ownShot(page, 'own-typed-confirm-1280-light-en');
    // a change while confirming is shown again, never started
    await page.fill('#custom-problem', OWN_PROBLEM);
    await page.click('#own-use');
    const cf2 = await page.evaluate(() => ({ stage: document.getElementById('own-box').dataset.stage, reading: (document.getElementById('own-reading') || {}).textContent || '', sheet: document.getElementById('problem-line').textContent }));
    ok('own: a problem changed while confirming is shown again under "Is this your problem?", still not started', cf2.stage === 'confirm' && cf2.reading.includes('3x + 5x + 4 = 20') && cf2.sheet.includes('Type your own problem'), JSON.stringify(cf2));
    await page.press('#custom-problem', 'Enter');
    ok('own: "Yes, use this problem" (or Enter again) puts the problem on the sheet', (await text(page, '#problem-line')).includes('3x + 5x + 4 = 20') && !(await page.$('#own-msg [role="alert"]')) && (await page.$eval('#own-box', (b) => b.dataset.stage)) === 'enter');
    await ownSolve(page);
    const offer = await page.evaluate(() => { const o = document.getElementById('nm-offer'); return o ? o.textContent : ''; });
    ok('own: solving works as it does today, then "Which skills did you use?" is offered', (await text(page, '#feedback-body')).includes('You solved it') && offer.includes('Which skills did you use?') && offer.includes('Name the skills'), offer);
    await page.click('#nm-open');
    await page.waitForSelector('#tree-name:not([hidden]) #nm-bar-title');
    const bar1 = await page.evaluate(() => ({ title: document.getElementById('nm-bar-title').textContent, pair: Array.from(document.querySelectorAll('#tree-name .nm-pair dt, #tree-name .nm-pair dd')).map((e) => e.textContent), marks: document.querySelectorAll('#tree-name mark, #tree-name .look-mark, #tree-name b, #tree-name ins, #tree-name del').length,
      focus: document.activeElement.id, tree: !document.getElementById('view-tree').hidden, ask: document.querySelector('#tree-name .nm-ask').textContent, unsure: !!document.getElementById('nm-unsure'), back: !!document.getElementById('nm-back') }));
    ok('own naming: the tree tab opens with "Step 1 of 3 · From the problem to line 1", both lines as written, nothing marked', bar1.tree && bar1.title === 'Step 1 of 3 · From the problem to line 1' && bar1.pair.join('|') === 'The problem|3x + 5x + 4 = 20|Line 1|8x + 4 = 20' && bar1.marks === 0 && bar1.focus === 'nm-bar-title', JSON.stringify(bar1));
    ok('own naming: it asks for a tap on the tree, with "I’m not sure" and "Back to my work" there', bar1.ask === 'Which skill did you use to write line 1? Tap it on the tree.' && bar1.unsure && bar1.back, JSON.stringify(bar1));
    ok('own naming: the tree opens on the world map, not on the region of the skill the checker saw (Equations)', (await ownShown(page)) === '#map' && !!(await page.$('#tree-explorer .te-map')));
    await ownShot(page, 'own-naming-step-1280-light-en');
    // pick by tapping the tree: the drawer has the description, a short example of the skill (not this problem), the button
    await ownTap(page, 'found-one-step-equation');
    const dr = await page.evaluate(() => { const d = document.getElementById('tree-details'); return { text: d.textContent, title: (d.querySelector('#te-panel-title') || {}).textContent, ex: (d.querySelector('.nm-mini .ex-problem') || {}).textContent || '', btn: (document.getElementById('nm-use') || {}).textContent, goal: !!document.querySelector('#te-panel .te-goal'), practice: !!d.querySelector('.tree-practice') }; });
    ok('own naming: the drawer shows the skill, its description, a short example and "Use this skill for line 1"', dr.title === SK('found-one-step-equation') && dr.text.includes('A short example') && dr.ex && !dr.ex.includes('3x + 5x') && dr.btn === 'Use this skill for line 1' && !dr.goal && !dr.practice, JSON.stringify(dr));
    await ownShot(page, 'own-naming-drawer-1280-light-en');
    await page.click('#nm-use');
    await page.waitForSelector('#tree-name .nm-chip[data-id="found-one-step-equation"]');
    const after1 = await page.evaluate(() => ({ focus: document.activeElement.id, status: document.getElementById('nm-status').textContent, drawer: !document.getElementById('te-panel').hidden }));
    ok('own naming: "Use this skill" lists the pick, says so, closes the drawer and moves focus to "Next step"', after1.focus === 'nm-next' && after1.status === 'Added ' + SK('found-one-step-equation') + ' for line 1.' && !after1.drawer, JSON.stringify(after1));
    const sameStep = await page.evaluate(() => ({ chip: !!document.querySelector('#tree-explorer .tree-node[data-id="found-one-step-equation"] .te-tag--used'), row: document.querySelectorAll('#tree-name .nm-again__btn').length }));
    ok('own naming: a skill picked for this step is not "Used again" on this step (only earlier steps\' picks are)', !sameStep.chip && sameStep.row === 0, JSON.stringify(sameStep));
    const pressed = await page.evaluate(() => { const b = document.querySelector('#tree-explorer .tree-node[data-id="found-one-step-equation"]'); return b ? { pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label') } : null; });
    ok('own naming: the picked skill is pressed on the tree and every skill is a labeled button', pressed && pressed.pressed === 'true' && await page.$$eval('#tree-explorer .tree-node', (bs) => bs.every((b) => b.tagName === 'BUTTON' && b.getAttribute('aria-label') && b.hasAttribute('aria-pressed'))), JSON.stringify(pressed));
    await page.click('#nm-next');
    // step 2 opens on the region the student last picked from (Ground work), not on Equations, where the checker's skill is
    ok('own naming: step 2 opens on the region the student last picked from (Ground work), never the one the checker expects', (await ownShown(page)) === '#branch-foundations' && (await text(page, '#nm-bar-title')) === 'Step 2 of 3 · From line 1 to line 2');
    const used = await page.evaluate(() => { const b = document.querySelector('#tree-explorer .tree-node[data-id="found-one-step-equation"]'); return { chip: (b.querySelector('.te-tag--used') || {}).textContent, again: Array.from(document.querySelectorAll('#tree-name .nm-again__btn')).map((x) => x.getAttribute('aria-label')) }; });
    ok('own naming: skills already picked carry "Used again" on the tree and as a one-tap row in the bar', used.chip === 'Used again' && used.again.length === 1 && used.again[0] === 'Use ' + SK('found-one-step-equation') + ' again for line 2', JSON.stringify(used));
    await ownPick(page, 'lin-combine-first');
    await page.click('#nm-add');
    const addF = await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return { id: a.id, text: a.textContent, w: r.width, h: r.height, sr: a.classList.contains('sr-only') }; });
    ok('own naming: "Add another" says to tap one more skill, and the focus goes to that visible note', (await text(page, '#tree-name')).includes('Tap one more skill on the tree.') && addF.id === 'nm-add-note' && addF.text.startsWith('Tap one more skill on the tree.') && addF.w > 20 && addF.h > 8 && !addF.sr, JSON.stringify(addF));
    await ownPick(page, 'found-combine-like-terms');
    ok('own naming: with "Add another" a line keeps two skills', await page.$$eval('#tree-name .nm-chip', (cs) => cs.map((c) => c.dataset.id).join(',')) === 'lin-combine-first,found-combine-like-terms');
    await page.click('#nm-next');
    // step 3: the last pick was in Ground work, so Ground work again (the checker's skill for every step is in Equations)
    ok('own naming: step 3 opens on the student\'s last region again (Ground work)', (await ownShown(page)) === '#branch-foundations');
    // a new pick without "Add another" takes the place of the one before
    await ownPick(page, 'found-one-step-equation');
    await ownPick(page, 'lin-combine-first');
    ok('own naming: a new pick without "Add another" takes the place of the one before', await page.$$eval('#tree-name .nm-chip', (cs) => cs.map((c) => c.dataset.id).join(',')) === 'lin-combine-first');
    // the checker's region opens only because the student's own last pick was there
    await page.click('#nm-prev');
    ok('own naming: after the student\'s own pick in Equations, a step opens there (only because they picked there)', (await ownShown(page)) === '#branch-linear-equations' && (await text(page, '#nm-bar-title')).startsWith('Step 2 of 3'));
    await page.click('#nm-next');
    await page.click('#tree-name .nm-chip__x[data-remove="lin-combine-first"]');
    ok('own naming: a pick comes off with its labeled button', (await page.$$('#tree-name .nm-chip')).length === 0 && (await text(page, '#nm-status')) === 'Took ' + SK('lin-combine-first') + ' off the list.');
    await page.click('#nm-unsure');
    const whole = await page.evaluate(() => ({ title: document.getElementById('nm-bar-title').textContent, list: Array.from(document.querySelectorAll('#tree-name .nm-chip')).map((c) => c.dataset.id), note: document.getElementById('tree-name').textContent, check: (document.getElementById('nm-check') || {}).textContent }));
    ok('own naming: "I’m not sure" moves on; the whole problem collects the step picks into one list', whole.title === 'The whole problem' && whole.list.join(',') === 'found-one-step-equation,lin-combine-first,found-combine-like-terms' && whole.note.includes('used in your head') && whole.check === 'Check my skills', JSON.stringify(whole));
    // the whole: take one off and put a skill used in one's head on, by the tree
    await page.click('#tree-name .nm-chip__x[data-remove="found-combine-like-terms"]');
    await ownTap(page, 'found-one-step-equation');
    ok('own naming: a skill on the list says so in the drawer and can come off', (await text(page, '#tree-details')).includes('This skill is on your list.') && !!(await page.$('#nm-remove-it')));
    await page.keyboard.press('Escape');
    await ownPick(page, 'found-combine-like-terms');
    await ownShot(page, 'own-naming-whole-1280-light-en');
    const xpBefore = await page.evaluate(() => Number((document.getElementById('hud-xp') || {}).textContent || 0));
    await page.click('#nm-check');
    await page.waitForSelector('#nm-results-title');
    const res = await page.evaluate(() => ({ text: document.getElementById('tree-name').textContent, focus: document.activeElement.id, counts: Object.assign({}, document.querySelector('#tree-name .nm-counts').dataset),
      rows: Array.from(document.querySelectorAll('#tree-name .nm-res')).map((s) => s.dataset.step + ':' + Array.from(s.querySelectorAll('.nm-row')).map((r) => r.dataset.result + (r.querySelector('.nm-row__icon').textContent ? '' : '!')).join('/')),
      xp: (document.getElementById('nm-xp') || {}).textContent || '', picking: !!document.querySelector('#tree-explorer .tree-node[aria-pressed]') }));
    // line 2 (8x + 4 = 20 → 8x = 16) is a one-step equation: "Combine like terms first" is close (the problem's skill,
    // the right move); the whole problem matches both skills, and the close pick of a skill line 1 already counted says so
    ok('own feedback: per step and for the whole problem, each pick named in words with an icon', res.rows.join(' ') === '1:different 2:close/extra 3:notsure/missed whole:match/match/close' && res.focus === 'nm-results-title', JSON.stringify(res.rows));
    const inStep = await page.evaluate(() => Array.from(document.querySelectorAll('#tree-name .nm-res[data-step="whole"] .nm-row')).map((r) => r.dataset.result + ':' + (r.dataset.inStep || '') + ':' + ((r.querySelector('.nm-row__note') || {}).textContent || '')));
    ok('own feedback: a whole-problem row for a skill a step already counted says "Counted in a step.", and the counts say each skill counts once', inStep.join(' ') === 'match:: match:: close:true:Counted in a step.' && res.text.includes('Each skill counts once, so a skill you named for a step isn’t counted again for the whole problem.'), JSON.stringify(inStep));
    ok('own feedback: "Different" names the move and what it did with the student\'s own terms', res.text.includes('The checker saw “Combine like terms” on line 1: putting 3x and 5x together on one side.'), res.text);
    ok('own feedback: match, extra (gently), not sure (stands) and the whole problem\'s close pick are worded kindly', res.text.includes('Match: you named ' + SK('lin-combine-first') + ', the skill the checker saw.') && res.text.includes('The checker didn’t see it here, and that’s okay.') &&
      res.text.includes('You said “I’m not sure,” and that’s okay.') && res.text.includes('On the tree this problem uses ' + SK('lin-combine-first') + '.') && !/wrong|incorrect|failed/i.test(res.text), res.text);
    // XP: line 2's close pick 1; the whole problem upgrades it to a match (+1 more) and line 1's different pick (+2)
    ok('own feedback: the counts, the XP (a close pick 1, the whole problem\'s matches upgrade it and the different one: 1 + 2) and "never costs anything"', res.counts.m === '2' && res.counts.c === '1' && res.counts.d === '1' && res.counts.u === '1' && res.xp.includes('+4 XP') && res.text.includes('never costs anything') && !res.picking, JSON.stringify(res));
    const xpAfter = await page.evaluate(() => Number((document.getElementById('hud-xp') || {}).textContent || 0));
    ok('own feedback: the XP goes into the score', xpAfter - xpBefore === 4, xpBefore + ' -> ' + xpAfter);
    await ownShot(page, 'own-feedback-1280-light-en');
    // matched skills light up on the tree; the drawer says "Named it on your own: 1"; the done rule is unchanged
    await treeShow(page, 'lin-combine-first');
    const lit = await page.evaluate(() => { const b = document.querySelector('#tree-explorer .tree-node[data-id="lin-combine-first"]'); return { named: b.classList.contains('tree-node--named'), tag: (b.querySelector('.tree-node__named') || {}).textContent, label: b.getAttribute('aria-label'), status: b.dataset.status, other: document.querySelectorAll('#tree-explorer .tree-node--named').length }; });
    ok('own: the matched skill lights up on the tree, in words as well as its look (one on this region; the other is in Ground work)', lit.named && lit.tag.includes('Named on your own') && lit.label.includes('Named on your own.') && lit.other === 1, JSON.stringify(lit));
    await page.click('#tree-explorer .tree-node[data-id="lin-combine-first"]');
    await page.waitForSelector('#tree-details .tree-named');
    const det = await text(page, '#tree-details');
    ok('own: the skill\'s drawer says "Named it on your own: 1" for this visit', det.includes('Named it on your own: 1'), det.slice(0, 300));
    await page.keyboard.press('Escape');
    // the tutor view's row for the skill: still no step explained (identifyCountsAsExplained is off by default)
    await page.check('#tree-tutor');
    await page.click('#tree-explorer .tree-node[data-id="lin-combine-first"]');
    await page.waitForSelector('#tree-details .tree-tutor-box');
    const tut = await text(page, '#tree-details .tree-tutor-box');
    ok('own: naming the skills alone doesn\'t finish a skill (the done rule is unchanged: no step explained, not done)', lit.status !== 'done' && lit.status !== 'refresh' && tut.includes('1 of 3, no step explained yet'), lit.status + ' ' + tut.slice(0, 300));
    await page.keyboard.press('Escape');
    await page.uncheck('#tree-tutor');
    // back to the work: "What you just practiced" names the matched skill; the hand-off card has the naming row
    await page.click('#view-tab-tree');
    await page.click('#view-tab-practice');
    const strip = await text(page, '#tree-strip');
    ok('own: "What you just practiced" lights the matched skills too', /Named on your own: [^.]*/.test(strip) && strip.match(/Named on your own: [^★]*/)[0].includes(SK('lin-combine-first')), strip);
    const offer2 = await text(page, '#nm-offer');
    ok('own: the offer under "You solved it" keeps the counts and "See your skills"', offer2.includes('Match 2 · Close 1 · Different 1 · Not sure 1') && offer2.includes('See your skills'), offer2);
    await page.click('#ho-show');
    const card = await page.evaluate(() => { const li = document.querySelector('#ho-card li[data-skill="lin-combine-first"]'); return { row: li ? li.textContent : '', all: document.getElementById('ho-card').textContent }; });
    ok('own: the teacher card row says "Named it: matched / close / different / not sure" and the different pick', card.row.includes('named it: matched 1 / close 0 / different 1 / not sure 0') && card.row.includes('picked “' + SK('found-one-step-equation') + '” where the checker saw “Combine like terms”'), card.row);
    // the student's counts are the card's rows added up (one act counts once on both)
    const sum = [0, 0, 0, 0];
    (card.all.match(/named it: matched \d+ \/ close \d+ \/ different \d+ \/ not sure \d+/g) || []).forEach((m) => m.match(/\d+/g).forEach((n, i) => { sum[i] += Number(n); }));
    ok('own: the student\'s counts agree with the teacher card (its rows added up: match 2, close 1, different 1, not sure 1)', sum.join() === '2,1,1,1', sum.join() + ' ' + card.all);
    ok('own: the teacher card holds ids and labels only, never the problem or the lines', !card.all.includes('3x') && !card.all.includes('8x') && !card.all.includes('= 20'), card.all);
    // "Back to my work" from the bar lands on the offer; naming the same problem again counts nothing new
    const storage = await page.evaluate(() => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = 1; } catch (e) { /* none */ } let ss = 0; try { ss = sessionStorage.length; } catch (e) { /* none */ } return { local: Object.keys(o), session: ss }; });
    ok('own: nothing is stored (only the teacher-view toggle may be) and nothing is sent', storage.local.every((k) => k === 'stepcheck-teacher') && storage.session === 0 && sent.length === 0, JSON.stringify(storage) + ' ' + sent.join(', '));
    ok('own: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- the natural names for 3x + 5x + 4 = 20: line 1 "Combine like terms first", lines 2 and 3 "a one-step equation"
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    await ownPick(page, 'lin-combine-first');
    await page.click('#nm-next');
    await ownPick(page, 'found-one-step-equation');
    await page.click('#nm-next');
    await page.click('#tree-name .nm-again__btn[data-again="found-one-step-equation"]');
    await page.click('#nm-next');
    const wl = await page.$$eval('#tree-name .nm-chip', (cs) => cs.map((c) => c.dataset.id).join(','));
    await page.click('#nm-check');
    await page.waitForSelector('#nm-results-title');
    const nat = await page.evaluate(() => ({ counts: Object.assign({}, document.querySelector('#tree-name .nm-counts').dataset), xp: (document.getElementById('nm-xp') || {}).textContent || '',
      rows: Array.from(document.querySelectorAll('#tree-name .nm-res')).map((x) => x.dataset.step + ':' + Array.from(x.querySelectorAll('.nm-row')).map((r) => r.dataset.result + (r.dataset.inStep ? '*' : '')).join('/')) }));
    ok('own natural names: every step and the whole problem match (Match 3, the whole problem\'s rows counted in the steps), +6 XP', wl === 'lin-combine-first,found-one-step-equation' && nat.rows.join(' ') === '1:match 2:match 3:match whole:match*/match*' &&
      nat.counts.m === '3' && nat.counts.c === '0' && nat.counts.d === '0' && nat.counts.u === '0' && nat.xp === '★ Named on your own: +6 XP.', JSON.stringify({ wl, nat }));
    ok('own natural names: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- naming again after the feedback earns nothing; a naming ends when the work it names changes (review findings 2, 3)
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const hud = () => page.evaluate(() => Number((document.getElementById('hud-xp') || {}).textContent || 0));
    await ownType(page);
    await ownSolve(page);
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    for (let i = 0; i < 3; i++) await page.click('#nm-unsure');
    await page.click('#nm-check');
    await page.waitForSelector('#nm-results-title');
    const r1 = await page.evaluate(() => ({ xp: !!document.getElementById('nm-xp'), rows: Array.from(document.querySelectorAll('#tree-name .nm-res')).map((x) => x.dataset.step + ':' + Array.from(x.querySelectorAll('.nm-row')).map((r) => r.dataset.result).join('/')) }));
    ok('own again: "I’m not sure" for every step earns nothing and shows what the checker saw', !r1.xp && r1.rows[0] === '1:notsure/missed', JSON.stringify(r1));
    const xp0 = await hud();
    await page.click('#nm-back');
    // the same work written a little differently is a fresh naming, but the steps were named once already
    await page.fill('#line-2', 'x=2');
    await page.click('#btn-check');
    await page.waitForSelector('#nm-open');
    ok('own again: changed lines open a fresh naming', (await text(page, '#nm-open')) === 'Name the skills');
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    await ownPick(page, 'lin-combine-first');
    await page.click('#nm-next');
    await ownPick(page, 'found-one-step-equation');
    await page.click('#nm-next');
    await ownPick(page, 'found-one-step-equation');
    await page.click('#nm-next');
    await page.click('#nm-check');
    await page.waitForSelector('#nm-results-title');
    const r2 = await page.evaluate(() => ({ xp: !!document.getElementById('nm-xp'), again: (document.getElementById('nm-again-note') || {}).textContent || '', counts: Object.assign({}, document.querySelector('#tree-name .nm-counts').dataset) }));
    ok('own again: naming the same steps again after the feedback earns no XP, and says it is just for practice', !r2.xp && r2.again === 'You named these steps before, so this time is just for practice.' && r2.counts.m === '3' && (await hud()) === xp0, JSON.stringify(r2) + ' ' + xp0);
    await treeShow(page, 'lin-combine-first');
    await page.click('#tree-explorer .tree-node[data-id="lin-combine-first"]');
    await page.waitForSelector('#tree-details');
    ok('own again: "Named it on your own" stays as it was (the first naming of each step counts)', !(await text(page, '#tree-details')).includes('Named it on your own'), (await text(page, '#tree-details')).slice(0, 200));
    await page.keyboard.press('Escape');
    // a naming in progress ends when the work becomes unfinished on the Practice tab
    await page.click('#view-tab-practice');
    await ownType(page, 'Solve 2(x + 3) = 14');
    await ownSolve(page, ['2x + 6 = 14', '2x = 8', 'x = 4']);
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    await ownPick(page, 'lin-distribute');
    await page.click('#view-tab-practice');
    await page.fill('#line-2', 'x = 3');
    await page.click('#btn-check');
    await page.waitForSelector('#line-2.is-wrong, #lines .is-wrong');
    const xp1 = await hud();
    await page.click('#view-tab-tree');
    const gone = await page.evaluate(() => ({ bar: document.getElementById('tree-name').hidden, check: !!document.getElementById('nm-check'), next: !!document.getElementById('nm-next'), pressed: document.querySelectorAll('#tree-explorer .tree-node[aria-pressed]').length, own: !document.getElementById('tree-own-box').hidden }));
    ok('own changed work: a flagged line ends the naming (no bar, no picker, the tree as usual)', gone.bar && !gone.check && !gone.next && gone.pressed === 0 && gone.own, JSON.stringify(gone));
    // back to the finished work: the naming can open again, and nothing was counted for the changed work
    await page.click('#view-tab-practice');
    await page.fill('#line-2', 'x = 4');
    await page.click('#btn-check');
    await page.waitForSelector('#nm-open');
    ok('own changed work: no XP while the work was unfinished, and the finished work can be named again', (await hud()) === xp1 && /Name the skills|Keep naming/.test(await text(page, '#nm-open')), await text(page, '#nm-open'));
    ok('own again: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- a bank word problem: naming works on any finished problem, and its first step shows the story, never the hidden equation
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const W1 = require('../src/problems.js').problems.find((p) => p.id === 'word-1');
    await page.click('#tab-word');
    await page.click('.problem-btn[data-id="word-1"]');
    await solveOnPage(page, W1);
    await page.waitForSelector('#nm-open');
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    const first = await page.evaluate(() => Array.from(document.querySelectorAll('#tree-name .nm-pair dd')).map((d) => d.textContent));
    ok('own naming (a word problem): the first step shows the story as "The problem", never its hidden equation', first.length === 2 && first[0].length > 40 && !first[0].includes('25 + 8w') && first[1] === '25 + 8w = 89', JSON.stringify(first));
    ok('own naming (a word problem): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- the mock AI coach: the photo of the problem, "Is this your problem?", the AI not sure
  {
    const { page, ctx, errors } = await newPage(browser, { mock: true });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    await page.click('#tab-custom');
    await page.waitForSelector('#own-photo');
    ok('own photo: with the AI coach on, the box offers a photo of the problem (labeled, with the privacy note)', (await text(page, '#own-photo')).includes('Take or upload a photo of your problem') && (await text(page, '#own-photo-status')).includes('Leave names and personal details out'));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await page.setInputFiles('#own-photo-input', { name: 'problem.png', mimeType: 'image/png', buffer: png });
    ok('own photo: a chosen photo shows and "Read my problem" turns on', (await text(page, '#own-photo-status')) === 'Photo ready. Press Read my problem.' && !(await page.$eval('#own-photo-read', (b) => b.disabled)) && !!(await page.$('#own-photo-thumb[alt="Your photo of the problem"]')));
    await page.click('#own-photo-read');
    await page.waitForSelector('#own-label:has-text("Is this your problem?")');
    const conf = await page.evaluate(() => ({ value: document.getElementById('custom-problem').value, focus: document.activeElement.id, btn: document.getElementById('own-use').textContent, note: document.getElementById('own-msg').textContent, sheet: document.getElementById('problem-line').textContent }));
    ok('own photo: the AI\'s reading lands in the editable box as "Is this your problem?", and nothing is solved yet', conf.value === 'Solve 3x + 5x + 4 = 20' && conf.focus === 'custom-problem' && conf.btn === 'Yes, use this problem' && conf.note.includes('Fix anything') && conf.sheet.includes('Type your own problem'), JSON.stringify(conf));
    const call = await page.evaluate(() => window.__calls.filter((c) => c.kind === 'problem').map((c) => ({ task: c.task, images: c.images, tier: c.modelTier })));
    ok('own photo: read through the AI object on the existing transcribe path, with the image', call.length === 1 && call[0].task === 'transcribe' && call[0].images && call[0].tier === 'default', JSON.stringify(call));
    await ownShot(page, 'own-photo-confirm-1280-light-en');
    await page.fill('#custom-problem', 'Solve 3x + 5x + 4 = 28');
    await page.click('#own-use');
    ok('own photo: the student can fix the reading; the button puts their version on the sheet', (await text(page, '#problem-line')).includes('3x + 5x + 4 = 28'));
    // the AI isn't sure: the student types the problem instead
    await page.evaluate(() => { window.__problemReply = { problem: 'Solve 2x + 1 = 9 and 3x = 4', sure: false }; });
    await page.setInputFiles('#own-photo-input', { name: 'problem2.png', mimeType: 'image/png', buffer: png });
    await page.click('#own-photo-read');
    await page.waitForSelector('#own-photo-status:has-text("couldn’t read the problem for sure")');
    const uns = await page.evaluate(() => ({ label: document.getElementById('own-label').textContent, focus: document.activeElement.id, value: document.getElementById('custom-problem').value }));
    ok('own photo: when the AI isn\'t sure, it asks the student to type the problem (no guess in the box)', uns.label === 'Type your problem' && uns.focus === 'custom-problem' && !uns.value.includes('2x + 1'), JSON.stringify(uns));
    ok('own photo: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- keyboard only: type, solve, name each step (search, arrow keys, Enter), the whole, check
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const press = async (k, n) => { for (let i = 0; i < (n || 1); i++) await page.keyboard.press(k); };
    await page.focus('#tab-custom');
    await press('Enter');
    await page.focus('#custom-problem');
    await page.keyboard.type(OWN_PROBLEM);
    await press('Enter');
    const kbConfirm = await page.evaluate(() => ({ stage: document.getElementById('own-box').dataset.stage, focus: document.activeElement.id }));
    await press('Enter');
    await page.focus('#line-0');
    // Enter starts a new line as a copy of the line above (copy-down lines): select it and type over it
    for (let i = 0; i < OWN_LINES.length; i++) { if (i) { await press('Enter'); await press('Control+A'); } await page.keyboard.type(OWN_LINES[i]); }
    await page.focus('#btn-check');
    await press('Enter');
    await page.waitForSelector('#nm-open');
    await page.focus('#nm-open');
    await press('Enter');
    await page.waitForSelector('#nm-bar-title');
    const kb0 = await page.evaluate(() => document.activeElement.id);
    // Tab from the bar reaches the tree's search; a search picks a skill (its drawer opens)
    let reached = false;
    for (let i = 0; i < 12 && !reached; i++) { await press('Tab'); reached = await page.evaluate(() => document.activeElement.id === 'te-search'); }
    await page.keyboard.type('like terms combined first');
    await press('Enter');
    await page.waitForSelector('#nm-use');
    let onUse = false;
    for (let i = 0; i < 12 && !onUse; i++) { await press('Tab'); onUse = await page.evaluate(() => document.activeElement.id === 'nm-use'); }
    await press('Enter');
    await page.waitForSelector('#tree-name .nm-chip[data-id="lin-combine-first"]');
    const kb1 = await page.evaluate(() => document.activeElement.id);
    // the bar's buttons by real Tab presses from where the focus lands (the step's title)
    const tabTo = async (id) => { for (let i = 0; i < 12; i++) { if (await page.evaluate((x) => document.activeElement.id === x, id)) return true; await press('Tab'); } return page.evaluate((x) => document.activeElement.id === x, id); };
    const tabs = [];
    await press('Enter');   // "Next step" (focused after "Use this skill")
    await page.waitForSelector('#nm-bar-title:has-text("Step 2 of 3")');
    tabs.push(await tabTo('nm-unsure'));
    await press('Enter');
    await page.waitForSelector('#nm-bar-title:has-text("Step 3 of 3")');
    tabs.push(await tabTo('nm-unsure'));
    await press('Enter');
    await page.waitForSelector('#nm-check');
    tabs.push(await tabTo('nm-check'));
    await press('Enter');
    await page.waitForSelector('#nm-results-title');
    const kb2 = await page.evaluate(() => ({ focus: document.activeElement.id, rows: document.querySelectorAll('#tree-name .nm-row').length }));
    ok('own (keyboard only): type, confirm, solve, open the naming, search a skill, use it, move on, "I’m not sure", check, by Tab and Enter', kbConfirm.stage === 'confirm' && kbConfirm.focus === 'custom-problem' && kb0 === 'nm-bar-title' && reached && onUse && kb1 === 'nm-next' && tabs.every(Boolean) && kb2.focus === 'nm-results-title' && kb2.rows > 0, JSON.stringify({ kbConfirm, kb0, reached, onUse, kb1, tabs, kb2 }));
    // arrow keys move between skills on the climb
    await page.focus('#tree-explorer .tree-node[data-id="lin-combine-first"]');
    const focused = () => page.evaluate(() => { const a = document.activeElement; return a && a.classList.contains('tree-node') ? a.dataset.id : null; });
    await press('ArrowDown');
    let moved = await focused();
    if (moved === 'lin-combine-first') { await press('ArrowUp'); moved = await focused(); }
    ok('own (keyboard only): arrow keys move between the skills on the tree', !!moved && moved !== 'lin-combine-first', String(moved));
    await page.focus('#nm-back');
    await press('Enter');
    ok('own (keyboard only): "Back to my work" lands on the offer on Practice', await page.evaluate(() => document.activeElement.id === 'nm-open' && !document.getElementById('view-practice').hidden));
    ok('own (keyboard only): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- Spanish, a phone (320 and 390 px), dark and forced colors
  for (const v of [{ name: 'es', query: '?lang=es' }, { name: '320', viewport: { width: 320, height: 720 } }, { name: '390-dark-es', viewport: { width: 390, height: 844 }, dark: true, query: '?lang=es' }, { name: 'forced', forced: true }, { name: '1280-dark', dark: true }]) {
    const { page, ctx, errors } = await newPage(browser, { viewport: v.viewport, dark: v.dark, forced: v.forced, query: v.query });
    const es = (v.query || '').includes('es');
    const wide = async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.click('#tab-custom');
    await page.fill('#custom-problem', 'hola');
    await page.click('#own-use');
    const w0 = await wide();
    if (es) ok('own (' + v.name + '): the kind note and the forms are in Spanish', (await text(page, '#own-msg')).includes('El revisor todavía no puede leer ese.') && (await text(page, '#own-msg')).includes('Resuelve 3x − 7 = 11'));
    await ownShot(page, 'own-cant-read-' + v.name);
    await ownType(page, es ? 'Resuelve ' + OWN_PROBLEM : OWN_PROBLEM);
    await ownSolve(page);
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    const w1 = await wide();
    await ownShot(page, 'own-naming-step-' + v.name);
    await ownTap(page, 'found-one-step-equation');
    const w2 = await wide();
    await ownShot(page, 'own-naming-drawer-' + v.name);
    await page.click('#nm-use');
    await page.click('#nm-next');
    await ownPick(page, 'lin-combine-first');
    await page.click('#nm-next');
    await page.click('#nm-unsure');
    const w3 = await wide();
    await ownShot(page, 'own-naming-whole-' + v.name);
    await page.click('#nm-check');
    await page.waitForSelector('#nm-results-title');
    const w4 = await wide();
    await page.evaluate(() => document.getElementById('nm-results-title').scrollIntoView({ block: 'start' }));
    await ownShot(page, 'own-feedback-' + v.name);
    const t2 = await text(page, '#tree-name');
    if (es) ok('own (' + v.name + '): the bar and the feedback are in Spanish, with the student\'s own terms', t2.includes('Cómo se comparan tus elecciones') && t2.includes('El revisor vio «Combinar términos semejantes» en la línea 1: juntar 3x y 5x en un lado.') && t2.includes('Coincide') && !/\b(wrong|incorrect)\b/i.test(t2), t2);
    ok('own (' + v.name + '): no sideways scroll on the box, the bar, the drawer, the whole list or the feedback', [w0, w1, w2, w3, w4].every((x) => x <= 0), JSON.stringify([w0, w1, w2, w3, w4]));
    if (v.forced) {
      const look = await page.evaluate(() => { const cs = (sel, p) => { const e = document.querySelector(sel); return e ? getComputedStyle(e)[p] : null; }; return { bar: cs('#tree-name', 'borderTopColor'), row: cs('#tree-name .nm-row', 'borderTopColor'), icon: cs('#tree-name .nm-row--match .nm-row__icon', 'color') }; });
      ok('own (forced colors): the bar and the rows keep borders, and a match keeps its icon in the system colors', look.bar && look.row && look.icon && look.bar !== 'rgba(0, 0, 0, 0)' && look.row !== 'rgba(0, 0, 0, 0)', JSON.stringify(look));
    }
    if (v.dark) {
      const bg = await page.evaluate(() => getComputedStyle(document.getElementById('tree-name')).backgroundColor);
      ok('own (' + v.name + '): the bar takes the dark colors', bg === 'rgb(21, 28, 38)', bg);
    }
    ok('own (' + v.name + '): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- the class server: a "My own problem" counts as "custom" in five-field bodies; naming the skills sends nothing
  {
    const os = require('os');
    const { createServer } = require('../server/index.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-e2e-own-'));
    const server = createServer({ client: null, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
      classes: { file: path.join(dir, 'classes.json'), max: 50, createLimit: { max: 20, windowMs: 3600000 }, eventLimit: { max: 500, windowMs: 300000 } } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
    const S1 = await serverPage(browser, base + '/?class=' + made.code);
    const sp = S1.page;
    await sp.waitForSelector('#class-leave');
    const sent = [];
    sp.on('request', (r) => { if (!/fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push({ what: r.method() + ' ' + new URL(r.url()).pathname, body: r.postData() }); });
    await ownType(sp);
    await ownSolve(sp);
    await sp.waitForTimeout(300);
    const n0 = sent.length;
    await sp.click('#nm-open');
    await ownPick(sp, 'lin-combine-first');
    await sp.click('#nm-next'); await sp.click('#nm-unsure'); await sp.click('#nm-unsure');
    await sp.click('#nm-check');
    await sp.waitForSelector('#nm-results-title');
    await sp.waitForTimeout(300);
    const events = sent.filter((x) => x.what === 'POST /api/class/event').map((x) => JSON.parse(x.body));
    const FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes'];
    ok('class + own: "My own problem" counts as "custom" in five-field bodies, finished once; naming the skills sends nothing', sent.every((x) => x.what === 'POST /api/class/event') && events.length === 1 && n0 === 1 &&
      events.every((b) => Object.keys(b).every((k) => FIELDS.includes(k)) && b.problem === 'custom') && events[0].outcome === 'finished', JSON.stringify(sent));
    ok('class + own: no page errors', S1.errors.length === 0, S1.errors.join(' | '));
    await S1.ctx.close();
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ------------------------------------------------ 4v. The quick check-up (step N): cards, Start here, region checks
// The page's default check-up (diagnostic.mode 'quick'): one card per skill along short chains, "I can do this" opening
// one typed question the engine checks, a second try after a first miss, a step down after a second, the same line at
// every region's end, Go back, Stop and Keep going, the done screen (n = 0 and n ≥ 1) with Start here and "Show your
// teacher", Start here on the tree and the path (never locked), the region check's quiet offer and "Not now", the tutor's
// lines, phone keys at 320 px, Spanish, dark, forced colors, nothing stored or sent, five-field class bodies.
// E2E_ONLY=quick runs these checks alone.
const QC_ITEMS = require('../data/diagnostic-items.json').items;
const QC_CFG = require('../src/tree-config.js').diagnostic.quick;
// the screen the check-up shows: { kind, skill, key, n, focus, text }
async function qcScreen(page) {
  return page.evaluate(() => {
    const el = document.getElementById('tree-diag'), hd = document.getElementById('qc-head'), pr = document.getElementById('qc-problem');
    const kind = document.getElementById('qc-done') ? 'done' : document.getElementById('qc-can') ? 'card' : document.getElementById('qc-answer') ? 'question' : document.getElementById('qc-yes') ? 'anyway' : document.getElementById('qc-next') ? 'end' : document.getElementById('qc-start') ? 'intro' : 'none';
    const cnt = document.getElementById('qc-count');
    return { kind, skill: hd ? hd.dataset.skill : null, qkind: hd ? hd.dataset.kind || null : null, key: pr ? pr.dataset.key : null, n: cnt ? cnt.textContent : null,
      focus: document.activeElement ? document.activeElement.id : null, text: el ? el.innerText.replace(/\s+/g, ' ').trim() : '' };
  });
}
const qcAnswerOf = (key) => { const m = /^item:[^:]+:(\d+)$/.exec(key || ''); return m ? QC_ITEMS[Number(m[1])].answer : null; };
async function qcRight(page) { const s = await qcScreen(page); await page.fill('#qc-answer', qcAnswerOf(s.key)); await page.press('#qc-answer', 'Enter'); }
async function qcMiss(page) { await page.fill('#qc-answer', '9999'); await page.press('#qc-answer', 'Enter'); }
// drive the check-up to its done screen: policy(screen) -> 'can' | 'not-sure' | 'new' | 'right' | 'miss' | 'yes' | 'skip' | 'next'
async function qcDrive(page, policy, max) {
  const seen = [];
  for (let i = 0; i < (max || 40); i++) {
    const sc = await qcScreen(page);
    seen.push(sc);
    if (sc.kind === 'done' || sc.kind === 'intro' || sc.kind === 'none') break;
    const a = policy(sc, seen);
    if (!a) break;
    if (a === 'right') await qcRight(page); else if (a === 'miss') await qcMiss(page);
    else await page.click({ can: '#qc-can', 'not-sure': '#qc-not-sure', new: '#qc-new', yes: '#qc-yes', skip: '#qc-skip', next: '#qc-next', stop: '#qc-stop', back: '#qc-back', notyet: '#qc-notsure-yet' }[a]);
  }
  return seen;
}
async function qcOpen(page) {
  await page.click('#view-tab-tree');
  await page.waitForSelector('#qc-start');
}
const QC_END = 'Got it. We’ll work on this one together.';
async function quickChecks(browser) {
  const F = QC_CFG.spine.foundations;
  // ---- the intro, then the card flow by keyboard only
  {
    const { page, ctx, errors } = await newPage(browser, { mode: 'quick' });
    await qcOpen(page);
    const intro = await text(page, '#tree-diag');
    const minutes = Math.round((QC_CFG.maxQuestions * 35 + QC_CFG.maxCards * QC_CFG.secondsPerCard) / 60);
    ok('quick: the intro says what it is for and how long, never "test"', intro.includes('Show what you already know, so you can skip it. About ' + minutes + ' minutes.') && !/\btest\b|\bscore\b/i.test(intro), intro);
    await page.focus('#qc-start');
    await page.keyboard.press('Enter');
    let sc = await qcScreen(page);
    ok('quick, keyboard: card 1 of up to 10, focus on its heading, the warm-up skill, a sample', sc.kind === 'card' && sc.n === 'Card 1 of up to 10' && sc.focus === 'qc-head' && sc.skill === F[0] && !!(await page.$('#qc-sample')), JSON.stringify(sc));
    const desc = require('../data/skills.json').find((x) => x.id === F[0]).studentDescription;
    ok('quick: the card shows the first sentence of the student description, not the name', (await text(page, '#qc-head')) === desc.split(/(?<=[.!?])\s/)[0].trim(), await text(page, '#qc-head'));
    const labels = await page.$$eval('.qc-choices button', (bs) => bs.map((b) => ({ t: b.textContent, h: b.getBoundingClientRect().height, icon: !!b.querySelector('[aria-hidden="true"]') })));
    ok('quick: three buttons in words with icons, each at least 44 px tall', labels.map((x) => x.t.replace(/^\W+/, '')).join('|') === 'I can do this|Not sure|New to me' && labels.every((x) => x.h >= 44 && x.icon), JSON.stringify(labels));
    await tabKey(page);
    ok('quick, keyboard: Tab from the heading reaches "I can do this"', (await page.evaluate(() => document.activeElement.id)) === 'qc-can');
    await page.keyboard.press('Enter');
    sc = await qcScreen(page);
    ok('quick, keyboard: "I can do this" on the warm-up: the entry\'s card next, focus on its heading', sc.kind === 'card' && sc.skill === QC_CFG.entry.foundations && sc.focus === 'qc-head' && sc.n === 'Card 2 of up to 10', JSON.stringify(sc));
    await tabKey(page); await page.keyboard.press('Enter');
    sc = await qcScreen(page);
    ok('quick, keyboard: "I can do this": the question, focus on its heading', sc.kind === 'question' && sc.skill === QC_CFG.entry.foundations && sc.focus === 'qc-head', JSON.stringify(sc));
    await tabKey(page);
    ok('quick, keyboard: Tab reaches the answer box (labelled)', await page.evaluate(() => document.activeElement.id === 'qc-answer' && document.activeElement.getAttribute('aria-label') === 'Your final answer'));
    await page.keyboard.type('%%%'); await page.keyboard.press('Enter');
    ok('quick: an answer the checker can\'t read gets one more try, focus stays in the box', (await qcScreen(page)).key === sc.key && (await text(page, '#qc-note')).includes('can’t read') && (await page.evaluate(() => document.activeElement.id)) === 'qc-answer');
    await page.fill('#qc-answer', qcAnswerOf(sc.key)); await page.keyboard.press('Enter');
    const after = await qcScreen(page);
    ok('quick, keyboard: a right answer moves on (no verdict shown)', after.key !== sc.key && !/right|correct|wrong|incorrect/i.test(after.text), JSON.stringify(after));
    ok('quick: no page errors (keyboard)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- each button's path, the second try, stepping down, "Want to try one anyway?", the shared line, Go back
  {
    const { page, ctx, errors } = await newPage(browser, { mode: 'quick' });
    await qcOpen(page);
    await page.click('#qc-start');
    // "New to me" on card 1 (the bottom of its chain): "Want to try one anyway?", then Skip: the region ends with the line
    await page.click('#qc-new');
    let sc = await qcScreen(page);
    ok('quick: "New to me" on card 1: "Want to try one anyway?" with Yes and Skip', sc.kind === 'anyway' && sc.text.includes('Want to try one anyway?') && sc.focus === 'qc-head', JSON.stringify(sc));
    await page.click('#qc-yes');
    ok('quick: Yes: the question', (await qcScreen(page)).kind === 'question');
    await page.click('#qc-back');
    ok('quick: Go back from the question: "Want to try one anyway?" again', (await qcScreen(page)).kind === 'anyway');
    await page.click('#qc-skip');
    sc = await qcScreen(page);
    const endNew = sc.text;
    ok('quick: Skip: the shared line and Next', sc.kind === 'end' && sc.text.includes(QC_END) && sc.focus === 'qc-head', JSON.stringify(sc));
    await page.click('#qc-back'); await page.click('#qc-back');
    sc = await qcScreen(page);
    ok('quick: Go back twice: card 1 again, with no Go back on it', sc.kind === 'card' && sc.skill === F[0] && !(await page.$('#qc-back')), JSON.stringify(sc));
    // "I can do this" twice, then a miss: a second question on the same skill, another item
    await page.click('#qc-can'); await page.click('#qc-can');
    const q1 = await qcScreen(page);
    await qcMiss(page);
    const q2 = await qcScreen(page);
    ok('quick: a first miss: one more question on the same skill, another item, no verdict', q2.kind === 'question' && q2.skill === q1.skill && q2.key !== q1.key && q2.qkind === 'retry' && !/wrong|incorrect|not right/i.test(q2.text), JSON.stringify([q1, q2]));
    await qcMiss(page);
    const down = await qcScreen(page), below = F[F.indexOf(q1.skill) - 1];
    ok('quick: a second miss steps down once, to the skill under it in the chain', [down.skill].includes(below) && (down.kind === 'card' || down.kind === 'question'), JSON.stringify(down));
    // Go back undoes the answer (its "not yet" too); the question answered is never asked again
    await page.click('#qc-back');
    const q2b = await qcScreen(page);
    ok('quick: Go back after an answer: the same skill, never an item already answered', q2b.kind === 'question' && q2b.skill === q1.skill && ![q1.key, q2.key].includes(q2b.key), JSON.stringify(q2b));
    await qcMiss(page);
    // finish the region by missing: the line again
    const rest = await qcDrive(page, (x) => (x.kind === 'card' ? 'can' : x.kind === 'question' ? 'miss' : x.kind === 'anyway' ? 'skip' : null), 12);
    const endMiss = rest.find((x) => x.kind === 'end');
    ok('quick: the region ends after misses with the same line', !!endMiss && endMiss.text.includes(QC_END), JSON.stringify(rest.map((x) => x.kind)));
    ok('quick: the end screen is the same after "New to me" and after misses (nothing revealed)', !!endMiss && endMiss.text === endNew, endMiss && endMiss.text + ' / ' + endNew);
    ok('quick: no page errors (paths)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- "Not sure" steps down a card; the line on that path too; Stop for now and Keep going
  {
    const { page, ctx, errors } = await newPage(browser, { mode: 'quick' });
    await qcOpen(page);
    await page.click('#qc-start');
    await page.click('#qc-can');   // warm-up
    await page.click('#qc-not-sure');   // the entry
    let sc = await qcScreen(page);
    ok('quick: "Not sure" on the entry: an easier one, one step down the chain', sc.skill === F[F.indexOf(QC_CFG.entry.foundations) - 1], JSON.stringify(sc));
    const seen = await qcDrive(page, (x) => (x.kind === 'card' ? 'not-sure' : x.kind === 'question' ? 'right' : x.kind === 'anyway' ? 'skip' : null), 10);
    const end = seen.find((x) => x.kind === 'end');
    ok('quick: the region ends after "Not sure" with the same line', !!end && end.text.startsWith(QC_END), JSON.stringify(seen.map((x) => x.kind)));
    await page.click('#qc-next');
    sc = await qcScreen(page);
    const nBefore = sc.n;
    await page.click('#qc-stop');
    ok('quick: Stop for now: the done screen, with Keep going and Start here', !!(await page.$('#qc-done')) && !!(await page.$('#qc-resume')) && !!(await page.$('#qc-go')) && (await page.evaluate(() => document.activeElement.id)) === 'qc-done');
    await page.click('#qc-close');
    ok('quick: after closing the done screen, "Keep going" is still there for the visit', !!(await page.$('#qc-resume')) && (await text(page, '#tree-diag')).includes('You can keep going any time during this visit.'));
    await page.click('#qc-resume');
    const kg = await qcScreen(page);
    ok('quick: Keep going: the next card, never the one stopped on', (kg.kind === 'card' || kg.kind === 'end') && kg.n !== nBefore && kg.skill !== sc.skill, JSON.stringify([sc, kg]));
    if (kg.kind === 'card') {
      await page.click('#qc-back');
      const bk = await qcScreen(page);
      ok('quick: Go back after Keep going: the card stopped on, never the done screen', bk.kind === 'card' && bk.skill === sc.skill, JSON.stringify(bk));
    }
    ok('quick: no page errors (not sure, stop)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- the done screens (n = 0 and n ≥ 1), "Show your teacher" before any problem, Start here on the tree and the path
  {
    const { page, ctx, errors } = await newPage(browser, { mode: 'quick' });
    const sent = []; page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); });
    await qcOpen(page);
    await page.click('#qc-start');
    await qcDrive(page, (x) => (x.kind === 'card' ? 'new' : x.kind === 'question' ? 'miss' : x.kind === 'anyway' ? 'skip' : 'next'), 40);
    ok('quick: "New to me" everywhere: n = 0 done screen, one big Start here, no score or count of misses', (await text(page, '#qc-done')) === 'Your tree is ready. We picked a good place to start.' &&
      (await text(page, '#qc-go')).includes('Start here:') && !/\d+ (missed|wrong)|score|\d+ of \d+ right/i.test(await text(page, '#tree-diag')), await text(page, '#tree-diag'));
    await page.click('#qc-teacher');
    const card = await text(page, '#ho-card-qc');
    ok('quick: "Show your teacher" before any problem is finished: the card with the check-up row and a line to copy', card.includes('Check-up') && card.includes('Starting at:') && card.includes('(new to them)') &&
      card.includes('teach this move from the start, then watch one problem') && /Start here: .+ \(new to them\); also: .+; checked once, recheck another day: none/.test(card), card);
    ok('quick: the card never shows the tutor-only lines', !card.includes('Picked I can do this') && !card.includes('Picked New to me'), card);
    await ctx.close();
    // n ≥ 1: an honest strong student
    const P2 = await newPage(browser, { mode: 'quick' }), p2 = P2.page;
    const sent2 = []; p2.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent2.push(r.method() + ' ' + u); });
    await qcOpen(p2);
    await p2.click('#qc-start');
    await qcDrive(p2, (x) => (x.kind === 'card' ? (x.skill && /^(found|lin|expr-mult|expr-mono)/.test(x.skill) ? 'can' : 'not-sure') : x.kind === 'question' ? (/^(found|lin|expr)/.test(x.skill) ? 'right' : 'miss') : x.kind === 'anyway' ? 'yes' : 'next'), 40);
    const done = await text(p2, '#qc-done');
    ok('quick: n ≥ 1 done screen: "You already know {n} skills. They are marked done on your tree."', /^You already know (\d+ skills\. They are|1 skill\. It is) marked done on your tree\.$/.test(done), done);
    const others = await p2.$('#qc-others');
    ok('quick: other places to start are collapsed', !others || !(await p2.$eval('#qc-others', (d) => d.open)));
    await p2.click('#qc-close');
    const starts = await p2.evaluate(() => Array.from(document.querySelectorAll('[data-start-here]')).map((b) => ({ id: b.dataset.id, st: b.dataset.status, label: b.getAttribute('aria-label') })));
    ok('quick: Start here on the tree, in words, never on a locked skill, at most 3', starts.length >= 1 && starts.length <= 3 && starts.every((x) => (x.st === 'open' || x.st === 'working') && /Start here\. A good place to start\./.test(x.label)), JSON.stringify(starts));
    const hudNext = await p2.$eval('.hud-next', (e) => e.textContent).catch(() => '');
    const firstName = starts.length ? await p2.$eval('[data-start-here] .tree-node__name', (e) => e.textContent) : '';
    ok('quick: "Next on your path" is the first Start here skill', !!firstName && hudNext.includes(firstName), hudNext + ' / ' + firstName);
    const here = await p2.evaluate(() => { location.hash = '#map'; return true; }).then(() => p2.waitForSelector('[data-here="true"]')).then(() => p2.$eval('[data-here="true"]', (e) => e.closest('[data-unit]').dataset.unit)).catch(() => null);
    ok('quick: "You are here" on the world map is the first Start here skill\'s region', !!here && starts.length && SKILL_UNIT[starts[0].id] === here, here + ' / ' + JSON.stringify(starts[0]));
    // the node panel: "Checked once in the check-up" on a skill the check-up found
    const doneIds = await p2.evaluate(() => Array.from(document.querySelectorAll('.tree-node[data-status="done"]')).map((b) => b.dataset.id));
    const foundOne = doneIds[0] || 'found-integer-add-sub';
    await treeOpen(p2, foundOne);
    ok('quick: the node panel says "Checked once in the check-up" on a skill it found', (await text(p2, '#tree-details')).includes('Checked once in the check-up.'), await text(p2, '#tree-details'));
    await p2.keyboard.press('Escape');
    // the tutor-only lines
    await p2.check('#tree-tutor');
    const tut = await text(p2, '#tree-tutor-summary');
    ok('quick: the tutor view has "Picked I can do this, then started here" and "Picked New to me", and the full check-up', tut.includes('Picked I can do this, then started here:') && tut.includes('Picked New to me:') && !!(await p2.$('#qc-full')), tut.slice(0, 400));
    await p2.click('#qc-full');
    ok('quick: the tutor\'s "Full check-up" switches to the 17-question check-up', !!(await p2.$('#diag-start')) && (await text(p2, '#qc-full')).includes('Back to the quick check-up'));
    ok('quick: nothing sent during either check-up (no request beyond the page)', sent.length === 0 && sent2.length === 0 && P2.errors.length === 0, sent.concat(sent2).join(' | ') + P2.errors.join(' | '));
    const store = await p2.evaluate(() => { const o = []; try { for (let i = 0; i < localStorage.length; i++) o.push(localStorage.key(i)); } catch (e) { /* none */ } let ss = 0; try { ss = sessionStorage.length; } catch (e) { /* none */ } return { local: o, session: ss }; });
    ok('quick: nothing stored (only the teacher-view toggle may be)', store.local.every((k) => k === 'stepcheck-teacher') && store.session === 0, JSON.stringify(store));
    ok('quick: no page errors (done screens)', errors.length === 0, errors.join(' | '));
    await P2.ctx.close();
  }
  // ---- the region check's offer: only after a tap on the world map, once a visit, "Not now", the panel's button
  {
    const { page, ctx, errors } = await newPage(browser, { mode: 'quick' });
    await qcOpen(page);
    await page.evaluate(() => { location.hash = '#branch-expressions'; });
    await page.waitForSelector('.te-branch[data-unit="expressions"]');
    ok('quick: a hash link to a region never brings the offer', !(await page.$('#qc-offer')));
    await page.evaluate(() => { location.hash = '#map'; });
    await page.waitForSelector('.te-card[data-unit="expressions"]');
    await page.click('.te-card[data-unit="expressions"]:visible');
    await page.waitForSelector('.te-branch[data-unit="expressions"]');
    const offer = await page.$('#qc-offer');
    ok('quick: a tap on the world map: the quiet line in the region\'s header, focus never on it', !!offer && (await text(page, '#qc-offer')).includes('Quick check for this region: about') &&
      (await page.evaluate(() => !document.getElementById('qc-offer').contains(document.activeElement))) && !(await page.$('#qc-offer[role="dialog"], #qc-offer[role="alert"]')));
    await page.click('#qc-offer-no');
    ok('quick: "Not now": the line goes', !(await page.$('#qc-offer')));
    await page.evaluate(() => { location.hash = '#map'; });
    await page.waitForSelector('.te-card[data-unit="number"]');
    await page.click('.te-card[data-unit="number"]:visible');
    await page.waitForSelector('.te-branch[data-unit="number"]');
    ok('quick: after "Not now", no automatic offer again this visit', !(await page.$('#qc-offer')));
    await treeOpen(page, 'num-simplify-sqrt');
    ok('quick: the node panel\'s "Check this region" stays', !!(await page.$('#qc-region-panel')));
    await page.click('#qc-region-panel');
    const rs = await qcScreen(page);
    ok('quick: "Check this region": the same cards along that region\'s chain, under its name', rs.kind === 'card' && QC_CFG.spine.number.includes(rs.skill) && (await text(page, '.qc-region')) === 'Quick check: Numbers and roots', JSON.stringify(rs));
    await page.click('#qc-stop');
    await page.click('#qc-resume');
    const rk = await qcScreen(page);
    ok('quick: a region check, Stop for now then Keep going: another card of that region, not the end', (rk.kind === 'card' || rk.kind === 'question') && rk.skill !== rs.skill, JSON.stringify(rk));
    const rseen = await qcDrive(page, (x) => (x.kind === 'card' ? 'can' : x.kind === 'question' ? 'right' : x.kind === 'anyway' ? 'yes' : 'next'), 20);
    ok('quick: a region check asks at most ' + require('../src/tree-config.js').diagnostic.region.maxQuestions + ' questions', rseen.filter((x) => x.kind === 'question').length <= require('../src/tree-config.js').diagnostic.region.maxQuestions && rseen[rseen.length - 1].kind === 'done', JSON.stringify(rseen.map((x) => x.kind)));
    ok('quick: no page errors (region check)', errors.length === 0, errors.join(' | '));
    await ctx.close();
    // a save code loaded this visit: no offer
    const P3 = await newPage(browser, { mode: 'quick' }), p3 = P3.page;
    await qcOpen(p3);
    const code = await text(p3, '#save-code');
    await p3.fill('#save-input', code); await p3.click('#save-load');
    await p3.evaluate(() => { location.hash = '#map'; });
    await p3.waitForSelector('.te-card[data-unit="expressions"]');
    await p3.click('.te-card[data-unit="expressions"]:visible');
    await p3.waitForSelector('.te-branch[data-unit="expressions"]');
    ok('quick: no offer once a save code was loaded this visit', !(await p3.$('#qc-offer')));
    await P3.ctx.close();
    // a tap on one region, then another region reached by a hash link: no offer there (the tap is forgotten)
    const P4 = await newPage(browser, { mode: 'quick' }), p4 = P4.page;
    await qcOpen(p4);
    await p4.evaluate(() => { location.hash = '#map'; });
    await p4.waitForSelector('.te-card[data-unit="expressions"]');
    await p4.click('.te-card[data-unit="expressions"]:visible');
    await p4.waitForSelector('#qc-offer');
    await p4.evaluate(() => { location.hash = '#branch-quadratics'; });
    await p4.waitForSelector('.te-branch[data-unit="quadratics"]');
    ok('quick: a tap on one region, then a hash link to another: no offer there', !(await p4.$('#qc-offer')));
    await p4.evaluate(() => { location.hash = '#branch-expressions'; });
    await p4.waitForSelector('.te-branch[data-unit="expressions"]');
    ok('quick: back to the tapped region by a hash link: no offer either (the tap was forgotten)', !(await p4.$('#qc-offer')));
    await P4.ctx.close();
    // an unlock check opened while the offer shows takes the offer down, and no region check can start under it
    const P5 = await newPage(browser, { mode: 'quick' }), p5 = P5.page;
    await qcOpen(p5);
    await p5.evaluate(() => { location.hash = '#map'; });
    await p5.waitForSelector('.te-card[data-unit="expressions"]');
    await p5.click('.te-card[data-unit="expressions"]:visible');
    await p5.waitForSelector('#qc-offer');
    await treeOpen(p5, 'expr-factor-structure');
    await p5.click('#unl-offer');
    await p5.waitForSelector('#unl-answer');
    ok('quick: an unlock check opened: the region offer goes, and the panel has no "Check this region"', !(await p5.$('#qc-offer')) && !(await p5.$('#qc-region-panel')));
    ok('quick: no page errors (offer and unlock)', P5.errors.length === 0 && P4.errors.length === 0, P5.errors.concat(P4.errors).join(' | '));
    await P5.ctx.close();
  }
  // ---- 320 px with phone keys, Spanish, dark mode, forced colors
  {
    const { page, ctx, errors } = await newPage(browser, { mode: 'quick', viewport: { width: 320, height: 700 }, query: '?lang=es' });
    await qcOpen(page);
    ok('quick, Spanish: the intro', (await text(page, '#tree-diag')).includes('Muestra lo que ya sabes para saltarlo. Unos') && !/prueba|examen|puntaje|calificación/i.test(await text(page, '#tree-diag')));
    await page.click('#qc-start');
    const es = await page.$$eval('.qc-choices button', (bs) => bs.map((b) => b.textContent.replace(/^\W+/, '')));
    ok('quick, Spanish: Sé hacerlo, No estoy seguro, Es nuevo para mí', es.join('|') === 'Sé hacerlo|No estoy seguro|Es nuevo para mí', es.join('|'));
    ok('quick, Spanish: Tarjeta 1 de 10 como máximo', (await text(page, '#qc-count')) === 'Tarjeta 1 de 10 como máximo');
    await page.click('#qc-can'); await page.click('#qc-can');
    ok('quick, 320 px: the phone keys with "More keys" on the question', !!(await page.$('#qc-keys-more')) && (await page.$$eval('#qc-keys .key--more', (k) => k.every((x) => x.offsetParent === null))));
    await page.click('#qc-keys-more');
    ok('quick, 320 px: "More keys" opens the rest', (await page.$$eval('#qc-keys .key--more', (k) => k.some((x) => x.offsetParent !== null))) && (await page.getAttribute('#qc-keys-more', 'aria-expanded')) === 'true');
    await page.click('#qc-keys .key--first');
    ok('quick, 320 px: a key writes into the answer box', (await page.inputValue('#qc-answer')).length > 0);
    ok('quick, 320 px: no sideways scroll, buttons at least 44 px', await page.evaluate(() => document.documentElement.scrollWidth <= 320 && Array.from(document.querySelectorAll('#tree-diag .qc-btn')).every((b) => b.getBoundingClientRect().height >= 44)));
    await page.click('#qc-notsure-yet');
    await qcMiss(page).catch(() => {});
    await qcDrive(page, (x) => (x.kind === 'card' ? 'new' : x.kind === 'question' ? 'miss' : x.kind === 'anyway' ? 'skip' : 'next'), 40);
    ok('quick, Spanish: the done screen and Start here', (await text(page, '#qc-go')).includes('Empieza aquí:'), await text(page, '#tree-diag'));
    ok('quick: no page errors (Spanish, 320 px)', errors.length === 0, errors.join(' | '));
    await ctx.close();
    for (const mode of ['dark', 'forced']) {
      const D2 = await newPage(browser, { mode: 'quick', dark: mode === 'dark' });
      if (mode === 'forced') await D2.page.emulateMedia({ forcedColors: 'active' });
      await qcOpen(D2.page);
      await D2.page.click('#qc-start');
      const look = await D2.page.evaluate(() => Array.from(document.querySelectorAll('.qc-choices button')).map((b) => { const c = getComputedStyle(b); return { color: c.color, bg: c.backgroundColor, h: b.getBoundingClientRect().height, vis: b.offsetParent !== null }; }));
      ok('quick, ' + mode + ': the three buttons show, labeled and tall enough', look.length === 3 && look.every((x) => x.vis && x.h >= 44 && x.color !== x.bg), JSON.stringify(look));
      ok('quick, ' + mode + ': no page errors', D2.errors.length === 0, D2.errors.join(' | '));
      await D2.ctx.close();
    }
  }
  // ---- the class server: the check-up sends nothing; a problem after it, five-field bodies only
  {
    const os = require('os');
    const { createServer } = require('../server/index.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-e2e-qc-'));
    const server = createServer({ client: null, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
      classes: { file: path.join(dir, 'classes.json'), max: 50, createLimit: { max: 20, windowMs: 3600000 }, eventLimit: { max: 500, windowMs: 300000 } } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
    const S1 = await serverPage(browser, base + '/?class=' + made.code, { mode: 'quick' });
    const sp = S1.page;
    await sp.waitForSelector('#class-leave');
    const sent = [];
    sp.on('request', (r) => { if (!/fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push({ what: r.method() + ' ' + new URL(r.url()).pathname, body: r.postData() }); });
    await qcOpen(sp);
    await sp.click('#qc-start');
    await qcDrive(sp, (x) => (x.kind === 'card' ? 'can' : x.kind === 'question' ? 'right' : x.kind === 'anyway' ? 'yes' : 'next'), 40);
    const during = sent.length;
    await sp.click('#qc-go');
    await sp.waitForSelector('#row-0', { state: 'visible' });
    const shown = (await text(sp, '#problem-line')).replace(/\s+/g, ' ').trim();
    // then a plain bank problem solved on the Practice tab (the Start here problem may be a story)
    const prob = require('../src/problems.js').problems.find((x) => /3x \+ 5 − x \+ 2/.test(String(x.text || '')));
    if (prob) { await pickProblem(sp, '3x + 5 − x + 2'); await sp.click('#btn-clear').catch(() => {}); await solveOnPage(sp, prob); await sp.waitForTimeout(400); }
    const events = sent.filter((x) => x.what === 'POST /api/class/event').map((x) => JSON.parse(x.body));
    const FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes'];
    ok('class + quick: the check-up sends nothing; a bank problem solved after it (from the Start here problem\'s Practice tab) sends five-field class bodies only', during === 0 && !!prob && events.length >= 1 && sent.every((x) => x.what === 'POST /api/class/event') && events.every((b) => Object.keys(b).every((k) => FIELDS.includes(k))), shown + ' ' + JSON.stringify(sent));
    ok('class + quick: no page errors', S1.errors.length === 0, S1.errors.join(' | '));
    await S1.ctx.close();
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ------------------------------------------------ 4s-2. The short hand-off card (Reviewer 5, point B)
// Behind "Show your teacher" the closed card shows at most five items (finished alone / with help, the exit question's
// result when there was one, the one skill that most needs the teacher with its move, mistakes that came up twice or
// more, "Recheck on paper another day"); the rows by skill, the full check-up row and the line to copy onto a group
// sheet sit under "Details", a native <details> that starts closed. The tutor view keeps every row open. On a 320 px
// phone, with a quick check-up and problems done. E2E_ONLY=handoff runs these checks alone.
async function handoffShortChecks(browser) {
  const PDATA = require('../src/problems.js');
  const HCFG = require('../src/tree-config.js').handoff;
  const SK = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]\s*$/, '');
  // what a person looking at the card sees: every list item and paragraph that takes room, the note on privacy left out
  const cardView = (page, sel) => page.evaluate((x) => {
    const c = document.querySelector(x);
    if (!c) return null;
    // (a closed <details> keeps its content's boxes: checkVisibility() is what says it is not drawn)
    const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.checkVisibility(); };
    const det = c.querySelector('details.ho-details'), sum = det && det.querySelector('summary');
    const inDet = (q) => { const e = c.querySelector(q); return !!(e && det && det.contains(e)); };
    return {
      items: Array.from(c.querySelectorAll('.ho-short > li')).map((li) => ({ kind: li.dataset.item, text: li.textContent, focus: li.dataset.focus || null, source: li.dataset.source || null, shown: shown(li) })),
      seen: Array.from(c.querySelectorAll('li, p')).filter((e) => shown(e) && !e.classList.contains('field-note')).length,
      details: det ? { open: det.open, summary: sum.textContent, summaryH: sum.getBoundingClientRect().height, tag: det.tagName } : null,
      rowsIn: inDet('.ho-rows') || inDet('.ho-norows'), rowsShown: Array.from(c.querySelectorAll('.ho-rows li, .ho-norows')).some(shown),
      checkupIn: inDet('.ho-checkup'), copyIn: inDet('.ho-copy'), copy: (c.querySelector('.ho-copy') || {}).textContent || '', copyShown: !!c.querySelector('.ho-copy') && shown(c.querySelector('.ho-copy')),
      firstStart: (c.querySelector('.ho-starting li') || { dataset: {} }).dataset.skill || null, recheckFull: (c.querySelector('.ho-recheck') || {}).textContent || null, recheckFullIn: inDet('.ho-recheck'),
      text: c.textContent, pageW: document.documentElement.scrollWidth, winW: window.innerWidth, right: Math.max(...Array.from(c.querySelectorAll('*')).map((e) => e.getBoundingClientRect().right)),
      active: document.activeElement ? (document.activeElement.tagName + (document.activeElement.id ? '#' + document.activeElement.id : '')) : null
    };
  }, sel);
  const typeLines = async (page, lines) => { for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); } await page.click('#btn-check'); };
  const { page, ctx, errors } = await newPage(browser, { mode: 'quick', viewport: { width: 320, height: 720 }, scale: 2 });
  const sent = []; page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); });
  // ---- a quick check-up alone (no problem yet): the card from its done screen
  await qcOpen(page);
  await page.click('#qc-start');
  await qcDrive(page, (x) => (x.kind === 'card' ? (x.skill && /^(found|lin|expr-mult|expr-mono)/.test(x.skill) ? 'can' : 'not-sure') : x.kind === 'question' ? (/^(found|lin|expr)/.test(x.skill) ? 'right' : 'miss') : x.kind === 'anyway' ? 'yes' : 'next'), 40);
  await page.click('#qc-teacher');
  let v = await cardView(page, '#ho-card-qc');
  ok('short card, 320 px, check-up only: the closed card shows five items or fewer (finished, the one skill, recheck), and nothing else but the note', !!v && v.items.length <= 5 && v.items.every((x) => x.shown) && v.seen === v.items.length &&
    v.items.map((x) => x.kind).join() === 'finished,focus,recheck', JSON.stringify(v && { items: v.items, seen: v.seen }));
  ok('short card: "Details" is a native <details> that starts closed, its summary at least 44 px tall', !!v.details && v.details.tag === 'DETAILS' && v.details.open === false && v.details.summary === 'Details' && v.details.summaryH >= 44, JSON.stringify(v.details));
  const foc = v.items.find((x) => x.kind === 'focus');
  ok('short card: with no flagged skill, the one skill is the check-up\'s first Start here skill, with its reason and one move', !!foc && foc.source === 'checkup' && !!v.firstStart && foc.focus === v.firstStart &&
    foc.text.startsWith('Needs you most: ' + SK(v.firstStart) + ' — where the check-up starts (') && / — try: [a-z0-9]/.test(foc.text), JSON.stringify(foc) + ' / ' + v.firstStart);
  ok('short card: the full check-up row and the line to copy are inside Details, out of sight while it is closed', v.checkupIn && v.copyIn && !v.copyShown && !v.rowsShown && /^Start here: .+; also: .+; checked once, recheck another day: /.test(v.copy), JSON.stringify({ in: [v.checkupIn, v.copyIn], shown: [v.copyShown, v.rowsShown], copy: v.copy }));
  ok('short card: the words the full card had are all still on the card or under Details', ['Finished alone: 0. With help: 0.', 'Recheck on paper another day:', 'Check-up', 'Checked: answered right:', 'Credited from a right answer:', 'Starting at:', 'To copy onto a group sheet:', 'This visit only; nothing here is stored or sent'].every((w) => v.text.includes(w)), v.text);
  const rc = v.items.find((x) => x.kind === 'recheck');
  const named = rc.text.replace(/^Recheck on paper another day: /, '').replace(/; and \d+ more under Details\.$|\.$/, '').split('; ').filter((x) => x && x !== 'none yet');
  ok('short card: "Recheck on paper another day" names at most ' + HCFG.short.recheck.show + ' skills; with more, it says how many and the whole list is under Details', named.length <= HCFG.short.recheck.show &&
    (/ more under Details\.$/.test(rc.text) ? v.recheckFullIn && named.every((n) => v.recheckFull.includes(n)) : v.recheckFull === rc.text && !v.recheckFullIn), rc.text + ' / ' + v.recheckFull);
  ok('short card, 320 px: no sideways page scroll, nothing on the card past the edge', v.pageW <= v.winW && v.right <= v.winW, JSON.stringify({ pageW: v.pageW, winW: v.winW, right: v.right }));
  // Details by keyboard: Tab from the heading reaches it, Enter opens it, the line to copy is on show, Enter closes it
  await page.evaluate(() => document.querySelector('#ho-card-qc .ho-card__title').focus());
  await tabKey(page);
  ok('short card, keyboard: Tab from the heading reaches "Details" (nothing to tab through before it)', await page.evaluate(() => document.activeElement === document.querySelector('#ho-card-qc details.ho-details > summary')));
  await page.keyboard.press('Enter');
  v = await cardView(page, '#ho-card-qc');
  ok('short card, keyboard: Enter opens Details: the check-up row and the line to copy show', v.details.open && v.copyShown && v.copyIn && v.rowsShown, JSON.stringify({ d: v.details, copyShown: v.copyShown, rowsShown: v.rowsShown }));
  ok('short card, 320 px, Details open: still no sideways scroll', v.pageW <= v.winW && v.right <= v.winW, JSON.stringify({ pageW: v.pageW, winW: v.winW, right: v.right }));
  await page.screenshot({ path: path.join(SHOTS, 'handoff-short-320-details.png'), fullPage: false });
  await page.keyboard.press('Enter');
  v = await cardView(page, '#ho-card-qc');
  ok('short card, keyboard: Enter again closes Details, focus stays on it', !v.details.open && !v.copyShown && v.active === 'SUMMARY', JSON.stringify({ d: v.details, active: v.active }));
  await page.click('#ho-card-qc #ho-close');
  // ---- a problem done after the check-up: the card behind "Show your teacher" in the session summary
  await page.click('#view-tab-practice');
  await page.click('#btn-clear');
  await typeLines(page, PDATA.problems.find((p) => p.id === 'lin-1').solution);
  await page.focus('#ho-show');
  await page.keyboard.press('Enter');
  v = await cardView(page, '#ho-card');
  ok('short card, 320 px, a check-up and a problem done: five items or fewer on the closed card, "Finished alone: 1. With help: 0." first', !!v && v.items.length <= 5 && v.seen === v.items.length && v.items[0].kind === 'finished' &&
    v.items[0].text === 'Finished alone: 1. With help: 0.' && v.items[v.items.length - 1].kind === 'recheck' && !v.details.open, JSON.stringify(v && { items: v.items, seen: v.seen, d: v.details }));
  ok('short card: the row for the skill worked on, the check-up row and the line to copy are inside Details', v.rowsIn && v.checkupIn && v.copyIn && !v.copyShown && !v.rowsShown && v.text.includes('alone 1, with help 0') && v.text.includes('try: watch one problem start to finish'), JSON.stringify({ in: [v.rowsIn, v.checkupIn, v.copyIn] }));
  ok('short card: no exit question yet, so no exit item (the slot is filled by "Today\'s session")', !v.items.some((x) => x.kind === 'exit'));
  await page.screenshot({ path: path.join(SHOTS, 'handoff-short-320.png'), fullPage: false });
  // open Details by keyboard (Space this time), then the same slip twice on typed problems: the card redraws, Details stays open
  await tabKey(page);
  await page.keyboard.press('Space');
  ok('short card, keyboard: Space opens Details in the session card too', await page.evaluate(() => document.activeElement.tagName === 'SUMMARY' && document.getElementById('ho-card-details').open));
  await customProblem(page, 'Solve −3(x − 5) = 9');
  await typeLines(page, ['−3x − 15 = 9']);
  await customProblem(page, 'Solve −4(x − 2) = 12');
  await typeLines(page, ['−4x − 8 = 12']);
  v = await cardView(page, '#ho-card');
  const label = PDATA.mistakeById('distribute-negative').label, capLabel = label.charAt(0).toUpperCase() + label.slice(1);
  const rep = v && v.items.find((x) => x.kind === 'repeats'), foc2 = v && v.items.find((x) => x.kind === 'focus');
  ok('short card: the same slip twice: "Came up twice or more: <label> (2 times; fixed alone 0)."', !!rep && rep.text === 'Came up twice or more: ' + capLabel + ' (2 times; fixed alone 0).', JSON.stringify(rep));
  ok('short card: a flagged skill is now the one that most needs the teacher (before the check-up\'s Start here), with its flag in words and its move', !!foc2 && foc2.source === 'flagged' && foc2.focus === 'lin-distribute' &&
    foc2.text.startsWith('Needs you most: ' + SK('lin-distribute') + ' — ') && foc2.text.includes('a prerequisite gap (a foundation skill)') && foc2.text.includes(' — try: '), JSON.stringify(foc2));
  ok('short card, 320 px, every item that can show today: still five or fewer, in order, and Details stayed open through the redraws', v.items.length <= 5 && v.items.map((x) => x.kind).join() === 'finished,focus,repeats,recheck' && v.details.open && v.copyShown &&
    v.pageW <= v.winW && v.right <= v.winW, JSON.stringify({ kinds: v.items.map((x) => x.kind), d: v.details, pageW: v.pageW, right: v.right }));
  ok('short card: the card has none of the typed problems or lines', !/[=]|−3x|−4x|\d{4}-\d{2}-\d{2}/.test(v.text), v.text.slice(0, 300));
  // a row's button (under Details) still opens the skill on the tree; back on Practice the card is as it was
  await page.click('#ho-card .ho-go');
  ok('short card: a row\'s button under Details opens the tree tab with that skill selected', await page.evaluate(() => !document.getElementById('view-tree').hidden && document.activeElement.id === 'te-panel-title'));
  await page.keyboard.press('Escape');
  // the tutor view keeps every row open: no Details, no short list
  await page.check('#tree-tutor');
  const tut = await page.evaluate(() => { const c = document.getElementById('ho-card-tutor'); return c ? { details: !!c.querySelector('details'), short: !!c.querySelector('.ho-short'), rows: c.querySelectorAll('.ho-rows li').length, shown: Array.from(c.querySelectorAll('.ho-rows li, .ho-copy, .ho-totals, .ho-recheck')).every((e) => e.getBoundingClientRect().height > 0 && e.checkVisibility()), copy: !!c.querySelector('.ho-copy'), text: c.textContent } : null; });
  ok('short card: the tutor view keeps the full card: every row, the check-up row and the line to copy open, no Details', !!tut && !tut.details && !tut.short && tut.rows >= 2 && tut.shown && tut.copy && tut.text.includes('Finished alone: 1. With help: 0.') && tut.text.includes('Starting at:'), JSON.stringify(tut).slice(0, 400));
  await page.uncheck('#tree-tutor');
  await page.click('#view-tab-practice');
  // Close, then open again: Details starts closed each time
  await page.click('#ho-close');
  await page.click('#ho-show');
  v = await cardView(page, '#ho-card');
  ok('short card: closed and opened again, Details starts closed', !!v && v.details.open === false && !v.copyShown && v.seen === v.items.length && v.items.length <= 5, JSON.stringify(v && { d: v.details, seen: v.seen }));
  ok('short card: nothing sent, nothing stored but the teacher toggle, no page errors', sent.length === 0 && errors.length === 0 &&
    await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0), sent.concat(errors).join(' | '));
  await ctx.close();
}

// ------------------------------------------------ 4w. "Find the mistake" (six improvements, Part 1, item 3)
// Its own Practice topic and a box in each skill's drawer, only for skills the rules offer (a kind line before that).
// A student's work with numbered lines; tap the line with the first slip (buttons, arrow keys, Enter), three choices,
// "What should line n have done?" in the student's own words (page only), the corrected line (math keys, the hint
// behind "I'd like a hint"), the side-by-side after two tries or "Show me how", then one fresh problem on the normal
// sheet. XP and "Spotted it" only on a first-tap spot; nothing stored or sent; the class server hears nothing from a
// round. Keyboard only, each feedback line, Spanish at 320 px, dark, forced colors, reduced motion, and a leak scan of
// everything on screen before the fix step is over against the corrected line. E2E_ONLY=find runs these checks alone.
async function findChecks(browser) {
  const PDATA = require('../src/problems.js'), FND = require('../src/find.js'), STR = require('../src/strings.js'), ENG = require('../src/engine.js');
  const MOVES = require('../data/moves.json'), TCFG = require('../src/tree-config.js'), FCFG = require('../src/steps-config.js').find;
  const XP = TCFG.game.xp.find, SKILL = 'lin-distribute', LIN1 = PDATA.problems.find((p) => p.id === 'lin-1');
  const itemOf = (id) => FND.item(PDATA.problems.find((p) => p.id === id), { es: STR.es.mistakes });
  const labelOf = (id, lang) => { const l = lang === 'es' ? STR.es.mistakes[id][0] : PDATA.mistakeById(id).label; return l.charAt(0).toUpperCase() + l.slice(1); };
  const moveOf = (id, lang) => { const m = MOVES.find((x) => x.id === id); return lang === 'es' ? m.es : m.name; };
  const say = (lang, key, params) => ENG.fillMessage(STR[lang][key], params);
  const lineName = (lang, i) => (i > 0 ? say(lang, 'line', { n: i }) : STR[lang]['the-problem']);
  const squash = (t) => ENG.normalize(String(t)).replace(/\s+/g, '').replace(/\*/g, '').toLowerCase();
  // does a text hold the corrected line? (as test/find.js: a line's name is not math, a word answer is a whole word)
  const holdsFix = (it, t) => {
    const fixed = squash(it.corrected);
    if (fixed.length < 2) return false;
    if (/^[a-z ]+$/i.test(it.corrected.trim())) return new RegExp('(^|[^a-záéíóúñü])' + it.corrected.trim().toLowerCase() + '($|[^a-záéíóúñü])').test(String(t).toLowerCase());
    return String(t).split('\n').some((row) => squash(row.replace(/\b(line|l[ií]nea)\s+\d+\b/gi, '$1 §')).indexOf(fixed) >= 0);
  };
  // everything on screen: the page's visible text, every aria-label, every value in a box, and the live regions
  const screenText = (page) => page.evaluate(() => [document.body.innerText].concat(
    Array.from(document.querySelectorAll('[aria-label]')).filter((e) => e.checkVisibility()).map((e) => e.getAttribute('aria-label')),
    Array.from(document.querySelectorAll('input[type="text"], textarea')).filter((e) => e.checkVisibility()).map((e) => e.value),
    Array.from(document.querySelectorAll('[role="status"], [aria-live]')).map((e) => e.textContent)).join('\n'));
  const view = (page) => page.evaluate(() => {
    const f = document.getElementById('find');
    if (!f) return null;
    const a = document.activeElement, msg = document.getElementById('find-msg'), q = (s) => Array.from(f.querySelectorAll(s));
    const hOf = (e) => Math.round(e.getBoundingClientRect().height * 10) / 10;
    return {
      phase: f.dataset.phase, item: f.dataset.item || null, skill: f.dataset.skill || null, ready: f.dataset.ready === 'true',
      active: a ? (a.id || a.dataset.id || a.tagName) : null, activeText: a ? a.textContent : '',
      msg: msg ? msg.textContent : '', key: msg ? msg.dataset.key : null, status: document.getElementById('path-status').textContent.trim(),
      step: (document.getElementById('find-step') || {}).textContent || '',
      lines: q('.find-line').map((e) => ({ n: Number(e.dataset.line), tag: e.tagName, label: e.getAttribute('aria-label'), mark: e.dataset.mark, off: e.getAttribute('aria-disabled') === 'true', text: e.textContent, h: hOf(e) })),
      choices: q('.find-choice').map((e) => ({ id: e.dataset.id, tag: e.tagName, text: e.textContent, off: e.getAttribute('aria-disabled') === 'true', right: e.dataset.right === 'true', tried: e.dataset.tried === 'true', h: hOf(e) })),
      skills: q('.find-skill').map((e) => ({ id: e.dataset.skill, text: e.textContent, h: hOf(e) })), note: (document.getElementById('find-list-note') || {}).textContent || '',
      problem: (document.getElementById('find-problem') || {}).textContent || '',
      xp: (document.getElementById('find-xp') || {}).textContent || '', said: (document.getElementById('find-said') || {}).textContent || '',
      hint: (document.getElementById('find-hint') || {}).textContent || '', hintBtn: !!document.getElementById('find-hint-go'),
      side: document.getElementById('find-side') ? { shown: document.getElementById('find-side').dataset.shown, cols: q('.find-side__col').map((c) => Array.from(c.children).map((x) => x.textContent)) } : null,
      picture: !!f.querySelector('#find-picture figure'), next: (document.getElementById('find-next-note') || {}).textContent || '',
      // every control of the screen: a button, a box, a key (at least 44 px tall each)
      low: q('button, input, textarea').filter((e) => e.checkVisibility() && hOf(e) < 44).map((e) => (e.id || e.className) + ' ' + hOf(e)),
      sheetHidden: document.getElementById('work').hidden && document.getElementById('feedback').hidden,
      pageW: document.documentElement.scrollWidth, winW: window.innerWidth, text: f.innerText
    };
  });
  const typeLines = async (page, lines) => { for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); } await page.click('#btn-check'); };
  const solveLin1 = async (page) => { await page.click('#tab-linear'); await page.click('#btn-clear'); await typeLines(page, LIN1.solution); };
  const openList = async (page) => { await page.click('#view-tab-practice'); await page.click('#tab-find'); await page.waitForSelector('#find[data-phase="list"][data-ready="true"]'); };
  const hudXp = async (page) => { await page.click('#view-tab-tree'); const n = Number(await text(page, '#hud-xp')); await page.click('#view-tab-practice'); return n; };
  // a round of the skill whose item fits `want` (rounds left with no tap leave no row); the item as test/find.js builds it
  const startRound = async (page, skill, want) => {
    for (let i = 0; i < 14; i++) {
      await page.click('.find-skill[data-skill="' + skill + '"]');
      await page.waitForSelector('#find[data-phase="spot"]');
      const it = itemOf(await page.getAttribute('#find', 'data-item'));
      if (!want || want(it)) return it;
      await page.click('#find-stop');
      await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    }
    return null;
  };
  const wrongLine = (it) => it.lines[it.slip] + ' + 1';   // readable, and not what the line should be
  const stored = (page) => page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0 && document.cookie === '');
  const outside = (page, sent) => page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); });

  // ---- A. the whole flow by keyboard only (desktop, English): spotted on the first tap, the hint, fixed alone
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = []; outside(page, sent);
    // before anything is practiced: the topic is there with a kind line and no skill; the drawer says so kindly too
    await page.focus('#tab-find');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    let v = await view(page);
    ok('find: its own Practice topic; before any practice it shows a kind line and no skill, and the sheet is put away', v.skills.length === 0 && v.note === STR.en['find-none-yet'] && v.sheetHidden && v.text.includes(STR.en['find-lede']), JSON.stringify(v));
    await treeOpen(page, 'lin-two-step');
    let box = await page.evaluate(() => { const b = document.getElementById('tree-find'); return b ? { find: b.dataset.find, text: b.textContent, btn: !!b.querySelector('button') } : null; });
    ok('find: a skill not practiced yet has a kind line in its drawer and no button', !!box && box.find === 'wait' && !box.btn && box.text.includes(STR.en['find-tree-wait']), JSON.stringify(box));
    await page.keyboard.press('Escape');
    await treeOpen(page, 'found-integer-add-sub');
    ok('find: a skill with no item to offer has no "Find the mistake" box at all', !(await page.$('#tree-find')) && !FND.has('found-integer-add-sub', { es: STR.es.mistakes }));
    await page.keyboard.press('Escape');
    await page.click('#view-tab-practice');
    await solveLin1(page);
    const xp0 = await hudXp(page);
    await page.focus('#tab-find');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    v = await view(page);
    ok('find: after one solve the skill is on the list (one button, at least 44 px tall)', v.skills.some((s) => s.id === SKILL && s.text === SKILL_NAME[SKILL]) && v.skills.every((s) => s.h >= 44) && v.note === STR.en['find-pick-skill'], JSON.stringify(v.skills) + v.note);
    ok('find (keyboard): Tab reaches the skill\'s button', await tabUntil(page, () => document.activeElement.classList.contains('find-skill') && document.activeElement.dataset.skill === 'lin-distribute'));
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="spot"]');
    v = await view(page);
    const it = itemOf(v.item), n = it.slip + 1;
    const leaks = [];
    const scan = async (where) => { const tx = await screenText(page); if (holdsFix(it, tx)) leaks.push(where); };
    await scan('spot');
    ok('find: the round opens with focus on its heading, "Here is a student\'s work." and step 1 in words', v.active === 'find-title' && v.text.includes(STR.en['find-intro']) && v.step === STR.en['find-step-1'] &&
      v.status === STR.en['find-intro'] + ' ' + STR.en['find-step-1'] && v.sheetHidden, JSON.stringify({ a: v.active, step: v.step, status: v.status }));
    ok('find: the item is one the rules offer for the skill, and the sample\'s lines are numbered buttons labeled "Line n: …", at least 44 px tall', !!it && it.ok && it.skill === SKILL && v.lines.length === it.lines.length &&
      v.lines.every((l, i) => l.tag === 'BUTTON' && l.n === i + 1 && l.label === 'Line ' + (i + 1) + ': ' + it.lines[i] && !l.off && l.h >= 44 && !l.mark), JSON.stringify(v.lines));
    const ip = PDATA.problems.find((p) => p.id === it.id);
    ok('find: the problem is on the screen as the student of the sample read it: a story by its words (its equation is not written out as the problem), any other problem as written',
      it.word ? v.problem === ip.story && v.problem !== it.text : squash(v.problem) === squash(it.text), v.problem + ' / ' + it.text);
    // arrow keys move between the lines; Enter taps
    ok('find (keyboard): Tab from the heading reaches line 1', await tabUntil(page, () => document.activeElement.id === 'find-line-1'));
    await page.keyboard.press('End');
    const atEnd = await page.evaluate(() => document.activeElement.id);
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    const atTwo = await page.evaluate(() => document.activeElement.id);
    await page.keyboard.press('ArrowUp');
    ok('find (keyboard): End, Home, Down and Up move between the lines', atEnd === 'find-line-' + it.lines.length && atTwo === 'find-line-2' && await page.evaluate(() => document.activeElement.id === 'find-line-1'), atEnd + ' ' + atTwo);
    for (let i = 0; i < it.slip; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="label"]');
    v = await view(page);
    await scan('label');
    const xpLine = say('en', 'find-xp', { n: XP });
    ok('find: the first tap on the slip line: "You spotted it. The first slip is on line n.", focus on the next step\'s heading, the line marked in words', v.msg === say('en', 'find-spot-yes', { n }) && v.key === 'find-spot-yes' &&
      v.active === 'find-step' && v.step === say('en', 'find-step-2', { n }) && v.status.startsWith(v.msg) && v.lines[it.slip].mark === 'slip' && v.lines[it.slip].text.includes(STR.en['find-mark-slip']) && v.lines.every((l) => l.tag === 'LI'), JSON.stringify({ msg: v.msg, a: v.active, step: v.step, st: v.status, l: v.lines }));
    ok('find: the XP line says so in words ("Spotted on the first tap: +' + XP + ' XP.")', v.xp.includes(xpLine) && v.status.includes(xpLine), v.xp + ' / ' + v.status);
    ok('find: three choices in student words: the planted mistake\'s label and two other catalog labels the rules allow, each a button at least 44 px tall', v.choices.length === FCFG.choices && v.choices.every((c) => c.tag === 'BUTTON' && c.h >= 44 && !c.off) &&
      v.choices.some((c) => c.id === it.mistake) && v.choices.every((c) => c.id === it.mistake || it.distractors.includes(c.id)) && v.choices.every((c) => c.text === labelOf(c.id, 'en')), JSON.stringify(v.choices));
    ok('find (keyboard): Tab reaches the first choice, Down moves to the next', await tabUntil(page, () => document.activeElement.classList.contains('find-choice')) &&
      await page.evaluate(() => { const list = Array.from(document.querySelectorAll('button.find-choice')); return document.activeElement === list[0]; }));
    await page.keyboard.press('ArrowDown');
    ok('find (keyboard): Down moved to the second choice', await page.evaluate(() => document.activeElement === document.querySelectorAll('button.find-choice')[1]));
    await page.keyboard.press('Home');
    const at = v.choices.findIndex((c) => c.id === it.mistake);
    for (let i = 0; i < at; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="say"]');
    v = await view(page);
    await scan('say');
    ok('find: the matching choice: "Yes, that is what happened on line n.", focus on "What should line n have done?", the choice marked "this one matches" in words', v.msg === say('en', 'find-pick-yes', { n }) && v.active === 'find-step' &&
      v.step === say('en', 'find-step-3', { n }) && v.choices.every((c) => c.tag === 'LI') && v.choices.find((c) => c.id === it.mistake).right && v.choices.find((c) => c.id === it.mistake).text.includes(STR.en['find-choice-yes']) &&
      v.choices.filter((c) => c.right).length === 1, JSON.stringify({ msg: v.msg, a: v.active, step: v.step, c: v.choices }));
    // own words: an empty box asks for a few words first; then the words stay on the page
    ok('find (keyboard): Tab reaches the box for the student\'s own words', await tabUntil(page, () => document.activeElement.id === 'find-words'));
    ok('find: the own-words box is labeled by the question and says the words stay on this page', await page.evaluate((note) => { const t = document.getElementById('find-words'); return t.getAttribute('aria-labelledby') === 'find-step' && document.getElementById(t.getAttribute('aria-describedby')).textContent === note; }, STR.en['find-say-note']));
    await tabUntil(page, () => document.activeElement.id === 'find-say-go');
    await page.keyboard.press('Enter');
    v = await view(page);
    ok('find: "Go on" with an empty box: "Write a few words about line n first.", still on the same step, focus in the box', v.phase === 'say' && v.msg === say('en', 'find-say-more', { n }) && v.active === 'find-words', JSON.stringify({ p: v.phase, msg: v.msg, a: v.active }));
    const WORDS = 'zebra pancake umbrella';
    await page.keyboard.type(WORDS);
    await tabUntil(page, () => document.activeElement.id === 'find-say-go');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="fix"]');
    v = await view(page);
    await scan('fix');
    ok('find: the words are kept on the page ("Your words: …"), then "Write line n the way it should be." with focus on it', v.said === STR.en['find-said-label'] + ' ' + WORDS && v.msg === say('en', 'find-say-kept', { n }) && v.active === 'find-step' && v.step === say('en', 'find-step-4', { n }), JSON.stringify({ said: v.said, msg: v.msg, a: v.active, step: v.step }));
    const fixBox = await page.evaluate(() => { const i = document.getElementById('find-fix'), k = document.getElementById('find-keys'); return { value: i.value, by: i.getAttribute('aria-labelledby'), keys: k ? k.querySelectorAll('button.key:not(.keys-toggle)').length : 0, keyLabel: k ? k.querySelector('button.key').getAttribute('aria-label') : '' }; });
    ok('find: the fix box starts as the line was written, is labeled by the step, and has the usual math keys', fixBox.value === it.lines[it.slip] && fixBox.by === 'find-step' && fixBox.keys === 18 && fixBox.keyLabel === 'Insert x', JSON.stringify(fixBox));
    ok('find: every control on the screen is at least 44 px tall (lines, choices, boxes, keys, buttons)', v.low.length === 0, v.low.join(' | '));
    await tabUntil(page, () => document.activeElement.id === 'find-fix');
    await page.keyboard.press('Enter');
    v = await view(page);
    ok('find: the line checked as it was written is not a try: "Change the part of line n that slipped. Then check your line."', v.phase === 'fix' && v.msg === say('en', 'find-fix-change', { n }) && v.active === 'find-fix' && v.status === v.msg, JSON.stringify({ p: v.phase, msg: v.msg, a: v.active }));
    // the hint: the mistake's built-in question, behind "I'd like a hint"
    ok('find: no hint is on the screen before it is asked for', v.hint === '' && v.hintBtn);
    await tabUntil(page, () => document.activeElement.id === 'find-hint-go');
    await page.keyboard.press('Enter');
    v = await view(page);
    await scan('hint');
    const q0 = PDATA.mistakeById(it.mistake).question.replace(/\{n\}/g, lineName('en', n)).replace(/\{p\}/g, lineName('en', it.slip)), q = q0.charAt(0).toUpperCase() + q0.slice(1);
    ok('find: "I\'d like a hint" shows the mistake\'s built-in question with the lines by name, focus on it, and the button is gone', v.hint === STR.en['find-hint-tag'] + q && v.active === 'find-hint' && !v.hintBtn && v.phase === 'fix', JSON.stringify({ hint: v.hint, want: q, a: v.active }));
    // a math key writes into the box (mouse aside: by keyboard, a key is a button like any other)
    await page.focus('#find-fix');
    await page.keyboard.press('Control+A');
    await page.keyboard.type(it.corrected);
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="after"]');
    v = await view(page);
    ok('find: before the fix step is over, nothing on the screen held the corrected line (the page\'s text, every label, every box, the live regions; scanned at each step)', leaks.length === 0, leaks.join(', ') + ' / ' + it.corrected);
    ok('find: the corrected line is accepted: "Line n checks out now. You fixed it.", focus on the side-by-side heading', v.msg === say('en', 'find-fix-yes', { n }) && v.active === 'find-step' && v.step === say('en', 'find-step-5', { n }), JSON.stringify({ msg: v.msg, a: v.active, step: v.step }));
    const mv = it.move ? say('en', 'find-side-move', { move: moveOf(it.move, 'en') }) : null;
    ok('find: the slip line and the student\'s own corrected line side by side, each with its move name; the slip line with its label', !!v.side && v.side.shown === 'false' && v.side.cols.length === 2 &&
      v.side.cols[0][0] === say('en', 'find-side-slip', { n }) && v.side.cols[0][1] === it.lines[it.slip] && (!mv || v.side.cols[0][2] === mv) && v.side.cols[0][v.side.cols[0].length - 1] === labelOf(it.mistake, 'en') &&
      v.side.cols[1][0] === say('en', 'find-side-fixed', { n }) && squash(v.side.cols[1][1]) === squash(it.corrected) && (!mv || v.side.cols[1][2] === mv), JSON.stringify(v.side) + ' ' + mv);
    const card = (() => { const r = ENG.check(it.text, it.lines.slice(0, it.slip + 1), it.word ? { word: true } : undefined); try { return !!require('../src/explore.js').forMistake(r, { count: 0 }); } catch (e) { return false; } })();
    ok('find: after the fix a picture shows where one exists (the mistake\'s picture card whenever the like-terms chooser has one)', !card || v.picture, JSON.stringify({ card, pic: v.picture }));
    ok('find: then "Now try one like it on your own." with a button', v.next === STR.en['find-next'] && await page.evaluate(() => !!document.getElementById('find-next')));
    await page.screenshot({ path: path.join(SHOTS, 'find-after.png'), fullPage: true });
    await tabUntil(page, () => document.activeElement.id === 'find-next');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#row-0', { state: 'visible' });
    const fresh = await page.evaluate(() => { const b = document.querySelector('.problem-btn[aria-pressed="true"]'); return { id: b ? b.dataset.id : null, topic: document.querySelector('#topic-tabs [aria-selected="true"]').id, lines: Array.from(document.querySelectorAll('.line-input')).map((e) => e.value), active: document.activeElement.id,
      sample: !document.getElementById('example-note').hidden, work: !document.getElementById('work').hidden, find: !!document.getElementById('find'), body: document.body.innerText }; });
    const fp = PDATA.problems.find((p) => p.id === fresh.id);
    ok('find: "Try one like it" opens one fresh problem of the same skill with the same move on the normal sheet, empty, with focus on line 1', !!fp && fp.id !== it.id && fp.id !== 'lin-1' && fp.skills[0] === it.skill && FND.movesOf(fp).includes(it.move) &&
      fresh.topic === 'tab-' + fp.topic && fresh.lines.join('') === '' && fresh.active === 'line-0' && !fresh.sample && fresh.work && !fresh.find, JSON.stringify(fresh).slice(0, 300));
    ok('find: the student\'s own words are gone with the round (nowhere on the page)', !fresh.body.includes('zebra') && !(await page.content()).includes('zebra'));
    // credit: XP once, "Spotted it: 1" in the drawer, and the round is not a solve (lin-1 is the skill's one solve)
    const xp1 = await hudXp(page);
    ok('find: a first-tap spot gives game.xp.find XP (' + XP + '), once', xp1 - xp0 === XP, xp0 + ' -> ' + xp1);
    await treeOpen(page, SKILL);
    box = await page.evaluate(() => { const b = document.getElementById('tree-find'), n = document.getElementById('tree-find-n'), g = document.getElementById('tree-find-go'); return b ? { find: b.dataset.find, n: n ? n.textContent : '', btn: g ? g.textContent : '', h: g ? g.getBoundingClientRect().height : 0 } : null; });
    ok('find: the skill\'s drawer shows "Spotted it: 1" and a "Find the mistake" button (44 px)', !!box && box.find === 'open' && box.n.includes(say('en', 'find-spotted-count', { n: 1 })) && box.btn === STR.en['find-btn'] && box.h >= 44, JSON.stringify(box));
    // ---- B. by mouse, from the drawer: each feedback line, the second label try, the side-by-side after two tries
    await page.click('#tree-find-go');
    await page.waitForSelector('#find[data-phase="spot"]');
    v = await view(page);
    ok('find: the drawer\'s button opens a round on the Practice tab, focus on its heading', await page.evaluate(() => !document.getElementById('view-practice').hidden && document.getElementById('tab-find').getAttribute('aria-selected') === 'true') && v.active === 'find-title' && v.skill === SKILL, JSON.stringify({ a: v.active, s: v.skill }));
    await page.click('#find-stop');
    await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    ok('find: "Stop for now" goes back to the list, focus on its heading; the skill now says "Spotted it: 1"', await page.evaluate(() => document.activeElement.id === 'find-list-title') && (await view(page)).skills.find((s) => s.id === SKILL).text.includes(say('en', 'find-spotted-count', { n: 1 })));
    // B1: a line that checks out, then a second line: the slip line is marked for the student
    let b = await startRound(page, SKILL, (x) => x.slip >= 1 && x.lines.length >= 3), bn = b.slip + 1;
    await page.click('#find-line-1');
    v = await view(page);
    ok('find: a line before the slip: "Line 1 checks out. Look at the line after it.", the line marked "checks out" in words and no longer pressable, focus stays on it', !!b && v.phase === 'spot' && v.msg === say('en', 'find-spot-before', { n: 1 }) && v.status === v.msg &&
      v.lines[0].mark === 'checks-out' && v.lines[0].off && v.lines[0].label === 'Line 1: ' + b.lines[0] + ', ' + STR.en['find-mark-ok'] && v.active === 'find-line-1' && !v.lines.some((l) => l.mark === 'slip'), JSON.stringify({ msg: v.msg, l: v.lines, a: v.active }));
    const other2 = b.lines.map((l, k) => k).find((k) => k !== b.slip && k !== 0);
    await page.click('#find-line-' + (other2 + 1));
    await page.waitForSelector('#find[data-phase="label"]');
    v = await view(page);
    ok('find: after two taps on other lines the slip line is marked: "The first slip is on line n. It is marked for you.", with no XP line', v.msg === say('en', 'find-spot-marked', { n: bn }) && v.lines[b.slip].mark === 'slip' && v.xp === '' && v.active === 'find-step', JSON.stringify({ msg: v.msg, xp: v.xp }));
    // the second label try: a choice that does not match, then another: the matching one is shown
    const wrong = v.choices.filter((c) => c.id !== b.mistake).map((c) => c.id);
    await page.click('#find-choices [data-id="' + wrong[0] + '"]');
    v = await view(page);
    ok('find: a choice that does not match: "Look at line n again. Which choice matches what changed?", the choice marked "not this one" and no longer pressable, one more try', v.phase === 'label' && v.msg === say('en', 'find-pick-again', { n: bn }) &&
      v.choices.find((c) => c.id === wrong[0]).off && v.choices.find((c) => c.id === wrong[0]).text.includes(STR.en['find-choice-no']) && v.choices.filter((c) => !c.off).length === 2 && v.active === wrong[0] && !v.choices.some((c) => c.right), JSON.stringify({ msg: v.msg, c: v.choices, a: v.active }));
    await page.click('#find-choices [data-id="' + wrong[1] + '"]');
    await page.waitForSelector('#find[data-phase="say"]');
    v = await view(page);
    ok('find: a second choice that does not match: "Here is what happened on line n. The choice that matches is marked."', v.msg === say('en', 'find-pick-shown', { n: bn }) && v.choices.find((c) => c.id === b.mistake).right && v.choices.filter((c) => c.right).length === 1 && v.active === 'find-step', JSON.stringify({ msg: v.msg, c: v.choices }));
    await page.fill('#find-words', 'the number goes to every part');
    await page.click('#find-say-go');
    await page.waitForSelector('#find[data-phase="fix"]');
    // tries: text the checker can't read and a copy of the line before are not tries
    await page.fill('#find-fix', '???');
    await page.click('#find-fix-go');
    v = await view(page);
    ok('find: text the checker can\'t read is not a try: "The checker can\'t read that yet. Try writing line n another way."', v.phase === 'fix' && v.msg === say('en', 'find-fix-unread', { n: bn }), v.msg);
    await page.fill('#find-fix', b.lines[b.slip - 1]);
    await page.click('#find-fix-go');
    v = await view(page);
    ok('find: a copy of the line before is not a try: "That says the same as line p. Write what line n should be."', v.phase === 'fix' && v.msg === say('en', 'find-fix-same', { n: bn, p: lineName('en', b.slip) }), v.msg);
    // a math key writes into the fix box
    await page.fill('#find-fix', '');
    await page.click('#find-keys button[aria-label="Insert x"]');
    ok('find: a math key writes into the fix box and keeps the focus there', await page.evaluate(() => document.getElementById('find-fix').value === 'x' && document.activeElement.id === 'find-fix'));
    await page.fill('#find-fix', wrongLine(b));
    await page.click('#find-fix-go');
    v = await view(page);
    ok('find: a line that does not follow: "Not yet. Compare line n with line p and try again.", still the fix step, no corrected line on the screen', v.phase === 'fix' && v.msg === say('en', 'find-fix-again', { n: bn, p: lineName('en', b.slip) }) && !v.side && !holdsFix(b, await screenText(page)), v.msg);
    await page.click('#find-fix-go');
    await page.waitForSelector('#find[data-phase="after"]');
    v = await view(page);
    ok('find: after two tries: "Here are line n as written and line n fixed, side by side." with the slip line, the corrected line and their move names', v.msg === say('en', 'find-fix-shown', { n: bn }) && !!v.side && v.side.shown === 'true' &&
      v.side.cols[0][1] === b.lines[b.slip] && v.side.cols[1][1] === b.corrected && (!b.move || (v.side.cols[0][2] === say('en', 'find-side-move', { move: moveOf(b.move, 'en') }) && v.side.cols[1][2] === v.side.cols[0][2])) && v.active === 'find-step', JSON.stringify({ msg: v.msg, side: v.side }));
    await page.click('#find-back');
    await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    // B2: a line after the slip, then the slip line (found, not on the first tap); then "Show me how"
    b = await startRound(page, SKILL, (x) => x.slip === 0); bn = 1;
    await page.click('#find-line-2');
    v = await view(page);
    ok('find: a line after the slip: "Line 2 comes after the first slip. Look earlier.", marked "after the first slip" in words', !!b && v.phase === 'spot' && v.msg === say('en', 'find-spot-after', { n: 2 }) && v.lines[1].mark === 'after' && v.lines[1].off && v.lines[1].label.endsWith(', ' + STR.en['find-mark-after']), JSON.stringify({ msg: v.msg, l: v.lines }));
    await page.click('#find-line-1');
    await page.waitForSelector('#find[data-phase="label"]');
    v = await view(page);
    ok('find: the slip line on the second tap: "Yes, the first slip is on line 1.", with no XP line', v.msg === say('en', 'find-spot-found', { n: 1 }) && v.xp === '', JSON.stringify({ msg: v.msg, xp: v.xp }));
    await page.click('#find-choices [data-id="' + v.choices.find((c) => c.id !== b.mistake).id + '"]');
    await page.click('#find-choices [data-id="' + b.mistake + '"]');
    await page.waitForSelector('#find[data-phase="say"]');
    ok('find: the matching choice on the second try goes on', (await view(page)).msg === say('en', 'find-pick-yes', { n: 1 }));
    await page.fill('#find-words', 'open the parentheses first');
    await page.click('#find-say-go');
    await page.waitForSelector('#find[data-phase="fix"]');
    ok('find: the corrected line is not on the screen before "Show me how"', !holdsFix(b, await screenText(page)));
    await page.click('#find-show');
    await page.waitForSelector('#find[data-phase="after"]');
    v = await view(page);
    ok('find: "Show me how" shows the side-by-side at once, with the corrected line', v.msg === say('en', 'find-fix-shown', { n: 1 }) && !!v.side && v.side.shown === 'true' && v.side.cols[1][1] === b.corrected && v.active === 'find-step', JSON.stringify({ msg: v.msg, side: v.side }));
    await page.click('#find-next');
    await page.waitForSelector('#row-0', { state: 'visible' });
    const fresh2 = await page.evaluate(() => { const x = document.querySelector('.problem-btn[aria-pressed="true"]'); return { id: x ? x.dataset.id : null, lines: Array.from(document.querySelectorAll('.line-input')).map((e) => e.value).join('') }; });
    const fp2 = PDATA.problems.find((p) => p.id === fresh2.id);
    ok('find: after "Show me how", too, one fresh problem with the same move on an empty sheet', !!fp2 && fp2.id !== b.id && fp2.skills[0] === b.skill && FND.movesOf(fp2).includes(b.move) && fresh2.lines === '', JSON.stringify(fresh2));
    // credit after three rounds: still one "Spotted it", still one lot of XP
    const xp2 = await hudXp(page);
    await treeOpen(page, SKILL);
    ok('find: "Spotted it" and the XP count only the first-tap spot (three rounds: still 1 and ' + XP + ' XP)', xp2 - xp0 === XP && (await text(page, '#tree-find-n')).includes(say('en', 'find-spotted-count', { n: 1 })), xp0 + ' -> ' + xp2);
    const prog = await text(page, '#tree-details');
    await page.keyboard.press('Escape');
    // ---- the teacher: one clause under Details on the hand-off card, a row per round in the tutor view
    await page.click('#view-tab-practice');
    await page.click('#ho-show');
    const ho = await page.evaluate(() => { const c = document.getElementById('ho-card'), d = c.querySelector('details.ho-details'), f = c.querySelector('.ho-find');
      return { items: c.querySelectorAll('.ho-short > li').length, find: f ? f.textContent : null, inDetails: !!(f && d && d.contains(f)), open: d.open, shown: !!f && f.checkVisibility() && f.getBoundingClientRect().height > 0, text: c.textContent }; });
    ok('find (teacher): the hand-off card has one clause under Details, "Find the mistake: spotted 1 of 3; fixed 1.", and still five items or fewer', ho.find === 'Find the mistake: spotted 1 of 3; fixed 1.' && ho.inDetails && !ho.open && !ho.shown && ho.items <= 5, JSON.stringify(ho).slice(0, 300));
    await page.click('#ho-close');
    await page.click('#view-tab-tree');
    await page.check('#tree-tutor');
    const tut = await page.evaluate(() => { const t = document.getElementById('find-tutor-table'); return t ? { head: Array.from(t.querySelectorAll('th')).map((x) => x.textContent), rows: Array.from(t.querySelectorAll('tbody tr')).map((r) => Array.from(r.children).map((x) => x.textContent)),
      line: document.getElementById('find-tutor-line').textContent, card: (document.querySelector('#ho-card-tutor .ho-find') || {}).textContent || null, all: document.getElementById('view-tree').textContent } : null; });
    const L = (id) => labelOf(id, 'en'), SK = SKILL_NAME[SKILL];
    ok('find (tutor): a row per round: the skill, the mistake by its catalog label, spotted or marked for them, fixed or shown', !!tut && tut.rows.length === 3 && tut.head.join('|') === 'Skill|Mistake|Spotted|Picked what happened|Own words|Fixed' &&
      tut.rows[0].join('|') === [SK, L(it.mistake), 'yes, first tap', 'first pick', '3 words', 'yes, with the hint'].join('|') &&
      tut.rows[1][0] === SK && tut.rows[1][2] === 'no, marked for them' && tut.rows[1][3] === 'shown' && tut.rows[1][5] === 'no, shown how' &&
      tut.rows[2][2] === 'yes, after another tap' && tut.rows[2][3] === 'second pick' && tut.rows[2][5] === 'no, shown how' && tut.card === 'Find the mistake: spotted 1 of 3; fixed 1.' && tut.line.startsWith('Find the mistake: spotted 1 of 3 on the first tap; fixed 1 alone, shown how 2; mistakes: '), JSON.stringify(tut && { rows: tut.rows, line: tut.line, card: tut.card }));
    ok('find (tutor): the student\'s own words are in no teacher text', !!tut && !/zebra|pancake|every part|parentheses first/.test(tut.all));
    await page.uncheck('#tree-tutor');
    ok('find: a round is not a solve by default (progress.findCountsAsSolve is false): the skill still has one solve', TCFG.progress.findCountsAsSolve === false && !/Spotted it: [23]/.test(prog));
    ok('find: nothing sent, nothing stored but the teacher toggle, no page errors', sent.length === 0 && errors.length === 0 && await stored(page), sent.concat(errors).join(' | '));
    await ctx.close();
  }

  // ---- C. progress.findCountsAsSolve: false, a clean round counts nothing; true, it counts like a solve with no help
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const SK2 = 'found-term-meaning';
    await treeOpen(page, SK2);
    await page.click('#tree-details .tree-practice');
    await page.waitForSelector('#row-0', { state: 'visible' });
    const pid = await page.evaluate(() => (document.querySelector('.problem-btn[aria-pressed="true"]') || { dataset: {} }).dataset.id);
    await solveOnPage(page, PDATA.problems.find((p) => p.id === pid));
    const count = async () => { await treeOpen(page, SK2); const t0 = await text(page, '#tree-details .tree-status__progress'); await page.keyboard.press('Escape'); await page.click('#view-tab-practice'); return t0; };
    const clean = async () => {
      await openList(page);
      const x = await startRound(page, SK2);
      await page.click('#find-line-' + (x.slip + 1));
      await page.click('#find-choices [data-id="' + x.mistake + '"]');
      await page.fill('#find-words', 'say what the part means');
      await page.click('#find-say-go');
      await page.fill('#find-fix', x.corrected);
      await page.click('#find-fix-go');
      await page.waitForSelector('#find[data-phase="after"]');
      await page.click('#find-back');
    };
    const c0 = await count();
    await clean();
    const c1 = await count();
    await page.evaluate(() => { window.StepCheckTreeConfig.progress.findCountsAsSolve = true; });
    await clean();
    const c2 = await count();
    const num = (s) => Number((/\d+/.exec(s) || [NaN])[0]);
    ok('find: with progress.findCountsAsSolve false a clean round adds no solve; with true it counts like one solve with no help', num(c0) === 1 && c1 === c0 && num(c2) === 2, [pid, c0, c1, c2].join(' | '));
    ok('find (counts as solve): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- D. Spanish on a 320 px phone, by keyboard: the whole flow, no sideways scroll, every control 44 px
  {
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 320, height: 720 }, scale: 2 });
    const sent = []; outside(page, sent);
    await solveLin1(page);
    await page.focus('#tab-find');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    let v = await view(page);
    const wide = [], low = [];
    const fit = (where, x) => { if (x.pageW > x.winW) wide.push(where + ' ' + x.pageW); if (x.low.length) low.push(where + ': ' + x.low.join(', ')); };
    fit('list', v);
    ok('find (es, 320): the topic and the list in Spanish', (await text(page, '#tab-find')) === STR.es['find-title'] && v.note === STR.es['find-pick-skill'] && v.skills.some((s) => s.id === SKILL && s.text === ES_SKILLS[SKILL].name), JSON.stringify(v.skills) + v.note);
    await tabUntil(page, () => document.activeElement.classList.contains('find-skill'));
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="spot"]');
    v = await view(page); fit('spot', v);
    const it = itemOf(v.item), n = it.slip + 1, leaks = [];
    const scan = async (where) => { if (holdsFix(it, await screenText(page))) leaks.push(where); };
    await scan('spot');
    ok('find (es, 320): "Este es el trabajo de un estudiante.", the step and each line\'s label in Spanish', v.text.includes(STR.es['find-intro']) && v.step === STR.es['find-step-1'] && v.lines.every((l, i) => l.label === 'Línea ' + (i + 1) + ': ' + it.lines[i]), JSON.stringify({ step: v.step, l: v.lines.map((l) => l.label) }));
    await page.screenshot({ path: path.join(SHOTS, 'find-es-320-spot.png'), fullPage: false });
    await tabUntil(page, () => document.activeElement.id === 'find-line-1');
    for (let i = 0; i < it.slip; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="label"]');
    v = await view(page); fit('label', v); await scan('label');
    ok('find (es, 320): the spot message, the question and the three choices in Spanish', v.msg === say('es', 'find-spot-yes', { n }) && v.step === say('es', 'find-step-2', { n }) && v.choices.length === 3 && v.choices.every((c) => c.text === labelOf(c.id, 'es')) && v.active === 'find-step', JSON.stringify({ msg: v.msg, step: v.step, c: v.choices }));
    await tabUntil(page, () => document.activeElement.classList.contains('find-choice'));
    const at = v.choices.findIndex((c) => c.id === it.mistake);
    for (let i = 0; i < at; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="say"]');
    v = await view(page); fit('say', v); await scan('say');
    ok('find (es, 320): "¿Qué debió hacer la línea n?" with focus on it', v.step === say('es', 'find-step-3', { n }) && v.active === 'find-step' && v.msg === say('es', 'find-pick-yes', { n }), JSON.stringify({ step: v.step, msg: v.msg }));
    await tabUntil(page, () => document.activeElement.id === 'find-words');
    await page.keyboard.type('se multiplica cada parte');
    await tabUntil(page, () => document.activeElement.id === 'find-say-go');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="fix"]');
    v = await view(page); fit('fix', v); await scan('fix');
    const keys = await page.evaluate(() => { const k = document.getElementById('find-keys'); return { more: (document.getElementById('find-keys-more') || {}).textContent, shown: Array.from(k.querySelectorAll('button.key')).filter((x) => x.checkVisibility()).length }; });
    ok('find (es, 320): the fix step in Spanish; the phone keys show the first keys and "Más teclas"', v.step === say('es', 'find-step-4', { n }) && v.msg === say('es', 'find-say-kept', { n }) && keys.more === STR.es['keys-more'] && keys.shown < 19 && keys.shown > 1, JSON.stringify({ step: v.step, keys }));
    await tabUntil(page, () => document.activeElement.id === 'find-keys-more');
    await page.keyboard.press('Enter');
    ok('find (es, 320, keyboard): "Más teclas" opens the rest of the keys and keeps the focus', await page.evaluate((fewer) => document.activeElement.id === 'find-keys-more' && document.activeElement.textContent === fewer && document.activeElement.getAttribute('aria-expanded') === 'true', STR.es['keys-fewer']));
    v = await view(page); fit('fix, more keys', v);
    await tabUntil(page, () => document.activeElement.id === 'find-hint-go');
    await page.keyboard.press('Enter');
    v = await view(page); fit('hint', v); await scan('hint');
    const q0 = STR.es.mistakes[it.mistake][1].replace(/\{n\}/g, lineName('es', n)).replace(/\{p\}/g, lineName('es', it.slip));
    ok('find (es, 320): the hint is the mistake\'s question in Spanish', v.hint === STR.es['find-hint-tag'] + q0.charAt(0).toUpperCase() + q0.slice(1), v.hint);
    await page.focus('#find-fix');
    await page.keyboard.press('Control+A');
    await page.keyboard.type(it.corrected);
    await page.keyboard.press('Enter');
    await page.waitForSelector('#find[data-phase="after"]');
    v = await view(page); fit('after', v);
    ok('find (es, 320): nothing on the screen held the corrected line before the fix step was over', leaks.length === 0, leaks.join(', '));
    ok('find (es, 320): the side-by-side in Spanish with the move\'s Spanish name', v.msg === say('es', 'find-fix-yes', { n }) && v.side.cols[0][0] === say('es', 'find-side-slip', { n }) && v.side.cols[1][0] === say('es', 'find-side-fixed', { n }) &&
      (!it.move || v.side.cols[0][2] === say('es', 'find-side-move', { move: moveOf(it.move, 'es') })) && v.side.cols[0][v.side.cols[0].length - 1] === labelOf(it.mistake, 'es') && v.next === STR.es['find-next'], JSON.stringify(v.side));
    await page.screenshot({ path: path.join(SHOTS, 'find-es-320-after.png'), fullPage: true });
    ok('find (es, 320): no sideways scroll at any step', wide.length === 0, wide.join(' | '));
    ok('find (es, 320): every control at least 44 px tall at every step', low.length === 0, low.join(' | '));
    await tabUntil(page, () => document.activeElement.id === 'find-next');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#row-0', { state: 'visible' });
    ok('find (es, 320): the fresh problem opens on an empty sheet with focus on line 1', await page.evaluate(() => document.activeElement.id === 'line-0' && document.getElementById('line-0').value === '' && !document.getElementById('find')));
    // the language switched in the middle of a round: the same round, in the other language
    await openList(page);
    const x = await startRound(page, SKILL);
    await page.click('#find-line-' + (x.slip + 1));
    await page.waitForSelector('#find[data-phase="label"]');
    await page.click('#lang-toggle');
    v = await view(page);
    ok('find: the language switched in the middle of a round keeps the round and its place', v.phase === 'label' && v.item === x.id && v.step === say('en', 'find-step-2', { n: x.slip + 1 }) && v.choices.every((c) => c.text === labelOf(c.id, 'en')) && v.msg === say('en', v.key, { n: x.slip + 1 }), JSON.stringify({ p: v.phase, step: v.step, msg: v.msg }));
    ok('find (es, 320): nothing sent, nothing stored, no page errors', sent.length === 0 && errors.length === 0 && await stored(page), sent.concat(errors).join(' | '));
    await ctx.close();
  }

  // ---- E. dark, forced colors, reduced motion
  for (const mode of ['dark', 'forced']) {
    const { page, ctx, errors } = await newPage(browser, { dark: mode === 'dark', forced: mode === 'forced', reduced: true });
    await solveLin1(page);
    await openList(page);
    const x = await startRound(page, SKILL, (y) => y.slip >= 1);
    await page.click('#find-line-1');
    await page.click('#find-line-' + (x.slip + 1));
    await page.waitForSelector('#find[data-phase="label"]');
    const look = await page.evaluate(() => {
      const css = (e, p) => getComputedStyle(e)[p], slip = document.querySelector('.find-line[data-mark="slip"]'), okL = document.querySelector('.find-line[data-mark="checks-out"]');
      const probe = document.createElement('span'); probe.style.color = 'Highlight'; document.body.appendChild(probe); const hl = getComputedStyle(probe).color; probe.remove();
      const moving = Array.from(document.querySelectorAll('#find, #find *')).filter((e) => css(e, 'animationName') !== 'none' || parseFloat(css(e, 'transitionDuration')) > 0).length;
      return { slipBorder: css(slip, 'borderTopColor'), okBorder: css(okL, 'borderTopColor'), slipBg: css(slip, 'backgroundColor'), okBg: css(okL, 'backgroundColor'), ink: css(okL, 'color'), hl, moving,
        slipWords: slip.querySelector('.find-line__mark').textContent, okWords: okL.querySelector('.find-line__mark').textContent, choiceBg: css(document.querySelector('button.find-choice'), 'backgroundColor') };
    });
    if (mode === 'dark') ok('find (dark): the lines and choices take the dark sheet color with light ink; the slip line still stands apart, and says so in words', look.okBg === 'rgb(21, 28, 38)' && look.choiceBg === 'rgb(21, 28, 38)' && look.ink === 'rgb(231, 236, 243)' && look.slipBg !== look.okBg && look.slipWords.includes(STR.en['find-mark-slip']) && look.okWords.includes(STR.en['find-mark-ok']), JSON.stringify(look));
    else ok('find (forced colors): the slip line\'s border is the system highlight, the other lines\' the text color, and each mark is words', look.slipBorder === look.hl && look.okBorder !== look.hl && look.slipWords.includes(STR.en['find-mark-slip']) && look.okWords.includes(STR.en['find-mark-ok']), JSON.stringify(look));
    ok('find (' + mode + ', reduced motion): nothing on the screen moves', look.moving === 0, String(look.moving));
    await page.screenshot({ path: path.join(SHOTS, 'find-' + mode + '.png'), fullPage: false });
    ok('find (' + mode + '): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- F. the class server: a round sends nothing; the fresh problem after it sends five-field bodies only
  {
    const os = require('os');
    const { createServer } = require('../server/index.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-e2e-find-'));
    const server = createServer({ client: null, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
      classes: { file: path.join(dir, 'classes.json'), max: 50, createLimit: { max: 20, windowMs: 3600000 }, eventLimit: { max: 500, windowMs: 300000 } } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
    const S1 = await serverPage(browser, base + '/?class=' + made.code, {});
    const sp = S1.page;
    await sp.waitForSelector('#class-leave');
    await solveLin1(sp);
    await sp.waitForTimeout(300);
    const sent = [];
    sp.on('request', (r) => { if (!/fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push({ what: r.method() + ' ' + new URL(r.url()).pathname, body: r.postData() }); });
    await openList(sp);
    const x = await startRound(sp, SKILL);
    await sp.click('#find-line-' + (x.slip === 0 ? 2 : 1));
    await sp.click('#find-line-' + (x.slip + 1));
    const wrongId = await sp.$$eval('button.find-choice', (bs, m) => bs.map((e) => e.dataset.id).find((id) => id !== m), x.mistake);
    await sp.click('#find-choices [data-id="' + wrongId + '"]');
    await sp.click('#find-choices [data-id="' + x.mistake + '"]');
    await sp.fill('#find-words', 'these words stay on the page');
    await sp.click('#find-say-go');
    await sp.fill('#find-fix', wrongLine(x));
    await sp.click('#find-fix-go');
    await sp.click('#find-hint-go');
    await sp.fill('#find-fix', x.corrected);
    await sp.click('#find-fix-go');
    await sp.waitForSelector('#find[data-phase="after"]');
    await sp.waitForTimeout(300);
    const during = sent.slice();
    await sp.click('#find-next');
    await sp.waitForSelector('#row-0', { state: 'visible' });
    const fid = await sp.evaluate(() => (document.querySelector('.problem-btn[aria-pressed="true"]') || { dataset: {} }).dataset.id);
    await solveOnPage(sp, PDATA.problems.find((p) => p.id === fid));
    await sp.waitForTimeout(400);
    const events = sent.filter((y) => y.what === 'POST /api/class/event').map((y) => JSON.parse(y.body));
    const FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes'];
    ok('class + find: a whole round (taps, choices, own words, a try, the hint, the fix) sends nothing at all', during.length === 0, JSON.stringify(during));
    ok('class + find: the fresh problem solved after it sends five-field bodies only, for that problem\'s id, with none of the round\'s words or lines', events.length >= 1 && sent.every((y) => y.what === 'POST /api/class/event') &&
      events.every((e) => Object.keys(e).every((k) => FIELDS.includes(k)) && e.problem === fid && e.code === made.code) && !/these words|stay on the page/.test(JSON.stringify(sent)), JSON.stringify(sent));
    ok('class + find: no page errors', S1.errors.length === 0, S1.errors.join(' | '));
    await S1.ctx.close();
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ------------------------------------------------ 4x. "Read aloud" (six improvements, Part 1, item 1)
// One "Read aloud" button per card (the problem line, the coach box, a worked example, the check-up card, the "Find
// the mistake" sheet), none in the problem list or on the student's lines. Headless Chromium has no voices, so
// speechSynthesis is mocked: a list whose DEFAULT voice is remote, with a device voice for en-US and one for es-MX
// (every utterance must carry the device voice of the page's language and the config's rate, and its text is exactly
// StepCheckSpeak.say() of the words on screen); a list with only remote voices (no button, the line once, speak() never
// called); a list that fills later. cancel() before every speak and on a card change, a tab switch, a language switch
// and Check; a second press stops; keyboard; Spanish; 320 px; nothing stored or sent. E2E_ONLY=speak runs these alone.
function speakMock(kind) {
  return `(() => {
    const V = (name, lang, local, def) => ({ name, lang, localService: local, default: !!def, voiceURI: name });
    const LISTS = {
      mixed: [V('Cloud English', 'en-US', false, true), V('Cloud Spanish', 'es-ES', false), V('Device English', 'en-US', true), V('Device Spanish', 'es-MX', true)],
      remote: [V('Cloud English', 'en-US', false, true), V('Cloud Spanish', 'es-MX', false), V('Cloud Spanish 2', 'es-US', false)],
      late: []
    };
    let voices = LISTS[${JSON.stringify(kind)}] || [];
    const log = window.__speech = { spoken: [], cancels: 0, events: [], asked: 0 };
    const on = {};
    let queue = [];
    const synth = {
      speaking: false, pending: false, paused: false,
      getVoices() { log.asked++; return voices.slice(); },
      speak(u) { log.spoken.push({ text: u.text, voice: u.voice ? u.voice.name : null, local: u.voice ? u.voice.localService : null, lang: u.lang, rate: u.rate }); log.events.push('speak'); queue.push(u); synth.speaking = true; },
      cancel() { log.cancels++; log.events.push('cancel'); queue = []; synth.speaking = false; },
      pause() {}, resume() {},
      addEventListener(type, fn) { (on[type] = on[type] || []).push(fn); }, removeEventListener() {},
      // for the checks: the voices change (with or without the browser saying so), and a reading ends by itself
      _set(name, quiet) { voices = LISTS[name] || []; if (!quiet) (on.voiceschanged || []).forEach((fn) => fn({ type: 'voiceschanged' })); },
      _end() { const q = queue; queue = []; synth.speaking = false; q.forEach((u) => { if (u.onend) u.onend({ type: 'end' }); }); }
    };
    ${kind === 'none' ? 'Object.defineProperty(window, "speechSynthesis", { configurable: true, get() { return undefined; } }); return;' : ''}
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, get() { return synth; } });
    window.SpeechSynthesisUtterance = function (text) { this.text = text; this.voice = null; this.lang = ''; this.rate = 1; this.pitch = 1; this.volume = 1; this.onend = null; this.onerror = null; };
  })();`;
}
async function speakChecks(browser) {
  const SP = require('../src/speak.js'), STR = require('../src/strings.js'), ENG = require('../src/engine.js'), PDATA = require('../src/problems.js');
  const CFG = require('../src/steps-config.js').speech, LIN1 = PDATA.problems.find((p) => p.id === 'lin-1');
  const fill = (lang, key, params) => ENG.fillMessage(STR[lang][key], params);
  const speech = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__speech)));
  const btn = (card) => '[data-speak="' + card + '"] .speak-btn';
  // every "Read aloud" button on screen: its card, its words (its name: it has no other label), whether it is reading
  const buttons = (page) => page.evaluate(() => Array.from(document.querySelectorAll('.speak-btn')).filter((b) => b.checkVisibility()).map((b) => {
    const r = b.getBoundingClientRect();
    return { card: b.closest('[data-speak]').dataset.speak, words: b.textContent, label: b.getAttribute('aria-label'), on: b.dataset.speaking === 'true', pressed: b.getAttribute('aria-pressed'), h: Math.round(r.height * 10) / 10,
      left: r.left, right: r.right, inList: !!b.closest('#topic-tabs, #topic-body .problems, .find-skills'), inLines: !!b.closest('#lines, .row'), focused: document.activeElement === b };
  }));
  const cardsOf = (list) => list.map((b) => b.card).sort().join(',');
  // the words a card shows, read by the check itself (not by the page's own reader): the listed elements in page order,
  // each without what only a screen reader gets or what is hidden from it, a raised power written with "^"
  const seen = (page, sel) => page.evaluate((s) => Array.from(document.querySelectorAll(s)).filter((e) => e.checkVisibility()).map((e) => {
    const c = e.cloneNode(true);
    // (a math word you can tap is a button inside the sentence: it is read with it; its open card is not part of the card)
    Array.from(c.querySelectorAll('[aria-hidden="true"], .sr-only, button:not(.gl-term), svg, .speak, .gl-pop, .hint-tag, .hint-src')).forEach((x) => x.remove());
    Array.from(c.querySelectorAll('sup')).forEach((x) => x.replaceWith('^' + x.textContent));
    return c.textContent.replace(/\s+/g, ' ').trim();
  }).filter((x) => x).join('\n'), sel);
  // the utterances since `from`: all with the device voice of the language, the config's rate, and say() of `words`
  const said = (sp, from, lang, words) => {
    const us = sp.spoken.slice(from), voice = lang === 'es' ? 'Device Spanish' : 'Device English', tag = lang === 'es' ? 'es-MX' : 'en-US';
    return us.length > 0 && us.every((u) => u.voice === voice && u.local === true && u.rate === CFG.rate && u.lang === tag) && us.map((u) => u.text).join(' ') === SP.say(words, lang) && SP.say(words, lang).length > 0;
  };
  const detail = (sp, from, lang, words) => JSON.stringify(sp.spoken.slice(from)) + ' WANT ' + SP.say(words, lang);
  const outside = (page, sent) => page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); });
  const stored = (page) => page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0 && document.cookie === '');
  const typeLines = async (page, lines) => { for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); } await page.click('#btn-check'); };
  const PROBLEM = 'Solve 2(x + 3) = 14', PROBLEM_SAID = 'Solve 2 times the quantity x plus 3, equals 14';

  // ---- A. a device with a remote default voice and a device voice for each language (desktop, English)
  {
    const { page, ctx, errors } = await newPage(browser, { speech: true, init: speakMock('mixed') });
    const sent = []; outside(page, sent);
    await page.waitForSelector(btn('problem'));
    let sp = await speech(page), bs = await buttons(page);
    ok('speak: nothing is read before a press (no autoplay)', sp.spoken.length === 0, JSON.stringify(sp.spoken));
    ok('speak: one button for the problem and one for the coach box, each with its own words, none in the problem list or on the student’s lines',
      cardsOf(bs) === 'coach,problem' && bs.find((b) => b.card === 'problem').words === 'Read the problem aloud' && bs.find((b) => b.card === 'coach').words === 'Read the coach’s message aloud' &&
      bs.every((b) => !b.inList && !b.inLines && !b.on && b.h >= 44 && b.label === null && b.pressed === null) && (await page.$$('#lines .speak-btn, #topic-body .speak-btn, #topic-tabs .speak-btn')).length === 0, JSON.stringify(bs));
    ok('speak: with a voice on the device there is no "needs a voice" line', await page.$eval('#speak-none', (e) => e.hidden && e.textContent === ''));
    ok('speak: the help text has one line that says why the button can be missing', (await page.$eval('#how-speak', (e) => e.textContent)) === STR.en['how-speak'] && (await page.$$eval('.foot details p', (ps, s) => ps.filter((p) => p.textContent.includes(s)).length, 'Read aloud')) === 1);

    // keyboard: Enter reads, Space stops
    await page.focus(btn('problem'));
    let from = sp.spoken.length, c0 = sp.cancels;
    await page.keyboard.press('Enter');
    sp = await speech(page); bs = await buttons(page);
    ok('speak, keyboard: Enter on "Read the problem aloud" speaks say() of the problem on screen, with the device voice (the default voice is remote) at the config rate',
      said(sp, from, 'en', await seen(page, '#problem-line')) && sp.spoken.slice(from).map((u) => u.text).join(' ') === PROBLEM_SAID && (await seen(page, '#problem-line')) === PROBLEM && CFG.rate === 0.9, detail(sp, from, 'en', PROBLEM));
    ok('speak: cancel() is called right before the speak', sp.cancels === c0 + 1 && sp.events.slice(-2).join(',') === 'cancel,speak', sp.events.join(','));
    ok('speak: while it reads the button says "Stop reading" (its words, not only its color) and keeps the focus', bs.find((b) => b.card === 'problem').words === 'Stop reading' && bs.find((b) => b.card === 'problem').on && bs.find((b) => b.card === 'problem').focused && bs.filter((b) => b.on).length === 1, JSON.stringify(bs));
    ok('speak: the first press of the visit shows "Use headphones in class if you can." next to the button', (await page.$$eval('.speak-note', (ps) => ps.map((p) => p.textContent))).join('|') === STR.en['speak-headphones'] && (await page.$eval('#speak-headphones', (e) => !!e.closest('[data-speak="problem"]') && !e.getAttribute('role') && !e.getAttribute('aria-live'))));
    from = sp.spoken.length; c0 = sp.cancels;
    await page.keyboard.press('Space');
    sp = await speech(page); bs = await buttons(page);
    ok('speak, keyboard: a second press (Space) stops: cancel(), nothing new is spoken, and the button says "Read the problem aloud" again', sp.cancels === c0 + 1 && sp.spoken.length === from && bs.every((b) => !b.on) && bs.find((b) => b.card === 'problem').words === 'Read the problem aloud', JSON.stringify(sp.events) + JSON.stringify(bs));
    // a reading that ends by itself
    await page.click(btn('problem'));
    c0 = (await speech(page)).cancels;
    await page.evaluate(() => window.speechSynthesis._end());
    sp = await speech(page); bs = await buttons(page);
    ok('speak: when the voice finishes, the button goes back by itself', bs.every((b) => !b.on) && sp.cancels === c0 && bs.find((b) => b.card === 'problem').words === 'Read the problem aloud', JSON.stringify(bs));

    // the coach box: before any hint it reads the coach's message (the verdict and the picture's words under it)
    from = sp.spoken.length;
    await page.click(btn('coach'));
    sp = await speech(page);
    const coach0 = await seen(page, '#feedback-body .verdict h3, #feedback-body .verdict p, #feedback-body .coach figcaption');
    ok('speak: "Read the coach’s message aloud" reads the message on screen (the line to look at, the kind of slip, the picture’s words)', said(sp, from, 'en', coach0) && coach0.includes('Take another look at line 1') && coach0.includes('distributive property'), detail(sp, from, 'en', coach0));
    ok('speak: the headphones line shows once a visit (not again on the next press)', (await page.$$('.speak-note')).length === 1);
    // one reading at a time: pressing another card's button stops the first
    c0 = sp.cancels; from = sp.spoken.length;
    await page.click(btn('problem'));
    sp = await speech(page); bs = await buttons(page);
    ok('speak: pressing another card’s button stops the first one (cancel, then the new reading): one card is read at a time', sp.cancels === c0 + 1 && sp.spoken.length === from + 1 && bs.filter((b) => b.on).map((b) => b.card).join() === 'problem', JSON.stringify(bs));

    // the card changes: another problem
    c0 = sp.cancels;
    await page.click('.problem-btn[data-id="lin-2"]');
    sp = await speech(page); bs = await buttons(page);
    ok('speak: picking another problem while its card is read cancels the reading', sp.cancels > c0 && sp.events[sp.events.length - 1] === 'cancel' && bs.every((b) => !b.on) && cardsOf(bs) === 'problem', JSON.stringify(sp.events.slice(-4)) + JSON.stringify(bs));
    // back to the sample: hints
    await page.click('.problem-btn[data-id="lin-1"]');
    await page.click('#btn-sample');
    await page.click('#btn-check');
    await page.waitForSelector(btn('coach'));
    await page.click(btn('coach'));
    c0 = (await speech(page)).cancels;
    await page.click('[data-fk="pm-hint"]');
    await page.waitForSelector('[data-fk="hint-1"]');
    await page.waitForFunction((c) => window.__speech.cancels > c, c0);
    sp = await speech(page); bs = await buttons(page);
    ok('speak: a new hint in the coach box (the card changed) cancels the reading, and the box’s one button now says "Read hint 1 aloud"', sp.events[sp.events.length - 1] === 'cancel' && bs.every((b) => !b.on) && bs.filter((b) => b.card === 'coach').length === 1 && bs.find((b) => b.card === 'coach').words === 'Read hint 1 aloud', JSON.stringify(bs));
    from = sp.spoken.length;
    await page.click(btn('coach'));
    sp = await speech(page);
    const hint1 = await seen(page, '[data-fk="hint-1"]');
    ok('speak: "Read hint 1 aloud" reads the hint (not its tag or where it came from)', said(sp, from, 'en', hint1) && hint1 === 'When a number multiplies a group in parentheses, which terms inside the group does it multiply?', detail(sp, from, 'en', hint1));
    c0 = sp.cancels;
    await page.click('[data-fk="still-stuck"]');
    await page.waitForSelector('[data-fk="hint-2"]');
    await page.waitForFunction((c) => window.__speech.cancels > c, c0);
    sp = await speech(page); bs = await buttons(page);
    from = sp.spoken.length;
    await page.click(btn('coach'));
    sp = await speech(page);
    const hint2 = await seen(page, '[data-fk="hint-2"]');
    ok('speak: with two hints the box still has one button, "Read hint 2 aloud", and it reads the newest hint only', bs.filter((b) => b.card === 'coach').length === 1 && bs.find((b) => b.card === 'coach').words === 'Read hint 2 aloud' && said(sp, from, 'en', hint2) && !SP.say(hint2, 'en').includes(SP.say(hint1, 'en')), JSON.stringify(bs) + detail(sp, from, 'en', hint2));
    // Check runs
    c0 = sp.cancels;
    await page.click('#btn-check');
    sp = await speech(page); bs = await buttons(page);
    ok('speak: Check cancels the reading', sp.cancels > c0 && sp.events[sp.events.length - 1] === 'cancel' && bs.every((b) => !b.on), JSON.stringify(sp.events.slice(-3)));
    // the tab switches
    await page.click(btn('problem'));
    c0 = (await speech(page)).cancels;
    await page.click('#view-tab-tree');
    sp = await speech(page);
    ok('speak: switching to the Skill tree tab cancels the reading', sp.cancels > c0 && sp.events[sp.events.length - 1] === 'cancel' && (await buttons(page)).every((b) => !b.on), JSON.stringify(sp.events.slice(-3)));
    await page.click('#view-tab-practice');

    // a worked example
    await page.click('#btn-example');
    await page.waitForSelector(btn('example'));
    bs = await buttons(page);
    ok('speak: the worked example has its own single button, "Read the example aloud"', bs.filter((b) => b.card === 'example').length === 1 && bs.find((b) => b.card === 'example').words === 'Read the example aloud' && cardsOf(bs) === 'coach,example,problem', JSON.stringify(bs));
    from = (await speech(page)).spoken.length;
    await page.click(btn('example'));
    sp = await speech(page);
    const ex = await seen(page, '.exm .exm-card > .ex-move, .exm .exm-card > .story, .exm .exm-card > .ex-problem, .exm .exm-card li > .exm-line, .exm .exm-card li > .ex-move, .exm .exm-card li > .ex-why, .exm .exm-card > .ex-why');
    ok('speak: it reads the example on screen: its problem, then each line with its move and its why', said(sp, from, 'en', ex) && ex.split('\n').length >= 5 && /(^|\n)Move /.test(ex) && /\nWhy /.test(ex), detail(sp, from, 'en', ex));
    c0 = sp.cancels;
    const other = await page.$('[data-fk="exm-easier"], [data-fk="exm-harder"]');
    await other.click();
    await page.waitForFunction((c) => window.__speech.cancels > c, c0);
    ok('speak: another example (the card changed) cancels the reading', (await buttons(page)).every((b) => !b.on));
    await page.click('[data-fk="exm-close"]');

    // a raised power is read as a power, and a story by its words
    await customProblem(page, 'Solve x^2 = 49');
    await page.waitForSelector(btn('problem'));
    from = (await speech(page)).spoken.length;
    await page.click(btn('problem'));
    sp = await speech(page);
    ok('speak: x with a raised 2 on screen is read "x squared"', sp.spoken.slice(from).map((u) => u.text).join(' ') === 'Solve x squared equals 49' && (await page.$eval('#problem-line sup', (e) => e.textContent)) === '2', detail(sp, from, 'en', 'Solve x^2 = 49'));
    await page.click('#tab-word');
    await page.click('.problem-btn[data-id="word-1"]');
    from = (await speech(page)).spoken.length;
    await page.click(btn('problem'));
    sp = await speech(page);
    const story = PDATA.problems.find((p) => p.id === 'word-1');
    ok('speak: a story problem is read by its words (dollars as words), never its hidden equation', said(sp, from, 'en', story.story) && (await seen(page, '#problem-line')) === story.story && sp.spoken.slice(from).map((u) => u.text).join(' ').includes('25 dollars') &&
      !sp.spoken.slice(from).some((u) => /equals/.test(u.text)), detail(sp, from, 'en', story.story));
    ok('speak: a long text is spoken in pieces, each with the device voice', sp.spoken.slice(from).length === SP.parts(story.story, 'en').length);

    // "Find the mistake": one button for the sheet; it reads the problem and the numbered lines
    await page.click('#tab-linear');
    await page.click('.problem-btn[data-id="lin-1"]');
    await typeLines(page, LIN1.solution);
    await page.click('#tab-find');
    await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    ok('speak: the list of skills has no button', (await buttons(page)).length === 0);
    await page.click('.find-skill[data-skill="lin-distribute"]');
    await page.waitForSelector('#find[data-phase="spot"]');
    bs = await buttons(page);
    ok('speak: the "Find the mistake" sheet has one button, "Read the work aloud" (the sheet’s lines have none of their own)', bs.length === 1 && bs[0].card === 'find' && bs[0].words === 'Read the work aloud' && (await page.$$('#find-lines .speak-btn')).length === 0, JSON.stringify(bs));
    from = (await speech(page)).spoken.length;
    await page.click(btn('find'));
    sp = await speech(page);
    const work = await page.evaluate(() => [document.getElementById('find-intro').textContent, document.getElementById('find-problem').textContent].concat(
      Array.from(document.querySelectorAll('#find-lines .find-line')).map((l) => 'Line ' + l.dataset.line + ': ' + l.querySelector('.find-line__text').textContent)).join('\n'));
    ok('speak: it reads "Here is a student’s work.", the problem and each line by its number', said(sp, from, 'en', work) && work.split('\n').length >= 4 && /^Here is a student’s work\.\n/.test(work) && /\nLine 1: /.test(work), detail(sp, from, 'en', work));
    c0 = sp.cancels;
    const wrongTap = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button.find-line')); return b[b.length - 1].id; });
    await page.click('#' + wrongTap);
    await page.waitForFunction((c) => window.__speech.cancels > c, c0);
    ok('speak: a tap on a line (the sheet changed) cancels the reading', (await buttons(page)).every((b) => !b.on));
    await page.click('#find-stop');

    // the language switches
    await page.click('#tab-linear');
    await page.click('.problem-btn[data-id="lin-1"]');
    await page.click(btn('problem'));
    c0 = (await speech(page)).cancels;
    await page.click('#lang-toggle');
    await page.waitForFunction(() => document.documentElement.lang === 'es');
    sp = await speech(page); bs = await buttons(page);
    ok('speak: switching the language cancels the reading, and the button is in Spanish', sp.cancels > c0 && sp.events[sp.events.length - 1] === 'cancel' && bs.every((b) => !b.on) && bs.find((b) => b.card === 'problem').words === 'Leer el problema en voz alta', JSON.stringify(bs));
    from = sp.spoken.length;
    await page.click(btn('problem'));
    sp = await speech(page);
    const es = await seen(page, '#problem-line');
    ok('speak, Spanish: the Spanish page is read by the device’s Spanish voice (es-MX), in Spanish words', said(sp, from, 'es', es) && es === 'Resuelve 2(x + 3) = 14' && sp.spoken.slice(from).map((u) => u.text).join(' ') === 'Resuelve 2 por la cantidad x más 3, es igual a 14', detail(sp, from, 'es', es));
    ok('speak, Spanish: while it reads the button says "Dejar de leer"', (await buttons(page)).find((b) => b.card === 'problem').words === 'Dejar de leer');
    await page.click(btn('problem'));
    sp = await speech(page);
    ok('speak: every utterance of the visit carried a device voice (never the remote default) and came right after a cancel()', sp.spoken.length >= 12 && sp.spoken.every((u) => u.local === true && /^Device /.test(u.voice) && u.rate === CFG.rate) &&
      sp.events.every((e, i) => e !== 'speak' || sp.events[i - 1] === 'cancel' || sp.events[i - 1] === 'speak'), JSON.stringify(sp.spoken.map((u) => u.voice)));
    ok('speak: nothing is stored and nothing is sent while a card is read', sent.length === 0 && await stored(page), sent.join(' | '));
    ok('speak: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- B. the check-up card and its question (the quick check-up)
  {
    const { page, ctx, errors } = await newPage(browser, { mode: 'quick', speech: true, init: speakMock('mixed') });
    await qcOpen(page);
    ok('speak: the check-up’s opening screen has no button', (await buttons(page)).length === 0);
    await page.click('#qc-start');
    await page.waitForSelector(btn('checkup'));
    let bs = await buttons(page), from = (await speech(page)).spoken.length;
    ok('speak: a check-up card has one button, "Read the card aloud"', bs.length === 1 && bs[0].card === 'checkup' && bs[0].words === 'Read the card aloud' && bs[0].h >= 44, JSON.stringify(bs));
    await page.click(btn('checkup'));
    let sp = await speech(page);
    const card = await seen(page, '#qc-head, #tree-diag .qc-ask, #tree-diag .qc-sample__label, #qc-sample');
    ok('speak: it reads the card: the skill, "Can you do this?" and the example problem (not the count or the choices)', said(sp, from, 'en', card) && card.includes('Can you do this?') && !/Card 1/.test(SP.say(card, 'en')), detail(sp, from, 'en', card));
    let c0 = sp.cancels;
    await page.click('#qc-can');
    await page.waitForFunction((c) => window.__speech.cancels > c, c0);
    bs = await buttons(page);
    ok('speak: the next card cancels the reading, and has its own one button', (await qcScreen(page)).kind === 'card' && bs.length === 1 && !bs[0].on && bs[0].words === 'Read the card aloud', JSON.stringify(bs));
    await page.click('#qc-can');
    await page.waitForSelector('#qc-answer');
    bs = await buttons(page);
    ok('speak: the check-up’s question has one button, "Read the question aloud"', bs.length === 1 && !bs[0].on && bs[0].words === 'Read the question aloud', JSON.stringify(bs));
    from = (await speech(page)).spoken.length;
    await page.click(btn('checkup'));
    sp = await speech(page);
    const q = await seen(page, '#qc-head, #qc-problem, #qc-prompt');
    ok('speak: it reads "Your turn", the question and what to type', said(sp, from, 'en', q) && q.split('\n').length === 3, detail(sp, from, 'en', q));
    ok('speak, check-up: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // the longer check-up (the one the tutor view can switch to): its question has the same one button
  {
    const { page, ctx, errors } = await newPage(browser, { speech: true, init: speakMock('mixed') });
    await page.click('#view-tab-tree');
    await page.waitForSelector('#diag-start');
    ok('speak: the longer check-up’s opening screen has no button', (await buttons(page)).length === 0);
    await page.click('#diag-start');
    await page.waitForSelector(btn('checkup'));
    let bs = await buttons(page), from = (await speech(page)).spoken.length;
    ok('speak: a question of the longer check-up has one button, "Read the question aloud"', bs.length === 1 && bs[0].card === 'checkup' && bs[0].words === 'Read the question aloud' && bs[0].h >= 44, JSON.stringify(bs));
    await page.click(btn('checkup'));
    let sp = await speech(page);
    const q = await seen(page, '#diag-story, #diag-problem, #tree-diag > p.field-note:not(.diag-note)');
    ok('speak: it reads the question and what to type (not the count, the answer box or the buttons)', said(sp, from, 'en', q) && q.split('\n').length >= 2 && !/Question 1/.test(sp.spoken.slice(from).map((u) => u.text).join(' ')), detail(sp, from, 'en', q));
    const c0 = sp.cancels;
    await page.click('#diag-skip');
    await page.waitForFunction((c) => window.__speech.cancels > c, c0);
    bs = await buttons(page);
    ok('speak: the next question cancels the reading, and has its own one button', bs.length === 1 && !bs[0].on && bs[0].words === 'Read the question aloud', JSON.stringify(bs));
    ok('speak, longer check-up: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- C. a device with only remote voices: no button anywhere, the line once, speak() never called
  {
    const { page, ctx, errors } = await newPage(browser, { speech: true, init: speakMock('remote') });
    await page.waitForSelector('#speak-none:not([hidden])');
    const line = STR.en['speak-no-voice'];
    const count = (lg) => page.evaluate((s) => document.body.innerText.split(s).length - 1, STR[lg]['speak-no-voice']);
    ok('speak, remote voices only: no button, and under the problem one line says "Read aloud needs a voice on this device. Your teacher can add one in settings."',
      (await page.$$('.speak-btn')).length === 0 && (await text(page, '#speak-none')) === line && line === 'Read aloud needs a voice on this device. Your teacher can add one in settings.' && (await count('en')) === 1 &&
      await page.evaluate(() => { const n = document.getElementById('speak-none'), p = document.getElementById('problem-line'); return n.checkVisibility() && n.closest('#work') === p.closest('#work') && !!(p.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING); }));
    await askHint(page);
    await page.click('#btn-example');
    await page.waitForSelector('.exm');
    await page.click('#view-tab-tree');
    await page.waitForSelector('#diag-start');
    await page.click('#diag-start');
    await page.waitForSelector('#diag-answer');
    ok('speak, remote voices only: still no button on a hint, an example or a check-up question, and the line shows once', (await page.$$('.speak-btn')).length === 0 && (await page.$$('.speak-none')).length === 1);
    await page.click('#view-tab-practice');
    await page.click('#lang-toggle');
    await page.waitForFunction(() => document.documentElement.lang === 'es');
    ok('speak, remote voices only, Spanish: the line in Spanish, once, and no button', (await text(page, '#speak-none')) === STR.es['speak-no-voice'] && (await count('es')) === 1 && (await page.$$('.speak-btn')).length === 0, await text(page, '#speak-none'));
    const sp = await speech(page);
    ok('speak, remote voices only: speak() is never called', sp.spoken.length === 0 && sp.events.indexOf('speak') < 0 && sp.asked > 0, JSON.stringify(sp));
    ok('speak, remote voices only: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- D. voices that arrive late, and voices that change before a press (the timers move only when the check says)
  {
    const { page, ctx, errors } = await newPage(browser, { speech: true, init: speakMock('late'), clock: true });
    ok('speak, no voices yet: no button and no line while the page waits for the list', (await page.$$('.speak-btn')).length === 0 && await page.$eval('#speak-none', (e) => e.hidden));
    await page.clock.runFor(CFG.voiceWaitMs + 100);
    ok('speak: after speech.voiceWaitMs with no voice on the device, the line shows', await page.$eval('#speak-none', (e) => !e.hidden) && (await text(page, '#speak-none')) === STR.en['speak-no-voice'] && (await page.$$('.speak-btn')).length === 0);
    await page.evaluate(() => window.speechSynthesis._set('mixed'));
    await page.waitForSelector(btn('problem'));
    ok('speak: when the browser says its voices changed and one is on the device, the buttons take the line’s place', await page.$eval('#speak-none', (e) => e.hidden) && cardsOf(await buttons(page)) === 'coach,problem');
    // the voices change without a word from the browser: the press looks again, and never speaks with a remote voice
    await page.evaluate(() => window.speechSynthesis._set('remote', true));
    await page.click(btn('problem'));
    const sp = await speech(page);
    ok('speak: the voices are looked at again on the press: with only remote voices left nothing is spoken, the buttons go and the line shows', sp.spoken.length === 0 && (await page.$$('.speak-btn')).length === 0 && await page.$eval('#speak-none', (e) => !e.hidden), JSON.stringify(sp));
    ok('speak, late voices: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // a browser with no speechSynthesis at all: the same line, no button
  {
    const { page, ctx, errors } = await newPage(browser, { speech: true, init: speakMock('none') });
    await page.waitForSelector('#speak-none:not([hidden])');
    ok('speak, no speech in the browser: no button, the line once', (await page.$$('.speak-btn')).length === 0 && (await text(page, '#speak-none')) === STR.en['speak-no-voice'] && errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- E. Spanish on a 320 px phone, by keyboard: the buttons fit, are at least 44 px tall, and read with the Spanish voice
  for (const mode of [{ name: 'light' }, { name: 'dark', dark: true }, { name: 'forced colors', forced: true }]) {
    const { page, ctx, errors } = await newPage(browser, { speech: true, init: speakMock('mixed'), query: '?lang=es', viewport: { width: 320, height: 640 }, dark: mode.dark, forced: mode.forced, reduced: true });
    await page.waitForSelector(btn('coach'));
    let bs = await buttons(page);
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    ok('speak, Spanish, 320 px, ' + mode.name + ': the buttons are in Spanish, at least 44 px tall, inside the screen, with no sideways scroll',
      cardsOf(bs) === 'coach,problem' && bs.find((b) => b.card === 'problem').words === fill('es', 'speak-problem') && bs.find((b) => b.card === 'coach').words === fill('es', 'speak-coach') &&
      bs.every((b) => b.h >= 44 && b.left >= 0 && b.right <= 320) && await fits(), JSON.stringify(bs));
    if (!mode.dark && !mode.forced) {
      await page.focus(btn('problem'));
      const from = (await speech(page)).spoken.length;
      await page.keyboard.press('Enter');
      const sp = await speech(page);
      ok('speak, Spanish, 320 px, keyboard: Enter reads the problem with the device’s Spanish voice; the headphones line is in Spanish and still fits', said(sp, from, 'es', await seen(page, '#problem-line')) && (await text(page, '#speak-headphones')) === STR.es['speak-headphones'] && await fits(), detail(sp, from, 'es', ''));
      await page.click('[data-fk="pm-hint"]');
      await page.waitForSelector('[data-fk="hint-1"]');
      bs = await buttons(page);
      ok('speak, Spanish: the coach box’s button says "Leer la pista 1 en voz alta"', bs.find((b) => b.card === 'coach').words === 'Leer la pista 1 en voz alta' && bs.every((b) => b.right <= 320) && await fits(), JSON.stringify(bs));
      await page.screenshot({ path: path.join(SHOTS, 'speak-320-es.png'), fullPage: true });
    }
    ok('speak, 320 px, ' + mode.name + ': no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
}

// ------------------------------------------------ 4y. "Math words you can tap" (six improvements, Part 1, item 2)
// A math word of the glossary (data/glossary.json) is a button with a dotted underline the first time it is written in
// a problem line, a story, a hint, the coach's message or a skill's description: at most glossary.perBlock words a
// block, never inside another button, a choice or the student's lines. A press opens a small labeled card under the
// block with the word, its meaning and, when it is safe next to the problem, a tiny example. Close, Escape, a tap
// outside and a second press close it and the focus goes back to the word. "range" is the data meaning in a data
// problem only. Spanish; 320 px; dark; forced colors; nothing stored or sent. E2E_ONLY=gloss runs these checks alone.
function glossConfig(patch) {
  // a config override before the page's own scripts: the page reads glossary.perBlock from src/steps-config.js
  return '(() => { let c; Object.defineProperty(window, "StepCheckStepsConfig", { configurable: true, get() { return c; }, set(v) { if (v && v.glossary) Object.assign(v.glossary, ' + JSON.stringify(patch) + '); c = v; } }); })();';
}
async function glossChecks(browser) {
  const GLO = require('../src/glossary.js'), STR = require('../src/strings.js'), ENG = require('../src/engine.js'), PDATA = require('../src/problems.js'), SP = require('../src/speak.js');
  const CFG = require('../src/steps-config.js').glossary, WORDS = require('../data/glossary.json').terms;
  const say = (lang, key, params) => ENG.fillMessage(STR[lang][key], params);
  const outside = (page, sent) => page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); });
  const stored = (page) => page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0 && document.cookie === '');
  // every math word on screen: its text, its term, the block it sits in, its size, and where it must never be
  const words = (page, scope) => page.evaluate((sc) => Array.from(document.querySelectorAll((sc ? sc + ' ' : '') + '.gl-term')).filter((b) => b.checkVisibility()).map((b) => {
    const r = b.getBoundingClientRect(), blk = b.closest('p, li, dd, figcaption') || b.parentNode, blocks = Array.from(document.querySelectorAll('p, li, dd, figcaption'));
    return { text: b.textContent, term: b.dataset.term, block: blocks.indexOf(blk), where: blk.id || blk.className || blk.tagName, h: Math.round(r.height * 10) / 10, left: r.left, right: r.right,
      tag: b.tagName, type: b.getAttribute('type'), label: b.getAttribute('aria-label'), popup: b.getAttribute('aria-haspopup'), open: b.getAttribute('aria-expanded'),
      underline: getComputedStyle(b.firstElementChild).textDecorationLine + ' ' + getComputedStyle(b.firstElementChild).textDecorationStyle,
      inControl: !!b.parentNode.closest('button, a, label, summary, select, [role="tab"], [role="radio"], [role="option"], [role="button"]'),
      inChoice: !!b.closest('.in-opts, .qc-choices, .qc-foot, .diag-actions, .find-choices, .find-choice, .nx-menu, .problems, #topic-tabs, .which-pick'),
      inLines: !!b.closest('#lines, .row, .sheet, #find-lines, .find-line, input, textarea'), inTitle: !!b.closest('h1, h2, h3, h4') };
  }), scope || '');
  // per block: how many words, and whether a term is there twice
  const perBlock = (list) => { const by = {}; list.forEach((w) => { (by[w.block] = by[w.block] || []).push(w.term); }); return Object.keys(by).map((k) => ({ n: by[k].length, twice: new Set(by[k]).size !== by[k].length })); };
  const fine = (list, limit) => perBlock(list).every((b) => b.n <= limit && !b.twice) && list.every((w) => !w.inControl && !w.inChoice && !w.inLines && !w.inTitle && w.h >= 44 && w.tag === 'BUTTON' && w.type === 'button' && w.label === null && w.popup === 'dialog');
  // the open card, as the page shows it
  const card = (page) => page.evaluate(() => {
    const p = document.getElementById('gl-pop');
    if (!p) return null;
    const r = p.getBoundingClientRect(), btn = document.querySelector('.gl-term[aria-expanded="true"]'), blk = btn ? btn.closest('p, li, dd, figcaption') : null, cl = p.querySelector('#gl-close');
    const name = (p.getAttribute('aria-labelledby') || '').split(' ').map((id) => (document.getElementById(id) || {}).textContent || '').join(' ');
    const lines = Array.from(document.querySelectorAll('.line-input, #qc-answer, #diag-answer, #find-fix')).filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect());
    const cs = getComputedStyle(p);
    return { n: document.querySelectorAll('.gl-pop').length, term: p.dataset.term, lang: p.dataset.lang, role: p.getAttribute('role'), name, live: p.getAttribute('aria-live'), modal: p.getAttribute('aria-modal'),
      title: (p.querySelector('.gl-pop__title') || {}).textContent || '', meaning: (p.querySelector('.gl-pop__meaning') || {}).textContent || '',
      example: p.querySelector('.gl-pop__example') ? p.querySelector('.gl-pop__example').textContent : null, close: cl ? cl.textContent : null, closeH: cl ? Math.round(cl.getBoundingClientRect().height * 10) / 10 : 0,
      focused: document.activeElement === p, focusInside: p.contains(document.activeElement), word: btn ? btn.textContent : null, controls: btn ? btn.getAttribute('aria-controls') : null,
      afterBlock: !!blk && blk.nextElementSibling === p, left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, winW: window.innerWidth, winH: window.innerHeight, pageW: document.documentElement.scrollWidth,
      overLine: lines.some((l) => !(l.right <= r.left || l.left >= r.right || l.bottom <= r.top || l.top >= r.bottom)), nLines: lines.length,
      bg: cs.backgroundColor, ink: getComputedStyle(p.querySelector('.gl-pop__meaning')).color, border: cs.borderTopStyle + ' ' + cs.borderTopWidth, text: p.innerText };
  });
  const focusOn = (page) => page.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'body' : a.classList.contains('gl-term') ? 'word:' + a.textContent : a.id || a.getAttribute('data-fk') || a.tagName; });
  const entry = (id, lang) => GLO.entry(id, lang);
  const openProblem = async (page, p) => {
    await page.click('#tab-' + p.topic);
    if (!(await page.$('.problem-btn[data-id="' + p.id + '"]'))) await page.click('#more-practice');
    await page.click('.problem-btn[data-id="' + p.id + '"]');
  };
  const typeLines = async (page, lines) => { for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); } await page.click('#btn-check'); };
  const SOLVE = entry('solve', 'en'), LINE = '#problem-line .gl-term';

  // ---- A. desktop, English: the opening sample (Solve 2(x + 3) = 14, line 1 flagged)
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = []; outside(page, sent);
    await page.waitForSelector(LINE);
    let ws = await words(page);
    ok('gloss: on the opening page the problem line’s "Solve" and the coach’s "distributive property" have the dotted underline; nothing is open',
      ws.map((w) => w.text + ':' + w.term).join() === 'Solve:solve,distributive property:distribute' && (await card(page)) === null && ws.every((w) => w.open === 'false' && /underline/.test(w.underline) && /dotted/.test(w.underline)), JSON.stringify(ws));
    ok('gloss: each word is a real button named by the word itself (no other label), at least 44 px tall, in no other button, choice, title or line of the sheet', fine(ws, CFG.perBlock) && CFG.perBlock === 2, JSON.stringify(ws));
    ok('gloss: the sentence is the same sentence: the problem line and the coach’s message read as before', (await text(page, '#problem-line')) === 'Solve 2(x + 3) = 14' &&
      (await text(page, '#feedback-body .verdict p')) === 'This looks like a slip with the distributive property. Line 1 doesn’t follow from the problem.');
    // what a screen reader gets for the sentence: the same words, the word as a button named by the word itself
    const snapLine = await page.locator('#problem-line').ariaSnapshot();
    ok('gloss, screen reader: the problem line is still one paragraph with the same words; the word is a button named "Solve" (not a question about the word)', /button "Solve"/.test(snapLine) && /2\(x \+ 3\) = 14/.test(snapLine) && !/mean|Math word/i.test(snapLine), snapLine);
    ok('gloss: no math word in the problem list, the topic tabs or the sheet', (await page.$$('#topic-body .gl-term, #topic-tabs .gl-term, #lines .gl-term, .keys .gl-term')).length === 0 && (await page.$$eval('.problem-btn', (bs) => bs.filter((b) => /^Solve/.test(b.textContent)).length)) >= 5);
    ok('gloss: the help text says once what the dotted words are', (await text(page, '#gl-help')) === STR.en['gl-help'] && (await page.$$eval('.foot details p', (ps, s) => ps.filter((p) => p.textContent === s).length, STR.en['gl-help'])) === 1);

    // keyboard: Tab reaches the word, Enter opens, Escape closes, focus returns
    await page.focus('#btn-clear');
    await page.keyboard.press('Tab');
    ok('gloss, keyboard: Tab from "Clear" lands on the word "Solve"', (await focusOn(page)) === 'word:Solve', await focusOn(page));
    await page.keyboard.press('Enter');
    let c = await card(page);
    ok('gloss, keyboard: Enter opens one card with the word, its meaning and its example, right under the problem line',
      !!c && c.n === 1 && c.term === 'solve' && c.title === 'Math word: solve' && c.meaning === SOLVE.meaning && c.example === 'Example: ' + SOLVE.example && c.afterBlock && c.word === 'Solve', JSON.stringify(c));
    ok('gloss: the card is a labeled dialog that took the focus (not a hover tip): role dialog, named "Math word: solve", not modal, and the word says it is open',
      !!c && c.role === 'dialog' && c.name === 'Math word: solve' && c.focused && c.modal === null && c.controls === 'gl-pop' && c.live === 'off' && c.close === 'Close' && c.closeH >= 44, JSON.stringify(c));
    const snapCard = await page.locator('#gl-pop').ariaSnapshot(), snapOpen = await page.locator('#problem-line').ariaSnapshot();
    ok('gloss, screen reader: the card is a dialog named "Math word: solve" with its meaning, its example and a "Close" button; the word’s button says it is expanded',
      /dialog "Math word: solve"/.test(snapCard) && snapCard.indexOf(SOLVE.meaning) >= 0 && /button "Close"/.test(snapCard) && /button "Solve" \[expanded\]/.test(snapOpen), snapCard + snapOpen);
    ok('gloss: the open word’s underline is solid (its state is not shown by color alone)', /solid/.test((await words(page, '#problem-line'))[0].underline) && (await words(page, '#problem-line'))[0].open === 'true');
    ok('gloss: the card sits in the page’s flow: over no line of the sheet, inside the window', !!c && !c.overLine && c.nLines >= 1 && c.left >= 0 && c.right <= c.winW && c.pageW <= c.winW, JSON.stringify(c));
    ok('gloss: the sentence still reads the same with the card open', (await text(page, '#problem-line')) === 'Solve 2(x + 3) = 14');
    await page.keyboard.press('Escape');
    ok('gloss, keyboard: Escape closes the card and the focus goes back to the word', (await card(page)) === null && (await focusOn(page)) === 'word:Solve' && (await words(page, '#problem-line'))[0].open === 'false', await focusOn(page));
    // Space opens; Tab goes to Close; Enter closes; focus returns
    await page.keyboard.press('Space');
    c = await card(page);
    await page.keyboard.press('Tab');
    const onClose = await focusOn(page);
    await page.keyboard.press('Enter');
    ok('gloss, keyboard: Space opens it too; Tab goes to "Close"; Enter on it closes the card and the focus goes back to the word', !!c && c.focused && onClose === 'gl-close' && (await card(page)) === null && (await focusOn(page)) === 'word:Solve', onClose + ' → ' + await focusOn(page));
    // a second press on the word closes
    await page.keyboard.press('Enter');
    await page.keyboard.press('Shift+Tab');
    const back = await focusOn(page);
    await page.keyboard.press('Enter');
    ok('gloss, keyboard: Shift+Tab from the card is the word again, and a second press on the word closes the card', back === 'word:Solve' && (await card(page)) === null && (await focusOn(page)) === 'word:Solve', back);

    // a tap outside
    await page.click(LINE);
    const opened = await card(page);
    await page.click('#feedback h2, #feedback .step-title, #feedback', { position: { x: 5, y: 5 } });
    ok('gloss, mouse: a tap on the word opens the card; a tap outside (on plain page) closes it and the focus goes back to the word', !!opened && opened.focused && (await card(page)) === null && (await focusOn(page)) === 'word:Solve', await focusOn(page));
    await page.click(LINE);
    await page.click('#line-1');
    ok('gloss, mouse: a tap on a line of the sheet closes the card and the line keeps the focus (the word does not take it back)', (await card(page)) === null && (await focusOn(page)) === 'line-1', await focusOn(page));
    // a tap far down the page: the card closes and the page stays where the student is (it does not jump back to the word)
    await page.click(LINE);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const far = await page.evaluate(() => ({ y: window.scrollY, card: document.getElementById('gl-pop').getBoundingClientRect().height, wordGone: document.querySelector('#problem-line .gl-term').getBoundingClientRect().bottom < 0 }));
    await page.mouse.click(3, 897);
    const farAfter = await page.evaluate(() => ({ y: window.scrollY, wordGone: document.querySelector('#problem-line .gl-term').getBoundingClientRect().bottom < 0 }));
    ok('gloss, mouse: a tap far down the page closes the card without scrolling the page back up to the word', far.wordGone && far.y > 300 && (await card(page)) === null && farAfter.wordGone && farAfter.y >= far.y - far.card - 40 && (await focusOn(page)) === 'word:Solve', JSON.stringify([far, farAfter, await focusOn(page)]));
    await page.evaluate(() => window.scrollTo(0, 0));
    // the Close button by mouse
    await page.click(LINE);
    await page.click('#gl-close');
    ok('gloss, mouse: "Close" closes the card and the focus goes back to the word', (await card(page)) === null && (await focusOn(page)) === 'word:Solve');
    // one card at a time
    await page.click(LINE);
    await page.click('#feedback-body .verdict .gl-term');
    c = await card(page);
    ok('gloss: one card at a time: a tap on another word closes the first card and opens its own, under the coach’s message',
      !!c && c.n === 1 && c.term === 'distribute' && c.title === 'Math word: distribute' && c.meaning === entry('distribute', 'en').meaning && c.afterBlock && (await words(page, '#problem-line'))[0].open === 'false', JSON.stringify(c));
    // Check runs: the card closes
    await page.click('#btn-check');
    ok('gloss: the card closes when Check runs', (await card(page)) === null);

    // hints: the words of a hint, at most two; a new hint takes the open card with it
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('[data-fk="hint-1"] .gl-term');
    ws = await words(page);
    const inHint = ws.filter((w) => /hint-text/.test(w.where));
    ok('gloss: hint 1 has its own math words, at most ' + CFG.perBlock + ' in the hint, each term once', inHint.length >= 1 && inHint.length <= CFG.perBlock && fine(ws, CFG.perBlock), JSON.stringify(ws));
    await page.click('[data-fk="hint-1"] .gl-term');
    c = await card(page);
    ok('gloss: a hint’s word opens its card inside the hint, right under the hint’s sentence, silent in the feedback box’s live region (the focus reads it once)',
      !!c && c.afterBlock && c.live === 'off' && c.focused && c.term === inHint[0].term && c.meaning === entry(inHint[0].term, 'en').meaning && await page.$eval('#gl-pop', (p) => !!p.closest('[data-fk="hint-1"]')), JSON.stringify(c));
    await page.click('[data-fk="still-stuck"]');
    await page.waitForSelector('[data-fk="hint-2"]');
    ok('gloss: when the coach box is drawn again (hint 2), no card is left behind and the words of both hints are marked again', (await card(page)) === null && (await page.$$('.gl-pop')).length === 0 && fine(await words(page), CFG.perBlock) && (await page.$$('[data-fk="hint-1"] .gl-term')).length === inHint.length);

    // the tab switches: the card closes; the tree's drawer: a skill's description
    await page.click(LINE);
    await page.click('#view-tab-tree');
    ok('gloss: the card closes when the tab switches', (await page.$$('.gl-pop')).length === 0);
    await treeOpen(page, 'func-domain-range');
    await page.waitForSelector('#tree-desc .gl-term');
    ws = await words(page, '#tree-details');
    ok('gloss, tree: the skill’s description in the drawer has its math words ("domain", "range"), at most ' + CFG.perBlock + ', and none in the drawer’s buttons',
      ws.map((w) => w.text + ':' + w.term).join() === 'domain:domain,range:range-function' && fine(ws, CFG.perBlock) && ws.every((w) => w.where === 'tree-desc') && (await page.$$('#tree-explorer .tree-node .gl-term, #tree-details button:not(.gl-term) .gl-term, #tree-details h3 .gl-term')).length === 0, JSON.stringify(ws));
    await page.focus('#tree-desc .gl-term[data-term="range-function"]');
    await page.keyboard.press('Enter');
    c = await card(page);
    ok('gloss, tree: "range" in a function skill opens the function meaning, under the description', !!c && c.term === 'range-function' && c.meaning === entry('range-function', 'en').meaning && c.afterBlock && c.focused && c.left >= 0 && c.right <= c.winW, JSON.stringify(c));
    await page.keyboard.press('Escape');
    ok('gloss, tree: Escape closes the card only: the drawer stays open and the focus is on the word', (await card(page)) === null && (await focusOn(page)) === 'word:range' && await page.$eval('#tree-desc', (e) => e.checkVisibility()), await focusOn(page));
    await treeOpen(page, 'stat-five-number-iqr');
    await page.waitForSelector('#tree-desc .gl-term');
    ws = await words(page, '#tree-details');
    ok('gloss, tree: a statistics skill’s description marks "median" and "IQR" (the interquartile range)', ws.map((w) => w.text + ':' + w.term).join() === 'median:median,IQR:interquartile-range', JSON.stringify(ws));
    ok('gloss: nothing is stored and nothing is sent', await stored(page) && sent.length === 0, sent.join(' | '));
    ok('gloss: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- B. "range": the data meaning in a data problem, the function meaning in a function problem; at most two a block
  {
    const UNIT = SKILL_UNIT, shown = (p) => p.story || p.text;
    const marksOf = (p) => { const P = ENG.analyzeProblem(p.target || p.text); return GLO.mark(shown(p), 'en', { data: GLO.dataProblem(P, (p.skills || []).map((s) => UNIT[s])) }).filter((x) => x.term).map((x) => x.term); };
    const dataP = PDATA.problems.find((p) => !p.story && marksOf(p).indexOf('range-data') >= 0 && GLO.find(shown(p), 'en', { data: true }).length >= 2);
    const funcP = PDATA.problems.find((p) => !p.story && marksOf(p).indexOf('range-function') >= 0);
    const many = PDATA.problems.filter((p) => new Set(GLO.find(shown(p), 'en').map((x) => x.term)).size > CFG.perBlock).slice(0, 6);
    const { page, ctx, errors } = await newPage(browser, {});
    ok('gloss, range: the bank has a data problem and a function problem that say "range", and problems with more than ' + CFG.perBlock + ' math words', !!dataP && !!funcP && many.length >= 3, JSON.stringify([dataP && dataP.id, funcP && funcP.id, many.length]));
    await openProblem(page, dataP);
    await page.waitForSelector(LINE + '[data-term="range-data"]');
    let ws = await words(page, '#problem-line');
    await page.click(LINE + '[data-term="range-data"]');
    let c = await card(page);
    const safeData = GLO.safeEntry('range-data', 'en', dataP.text);
    ok('gloss, range: in a data problem ("' + dataP.text.slice(0, 40) + '…") "range" opens the data meaning', !!c && c.term === 'range-data' && c.meaning === entry('range-data', 'en').meaning && c.meaning !== entry('range-function', 'en').meaning && fine(ws, CFG.perBlock) &&
      (c.example === null) === (safeData.example === null), JSON.stringify([ws, c]));
    await page.keyboard.press('Escape');
    await openProblem(page, funcP);
    await page.waitForSelector(LINE + '[data-term="range-function"]');
    ws = await words(page, '#problem-line');
    await page.click(LINE + '[data-term="range-function"]');
    c = await card(page);
    const safeFunc = GLO.safeEntry('range-function', 'en', funcP.text);
    ok('gloss, range: in a function problem ("' + funcP.text.slice(-34) + '") "range" opens the function meaning', !!c && c.term === 'range-function' && c.meaning === entry('range-function', 'en').meaning && fine(ws, CFG.perBlock) && (c.example === null) === (safeFunc.example === null), JSON.stringify([ws, c]));
    await page.keyboard.press('Escape');
    // problems with more math words than the limit: the first ones written, never more than the limit, each once
    const seen = [];
    for (const p of many) {
      await openProblem(page, p);
      await page.waitForFunction((id) => (document.querySelector('.problem-btn[aria-pressed="true"]') || { dataset: {} }).dataset.id === id, p.id);
      const w = await words(page, '#problem-line');
      seen.push({ id: p.id, n: w.length, ok: fine(w, CFG.perBlock) && w.length >= 1 && w.length <= CFG.perBlock });
    }
    ok('gloss: a problem with more than ' + CFG.perBlock + ' math words gets at most ' + CFG.perBlock + ' dotted words, each term once (' + many.length + ' problems)', seen.every((s) => s.ok) && seen.some((s) => s.n === CFG.perBlock), JSON.stringify(seen));
    ok('gloss, range: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // the limit is the config's number: with perBlock 1 every block has at most one; with 0 there is none and the page reads the same
  {
    const one = await newPage(browser, { init: glossConfig({ perBlock: 1 }) });
    await one.page.waitForSelector(LINE);
    await one.page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await one.page.waitForSelector('[data-fk="hint-1"]');
    const w1 = await words(one.page);
    ok('gloss, config: with glossary.perBlock 1 every block has at most one dotted word', w1.length >= 2 && fine(w1, 1), JSON.stringify(w1));
    const texts = (page) => page.evaluate(() => ['#problem-line', '#feedback-body .verdict p', '[data-fk="hint-1"] .hint-text'].map((s) => document.querySelector(s).textContent));
    const t1 = await texts(one.page);
    await one.ctx.close();
    const none = await newPage(browser, { init: glossConfig({ perBlock: 0 }) });
    await none.page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await none.page.waitForSelector('[data-fk="hint-1"]');
    ok('gloss, config: with glossary.perBlock 0 there is no dotted word, and every sentence reads exactly as it does with them', (await none.page.$$('.gl-term')).length === 0 && JSON.stringify(await texts(none.page)) === JSON.stringify(t1) && none.errors.length === 0 && one.errors.length === 0, JSON.stringify(t1));
    await none.ctx.close();
  }

  // ---- C. never in a choice, a check-up card's buttons or a student's lines; an example that would leak is not shown
  {
    const { page, ctx, errors } = await newPage(browser, { mock: true });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    // a meaning question: its choices hold math words and stay plain; its answer is a choice, so no example shows
    const pick = PDATA.problems.find((p) => {
      const P = ENG.analyzeProblem(p.target || p.text);
      if (p.story || !P.ok || P.kind !== 'interpret') return false;
      const sh = ENG.interpretShow(p.text, 'en');
      return sh.options.some((o) => GLO.find(o.text, 'en', { data: true }).length) && GLO.mark(sh.stem, 'en', { data: true }).some((x) => x.term);
    });
    await openProblem(page, pick);
    await page.waitForSelector(LINE);
    let ws = await words(page);
    const optText = await page.$$eval('#problem-line .in-opt', (os) => os.map((o) => o.textContent).join(' | '));
    ok('gloss, choices: a meaning question’s choices hold math words ("' + pick.id + '") and none of them is a button; the question’s own words are', !!pick && GLO.find(optText, 'en', { data: true }).length >= 1 && (await page.$$('#problem-line .in-opts .gl-term')).length === 0 &&
      ws.length >= 1 && fine(ws, CFG.perBlock) && ws.every((w) => w.where === 'problem-line' || /in-q/.test(w.where)), JSON.stringify(ws) + optText);
    await page.click(LINE);
    let c = await card(page);
    ok('gloss, leak: next to a question answered with a choice the card shows the meaning alone: no example, and no line that says one is missing',
      !!c && c.example === null && c.meaning === entry(c.term, 'en').meaning && !!entry(c.term, 'en').example && c.text.replace(/\s+/g, ' ').trim() === c.title + ' ' + c.meaning + ' Close', JSON.stringify(c));
    await page.keyboard.press('Escape');

    // an example that would give the answer away: "Simplify 3x + x + 7" comes out to 4x + 7, the example of "term"
    const LEAKY = 'Simplify 3x + x + 7', TERM = entry('term', 'en'), PL = ENG.analyzeProblem(LEAKY);
    ok('gloss, leak (the case): the example of "term" ("' + TERM.example + '") holds the answer of "' + LEAKY + '": the leak guard flags it, and the glossary holds it back',
      !!ENG.leakCheck(TERM.example, PL) && GLO.safeEntry('term', 'en', LEAKY).example === null && GLO.safeEntry('term', 'en', LEAKY).meaning === TERM.meaning && !!GLO.safeEntry('term', 'en', 'Simplify 5x + 2x + 1').example);
    await customProblem(page, LEAKY);
    await page.fill('#line-0', '4x + 8');
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=From the AI coach');
    await page.waitForSelector('[data-fk="hint-1"] .gl-term[data-term="term"]');
    ws = await words(page, '[data-fk="hint-1"]');
    ok('gloss: the AI coach’s hint has its math words too ("parentheses", "terms"), cut out of its text as plain text pieces', ws.map((w) => w.text).join() === 'parentheses,terms' && fine(ws, CFG.perBlock) &&
      (await text(page, '[data-fk="hint-1"] .hint-text')) === 'In line 1, the 2 is outside the parentheses. Which terms inside should it multiply?' && (await page.$$eval('[data-fk="hint-1"] .hint-text *', (els) => els.every((e) => e.matches('.gl-term, .gl-term__w')))), JSON.stringify(ws));
    await page.click('[data-fk="hint-1"] .gl-term[data-term="term"]');
    c = await card(page);
    const pageText = await page.evaluate(() => document.body.innerText);
    ok('gloss, leak: on the page the card of "terms" shows the meaning and no example; the example’s words are nowhere on screen', !!c && c.term === 'term' && c.meaning === TERM.meaning && c.example === null && !/Example:/.test(c.text) && pageText.indexOf(TERM.example) < 0 && pageText.indexOf('4x + 7') < 0, JSON.stringify(c));
    await page.keyboard.press('Escape');
    // the same word next to another problem shows its example
    await customProblem(page, 'Simplify 5x + 2x + 1');
    await page.fill('#line-0', '7x + 2');
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('[data-fk="hint-1"] .gl-term[data-term="term"]');
    await page.click('[data-fk="hint-1"] .gl-term[data-term="term"]');
    c = await card(page);
    ok('gloss, leak: next to a problem it cannot give away, the same word shows its example', !!c && c.example === 'Example: ' + TERM.example, JSON.stringify(c));
    await page.keyboard.press('Escape');

    // a held-back example stays held back on the tree tab while its problem is open on the Practice tab
    await customProblem(page, 'Is √81 rational or irrational?');
    await page.waitForSelector(LINE + '[data-term="rational"]');
    await page.click(LINE + '[data-term="rational"]');
    c = await card(page);
    const noEx = !!c && c.example === null && c.meaning === entry('rational', 'en').meaning;
    await page.keyboard.press('Escape');
    await treeOpen(page, 'found-classify-rational');
    await page.waitForSelector('#tree-desc .gl-term[data-term="rational"]');
    await page.click('#tree-desc .gl-term[data-term="rational"]');
    c = await card(page);
    ok('gloss, leak: with "Is √81 rational or irrational?" open, "rational" shows no example on the problem line, and none in the skill’s description on the tree tab either', noEx && !!c && c.example === null && c.meaning === entry('rational', 'en').meaning, JSON.stringify(c));
    await page.keyboard.press('Escape');
    ok('gloss, choices and leaks: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // the same description with no such problem open: the example shows
  {
    const { page, ctx } = await newPage(browser, {});
    await treeOpen(page, 'found-classify-rational');
    await page.click('#tree-desc .gl-term[data-term="rational"]');
    const c = await card(page);
    ok('gloss, leak: with another problem open, the same word in the same description shows its example', !!c && c.example === 'Example: ' + entry('rational', 'en').example, JSON.stringify(c));
    await ctx.close();
  }
  // "Find the mistake": the problem's words, never the student's lines; the check-up: the question, never its buttons
  {
    const LIN1 = PDATA.problems.find((p) => p.id === 'lin-1');
    const { page, ctx, errors } = await newPage(browser, { mode: 'quick' });
    await page.click('#btn-clear');
    await typeLines(page, LIN1.solution);
    await page.click('#tab-find');
    await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    // a round whose problem is written with a math word ("Solve …"; a story of this skill has none)
    let storyRound = null;
    for (let i = 0; i < 14; i++) {
      await page.click('.find-skill[data-skill="lin-distribute"]');
      await page.waitForSelector('#find[data-phase="spot"]');
      if (await page.$('#find-problem .gl-term')) break;
      storyRound = { text: await text(page, '#find-problem'), words: (await words(page, '#find')).length };
      await page.click('#find-stop');
      await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
    }
    ok('gloss, Find the mistake: a round whose story has no math word in it has no dotted word', !storyRound || (storyRound.words === 0 && GLO.mark(storyRound.text, 'en').every((x) => !x.term)), JSON.stringify(storyRound));
    let ws = await words(page, '#find');
    ok('gloss, Find the mistake: the problem over the work has its math word; the student’s lines (the buttons to tap) and the title have none',
      ws.length >= 1 && ws.every((w) => w.where.indexOf('find-problem') >= 0) && fine(ws, CFG.perBlock) && (await page.$$('#find-lines .gl-term, .find-line .gl-term, #find-title .gl-term')).length === 0 && (await page.$$('#find-lines .find-line')).length >= 2, JSON.stringify(ws));
    await page.click('#find-problem .gl-term');
    let c = await card(page);
    ok('gloss, Find the mistake: its card opens under the problem, over none of the lines', !!c && c.afterBlock && c.focused && await page.$eval('#gl-pop', (p) => { const r = p.getBoundingClientRect(); return Array.from(document.querySelectorAll('#find-lines .find-line')).every((l) => { const q = l.getBoundingClientRect(); return q.top >= r.bottom || q.bottom <= r.top; }); }), JSON.stringify(c));
    await page.keyboard.press('Escape');
    // the quick check-up: cards and questions
    await page.click('#view-tab-tree');
    await page.waitForSelector('#qc-start');
    await page.click('#qc-start');
    const rows = [];
    let asked = null;
    for (let i = 0; i < 12 && !asked; i++) {
      await page.waitForSelector('#qc-head');
      const kind = await page.evaluate(() => (document.getElementById('qc-can') ? 'card' : document.getElementById('qc-answer') ? 'question' : document.getElementById('qc-next') ? 'end' : document.getElementById('qc-yes') ? 'anyway' : 'other'));
      const w = await words(page, '#tree-diag');
      rows.push({ kind, n: w.length, fine: fine(w, CFG.perBlock), where: w.map((x) => x.where).join(), placed: w.every((x) => x.where === 'qc-sample' || x.where === 'qc-problem'), inButtons: (await page.$$('#tree-diag button:not(.gl-term) .gl-term, #tree-diag .qc-choices .gl-term, #tree-diag .qc-foot .gl-term, #tree-diag h3 .gl-term')).length });
      if (kind === 'question' && w.length) { asked = w; break; }
      if (kind === 'card') await page.click('#qc-can'); else if (kind === 'question') await page.click('#qc-notsure-yet'); else if (kind === 'end') await page.click('#qc-next'); else if (kind === 'anyway') await page.click('#qc-yes'); else break;
    }
    ok('gloss, check-up: on every card and question the dotted words are in the example or the question only, never in a button, a choice or the heading',
      rows.length >= 2 && rows.every((r) => r.fine && r.inButtons === 0 && r.placed) && rows.some((r) => r.kind === 'card') && !!asked, JSON.stringify(rows));
    c = null;
    let escaped = false;
    if (asked) {
      await page.focus('#qc-problem .gl-term');
      await page.keyboard.press('Enter');
      c = await card(page);
      await page.keyboard.press('Escape');
      escaped = (await card(page)) === null && /^word:/.test(await focusOn(page)) && !!(await page.$('#qc-answer'));
    }
    ok('gloss, check-up: by keyboard the question’s word opens its card between the question and the answer box, not over the box; Escape closes the card only and gives the focus back to the word',
      !!c && c.afterBlock && c.focused && !c.overLine && c.nLines >= 1 && escaped, JSON.stringify(c));
    ok('gloss, Find the mistake and the check-up: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- D. "Read aloud" still reads the whole sentence, with the word in it, and an open card is not read with it
  {
    const { page, ctx, errors } = await newPage(browser, { speech: true, init: speakMock('mixed') });
    await page.waitForSelector('[data-speak="problem"] .speak-btn');
    await page.click('[data-speak="problem"] .speak-btn');
    const before = await page.evaluate(() => JSON.parse(JSON.stringify(window.__speech)));
    await page.click(LINE);
    const c = await card(page), after = await page.evaluate(() => JSON.parse(JSON.stringify(window.__speech)));
    ok('gloss, Read aloud: "Read the problem aloud" reads the whole sentence, the dotted word included ("' + SP.say('Solve 2(x + 3) = 14', 'en') + '")', before.spoken.map((u) => u.text).join(' ') === SP.say('Solve 2(x + 3) = 14', 'en') && /^Solve /.test(before.spoken[0].text), JSON.stringify(before.spoken));
    ok('gloss, Read aloud: opening a word’s card while the problem is read does not stop the reading or change what is read', !!c && after.cancels === before.cancels && after.spoken.length === before.spoken.length && await page.$eval('[data-speak="problem"] .speak-btn', (b) => b.dataset.speaking === 'true'), JSON.stringify(after.events));
    ok('gloss, Read aloud: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- E. Spanish on a 320 px phone: light, dark, forced colors
  for (const mode of [{ name: 'light' }, { name: 'dark', dark: true }, { name: 'forced colors', forced: true }]) {
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 320, height: 640 }, dark: mode.dark, forced: mode.forced, reduced: true });
    const sent = []; outside(page, sent);
    await page.waitForSelector(LINE);
    const ES = entry('solve', 'es');
    let ws = await words(page);
    ok('gloss, Spanish, 320 px, ' + mode.name + ': the Spanish words have the dotted underline ("Resuelve", "propiedad distributiva"), at least 44 px tall, inside the screen',
      ws.map((w) => w.text + ':' + w.term).join() === 'Resuelve:solve,propiedad distributiva:distribute' && fine(ws, CFG.perBlock) && ws.every((w) => w.left >= 0 && w.right <= 320 && /underline/.test(w.underline) && /dotted/.test(w.underline)), JSON.stringify(ws));
    // a line of the sheet has the focus, then the word is opened by keyboard
    await page.focus('#line-0');
    await page.focus(LINE);
    await page.keyboard.press('Enter');
    let c = await card(page);
    ok('gloss, Spanish, 320 px, ' + mode.name + ': the card is in Spanish ("Palabra de matemáticas: resolver", the Spanish meaning and example, "Cerrar")',
      !!c && c.lang === 'es' && c.title === 'Palabra de matemáticas: resolver' && c.name === c.title && c.meaning === ES.meaning && c.example === 'Ejemplo: ' + ES.example && c.close === 'Cerrar' && c.closeH >= 44, JSON.stringify(c));
    ok('gloss, Spanish, 320 px, ' + mode.name + ': the card is inside the window (left, right, top and bottom), the page does not scroll sideways, and it is over no line of the sheet',
      !!c && c.left >= 0 && c.right <= 320 && c.top >= 0 && c.bottom <= c.winH && c.pageW <= 320 && c.w <= 320 && !c.overLine && c.nLines >= 1, JSON.stringify(c));
    if (mode.dark) ok('gloss, dark: the card’s words stand out from its background (contrast at least 4.5), and the card is not white', !!c && contrast(c.ink, c.bg) >= 4.5 && c.bg !== 'rgb(255, 255, 255)', c ? c.ink + ' on ' + c.bg : '');
    if (mode.forced) ok('gloss, forced colors: the card keeps a border and the word keeps its underline (solid while open)', !!c && /solid/.test(c.border) && parseFloat(c.border.split(' ')[1]) >= 1 && /underline solid/.test((await words(page, '#problem-line'))[0].underline), c ? c.border : '');
    await page.screenshot({ path: path.join(SHOTS, 'gloss-320-es-' + mode.name.replace(/ /g, '-') + '.png') });
    // a line gets the focus while the card is open: the card still covers no line
    await page.focus('#line-0');
    c = await card(page);
    ok('gloss, Spanish, 320 px, ' + mode.name + ': with a line of the sheet focused the card covers no line', !!c && !c.overLine && (await focusOn(page)) === 'line-0', JSON.stringify(c));
    await page.keyboard.press('Escape');
    ok('gloss, Spanish, 320 px, ' + mode.name + ': Escape closes the card while a line is being typed, and the line keeps the focus', (await card(page)) === null && (await focusOn(page)) === 'line-0', await focusOn(page));
    if (!mode.dark && !mode.forced) {
      // the language switches while a card is open: it closes, and the word and the help line are English
      await page.click(LINE);
      await page.click('#lang-toggle');
      await page.waitForFunction(() => document.querySelector('#problem-line .gl-term').textContent === 'Solve');
      ok('gloss: the card closes when the language switches; the words are marked again in the other language', (await page.$$('.gl-pop')).length === 0 && (await text(page, '#gl-help')) === STR.en['gl-help'] && fine(await words(page), CFG.perBlock));
      await page.click('#lang-toggle');
      await page.waitForFunction(() => document.querySelector('#problem-line .gl-term').textContent === 'Resuelve');
      ok('gloss, Spanish: the help line is in Spanish', (await text(page, '#gl-help')) === STR.es['gl-help']);
      // "rango" in a data problem, in Spanish
      await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
      await page.waitForSelector('[data-fk="hint-1"]');
      ws = await words(page);
      ok('gloss, Spanish, 320 px: the hint’s Spanish words are marked, at most ' + CFG.perBlock + ' a block, all inside the screen', ws.filter((w) => /hint-text/.test(w.where)).length >= 1 && fine(ws, CFG.perBlock) && ws.every((w) => w.left >= 0 && w.right <= 320) && await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), JSON.stringify(ws));
    }
    ok('gloss, Spanish, 320 px, ' + mode.name + ': nothing stored, nothing sent, no page errors', await stored(page) && sent.length === 0 && errors.length === 0, sent.concat(errors).join(' | '));
    await ctx.close();
  }
  // every word of the glossary has a card in both languages (the page's own data, as built)
  {
    const { page, ctx } = await newPage(browser, {});
    const got = await page.evaluate(() => window.StepCheckGlossary.ids().map((id) => ['en', 'es'].map((lg) => { const e = window.StepCheckGlossary.entry(id, lg); return !!e && !!e.word && !!e.meaning && !!e.example; }).join()).filter((x) => x !== 'true,true').length + '/' + window.StepCheckGlossary.ids().length + '/' + (window.StepCheckGlossaryData.about ? 'about' : 'data'));
    ok('gloss: the built page carries the whole glossary (' + WORDS.length + ' words, English and Spanish, each with a meaning and an example) and not the file’s notes', got === '0/' + WORDS.length + '/data', got);
    await ctx.close();
  }
}

// ------------------------------------------------ 4t. Used skills light up on "What you just practiced"
// After a finished problem the card lights every skill the problem used (src/steps.js skillsUsed on the student's own
// lines), the main skill starred; while naming the skills is offered, only the main skill until the student names them
// or presses "Show the skills it used" (which ends the naming with no naming XP). The tree tags the lit skills "Just
// used" while the card shows. Display only: the progress record is the same. E2E_ONLY=used runs these checks alone.
const USED_SHOTS = process.env.USED_SHOTS || null;   // a folder for the review screenshots (not part of the checks)
async function usedShot(page, name) {
  if (!USED_SHOTS) return;
  fs.mkdirSync(USED_SHOTS, { recursive: true });
  const el = await page.$('#tree-strip');
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await el.screenshot({ path: path.join(USED_SHOTS, name + '.png') });
}
const usedCard = (page) => page.evaluate(() => {
  const el = document.getElementById('tree-strip'), line = el.querySelector('#us-line'), show = el.querySelector('#us-show');
  const maps = Array.from(el.querySelectorAll('svg')).map((s) => ({ aria: s.getAttribute('aria-label'), role: s.getAttribute('role'), lit: Array.from(s.querySelectorAll('.is-lit')).map((d) => d.dataset.id), used: Array.from(s.querySelectorAll('.is-used')).map((d) => d.dataset.id + ':' + d.tagName) }));
  const r = el.getBoundingClientRect();
  return { role: el.getAttribute('role'), live: el.querySelectorAll('[role="status"], [aria-live]').length, text: el.textContent, maps, regions: Array.from(el.querySelectorAll('.us-map')).map((m) => m.dataset.unit),
    line: line ? line.textContent : '', btns: line ? Array.from(line.querySelectorAll('button')).map((b) => ({ id: b.dataset.id, label: b.getAttribute('aria-label'), main: b.classList.contains('us-skill--main'), icon: b.querySelector('[aria-hidden]').textContent, h: b.getBoundingClientRect().height })) : [],
    wait: (el.querySelector('#us-wait') || {}).textContent || '', show: show ? { text: show.textContent, desc: (document.getElementById(show.getAttribute('aria-describedby')) || {}).textContent || '', h: show.getBoundingClientRect().height } : null,
    go: (el.querySelector('.tree-strip__go') || {}).textContent || '', right: r.right, w: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, offer: !!document.getElementById('nm-open'), focus: document.activeElement.id };
});
// the skills tagged "Just used" in the region shown (the tag in words with its icon, and in the button's label)
const justUsed = (page) => page.$$eval('#tree-explorer .tree-node', (bs) => bs.filter((b) => b.classList.contains('tree-node--justused')).map((b) => b.dataset.id + (b.querySelector('.tree-node__justused').textContent.startsWith('◆') ? '' : '!') + (/Just used\.$|Recién usada\.$/.test(b.getAttribute('aria-label')) ? '' : '?')));
async function usedTreeTags(page, ids) {
  const out = [];
  for (const id of ids) { await treeShow(page, id); out.push(...(await justUsed(page))); }
  return Array.from(new Set(out)).sort();
}
const OWN_USED = ['lin-combine-first', 'found-one-step-equation'];
// the computed value of a color as the page resolves it (a reference element: a CSS variable or a system color)
const usColorOf = (page, value) => page.evaluate((v) => { const s = document.createElement('span'); s.style.color = v; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; }, value);
// the named and used diamond (found-one-step-equation on Ground work's small map) has the fill of `want`
async function usedNamedDiamond(page, want) {
  const ref = await usColorOf(page, want);
  const d = await page.evaluate(() => { const e = document.querySelector('#tree-strip polygon.is-used.is-named[data-id="found-one-step-equation"]'); return e ? getComputedStyle(e).fill : null; });
  if (d !== ref) console.log('named diamond fill ' + d + ', want ' + want + ' = ' + ref);
  return !!d && d === ref;
}
// name both skills of OWN_PROBLEM (both right), check, back to the work
async function usedNameBoth(page) {
  await page.click('#nm-open');
  await page.waitForSelector('#nm-bar-title');
  await ownPick(page, 'lin-combine-first');
  await page.click('#nm-next');
  await ownPick(page, 'found-one-step-equation');
  await page.click('#nm-next');
  await page.click('#tree-name .nm-again__btn[data-again="found-one-step-equation"]');
  await page.click('#nm-next');
  await page.click('#nm-check');
  await page.waitForSelector('#nm-results-title');
  await page.click('#nm-back');
}
async function usedChecks(browser) {
  const SK = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]\s*$/, '');
  const ES = (id) => ES_SKILLS[id].name;
  const PDATA = require('../src/problems.js');
  const typeLines = async (page, lines) => { for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); } await page.click('#btn-check'); };
  const xp = (page) => page.evaluate(() => Number((document.getElementById('hud-xp') || {}).textContent || 0));
  const storageOf = (page) => page.evaluate(() => { const o = []; try { for (let i = 0; i < localStorage.length; i++) o.push(localStorage.key(i)); } catch (e) { /* none */ } let ss = 0; try { ss = sessionStorage.length; } catch (e) { /* none */ } return { local: o, session: ss }; });
  // ---- naming offered ("My own problem" 3x + 5x + 4 = 20): the main skill only and the note; naming, then the full set
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = [];
    page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); });
    await ownType(page);
    await ownSolve(page);
    let c = await usedCard(page);
    ok('used: with naming offered, the card lights only the main skill (starred) and says to name the skills first', c.role === 'status' && c.live === 0 && c.maps.length === 1 && c.maps[0].lit.join() === 'lin-combine-first' && c.maps[0].used.length === 0 &&
      c.maps[0].aria === 'Map of Equations and inequalities. ' + SK('lin-combine-first') + ' is lit.' && c.wait.includes('Name the skills to see every skill this problem used.') && c.line === '' && c.regions.length === 0 && c.offer, JSON.stringify(c));
    ok('used: "Show the skills it used" is a labeled button whose description says it ends naming with no naming XP; "Open it on your tree" stays', c.show && c.show.text === 'Show the skills it used' && c.show.desc === 'This ends naming for this problem, with no naming XP.' && c.show.h >= 44 && c.go === 'Open it on your tree', JSON.stringify(c.show));
    ok('used: the card\'s words never name the other used skill before the naming', !c.text.includes(SK('found-one-step-equation')), c.text);
    await usedShot(page, 'used-naming-offered-before-1280-light');
    // the tree: only the main skill is "Just used" while the naming is open
    ok('used: on the tree, only the main skill carries "Just used" (words and an icon) while naming is offered', (await usedTreeTags(page, OWN_USED)).join() === 'lin-combine-first');
    await page.click('#view-tab-practice');
    // name the skills; while the tree is the picker, no "Just used" tag shows
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    await ownPick(page, 'lin-combine-first');
    ok('used: while the tree is the naming\'s picker, no skill carries "Just used"', (await justUsed(page)).length === 0);
    await page.click('#nm-next');
    await ownPick(page, 'found-one-step-equation');
    await page.click('#nm-next');
    await page.click('#tree-name .nm-again__btn[data-again="found-one-step-equation"]');
    await page.click('#nm-next');
    const x0 = await xp(page);
    await page.click('#nm-check');
    await page.waitForSelector('#nm-results-title');
    ok('used: naming still earns its XP as before (+6)', (await xp(page)) - x0 === 6, x0 + ' -> ' + (await xp(page)));
    await page.click('#nm-back');
    c = await usedCard(page);
    ok('used: after "Check my skills" the card lights every skill the problem used: the main one starred and "(main)", the other a diamond', c.line === 'This problem used: ★' + SK('lin-combine-first') + ' (main), ◆' + SK('found-one-step-equation') + '.' &&
      c.btns.map((b) => b.id + ':' + b.main + ':' + b.icon).join() === 'lin-combine-first:true:★,found-one-step-equation:false:◆' && c.wait === '' && !c.show, JSON.stringify(c));
    ok('used: each skill name is a labeled button that opens it on the tree', c.btns[0].label === 'Open ' + SK('lin-combine-first') + ' (main) on your tree' && c.btns[1].label === 'Open ' + SK('found-one-step-equation') + ' on your tree' && c.btns.every((b) => b.h >= 24), JSON.stringify(c.btns));
    ok('used: two regions: the main skill\'s map, and a small map of Ground work with the one-step equation as a diamond; each picture\'s label lists its lit skills', c.maps.length === 2 && c.regions.join() === 'foundations' &&
      c.maps[0].lit.join() === 'lin-combine-first' && c.maps[1].used.join() === 'found-one-step-equation:polygon' && c.maps[1].lit.length === 0 && c.maps.every((m) => m.role === 'img') &&
      c.maps[1].aria === 'Map of ' + require('../src/strings.js').en['branch-foundations'] + '. Lit: ' + SK('found-one-step-equation') + '.' && c.text.includes('Also used in:'), JSON.stringify(c.maps));
    await usedShot(page, 'used-naming-offered-after-1280-light');
    ok('used: a used skill the student named stays green (the "named" color) on its diamond', await usedNamedDiamond(page, 'var(--ok)'));
    ok('used: on the tree, every used skill carries "Just used" after the naming', (await usedTreeTags(page, OWN_USED)).join() === OWN_USED.slice().sort().join());
    await page.click('#view-tab-practice');
    // a skill's button opens it on the tree
    await page.click('#us-line button[data-id="found-one-step-equation"]');
    await page.waitForSelector('#tree-details #te-panel-title');
    ok('used: a used skill\'s button opens it on the tree, its panel focused', (await page.evaluate(() => ({ h: location.hash, f: document.activeElement.id, t: document.getElementById('te-panel-title').textContent }))).h === '#skill-found-one-step-equation' &&
      (await page.evaluate(() => document.activeElement.id)) === 'te-panel-title');
    await page.keyboard.press('Escape');
    await page.click('#view-tab-practice');
    // a new problem: the card and the tags go
    await page.click('#btn-clear');
    c = await usedCard(page);
    ok('used: Clear takes the card away', c.maps.length === 0 && c.line === '' && !c.text, JSON.stringify(c));
    ok('used: and the "Just used" tags with it', (await usedTreeTags(page, OWN_USED)).length === 0);
    const st = await storageOf(page);
    ok('used: nothing is stored (only the teacher-view toggle may be) and nothing is sent', st.local.every((k) => k === 'stepcheck-teacher') && st.session === 0 && sent.length === 0, JSON.stringify(st) + ' ' + sent.join(', '));
    ok('used (naming offered): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- "Show the skills it used": the full set at once, the naming ends with no naming XP, and can't come back for XP
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    // the student starts naming and comes back to the work first: the button still ends it
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    await ownPick(page, 'lin-combine-first');
    await page.click('#nm-back');
    const x0 = await xp(page);
    await page.focus('#us-show');
    await page.keyboard.press('Enter');
    let c = await usedCard(page);
    ok('used: "Show the skills it used" (by keyboard) lights every used skill and moves focus to their line', c.line === 'This problem used: ★' + SK('lin-combine-first') + ' (main), ◆' + SK('found-one-step-equation') + '.' && c.focus === 'us-line' && !c.show && c.wait === '' && c.regions.join() === 'foundations', JSON.stringify(c));
    ok('used: it ends the naming of this problem ("Which skills did you use?" is gone) and gives no XP', !c.offer && !(await page.$('#nm-offer')) && (await xp(page)) === x0, x0 + ' ' + (await xp(page)));
    await page.click('#view-tab-tree');
    ok('used: the naming bar over the tree is closed and the tree is no picker', await page.evaluate(() => document.getElementById('tree-name').hidden && !document.querySelector('#tree-explorer .tree-node[aria-pressed]')));
    ok('used: on the tree every used skill carries "Just used"', (await usedTreeTags(page, OWN_USED)).join() === OWN_USED.slice().sort().join());
    await page.click('#view-tab-practice');
    // Clear and solve it again the same way: still no naming (so no way to name for XP after seeing them), the full set at once
    await page.click('#btn-clear');
    await page.fill('#line-0', OWN_LINES[0]); await page.press('#line-0', 'Enter'); await page.fill('#line-1', OWN_LINES[1]); await page.press('#line-1', 'Enter'); await page.fill('#line-2', OWN_LINES[2]);
    await page.click('#btn-check');
    await page.waitForSelector('#us-line');
    c = await usedCard(page);
    ok('used: solved again after "Show the skills it used": naming is not offered again and the card lights the full set at once', !c.offer && c.btns.length === 2 && !c.show, JSON.stringify(c));
    ok('used: after it, no naming XP for this problem at all', (await xp(page)) === x0, x0 + ' ' + (await xp(page)));
    // a new problem: the card goes, and so do the tags
    await page.click('#tab-linear');
    await page.click('#btn-clear');
    ok('used: a new problem clears the card and the "Just used" tags', (await usedCard(page)).maps.length === 0 && (await usedTreeTags(page, OWN_USED)).length === 0);
    ok('used (show): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- review fixes. Type a problem and its lines and check, whether naming is offered or not.
  const usSolve = async (page, problem, lines) => {
    if (problem) await ownType(page, problem);
    await page.click('#btn-clear');
    await typeLines(page, lines);
    await page.waitForSelector('#tree-strip[data-sig]');
  };
  // (1) a problem that used only its main skill still waits (hiding the note would say no other skill was used); the
  // reveal draws the line with the main skill alone and focus lands on it, never on the page
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await usSolve(page, '2x = 8', ['x = 4']);
    let c = await usedCard(page);
    const main = c.maps.length ? c.maps[0].lit[0] : '';
    ok('used (one skill): the card still waits with the note and the button, as for any problem with naming offered', !!main && !!c.show && c.wait.includes('Name the skills to see every skill this problem used.') && c.line === '' && c.offer, JSON.stringify(c));
    await page.focus('#us-show');
    await page.keyboard.press('Enter');
    c = await usedCard(page);
    ok('used (one skill): "Show the skills it used" draws the line with the main skill alone, and focus lands on it', c.line === 'This problem used: ★' + SK(main) + ' (main).' && c.btns.length === 1 && c.btns[0].main && c.btns[0].id === main &&
      c.focus === 'us-line' && !c.show && c.wait === '' && !c.offer, JSON.stringify(c));
    ok('used: the card\'s title takes focus as a fallback (tabindex="-1"), so a reveal never drops focus to the page', await page.$eval('#tree-strip .tree-strip__title', (e) => e.id === 'tree-strip-title' && e.getAttribute('tabindex') === '-1'));
    ok('used (one skill): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // (2) the card follows the work on the sheet: a later check that flags a line, or work no longer finished, brings back
  // the card as it was before used skills (the main skill alone, no note, no button, only the main skill "Just used")
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    const flagged = async (what) => {
      const c = await usedCard(page);
      ok('used (stale, ' + what + '): the card is as before used skills: the main skill alone, no note, no button, no other map', c.maps.length === 1 && c.maps[0].lit.join() === 'lin-combine-first' && c.maps[0].used.length === 0 &&
        c.wait === '' && !c.show && c.line === '' && c.regions.length === 0 && !c.offer && c.text.includes(SK('lin-combine-first')), JSON.stringify(c));
      ok('used (stale, ' + what + '): only the main skill is "Just used" on the tree', (await usedTreeTags(page, OWN_USED)).join() === 'lin-combine-first');
      await page.click('#view-tab-practice');
    };
    await page.fill('#line-1', '8x = 17');
    await page.click('#btn-check');
    await flagged('a line flagged before the reveal');
    await page.fill('#line-1', OWN_LINES[1]);
    await page.click('#btn-check');
    let c = await usedCard(page);
    ok('used (stale): finished again, the card waits again with the note and the button', !!c.show && c.wait !== '' && c.offer && c.line === '', JSON.stringify(c));
    await page.click('#us-show');
    c = await usedCard(page);
    ok('used (stale): then "Show the skills it used" lights both', c.btns.length === 2, JSON.stringify(c));
    await page.fill('#line-1', '8x = 17');
    await page.click('#btn-check');
    await flagged('a line flagged after the reveal');
    await page.fill('#line-1', OWN_LINES[1]);
    await page.fill('#line-2', '');
    await page.click('#btn-check');
    await flagged('work no longer finished');
    await page.fill('#line-2', OWN_LINES[2]);
    await page.click('#btn-check');
    c = await usedCard(page);
    ok('used (stale): the same work finished again lights both again (the reveal holds)', c.btns.length === 2 && !c.show && !c.offer, JSON.stringify(c));
    ok('used (stale): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // (3) after "Show the skills it used", the same problem typed again with other spacing or with its verb, or a bank
  // problem's own text, offers no naming (so no naming XP); the bank problem after its typed text the same
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    const x0 = await xp(page);
    await page.click('#us-show');
    for (const v of ['3x+5x+4=20', 'Solve 3x + 5x + 4 = 20', 'solve: 3x + 5x + 4 = 20']) {
      await usSolve(page, v, OWN_LINES);
      const c = await usedCard(page);
      ok('used (retyped "' + v + '"): naming is not offered again and the card lights the full set at once', !c.offer && !(await page.$('#nm-offer')) && !c.show && c.btns.length === 2, JSON.stringify(c));
    }
    ok('used (retyped): no naming XP for any of them', (await xp(page)) === x0, x0 + ' ' + (await xp(page)));
    // a bank problem, then its own text typed in "My own problem"
    const q1 = PDATA.problems.find((p) => p.id === 'quad-1');
    await page.click('#tab-quadratic');
    await page.click('.problem-btn[data-id="quad-1"]');
    await usSolve(page, null, q1.solution);
    await page.click('#us-show');
    await usSolve(page, q1.text, q1.solution);
    let c = await usedCard(page);
    ok('used (retyped): a bank problem\'s own text typed after its reveal offers no naming', !c.offer && !c.show && c.btns.length >= 1, JSON.stringify(c));
    // the other way: a bank problem's text typed and revealed, then the bank problem itself
    const l8 = PDATA.problems.find((p) => p.id === 'lin-8');
    await usSolve(page, l8.text, l8.solution);
    ok('used (retyped): lin-8\'s text typed offers naming before its reveal', !!(await usedCard(page)).offer);
    await page.click('#us-show');
    await page.click('#tab-linear');
    await page.click('.problem-btn[data-id="lin-8"]');
    await usSolve(page, null, l8.solution);
    c = await usedCard(page);
    ok('used (retyped): then the bank problem lin-8 itself offers no naming', !c.offer && !c.show && c.btns.length >= 1, JSON.stringify(c));
    ok('used (retyped): still no naming XP', (await xp(page)) === x0, x0 + ' ' + (await xp(page)));
    ok('used (retyped): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // (4) the first card after a finished problem is drawn in a live region that speaks; "Show the skills it used" redraws
  // the card (and the feedback box) with their live regions quiet and moves focus to the line, so it is read once
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    // every change in the two live regions, with the region's aria-live at that moment (rebuilt from the old values)
    await page.evaluate(() => {
      const L = window.__live = { recs: [], init: {} };
      ['tree-strip', 'feedback-body'].forEach((id) => {
        const el = document.getElementById(id);
        L.init[id] = el.getAttribute('aria-live');
        new MutationObserver((ms) => ms.forEach((m) => { if (m.type === 'childList' || m.target === el) L.recs.push({ id, type: m.type, old: m.oldValue }); }))
          .observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-live'], attributeOldValue: true });
      });
      window.__liveTake = () => {
        const out = { strip: [], feedback: [], now: {} };
        const ids = { 'tree-strip': 'strip', 'feedback-body': 'feedback' };
        Object.keys(ids).forEach((id) => {
          const recs = L.recs.filter((r) => r.id === id), cur = document.getElementById(id).getAttribute('aria-live');
          let live = L.init[id];
          recs.forEach((r, i) => {
            if (r.type === 'attributes') { const next = recs.slice(i + 1).find((x) => x.type === 'attributes'); live = next ? next.old : cur; } else out[ids[id]].push(live);
          });
          out.now[ids[id]] = cur; L.init[id] = cur;
        });
        L.recs = [];
        return out;
      };
    });
    const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))));
    await ownSolve(page);
    await frames();
    let L = await page.evaluate(() => window.__liveTake());
    ok('used (announce): the first card after a finished problem is drawn in its live region, which speaks', L.strip.length > 0 && L.strip.every((v) => v !== 'off') && L.now.strip !== 'off', JSON.stringify(L));
    await page.click('#us-show');
    const during = await page.evaluate(() => document.getElementById('tree-strip').getAttribute('aria-live'));
    await frames();
    L = await page.evaluate(() => window.__liveTake());
    ok('used (announce): "Show the skills it used" redraws the card and the feedback box with their live regions quiet, and focus moves to the line (read once)',
      L.strip.length > 0 && L.strip.every((v) => v === 'off') && L.feedback.every((v) => v === 'off') && during === 'off' && (await page.evaluate(() => document.activeElement.id)) === 'us-line', JSON.stringify(L) + ' ' + during);
    ok('used (announce): a moment later both regions speak again', L.now.strip !== 'off' && L.now.feedback === 'polite', JSON.stringify(L.now));
    // the next finished problem's card is read again
    await usSolve(page, '2x = 8', ['x = 4']);
    await frames();
    L = await page.evaluate(() => window.__liveTake());
    ok('used (announce): the next problem\'s first card speaks again', L.strip.length > 0 && L.strip.every((v) => v !== 'off'), JSON.stringify(L));
    ok('used (announce): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // (8) usedSkills.maxRegions (src/tree-config.js) caps the small maps; the line still names every used skill
  for (const n of [0, 1]) {
    const init = '(() => { let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return c; }, set(v) { if (v && v.usedSkills) v.usedSkills.maxRegions = ' + n + '; c = v; } }); })();';
    const { page, ctx, errors } = await newPage(browser, { init });
    await ownType(page);
    await ownSolve(page);
    await page.click('#us-show');
    const c = await usedCard(page);
    ok('used (maxRegions ' + n + '): ' + (n ? 'one small map, of Ground work' : 'no small map and no "Also used in:"') + ', and the line still names every used skill',
      c.btns.map((b) => b.id).join() === OWN_USED.join() && (n === 0 ? c.regions.length === 0 && !c.text.includes('Also used in:') && !(await page.$('#tree-strip .us-map')) : c.regions.join() === 'foundations' && c.text.includes('Also used in:')), JSON.stringify(c));
    ok('used (maxRegions ' + n + '): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // (9) the card is redrawn when only its "This problem used" line comes or goes (the line is part of the card's sig)
  {
    const { page, ctx, errors } = await newPage(browser, {});
    // a one-skill problem: revealed, then a flagged line takes the line away; fixed, the line comes back (the reveal holds)
    await usSolve(page, '2x = 8', ['x = 4']);
    await page.click('#us-show');
    let c = await usedCard(page);
    const main = c.btns.length ? c.btns[0].id : '';
    ok('used (line redraw): the one-skill problem\'s reveal draws the line', !!main && c.line === 'This problem used: ★' + SK(main) + ' (main).', JSON.stringify(c));
    await page.fill('#line-0', 'x = 5');
    await page.click('#btn-check');
    await page.waitForTimeout(150);
    c = await usedCard(page);
    ok('used (line redraw): a flagged line after the reveal takes the line away: the card as before used skills', c.line === '' && c.btns.length === 0 && !c.show && c.wait === '' && c.maps.length === 1 && c.maps[0].lit.join() === main, JSON.stringify(c));
    await page.fill('#line-0', 'x = 4');
    await page.click('#btn-check');
    await page.waitForTimeout(150);
    c = await usedCard(page);
    ok('used (line redraw): fixed, the line comes back (the reveal holds)', c.line === 'This problem used: ★' + SK(main) + ' (main).' && !c.show && !c.offer, JSON.stringify(c));
    // the other way: revealed, a line flagged, then the work cut to the answer alone: the line shows, the reveal holds
    await ownType(page);
    await ownSolve(page);
    await page.click('#us-show');
    await page.fill('#line-1', '8x = 17');
    await page.click('#btn-check');
    await page.waitForTimeout(150);
    c = await usedCard(page);
    ok('used (line redraw): revealed, then a flagged line: no line', c.line === '' && c.maps.length === 1, JSON.stringify(c));
    await page.fill('#line-0', 'x = 2');
    await page.fill('#line-1', '');
    await page.fill('#line-2', '');
    await page.click('#btn-check');
    await page.waitForTimeout(150);
    c = await usedCard(page);
    ok('used (line redraw): the work cut to "x = 2" alone and finished: the line shows (the reveal holds), with no note or button', c.line.startsWith('This problem used: ★' + SK('lin-combine-first') + ' (main)') && c.btns.length >= 1 && c.btns[0].main && !c.show && c.wait === '' && !c.offer, JSON.stringify(c));
    ok('used (line redraw): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // (10) the problem a reveal ends naming for is read by the engine (its kind, verb, the letter it solves for or is
  // evaluated at, its math): other problems with the same math still offer naming, the same problem with a "*" or "·"
  // between a number and a letter does not, and two bank problems never block each other
  {
    const usOpen = async (page, P) => {
      if (!P.bank) { await usSolve(page, P.p, P.lines); return; }
      await page.click('#tab-' + P.bank[0]);
      if (!(await page.$('.problem-btn[data-id="' + P.bank[1] + '"]'))) await page.click('#more-practice');
      await page.click('.problem-btn[data-id="' + P.bank[1] + '"]');
      await usSolve(page, null, P.lines);
    };
    const usOffer = async (first, second, label, want) => {
      const { page, ctx, errors } = await newPage(browser, {});
      await usOpen(page, first);
      let c = await usedCard(page);
      const could = !!c.show && c.offer;
      await page.click('#us-show');
      const x0 = await xp(page);
      await usOpen(page, second);
      c = await usedCard(page);
      ok('used (canon, ' + label + '): ' + (want ? 'naming is offered' : 'naming is not offered and the card shows the full set at once'),
        could && (want ? c.offer && !!c.show && c.line === '' : !c.offer && !c.show && c.btns.length >= 1) && (await xp(page)) === x0, could + ' ' + JSON.stringify(c));
      ok('used (canon, ' + label + '): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    };
    const LIT_X = ['2x = 4 - y', 'x = (4 - y)/2'], LIT_Y = ['y = 4 - 2x'];
    await usOffer({ p: 'Solve for x: 2x + y = 4', lines: LIT_X }, { p: 'Solve for y: 2x + y = 4', lines: LIT_Y }, '"Solve for x:" then "Solve for y:"', true);
    await usOffer({ p: 'Solve 2x + y = 4 for y', lines: LIT_Y }, { p: 'Solve 2x + y = 4 for x', lines: LIT_X }, '"… for y" then "… for x"', true);
    await usOffer({ p: 'Factor 6x + 9', lines: ['3(2x + 3)'] }, { p: 'Simplify 6x + 9', lines: ['6x + 9'] }, '"Factor 6x + 9" then "Simplify 6x + 9"', true);
    const EV = PDATA.problems.find((p) => p.id === 'pool-exp-evaluate-5').solution;
    await usOffer({ bank: ['exponential', 'pool-exp-evaluate-5'], lines: EV }, { bank: ['word', 'pool-exp-evaluate-1'], lines: EV }, 'bank pool-exp-evaluate-5, then the story pool-exp-evaluate-1 with the same numbers', true);
    await usOffer({ p: 'Evaluate 60(1.5)^x for x = 3', lines: EV }, { p: 'Evaluate 60(1.5)^t for t = 3', lines: EV }, 'evaluated for x, then for t', true);
    await usOffer({ p: OWN_PROBLEM, lines: OWN_LINES }, { p: '3*x + 5*x + 4 = 20', lines: OWN_LINES }, '"3*x + 5*x + 4 = 20" is the same problem', false);
    await usOffer({ p: OWN_PROBLEM, lines: OWN_LINES }, { p: '3·x + 5·x + 4 = 20', lines: OWN_LINES }, '"3·x + 5·x + 4 = 20" is the same problem', false);
    await usOffer({ p: '3*x + 5*x + 4 = 20', lines: OWN_LINES }, { p: 'Solve 3x+5x+4=20', lines: OWN_LINES }, '"3*x …" revealed, then "Solve 3x+5x+4=20"', false);
    // a different problem still offers naming, and naming it earns XP
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await usSolve(page, OWN_PROBLEM, OWN_LINES);
      await page.click('#us-show');
      await usSolve(page, '3x + 5x + 4 = 28', ['8x + 4 = 28', '8x = 24', 'x = 3']);
      ok('used (canon): a different problem (3x + 5x + 4 = 28) still offers naming', (await usedCard(page)).offer);
      const x0 = await xp(page);
      await usedNameBoth(page);
      ok('used (canon): and naming it earns XP', (await xp(page)) > x0, x0 + ' ' + (await xp(page)));
      ok('used (canon, different): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  // (11) the skills the student named stay on the card ("★ You named" and the named color) when the same work is
  // checked again, or flagged and fixed; a different problem's card has none
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    await usedNameBoth(page);
    const named = () => page.evaluate(() => ({ row: (document.getElementById('tree-strip-named') || {}).textContent || '', dots: Array.from(document.querySelectorAll('#tree-strip .is-named')).map((d) => d.dataset.id).sort().join() }));
    const n0 = await named();
    ok('used (named kept): after naming, the card has the "You named" row and the named color', n0.row.includes(SK('found-one-step-equation')) && n0.dots.includes('found-one-step-equation'), JSON.stringify(n0));
    await page.click('#btn-check');
    await page.waitForTimeout(150);
    let n = await named();
    ok('used (named kept): checked again unchanged, the row and the named color stay', n.row === n0.row && n.dots === n0.dots, JSON.stringify(n));
    await page.fill('#line-1', '8x = 17');
    await page.click('#btn-check');
    await page.waitForTimeout(150);
    await page.fill('#line-1', OWN_LINES[1]);
    await page.click('#btn-check');
    await page.waitForTimeout(150);
    n = await named();
    ok('used (named kept): flagged and fixed, the row and the named color stay', n.row === n0.row && n.dots === n0.dots, JSON.stringify(n));
    await usSolve(page, '2x = 8', ['x = 4']);
    n = await named();
    ok('used (named kept): a different problem\'s card has no "You named" row', n.row === '' && n.dots === '', JSON.stringify(n));
    ok('used (named kept): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // (12) the same problem is read by the engine (src/steps.js sameProblem): after "Show the skills it used", the same
  // problem typed again another way (a system with "," or ";", a bank word problem's target typed in and the other way
  // around, redundant parentheses, 20.0, x = +4, x*x, "Subtract A from B", swapped sides, terms in another order)
  // offers no naming and no naming XP; a different problem the old text key took for it (mean and mode of one list,
  // a "*" dropped after a denominator, another f with the same g, a step already done) still offers naming
  {
    const SYS = PDATA.problems.find((p) => p.id === 'sys-1').solution, W1 = PDATA.problems.find((p) => p.id === 'word-1');
    const usOpen = async (page, P) => {
      if (!P.bank) { await usSolve(page, P.p, P.lines); return; }
      await page.click('#tab-' + P.bank[0]);
      if (!(await page.$('.problem-btn[data-id="' + P.bank[1] + '"]'))) await page.click('#more-practice');
      await page.click('.problem-btn[data-id="' + P.bank[1] + '"]');
      await usSolve(page, null, P.lines);
    };
    const usPair = async (first, second, label, want) => {
      const { page, ctx, errors } = await newPage(browser, {});
      await usOpen(page, first);
      let c = await usedCard(page);
      const could = !!c.show && c.offer;
      await page.click('#us-show');
      const x0 = await xp(page);
      await usOpen(page, second);
      c = await usedCard(page);
      ok('used (same problem, ' + label + '): ' + (want ? 'naming is offered' : 'naming is not offered, no naming XP, and the card shows the full set at once'),
        could && (want ? c.offer && !!c.show && c.line === '' : !c.offer && !(await page.$('#nm-offer')) && !c.show && c.btns.length >= 1) && (await xp(page)) === x0, could + ' ' + JSON.stringify(c));
      ok('used (same problem, ' + label + '): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    };
    const SYS_P = 'Solve the system: y = 2x + 1 and x + y = 7', QL = ['(x - 2)(x - 3) = 0', 'x = 2 or x = 3'];
    // bypasses of the old text key: each one the same problem
    await usPair({ p: SYS_P, lines: SYS }, { p: 'y = 2x + 1, x + y = 7', lines: SYS }, 'a system typed with ","', false);
    await usPair({ p: SYS_P, lines: SYS }, { p: 'y = 2x + 1; x + y = 7', lines: SYS }, 'a system typed with ";"', false);
    await usPair({ p: 'x + y = 7; y = 2x + 1', lines: SYS }, { p: SYS_P, lines: SYS }, 'a system with its equations in the other order', false);
    await usPair({ bank: ['word', 'word-1'], lines: W1.solution }, { p: W1.target, lines: W1.solution }, 'the bank word problem word-1, then its target "25 + 8w = 89" typed', false);
    await usPair({ p: W1.target, lines: W1.solution }, { bank: ['word', 'word-1'], lines: W1.solution }, '"25 + 8w = 89" typed, then the bank word problem word-1', false);
    await usPair({ p: OWN_PROBLEM, lines: OWN_LINES }, { p: '(3x + 5x + 4) = 20', lines: OWN_LINES }, 'redundant parentheses', false);
    await usPair({ p: OWN_PROBLEM, lines: OWN_LINES }, { p: '3x + 5x + 4 = 20.0', lines: OWN_LINES }, '"20.0" for "20"', false);
    await usPair({ p: OWN_PROBLEM, lines: OWN_LINES }, { p: '20 = 3x + 5x + 4', lines: OWN_LINES }, 'the sides swapped', false);
    await usPair({ p: OWN_PROBLEM, lines: OWN_LINES }, { p: '5x + 4 + 3x = 20', lines: OWN_LINES }, 'the terms in another order', false);
    await usPair({ p: 'Evaluate 3x + 2 for x = 4', lines: ['3(4) + 2', '12 + 2', '14'] }, { p: 'Evaluate 3x + 2 for x = +4', lines: ['3(4) + 2', '12 + 2', '14'] }, '"x = +4" for "x = 4"', false);
    await usPair({ p: 'x^2 - 5x + 6 = 0', lines: QL }, { p: 'x*x - 5x + 6 = 0', lines: QL }, '"x*x" for "x^2"', false);
    await usPair({ p: 'Subtract 2x + 1 from 5x + 3', lines: ['5x + 3 - 2x - 1', '3x + 2'] }, { p: '5x + 3 − (2x + 1)', lines: ['5x + 3 - 2x - 1', '3x + 2'] }, '"Subtract A from B", then B − (A)', false);
    // collisions of the old text key: each one a different problem
    const DOT = 'Make a dot plot of 3, 6, 7, 3, 3, 2, 3, 6. Find the ';
    await usPair({ p: DOT + 'mode.', lines: ['mode = 3'] }, { p: DOT + 'mean.', lines: ['33/8', 'mean = 4.125'] }, 'the mode, then the mean of the same list', true);
    await usPair({ p: 'Evaluate x/2*(x + 4) for x = 2', lines: ['(2/2)(2 + 4)', '1(6)', '6'] }, { p: 'Evaluate x/2(x + 4) for x = 2', lines: ['2/(2(2 + 4))', '2/12', '1/6'] }, '"x/2*(x + 4)", then "x/2(x + 4)" (x over 2(x + 4)) for x = 2', true);
    const CMP = ' and g(x) = f(x) + 9. How does the graph of g compare to the graph of f?';
    await usPair({ p: 'f(x) = x^2' + CMP, lines: ['up 9'] }, { p: 'f(x) = 2x' + CMP, lines: ['up 9'] }, 'another f with the same g', true);
    await usPair({ p: OWN_PROBLEM, lines: OWN_LINES }, { p: '8x + 4 = 20', lines: ['8x = 16', 'x = 2'] }, '"8x + 4 = 20" (a step already done) after 3x + 5x + 4 = 20', true);
    // the page carries src/steps.js sameProblem, and the reveal keeps readings only (memory, nothing stored)
    {
      const { page, ctx, errors } = await newPage(browser, {});
      const r = await page.evaluate(() => { try { const N = window.StepCheckSteps, R = N.readProblem; return { sys: N.sameProblem(R('y = 2x + 1 and x + y = 7'), R('y = 2x + 1, x + y = 7')), star: N.sameProblem(R('Simplify x/2*(x+1)'), R('Simplify x/2(x+1)')) }; } catch (e) { return { err: String(e) }; } });
      ok('used (same problem): the page\'s sameProblem reads "," and "and" as one system and x/2*(x+1), x/2(x+1) as two expressions', r.sys === true && r.star === false, JSON.stringify(r));
      ok('used (same problem): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  // (13) the named marks follow the finished work: after naming, the same problem with other lines ("x = 2" alone)
  // has no "Named on your own" row or named color, and the same lines back (in place, or after Clear) bring them back,
  // so the naming box ("Match 3 …") and the card agree; a flagged check shows none
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    await usedNameBoth(page);
    const named = () => page.evaluate(() => ({ row: (document.getElementById('tree-strip-named') || {}).textContent || '', dots: Array.from(document.querySelectorAll('#tree-strip .is-named')).map((d) => d.dataset.id).sort().join(), counts: (document.querySelector('#nm-offer .nm-offer__counts') || {}).textContent || '' }));
    const recheck = async () => { await page.click('#btn-check'); await page.waitForTimeout(150); };
    const n0 = await named();
    ok('used (named follow): after naming, the row and the named color show, and the naming box has the counts', n0.row.includes(SK('found-one-step-equation')) && n0.row.includes(SK('lin-combine-first')) && n0.dots.includes('found-one-step-equation') && n0.counts.includes('3'), JSON.stringify(n0));
    await page.fill('#line-0', 'x = 2');
    await page.fill('#line-1', '');
    await page.fill('#line-2', '');
    await recheck();
    let n = await named();
    ok('used (named follow): the lines changed in place to "x = 2" alone: no "Named on your own" row and no named color', n.row === '' && n.dots === '' && !n.row.includes(SK('found-one-step-equation')), JSON.stringify(n));
    await page.fill('#line-0', OWN_LINES[0]);
    await page.fill('#line-1', OWN_LINES[1]);
    await page.fill('#line-2', OWN_LINES[2]);
    await recheck();
    n = await named();
    ok('used (named follow): the named lines back in place: the row and the named color are back', n.row === n0.row && n.dots === n0.dots, JSON.stringify(n));
    await page.fill('#line-1', '8x = 17');
    await recheck();
    n = await named();
    ok('used (named follow): a flagged check shows no named row', n.row === '' && n.dots === '', JSON.stringify(n));
    await page.click('#btn-clear');
    await typeLines(page, OWN_LINES);
    await page.waitForTimeout(150);
    n = await named();
    ok('used (named follow): after Clear, the same lines again: the naming box\'s counts and the card\'s named row agree', n.counts === n0.counts && n.counts.includes('3') && n.row === n0.row && n.dots === n0.dots, JSON.stringify(n));
    await page.click('#btn-clear');
    await typeLines(page, ['8x = 16', 'x = 2']);
    await page.waitForTimeout(150);
    n = await named();
    ok('used (named follow): after Clear, other lines for the same problem: no named row and no counts', n.row === '' && n.dots === '' && n.counts === '', JSON.stringify(n));
    // the card shows every skill then (the problem was named), and the box agrees: naming these lines is practice
    const other = await page.evaluate(() => ({ again: (document.querySelector('#nm-offer .nm-offer__again') || {}).textContent || '', btn: (document.getElementById('nm-open') || {}).textContent || '', line: (document.getElementById('us-line') || {}).textContent || '' }));
    ok('used (named follow): other lines for a problem already named: the card lists every skill and the box says naming them is just for practice',
      other.line.includes(SK('found-one-step-equation')) && other.again === 'You named the skills of this problem before. Naming these lines is just for practice.' && other.btn === 'Name the skills', JSON.stringify(other));
    ok('used (named follow): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // (14) the naming box and the card agree after another problem's naming: name 3x + 5x + 4 = 20, open the naming of
  // 2x + 3 = 7 (it replaces the naming in progress), then the first work again: the card's "Named on your own" row and
  // the box's counts with "See your skills" (its results, no naming XP again), never a fresh "Name the skills"
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = [];
    page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); });
    await ownType(page);
    await ownSolve(page);
    await usedNameBoth(page);
    const box = () => page.evaluate(() => ({ counts: (document.querySelector('#nm-offer .nm-offer__counts') || {}).textContent || '', btn: (document.getElementById('nm-open') || {}).textContent || '',
      row: (document.getElementById('tree-strip-named') || {}).textContent || '', dots: Array.from(document.querySelectorAll('#tree-strip .is-named')).map((d) => d.dataset.id).sort().join() }));
    const b0 = await box();
    ok('used (box agrees): after naming, the box has the counts and "See your skills", the card the named row', b0.counts.startsWith('Match 3') && b0.btn === 'See your skills' && b0.row.includes(SK('lin-combine-first')), JSON.stringify(b0));
    await usSolve(page, '2x + 3 = 7', ['2x = 4', 'x = 2']);
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    await page.click('#view-tab-practice');
    await usSolve(page, OWN_PROBLEM, OWN_LINES);
    let b = await box();
    await page.click('#view-tab-tree');   // the XP after the solve (a solve again earns its own XP, as before), on the tree tab's HUD
    const x0 = await xp(page);
    await page.click('#view-tab-practice');
    ok('used (box agrees): the named work again after another problem\'s naming: the card\'s named row and the box\'s counts and "See your skills"',
      b.row === b0.row && b.dots === b0.dots && b.counts === b0.counts && b.btn === 'See your skills' && !(await page.$('#nm-offer .nm-offer__again')), JSON.stringify(b));
    await page.click('#nm-open');
    await page.waitForSelector('#nm-results-title');
    const res = await page.evaluate(() => ({ f: document.activeElement.id, m: document.querySelector('#tree-name .nm-counts').dataset.m, check: !!document.getElementById('nm-check') }));
    ok('used (box agrees): "See your skills" shows that naming\'s results (focus on them), with no naming to do again', res.f === 'nm-results-title' && res.m === '3' && !res.check, JSON.stringify(res));
    await page.click('#nm-back');
    ok('used (box agrees): "See your skills" and back earn no naming XP again', (await xp(page)) === x0, x0 + ' -> ' + (await xp(page)));
    // the other problem's naming, left open, is still there to finish (its own box)
    await usSolve(page, '2x + 3 = 7', ['2x = 4', 'x = 2']);
    b = await box();
    ok('used (box agrees): the other problem\'s box offers its own naming again', b.counts === '' && /Name the skills|Keep naming/.test(b.btn), JSON.stringify(b));
    const st = await storageOf(page);
    ok('used (box agrees): nothing is stored (only the teacher-view toggle may be) and nothing is sent', st.local.every((k) => k === 'stepcheck-teacher') && st.session === 0 && sent.length === 0, JSON.stringify(st) + ' ' + sent.join(', '));
    ok('used (box agrees): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- naming not offered: a bank meaning question lights its skill at once with no note; a bank problem named
  // before lights every used skill at once when it is solved again; the progress record is the same with the display off
  {
    const { page, ctx, errors } = await newPage(browser, {});
    // quad-1 from the bank: x² + 5x + 6 = 0 by factoring uses a one-step equation (Ground work) too
    const q1 = PDATA.problems.find((p) => p.id === 'quad-1');
    await page.click('#tab-quadratic');
    await page.click('.problem-btn[data-id="quad-1"]');
    await page.click('#btn-clear');
    await typeLines(page, q1.solution);
    let c = await usedCard(page);
    ok('used: a bank problem with naming offered waits too (main skill only, the note)', c.maps.length === 1 && c.maps[0].lit.join() === 'quad-factor-solve' && !!c.show && c.offer, JSON.stringify(c));
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    while (await page.$('#nm-unsure')) await page.click('#nm-unsure');
    await page.click('#nm-check');
    await page.waitForSelector('#nm-results-title');
    await page.click('#nm-back');
    await page.click('#btn-clear');
    await typeLines(page, q1.solution);
    c = await usedCard(page);
    ok('used: a bank problem the student already named lights every skill it used at once (no note, no button)', c.btns.map((b) => b.id).join() === 'quad-factor-solve,found-one-step-equation' && !c.show && c.wait === '' && c.regions.join() === 'foundations', JSON.stringify(c));
    await usedShot(page, 'used-named-before-1280-light');
    ok('used (bank): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- the progress record after a solve is the same with the new display and without it (usedSkills.light: false).
  // Both under credit 'all' (step K made 'used' the default: "Show the skills it used" then sends the step skills'
  // credit, which section 4u checks), so this still shows the display alone changes no credit.
  {
    const ALL = '(() => { let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return c; }, set(v) { if (v && v.progress) v.progress.done.credit = "all"; c = v; } }); })();';
    const OFF = '(() => { let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return c; }, set(v) { if (v && v.usedSkills) v.usedSkills.light = false; if (v && v.progress) v.progress.done.credit = "all"; c = v; } }); })();';
    const record = async (init) => {
      const P = await newPage(browser, init ? { init } : {});
      await ownType(P.page);
      await ownSolve(P.page);
      const card = await usedCard(P.page);
      if (await P.page.$('#us-show')) await P.page.click('#us-show');
      const after = await usedCard(P.page);
      await P.page.click('#ho-show');
      const out = await P.page.evaluate(() => ({ card: document.getElementById('ho-card').textContent, xp: (document.getElementById('hud-xp') || {}).textContent }));
      await P.page.click('#view-tab-tree');
      for (const id of OWN_USED) { await treeShow(P.page, id); out[id] = await P.page.$eval('#tree-explorer .tree-node[data-id="' + id + '"]', (b) => b.dataset.status); }
      out.save = await P.page.$eval('#save-code', (e) => e.textContent);
      out.errors = P.errors.length;
      await P.ctx.close();
      return { out, card, after };
    };
    const on = await record(ALL), off = await record(OFF);
    ok('used: with the display off (usedSkills.light: false) the card is as before: the main skill alone, no note, no button', off.card.maps.length === 1 && !off.card.show && off.after.line === '' && off.after.regions.length === 0 && on.after.btns.length === 2, JSON.stringify(off.card));
    ok('used: the progress record after the solve is the same with the new display and without it (the teacher card, XP, each used skill\'s status, the save code)',
      JSON.stringify(on.out) === JSON.stringify(off.out) && on.out['found-one-step-equation'] && on.out.errors === 0, JSON.stringify(on.out) + ' vs ' + JSON.stringify(off.out));
  }
  // ---- Spanish, 320 px, dark, forced colors, reduced motion: the card after "Show the skills it used"
  for (const mode of [{ name: 'es', query: '?lang=es' }, { name: '320', viewport: { width: 320, height: 800 } }, { name: '390-dark', viewport: { width: 390, height: 844 }, dark: true }, { name: 'forced', forced: true, reduced: true }, { name: '1280-dark', dark: true }]) {
    const { page, ctx, errors } = await newPage(browser, mode);
    if (mode.name === 'es') {
      await page.click('#tab-custom');
      await page.fill('#custom-problem', OWN_PROBLEM);
      await useTyped(page);
    } else await ownType(page);
    await ownSolve(page);
    let c = await usedCard(page);
    if (mode.name === 'es') {
      ok('used (es): the note and the button in Spanish', c.wait.includes('Nombra las habilidades para ver todas las que usó este problema.') && c.show.text === 'Mostrar las habilidades que usó' && c.show.desc === 'Así terminas de nombrar en este problema, sin XP por nombrar.', JSON.stringify(c));
    }
    if (mode.name === '390-dark') await usedShot(page, 'used-naming-offered-before-390-dark');
    if (mode.name === '1280-dark') await usedShot(page, 'used-naming-offered-before-1280-dark');
    await page.click('#us-show');
    c = await usedCard(page);
    if (mode.name === 'es') {
      ok('used (es): the line, the labels and the tree tag in Spanish', c.line === 'Este problema usó: ★' + ES('lin-combine-first') + ' (principal), ◆' + ES('found-one-step-equation') + '.' && c.btns[1].label === 'Abrir ' + ES('found-one-step-equation') + ' en tu árbol' &&
        c.maps[1].aria === 'Mapa de ' + (require('../src/strings.js').es['branch-foundations']) + '. Habilidades iluminadas: ' + ES('found-one-step-equation') + '.' && c.text.includes('También se usó en:'), JSON.stringify(c));
      await treeShow(page, 'found-one-step-equation');
      ok('used (es): "Recién usada" on the tree', (await page.$eval('#tree-explorer .tree-node[data-id="found-one-step-equation"] .tree-node__justused', (e) => e.textContent)) === '◆ Recién usada');
    } else {
      ok('used (' + mode.name + '): the card fits with no page scroll sideways, every used skill named', c.btns.length === 2 && c.right <= c.w + 1 && c.sw <= c.w + 1, JSON.stringify({ right: c.right, w: c.w, sw: c.sw }));
    }
    if (mode.name === 'forced') {
      // against reference elements of the system colors, so the check fails when the forced-colors rules go
      const want = { canvasText: await usColorOf(page, 'CanvasText'), buttonText: await usColorOf(page, 'ButtonText') };
      const look = await page.evaluate(() => { const d = document.querySelector('#tree-strip .is-used'), b = document.querySelector('#us-line .us-skill'); return { fill: getComputedStyle(d).fill, border: getComputedStyle(b).borderTopStyle + ' ' + getComputedStyle(b).borderTopWidth, borderColor: getComputedStyle(b).borderTopColor, icon: b.querySelector('[aria-hidden]').textContent }; });
      ok('used (forced colors): the diamonds take CanvasText, the buttons keep a ButtonText border and their icons', look.fill === want.canvasText && look.borderColor === want.buttonText && look.border.startsWith('solid') && look.icon === '★', JSON.stringify([look, want]));
      await treeShow(page, 'lin-combine-first');
      const tag = await page.evaluate(() => { const b = document.querySelector('#tree-explorer .tree-node[data-id="lin-combine-first"]'); return { tag: b.querySelector('.tree-node__justused').textContent, outline: getComputedStyle(b).outlineStyle }; });
      ok('used (forced colors): "Just used" on the tree is words and an icon with an outline', tag.tag === '◆ Just used' && tag.outline === 'dashed', JSON.stringify(tag));
    }
    if (mode.name === '390-dark') await usedShot(page, 'used-two-regions-390-dark');
    if (mode.name === '1280-dark') await usedShot(page, 'used-two-regions-1280-dark');
    if (mode.name === '320') await usedShot(page, 'used-two-regions-320-light');
    ok('used (' + mode.name + '): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- forced colors: a used skill the student named keeps the "named" system color (Highlight) on its diamond
  {
    const { page, ctx, errors } = await newPage(browser, { forced: true });
    await ownType(page);
    await ownSolve(page);
    await usedNameBoth(page);
    ok('used (forced colors): a used skill the student named keeps the "named" color (Highlight) on its diamond', await usedNamedDiamond(page, 'Highlight'));
    ok('used (forced colors, named): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- keyboard only: Tab to "Show the skills it used", Enter, then Tab through the skills and open one with Enter
  {
    const { page, ctx, errors } = await newPage(browser, { viewport: { width: 390, height: 844 } });
    await ownType(page);
    await ownSolve(page);
    await usedShot(page, 'used-naming-offered-before-390-light');
    await page.focus('#btn-check');
    let seen = [];
    for (let i = 0; i < 60 && (await page.evaluate(() => document.activeElement.id)) !== 'us-show'; i++) { await tabKey(page); seen.push(await page.evaluate(() => document.activeElement.id || document.activeElement.className)); }
    ok('used (keyboard): Tab reaches "Show the skills it used"', (await page.evaluate(() => document.activeElement.id)) === 'us-show', seen.join(' '));
    await page.keyboard.press('Enter');
    ok('used (keyboard): Enter shows the skills, focus on their line', (await page.evaluate(() => document.activeElement.id)) === 'us-line');
    await usedShot(page, 'used-two-regions-390-light');
    await tabKey(page);
    await tabKey(page);
    const f = await page.evaluate(() => document.activeElement.dataset.id);
    await page.keyboard.press('Enter');
    await page.waitForSelector('#tree-details #te-panel-title');
    ok('used (keyboard): Tab moves through the skill buttons and Enter opens one on the tree', f === 'found-one-step-equation' && (await page.evaluate(() => location.hash)) === '#skill-found-one-step-equation', f);
    ok('used (keyboard): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- 1280 light: the two-region card after "Show the skills it used" (a screenshot only)
  if (USED_SHOTS) {
    const { page, ctx } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    await page.click('#us-show');
    await usedShot(page, 'used-two-regions-1280-light');
    await ctx.close();
  }
}

// ------------------------------------------------ 4u. The skills a problem used count toward finishing them (step K)
// progress.done.credit 'used' (the default): a finished problem counts for its own skills and the skills of the steps the
// checker was sure of on the student's own lines. While "Which skills did you use?" is offered and not done, the step
// skills' credit waits, so nothing on the page differs from credit 'all' (the tree, every count and status, the tutor
// view, the teacher card, the save code, the XP, every word and label); it lands when the skills are named, shown, or the
// student moves on. Credit 'all' gives the old record. E2E_ONLY=usedcredit runs these checks alone.
async function usedCreditChecks(browser) {
  const STEP = 'found-one-step-equation';   // 3x + 5x + 4 = 20 lists lin-combine-first; its last step is a one-step equation
  const ALL = '(() => { let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return c; }, set(v) { if (v && v.progress) v.progress.done.credit = "all"; c = v; } }); })();';
  const typeLines = async (page, lines) => { for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); } await page.click('#btn-check'); };
  const solveTyped = async (page, problem, lines) => { await ownType(page, problem); await page.click('#btn-clear'); await typeLines(page, lines || OWN_LINES); await page.waitForSelector('#tree-strip[data-sig]'); };
  const watch = (page) => { const sent = []; page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); }); return sent; };
  const storageOf = (page) => page.evaluate(() => { const o = []; try { for (let i = 0; i < localStorage.length; i++) o.push(localStorage.key(i)); } catch (e) { /* none */ } let ss = 0; try { ss = sessionStorage.length; } catch (e) { /* none */ } return { local: o, session: ss }; });
  // the step skill's panel on the tree with the tutor view on (English only; the skill is locked, so its own panel shows
  // no count): "Solved with no help: n of 3, step explained / no step explained yet"; back on the tab that was open
  const panel = async (page) => {
    const onPractice = await page.evaluate(() => document.getElementById('view-tree').hidden);
    if (onPractice) await page.click('#view-tab-tree');
    const tut = await page.isChecked('#tree-tutor');
    if (!tut) await page.check('#tree-tutor');
    await treeOpen(page, STEP);
    await page.waitForSelector('#tree-details .tree-tutor-box');
    const t = await text(page, '#tree-details');
    await page.keyboard.press('Escape');
    if (!tut) await page.uncheck('#tree-tutor');
    if (onPractice) await page.click('#view-tab-practice');
    return t;
  };
  const countOf = (t) => { const m = /Solved with no help\s*(\d+) of 3/.exec(t); return m ? Number(m[1]) : -1; };
  // everything the page can show about progress: the Practice tab's words, every label and live region, the teacher
  // card, every skill's status, the tree tab's words (XP, save code, streak), the tutor view, the step skill's panel
  const snap = async (page) => {
    const out = {};
    out.practice = await page.evaluate(() => document.getElementById('view-practice').innerText);
    out.labels = await page.evaluate(() => Array.from(document.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label')).join('|'));
    out.live = await page.evaluate(() => Array.from(document.querySelectorAll('[aria-live], [role="status"], [role="alert"]')).map((e) => e.textContent).join('|'));
    if (await page.$('#ho-show')) { await page.click('#ho-show'); out.ho = await text(page, '#ho-card'); await page.click('#ho-show'); }
    out.status = await treeAllStatus(page);
    await page.click('#view-tab-tree');
    out.tree = await page.evaluate(() => document.getElementById('view-tree').innerText);
    await page.check('#tree-tutor');
    out.tutor = await text(page, '#tree-tutor-summary');
    out.panel = await panel(page);
    await page.uncheck('#tree-tutor');
    await treeOpen(page, STEP);
    out.own = await text(page, '#tree-details');   // the step skill's own panel, as the student sees it
    await page.keyboard.press('Escape');
    await page.click('#view-tab-practice');
    return out;
  };
  const diff = (a, b) => Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => k + ': ' + JSON.stringify(a[k]).slice(0, 300) + ' vs ' + JSON.stringify(b[k]).slice(0, 300)).join(' || ');
  // ---- naming offered: credit 'used' and credit 'all' side by side, in English and Spanish
  for (const lang of ['en', 'es']) {
    const q = lang === 'es' ? '?lang=es' : '';
    const U = await newPage(browser, { query: q }), A = await newPage(browser, { query: q, init: ALL });
    const sentU = watch(U.page), sentA = watch(A.page);
    for (const P of [U, A]) {
      await P.page.click('#tab-custom');
      await P.page.fill('#custom-problem', OWN_PROBLEM);
      await useTyped(P.page);
      await ownSolve(P.page);
    }
    let su = await snap(U.page), sa = await snap(A.page);
    ok('used credit (' + lang + '): while naming is offered, nothing on the page differs from credit "all" (every word, label and live region, the teacher card, every skill\'s status, XP, save code, tutor view, the step skill\'s panel)',
      diff(su, sa) === '' && countOf(su.panel) === 0 && !!(await U.page.$('#nm-open')) && Object.keys(su.status).length === 141, diff(su, sa) || su.panel.slice(0, 200));
    // the step explained in the student's own words while naming waits: still nothing differs
    for (const P of [U, A]) { await P.page.fill('#explain-text', lang === 'es' ? 'junté los términos con x' : 'I put the x terms together'); await P.page.click('[data-fk="explain-done"]'); }
    su = await snap(U.page); sa = await snap(A.page);
    ok('used credit (' + lang + '): a step explained while naming waits: still nothing differs', diff(su, sa) === '', diff(su, sa));
    // the naming open on the tree (the picker), one skill picked: nothing differs either
    for (const P of [U, A]) { await P.page.click('#nm-open'); await P.page.waitForSelector('#nm-bar-title'); await ownPick(P.page, 'lin-combine-first'); }
    const pick = (page) => page.evaluate(() => ({ tree: document.getElementById('view-tree').innerText, labels: Array.from(document.querySelectorAll('#view-tree [aria-label]')).map((e) => e.getAttribute('aria-label')).join('|'), st: Array.from(document.querySelectorAll('#tree-explorer .tree-node')).map((b) => b.dataset.id + ':' + b.dataset.status).join() }));
    const pu = await pick(U.page), pa = await pick(A.page);
    ok('used credit (' + lang + '): with the tree as the naming\'s picker, nothing differs (words, labels, statuses)', JSON.stringify(pu) === JSON.stringify(pa), JSON.stringify(pu).slice(0, 300));
    for (const P of [U, A]) { await P.page.click('#nm-back'); await P.page.waitForSelector('#us-show'); await P.page.click('#us-show'); }
    // "Show the skills it used": the credit lands with 'used'; 'all' gives the old record
    const pU = await panel(U.page), pA = await panel(A.page);
    const explained = /step explained(?! yet)/;
    ok('used credit (' + lang + '): "Show the skills it used" sends the step skill\'s credit: 1 solved on its own, the explanation counted', countOf(pU) === 1 && explained.test(pU), pU.slice(0, 300));
    ok('used credit (' + lang + '): with credit "all" the step skill gets nothing (the old record)', countOf(pA) === 0 && !explained.test(pA), pA.slice(0, 300));
    if (lang === 'en') {
      await U.page.click('#ho-show');
      const row = await U.page.evaluate((id) => (document.querySelector('#ho-card li[data-skill="' + id + '"]') || {}).textContent || '', STEP);
      await A.page.click('#ho-show');
      const rowA = await A.page.evaluate((id) => (document.querySelector('#ho-card li[data-skill="' + id + '"]') || {}).textContent || '', STEP);
      ok('used credit: the teacher card has the step skill\'s row (alone 1) with credit "used", none with "all"', /alone 1/.test(row) && rowA === '', row + ' | ' + rowA);
      ok('used credit: the XP is the same either way (no skill done yet)', (await U.page.$eval('#hud-xp', (e) => e.textContent)) === (await A.page.$eval('#hud-xp', (e) => e.textContent)));
    }
    for (const [P, sent, name] of [[U, sentU, 'used'], [A, sentA, 'all']]) {
      const st = await storageOf(P.page);
      ok('used credit (' + lang + ', ' + name + '): nothing stored (only the teacher-view toggle may be) and nothing sent', st.local.every((k) => k === 'stepcheck-teacher') && st.session === 0 && sent.length === 0, JSON.stringify(st) + ' ' + sent.join(', '));
      ok('used credit (' + lang + ', ' + name + '): no page errors', P.errors.length === 0, P.errors.join(' | '));
      await P.ctx.close();
    }
  }
  // ---- named: "Check my skills" sends the credit
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    ok('used credit (named): before the naming, the step skill has nothing', countOf(await panel(page)) === 0);
    await usedNameBoth(page);
    ok('used credit (named): after "Check my skills", the step skill counts the solve', countOf(await panel(page)) === 1);
    ok('used credit (named): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- moving on: the credit lands when the student goes to another problem, and that problem's naming ends
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = watch(page);
    await ownType(page);
    await ownSolve(page);
    await page.click('#tab-linear');   // another problem
    ok('used credit (moved on): another problem sends the step skill\'s credit', countOf(await panel(page)) === 1);
    await solveTyped(page, OWN_PROBLEM, OWN_LINES);
    const c = await usedCard(page);
    ok('used credit (moved on): back to the problem, naming is not offered again (its skills are on the tree now) and the card shows every used skill', !c.offer && !c.show && c.btns.map((b) => b.id).join() === 'lin-combine-first,' + STEP, JSON.stringify(c));
    ok('used credit (moved on): the same problem solved again counts once', countOf(await panel(page)) === 1);
    // a problem whose naming is not offered (the same problem typed another way after its skills were shown): at once
    await solveTyped(page, '5x + 3x + 4 = 20', OWN_LINES);
    ok('used credit (no naming offered): the step skill counts at once', !(await page.$('#nm-open')) && countOf(await panel(page)) === 2);
    const st = await storageOf(page);
    ok('used credit (moved on): nothing stored and nothing sent', st.local.every((k) => k === 'stepcheck-teacher') && st.session === 0 && sent.length === 0, JSON.stringify(st) + ' ' + sent.join(', '));
    ok('used credit (moved on): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- a naming opened and left: it stays there to finish (Part B), so the credit waits for it
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await ownSolve(page);
    await page.click('#nm-open');
    await page.waitForSelector('#nm-bar-title');
    await ownPick(page, 'lin-combine-first');
    await page.click('#nm-back');
    await page.click('#tab-linear');
    ok('used credit (naming left open): moving on keeps the credit waiting for the naming', countOf(await panel(page)) === 0);
    await solveTyped(page, OWN_PROBLEM, OWN_LINES);
    ok('used credit (naming left open): back to the problem, its naming is there to finish', /Keep naming|Name the skills/.test(await text(page, '#nm-open')));
    await page.click('#us-show');
    ok('used credit (naming left open): "Show the skills it used" then sends it', countOf(await panel(page)) === 1);
    ok('used credit (naming left open): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- help: a solve with a hint counts for none of the skills (the step skill gets no solve on its own)
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await ownType(page);
    await typeLines(page, ['8x + 4 = 20', '8x = 17']);
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('#feedback-body .coach');
    await page.click('[data-fk="still-stuck"]');
    await page.waitForSelector('[data-fk="hint-2"]');
    await page.fill('#line-1', '8x = 16');
    await page.click('#btn-add');
    await page.fill('#line-2', 'x = 2');
    await page.click('#btn-check');
    await page.waitForSelector('#tree-strip[data-sig]');
    if (await page.$('#us-show')) await page.click('#us-show');
    const p = await panel(page);
    ok('used credit (help): after a hint, the step skill counts no solve on its own', countOf(p) === 0, p.slice(0, 300));
    ok('used credit (help): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
}

// ------------------------------------------------ 4z. the "Quick review" (six improvements, Part 2, item 4)
// The card "Quick review: n questions" beside a just-loaded save code that has done skills a day old or more (none when
// nothing is old enough), Start and Not today, never forced. Questions like the check-up's (type the final answer, the
// phone keys, one more try for an answer the checker can't read), with no hint, example or coach before answering.
// Right: "Still got it.", fresh today, XP. Not right: her answer, the worked lines with their move names, "ready for a
// refresh", "Practice this skill", and one more like it as the last question. "Not today": offered once more after a
// solved problem; a second "Not today" ends it. The teacher's short card stays five items; one clause under Details;
// the rows in the tutor view. Nothing sent (also on the class server), nothing stored; a save code made after it
// carries the new freshness. Keyboard only, Spanish at 320 px, dark, forced colors. E2E_ONLY=review runs these alone.
async function reviewChecks(browser) {
  const PDATA = require('../src/problems.js'), RVN = require('../src/review.js'), STR = require('../src/strings.js'), SCODE = require('../src/savecode.js'), ENG = require('../src/engine.js');
  const MOVES = require('../data/moves.json'), RCFG = require('../src/tree-config.js').review;
  const SK = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]\s*$/, ''), SKES = (id) => (ES_SKILLS[id] && ES_SKILLS[id].name) || SK(id);
  const byId = Object.fromEntries(PDATA.problems.map((p) => [p.id, p])), textOf = (p) => (p.story ? p.target : p.text);
  const fill = (lg, key, params) => ENG.fillMessage(STR[lg][key], params);
  const dayStr = (back) => { const d = new Date(); d.setDate(d.getDate() - (back || 0)); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  // five done skills from four regions, all last fresh on the day the code was made, ten days ago
  const DONE = ['found-combine-like-terms', 'found-distribute', 'lin-two-step', 'expr-binomial-product', 'quad-zero-product'], OLD = dayStr(10), TODAY = dayStr(0), XP0 = 40;
  const codeFor = (day, done) => SCODE.encode({ day: day, done: done, fresh: Object.fromEntries(done.map((id) => [id, day])), xp: XP0, streak: 0, freezes: 0, abilities: [], solved: 3, quests: 0 });
  const answerOf = (key) => RVN.finalAnswer(byId[key]);
  const missOf = (key) => ['x = 987', '987', '987x', 'y = 987', 'x = 987 or x = 986'].find((c) => RVN.judge({ check: textOf(byId[key]) }, c).ok === false);
  const UNREAD = '2x +* = ';
  const shown = (s) => String(s).replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/\*/g, '·').replace(/-/g, '−').replace(/[\s^()]/g, '');
  const moveName = (id, lg) => { const m = MOVES.find((x) => x.id === id); return m ? (lg === 'es' ? m.es : m.name) : null; };
  const watch = (page) => { const sent = []; page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//.test(u) && !/^(data|blob):/.test(u)) sent.push(r.method() + ' ' + u); }); return sent; };
  const stored = (page) => page.evaluate(async () => {
    const dbs = window.indexedDB && indexedDB.databases ? await indexedDB.databases() : [];
    return { local: Object.keys(localStorage).filter((k) => k !== 'stepcheck-teacher'), session: sessionStorage.length, cookie: document.cookie, dbs: dbs.length };
  });
  const clean = (s) => s.local.length === 0 && s.session === 0 && s.cookie === '' && s.dbs === 0;
  // the card as a person sees it
  const rv = (page) => page.evaluate(() => {
    const b = document.getElementById('rv-box');
    if (!b) return null;
    const tt = b.querySelector('#rv-title'), a = document.activeElement, tx = (s) => { const e = b.querySelector(s); return e ? e.textContent : null; }, box = (e) => e.getBoundingClientRect();
    const inp = b.querySelector('#rv-answer');
    return { phase: b.dataset.phase, place: b.dataset.place, slot: b.parentNode.id, label: b.getAttribute('aria-label'), title: tt ? tt.textContent : null, skill: tt ? tt.dataset.skill || null : null, key: tt ? tt.dataset.key || null : null,
      kind: tt ? tt.dataset.kind || null : null, ok: tt ? tt.dataset.ok || null : null, done: tt ? tt.dataset.done || null : null, focus: a ? a.id || a.tagName : null, focusIn: !!a && b.contains(a), text: b.textContent,
      body: tx('#rv-body'), second: !!b.querySelector('#rv-body[data-second="true"]'), problem: tx('#rv-problem'), how: tx('#rv-how'), note: tx('#rv-note'), xp: tx('#rv-xp'), yours: tx('#rv-yours'), refresh: tx('#rv-refresh'), redoAdded: tx('#rv-redo-added'),
      redoIntro: tx('#rv-redo'), away: tx('#rv-away'), doneRight: tx('#rv-done-right'), doneRefresh: tx('#rv-done-refresh'),
      worked: Array.from(b.querySelectorAll('#rv-worked li')).map((li) => ({ n: li.querySelector('.rv-worked__n').textContent, line: li.querySelector('.rv-worked__line').textContent, move: li.querySelector('.rv-worked__move') ? li.querySelector('.rv-worked__move').textContent : null, id: li.dataset.move || null })),
      buttons: Array.from(b.querySelectorAll('button')).filter((x) => x.getClientRects().length && !x.classList.contains('gl-term')).map((x) => ({ id: x.id || (x.classList.contains('key') ? 'key' : x.className), words: x.textContent, h: Math.round(box(x).height), left: Math.round(box(x).left), right: Math.round(box(x).right), label: x.getAttribute('aria-label') })),
      input: inp ? { value: inp.value, h: Math.round(box(inp).height), label: inp.getAttribute('aria-label'), described: inp.getAttribute('aria-describedby') } : null,
      right: Math.round(box(b).right), left: Math.round(box(b).left), pageW: document.documentElement.scrollWidth, winW: window.innerWidth };
  });
  const fits = (v) => v.pageW <= v.winW && v.right <= v.winW && v.left >= 0 && v.buttons.every((b) => b.right <= v.winW && b.left >= 0);
  const tall = (v) => v.buttons.every((b) => b.h >= 44) && (!v.input || v.input.h >= 44);
  const loadCode = async (page, code) => { if (await page.evaluate(() => document.getElementById('view-tree').hidden)) await page.click('#view-tab-tree'); await page.fill('#save-input', code); await page.press('#save-input', 'Enter'); await page.waitForSelector('#save-note'); };
  const answer = async (page, text) => { await page.fill('#rv-answer', text); await page.press('#rv-answer', 'Enter'); };
  const typeLines = async (page, lines) => { for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); } await page.click('#btn-check'); };
  const solveBank = async (page, id) => {
    const p = byId[id];
    await page.click('#view-tab-practice'); await page.click('#btn-clear'); await page.click('#tab-' + p.topic);
    if (!(await page.$('.problem-btn[data-id="' + id + '"]'))) await page.click('#more-practice');
    await page.click('.problem-btn[data-id="' + id + '"]');
    await solveOnPage(page, p);
  };
  const hudXp = async (page) => Number(await text(page, '#hud-xp'));

  // ---- A. nothing old enough: no card
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.click('#view-tab-tree');
    ok('review: before any save code there is no card anywhere', (await rv(page)) === null && await page.evaluate(() => ['rv-slot-tree', 'rv-slot-top', 'rv-slot-after'].every((id) => document.getElementById(id).hidden && !document.getElementById(id).firstChild)));
    await loadCode(page, codeFor(TODAY, DONE));
    ok('review: a code made today (every skill fresh today): no card', (await rv(page)) === null && (await text(page, '#save-note')) === fill('en', 'save-loaded', { n: DONE.length }), JSON.stringify(await rv(page)));
    await solveBank(page, 'lin-8');
    ok('review: and no card after a solved problem either', (await rv(page)) === null);
    ok('review, nothing old: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    const B = await newPage(browser, {});
    await loadCode(B.page, SCODE.encode({ day: OLD, done: [], fresh: {}, xp: 5, streak: 0, freezes: 0, abilities: [] }));
    ok('review: an old code with no done skill: no card', (await rv(B.page)) === null && B.errors.length === 0, B.errors.join(' | '));
    await B.ctx.close();
  }

  // ---- B. the whole review by keyboard, on the tree tab beside the loaded code
  let codeAfter = null, reviewed = null;
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = watch(page);
    await page.click('#view-tab-tree');
    await page.focus('#save-input');
    await page.keyboard.type(codeFor(OLD, DONE));
    await page.keyboard.press('Enter');
    await page.waitForSelector('#rv-box');
    let v = await rv(page);
    ok('review: a code from ten days ago with five done skills: the card "Quick review: 3 questions" shows beside the save code, with Start and Not today', v.phase === 'offer' && v.slot === 'rv-slot-tree' && v.title === fill('en', 'rv-offer-title', { n: RCFG.count }) && v.title === 'Quick review: 3 questions' &&
      v.body === STR.en['rv-offer-body'] && v.buttons.map((b) => b.id).join() === 'rv-start,rv-not-today' && v.buttons[0].words.includes('Start') && v.buttons[1].words === 'Not today' && v.label === 'Quick review', JSON.stringify(v));
    ok('review: the card never takes the focus (it stays on the "Welcome back" line), and it sits right after the save code', v.focus === 'save-note' && !v.focusIn &&
      await page.evaluate(() => document.getElementById('tree-save').nextElementSibling.id === 'rv-slot-tree'), v.focus);
    ok('review: Start and Not today are at least 44 px tall', tall(v), JSON.stringify(v.buttons));
    await page.screenshot({ path: path.join(SHOTS, 'review-offer.png'), fullPage: false });
    const xp0 = await hudXp(page);
    // Start by keyboard only: Tab from the "Welcome back" line reaches Start; Enter starts
    const reached = await tabUntil(page, () => document.activeElement && document.activeElement.id === 'rv-start');
    await page.keyboard.press('Enter');
    v = await rv(page);
    ok('review, keyboard: Tab reaches Start, Enter opens question 1, and the focus is on its heading "Question 1 of 3"', reached && v.phase === 'question' && v.title === 'Question 1 of 3' && v.focus === 'rv-title' && v.kind === 'question' && DONE.includes(v.skill), JSON.stringify(v));
    const q1 = v;
    ok('review: the question is a bank problem of that skill, shown as the problem alone with "Work it out on paper. Then type your final answer."', !!byId[q1.key] && byId[q1.key].skills[0] === q1.skill && q1.how === STR.en['rv-how'] && !!q1.problem &&
      q1.input.label === 'Your final answer' && q1.input.described === 'rv-problem rv-how', JSON.stringify(q1));
    ok('review: no hint, no example, no coach and no pictures on the question: only the keys, "More keys", Check and "Stop for now"', v.buttons.every((b) => ['key', 'rv-keys-more', 'rv-check', 'rv-stop'].includes(b.id)) &&
      v.buttons.filter((b) => b.id !== 'key').map((b) => b.id).join() === 'rv-keys-more,rv-check,rv-stop' && !/hint|example|coach/i.test(v.text) && v.worked.length === 0 &&
      await page.evaluate(() => !document.querySelector('#rv-box [data-fk], #rv-box svg, #rv-box .coach, #rv-box .exm')), JSON.stringify(v.buttons.filter((b) => b.id !== 'key')));
    ok('review: nothing on the question gives its answer away (no worked line, no answer text)', !shown(v.text.replace(v.title, '')).includes(shown(answerOf(v.key))) || shown(answerOf(v.key)).length < 3, answerOf(v.key) + ' / ' + v.text);
    ok('review: every control on the question is at least 44 px tall', tall(v), JSON.stringify(v.buttons.filter((b) => b.h < 44)) + JSON.stringify(v.input));
    await page.screenshot({ path: path.join(SHOTS, 'review-question.png'), fullPage: false });
    // an empty box sends nothing; an answer the checker can't read gets one more try, the typed text kept
    await tabUntil(page, () => document.activeElement && document.activeElement.id === 'rv-answer');
    await page.keyboard.press('Enter');
    v = await rv(page);
    ok('review, keyboard: Enter on an empty box says "Type your answer first." and stays on the question', v.phase === 'question' && v.note === STR.en['rv-empty'] && v.focus === 'rv-answer' && v.key === q1.key, JSON.stringify(v.note));
    await page.keyboard.type(UNREAD);
    await page.keyboard.press('Enter');
    v = await rv(page);
    ok('review: an answer the checker can\'t read: "I can’t read that as a final answer yet. Try one more time.", the same question, the typed text still in the box, the focus in the box', v.phase === 'question' && v.key === q1.key &&
      v.note === STR.en['rv-again'] && v.input.value === UNREAD && v.focus === 'rv-answer' && v.input.described === 'rv-problem rv-how rv-note', JSON.stringify(v));
    // a phone key writes into the box
    await page.fill('#rv-answer', '');
    await page.click('#rv-keys .key--first');
    ok('review: a math key writes into the answer box', (await page.inputValue('#rv-answer')).length > 0);
    // the one more try, right this time (typed, then Check by keyboard)
    await page.fill('#rv-answer', answerOf(q1.key));
    await tabUntil(page, () => document.activeElement && document.activeElement.id === 'rv-check');
    await page.keyboard.press('Enter');
    v = await rv(page);
    ok('review: right on the one more try: "Still got it." (the focus on it), "+' + RCFG.xp + ' XP", "Next question"', v.phase === 'feedback' && v.ok === 'true' && v.title.includes(STR.en['rv-right']) && v.focus === 'rv-title' && v.xp === '+' + RCFG.xp + ' XP' &&
      v.worked.length === 0 && v.buttons.map((b) => b.id).join() === 'rv-next,rv-stop' && v.buttons[0].words.includes('Next question'), JSON.stringify(v));
    ok('review: the XP on the tree went up by ' + RCFG.xp + ' (review.xp)', (await hudXp(page)) === xp0 + RCFG.xp && xp0 === XP0, (await hudXp(page)) + ' / ' + xp0);
    ok('review: the tree shows that skill as done (fresh again)', (await treeStatus(page, q1.skill)) === 'done');
    // question 2: not right
    await tabUntil(page, () => document.activeElement && document.activeElement.id === 'rv-next');
    await page.keyboard.press('Enter');
    v = await rv(page);
    const q2 = v, miss2 = missOf(q2.key);
    ok('review, keyboard: Enter on "Next question" opens question 2 of 3, on another skill, the focus on its heading, the box empty', v.phase === 'question' && v.title === 'Question 2 of 3' && v.focus === 'rv-title' && v.skill !== q1.skill && DONE.includes(v.skill) && v.input.value === '' && !v.note, JSON.stringify(v));
    await answer(page, miss2);
    v = await rv(page);
    const W2 = RVN.worked(byId[q2.key]);
    ok('review: not right: "Here is how it comes out. Compare it with your answer." (the focus on it), the problem again and "Your answer: ' + miss2 + '"', v.phase === 'feedback' && v.ok === 'false' && v.title.includes(STR.en['rv-miss']) && v.focus === 'rv-title' &&
      v.problem === q2.problem && shown(v.yours) === shown(STR.en['rv-yours'] + miss2) && v.xp === null, JSON.stringify({ t: v.title, y: v.yours, p: v.problem }));
    ok('review: the worked lines are the problem\'s own solution, "Line 1" to "Line ' + W2.length + '", each with its move name from data/moves.json', v.worked.length === W2.length && W2.length >= 2 &&
      v.worked.every((w, i) => w.n === 'Line ' + (i + 1) && shown(w.line) === shown(W2[i].line) && (W2[i].move ? w.move === 'The move: ' + moveName(W2[i].move, 'en') && w.id === W2[i].move : w.move === null)) && v.worked.some((w) => w.move), JSON.stringify(v.worked) + JSON.stringify(W2));
    ok('review: the skill is named "ready for a refresh", one more like it is promised, and "Practice this skill" is there (its label names the skill)', v.refresh.includes(SK(q2.skill)) && v.refresh.includes(STR.en['rv-refresh']) && v.redoAdded === STR.en['rv-redo-added'] &&
      v.buttons.map((b) => b.id).join() === 'rv-next,rv-practice,rv-stop' && v.buttons[1].words === 'Practice this skill' && v.buttons[1].label === 'Practice this skill: ' + SK(q2.skill) && tall(v), JSON.stringify(v.buttons) + v.refresh);
    ok('review: no XP for it, and nothing was taken away', (await hudXp(page)) === xp0 + RCFG.xp);
    ok('review: the tree shows that skill as "ready for a refresh" (still done: done never goes back)', (await treeStatus(page, q2.skill)) === 'refresh');
    await page.screenshot({ path: path.join(SHOTS, 'review-worked.png'), fullPage: false });
    // question 3 (now "of 4": the redo was added): can't be read twice, so it counts as not yet
    await page.click('#rv-next');
    v = await rv(page);
    const q3 = v;
    ok('review: question 3 of 4 (the redo is the fourth), on a third skill', v.title === 'Question 3 of 4' && v.kind === 'question' && new Set([q1.skill, q2.skill, v.skill]).size === 3 && DONE.includes(v.skill), JSON.stringify(v.title + ' ' + v.skill));
    await answer(page, answerOf(q3.key));
    v = await rv(page);
    ok('review: question 3 right: "Still got it.", XP again; the last question is still to come ("Next question")', v.ok === 'true' && v.title.includes(STR.en['rv-right']) && (await hudXp(page)) === xp0 + 2 * RCFG.xp && v.buttons[0].words.includes('Next question'), JSON.stringify(v.title));
    ok('review: the picks never repeat a skill, and each question is a different bank problem with that main skill', new Set([q1.skill, q2.skill, q3.skill]).size === 3 && new Set([q1.key, q2.key, q3.key]).size === 3 &&
      [q1, q2, q3].every((q) => byId[q.key].skills[0] === q.skill), [q1.skill, q2.skill, q3.skill].join());
    // the redo comes back as the last question: one try, no hints, changes nothing
    await page.click('#rv-next');
    v = await rv(page);
    const q4 = v;
    ok('review: the redo is the last question: "Question 4 of 4", another problem of the missed skill, "One more like the one from before. Give it a fresh try.", no worked lines', v.title === 'Question 4 of 4' && v.kind === 'redo' && v.skill === q2.skill && v.key !== q2.key &&
      byId[v.key].skills[0] === q2.skill && v.redoIntro === STR.en['rv-redo-intro'] && v.worked.length === 0 && v.focus === 'rv-title' && v.buttons.filter((b) => b.id !== 'key').map((b) => b.id).join() === 'rv-keys-more,rv-check,rv-stop', JSON.stringify(v));
    await answer(page, UNREAD);
    v = await rv(page);
    const W4 = RVN.worked(byId[q4.key]);
    ok('review: the redo gets one try: an answer that can\'t be read is "Not yet. Here is how this one comes out." with its worked lines and "Practice this skill"; no promise of another', v.phase === 'feedback' && v.ok === 'false' && v.kind === 'redo' && v.title.includes(STR.en['rv-redo-not-yet']) &&
      v.worked.length === W4.length && v.worked.every((w, i) => shown(w.line) === shown(W4[i].line)) && v.redoAdded === null && v.refresh === null && v.buttons.map((b) => b.id).join() === 'rv-next,rv-practice' && v.buttons[0].words.includes('Finish the review'), JSON.stringify(v));
    ok('review: the redo changes nothing: the same XP, the skill still "ready for a refresh"', (await hudXp(page)) === xp0 + 2 * RCFG.xp && (await treeStatus(page, q2.skill)) === 'refresh');
    await page.focus('#rv-next');
    await page.keyboard.press('Enter');
    v = await rv(page);
    ok('review: the end: "Review done. Thanks for trying each one." (the focus on it), "Still got it: …", "Ready for a refresh: …", the XP earned, a "Practice this skill: …" button and Close', v.phase === 'done' && v.done === 'finished' && v.title === STR.en['rv-done-some'] && v.focus === 'rv-title' &&
      v.doneRight.includes(fill('en', 'rv-done-right', { skills: [q1.skill, q3.skill].map(SK).join('; ') })) && v.doneRefresh.includes(fill('en', 'rv-done-refresh', { skills: SK(q2.skill) })) && v.xp === '+' + 2 * RCFG.xp + ' XP' &&
      v.buttons.map((b) => b.words).join('|') === 'Practice this skill: ' + SK(q2.skill) + '|Close' && tall(v), JSON.stringify(v));
    await page.screenshot({ path: path.join(SHOTS, 'review-done.png'), fullPage: false });
    reviewed = { right: [q1.skill, q3.skill], miss: q2.skill };
    // the tutor view: the full rows; the teacher card: one clause
    await page.check('#tree-tutor');
    const tut = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('#rv-tutor-table tbody tr')).map((tr) => ({ skill: tr.dataset.skill, ok: tr.dataset.ok, cells: Array.from(tr.children).map((td) => td.textContent) }));
      const card = document.getElementById('ho-card-tutor'), cl = card && card.querySelector('.ho-review');
      return { rows, clause: cl ? cl.textContent : null, lang: (document.getElementById('tree-tutor-summary') || {}).lang, notes: (document.getElementById('rv-tutor-notes') || {}).textContent || null };
    });
    ok('review, tutor view: a row per skill reviewed (still got it / needs a refresh), the later-day check marked on one, the redo "not yet"; English', tut.rows.length === 3 && tut.rows.map((r) => r.skill).join() === [q1.skill, q2.skill, q3.skill].join() &&
      tut.rows.map((r) => r.cells[1]).join() === 'still got it,needs a refresh,still got it' && tut.rows.every((r) => r.cells[0] === SK(r.skill)) && tut.rows.filter((r) => /^yes/.test(r.cells[2])).length === RCFG.laterDaySlots &&
      tut.rows[1].cells[3] === 'not yet' && tut.lang === 'en' && tut.notes === null, JSON.stringify(tut));
    ok('review, teacher card (tutor view, every row open): one clause, "Quick review: still got it: …. Needs a refresh: …."', tut.clause === 'Quick review: still got it: ' + [q1.skill, q3.skill].map(SK).join('; ') + '. Needs a refresh: ' + SK(q2.skill) + '.', tut.clause);
    await page.uncheck('#tree-tutor');
    // the save code made now carries the new freshness
    codeAfter = await text(page, '#save-code');
    const dec = SCODE.decode(codeAfter);
    ok('review: the save code on the page now carries it: the two skills still got are fresh today, the missed one keeps its old week and stays done', dec.ok && dec.snapshot.day === TODAY && DONE.every((id) => dec.snapshot.done.includes(id)) &&
      reviewed.right.every((id) => dec.snapshot.fresh[id] === TODAY) && dec.snapshot.fresh[reviewed.miss] < TODAY && dec.snapshot.xp === xp0 + 2 * RCFG.xp, JSON.stringify(dec.snapshot && { fresh: dec.snapshot.fresh, xp: dec.snapshot.xp }));
    // "Copy code" copies that same code (when this browser lets the page use the clipboard)
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://artifact.test' }).catch(() => {});
    await page.click('#save-copy');
    await page.waitForFunction((w) => w.includes((document.getElementById('save-note') || {}).textContent), [STR.en['save-copied'], STR.en['save-copy-failed']]);
    const copied = await page.evaluate(async (want) => { const note = document.getElementById('save-note').textContent; let clip = null; try { clip = await navigator.clipboard.readText(); } catch (e) { clip = null; } return { note, clip, want }; }, codeAfter);
    ok('review: "Copy code" copies the code with the new freshness', copied.note === STR.en['save-copied'] && copied.clip === codeAfter, JSON.stringify(copied));
    // Close: back to the tree, on the skill that needs a refresh
    await page.click('#rv-close');
    ok('review: Close takes the card away and puts the focus on the missed skill on the tree', (await rv(page)) === null && await page.evaluate((id) => !!document.activeElement && document.activeElement.dataset.id === id && document.activeElement.dataset.status === 'refresh', q2.skill),
      await page.evaluate(() => document.activeElement && (document.activeElement.dataset.id || document.activeElement.id)));
    await page.waitForTimeout(300);
    const st = await stored(page);
    ok('review: nothing was sent during the whole review and nothing is stored (no local or session storage, cookie or database)', sent.length === 0 && clean(st), sent.join(' | ') + JSON.stringify(st));
    ok('review, the whole run: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- C. a new visit with the code copied after the review: the skills still got are fresh; the review asks the others
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await loadCode(page, codeAfter);
    await page.waitForSelector('#rv-box');
    let v = await rv(page);
    ok('review, the code loaded on a new visit: the two skills reviewed right are done and fresh; the missed one glows again from its old week', (await treeStatus(page, reviewed.right[0])) === 'done' && (await treeStatus(page, reviewed.right[1])) === 'done', '');
    const left = DONE.filter((id) => !reviewed.right.includes(id));
    ok('review, the code loaded on a new visit: the card offers the three other skills only (the two fresh ones are not due)', v.phase === 'offer' && v.title === fill('en', 'rv-offer-title', { n: left.length }), v.title);
    await page.click('#rv-start');
    const asked = [];
    for (let i = 0; i < 6; i++) {
      v = await rv(page);
      if (!v || v.phase !== 'question') break;
      asked.push(v.skill);
      await answer(page, answerOf(v.key));
      await page.click('#rv-next');
    }
    v = await rv(page);
    ok('review, the code loaded on a new visit: it asks exactly the three skills that were not fresh, the missed one among them', asked.slice().sort().join() === left.slice().sort().join() && asked.includes(reviewed.miss), asked.join());
    ok('review: every answer right: "Review done. You still know every one.", and that skill is done again on the tree', v.phase === 'done' && v.title === STR.en['rv-done-all'] && v.doneRefresh === null && v.buttons.map((b) => b.id).join() === 'rv-close' &&
      (await treeStatus(page, reviewed.miss)) === 'done', JSON.stringify(v && v.title));
    ok('review, new visit: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- D. "Not today", the second offer after a solved problem, the second "Not today"; the short teacher card at 320 px
  {
    const { page, ctx, errors } = await newPage(browser, { viewport: { width: 320, height: 720 }, scale: 2 });
    const sent = watch(page);
    await loadCode(page, codeFor(OLD, DONE));
    await page.waitForSelector('#rv-box');
    let v = await rv(page);
    ok('review, 320 px: the card fits (no sideways scroll, the buttons inside the screen, at least 44 px tall)', v.phase === 'offer' && fits(v) && tall(v), JSON.stringify(v && { r: v.right, w: v.pageW, b: v.buttons }));
    await page.focus('#rv-not-today');
    await page.keyboard.press('Enter');
    v = await rv(page);
    ok('review: "Not today" puts the card away: "Okay. The review can wait." takes the focus, with no button', v.away === STR.en['rv-put-away'] && v.focus === 'rv-away' && v.buttons.length === 0 && v.phase === 'away', JSON.stringify(v));
    await page.click('#view-tab-practice');
    ok('review: the line goes when the focus leaves it; no card on the Practice tab', (await rv(page)) === null);
    // her first solved problem: the card is offered once more, under the feedback, and the focus stays on her work
    await page.click('#btn-clear');
    await typeLines(page, byId['lin-1'].solution);
    await page.waitForSelector('#rv-box');
    v = await rv(page);
    ok('review: after her first solved problem the card is offered once more, under the feedback: "Nice work on that problem. Want to try the quick review now?"', v.phase === 'offer' && v.slot === 'rv-slot-after' && v.second && v.body === STR.en['rv-offer-again'] &&
      v.title === 'Quick review: 3 questions' && v.buttons.map((b) => b.id).join() === 'rv-start,rv-not-today' && await page.evaluate(() => document.getElementById('feedback').nextElementSibling.id === 'rv-slot-after'), JSON.stringify(v));
    ok('review: the second offer does not take the focus, fits 320 px and its buttons are at least 44 px tall', !v.focusIn && fits(v) && tall(v), JSON.stringify({ f: v.focus, r: v.right, w: v.pageW }));
    await page.screenshot({ path: path.join(SHOTS, 'review-second-offer-320.png'), fullPage: false });
    // the teacher's short card: five items or fewer while closed; "review declined" is one clause under Details
    await page.click('#ho-show');
    const card = () => page.evaluate(() => {
      const c = document.getElementById('ho-card'), shownEl = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.checkVisibility(); };
      const det = c.querySelector('details.ho-details'), cl = c.querySelector('.ho-review');
      return { items: Array.from(c.querySelectorAll('.ho-short > li')).filter(shownEl).map((li) => li.dataset.item), seen: Array.from(c.querySelectorAll('li, p')).filter((e) => shownEl(e) && !e.classList.contains('field-note')).length,
        open: det.open, clause: cl ? cl.textContent : null, clauseIn: !!cl && det.contains(cl), clauseShown: !!cl && shownEl(cl), pageW: document.documentElement.scrollWidth, winW: window.innerWidth };
    });
    let c = await card();
    ok('review, teacher card at 320 px: the closed card still shows five items or fewer, and nothing about the review', c.items.length <= 5 && c.seen === c.items.length && !c.open && !c.clauseShown && c.pageW <= c.winW, JSON.stringify(c));
    ok('review, teacher card: "Quick review: review declined." is one clause inside Details (not taken yet after "Not today")', c.clause === 'Quick review: review declined.' && c.clauseIn, JSON.stringify(c));
    await page.click('#ho-card details.ho-details > summary');
    c = await card();
    ok('review, teacher card: with Details open the clause shows, and the page still fits 320 px', c.open && c.clauseShown && c.pageW <= c.winW, JSON.stringify(c));
    await page.click('#ho-close');
    // the second "Not today" ends it for the visit
    await page.focus('#rv-not-today');
    await page.keyboard.press('Enter');
    v = await rv(page);
    ok('review: the second "Not today": the same kind line, and that is the end for the visit', v.away === STR.en['rv-put-away'] && v.focus === 'rv-away' && v.buttons.length === 0, JSON.stringify(v));
    await solveBank(page, 'lin-8');
    ok('review: another solved problem brings no third offer', (await rv(page)) === null);
    await loadCode(page, codeFor(OLD, DONE));
    ok('review: nor does loading the code again', (await rv(page)) === null);
    await page.check('#tree-tutor');
    const tn = await page.evaluate(() => ({ notes: (document.getElementById('rv-tutor-notes') || {}).textContent || null, table: !!document.getElementById('rv-tutor-table'), clause: (document.querySelector('#ho-card-tutor .ho-review') || {}).textContent || null }));
    ok('review, tutor view: "Review declined", no rows; the teacher card says "Quick review: review declined."', /^Review declined/.test(tn.notes || '') && !tn.table && tn.clause === 'Quick review: review declined.', JSON.stringify(tn));
    const st = await stored(page);
    ok('review, "Not today" twice: nothing sent, nothing stored, no page errors', sent.length === 0 && clean(st) && errors.length === 0, sent.concat(errors).join(' | ') + JSON.stringify(st));
    await ctx.close();
  }

  // ---- E. Spanish on a 320 px phone: "Hoy no", the second offer taken, a right answer, a miss, "Practicar esta habilidad"
  {
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 320, height: 720 }, scale: 2, reduced: true });
    await loadCode(page, codeFor(OLD, DONE));
    await page.waitForSelector('#rv-box');
    let v = await rv(page);
    ok('review, Spanish, 320 px: "Repaso rápido: 3 preguntas", "Empezar", "Hoy no"; it fits and the buttons are at least 44 px tall', v.title === 'Repaso rápido: 3 preguntas' && v.body === STR.es['rv-offer-body'] && v.buttons[0].words.includes('Empezar') && v.buttons[1].words === 'Hoy no' &&
      v.label === 'Repaso rápido' && fits(v) && tall(v), JSON.stringify(v));
    await page.click('#rv-not-today');
    ok('review, Spanish: "Está bien. El repaso puede esperar."', (await rv(page)).away === STR.es['rv-put-away']);
    await page.click('#view-tab-practice');
    await page.click('#btn-clear');
    await typeLines(page, byId['lin-1'].solution);
    await page.waitForSelector('#rv-box');
    v = await rv(page);
    ok('review, Spanish: the second offer after a solved problem, in Spanish', v.second && v.body === STR.es['rv-offer-again'] && v.slot === 'rv-slot-after' && fits(v), JSON.stringify(v));
    // taken this time, by keyboard
    await page.focus('#rv-start');
    await page.keyboard.press('Enter');
    v = await rv(page);
    const s1 = v;
    ok('review, Spanish, 320 px: "Pregunta 1 de 3" under her solved problem, the focus on it; the question fits and every control is at least 44 px tall', v.title === 'Pregunta 1 de 3' && v.focus === 'rv-title' && v.slot === 'rv-slot-after' && v.how === STR.es['rv-how'] &&
      v.input.label === STR.es['rv-answer-label'] && fits(v) && tall(v) && v.buttons.find((b) => b.id === 'rv-check').words.includes('Revisar') && v.buttons.find((b) => b.id === 'rv-stop').words.includes('Parar por ahora'), JSON.stringify(v));
    await page.click('#rv-keys-more');
    v = await rv(page);
    ok('review, Spanish, 320 px: "Más teclas" opens the other keys, the focus stays on that button, and the card still fits', v.focus === 'rv-keys-more' && v.buttons.filter((b) => b.id === 'key').length >= 15 && fits(v) && tall(v), JSON.stringify({ f: v.focus, n: v.buttons.length, w: v.pageW }));
    await page.screenshot({ path: path.join(SHOTS, 'review-es-320-question.png'), fullPage: false });
    await answer(page, answerOf(s1.key));
    v = await rv(page);
    ok('review, Spanish: right: "Todavía lo sabes." and "+' + RCFG.xp + ' XP"', v.ok === 'true' && v.title.includes(STR.es['rv-right']) && v.xp === '+' + RCFG.xp + ' XP' && v.buttons[0].words.includes('Siguiente pregunta') && fits(v), JSON.stringify(v.title));
    await page.click('#rv-next');
    v = await rv(page);
    const s2 = v;
    await answer(page, missOf(s2.key));
    v = await rv(page);
    const WS = RVN.worked(byId[s2.key]);
    ok('review, Spanish, 320 px: a miss: "Así es como sale. Compáralo con tu respuesta.", "Tu respuesta:", "Línea 1" …, "El movimiento: …" in Spanish, "Esta habilidad está lista para repasar."', v.ok === 'false' && v.title.includes(STR.es['rv-miss']) && v.yours.startsWith(STR.es['rv-yours']) &&
      v.worked.length === WS.length && v.worked.every((w, i) => w.n === 'Línea ' + (i + 1) && (WS[i].move ? w.move === 'El movimiento: ' + moveName(WS[i].move, 'es') : w.move === null)) && v.refresh.includes(SKES(s2.skill)) && v.refresh.includes(STR.es['rv-refresh']) &&
      v.redoAdded === STR.es['rv-redo-added'] && fits(v) && tall(v), JSON.stringify(v));
    await page.screenshot({ path: path.join(SHOTS, 'review-es-320-worked.png'), fullPage: false });
    // "Practicar esta habilidad" stops the review first, then opens a problem of that skill on the Practice tab
    const pb = v.buttons.find((b) => b.id === 'rv-practice');
    ok('review, Spanish: "Practicar esta habilidad" names the skill for a screen reader', !!pb && pb.words === STR.es['rv-practice'] && pb.label === fill('es', 'rv-practice-named', { skill: SKES(s2.skill) }), JSON.stringify(pb));
    await page.focus('#rv-practice');
    await page.keyboard.press('Enter');
    const after = await page.evaluate(() => ({ box: !!document.getElementById('rv-box'), practice: !document.getElementById('view-practice').hidden, id: (document.querySelector('.problem-btn[aria-pressed="true"]') || { dataset: {} }).dataset.id || null, w: document.documentElement.scrollWidth, win: window.innerWidth }));
    ok('review, Spanish: "Practice this skill" stops the review (the card is gone) and opens a problem of that skill on the Practice tab', !after.box && after.practice && !!after.id && byId[after.id].skills.includes(s2.skill) && after.id !== s2.key && after.w <= after.win, JSON.stringify(after));
    // the teacher's short card at 320 px with a review taken: still five items or fewer while closed; the clause is under Details, in English
    await page.click('#btn-clear');
    await typeLines(page, byId['lin-1'].solution);
    await page.click('#ho-show');
    const hc = await page.evaluate(() => {
      const c = document.getElementById('ho-card'), shownEl = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.checkVisibility(); }, det = c.querySelector('details.ho-details'), cl = c.querySelector('.ho-review');
      return { items: Array.from(c.querySelectorAll('.ho-short > li')).filter(shownEl).length, seen: Array.from(c.querySelectorAll('li, p')).filter((e) => shownEl(e) && !e.classList.contains('field-note')).length, open: det.open, lang: c.lang,
        clause: cl ? cl.textContent : null, clauseIn: !!cl && det.contains(cl), clauseShown: !!cl && shownEl(cl), pageW: document.documentElement.scrollWidth, winW: window.innerWidth };
    });
    ok('review, teacher card at 320 px after a review (Spanish page): the closed card shows five items or fewer; the one clause is inside Details, in English', hc.items <= 5 && hc.seen === hc.items && !hc.open && hc.clauseIn && !hc.clauseShown && hc.lang === 'en' && hc.pageW <= hc.winW &&
      hc.clause === 'Quick review: still got it: ' + SK(s1.skill) + '. Needs a refresh: ' + SK(s2.skill) + '.', JSON.stringify(hc));
    await page.click('#ho-close');
    await page.click('#view-tab-tree');
    await page.check('#tree-tutor');
    const tn = await page.evaluate(() => ({ notes: (document.getElementById('rv-tutor-notes') || {}).textContent || null, rows: Array.from(document.querySelectorAll('#rv-tutor-table tbody tr')).map((tr) => tr.dataset.skill + ':' + tr.dataset.ok + ':' + tr.lastChild.textContent), clause: (document.querySelector('#ho-card-tutor .ho-review') || {}).textContent || null }));
    ok('review, tutor view (English on a Spanish page): "Not today" first, then taken; stopped early; two rows, the redo "not asked"; the card is not called declined', /Not today.+then took it/.test(tn.notes || '') && /Stopped early/.test(tn.notes) && !/declined/i.test(tn.clause || '') &&
      tn.rows.join() === s1.skill + ':true:—,' + s2.skill + ':false:not asked' && tn.clause === 'Quick review: still got it: ' + SK(s1.skill) + '. Needs a refresh: ' + SK(s2.skill) + '.', JSON.stringify(tn));
    ok('review, Spanish, reduced motion: nothing in the card moved, no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- F. dark and forced colors
  for (const mode of ['dark', 'forced']) {
    const { page, ctx, errors } = await newPage(browser, mode === 'dark' ? { dark: true, reduced: true } : { forced: true, reduced: true });
    await loadCode(page, codeFor(OLD, DONE));
    await page.waitForSelector('#rv-box');
    await page.click('#rv-start');
    let v = await rv(page);
    const missed = v;
    await answer(page, missOf(v.key));
    await page.waitForSelector('#rv-worked');
    const look = await page.evaluate(() => {
      const css = (e, p) => getComputedStyle(e)[p], b = document.getElementById('rv-box'), row = b.querySelector('.rv-worked__row'), rf = b.querySelector('.rv-refresh'), nx = document.getElementById('rv-next');
      const probe = (c) => { const s = document.createElement('span'); s.style.color = c; document.body.appendChild(s); const out = getComputedStyle(s).color; s.remove(); return out; };
      const moving = Array.from(b.querySelectorAll('*')).concat([b]).filter((e) => css(e, 'animationName') !== 'none' || parseFloat(css(e, 'transitionDuration')) > 0).length;
      return { bg: css(b, 'backgroundColor'), ink: css(b.querySelector('#rv-title'), 'color'), border: css(b, 'borderTopColor'), rowBg: css(row, 'backgroundColor'), rowInk: css(row.querySelector('.rv-worked__line'), 'color'), rowBorder: css(row, 'borderTopColor'),
        move: css(row.querySelector('.rv-worked__move') || row, 'color'), refresh: css(rf, 'borderLeftColor'), next: css(nx, 'borderTopColor'), nextW: css(nx, 'borderTopWidth'), hl: probe('Highlight'), canvasText: probe('CanvasText'), buttonText: probe('ButtonText'), moving,
        words: rf.textContent };
    });
    if (mode === 'dark') ok('review (dark): the card and the worked lines take the dark colors with light ink, readable (contrast 4.5 or more)', look.bg === 'rgb(29, 39, 72)' && look.rowBg === 'rgb(21, 28, 38)' && contrast(look.ink, look.bg) >= 4.5 && contrast(look.rowInk, look.rowBg) >= 4.5 && contrast(look.move, look.rowBg) >= 4.5, JSON.stringify(look));
    else ok('review (forced colors): the card and the worked lines have the system text color as their border, "ready for a refresh" the highlight, the buttons a border; the state is in words', look.border === look.canvasText && look.rowBorder === look.canvasText && look.refresh === look.hl &&
      look.next === look.buttonText && parseFloat(look.nextW) >= 1 && look.words.includes(STR.en['rv-refresh']), JSON.stringify(look));
    ok('review (' + mode + ', reduced motion): nothing in the card moves', look.moving === 0, String(look.moving));
    await page.screenshot({ path: path.join(SHOTS, 'review-' + mode + '.png'), fullPage: false });
    // "Stop for now" in the middle: what was answered stays
    await page.click('#rv-stop');
    v = await rv(page);
    ok('review (' + mode + '): "Stop for now" ends it: "You stopped the review. What you answered still counts.", the missed skill listed, Close', v.phase === 'done' && v.done === 'stopped' && v.title === STR.en['rv-stopped'] && v.focus === 'rv-title' && !!v.doneRefresh && v.buttons[v.buttons.length - 1].id === 'rv-close', JSON.stringify(v));
    if (mode === 'dark') {
      // "Practice this skill: …" on the end screen opens another problem of the skill, never the one whose worked lines were just shown
      const skill = await page.$eval('.rv-practice-btn', (b) => b.dataset.skill), words = await text(page, '.rv-practice-btn');
      await page.click('.rv-practice-btn');
      const opened = await page.evaluate(() => ({ box: !!document.getElementById('rv-box'), practice: !document.getElementById('view-practice').hidden, id: (document.querySelector('.problem-btn[aria-pressed="true"]') || { dataset: {} }).dataset.id || null }));
      ok('review: "Practice this skill: <name>" on the end screen opens a problem of that skill on the Practice tab, not the one whose worked lines were shown', words === 'Practice this skill: ' + SK(skill) && !opened.box && opened.practice && !!opened.id &&
        byId[opened.id].skills.includes(skill) && skill === missed.skill && opened.id !== missed.key, JSON.stringify(opened) + ' ' + missed.key);
      // the problem whose worked lines were shown, solved afterwards: with help, never "on your own" (so it cannot clear the refresh by copying)
      await solveBank(page, missed.key);
      await page.click('#ho-show');
      const totals = await text(page, '#ho-card .ho-totals');
      ok('review: the problem whose worked lines were shown, solved afterwards, counts as solved with help', totals === 'Finished alone: 0. With help: 1.' && (await treeStatus(page, skill)) === 'refresh', totals);
    }
    ok('review (' + mode + '): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- H. one skill due: "1 question"; "Read the question aloud" reads only what the card shows; a math word's example is held back when it would give the question away
  {
    const SP = require('../src/speak.js'), GLN = require('../src/glossary.js'), ONE = 'linf-slope-points';
    const { page, ctx, errors } = await newPage(browser, { speech: true, init: speakMock('mixed') });
    await loadCode(page, codeFor(OLD, [ONE]));
    await page.waitForSelector('#rv-box');
    let v = await rv(page);
    ok('review, one skill due: the card says "Quick review: 1 question"; no "Read aloud" button on the offer', v.title === STR.en['rv-offer-title-one'] && !(await page.$('#rv-box .speak-btn')), v.title);
    await page.click('#rv-start');
    await page.waitForSelector('[data-speak="review"] .speak-btn');
    v = await rv(page);
    const P = ENG.analyzeProblem(textOf(byId[v.key]));
    ok('review, one skill due: "Question 1 of 1", a plain problem of the skill', v.title === 'Question 1 of 1' && v.skill === ONE && !byId[v.key].story, JSON.stringify(v.title + ' ' + v.key));
    const words = await page.evaluate(() => { const c = document.getElementById('rv-problem').cloneNode(true); Array.from(c.querySelectorAll('sup')).forEach((x) => x.replaceWith('^' + x.textContent)); return c.textContent.replace(/\s+/g, ' ').trim() + '\n' + document.getElementById('rv-how').textContent; });
    const before = (await page.evaluate(() => window.__speech.spoken.length));
    const sb = await page.$eval('[data-speak="review"] .speak-btn', (b) => ({ words: b.textContent, h: b.getBoundingClientRect().height }));
    await page.focus('[data-speak="review"] .speak-btn');
    await page.keyboard.press('Enter');
    const sp = await page.evaluate(() => JSON.parse(JSON.stringify(window.__speech)));
    const us = sp.spoken.slice(before);
    ok('review: "Read the question aloud" (keyboard) reads the problem and the line under it, nothing else, with the voice on the device', sb.words === STR.en['speak-question'] && sb.h >= 44 && us.length > 0 && us.every((u) => u.voice === 'Device English' && u.local === true) &&
      us.map((u) => u.text).join(' ') === SP.say(words, 'en') && !/Question 1|Check|Stop/.test(us.map((u) => u.text).join(' ')), JSON.stringify(us) + ' WANT ' + SP.say(words, 'en'));
    // the math word "Simplify": its example ("10n + 5n simplifies to 15n.") would show this question's numbers, so the card has the meaning alone
    const full = GLN.entry('simplify', 'en'), nextTo = GLN.safeEntry('simplify', 'en', P, {}), lin1 = GLN.safeEntry('simplify', 'en', ENG.analyzeProblem(textOf(byId['lin-1'])), {});
    await page.click('#rv-problem .gl-term[data-term="simplify"]');
    const pop = await page.evaluate(() => { const p = document.getElementById('gl-pop'); return p ? { inBox: !!p.closest('#rv-box'), meaning: p.querySelector('.gl-pop__meaning').textContent, example: p.querySelector('.gl-pop__example') ? p.querySelector('.gl-pop__example').textContent : null } : null; });
    ok('review: a math word on the question opens its card, and its example is held back because it would give this question away (it is safe next to the problem on the Practice tab)', !!pop && pop.inBox && pop.meaning === full.meaning && pop.example === null &&
      !!full.example && !!nextTo && nextTo.example === null && !!lin1 && !!lin1.example, JSON.stringify({ pop, full, nextTo, lin1 }));
    await page.keyboard.press('Escape');
    const reading = await page.evaluate(() => ({ on: document.querySelector('[data-speak="review"] .speak-btn').dataset.speaking, pop: !!document.getElementById('gl-pop'), cancels: window.__speech.cancels }));
    await answer(page, answerOf(v.key));
    v = await rv(page);
    ok('review: Escape closes the word\'s card; the reading goes on until Check, which stops it', reading.on === 'true' && !reading.pop && (await page.evaluate(() => window.__speech.cancels)) > reading.cancels, JSON.stringify(reading));
    ok('review, one skill due: right: "Still got it.", "Finish the review", no "Read aloud" button on the feedback', v.ok === 'true' && v.buttons.map((b) => b.id).join() === 'rv-next' && v.buttons[0].words.includes('Finish the review') && !(await page.$('#rv-box .speak-btn')), JSON.stringify(v.buttons));
    // a skill asked with a story (it has no plain problem): the story's words, never its equation; two answers the checker can't read count as not yet
    const STORY = 'lin-create-equation';
    await page.click('#rv-next');
    await page.click('#rv-close');
    await loadCode(page, codeFor(OLD, [STORY]));
    await page.waitForSelector('#rv-start');
    await page.click('#rv-start');
    v = await rv(page);
    const sp0 = byId[v.key], eq = String(sp0.target).replace(/^Solve\s+/, '');
    ok('review, a story question: the story is shown by its words, and its equation is nowhere on the card', v.skill === STORY && !!sp0.story && v.problem === sp0.story && await page.evaluate(() => document.getElementById('rv-problem').classList.contains('story')) &&
      !shown(v.text).includes(shown(eq)), JSON.stringify({ key: v.key, problem: v.problem, eq }));
    await answer(page, UNREAD);
    v = await rv(page);
    ok('review, a story question: the first answer that can\'t be read gets one more try', v.phase === 'question' && v.note === STR.en['rv-again'] && v.input.value === UNREAD, JSON.stringify(v.note));
    await answer(page, UNREAD);
    v = await rv(page);
    const WQ = RVN.worked(sp0);
    ok('review, a story question: the second one counts as not yet (review.retries is ' + RCFG.retries + '): the worked lines start from the equation, and her answer is shown as typed', v.phase === 'feedback' && v.ok === 'false' && v.title.includes(STR.en['rv-miss']) &&
      v.problem === sp0.story && shown(v.yours) === shown(STR.en['rv-yours'] + UNREAD) && v.worked.length === WQ.length && shown(v.worked[0].line) === shown(sp0.solution[0]) && shown(v.worked[0].line).includes(shown(eq)), JSON.stringify(v));
    ok('review, read aloud and the math word: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- G. the class server: a whole review sends nothing; a problem solved after it sends its five-field bodies as before
  {
    const os = require('os');
    const { createServer } = require('../server/index.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-e2e-review-'));
    const server = createServer({ client: null, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
      classes: { file: path.join(dir, 'classes.json'), max: 50, createLimit: { max: 20, windowMs: 3600000 }, eventLimit: { max: 500, windowMs: 300000 } } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
    const S1 = await serverPage(browser, base + '/?class=' + made.code, {});
    const sp = S1.page;
    await sp.waitForSelector('#class-leave');
    await loadCode(sp, codeFor(OLD, DONE));
    await sp.waitForSelector('#rv-box');
    await sp.waitForTimeout(300);
    const sent = [];
    sp.on('request', (r) => { if (!/fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push({ what: r.method() + ' ' + new URL(r.url()).pathname, body: r.postData() }); });
    await sp.click('#rv-start');
    let v = await rv(sp);
    await answer(sp, UNREAD);
    await answer(sp, answerOf(v.key));
    await sp.click('#rv-next');
    v = await rv(sp);
    const missed = v.skill;
    await answer(sp, missOf(v.key));
    await sp.click('#rv-next');
    v = await rv(sp);
    await answer(sp, answerOf(v.key));
    await sp.click('#rv-next');
    v = await rv(sp);
    await answer(sp, answerOf(v.key));   // the redo, right this time
    v = await rv(sp);
    ok('class + review: the redo answered right: "You got this one. That is a good way to end."; the skill stays "ready for a refresh"', v.kind === 'redo' && v.ok === 'true' && v.title.includes(STR.en['rv-redo-right']) && v.xp === null && v.worked.length === 0 && (await treeStatus(sp, missed)) === 'refresh', JSON.stringify(v && v.title));
    await sp.click('#rv-next');
    await sp.click('#rv-close');
    await sp.waitForTimeout(400);
    const during = sent.slice(), st = await stored(sp);
    ok('class + review: in a class, a whole review (start, an answer that can\'t be read, right answers, a miss, the redo, the end) sends nothing at all', during.length === 0, JSON.stringify(during));
    ok('class + review: and stores nothing', clean(st), JSON.stringify(st));
    await solveBank(sp, 'lin-8');
    await sp.waitForTimeout(400);
    const events = sent.filter((y) => y.what === 'POST /api/class/event').map((y) => JSON.parse(y.body));
    const FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes'];
    ok('class + review: a problem solved after it sends five-field bodies only, for that problem, as before', events.length >= 1 && sent.every((y) => y.what === 'POST /api/class/event') &&
      events.every((e) => Object.keys(e).every((k) => FIELDS.includes(k)) && e.code === made.code) && events[events.length - 1].problem === 'lin-8' && events[events.length - 1].outcome === 'finished', JSON.stringify(sent));
    ok('class + review: no page errors', S1.errors.length === 0, S1.errors.join(' | '));
    await S1.ctx.close();
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function finish() {
  await browser.close();
  const failed = results.filter((r) => !r.pass);
  results.forEach((r) => console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.detail ? '  -- ' + String(r.detail).slice(0, 400) : '')));
  console.log(`\n${results.length - failed.length}/${results.length} browser checks passed`);
  process.exitCode = failed.length ? 1 : 0;
}

let browser;
(async () => {
  browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }).catch(() => chromium.launch());
  // E2E_ONLY=explorer runs the skill tree explorer's checks alone (for working on dist/tree-explorer.html)
  if (process.env.E2E_ONLY === 'explorer') { await explorerChecks(browser); await finish(); return; }
  // E2E_ONLY=own runs Part B's checks alone ("My own problem" and naming the skills)
  if (process.env.E2E_ONLY === 'own') { await ownChecks(browser); await finish(); return; }
  // E2E_ONLY=used runs the used-skills checks alone ("What you just practiced" lights every skill the problem used)
  if (process.env.E2E_ONLY === 'used') { await usedChecks(browser); await finish(); return; }
  // E2E_ONLY=usedcredit runs the checks that the skills a problem used count toward finishing them (step K)
  if (process.env.E2E_ONLY === 'usedcredit') { await usedCreditChecks(browser); await finish(); return; }
  // E2E_ONLY=quick runs the quick check-up's checks alone (step N)
  if (process.env.E2E_ONLY === 'quick') { await quickChecks(browser); await finish(); return; }
  // E2E_ONLY=handoff runs the short hand-off card's checks alone (five items, then Details)
  if (process.env.E2E_ONLY === 'handoff') { await handoffShortChecks(browser); await finish(); return; }
  // E2E_ONLY=find runs the "Find the mistake" checks alone (six improvements, Part 1, item 3)
  if (process.env.E2E_ONLY === 'find') { await findChecks(browser); await finish(); return; }
  // E2E_ONLY=speak runs the "Read aloud" checks alone (six improvements, Part 1, item 1)
  if (process.env.E2E_ONLY === 'speak') { await speakChecks(browser); await finish(); return; }
  // E2E_ONLY=gloss runs the "math words you can tap" checks alone (six improvements, Part 1, item 2)
  if (process.env.E2E_ONLY === 'gloss') { await glossChecks(browser); await finish(); return; }
  // E2E_ONLY=review runs the "Quick review" checks alone (six improvements, Part 2, item 4)
  if (process.env.E2E_ONLY === 'review') { await reviewChecks(browser); await finish(); return; }

  // ------------------------------------------------ 1. No AI available
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    ok('no-AI: pill says built-in hints', (await text(page, '#ai-pill')).includes('off'));
    ok('no-AI: sample loaded and line 1 flagged', await page.$eval('#row-0', (el) => el.classList.contains('is-wrong')));
    ok('no-AI: later lines not checked', await page.$eval('#row-2', (el) => el.classList.contains('is-unchecked')));
    let fb = await text(page, '#feedback-body');
    const m0 = (await marks(page, 1))[0];
    ok('no-AI: the first check marks the line ("look again", the part under a wavy line (the 3), the words for a screen reader) and names the kind of slip right away; hint 1 waits behind the button',
      isWrongMark(m0) && m0.sr === 'Take another look at line 1, at 3.' && !fb.includes('needs another look') && !fb.includes('Hint 1') && fb.includes('This looks like a slip with the distributive property.') && fb.includes('I’d like a hint') &&
      (await page.$eval('#row-0 .look-mark', (e) => e.textContent)) === '3' && (await page.$eval('#row-0 .look-line', (e) => e.textContent)) === '2x + 3 = 14', fb + ' ' + JSON.stringify(m0));
    await askHint(page);
    fb = await text(page, '#feedback-body');
    ok('no-AI: "I’d like a hint" keeps the verdict that names line 1 and its slip', fb.includes('Take another look at line 1') && fb.includes('This looks like a slip with the distributive property. Line 1 doesn’t follow from the problem.'), fb);
    ok('no-AI: built-in distribution question', fb.includes('which terms inside the group does it multiply'), fb);
    ok('no-AI: photo box hidden', await page.$eval('#photo', (el) => el.hidden));
    ok('no-AI: no class controls without the class server', await page.$eval('#class-toggle', (el) => el.hidden) &&
      await page.$eval('#class-bar', (el) => el.hidden) && await page.$eval('#class-teacher-link', (el) => el.hidden));
    await page.screenshot({ path: path.join(SHOTS, 'desktop-light-sample.png'), fullPage: true });
    // ladder without AI
    await page.click('text=I’m still stuck');
    await page.waitForSelector('text=Hint 2');
    ok('no-AI: nudge shown', (await text(page, '#feedback-body')).includes('number outside the parentheses multiplied every term'));
    await page.click('text=Show me a similar example');
    await page.waitForSelector('text=Hint 3');
    ok('no-AI: a built-in worked example of the slip\'s skill (section 4) with its moves and whys', /Here’s a similar problem, worked correctly:/.test(await text(page, '#feedback-body')) && /Move /.test(await text(page, '#feedback-body')) && /Why /.test(await text(page, '#feedback-body')), (await text(page, '#feedback-body')).slice(0, 300));
    // fix the work
    await page.fill('#line-0', '2x + 6 = 14');
    ok('no-AI: editing marks results stale', (await text(page, '#feedback-body')).includes('You changed your work'));
    await page.fill('#line-1', '2x = 8');
    await page.fill('#line-2', 'x = 4');
    await page.click('#btn-check');
    ok('no-AI: fixed work is complete', (await text(page, '#feedback-body')).includes('Every step checks out'));
    ok('no-AI: session counts the fixed mistake', (await text(page, '#session')).includes('1 mistake found and fixed'));
    ok('no-AI: explain box without AI button', !(await page.$('text=Check my reason')));
    // unreadable line + Enter adds a line
    await page.click('#btn-clear');
    await page.fill('#line-0', '2x + 6 =');
    await page.press('#line-0', 'Enter');
    ok('no-AI: Enter adds a line', !!(await page.$('#line-1')));
    await page.click('#btn-check');
    ok('no-AI: unreadable line reported', (await text(page, '#feedback-body')).includes('can’t read line 1'));
    // math keys insert at caret
    await page.fill('#line-0', '2x');
    await page.focus('#line-0');
    await page.click('button[aria-label="Insert x²"]');
    ok('no-AI: x² key inserts ^2', (await page.inputValue('#line-0')) === '2x^2');
    // custom problem
    await page.click('#tab-custom');
    await page.fill('#custom-problem', 'Solve 3x − 7 = 11');
    await useTyped(page);
    await page.fill('#line-0', '3x = 18');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'x = 6');
    await page.click('#btn-check');
    ok('no-AI: custom problem solved', (await text(page, '#feedback-body')).includes('Every step checks out'));
    // the no-solution practice problem: unfinished work says "keep going", not "until x is by itself"
    await page.click('#tab-linear');
    await page.click('text=Solve 4(x + 3) − x = 3x + 3');
    await page.fill('#line-0', '4x + 12 − x = 3x + 3');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', '3x + 12 = 3x + 3');
    await page.click('#btn-check');
    const keepFb = await text(page, '#feedback-body');
    ok('no-AI: special-case problem keeps going without "x by itself"', keepFb.includes('Keep going.') && !keepFb.includes('by itself'), keepFb.slice(0, 200));
    await page.press('#line-1', 'Enter');
    await page.fill('#line-2', '12 = 3');
    await page.click('#btn-check');
    ok('no-AI: special-case practice problem finishes', (await text(page, '#feedback-body')).includes('your last line shows there is no solution'));
    await page.click('#tab-custom');
    // an equation with no solution ends without x by itself, and the finish message says so
    await page.fill('#custom-problem', 'Solve 2(x + 4) = 2x + 5');
    await useTyped(page);
    await page.fill('#line-0', '2x + 8 = 2x + 5');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', '8 = 5');
    await page.click('#btn-check');
    const noneFb = await text(page, '#feedback-body');
    ok('no-AI: no-solution equation finishes with a fitting message', noneFb.includes('your last line shows there is no solution') && !noneFb.includes('is by itself'), noneFb.slice(0, 200));
    // the x terms cancel: a number line that changes the gap between the sides doesn't follow (8 = 4, not 8 = 5)
    await page.fill('#line-1', '8 = 4');
    await page.click('#btn-check');
    await askHint(page);
    const gapFb = await text(page, '#feedback-body');
    ok('no-AI: a number line that changes the gap doesn’t follow', gapFb.includes('Line 2 doesn’t follow from line 1') && !gapFb.includes('isn’t a true statement'), gapFb.slice(0, 200));
    // the owner's example: after 2x + 6 = 2x + 5, "6 = 4" changes the gap between the sides (6 = 5 keeps it)
    await page.fill('#custom-problem', 'Solve 2(x + 3) = 2x + 5');
    await useTyped(page);
    await page.fill('#line-0', '2x + 6 = 2x + 5');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', '6 = 4');
    await page.click('#btn-check');
    await askHint(page);
    const gap2Fb = await text(page, '#feedback-body');
    ok('no-AI: "6 = 4" after 2x + 6 = 2x + 5 doesn’t follow', gap2Fb.includes('Line 2 doesn’t follow from line 1.') && !gap2Fb.includes('You solved it'), gap2Fb.slice(0, 200));
    const gapMarks = await marks(page, 2);
    ok('no-AI: a gap-changed line keeps the usual status icons and labels', isOkMark(gapMarks[0]) && isWrongMark(gapMarks[1]), JSON.stringify(gapMarks));
    // excluded values: x = 2 makes the bottom 0, so a final answer that keeps it says why (it does follow from line 1)
    await page.fill('#custom-problem', 'Solve (x^2 - 4)/(x - 2) = 4');
    await useTyped(page);
    await page.fill('#line-0', 'x + 2 = 4');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'x = 2');
    await page.click('#btn-check');
    await askHint(page);
    const exFb = await text(page, '#feedback-body');
    ok('no-AI: an answer with an excluded value says the number doesn’t work', exFb.includes('Line 2 includes a number that doesn’t work in the original problem') && !exFb.includes('doesn’t follow'), exFb.slice(0, 200));
    const exMarks = await marks(page, 2);
    ok('no-AI: an excluded-value line keeps the usual status icons and labels', isOkMark(exMarks[0]) && isWrongMark(exMarks[1]), JSON.stringify(exMarks));
    await page.fill('#custom-problem', 'Solve (x^2 - 4)/(x - 2) = x + 2');
    await useTyped(page);
    await page.fill('#line-0', 'x + 2 = x + 2');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'all real numbers except 2');
    await page.click('#btn-check');
    const allButFb = await text(page, '#feedback-body');
    ok('no-AI: every number except an excluded value finishes with a fitting message', allButFb.includes('your last line shows which numbers work') && !allButFb.includes('by itself'), allButFb.slice(0, 200));
    const allButMarks = await marks(page, 2);
    ok('no-AI: "all real numbers except 2" shows the usual check marks', allButMarks.every(isOkMark), JSON.stringify(allButMarks));
    // no real solution: a square root of a negative number asks what it means, instead of "simplify"
    await page.fill('#custom-problem', 'Solve x^2 + 4 = 0');
    await useTyped(page);
    await page.fill('#line-0', 'x^2 = -4');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'x = ±√(−4)');
    await page.click('#btn-check');
    const sqrtFb = await text(page, '#feedback-body');
    ok('no-AI: a square root of a negative number asks what it says about the solutions', sqrtFb.includes('What does a negative number inside the square root tell you about the solutions?') && !sqrtFb.includes('perfect square'), sqrtFb.slice(0, 200));
    const sqrtMarks = await marks(page, 2);
    ok('no-AI: lines with a square root of a negative number show the usual check marks', sqrtMarks.every(isOkMark), JSON.stringify(sqrtMarks));
    // the two special answers mixed up in one equation: the special-case hint, not a distributing slip
    await page.fill('#custom-problem', 'Solve 2(x + 3) = 2x + 6');
    await useTyped(page);
    await page.fill('#line-0', 'no solution');
    await page.click('#btn-check');
    await askHint(page);
    const mixFb = await text(page, '#feedback-body');
    ok('no-AI: "no solution" for an equation every number solves gets the special-case hint', mixFb.includes('When the letters drop out, is the statement that is left true or false?') && !mixFb.includes('parentheses'), mixFb.slice(0, 200));
    // a Factor problem that can't be factored is finished with "prime"; "prime" for one that factors gets its own hint
    await page.fill('#custom-problem', 'Factor x^2 + 49');
    await useTyped(page);
    await page.fill('#line-0', 'prime');
    await page.click('#btn-check');
    const primeFb = await text(page, '#feedback-body');
    ok('no-AI: "prime" for x² + 49 finishes with a fitting message', primeFb.includes('Every step is correct, and your last line shows it can’t be factored. You solved it.') && !primeFb.includes('It’s factored') && !primeFb.includes('is by itself'), primeFb.slice(0, 200));
    ok('no-AI: a finished "prime" line shows the usual check mark', (await marks(page, 1)).every(isOkMark));
    await page.fill('#custom-problem', 'Factor x^2 - 49');
    await useTyped(page);
    await page.fill('#line-0', 'prime');
    await page.click('#btn-check');
    await askHint(page);
    const calledFb = await text(page, '#feedback-body');
    ok('no-AI: "prime" for x² − 49 gets the called-prime hint', calledFb.includes('Do all the terms share a common factor?') && !calledFb.includes('multiply your factors back'), calledFb.slice(0, 200));
    ok('no-AI: the called-prime question is shown word for word', calledFb.includes('Do all the terms share a common factor? Does it match a pattern you know, like (x + a)(x + b) or a difference of two squares?') && !calledFb.includes('You solved it'), calledFb.slice(0, 300));
    ok('no-AI: a called-prime line keeps the usual status icon and label', isWrongMark((await marks(page, 1))[0]));
    await page.click('text=I’m still stuck');
    await page.waitForSelector('text=Hint 2');
    const calledNudge = await text(page, '#feedback-body');
    ok('no-AI: the called-prime nudge names the line', calledNudge.includes('In line 1, you said it can’t be factored. Check for a common factor first, then try the factoring patterns you know.'), calledNudge.slice(0, 300));
    // a product with "is prime" after it is the factored answer with a note about its sums, not the "prime" answer
    await page.fill('#custom-problem', 'Factor 2x^2 + 8');
    await useTyped(page);
    await page.fill('#line-0', '2(x^2 + 4) is prime');
    await page.click('#btn-check');
    const productFb = await text(page, '#feedback-body');
    ok('no-AI: "2(x² + 4) is prime" finishes as a factored answer', productFb.includes('It’s factored') && !productFb.includes('can’t be factored'), productFb.slice(0, 200));
    // a product whose factors still factor is correct but not finished (fin-factor-more); every factor out finishes it
    await page.fill('#custom-problem', 'Factor x⁴ − 13x² + 36');
    await useTyped(page);
    await page.fill('#line-0', '(x² − 9)(x² − 4)');
    await page.click('#btn-check');
    const moreFb = await text(page, '#feedback-body');
    ok('no-AI: (x² − 9)(x² − 4) for x⁴ − 13x² + 36 is a correct step but not finished: "Can one of the factors in parentheses be factored again?"', isOkMark((await marks(page, 1))[0]) && moreFb.includes('Every step is correct so far. Can one of the factors in parentheses be factored again?') && !/It’s factored|wrong|incorrect/.test(moreFb), moreFb.slice(0, 200));
    await page.click('#btn-add');
    await page.fill('#line-1', '(x + 3)(x − 3)(x + 2)(x − 2)');
    await page.click('#btn-check');
    const allFb = await text(page, '#feedback-body');
    ok('no-AI: every factor out finishes it', allFb.includes('It’s factored'), allFb.slice(0, 200));
    // a, b and c named for the quadratic formula: a side line, and the formula work after it is checked
    await page.fill('#custom-problem', 'Solve 2x^2 + 5x - 3 = 0 using the quadratic formula');
    await useTyped(page);
    await page.fill('#line-0', 'a = 2, b = 5, c = −3');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'x = (−5 ± √49)/4');
    await page.press('#line-1', 'Enter');
    await page.fill('#line-2', 'x = 1/2 or x = −3');
    await page.click('#btn-check');
    const abcMarks = await marks(page, 3);
    ok('no-AI: an a, b, c line is a side calculation and the work finishes', abcMarks[0].status === 'side' && abcMarks[0].note === 'side calculation' && abcMarks[0].sr === 'Side calculation, not counted as a step' && isOkMark(abcMarks[1]) && isOkMark(abcMarks[2]) && (await text(page, '#feedback-body')).includes('You solved it'), JSON.stringify(abcMarks));
    // a sign slip on one value: the usual "needs another look" mark, "doesn't follow" and the existing sign-slip question
    await page.fill('#line-0', 'a = 2, b = −5, c = −3');
    await page.click('#btn-check');
    await askHint(page);
    const abcWrongFb = await text(page, '#feedback-body');
    ok('no-AI: a sign slip in an a, b, c line gets the usual mark and the sign-slip question', isWrongMark((await marks(page, 1))[0]) && abcWrongFb.includes('Line 1 doesn’t follow from the problem.') && abcWrongFb.includes('Which signs changed between the problem and line 1?'), abcWrongFb.slice(0, 300));
    // "0x = −1" is read as 0·x = −1 where the x terms cancel
    await page.fill('#custom-problem', 'Solve 2x + 6 = 2x + 5');
    await useTyped(page);
    await page.fill('#line-0', '0x = −1');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'no solution');
    await page.click('#btn-check');
    const zeroFb = await text(page, '#feedback-body');
    ok('no-AI: "0x = −1", then "no solution" finishes', zeroFb.includes('your last line shows there is no solution') && (await marks(page, 2)).every(isOkMark), zeroFb.slice(0, 200));
    // "0x = −5" after 2x + 6 = 2x + 5 changes the gap between the sides, as "6 = 4" does
    await page.fill('#custom-problem', 'Solve 2(x + 3) = 2x + 5');
    await useTyped(page);
    await page.fill('#line-0', '2x + 6 = 2x + 5');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', '0x = −5');
    await page.click('#btn-check');
    await askHint(page);
    const zeroGapFb = await text(page, '#feedback-body');
    const zeroGapMarks = await marks(page, 2);
    ok('no-AI: "0x = −5" after 2x + 6 = 2x + 5 doesn’t follow, with the usual marks', zeroGapFb.includes('Line 2 doesn’t follow from line 1.') && isOkMark(zeroGapMarks[0]) && isWrongMark(zeroGapMarks[1]), zeroGapFb.slice(0, 200) + JSON.stringify(zeroGapMarks));
    // a growth factor near 1: 1000(1.04)^t = 2000 has a solution (t ≈ 17.673), so "no solution" needs another
    // look, and an accurate decimal answer finishes with the usual message, not the no-solution one
    await page.fill('#custom-problem', 'Solve 1000(1.04)^t = 2000');
    await useTyped(page);
    await page.fill('#line-0', 'no solution');
    await page.click('#btn-check');
    const expFb = await text(page, '#feedback-body');
    ok('no-AI: "no solution" for 1000(1.04)^t = 2000 needs another look', isWrongMark((await marks(page, 1))[0]) && !expFb.includes('You solved it'), expFb.slice(0, 200));
    await page.fill('#line-0', 't = 17.672987685');
    await page.click('#btn-check');
    const expDone = await text(page, '#feedback-body');
    ok('no-AI: an accurate decimal answer for 1000(1.04)^t = 2000 finishes', expDone.includes('You solved it') && !expDone.includes('there is no solution') && (await marks(page, 1)).every(isOkMark), expDone.slice(0, 200));
    // bad custom problem
    await page.fill('#custom-problem', 'Solve 2x + 3y = 7');
    await useTyped(page);
    ok('no-AI: two-variable problem refused', (await text(page, '#topic-body')).includes('one variable'));
    // inequality flip, teacher view
    await page.click('#tab-inequality');
    await page.click('text=Solve −2x + 7');
    await page.click('#btn-sample');
    await page.click('#btn-check');
    await askHint(page);
    ok('no-AI: inequality flip question', (await text(page, '#feedback-body')).includes('inequality symbol'));
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('teacher view: answer and tags shown', tv.includes('≥') && tv.includes('inequality-flip'), tv.slice(0, 300));
    ok('teacher view: the problem\'s skills from the skill map', tv.includes('Skills') && tv.includes('Solve a linear inequality that requires reversing the sign'), tv.slice(0, 400));
    await page.uncheck('#teacher-toggle');
    // a typed problem: skills from its shape (Step 10), or "not sure"
    await customProblem(page, 'Solve 2(x − 1) = 4x + 6');
    await page.check('#teacher-toggle');
    const tvTyped = await text(page, '#teacher');
    ok('teacher view: a typed problem\'s skills from its shape', tvTyped.includes("Skills (from the problem's shape)") && tvTyped.includes(SKILL_NAME['lin-distribute']) && tvTyped.includes(SKILL_NAME['lin-vars-both-sides']), tvTyped.slice(0, 400));
    await page.uncheck('#teacher-toggle');
    await customProblem(page, 'Solve x³ = 8');
    await page.check('#teacher-toggle');
    const tvUnsure = await text(page, '#teacher');
    ok('teacher view: "not sure" for a shape it doesn\'t know', tvUnsure.includes('Skills') && tvUnsure.includes('not sure for this problem') && !tvUnsure.includes("problem's shape"), tvUnsure.slice(0, 400));
    await page.uncheck('#teacher-toggle');
    // systems of two equations
    await page.click('#tab-system');
    await page.click('text=Solve the system: y = 2x + 1');
    await page.click('#btn-sample');
    await page.click('#btn-check');
    await askHint(page);
    const sysFb = await text(page, '#feedback-body');
    ok('no-AI: system dead end explained', sysFb.includes('can’t help you find a value') && sysFb.includes('other equation'), sysFb.slice(0, 300));
    await page.click('#btn-clear');
    const sysWork = ['x + (2x + 1) = 7', '3x + 1 = 7', '3x = 6', 'x = 2', 'y = 5'];
    for (let i = 0; i < sysWork.length; i++) {
      await page.fill('#line-' + i, sysWork[i]);
      if (i < sysWork.length - 1) await page.press('#line-' + i, 'Enter');
    }
    await page.click('#btn-check');
    ok('no-AI: system solved', (await text(page, '#feedback-body')).includes('found both x and y'));
    // quadratic formula: built-in hint and exact answer in the teacher view
    await page.click('#tab-quadratic');
    await page.click('text=Solve x² + 3x − 5 = 0');
    await page.click('#btn-sample');
    await page.click('#btn-check');
    await askHint(page);
    const qfFb = await text(page, '#feedback-body');
    ok('no-AI: quadratic formula −b² question', qfFb.includes('Take another look at line 1') && qfFb.includes('squaring a negative number') && qfFb.includes('b²'), qfFb.slice(0, 300));
    await page.check('#teacher-toggle');
    const qtv = await text(page, '#teacher');
    ok('teacher view: exact irrational answer', qtv.includes('√(29)') && qtv.includes('negative-square'), qtv.slice(0, 300));
    await page.uncheck('#teacher-toggle');
    // word problems: the story is shown, the equation is not
    await page.click('#tab-word');
    await page.click('text=Saving each week');
    const story = await text(page, '#problem-line');
    ok('word problem: story shown, equation hidden', story.includes('Maya has $25') && !story.includes('89 ='), story);
    await page.click('#btn-sample');
    await page.click('#btn-check');
    await askHint(page);
    const wFb = await text(page, '#feedback-body');
    ok('no-AI: word problem setup question', wFb.includes('doesn’t match the story') && wFb.includes('starting amount'), wFb.slice(0, 300));
    await page.click('#btn-clear');
    await page.fill('#line-0', 'w = 8');
    await page.click('#btn-check');
    ok('no-AI: answer only asks for the equation', (await text(page, '#feedback-body')).includes('Write the equation first'));
    // multi-line paste
    await page.click('#btn-clear');
    await page.evaluate(() => {
      const el = document.getElementById('line-0');
      const dt = new DataTransfer(); dt.setData('text/plain', '-2x ≤ 8\nx ≥ -4');
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    });
    ok('paste: two lines created', (await page.inputValue('#line-1')).includes('x'), await page.inputValue('#line-0'));
    ok('no-AI: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------ 2. Mock AI coach
  {
    const { page, ctx, errors } = await newPage(browser, { mock: true });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    ok('AI: pill on', (await text(page, '#ai-pill')).includes('on'));
    ok('AI: photo box visible', !(await page.$eval('#photo', (el) => el.hidden)));
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('.thinking');
    ok('AI: thinking indicator shown', true);
    await page.waitForSelector('text=From the AI coach');
    const fb1 = await text(page, '#feedback-body');
    ok('AI: AI hint 1 shown', fb1.includes('the 2 is outside the parentheses'), fb1);
    const calls1 = await page.evaluate(() => window.__calls.map((c) => c.kind + ':' + c.modelTier));
    ok('AI: hint 1 used quick model', calls1.includes('hint1:quick'), calls1.join(','));
    // leaky nudge is blocked, built-in nudge shown instead
    await page.click('text=I’m still stuck');
    await page.waitForSelector('text=Hint 2');
    const fb2 = await text(page, '#feedback-body');
    ok('AI: leaky nudge blocked', !fb2.includes('x = 4') && fb2.includes('Built-in hint'), fb2);
    // example: first one has a wrong step, second is verified
    await page.click('text=Show me a similar example');
    await page.waitForSelector('text=Hint 3', { timeout: 15000 });
    const fb3 = await text(page, '#feedback-body');
    ok('AI: verified example shown after one rejection', fb3.includes('3x − 6 = 9') && fb3.includes('verified step by step'), fb3);
    const calls3 = await page.evaluate(() => window.__calls.filter((c) => c.kind === 'example').length);
    ok('AI: example asked twice (retry after rejection)', calls3 === 2, String(calls3));
    // no prompt sent the student's answer as plain text outside SECRET fields
    const leakyPrompt = await page.evaluate(() => window.__calls.some((c) => c.kind === 'hint1' && !c.input.includes('correct_solution_SECRET')));
    ok('AI: prompt marks the answer as secret', !leakyPrompt);
    await page.check('#teacher-toggle');
    ok('AI: guard log in teacher view', (await text(page, '#teacher')).includes('blocked'));
    await page.uncheck('#teacher-toggle');
    await page.screenshot({ path: path.join(SHOTS, 'desktop-light-ai-ladder.png'), fullPage: true });
    // fix, finish, explain
    await page.fill('#line-0', '2x + 6 = 14');
    await page.fill('#line-1', '2x = 8');
    await page.fill('#line-2', 'x = 4');
    await page.click('#btn-check');
    await page.fill('#explain-text', 'I subtracted 6 from both sides to keep it balanced.');
    await page.click('text=Check my reason');
    await page.waitForSelector('text=Nice reasoning');
    ok('AI: explanation feedback shown', (await text(page, '#feedback-body')).includes('keeps the equation balanced'));
    // photo flow
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await page.setInputFiles('#photo-input', { name: 'work.png', mimeType: 'image/png', buffer: png });
    await page.click('#btn-read');
    await page.waitForSelector('text=Check that each line matches your paper');
    ok('AI: photo lines loaded', (await page.inputValue('#line-0')) === '2x + 3 = 14');
    ok('AI: unclear line marked', await page.$eval('#row-1', (el) => el.classList.contains('is-unclear')));
    const tcall = await page.evaluate(() => window.__calls.find((c) => c.kind === 'transcribe'));
    ok('AI: transcription sent the image on the default model', tcall && tcall.images && tcall.modelTier === 'default');
    await page.click('#btn-undo');
    ok('AI: undo restores typed lines', (await page.inputValue('#line-0')) === '2x + 6 = 14');
    // rate limit error is shown and built-in hint still appears
    await page.click('#btn-sample');
    await page.evaluate(() => { window.__failNext = true; });
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=Built-in hint');
    ok('AI: rate limit falls back to a built-in hint', (await text(page, '#feedback-body')).includes('Wait a minute'));
    ok('AI: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------ Spanish: switch languages and work a full problem
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    await page.click('#lang-toggle');
    ok('es: page switches to Spanish', (await text(page, 'h1')).includes('Revisor de pasos') && (await page.evaluate(() => document.documentElement.lang)) === 'es');
    ok('es: tabs, buttons and pill in Spanish', (await text(page, '#tab-linear')) === 'Ecuaciones' && (await text(page, '#btn-check')) === 'Revisar mi trabajo' && (await text(page, '#ai-pill')).includes('Tutor de IA'));
    ok('es: switch button offers English', (await text(page, '#lang-toggle')) === 'English');
    ok('es: the look-again mark in Spanish', (await page.$eval('#row-0 .row-note', (e) => e.textContent)) === 'mira otra vez' && (await page.$eval('#mark-0 .sr-only', (e) => e.textContent)) === 'Vuelve a mirar la línea 1, en 3.');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=Pista 1');
    let fb = await text(page, '#feedback-body');
    ok('es: verdict in Spanish, the slip named, "del problema"', fb.includes('Vuelve a mirar la línea 1') && fb.includes('Parece un desliz con la propiedad distributiva. La línea 1 no sale del problema.'), fb.slice(0, 200));
    ok('es: built-in hint in Spanish', fb.includes('qué términos del grupo multiplica'), fb.slice(0, 300));
    await page.click('text=Todavía no lo entiendo');
    await page.waitForSelector('text=Pista 2');
    ok('es: nudge in Spanish, with the line named in Spanish', (await text(page, '#feedback-body')).includes('Mira la línea 1'));
    await page.fill('#line-0', '2x + 6 = 14');
    ok('es: editing marks results stale in Spanish', (await text(page, '#feedback-body')).includes('Cambiaste tu trabajo'));
    await page.fill('#line-1', '2x = 8');
    await page.fill('#line-2', 'x = 4');
    await page.click('#btn-check');
    fb = await text(page, '#feedback-body');
    ok('es: finished work in Spanish', fb.includes('Todos los pasos están bien') && fb.includes('Explica un paso con tus propias palabras'), fb.slice(0, 300));
    ok('es: session chips in Spanish', (await text(page, '#session')).includes('1 error encontrado y arreglado'));
    await page.click('#btn-clear');
    await page.fill('#line-0', '2x + 6 =');
    await page.click('#btn-check');
    ok('es: engine message in Spanish', (await text(page, '#feedback-body')).includes('Un lado de esta línea está vacío'));
    await page.click('#tab-word');
    ok('es: word problem story in Spanish', (await text(page, '#problem-line')).includes('Maya tiene $25 ahorrados'));
    await page.click('#tab-quadratic');
    const quadEs = await text(page, '#topic-body');
    ok('es: a named method is shown in Spanish', quadEs.includes('completando el cuadrado') && !quadEs.includes('by completing'), quadEs.slice(0, 300));
    await page.click('#tab-system');
    const sysEs = await text(page, '#topic-body');
    ok('es: systems are shown in Spanish', sysEs.includes('Resuelve el sistema: y = 2x + 1, x + y = 7') && !sysEs.includes('the system') && !sysEs.includes(' and '), sysEs.slice(0, 300));
    await page.click('#tab-custom');
    await page.fill('#custom-problem', 'Resuelve (x^2 - 4)/(x - 2) = 4');
    await useTyped(page);
    await page.fill('#line-0', 'x + 2 = 4');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'x = 2');
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=Pista 1');
    const exEs = await text(page, '#feedback-body');
    ok('es: an excluded value in the answer is explained in Spanish', exEs.includes('La línea 2 incluye un número que no funciona en el problema original'), exEs.slice(0, 200));
    await page.fill('#custom-problem', 'Resuelve (x^2 - 4)/(x - 2) = x + 2');
    await useTyped(page);
    await page.fill('#line-0', 'x ≠ 2');
    await page.click('#btn-check');
    const allButEs = await text(page, '#feedback-body');
    ok('es: every number except an excluded value finishes in Spanish', allButEs.includes('tu última línea muestra qué números funcionan'), allButEs.slice(0, 200));
    await page.fill('#custom-problem', 'Resuelve x² + 4 = 0');
    await useTyped(page);
    await page.fill('#line-0', 'x = ±√(−4)');
    await page.click('#btn-check');
    const sqrtEs = await text(page, '#feedback-body');
    ok('es: a square root of a negative number asks its question in Spanish', sqrtEs.includes('¿Qué te dice un número negativo dentro de la raíz cuadrada sobre las soluciones?'), sqrtEs.slice(0, 200));
    await page.fill('#custom-problem', 'Factoriza x^2 + 49');
    await useTyped(page);
    await page.fill('#line-0', 'no se puede factorizar');
    await page.click('#btn-check');
    const primeEs = await text(page, '#feedback-body');
    ok('es: "no se puede factorizar" for x² + 49 finishes in Spanish', primeEs.includes('Todos los pasos están bien, y tu última línea muestra que no se puede factorizar. ¡Lo resolviste!') && !primeEs.includes('Está factorizado'), primeEs.slice(0, 200));
    await page.fill('#line-0', 'primo');
    await page.click('#btn-check');
    const primoEs = await text(page, '#feedback-body');
    ok('es: "primo" for x² + 49 shows the same Spanish message', primoEs.includes('Todos los pasos están bien, y tu última línea muestra que no se puede factorizar. ¡Lo resolviste!'), primoEs.slice(0, 200));
    await page.fill('#custom-problem', 'Resuelve 3x − 7 = 11');
    await useTyped(page);
    await page.fill('#line-0', '3x = 18');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'x = 6');
    await page.click('#btn-check');
    ok('es: problem typed in Spanish is solved', (await text(page, '#feedback-body')).includes('Todos los pasos están bien'));
    await page.click('#lang-toggle');
    ok('es: switches back to English', (await text(page, 'h1')).includes('Algebra Step Checker') && (await text(page, '#feedback-body')).includes('Every step checks out'));
    ok('es: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx } = await newPage(browser, { mock: true, query: '?lang=es' });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    ok('es: ?lang=es opens in Spanish', (await text(page, '#ai-pill')) === 'Tutor de IA: activo');
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=Del tutor de IA');
    const calls = await page.evaluate(() => window.__calls);
    const hint = calls.filter((c) => c.kind === 'hint1').pop();
    ok('es: AI coach asked to write in Spanish', !!hint && hint.input.includes('simple Spanish') && hint.input.includes('la línea 2'), hint && hint.input.slice(0, 100));
    await ctx.close();
  }

  // ------------------------------------------------ 3. AI coach server (server/index.js, Anthropic API mocked)
  {
    const { createServer } = require('../server/index.js');
    const upstream = [];
    const reply = (text) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }] });
    const client = {
      messages: { create: async (params) => { upstream.push(params); return reply('{"misconception":"distribute-partial","message":"In line 1, which terms inside the parentheses does the 2 multiply?"}'); } },
      beta: { messages: { create: async (params) => { upstream.push(params); return reply('{"misconception":"other","message":"unused"}'); } } }
    };
    const server = createServer({ client, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), classes: false });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await page.route('https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(MATHJS) }));
    await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    const requests = [];
    page.on('request', (rq) => { if (rq.url().includes('/api/coach') && rq.method() === 'POST') requests.push(JSON.parse(rq.postData() || '{}')); });
    await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    ok('server: pill says the AI coach is on', (await text(page, '#ai-pill')).includes('AI coach: on'), await text(page, '#ai-pill'));
    ok('server: photo box shown (server reads images)', !(await page.$eval('#photo', (el) => el.hidden)));
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=From the AI coach');
    const fb = await text(page, '#feedback-body');
    ok('server: AI hint shown through /api/coach', fb.includes('which terms inside the parentheses does the 2 multiply'), fb.slice(0, 300));
    ok('server: request names the task and carries the prompt', requests.length > 0 && requests[0].task === 'hint' && requests[0].prompt.includes('SECRET'), requests[0] && requests[0].task);
    ok('server: hint went to the quick model', upstream.length > 0 && upstream[0].model === 'claude-haiku-4-5', upstream[0] && upstream[0].model);
    await page.check('#teacher-toggle');
    ok('server: teacher view names the coach server', (await text(page, '#teacher')).includes('on (coach server)'));
    ok('server: class totals off here, so no class controls', await page.$eval('#class-toggle', (el) => el.hidden) && !(await text(page, '#teacher')).includes('Class totals'));
    ok('server: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    await new Promise((r) => server.close(r));
  }

  // ------------------------------------------------ 3b. Class totals: a teacher makes a class, students practice, the dashboard counts
  {
    const os = require('os');
    const { createServer } = require('../server/index.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-e2e-classes-'));
    const server = createServer({
      client: null, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
      classes: { file: path.join(dir, 'classes.json'), max: 50, createLimit: { max: 20, windowMs: 3600000 }, eventLimit: { max: 500, windowMs: 300000 } }
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const errors = [];

    // The teacher makes a class.
    const T1 = await serverPage(browser, base + '/teacher');
    const tp = T1.page;
    await tp.waitForSelector('#btn-make');
    ok('class: teacher page says what is kept and for how long', (await text(tp, '#t-main')).includes('No names, accounts or student work') && (await text(tp, '#t-main')).includes('30 days'));
    await tp.click('#btn-make');
    await tp.waitForSelector('#made-code');
    const code = (await text(tp, '#made-code')).trim();
    const studentUrl = await tp.inputValue('#student-link');
    const privateUrl = await tp.inputValue('#private-link');
    const key = decodeURIComponent(privateUrl.split('&k=')[1] || '');
    ok('class: a 6-character code, a student link and a private dashboard link', /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/.test(code) &&
      studentUrl === base + '/?class=' + code && privateUrl.startsWith(base + '/teacher#c=' + code + '&k=') && key.length >= 22, [code, studentUrl, privateUrl]);
    ok('class: the teacher is told to save the private link', (await text(tp, '.t-keep')).includes('Save this link now'));
    await tp.screenshot({ path: path.join(SHOTS, 'teacher-made.png'), fullPage: true });
    errors.push(...T1.errors);
    await T1.ctx.close();

    const totals = async () => (await (await fetch(base + '/api/class/' + code + '/totals', { headers: { authorization: 'Bearer ' + key } })).json()).periods['7'];
    const waitTotals = async (pred) => {
      let last;
      for (let i = 0; i < 40; i++) { last = await totals(); if (pred(last)) return last; await new Promise((r) => setTimeout(r, 100)); }
      return last;
    };

    // A student opens the teacher's link and practices.
    const S1 = await serverPage(browser, studentUrl);
    const sp = S1.page;
    await sp.waitForSelector('#class-leave');
    const bar = await text(sp, '#class-bar');
    ok('class: the student link joins the class, and the bar says what the teacher sees', bar.includes('Class ' + code + '.') && bar.includes('not your name or your work'), bar);
    ok('class: no "Join a class" button while in a class; the teacher link is in the footer', await sp.$eval('#class-toggle', (el) => el.hidden) && !(await sp.$eval('#class-teacher-link', (el) => el.hidden)));
    await sp.click('#btn-check');                                   // the untouched sample: not counted
    await sp.fill('#line-0', '2x + 6 = 14');
    await sp.fill('#line-1', '2x = 8');
    await sp.fill('#line-2', 'x = 4');
    await sp.click('#btn-check');                                   // fixed the sample: finished, but its planted mistake isn't the student's
    await sp.waitForSelector('text=Every step checks out');
    let tot = await waitTotals((w) => w.finished['lin-1'] === 1);
    ok('class: finishing a problem is counted', tot.finished['lin-1'] === 1, tot);
    ok('class: the mistake planted in the sample is not counted', !tot.mistakes['distribute-partial'], tot.mistakes);

    await sp.click('text=Solve 5x − 7 = 3x + 9');
    await sp.fill('#line-0', '2x − 7 = 9');
    await sp.press('#line-0', 'Enter');
    await sp.fill('#line-1', '2x = 2');
    await sp.click('#btn-check');
    await sp.waitForSelector('#row-1.is-wrong');
    await sp.click('text=Solve −3(x − 4) + 2x = 10');               // moving on: lin-2 counts as not finished, with its mistake
    tot = await waitTotals((w) => w.unfinished['lin-2'] === 1);
    ok('class: a problem left after a check counts as not finished, with its mistake type', tot.unfinished['lin-2'] === 1 && tot.mistakes['move-term-sign'] === 1, tot);

    await sp.fill('#line-0', '−3x − 12 + 2x = 10');
    await sp.click('#btn-check');
    await sp.waitForSelector('#row-0.is-wrong');
    // The student switches away from the page: counted as not finished at once (sendBeacon) ...
    await sp.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    tot = await waitTotals((w) => w.unfinished['lin-3'] === 1);
    ok('class: leaving the page counts the problem as not finished', tot.unfinished['lin-3'] === 1 && tot.mistakes['distribute-negative'] === 1, tot);
    // ... then comes back and finishes: the count moves to finished.
    await sp.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const lin3 = ['−3x + 12 + 2x = 10', '−x + 12 = 10', '−x = −2', 'x = 2'];
    for (let i = 0; i < lin3.length; i++) {
      await sp.fill('#line-' + i, lin3[i]);
      if (i < lin3.length - 1) await sp.press('#line-' + i, 'Enter');
    }
    await sp.click('#btn-check');
    await sp.waitForSelector('text=Every step checks out');
    tot = await waitTotals((w) => w.finished['lin-3'] === 1);
    ok('class: coming back and finishing moves the count to finished', tot.finished['lin-3'] === 1 && !tot.unfinished['lin-3'] && tot.mistakes['distribute-negative'] === 1, tot);
    await sp.check('#teacher-toggle');
    ok('class: teacher view shows the class being counted', (await text(sp, '#teacher')).includes('counting for class ' + code));
    await sp.uncheck('#teacher-toggle');

    await sp.click('#class-leave');
    ok('class: leaving the class says so and takes the code out of the address', (await text(sp, '#class-bar')).includes('You left class ' + code) && !sp.url().includes('class=') &&
      !(await sp.$eval('#class-toggle', (el) => el.hidden)));
    await sp.click('text=Solve (2/3)x − 4 = 6');
    await sp.fill('#line-0', '(2/3)x = 10');
    await sp.press('#line-0', 'Enter');
    await sp.fill('#line-1', 'x = 15');
    await sp.click('#btn-check');
    await sp.waitForSelector('text=Every step checks out');
    await new Promise((r) => setTimeout(r, 500));
    tot = await totals();
    ok('class: after leaving, nothing more is counted', !tot.finished['lin-4'], tot.finished);
    await sp.setViewportSize({ width: 390, height: 844 });
    await sp.click('#class-toggle');
    await sp.screenshot({ path: path.join(SHOTS, 'phone-class-form.png') });
    errors.push(...S1.errors);
    await S1.ctx.close();

    // Another student types the code.
    const S2 = await serverPage(browser, base + '/');
    const s2 = S2.page;
    await s2.waitForSelector('#class-toggle:not([hidden])');
    await s2.click('#class-toggle');
    await s2.fill('#class-code', 'abc');
    await s2.press('#class-code', 'Enter');
    ok('class: a code in the wrong shape gets a kind message', (await text(s2, '#class-msg')).includes('6 letters and numbers'));
    await s2.fill('#class-code', code === 'ZZZZZZ' ? 'YYYYYY' : 'ZZZZZZ');
    await s2.click('#class-join');
    await s2.waitForSelector('text=We can’t find that class code');
    ok('class: an unknown code is explained', (await s2.getAttribute('#class-code', 'aria-invalid')) === 'true');
    await s2.fill('#class-code', code.slice(0, 3).toLowerCase() + '-' + code.slice(3).toLowerCase());
    await s2.click('#class-join');
    await s2.waitForSelector('#class-leave');
    ok('class: a typed code joins (lower case and a dash are fine) and goes into the address', s2.url().includes('class=' + code));
    await s2.click('#lang-toggle');
    const esBar = await text(s2, '#class-bar');
    ok('class: the class bar in Spanish', esBar.includes('Clase ' + code + '.') && esBar.includes('Tu maestro ve los totales de toda la clase') && (await text(s2, '#class-leave')) === 'Salir de la clase', esBar);
    errors.push(...S2.errors);
    await S2.ctx.close();

    // The dashboard.
    const T2 = await serverPage(browser, privateUrl);
    const dp = T2.page;
    await dp.waitForSelector('#t-mistakes');
    const tiles = await dp.$$eval('.t-tile__value', (els) => els.map((e) => e.textContent));
    ok('dashboard: tiles show 2 finished, 1 not finished, 67% finished', tiles.join('|') === '2|1|67%', tiles.join('|'));
    const mistakes = await dp.$$eval('#t-mistakes tbody th', (els) => els.map((e) => e.textContent));
    ok('dashboard: the mistake types the students made, and not the sample\'s', mistakes.includes('Moved a term to the other side without changing its sign') &&
      mistakes.includes('Sign error with a negative and parentheses') && !mistakes.includes('Distributed to only part of the parentheses'), mistakes.join(' | '));
    const firstProblem = await text(dp, '#t-problems tbody tr:first-child th');
    ok('dashboard: the problem left unfinished most often comes first', firstProblem.includes('Solve 5x − 7 = 3x + 9') && firstProblem.includes('Equations'), firstProblem);
    ok('dashboard: h1 names the class, and the student link is there to share', (await text(dp, 'h1')) === 'Class ' + code && (await dp.inputValue('#student-link')) === studentUrl);
    await dp.click('#period-30');
    ok('dashboard: the 30-day view', (await dp.getAttribute('#period-30', 'aria-pressed')) === 'true' && (await dp.$$eval('.t-tile__value', (els) => els.map((e) => e.textContent))).join('|') === '2|1|67%');
    await dp.screenshot({ path: path.join(SHOTS, 'teacher-dashboard.png'), fullPage: true });
    await dp.click('#btn-delete');
    ok('dashboard: delete asks first, with Cancel focused', await dp.evaluate(() => document.activeElement && document.activeElement.id === 'btn-delete-no'));
    await dp.click('#btn-delete-yes');
    await dp.waitForSelector('#deleted-title');
    ok('dashboard: delete all removes the class from the server', (await text(dp, '#deleted-title')).includes('Class ' + code + ' is deleted') &&
      (await fetch(base + '/api/class/' + code)).status === 404 && !fs.readFileSync(path.join(dir, 'classes.json'), 'utf8').includes(code));
    await dp.goto(privateUrl);
    await dp.waitForSelector('#problem-title');
    ok('dashboard: the old link says the class is gone', (await text(dp, '#problem-title')).includes('doesn’t exist anymore'));
    errors.push(...T2.errors);
    await T2.ctx.close();

    // Phone and dark mode: a class with a little data.
    const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
    const post = (b) => fetch(base + '/api/class/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ code: made.code }, b)) });
    await post({ problem: 'quad-6', outcome: 'unfinished', mistakes: ['neg-b-dropped', 'discriminant-sign'] });
    await post({ problem: 'quad-6', outcome: 'finished', mistakes: ['discriminant-sign'] });
    await post({ problem: 'word-2', outcome: 'finished', mistakes: ['rate-start-swap'] });
    await post({ problem: 'custom', outcome: 'unfinished', mistakes: ['arithmetic'] });
    server.classes.flush();
    const dash = base + '/teacher#c=' + made.code + '&k=' + encodeURIComponent(made.key);
    const P = await serverPage(browser, dash, { viewport: { width: 390, height: 844 }, scale: 2 });
    await P.page.waitForSelector('#t-mistakes');
    ok('dashboard phone: no horizontal scroll', !(await P.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)));
    await P.page.screenshot({ path: path.join(SHOTS, 'teacher-phone.png'), fullPage: true });
    errors.push(...P.errors);
    await P.ctx.close();
    const K = await serverPage(browser, dash, { dark: true });
    await K.page.waitForSelector('#t-mistakes');
    await K.page.screenshot({ path: path.join(SHOTS, 'teacher-dark.png'), fullPage: true });
    errors.push(...K.errors);
    await K.ctx.close();

    ok('class: no page errors', errors.length === 0, errors.join(' | '));
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // ------------------------------------------------ 4. Screenshots: phone light/dark, desktop dark
  {
    const { page, ctx } = await newPage(browser, { mock: true, viewport: { width: 390, height: 844 }, scale: 2 });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    await page.screenshot({ path: path.join(SHOTS, 'phone-light-top.png') });
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=From the AI coach');
    await page.screenshot({ path: path.join(SHOTS, 'phone-light-full.png'), fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    ok('phone: no horizontal scroll', !overflow);
    await ctx.close();
  }
  {
    const { page, ctx } = await newPage(browser, { mock: true, viewport: { width: 390, height: 844 }, scale: 2, dark: true });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=From the AI coach');
    await page.screenshot({ path: path.join(SHOTS, 'phone-dark-full.png'), fullPage: true });
    await ctx.close();
  }
  {
    const { page, ctx } = await newPage(browser, { dark: true });
    await page.screenshot({ path: path.join(SHOTS, 'desktop-dark-sample.png'), fullPage: true });
    await ctx.close();
  }

  // ------------------------------------------------ 4b. Explore with pictures (V2): the picture helper on the student page
  // A full flow with the mouse, then with the keyboard only; the two-way highlight; a zero pair writing a new line;
  // the feedback for each kind of guess; "Show another way"; a break with a fake clock; a quick check; the why
  // question with and without the AI coach; Spanish; the teacher view; nothing stored or sent; phone, contrast,
  // forced colors and reduced motion.
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const requests = [];
    page.on('request', (r) => { if (!/fonts\.(googleapis|gstatic)\.com/.test(r.url())) requests.push(r.method() + ' ' + r.url()); });
    ok('explore: no "Explore with pictures" on the opening sample work (an equation)', !(await exView(page)).entry);
    await pickProblem(page, '3x + 5 − x + 2');
    let v = await exView(page);
    const entryPlace = await page.evaluate(() => { const b = document.getElementById('btn-explore'); return b.parentElement.className + '|' + (b.previousElementSibling || {}).id + '|' + b.textContent; });
    ok('explore: on a like-terms problem the button shows in step 2, next to "Load sample work"', v.entry && entryPlace === 'sheet-actions|btn-sample|Explore with pictures', entryPlace);
    await page.click('#btn-check');
    ok('explore: after a Check on the empty sheet the feedback box offers the pictures too', (await page.$eval('#btn-explore-fb', (b) => b.textContent)) === 'Explore with pictures');
    await page.click('#btn-explore-fb');
    v = await exView(page);
    ok('explore: the panel opens under the lines with "Tap a term with an x.", focus on the prompt, the terms as chips and no picture yet',
      v.open && !v.entry && v.prompt === 'Tap a term with an x.' && v.focus === 'prompt' && v.chips.map((c) => c.text).join(' ') === '3x 5 −x 2' && !v.pic &&
      await page.evaluate(() => { const e = document.getElementById('explore'); return e.previousElementSibling.id === 'explore-offer' && e.parentElement.querySelector('.sheet-tools').compareDocumentPosition(e) === Node.DOCUMENT_POSITION_FOLLOWING; }), JSON.stringify(v));
    const bar = await page.$eval('.explore-chips', (b) => b.getAttribute('role') + '|' + b.getAttribute('aria-label') + '|' + document.getElementById(b.getAttribute('aria-describedby')).textContent);
    ok('explore: the chips are one toolbar named "Terms of the problem" with one Tab stop, each named in words ("negative x"), with a keyboard hint',
      bar === 'toolbar|Terms of the problem|Use the arrow keys to move between terms. Press Enter to pick one.' && v.chips.map((c) => c.tab).join() === '0,-1,-1,-1' && v.chips[2].label === 'negative x', bar + ' ' + JSON.stringify(v.chips));
    ok('explore: only the panel\'s own status line speaks while it is open (the feedback box goes quiet)', v.lives.join() === 'explore-status' && v.feedbackLive === 'off', JSON.stringify([v.lives, v.feedbackLive]));
    await tapChip(page, '5');
    v = await exView(page);
    ok('explore: a number tapped first gets a kind sentence and the labeled shapes; the prompt stays the same',
      v.notes.join(' | ') === '5 is just a number. It has no x. | Look at the shapes. x tiles are long, and number tiles are small squares.' && v.pic === 'shapes' && v.prompt === 'Tap a term with an x.' &&
      v.status === '5 is just a number. It has no x. Look at the shapes. x tiles are long, and number tiles are small squares.', JSON.stringify(v));
    await tapChip(page, '3x');
    v = await exView(page);
    ok('explore: tapping 3x says why and starts sorting, with term groups that hold only what was sorted', v.notes[0] === 'Yes, 3x has x in it.' && v.prompt === 'Now tap the other terms that go with 3x.' &&
      v.pic === 'termGroups' && v.hits.length === 4 && (await page.$eval('#explore-pic-words', (p) => p.textContent)) === 'Term groups. Not sorted yet: 5, negative x, 2. x terms: 3 x.', JSON.stringify(v));
    await pickTile(page, '−x');   // the button over −x in the "Not sorted yet" tray
    v = await exView(page);
    ok('explore: the buttons over the picture work too: −x joins 3x, and "Sort the rest for me" appears after one kind by hand',
      v.notes.join(' | ') === 'Yes, −x goes with them. | You found every term that goes with 3x.' && v.prompt === 'Now tap a number term.' && v.buttons.includes('Sort the rest for me'), JSON.stringify(v));
    await tapChip(page, '5');
    await tapChip(page, '2');
    v = await exView(page);
    let m = await marks(page, 1);
    ok('explore: sorting by hand writes the grouped line as line 1, checked by the engine: the usual check mark plus "Written with the pictures"',
      v.lines.join(' | ') === EX13_LINES[0] && isOkMark(m[0]) && v.badges.join() === 'badge-0:Written with the pictures' && v.notes.includes('Line 1 shows the same terms in groups.') &&
      (await page.$eval('#line-0', (i) => i.getAttribute('aria-describedby'))) === 'badge-0', JSON.stringify(v) + JSON.stringify(m));
    ok('explore: then the guess: how many x tiles will be left, positive or negative, as a number box and three labeled choices',
      v.prompt === 'How many x tiles will be left after the zero pairs go? Will they be positive or negative?' && v.pic === 'tiles' && v.focus === 'guess' &&
      (await page.$$eval('.explore-sign', (ls) => ls.map((l) => l.textContent).join('|'))) === 'Positive|Negative|None left' &&
      (await page.$eval('label[for="explore-count"]', (l) => l.textContent)) === 'Number of tiles', JSON.stringify(v));
    const panelWords = () => page.evaluate(() => { const e = document.getElementById('explore'); return e.textContent + ' ' + Array.from(e.querySelectorAll('[aria-label]')).map((x) => x.getAttribute('aria-label')).join(' '); });
    ok('explore: no total before the line: nothing in the panel says 2x before a line holds it', !/\b2 ?x\b/.test(await panelWords()), await panelWords());
    await page.click('#explore [data-fk="guess-go"]');
    ok('explore: a guess without a number gets "Type a number first."', (await exView(page)).notes.join() === 'Type a number first.');
    await guessTiles(page, 2, 1);
    v = await exView(page);
    const rp = await page.$eval('#explore [data-fk="removePair"]', (b) => ({ dis: b.getAttribute('aria-disabled'), by: b.getAttribute('aria-describedby'), tab: b.tabIndex, disabled: b.disabled }));
    ok('explore: after the guess no verdict yet ("Let’s find out"), and "Remove pair" stays focusable with aria-disabled and its reason in words',
      v.notes.join() === 'Let’s find out. Remove the zero pairs and watch.' && v.prompt.startsWith('A tile and a minus tile of the same shape make 0.') && rp.dis === 'true' && rp.by === 'explore-prompt' && rp.tab === 0 && !rp.disabled && v.focus.startsWith('hit:'),
      JSON.stringify(v) + JSON.stringify(rp));
    await page.click('#explore [data-fk="removePair"]', { force: true });   // aria-disabled, so Playwright would wait for it
    ok('explore: pressing it then only says how (nothing is written)', (await exView(page)).lines.length === 1 && (await exView(page)).notes.join().startsWith('A tile and a minus tile'));
    await pickTile(page, '3x');
    await pickTile(page, '−x');
    v = await exView(page);
    ok('explore: picking 3x and −x presses their buttons (check icons) and outlines their tiles; focus goes to "Remove pair", now usable',
      v.hits.filter((x) => x.pressed && x.check).length === 2 && v.marked.filter((id) => id === 't0.0').length === 3 && v.marked.filter((id) => id === 't0.1').length === 1 &&
      v.focus === 'removePair' && (await page.$eval('#explore [data-fk="removePair"]', (b) => b.getAttribute('aria-disabled'))) === null && (await page.$$eval('#explore-pic .pic-pair', (x) => x.length)) === 1, JSON.stringify(v));
    await page.click('#explore [data-fk="removePair"]');
    v = await exView(page);
    m = await marks(page, 2);
    ok('explore: the zero pair writes a NEW line 2 (line 1 stays), with the usual check mark and the badge', v.lines.join(' | ') === EX13_LINES.slice(0, 2).join(' | ') && m.every(isOkMark) &&
      v.badges.length === 2 && v.notes[0] === 'Zero pair removed. Line 2 shows what is left.', JSON.stringify(v) + JSON.stringify(m));
    ok('explore: only now, with the line on the sheet, the explanation tied to the guess', v.notes[1] === 'You guessed 2, and the tiles show 2. Each zero pair made 0.' &&
      v.prompt === 'Now let’s look at the unit tiles. How many unit tiles are there in all?' && !(await page.$('.explore-signs')), JSON.stringify(v));
    ok('explore: no total before the line: nothing says 7 before line 3', !/(^|[^0-9])7([^0-9]|$)/.test(await panelWords()));
    await guessTiles(page, 7);
    v = await exView(page);
    ok('explore: units all positive: "Put them together" instead of zero pairs, as the bold prompt (said once), with focus on that button',
      v.prompt === 'Let’s find out. Put the tiles together and count.' && v.notes.length === 0 && v.buttons.includes('Put them together') && v.focus === 'join' && v.status === v.prompt, JSON.stringify(v));
    await exBtn(page, 'join');
    v = await exView(page);
    m = await marks(page, 3);
    ok('explore: the last line is written with the pictures and the work is finished, with the usual marks and feedback',
      v.lines.join(' | ') === EX13_LINES.join(' | ') && m.every(isOkMark) && v.badges.length === 3 && (await text(page, '#feedback-body')).includes('Every step checks out') &&
      v.notes.join(' | ') === 'Line 3 shows them as one term. | You guessed 7, and the tiles show 7. You counted every tile. | It’s fully simplified, and every step is correct.', JSON.stringify(v));
    ok('explore: lines the pictures write count a finish but not a check (the student pressed Check once)', (await text(page, '#session')).includes('1 check') && (await text(page, '#session')).includes('1 problem finished'), await text(page, '#session'));
    ok('explore: the last question, with the reasons as buttons and focus on the first', v.prompt === 'Last question: why do 3x and −x go together?' && v.focus.startsWith('why:') &&
      (await page.$$eval('#explore [data-fk^="why:"]', (b) => b.length)) === 4, JSON.stringify(v));
    ok('explore: the question is read once: by the group of reasons focus moves into (named by the prompt), not on the status line too',
      !v.status.includes('Last question') && (await page.$eval('#explore .explore-choices', (g) => g.getAttribute('aria-labelledby'))) === 'explore-prompt', v.status);
    ok('explore: no "Show another way" under the reasons (it would look like one more answer)', !v.buttons.includes('Show another way'), JSON.stringify(v.buttons));
    ok('explore: at the finish, one own-words box and one "Try another problem" on the page: the feedback box leaves out its own while the panel has them',
      !(await page.$('#explain-text')) && (await text(page, '#feedback-body')).includes('Every step checks out'), await text(page, '#feedback-body'));
    // by keyboard: focus stays on that reason, inside the group the new prompt names
    await page.focus('#explore [data-fk="why:next"]');
    await page.keyboard.press('Enter');
    v = await exView(page);
    ok('explore: a first reason that isn\'t it gets a kind hint and one more try', v.notes.join() === 'Where a term sits doesn’t matter. Look at the letter and power of each one.' && v.prompt === 'Try once more. Which reason is about the kind of term?', JSON.stringify(v));
    ok('explore: the retry question is read once: by the group of reasons focus stays in (named by the prompt), not on the status line too',
      v.focus === 'why:next' && v.status === 'Where a term sits doesn’t matter. Look at the letter and power of each one.' &&
      (await page.evaluate(() => document.activeElement.closest('[role="group"]').getAttribute('aria-labelledby'))) === 'explore-prompt', JSON.stringify(v));
    await exBtn(page, 'why:sign');
    v = await exView(page);
    ok('explore: after 2 tries the reason is shown; then the own-words box with the offline note (no AI coach here) and no AI button',
      v.notes.join(' | ') === 'Signs don’t decide it. Look at the letter and power of each one. | Here is the reason: They are both x terms, so they count the same thing.' &&
      v.focus === 'own' && (await text(page, '#explore')).includes('Write your reason, then compare it with your class notes.') && !v.buttons.includes('Check my reason') &&
      v.buttons.includes('Try another problem') && v.buttons.includes('Stop for today') && (await page.$eval('label[for="explore-own"]', (l) => l.textContent)) === 'Say it in your own words (optional)', JSON.stringify(v));
    ok('explore: at the end, one textarea and one "Try another problem" on the whole page', v.textareas === 1 && v.nextButtons === 1, JSON.stringify([v.textareas, v.nextButtons]));
    ok('explore: the end keeps a bold line: the work is finished', v.prompt === 'It’s fully simplified, and every step is correct.', v.prompt);
    ok('explore: at the end "Show another way" is offered again', v.buttons.includes('Show another way'), JSON.stringify(v.buttons));
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    const rows = ['Explored from the problem', 'First tap: 5 (number term) → shapes', 'Sorting: no slips', 'x terms: guessed 2 (right) on the tiles, result 2; 1 zero pair by hand',
      'number terms: guessed 7 (right) on the tiles, result 7', 'Lines 1–3 written with the pictures', 'Why question: reason shown after 2 tries', 'Finished with the pictures',
      'Explore problems finished this visit: 1'];
    ok('teacher view: the Explore section (English) says how the pictures went, and the line table marks the lines written with the pictures',
      tv.includes('Explore with pictures') && rows.every((r) => tv.includes(r)) && (tv.match(/written with the pictures/g) || []).length >= 3, rows.filter((r) => !tv.includes(r)).join(' | ') + ' // ' + tv.slice(-900));
    await page.uncheck('#teacher-toggle');
    // the student edits a line the pictures wrote: its badge goes, and the panel waits for Check
    await page.fill('#line-2', '7 + 2x');
    v = await exView(page);
    ok('explore: editing a written line takes its badge away, and the panel waits for Check (nothing is judged early)', v.badges.length === 2 && !v.badges.some((b) => b.startsWith('badge-2')) &&
      v.prompt === 'Line 3 changed. Press Check my work to keep going with the pictures.' && !v.buttons.includes('Try another problem'), JSON.stringify(v));
    await page.click('#btn-check');
    ok('explore: after Check the panel goes on', (await exView(page)).buttons.includes('Try another problem') && (await marks(page, 3)).every(isOkMark));
    const stored = await page.evaluate(async () => ({ local: Object.keys(localStorage), session: sessionStorage.length, idb: indexedDB.databases ? (await indexedDB.databases()).length : 0 }));
    ok('explore: nothing stored: localStorage holds only the teacher-view switch, sessionStorage is empty, no IndexedDB', stored.local.join() === 'stepcheck-teacher' && stored.session === 0 && stored.idb === 0, JSON.stringify(stored));
    ok('explore: no network requests during the whole flow', requests.length === 0, requests.join(' | '));
    await exBtn(page, 'stop');
    v = await exView(page);
    ok('explore: "Stop for today" closes the panel and focus goes back to the button (or Check when there is nothing left to explore)', !v.open && ['btn-explore', 'btn-check'].includes(v.focus) && v.feedbackLive === 'polite', JSON.stringify(v));
    ok('explore: with the panel closed, the feedback box has its own-words box and "Try another problem" again', !!(await page.$('#explain-text')) && v.textareas === 1 && v.nextButtons === 1, JSON.stringify([v.textareas, v.nextButtons]));
    ok('explore: no page errors (mouse flow)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Two-way highlight, "Show another way" and where focus goes; the light screenshot and the selected style's contrast
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await pickProblem(page, '3x + 5 − x + 2');
    await page.click('#btn-explore');
    await tapChip(page, '3x');
    await tapChip(page, '−x');
    await exBtn(page, 'sortRest');
    let v = await exView(page);
    ok('explore: "Sort the rest for me" sorts the other kinds and writes the grouped line', v.lines.join() === EX13_LINES[0] && v.pic === 'tiles' && (await marks(page, 1)).every(isOkMark), JSON.stringify(v));
    await tapChip(page, '3x');
    v = await exView(page);
    const c3 = v.chips.find((c) => c.text === '3x'), h3 = v.hits.find((x) => x.id === c3.id);
    ok('explore: before the guess, the chip 3x outlines itself (dashed edge), the button over its tiles and all 3 of its tiles, but nothing is shown as picked (no pressed state, no check)',
      c3.outlined && !c3.pressed && !c3.check && h3.outlined && !h3.pressed && !h3.check && h3.label === 'Tiles for 3 x' && v.outlinedTiles.join() === [c3.id, c3.id, c3.id].join() && !v.marked.length &&
      v.notes.join() === 'Picked 3x: 3 x tiles.', JSON.stringify(v));
    await pickTile(page, '−x');
    v = await exView(page);
    const cx = v.chips.find((c) => c.text === '−x');
    ok('explore: the tiles of −x outline its chip and let go of 3x (1 tile outlined)', cx.outlined && !cx.pressed && !v.chips.find((c) => c.text === '3x').outlined && v.outlinedTiles.join() === cx.id &&
      v.hits.filter((x) => x.pressed || x.outlined).length === 1, JSON.stringify(v));
    // the same from the keyboard: arrows move along the toolbar (roving tabindex), Enter picks
    await page.focus('.explore-chip[tabindex="0"]');
    const before = await page.evaluate(() => document.activeElement.textContent);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('End');
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    const moved = await page.evaluate(() => ({ text: document.activeElement.textContent, tabs: Array.from(document.querySelectorAll('.explore-chip')).map((b) => b.tabIndex).join() }));
    await page.keyboard.press('Enter');
    v = await exView(page);
    ok('explore: chips by keyboard: Home, End and the arrows move one Tab stop along; Enter taps and the chip stays focused',
      moved.text === '−x' && moved.tabs === '-1,0,-1,-1' && v.focus === 'chip:' + cx.id && v.chips.find((c) => c.text === '−x').outlined, before + ' ' + JSON.stringify(moved) + JSON.stringify(v));
    await page.keyboard.press('Space');
    ok('explore: Space taps too', (await exView(page)).notes.join() === 'Picked −x: 1 negative x tile.');
    // "Show another way" before the guess: only pictures that put terms together, and the guess follows the picture
    await exBtn(page, 'another');
    v = await exView(page);
    ok('explore: "Show another way" shows the same terms on a number line, focus on the picture; the prompt and the guess follow it (where do you end up, a slider)',
      v.pic === 'numberLine' && v.focus === 'pic' && v.notes.join() === 'Here are the same terms on a number line.' && v.lines.length === 1 && v.prompt === 'Where do you end up?' &&
      (await page.$eval('#explore [role="slider"]', (s) => s.getAttribute('aria-label') + '|' + s.getAttribute('aria-valuenow'))) === 'Your guess on the number line|0' &&
      (await page.$eval('#explore-pic-words', (p) => p.textContent)).endsWith('Where do you end up?'), JSON.stringify(v));
    ok('explore: "Where do you end up?" is read once: in the words of the picture focus moves to, not on the status line too',
      v.status === 'Here are the same terms on a number line.' && (await page.evaluate(() => document.activeElement.id === 'explore-pic' && document.activeElement.contains(document.getElementById('explore-pic-words')))), JSON.stringify([v.status, v.focus]));
    await exBtn(page, 'another');
    v = await exView(page);
    ok('explore: again: back to the tiles (term groups and shapes wait until after the guess), with the tile question and the number box',
      v.pic === 'tiles' && v.notes.join() === 'Here are the same terms as tiles.' && v.prompt === 'How many x tiles will be left after the zero pairs go? Will they be positive or negative?' &&
      !!(await page.$('#explore-count')), JSON.stringify(v));
    // the buttons sit on their tiles, and are laid out again (with the picture) when the width changes
    const fit = () => page.evaluate(() => ({ width: document.querySelector('#explore-pic .pic-frame').dataset.width, svg: Number(document.querySelector('#explore-pic svg').getAttribute('width')), hits: Array.from(document.querySelectorAll('.explore-hit')).map((b) => {
      const r = b.getBoundingClientRect(), tiles = Array.from(document.querySelectorAll('#explore-pic svg g.tile[data-term="' + b.dataset.term + '"]')).map((g) => g.getBoundingClientRect());
      return tiles.length > 0 && r.width >= 24 && r.height >= 24 && tiles.every((x) => x.left >= r.left - 0.5 && x.right <= r.right + 0.5 && x.top >= r.top - 0.5 && x.bottom <= r.bottom + 0.5);
    }) }));
    const wide = await fit();
    await page.setViewportSize({ width: 600, height: 900 });
    await page.waitForFunction((w) => document.querySelector('#explore-pic .pic-frame').dataset.width !== w, wide.width).catch(() => {});
    const narrow = await fit();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.waitForFunction((w) => document.querySelector('#explore-pic .pic-frame').dataset.width === w, wide.width).catch(() => {});
    ok('explore: the buttons over the picture cover their tiles, and are laid out again with the picture when the window gets narrower',
      wide.hits.length === 4 && wide.hits.every(Boolean) && narrow.hits.length === 4 && narrow.hits.every(Boolean) && Number(narrow.width) < Number(wide.width) && narrow.svg <= Number(narrow.width), JSON.stringify([wide, narrow]));
    await guessTiles(page, 2, 1);
    v = await exView(page);
    ok('explore: while the zero pairs are taken there is no "Show another way", so every step the prompt names has its button',
      !v.buttons.includes('Show another way') && v.buttons.includes('Remove pair') && v.prompt.endsWith('then press Remove pair.'), JSON.stringify(v.buttons));
    await pickTile(page, '3x');
    await pickTile(page, '−x');
    v = await exView(page);
    const p3 = v.chips.find((c) => c.text === '3x');
    ok('explore: a real pick (the zero pair) presses the chip and the button over its tiles, with check icons, and frames its tiles',
      p3.pressed && p3.check && !p3.outlined && v.hits.filter((x) => x.pressed && x.check).length === 2 && v.marked.filter((id) => id === p3.id).length === 3 && !v.outlinedTiles.length, JSON.stringify(v));
    await page.locator('section:has(#explore)').screenshot({ path: path.join(SHOTS, 'explore-light.png') });
    const sel = await page.evaluate(() => {
      const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
      const chip = document.querySelector('.explore-chip[aria-pressed="true"]'), hit = document.querySelector('.explore-hit[aria-pressed="true"]'), tick = hit.querySelector('.explore-hit__check');
      const tile = document.querySelector('#explore-pic g.tile.is-marked .tile__face');
      return { chipText: getComputedStyle(chip).color, chipBg: getComputedStyle(chip).backgroundColor, chipEdge: getComputedStyle(chip).borderTopColor, page: bgOf(chip.parentElement),
        hitEdge: getComputedStyle(hit).borderTopColor, hitW: getComputedStyle(hit).borderTopWidth, tick: getComputedStyle(tick).color, tickBg: getComputedStyle(tick).backgroundColor,
        tile: getComputedStyle(tile).stroke, tileW: getComputedStyle(tile).strokeWidth, focusRing: getComputedStyle(chip).outlineColor,
        label: getComputedStyle(document.querySelector('.explore-label')).color, labelBg: bgOf(document.querySelector('.explore-label')) };
    });
    const lowSel = (c) => {
      const low = [];
      if (!(contrast(c.chipText, c.chipBg) >= 4.5)) low.push('chip text ' + contrast(c.chipText, c.chipBg).toFixed(2));
      if (!(contrast(c.chipEdge, c.page) >= 3)) low.push('chip edge ' + contrast(c.chipEdge, c.page).toFixed(2));
      if (!(contrast(c.hitEdge, c.page) >= 3)) low.push('picked tiles\' frame ' + contrast(c.hitEdge, c.page).toFixed(2));
      if (!(contrast(c.tick, c.tickBg) >= 3)) low.push('check icon ' + contrast(c.tick, c.tickBg).toFixed(2));
      if (!(contrast(c.tile, c.page) >= 3)) low.push('outlined tile ' + contrast(c.tile, c.page).toFixed(2));
      if (!(contrast(c.label, c.labelBg) >= 4.5)) low.push('small label ' + contrast(c.label, c.labelBg).toFixed(2));
      return low;
    };
    ok('explore, light: the selected style clears contrast (chip text and the small labels 4.5:1; chip edge, the frame of the picked tiles, the check icon and the outlined tiles 3:1)', !lowSel(sel).length && sel.hitW === '3px', lowSel(sel).join(', ') + ' ' + JSON.stringify(sel));
    // keyboard focus on a tile block looks different from picked: a ring in the text color with a gap, not the pen-colored frame
    await page.focus('.explore-hit[aria-pressed="false"]');
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
    const ring = await page.evaluate(() => { const a = document.activeElement, cs = getComputedStyle(a), pick = document.querySelector('.explore-hit[aria-pressed="true"]');
      return { fk: a.getAttribute('data-fk'), style: cs.outlineStyle, color: cs.outlineColor, offset: parseFloat(cs.outlineOffset), pickEdge: getComputedStyle(pick).borderTopColor, pressed: a.getAttribute('aria-pressed') }; });
    ok('explore: a focused tile block (not picked) has a ring in another color with a gap, so focus never looks like picked', /^hit:/.test(ring.fk) && ring.style === 'solid' && ring.offset >= 3 && ring.color !== ring.pickEdge, JSON.stringify(ring));
    await page.click('#btn-clear');
    ok('explore: Clear (a reset of the work) closes the panel', !(await exView(page)).open && (await exView(page)).lines.join() === '' && (await exView(page)).entry);
    ok('explore: no page errors (highlight, another way)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // The whole flow with the keyboard only (expr-14: two zero pairs by hand, then "Remove all pairs")
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await pickProblem(page, '2x − 5x + 4 − 6');
    await page.focus('#btn-sample');
    await tabKey(page);
    const onEntry = await page.evaluate(() => document.activeElement.id);
    await page.keyboard.press('Enter');
    let v = await exView(page);
    ok('keyboard: Tab from "Load sample work" reaches "Explore with pictures"; Enter opens the panel with focus on the prompt', onEntry === 'btn-explore' && v.open && v.focus === 'prompt', onEntry + JSON.stringify(v));
    await tabKey(page);
    ok('keyboard: Tab goes from the prompt to the term chips', (await exView(page)).focus === 'chip:t0.0');
    await page.keyboard.press('Enter');                      // 2x
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');                      // −5x
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');                      // 4
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');                      // −6
    v = await exView(page);
    ok('keyboard: the terms sorted with arrows and Enter; already in groups, so no line is written; focus goes to the guess',
      v.lines.join() === '' && v.notes.includes('These terms are already in groups.') && v.focus === 'guess' && v.prompt.startsWith('How many x tiles will be left'), JSON.stringify(v));
    ok('keyboard: after sorting nothing looks picked or outlined (the last tap\'s outline goes, too, when no line is written)',
      v.chips.every((c) => !c.pressed && !c.outlined && !c.check) && v.hits.every((x) => !x.pressed && !x.outlined) && !v.marked.length && !v.outlinedTiles.length, JSON.stringify(v));
    await page.keyboard.type('3');
    await tabKey(page);                        // the sign choices (radios)
    await page.keyboard.press('ArrowRight');                 // Negative
    const signFocus = await page.evaluate(() => document.activeElement.value + '|' + document.activeElement.checked);
    await tabKey(page);
    await page.keyboard.press('Enter');                      // That's my guess
    v = await exView(page);
    ok('keyboard: number, sign (arrow keys in the radio group) and "That’s my guess"; focus moves to the buttons over the tiles', signFocus === '-1|true' && v.focus === 'hit:t0.0/c1' &&
      v.notes.join() === 'Let’s find out. Remove the zero pairs and watch.', signFocus + JSON.stringify(v));
    const grp = await page.$eval('#explore .explore-hits', (g) => g.getAttribute('aria-label') + '|' + g.getAttribute('aria-labelledby') + '|' + g.getAttribute('aria-describedby'));
    ok('keyboard: the group of tile buttons has a short name ("Algebra tiles."), and the arrow-key hint as its description', grp === 'Algebra tiles.|null|explore-keys', grp);
    // back (Shift+Tab) to the buttons over the tiles, then Home, ArrowRight × skip, Enter, ArrowRight, Enter, Enter
    const pair = async (skip) => {
      await tabUntil(page, () => /^hit:/.test(document.activeElement.getAttribute('data-fk') || ''), true);
      await page.keyboard.press('Home');
      for (let i = 0; i < (skip || 0); i++) await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      const f = await page.evaluate(() => document.activeElement.getAttribute('data-fk'));
      await page.keyboard.press('Enter');
      return f;
    };
    const f1 = await pair();
    v = await exView(page);
    ok('keyboard: Home, Enter, ArrowRight, Enter picks a zero pair, focus lands on "Remove pair", Enter writes line 1', f1 === 'removePair' && v.lines.join() === 'x − 4x + 4 − 6' && (await marks(page, 1)).every(isOkMark), f1 + JSON.stringify(v));
    // Esc lets go of a picked tile
    await tabUntil(page, () => /^hit:/.test(document.activeElement.getAttribute('data-fk') || ''), true);
    await page.keyboard.press('Enter');
    const picked = (await exView(page)).hits.filter((x) => x.pressed).length;
    await page.keyboard.press('Escape');
    ok('keyboard: Esc lets go of a picked tile', picked === 1 && (await exView(page)).hits.filter((x) => x.pressed).length === 0 && (await exView(page)).open);
    await pair();
    v = await exView(page);
    ok('keyboard: the second pair finishes the x terms (line 2), and the explanation matches the guess', v.lines.join(' | ') === 'x − 4x + 4 − 6 | −3x + 4 − 6' &&
      v.notes.includes('You guessed −3, and the tiles show −3. Each zero pair made 0.') && v.focus === 'guess', JSON.stringify(v));
    await page.keyboard.type('2');
    await tabKey(page);
    await page.keyboard.press('ArrowRight');
    await tabKey(page);
    await page.keyboard.press('Enter');
    await pair(1);                                           // 4 and −6 (−3x is first)
    v = await exView(page);
    ok('keyboard: "Remove all pairs" is not there after only 1 pair by hand', !v.buttons.includes('Remove all pairs') && v.lines.length === 3, JSON.stringify(v));
    await pair(1);
    v = await exView(page);
    ok('keyboard: after the guess and 2 pairs by hand, "Remove all pairs" appears', v.buttons.includes('Remove all pairs') && v.lines.length === 4, JSON.stringify(v));
    await tabUntil(page, () => document.activeElement.getAttribute('data-fk') === 'removeAll');
    await page.keyboard.press('Enter');
    v = await exView(page);
    ok('keyboard: "Remove all pairs" writes one line with the rest removed and finishes the work: 5 new lines, each checked ok with its badge',
      v.lines.join(' | ') === 'x − 4x + 4 − 6 | −3x + 4 − 6 | −3x + 3 − 5 | −3x + 2 − 4 | −3x − 2' && (await marks(page, 5)).every(isOkMark) && v.badges.length === 5 &&
      v.notes.includes('Line 5 now reads −3x − 2.') && v.focus.startsWith('why:'), JSON.stringify(v));
    await tabUntil(page, () => document.activeElement.textContent === 'They are both x terms, so they count the same thing.');
    await page.keyboard.press('Enter');
    v = await exView(page);
    ok('keyboard: the why question answered with Tab and Enter; focus moves on to the own-words box', v.notes.join() === 'Yes. Terms with the same letter and power are called like terms.' && v.focus === 'own', JSON.stringify(v));
    const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle + ' ' + getComputedStyle(document.activeElement).outlineWidth);
    await page.focus('.explore-chip[tabindex="0"]');
    const chipRing = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    ok('keyboard: focus is visible (an outline on the focused control)', chipRing === 'solid', ring + ' / ' + chipRing);
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('teacher view: "Remove all pairs" and the lines written are in the Explore rows', tv.includes('number terms: guessed −2 (right) on the tiles, result −2; 2 zero pairs by hand, then Remove all pairs') &&
      tv.includes('Lines 1–5 written with the pictures') && tv.includes('Why question: right on try 1'), tv.slice(-700));
    ok('keyboard: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // The feedback for each kind of guess (a fresh problem for each, so no quick check comes in), the number line,
  // and the soft session note after 3 explore problems
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const cases = [
      ['right', 'Simplify 4x − x + 3', '4x', 3, 1, 'You guessed 3, and the tiles show 3. Each zero pair made 0.'],
      ['added the sizes', 'Simplify 5x − x + 2', '5x', 6, 1, 'You guessed 6, and the tiles show 4. Each zero pair takes away one tile of each sign.'],
      ['sign', 'Simplify 3x − x + 4', '3x', 2, -1, 'The number is right. The tiles left have no minus sign, so they are positive.'],
      ['counted terms', 'Simplify 6x − x + 1', '6x', 2, 1, 'You guessed 2, the number of terms. 6x stands for 6 tiles, so count every tile.'],
      ['counted another kind', 'Simplify 5x − x + 1', '5x', 5, 1, 'You guessed 5. That counts the unit tiles too, but they are a different shape.'],
      ['other', 'Simplify 2x − x + 9', '2x', 7, 1, 'You guessed 7, and the tiles show 1. Count the tiles that are left one more time.']
    ];
    const got = [];
    let third = '';
    for (let i = 0; i < cases.length; i++) {
      const [kind, problem, first, count, sign, want] = cases[i];
      await customProblem(page, problem);
      await page.click('#btn-explore');
      await tapChip(page, first);
      await tapChip(page, '−x');
      await exBtn(page, 'sortRest');
      const before = await exView(page);
      await guessTiles(page, count, sign);
      const mid = await exView(page);
      await pickTile(page, first);
      await pickTile(page, '−x');
      await exBtn(page, 'removePair');
      const v = await exView(page);
      if (!v.notes.includes(want) || mid.notes.join() !== 'Let’s find out. Remove the zero pairs and watch.' || !before.notes.includes('These terms are already in groups.')) got.push(kind + ': ' + JSON.stringify([before.notes, mid.notes, v.notes]));
      if (i === 2) third = v.session;
    }
    ok('explore: the explanation after the result fits each kind of guess: right, added the sizes, sign, counted the terms, counted another kind, other', !got.length, got.join(' || '));
    ok('explore: after 3 explore problems a kind note suggests stopping (no hard stop)', third === 'You did 3 problems. This is a great place to stop.', third);
    // 13x has too many tiles: the number line, with the guess on a slider
    await customProblem(page, 'Simplify 13x − 2x + 1');
    await page.click('#btn-explore');
    await tapChip(page, '13x');
    await tapChip(page, '−2x');
    await exBtn(page, 'sortRest');
    let v = await exView(page);
    ok('explore: 13x can\'t be tiles, so the number line asks "Where do you end up?" with its end hidden, and focus is on the slider', v.pic === 'numberLine' && v.prompt === 'Where do you end up?' &&
      v.focus === 'guess' && (await page.$$eval('#explore-pic .pic-nl__end', (e) => e.length)) === 0, JSON.stringify(v));
    for (let i = 0; i < 11; i++) await page.keyboard.press('ArrowRight');
    const sl = await page.$eval('#explore [role="slider"]', (s) => s.getAttribute('aria-valuenow') + '|' + s.getAttribute('aria-valuetext') + '|' + s.textContent);
    await page.keyboard.press('Enter');
    v = await exView(page);
    ok('explore: the slider moves with the arrow keys (value and words), Enter makes the guess; the prompt says to follow the jumps and focus goes to "Show where I end up"',
      sl === '11|11|11' && v.prompt === 'Let’s find out. Follow the jumps from 0.' && v.buttons.includes('Show where I end up') && v.focus === 'join', sl + JSON.stringify(v));
    await exBtn(page, 'join');
    v = await exView(page);
    ok('explore: "Show where I end up" writes 11x + 1, then the number line shows its end and the explanation', v.lines.join() === '11x + 1' && (await marks(page, 1)).every(isOkMark) &&
      v.notes.includes('You guessed 11, and the jumps end at 11. Each jump to the left takes away.') && (await page.$$eval('#explore-pic .pic-nl__end', (e) => e.length)) === 1, JSON.stringify(v));
    ok('explore: no page errors (guesses)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Found in review: Check with the panel open speaks its hint; a deleted line takes its badge with it; Undo of the
  // pictures' last line in the teacher view; "Show another way" after a kind; the number line next to a quick check
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await pickProblem(page, '3x + 5 − x + 2');
    await page.click('#btn-explore');
    await tapChip(page, '3x');
    await tapChip(page, '−x');
    await exBtn(page, 'sortRest');
    // the student types line 2 and presses Check while the panel is open
    await page.click('#btn-add');
    await page.fill('#line-1', '3x + 7');
    await page.click('#btn-check');
    let v = await exView(page);
    ok('review: Check with the panel open and a line to look at: the feedback box speaks (its hint too), and the panel says to fix line 2 first',
      v.feedbackLive === 'polite' && /This looks like a slip with|Line 2 doesn’t follow from line 1/.test(await text(page, '#feedback-body')) && v.prompt === 'Fix line 2 first. Then we can keep going with the pictures.', JSON.stringify(v) + ' ' + (await text(page, '#feedback-body')).slice(0, 200));
    await page.fill('#line-1', '2x + 5 + 2');
    await page.click('#btn-check');
    v = await exView(page);
    ok('review: once line 2 checks out, the feedback box is quiet again while the panel is open', v.feedbackLive === 'off' && v.open, JSON.stringify(v));
    // delete line 1 (written with the pictures): its badge goes with it, and the student's own line keeps none
    await exBtn(page, 'close');
    await page.click('button[aria-label="Delete step 1"]');
    v = await exView(page);
    ok('review: deleting line 1 (written with the pictures) takes its badge away; the student\'s line that moves up has no badge', v.lines.join(' | ') === '2x + 5 + 2' && v.badges.length === 0, JSON.stringify(v));
    await page.click('#btn-check');
    await page.check('#teacher-toggle');
    // the line table is the first table of the teacher view (the "did it click" tables of V4 come after it)
    const lineNotes = await page.$$eval('#teacher .table-wrap:first-of-type tbody tr', (rs) => rs.map((r) => Array.from(r.cells).map((c) => c.textContent).join(' | ')));
    ok('review: the teacher line table doesn\'t call the student\'s line "written with the pictures"', lineNotes.length === 1 && !lineNotes[0].includes('written with the pictures'), JSON.stringify(lineNotes));
    await page.uncheck('#teacher-toggle');
    ok('review: no page errors (check, delete)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await explore13(page);
    // Undo of the last line written by the pictures, then the student types it: finished by typing
    await page.click('button[aria-label="Delete step 3"]');
    await page.click('#btn-add');
    await page.fill('#line-2', '7 + 2x');
    await page.click('#btn-check');
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('review: the pictures\' last line taken away and typed by the student: the teacher view says "Finished by typing" and lines 1–2 written with the pictures',
      tv.includes('Finished by typing') && !tv.includes('Finished with the pictures') && tv.includes('Lines 1–2 written with the pictures'), JSON.stringify((await exView(page)).lines) + ' ' + tv.slice(-700));
    await page.uncheck('#teacher-toggle');
    ok('review: no page errors (undo)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await customProblem(page, 'Simplify 3x − x + 4 − 6');
    await page.click('#btn-explore');
    await tapChip(page, '3x');
    await tapChip(page, '−x');
    await exBtn(page, 'sortRest');
    await guessTiles(page, 2, -1);            // the right number with the other sign
    await pickTile(page, '3x');
    await pickTile(page, '−x');
    await exBtn(page, 'removePair');
    let v = await exView(page);
    ok('review: after a kind, the next kind on the number line starts with "Here are the same terms on a number line."',
      v.pic === 'numberLine' && v.prompt === 'Here are the same terms on a number line. Where do you end up?' && v.buttons.includes('Show another way'), JSON.stringify(v));
    await exBtn(page, 'another');
    v = await exView(page);
    ok('review: "Show another way" before this guess goes to the tiles, and the prompt asks about the unit tiles', v.pic === 'tiles' && v.prompt === 'How many unit tiles will be left after the zero pairs go? Will they be positive or negative?', JSON.stringify(v));
    await exBtn(page, 'another');
    await page.focus('#explore [role="slider"]');
    for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');        // 2: the other sign again (the units come to −2)
    await exBtn(page, 'join');
    v = await exView(page);
    ok('review: two sign misses bring the a − b quick check', v.prompt.startsWith('Here is a quick question first. What is '), JSON.stringify(v));
    const q = v.prompt.match(/What is (\d+) − (\d+)\?/);
    await page.fill('#explore-answer', '99');
    await exBtn(page, 'prereq-go');
    const aside = await page.$eval('#explore .explore-aside svg', (s) => ({ label: s.getAttribute('aria-label'), title: s.querySelectorAll('.pic-nl__title').length })).catch(() => null);
    ok('review: the number line next to the tiles is about the quick check only: no "Number terms" title or name, and it doesn\'t end at −2 (the unit tiles left)',
      q && aside && aside.title === 0 && aside.label.startsWith('Start at 0. Move ' + q[1] + ' to the right.') && !/Number terms/.test(aside.label) && !/negative 2\./.test(aside.label), JSON.stringify([q, aside]));
    ok('review: no page errors (another way, aside)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // A fake clock: the quiet offer, hints at 30 s and 60 s, a break that stops them, a hidden page that stops them
  {
    const { page, ctx, errors } = await newPage(browser, { clock: true });
    await pickProblem(page, '2x − 5x + 4 − 6');
    await page.clock.runFor(59000);
    ok('clock: no offer before 60 s on an empty sheet', (await exView(page)).offer === null);
    await page.clock.runFor(1000);
    ok('clock: after 60 s on an empty sheet, one quiet line offers the pictures (nothing opens by itself)', (await exView(page)).offer === 'Not sure how to start? Try the pictures.' && !(await exView(page)).open &&
      (await page.$eval('#explore-offer', (e) => e.getAttribute('aria-live') === null && e.getAttribute('role') === null)));
    await page.fill('#line-0', '2x');
    ok('clock: typing takes the offer away', (await exView(page)).offer === null);
    await page.fill('#line-0', '');
    await pickProblem(page, '3x + 5 − x + 2');
    await page.click('#btn-explore');
    await page.clock.runFor(29000);
    ok('clock: no hint before 30 s', (await exView(page)).notes.length === 0);
    await page.clock.runFor(1000);
    let v = await exView(page);
    ok('clock: a text hint at 30 s, said once on the status line; the prompt stays', v.notes.join() === 'Look for the letter x. Tap any term that has it.' && v.status === v.notes[0] && v.prompt === 'Tap a term with an x.', JSON.stringify(v));
    await exBtn(page, 'pause');
    v = await exView(page);
    ok('clock: "Take a break" shows a kind note and "I’m back" (focused); the work waits', (await text(page, '#explore')).includes('Take your time. Your work stays here while this page is open.') && v.focus === 'resume' &&
      !v.chips.length && v.status === 'Take your time. Your work stays here while this page is open.', JSON.stringify(v));
    await page.clock.runFor(120000);
    ok('clock: no hint during the break', !(await text(page, '#explore')).includes('Here is one'));
    await exBtn(page, 'resume');
    v = await exView(page);
    ok('clock: "I’m back" returns to the same spot', v.prompt === 'Tap a term with an x.' && v.chips.length === 4 && v.focus === 'prompt', JSON.stringify(v));
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.clock.runFor(120000);
    ok('clock: no hint while the page is hidden', !(await exView(page)).notes.some((n) => n.startsWith('Here is one')));
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.clock.runFor(30000);
    v = await exView(page);
    const named = v.chips.find((c) => c.text === '3x');
    ok('clock: back on the page, the second hint at 60 s names one term and outlines its chip (not shown as tapped: no pressed state, no check)',
      v.notes.join() === 'Here is one: 3x. Tap it.' && named.outlined && !named.pressed && !named.check, JSON.stringify(v));
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('teacher view: the hints and the break are in the Explore rows', tv.includes('Help to start: a hint that named a term') && tv.includes('Breaks: 1'), tv.slice(-500));
    ok('clock: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // A quick check after 2 slips of one kind (x mixed up with x²), and "Show another way" suggested after a slip
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await pickProblem(page, '4x − 2 + x² − x + 3x²');
    await page.click('#btn-explore');
    await tapChip(page, '4x');
    await tapChip(page, 'x²');
    let v = await exView(page);
    ok('quick check: x² tapped with the x terms gets why (x · x) and the shapes', v.notes.join(' | ') === 'x² has x · x. It goes in its own group. | x² tiles are big squares. They are a different shape from x tiles.' && v.pic === 'shapes', JSON.stringify(v));
    await tapChip(page, '3x²');
    v = await exView(page);
    const choices = await page.$$eval('#explore [data-fk^="prereq:"]', (b) => b.map((x) => x.textContent).sort().join(' | '));
    ok('quick check: after the second slip, one quick question about x² (the problem has x²), its choices as buttons, focus on the first',
      v.prompt === 'Here is a quick question first. What does x² mean?' && choices === '2x | x + 2 | x · x' && v.focus.startsWith('prereq:'), choices + JSON.stringify(v));
    ok('quick check: the question is read once, by the group focus moves into, not on the status line too', !v.status.includes('What does x² mean?') && v.status.includes('x² has x · x.'), v.status);
    ok('quick check: the slipped term is outlined, never shown as picked', v.chips.every((c) => !c.pressed && !c.check), JSON.stringify(v.chips));
    await page.click('#explore [data-fk="prereq:double"]');
    v = await exView(page);
    ok('quick check: an answer that isn\'t it gets a short explanation, then back to the same spot', v.notes.join(' | ') === '2x means x + x. x² means x · x. | Thanks for trying. Let’s go back and use the pictures.' &&
      v.prompt === 'Now tap the other terms that go with 4x.', JSON.stringify(v));
    ok('quick check: "Show another way" is offered now, and suggested (an icon, not only color) after the slips',
      await page.$eval('#explore [data-fk="another"]', (b) => b.classList.contains('is-suggested') && !!b.querySelector('.ico svg')));
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('teacher view: the quick check with its skill id, and the slips', tv.includes('Quick check “What does x² mean?”: answered 2x, not yet (found-powers)') && tv.includes('Sorting: 2 slips (x², 3x²)') &&
      tv.includes('Quick check missed: “What does x² mean?” (found-powers)'), tv.slice(-700));
    ok('quick check: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // With the AI coach (mock): the why question's own-words box is answered through the AI object; nothing recorded
  {
    const { page, ctx, errors } = await newPage(browser, { mock: true });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    await explore13(page);
    await exBtn(page, 'why:same');
    await page.fill('#explore-own', 'They both have x, so they count x tiles.');
    await exBtn(page, 'own-go');
    await page.waitForSelector('#explore .explain-fb');
    const fb = await page.$eval('#explore .explain-fb', (e) => e.textContent);
    const call = await page.evaluate(() => window.__calls.filter((c) => c.kind === 'why').pop());
    ok('AI: the own-words reason goes through the AI object (task explain) and the reply is shown', fb === 'Nice reasoning. Yes! 3x and −x are both x terms, so they count the same thing.' &&
      call && call.task === 'explain' && call.input.includes('They both have x') && call.input.includes('Question: Last question: why do 3x and −x go together?'), fb + ' ' + JSON.stringify(call && call.task));
    ok('AI: the reply is read once on the panel\'s status line', (await exView(page)).status === fb);
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('AI: the AI reply is never recorded (the teacher view has the choice, not the reply)', tv.includes('Why question: right on try 1') && !tv.includes('count the same thing') && !tv.includes('They both have x'), tv.slice(-400));
    ok('AI: no page errors (explore)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Spanish (?lang=es): the whole flow, and "Combine like terms" read and shown in Spanish
  {
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    await pickProblem(page, '3x + 5 − x + 2');
    ok('es: the button in Spanish', (await text(page, '#btn-explore')) === 'Explorar con dibujos');
    await page.click('#btn-explore');
    let v = await exView(page);
    const head = await page.$eval('#explore-title', (e) => e.textContent) + ' | ' + v.buttons.slice(0, 2).join(' | ');
    ok('es: the panel in Spanish', v.prompt === 'Toca un término que tenga x.' && head === 'Ayuda con dibujos | Tomar un descanso | Volver a escribir' &&
      (await page.$eval('.explore-chips', (b) => b.getAttribute('aria-label'))) === 'Términos del problema' && v.chips[2].label === 'menos x', head + JSON.stringify(v));
    for (const c of ['3x', '−x', '5', '2']) await tapChip(page, c);
    v = await exView(page);
    ok('es: the grouped line with its Spanish badge, and the guess in Spanish', v.badges.join() === 'badge-0:Escrita con los dibujos' &&
      v.prompt === '¿Cuántas fichas de x quedarán cuando se vayan los pares cero? ¿Serán positivas o negativas?' &&
      (await page.$$eval('.explore-sign', (ls) => ls.map((l) => l.textContent).join('|'))) === 'Positivas|Negativas|No queda ninguna' && v.hits[0].label === 'Fichas de 3 x', JSON.stringify(v));
    await guessTiles(page, 2, 1);
    await pickTile(page, '3x');
    await pickTile(page, '−x');
    await page.locator('section:has(#explore)').screenshot({ path: path.join(SHOTS, 'explore-es.png') });
    await exBtn(page, 'removePair');
    await guessTiles(page, 7);
    await exBtn(page, 'join');
    v = await exView(page);
    ok('es: finished in Spanish, with the why question', v.lines.join(' | ') === EX13_LINES.join(' | ') && v.notes.includes('Dijiste 7, y las fichas muestran 7. Contaste todas las fichas.') &&
      v.prompt === 'Última pregunta: ¿por qué 3x y −x van juntos?' && (await marks(page, 3)).every((x) => x.status === 'ok'), JSON.stringify(v));
    await exBtn(page, 'why:same');
    ok('es: the offline note in Spanish', (await text(page, '#explore')).includes('Escribe tu razón y compárala con tus apuntes de clase.'));
    await page.check('#teacher-toggle');
    ok('es: the teacher view stays in English', (await text(page, '#teacher')).includes('Finished with the pictures'));
    await page.uncheck('#teacher-toggle');
    await customProblem(page, 'Combine like terms: 2x + 3 + 4x');
    ok('es: "Combine like terms" is shown in Spanish', (await text(page, '#problem-line')) === 'Combina los términos semejantes 2x + 3 + 4x', await text(page, '#problem-line'));
    await customProblem(page, 'Combina los términos semejantes: 3x + 5 − 2x');
    ok('es: a problem typed in Spanish ("Combina los términos semejantes") is read as simplify and gets the pictures', !(await page.$('#topic-body .field-error')) && (await exView(page)).entry);
    ok('es: no page errors (explore)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Spanish (?lang=es): the problem forms of Part 3 are shown in Spanish (the text checked stays as typed): a classify
  // question, function notation, "… for x", and a practice problem that is words (its own Spanish, textEs)
  {
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    const shown = [];
    for (const [typed, want] of [
      ['Is √50 rational or irrational?', '¿Es √50 racional o irracional?'],
      ['f(x) = 5x + 5 and g(x) = f(x - 4). Write g(x).', 'f(x) = 5x + 5 y g(x) = f(x − 4). Escribe g(x).'],
      ['Solve 5x + y = 18 for x', 'Resuelve 5x + y = 18 para x'],
      ['Find the vertex of y = (x - 3)^2 + 4', 'Halla el vértice de y = (x − 3)2 + 4']
    ]) {
      await customProblem(page, typed);
      const got = await text(page, '#problem-line');
      shown.push(got);
      ok(`es: "${typed}" is shown in Spanish`, got === want, got);
    }
    await page.click('#tab-expression');
    await page.click('#more-practice');
    const btn = await page.$eval('.problem-btn[data-id="pool-found-write-expression-2"]', (b) => b.textContent);
    ok('es: a practice problem that is words is listed in its Spanish words', btn === 'Escribe una expresión para 15 menos que un número', btn);
    await page.click('.problem-btn[data-id="pool-found-write-expression-2"]');
    ok('es: … and shown in Spanish on the problem line', (await text(page, '#problem-line')) === 'Escribe una expresión para 15 menos que un número', await text(page, '#problem-line'));
    ok('es: no English words left in the Spanish problem forms', !shown.concat(btn).some((s) => /\b(for|and|Write|Find|Is|Solve)\b/.test(s)), shown.join(' | '));
    ok('es: no page errors (Part 3 forms)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Phone: no sideways scrolling and tap targets of at least 24 px, measured, at each stage of the flow
  {
    const { page, ctx, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, scale: 2 });
    const measure = () => page.evaluate(() => {
      const small = [];
      document.querySelectorAll('#explore button, #explore [role="slider"], #explore input:not([type="radio"]), #explore textarea, #explore .explore-sign, #explore input[type="radio"], #btn-explore').forEach((e) => {
        const r = e.getBoundingClientRect();
        if (e.offsetParent === null) return;
        if (r.width < 24 || r.height < 24) small.push((e.getAttribute('data-fk') || e.id || e.className) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
      });
      const wide = Array.from(document.querySelectorAll('#explore svg')).filter((s) => s.getBoundingClientRect().right > window.innerWidth + 0.5).length;
      return { overflow: document.documentElement.scrollWidth > window.innerWidth + 1, small, wide, count: document.querySelectorAll('#explore button').length };
    });
    const stages = [];
    await pickProblem(page, '4x − 2 + x² − x + 3x²');
    await page.click('#btn-explore');
    stages.push(['start', await measure()]);
    await tapChip(page, '4x');
    stages.push(['sort', await measure()]);
    await tapChip(page, '−x');
    await exBtn(page, 'sortRest');
    stages.push(['predict', await measure()]);
    await page.locator('section:has(#explore)').screenshot({ path: path.join(SHOTS, 'explore-phone.png') });
    await guessTiles(page, 3, 1);
    await pickTile(page, '4x');
    await pickTile(page, '−x');
    stages.push(['act', await measure()]);
    const bad = stages.filter(([, r]) => r.overflow || r.small.length || r.wide);
    ok('explore, phone 390 px: no horizontal scroll, every picture inside the screen, every control and tap target at least 24 × 24 px (start, sort, guess, zero pair)',
      !bad.length && stages.every(([, r]) => r.count > 3), JSON.stringify(bad.length ? bad : stages.map(([s, r]) => s + ':' + r.count)));
    const chipH = await page.$$eval('.explore-chip', (b) => Math.min(...b.map((x) => x.getBoundingClientRect().height)));
    ok('explore, phone: term chips are 44 px tall', chipH >= 44, String(chipH));
    ok('explore, phone: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Dark mode: the screenshot and the selected style's contrast
  {
    const { page, ctx, errors } = await newPage(browser, { dark: true });
    await pickProblem(page, '2x − 5x + 4 − 6');
    await page.click('#btn-explore');
    for (const c of ['2x', '−5x', '4', '−6']) await tapChip(page, c);
    await guessTiles(page, 3, -1);
    await pickTile(page, '2x');
    await pickTile(page, '−5x');
    await page.locator('section:has(#explore)').screenshot({ path: path.join(SHOTS, 'explore-dark.png') });
    await tapChip(page, '−5x');   // let go of −5x: 2x stays picked
    const sel = await page.evaluate(() => {
      const chip = document.querySelector('.explore-chip[aria-pressed="true"]'), hit = document.querySelector('.explore-hit[aria-pressed="true"]'), tick = hit.querySelector('.explore-hit__check');
      const tile = document.querySelector('#explore-pic g.tile.is-marked .tile__face'), bg = getComputedStyle(document.getElementById('explore')).backgroundColor;
      return { chipText: getComputedStyle(chip).color, chipBg: getComputedStyle(chip).backgroundColor, chipEdge: getComputedStyle(chip).borderTopColor, page: bg,
        hitEdge: getComputedStyle(hit).borderTopColor, tick: getComputedStyle(tick).color, tickBg: getComputedStyle(tick).backgroundColor, tile: getComputedStyle(tile).stroke };
    });
    const low = [];
    if (!(contrast(sel.chipText, sel.chipBg) >= 4.5)) low.push('chip text');
    if (!(contrast(sel.chipEdge, sel.page) >= 3)) low.push('chip edge');
    if (!(contrast(sel.hitEdge, sel.page) >= 3)) low.push('frame');
    if (!(contrast(sel.tick, sel.tickBg) >= 3)) low.push('check');
    if (!(contrast(sel.tile, sel.page) >= 3)) low.push('tile');
    ok('explore, dark: the selected style clears contrast too (chip text 4.5:1; edges, frame, check icon and outlined tiles 3:1)', !low.length && contrast(sel.page, 'rgb(0, 0, 0)') < 2, low.join(', ') + ' ' + JSON.stringify(sel));
    ok('explore, dark: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Forced colors (Windows high contrast) and reduced motion
  {
    const { page, ctx, errors } = await newPage(browser, { forced: true });
    await pickProblem(page, '3x + 5 − x + 2');
    await page.click('#btn-explore');
    await tapChip(page, '3x');
    await tapChip(page, '−x');
    await exBtn(page, 'sortRest');
    await guessTiles(page, 2, 1);
    await tapChip(page, '3x');
    const fc = await page.evaluate(() => {
      const d = document.createElement('div');
      d.style.cssText = 'background-color: Highlight; color: HighlightText; border-color: Canvas';
      document.body.appendChild(d);
      const sys = { hi: getComputedStyle(d).backgroundColor, hiText: getComputedStyle(d).color, canvas: getComputedStyle(d).borderTopColor };
      d.remove();
      const on = document.querySelector('.explore-chip[aria-pressed="true"]'), off = document.querySelector('.explore-chip[aria-pressed="false"]'), hit = document.querySelector('.explore-hit[aria-pressed="true"]');
      return { sys, active: matchMedia('(forced-colors: active)').matches, onBg: getComputedStyle(on).backgroundColor, onText: getComputedStyle(on).color, offBg: getComputedStyle(off).backgroundColor,
        check: !!on.querySelector('.ico svg'), hitEdge: getComputedStyle(hit).borderTopColor, tile: getComputedStyle(document.querySelector('#explore-pic g.is-marked .tile__face')).stroke };
    });
    ok('explore, forced colors: a picked chip takes the system highlight (and keeps its check icon), the picked tiles\' frame and outline too, so it still differs',
      fc.active && fc.onBg === fc.sys.hi && fc.onText === fc.sys.hiText && fc.onBg !== fc.offBg && fc.check && fc.hitEdge === fc.sys.hi && fc.tile === fc.sys.hi, JSON.stringify(fc));
    await page.locator('section:has(#explore)').screenshot({ path: path.join(SHOTS, 'explore-forced.png') });
    ok('explore, forced colors: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx, errors } = await newPage(browser, { reduced: true });
    await pickProblem(page, '3x + 5 − x + 2');
    await page.click('#btn-explore');
    await tapChip(page, '3x');
    const rm = await page.evaluate(() => ({ chip: getComputedStyle(document.querySelector('.explore-chip')).transitionDuration, hit: getComputedStyle(document.querySelector('.explore-hit')).transitionDuration,
      animations: document.getAnimations().length, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches }));
    ok('explore, reduced motion: no transitions or animations in the panel', rm.reduce && rm.chip.split(',').every((d) => parseFloat(d) === 0) && rm.hit.split(',').every((d) => parseFloat(d) === 0) && rm.animations === 0, JSON.stringify(rm));
    ok('explore, reduced motion: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // On the class server: exploring adds no fields to the class totals (only code, problem, outcome, was, mistakes go
  // out), a problem finished with the pictures counts as finished, and nothing else is requested
  {
    const os = require('os');
    const { createServer } = require('../server/index.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-e2e-explore-'));
    const server = createServer({ client: null, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
      classes: { file: path.join(dir, 'classes.json'), max: 50, createLimit: { max: 20, windowMs: 3600000 }, eventLimit: { max: 500, windowMs: 300000 } } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
    const S1 = await serverPage(browser, base + '/?class=' + made.code);
    const sp = S1.page;
    await sp.waitForSelector('#class-leave');
    const sent = [];
    sp.on('request', (r) => { if (!/fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push({ what: r.method() + ' ' + new URL(r.url()).pathname, body: r.postData() }); });
    await explore13(sp);
    await sp.waitForTimeout(400);
    const events = sent.filter((x) => x.what === 'POST /api/class/event').map((x) => JSON.parse(x.body));
    const FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes'];
    ok('class + explore: only /api/class/event is sent while exploring, its bodies have only the 5 fields, and the problem counts as finished',
      sent.every((x) => x.what === 'POST /api/class/event') && events.length === 1 && events.every((b) => Object.keys(b).every((k) => FIELDS.includes(k))) &&
      events[0].problem === 'expr-13' && events[0].outcome === 'finished' && events[0].mistakes.length === 0, JSON.stringify(sent));
    server.classes.flush();
    const tot = (await (await fetch(base + '/api/class/' + made.code + '/totals', { headers: { authorization: 'Bearer ' + made.key } })).json()).periods['7'];
    ok('class + explore: the dashboard counts expr-13 finished once', tot.finished['expr-13'] === 1, JSON.stringify(tot));
    ok('class + explore: no page errors', S1.errors.length === 0, S1.errors.join(' | '));
    await S1.ctx.close();
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // ------------------------------------------------ 4c. Pictures for mistakes (V3): a picture card in the coach box
  // On Check, a like-terms slip on a Simplify problem opens a picture card before any text hint: the term groups
  // (expr-13), the tiles with the frame and the "Show me the flip" demo on other numbers (a typed problem), the shapes
  // (expr-15), the number line with its end hidden (expr-14). Leak scans of the box text, every aria-label and the hidden
  // words; the fix and its confirmation; the AI coach told what the picture said; keyboard order; Spanish; phone;
  // dark; forced colors; reduced motion; the class server; typing keeps the card; the teacher view.
  // What the feedback box shows, read in the page: the card (and the "Yes" card after a fix), the hint items, the
  // buttons, the ladder's label, every aria-label, live regions and focus.
  function pmView() {
    const b = document.getElementById('feedback-body'), a = document.activeElement;
    const card = (f) => f ? { pic: f.dataset.pic, kind: f.dataset.kind, demo: f.dataset.demo, readOnly: f.dataset.readonly, lang: f.dataset.lang, tag: (f.querySelector('.hint-tag') || {}).textContent,
      of: (f.querySelector('.pm-of') || {}).textContent, words: Array.from(f.querySelectorAll('.pic-frame__words')).map((p) => p.textContent),
      svgs: Array.from(f.querySelectorAll('svg')).map((s) => s.getAttribute('aria-hidden') + '|' + s.getAttribute('role') + '|' + s.dataset.state),
      caption: (f.querySelector('figcaption') || {}).textContent, src: (f.querySelector('.hint-src') || {}).textContent,
      buttons: Array.from(f.querySelectorAll('button')).map((x) => x.textContent + '|' + (x.classList.contains('is-on') ? 'on' : 'off') + (x.hasAttribute('aria-pressed') ? '|pressed-attr' : '')),
      outlined: Array.from(f.querySelectorAll('svg .is-outlined')).map((e) => e.getAttribute('data-term') || e.getAttribute('data-group')),
      focusFrames: f.querySelectorAll('.pic-bracket--focus').length, endDots: f.querySelectorAll('.pic-nl__end').length, jumps: f.querySelectorAll('.pic-nl__jump').length,
      ticks: Array.from(f.querySelectorAll('.pic-nl__tick-label')).map((e) => e.textContent), chips: Array.from(f.querySelectorAll('.pic-chip')).map((c) => c.textContent),
      labels: Array.from(f.querySelectorAll('.pic-shape__label')).map((c) => c.textContent) } : null;
    return { text: b.textContent, card: card(b.querySelector('figure.pm:not(.pm--fixed)')), fixed: card(b.querySelector('figure.pm--fixed')),
      hints: Array.from(b.querySelectorAll('.hint:not(.pm):not(.vz) .hint-tag')).map((e) => e.textContent), cardFirst: !!b.querySelector('.coach > figure.pm + .hint, .coach > figure.pm + .coach-actions'),
      actions: Array.from(b.querySelectorAll('.coach-actions button')).map((x) => x.textContent), ladder: (b.querySelector('.ladder') || { getAttribute: () => null }).getAttribute('aria-label'),
      ladderRole: (b.querySelector('.ladder') || { getAttribute: () => null }).getAttribute('role'),
      lives: Array.from(b.querySelectorAll('[aria-live], [role="status"], [role="alert"]')).map((e) => e.id || e.className), bodyLive: b.getAttribute('aria-live'),
      aria: Array.from(b.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label')), focus: a ? (a.getAttribute('data-fk') || a.id || a.tagName) : null,
      entry: !document.getElementById('btn-explore').hidden, pics: document.querySelectorAll('svg.pic').length };
  }
  const pmv = (page) => page.evaluate(pmView);
  // the strings a card must never put in front of the student, anywhere: the box text, every aria-label, the hidden words
  const pmLeaks = (v, forms) => forms.filter((f) => v.text.includes(f) || v.aria.some((l) => l.includes(f)) || ((v.card && v.card.words) || []).some((w) => w.includes(f)));
  // the sample (or the typed slip) checked, then one try that leaves it as it is: the slip is named and the card opens (section 1c)
  async function sampleCheck(page, text) { await pickProblem(page, text); await page.click('#btn-sample'); await page.click('#btn-check'); await tryAgain(page); }
  async function groupCheck(page) { await customProblem(page, 'Simplify (7x + 6) − (x + 2)'); await page.fill('#line-0', '6x + 8'); await page.click('#btn-check'); await tryAgain(page); }
  // the four picture kinds, each checked and the feedback box photographed as pm-<kind>-<suffix>.png
  const PM_CASES = [['groups', (p) => sampleCheck(p, '3x + 5 − x + 2'), 'termGroups'], ['tiles', groupCheck, 'tiles'], ['shapes', (p) => sampleCheck(p, '4x − 2 + x² − x + 3x²'), 'shapes'], ['line', (p) => sampleCheck(p, '2x − 5x + 4 − 6'), 'numberLine']];
  async function pmShots(page, suffix) {
    const got = [];
    for (const [name, go, pic] of PM_CASES) {
      await go(page);
      const v = await pmv(page);
      got.push(v.card && v.card.pic === pic ? pic : 'none:' + name);
      await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-' + name + '-' + suffix + '.png') });
    }
    return got.join(',');
  }
  const PM_ALL = 'termGroups,tiles,shapes,numberLine';
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    ok('pm: no picture on the opening sample (an equation); the kind of slip is named at the first check', (await pmv(page)).card === null && (await text(page, '#feedback-body')).includes('This looks like a slip with the distributive property.'));
    // expr-13: a number merged into the x terms (9x) gets the term groups, before any hint
    await sampleCheck(page, '3x + 5 − x + 2');
    let v = await pmv(page);
    ok('pm: expr-13 sample → the card opens in the coach box by itself: tag "Picture", term groups of line 1, no "Hint 1" until the button, "I’d like a hint", the ladder (role img) says "Picture, no hint yet"',
      v.card && v.card.pic === 'termGroups' && v.card.kind === 'unlike-number' && v.card.tag === 'Picture' && v.card.of === 'Line 1 as a picture.' && v.hints.length === 0 && !v.text.includes('Hint 1') &&
      v.actions.join() === 'I’d like a hint' && v.ladder === 'Picture, no hint yet' && v.ladderRole === 'img' && v.cardFirst && v.pics === 1, JSON.stringify(v));
    ok('pm: the card\'s words sit in a hidden paragraph with the outlined terms as written, the SVG is hidden from screen readers, the caption and the source line follow',
      v.card.words.join() === 'Term groups. x terms: 3 x, negative x. Number terms: 5, 2. Outlined: 3x, −x, 5, 2.' && v.card.svgs.join() === 'true|null|written' &&
      v.card.caption === 'These are two kinds of terms. Each kind keeps its own total.' && v.card.src === 'Picture from the math checker' && v.card.buttons.length === 0, JSON.stringify(v.card));
    ok('pm: the two kinds are outlined chips that hold the terms as written, never a count or a total', v.card.outlined.slice().sort().join() === 't0.0,t0.1,t0.2,t0.3' &&
      v.card.chips.join() === '3x,−x,5,2' && !v.text.includes('2x') && !/\b7\b/.test(v.text) && pmLeaks(v, ['2x + 7', '2x+7']).length === 0, JSON.stringify(v.card.chips) + ' ' + v.text);
    ok('pm: the card has no live region of its own; the feedback box speaks', v.lives.length === 0 && v.bodyLive === 'polite', JSON.stringify(v.lives));
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-groups-light.png') });
    // then the normal ladder
    await page.click('#btn-pm-hint');
    await page.waitForSelector('text=Hint 1');
    v = await pmv(page);
    ok('pm: "I’d like a hint" brings hint 1 (the reworded like-terms question) under the card; the card stays', v.hints.join() === 'Hint 1' && v.text.includes('Are the terms you combined in line 2 the same kind? Which terms are like terms?') &&
      v.card && v.card.pic === 'termGroups' && v.cardFirst && v.actions.join() === 'I’m still stuck' && v.ladder === 'Picture, then hint 1 of 5', JSON.stringify(v));
    await page.click('text=I’m still stuck');
    await page.waitForSelector('text=Hint 2');
    await page.click('text=Show me a similar example');
    await page.waitForSelector('text=Hint 3');
    v = await pmv(page);
    ok('pm: hints 2 and 3 follow as before, with the picture still first', v.hints.join() === 'Hint 1,Hint 2,Hint 3' && v.ladder === 'Picture, then hint 3 of 5' && v.card && v.cardFirst, JSON.stringify(v.hints) + ' ' + v.ladder);
    // a second and third slip on the same problem: a card each; a hint asked right after the second flags the teacher view
    await page.fill('#line-1', '10x');
    await page.click('#btn-check');
    v = await pmv(page);
    ok('pm: a second try that doesn’t work opens the warm-up (section 1d): three questions, then back', v.text.includes('Let’s warm up on this move.') && v.text.includes('Question 1 of 3'), v.text.slice(0, 200));
    const skipped = await warmThrough(page);
    ok('pm: a skipped warm-up question shows the item’s own answer to compare with ("Answer" tag), then the way on', skipped.length === 3 && skipped.every((s) => /^Here is how it comes out\. Compare it with your answer\.\|Answer \S/.test(s)), JSON.stringify(skipped));
    v = await pmv(page);
    ok('pm: back from the warm-up, the slip on the same line has its new card and no hint yet', v.card && v.card.pic === 'termGroups' && v.hints.length === 0, JSON.stringify(v.hints));
    await page.click('#btn-pm-hint');
    await page.waitForSelector('text=Hint 1');
    await page.fill('#line-1', '8x');
    await page.click('#btn-check');
    v = await pmv(page);
    ok('pm: a third card', v.card && v.card.pic === 'termGroups' && v.hints.length === 0, JSON.stringify(v.hints));
    // the fix: no confirmation picture for a term-groups card, the explore button comes back once the sheet is right
    await page.fill('#line-1', '2x + 5 + 2');
    await page.click('#btn-check');
    v = await pmv(page);
    ok('pm: once line 2 is right the card goes, nothing is confirmed for the term groups, and "Explore with pictures" comes back', !v.card && !v.fixed && v.text.includes('So far, so good') && v.entry && v.actions.join() === 'Explore with pictures', JSON.stringify(v));
    // the fourth slip on this problem: mistakes.maxPerProblem is 3, so the text ladder runs as before
    await page.click('#btn-add');
    await page.fill('#line-2', '11x');
    await page.click('#btn-check');
    await tryAgain(page);
    await page.click('#btn-pm-hint');
    await page.waitForSelector('text=Hint 1');
    v = await pmv(page);
    ok('pm: after three cards on one problem the fourth slip gets hint 1 directly (maxPerProblem)', !v.card && v.hints.join() === 'Hint 1' && v.ladder === 'Hint 1 of 5' && v.actions.join() === 'I’m still stuck', JSON.stringify(v));
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('pm: the teacher view lists the cards (which picture, a hint asked after it, fixed on the next check) and flags two hints asked right after a picture',
      tv.includes('Picture for the mistakenone') && tv.includes('Pictures for mistakes') &&
      tv.includes('expr-13, line 2: term groups (unlike-number, tag combined-unlike); asked for a hint after it: yes; fixed on the next check: not yet') &&
      // 10x and 8x have no engine clue (the coefficient sum doesn't match), so the chooser read the terms: tag "kinds"
      tv.includes('expr-13, line 2: term groups (unlike-number, tag kinds); asked for a hint after it: yes; fixed on the next check: not yet') &&
      tv.includes('expr-13, line 2: term groups (unlike-number, tag kinds); asked for a hint after it: no; fixed on the next check: yes') &&
      tv.includes('Trouble this visit: asked for a hint right after the picture on 2 cards.') && tv.includes('Kept in this page only'), tv.slice(tv.indexOf('Pictures for mistakes'), tv.indexOf('Pictures for mistakes') + 600));
    await page.uncheck('#teacher-toggle');
    ok('pm: no page errors (term groups)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // The group: (7x + 6) − (x + 2) with 6x + 8 on line 1. The written tiles with the frame; the flip on a different
  // group; the leak scan; typing keeps the card; the fix opens the student's own group as a "Yes".
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    await groupCheck(page);
    const FORBID = ['6x + 4', '6x+4', '7x + 6 − x − 2', '7x + 6 - x - 2', 'negative x tile. 2 negative unit', '7 x tiles. 6 unit tiles. 1 negative'];
    let v = await pmv(page);
    ok('pm: a minus that reached only part of the group → the problem as written tiles, the group in a frame in focus, every tile inside it outlined, the group words, "Show me the flip"',
      v.card && v.card.pic === 'tiles' && v.card.kind === 'group-sign' && v.card.of === 'The problem as a picture.' && v.card.svgs.join() === 'true|null|written' && v.card.focusFrames === 1 &&
      v.card.outlined.includes('g0.1') && v.card.outlined.includes('t0.2') && v.card.outlined.includes('t0.3') && !v.card.outlined.includes('t0.0') &&
      v.card.words.join() === 'Algebra tiles. In parentheses: 7 x tiles. 6 unit tiles. End of the group. Taken away, in parentheses: 1 x tile. 2 unit tiles. End of the group. Outlined: x, 2.' &&
      v.card.caption === 'The minus on the frame takes away every tile inside it. Which tiles did line 1 take away?' && v.card.buttons.join() === 'Show me the flip|off' && v.actions.join() === 'I’d like a hint', JSON.stringify(v));
    ok('pm: before the flip nothing in the box, its labels or its hidden words reads the opened group, the corrected line or the answer', pmLeaks(v, FORBID).length === 0, pmLeaks(v, FORBID).join(' | '));
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-tiles-light.png') });
    // keyboard: Check → "What's next?" → "See an example" → the flip → "I'd like a hint"
    await page.focus('#btn-example');
    await tabKey(page);
    const f1 = (await pmv(page)).focus;
    await tabKey(page);
    const f2 = (await pmv(page)).focus;
    ok('pm: Tab goes from "See an example" (after Check and "What’s next?") to the flip button, then to "I’d like a hint"', f1 === 'pm-demo' && f2 === 'pm-hint', f1 + ' → ' + f2);
    await tabKey(page, true);
    await page.keyboard.press('Enter');
    v = await pmv(page);
    ok('pm: Enter on the flip shows a different group with other numbers, closed and then flipped, in words; focus stays on the button, now styled on and reading "Show my group again" (a plain button, no aria-pressed: its name and state never disagree)',
      v.card && v.card.demo === 'true' && v.focus === 'pm-demo' && v.card.buttons.join() === 'Show my group again|on' && v.card.of === 'Here is a different group: 4x − (2x + 3).' &&
      v.card.svgs.join() === 'true|null|written,true|null|opened' && v.card.caption === 'Every tile in the frame flipped: 2x became −2x, 3 became −3. Now flip every tile in your group, then write line 1 again.' &&
      v.card.words[0] === 'Algebra tiles. 4 x tiles. Taken away, in parentheses: 2 x tiles. 3 unit tiles. End of the group. Outlined: 2x, 3.' &&
      v.card.words[1] === 'Algebra tiles with the parentheses opened. 4 x tiles. 2 negative x tiles. 3 negative unit tiles. Outlined: −2x, −3.' && v.hints.length === 0 && v.actions.join() === 'I’d like a hint', JSON.stringify(v));
    ok('pm: the demo opens only the other group: the student\'s own group, the corrected line and the answer are still nowhere', pmLeaks(v, FORBID).length === 0 && !v.text.includes('7x'), pmLeaks(v, FORBID).join(' | '));
    ok('pm: the card still has no live region; only the card was drawn again (the verdict is the same node)', v.lives.length === 0 && v.pics === 2, JSON.stringify(v.lives));
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-tiles-demo-light.png') });
    await page.keyboard.press('Space');
    v = await pmv(page);
    ok('pm: Space on it brings the student\'s own group back, as written, focus kept', v.card.demo === 'false' && v.focus === 'pm-demo' && v.card.buttons.join() === 'Show me the flip|off' && v.card.svgs.join() === 'true|null|written', JSON.stringify(v.card.buttons));
    // typing in the flagged line: the card stays (read-only, the same node), only the verdict changes
    await page.click('.pm-demo');
    await page.evaluate(() => { document.querySelector('#feedback-body figure.pm').__kept = true; });
    await page.type('#line-0', ' ');
    v = await pmv(page);
    const kept = await page.evaluate(() => { const f = document.querySelector('#feedback-body figure.pm'); return !!(f && f.__kept); });
    ok('pm: typing in line 1 keeps the card where it is (the same node, now without buttons) under "You changed your work"; no hint, no new live region',
      kept && v.text.startsWith('You changed your work') && v.card && v.card.demo === 'true' && v.card.readOnly === 'true' && v.card.buttons.length === 0 && v.hints.length === 0 && v.actions.length === 0 && v.lives.length === 0 && v.bodyLive === 'polite', JSON.stringify(v));
    await page.type('#line-0', ' ');
    ok('pm: more typing changes nothing in the box', (await page.evaluate(() => !!document.querySelector('#feedback-body figure.pm').__kept)) && (await pmv(page)).text.startsWith('You changed your work'));
    // the fix: the student's own group opens as a "Yes", for this check only
    await page.fill('#line-0', '7x + 6 − x − 2');
    await page.click('#btn-check');
    v = await pmv(page);
    ok('pm: once the fixed line is on the sheet and checked ok, the student\'s own group opens with "Yes. Every tile in the frame flipped." (and only then)',
      !v.card && v.fixed && v.fixed.pic === 'tiles' && v.fixed.svgs.join() === 'true|null|opened' && v.fixed.caption === 'Yes. Every tile in the frame flipped.' && v.fixed.tag === 'Picture' &&
      v.fixed.words.join() === 'Algebra tiles with the parentheses opened. 7 x tiles. 6 unit tiles. 1 negative x tile. 2 negative unit tiles. Outlined: −x, −2.' && v.text.includes('So far, so good') && v.hints.length === 0, JSON.stringify(v));
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-tiles-fixed-light.png') });
    await page.click('#btn-check');
    v = await pmv(page);
    ok('pm: the next check shows no confirmation again', !v.fixed && !v.card && v.text.includes('So far, so good'), v.text);
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('pm: the teacher view row: the flip was pressed, no hint asked, fixed on the next check', tv.includes('custom, line 1: algebra tiles (group-sign, tag distribute-negative); pressed the flip: yes; asked for a hint after it: no; fixed on the next check: yes'), tv.slice(tv.indexOf('Pictures for mistakes'), tv.indexOf('Pictures for mistakes') + 300));
    await page.uncheck('#teacher-toggle');
    // expr-15: x² and x merged → the shapes, one per written term; expr-14: a sign slip → the number line with no end
    await sampleCheck(page, '4x − 2 + x² − x + 3x²');
    v = await pmv(page);
    ok('pm: expr-15 sample → the labeled shapes of line 1, one per written term, the x² and x shapes outlined; 4x², 3x and the answer appear nowhere',
      v.card && v.card.pic === 'shapes' && v.card.kind === 'unlike-power' && v.card.labels.join() === 'x²,3x²,4x,−x,−2' && v.card.outlined.slice().sort().join() === 't0.0,t0.1,t0.2,t0.3' &&
      v.card.caption === 'An x² square and an x bar are different shapes. Which of these have the same shape?' && !v.text.includes('4x²') && !/(^|[^0-9.])3x(?![²^0-9])/.test(v.text) && pmLeaks(v, ['4x² + 3x − 2', '4x^2 + 3x - 2', '4 x squared']).length === 0, JSON.stringify(v.card) + ' ' + v.text);
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-shapes-light.png') });
    await sampleCheck(page, '2x − 5x + 4 − 6');
    v = await pmv(page);
    ok('pm: expr-14 sample → the x terms as jumps on a number line with no end dot, the range reaching past both landings; −3x appears nowhere',
      v.card && v.card.pic === 'numberLine' && v.card.kind === 'sign' && v.card.endDots === 0 && v.card.jumps === 2 && v.card.ticks.includes('−4') && v.card.ticks.includes('8') &&
      v.card.words.join() === 'x terms on a number line. Start at 0. Move 2 to the right. Move 5 to the left. Where do you end up? Outlined: 2x, −5x.' &&
      v.card.caption === 'Follow each jump from 0. A jump to the left takes away.' && pmLeaks(v, ['−3x', '-3x', 'negative 3 x', 'End at', '−3 − 2']).length === 0, JSON.stringify(v.card) + ' ' + v.text);
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-line-light.png') });
    ok('pm: no page errors (tiles, shapes, number line)', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // Review fixes. The "Yes" picture only for a line that really opened the group (a restated problem, the same slip
  // under it, or "1(x + 2)" open nothing); keyboard focus and the card through the text ladder (focus lands on the
  // thinking row and then on the new hint; the card and the verdict are never inserted again); the outline cue on
  // shapes; the one-shape caption; no flip for the copies; no card for x·x; an equation as before V3.
  {
    const { page, ctx, errors } = await newPage(browser, { mock: true });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    const OPENED = ['1 negative x tile. 2 negative unit', '7 x tiles. 6 unit tiles. 1 negative', '7x + 6 − x − 2', '7x + 6 - x - 2', '6x + 4', 'Yes.'];
    await groupCheck(page);
    await page.fill('#line-0', '(7x + 6) − (x + 2)');
    await page.click('#btn-check');
    let v = await pmv(page);
    ok('pm, fix: the problem restated on line 1 is ok, but no "Yes" picture opens the student\'s own group (its words would be the corrected line)', !v.fixed && !v.card && v.text.includes('So far, so good') && pmLeaks(v, OPENED).length === 0, JSON.stringify(v));
    await page.click('#btn-add');
    await page.fill('#line-1', '6x + 8');
    await page.click('#btn-check');
    await tryAgain(page);
    v = await pmv(page);
    ok('pm, fix: the same slip on line 2 under the restated problem gets its card (line 1 as a picture) and nothing above it shows the opened group', v.card && v.card.pic === 'tiles' && v.card.of === 'Line 1 as a picture.' && v.card.svgs.join() === 'true|null|written' && !v.fixed && pmLeaks(v, OPENED).length === 0 && v.text.includes('Take another look at line 2'), JSON.stringify(v));
    await page.fill('#line-1', '7x + 6 − 1(x + 2)');
    await page.click('#btn-check');
    v = await pmv(page);
    ok('pm, fix: "7x + 6 − 1(x + 2)" keeps the group closed: ok to the engine, and still no "Yes" picture', !v.fixed && !v.card && v.text.includes('So far, so good') && pmLeaks(v, OPENED).length === 0, JSON.stringify(v));
    await page.fill('#line-1', '6x + 8');
    await page.click('#btn-check');
    await tryAgain(page);
    await page.fill('#line-1', '7x + 6 − x − 2');
    await page.click('#btn-check');
    v = await pmv(page);
    ok('pm, fix: the line that really opens the group still gets the "Yes" picture', v.fixed && v.fixed.caption === 'Yes. Every tile in the frame flipped.' && v.fixed.svgs.join() === 'true|null|opened' && !v.card, JSON.stringify(v));
    // focus and the live region through the ladder
    await sampleCheck(page, '3x + 5 − x + 2');
    await page.evaluate(() => {
      const b = document.getElementById('feedback-body');
      window.__adds = { cards: 0, verdicts: 0 };
      new MutationObserver((ms) => ms.forEach((m) => Array.from(m.addedNodes).forEach((n) => {
        if (n.nodeType !== 1) return;
        if (n.matches('figure.pm') || n.querySelector('figure.pm')) window.__adds.cards++;
        if (n.matches('.verdict') || n.querySelector('.verdict')) window.__adds.verdicts++;
      }))).observe(b, { childList: true, subtree: true });
      b.querySelector('figure.pm').__kept = true; b.querySelector('.verdict').__kept = true;
    });
    await page.focus('#btn-pm-hint');
    await page.keyboard.press('Enter');
    const f0 = await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('data-fk') || document.activeElement.tagName));
    await page.waitForSelector('text=From the AI coach');
    v = await pmv(page);
    ok('pm, focus: Enter on "I’d like a hint" puts focus on the thinking row while the coach writes, then on hint 1 when it arrives; the ladder says "Picture, then hint 1 of 3"', f0 === 'pm-thinking' && v.focus === 'hint-1' && v.hints.join() === 'Hint 1' && v.ladder === 'Picture, then hint 1 of 5', f0 + ' → ' + v.focus + ' ' + v.ladder);
    await tabKey(page);
    ok('pm, focus: Tab from hint 1 reaches "I’m still stuck"', (await pmv(page)).focus === 'still-stuck', (await pmv(page)).focus);
    await page.keyboard.press('Enter');
    const f1 = await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('data-fk') || document.activeElement.tagName));
    await page.waitForSelector('text=Hint 2');
    v = await pmv(page);
    ok('pm, focus: "I’m still stuck" → the thinking row, then hint 2', f1 === 'pm-thinking' && v.focus === 'hint-2', f1 + ' → ' + v.focus);
    await tabKey(page);
    ok('pm, focus: Tab from hint 2 reaches "Show me a similar example"', (await pmv(page)).focus === 'show-example', (await pmv(page)).focus);
    await page.keyboard.press('Enter');
    await page.waitForSelector('text=Hint 3');
    v = await pmv(page);
    const kept = await page.evaluate(() => ({ card: !!document.querySelector('#feedback-body figure.pm').__kept, verdict: !!document.querySelector('#feedback-body .verdict').__kept, adds: window.__adds }));
    ok('pm, focus: the example lands focus on hint 3', v.focus === 'hint-3' && v.hints.join() === 'Hint 1,Hint 2,Hint 3', v.focus);
    ok('pm, live region: from the card to hint 3 the card and the verdict are the same nodes and were never inserted again (only the hints and buttons changed)', kept.card && kept.verdict && kept.adds.cards === 0 && kept.adds.verdicts === 0 && v.card && v.cardFirst, JSON.stringify(kept));
    // the outline cue on shapes: a heavy ink ring and an underlined label, not a blue stroke that looks like the x² edge
    await sampleCheck(page, '4x − 2 + x² − x + 3x²');
    const cue = await page.evaluate(() => {
      const on = document.querySelector('#feedback-body .pic-shape.is-outlined'), off = document.querySelector('#feedback-body .pic-shape:not(.is-outlined)');
      const st = (el, part) => getComputedStyle(el.querySelector(part));
      return { onStroke: st(on, '.pic-shape__body').stroke, onWidth: parseFloat(st(on, '.pic-shape__body').strokeWidth), offStroke: st(off, '.pic-shape__body').stroke, offWidth: parseFloat(st(off, '.pic-shape__body').strokeWidth),
        underline: st(on, '.pic-shape__label').textDecorationLine, offUnderline: st(off, '.pic-shape__label').textDecorationLine, ink: getComputedStyle(document.body).color, bg: getComputedStyle(document.querySelector('#feedback-body .coach')).backgroundColor };
    });
    ok('pm, outline: an outlined shape has a ring in the ink color twice the plain edge (3:1 on the coach box) and its label underlined; a plain shape has neither',
      cue.onStroke === cue.ink && cue.onStroke !== cue.offStroke && cue.onWidth >= 2 * cue.offWidth && contrast(cue.onStroke, cue.bg) >= 3 && cue.underline === 'underline' && cue.offUnderline === 'none', JSON.stringify(cue));
    // one shape only: the caption speaks of the outlined bars, not of a square that is not drawn
    await customProblem(page, 'Simplify x + x');
    await page.fill('#line-0', '2x²');
    await page.click('#btn-check');
    await tryAgain(page);
    v = await pmv(page);
    ok('pm, one shape: "x + x" as 2x² gets two x bars, both outlined, with the caption about the outlined bars', v.card && v.card.pic === 'shapes' && v.card.labels.join() === 'x,x' && v.card.outlined.slice().sort().join() === 't0.0,t0.1' &&
      v.card.caption === 'The outlined terms are all x bars, the same shape. Does adding bars of the same shape make a new shape?' && !v.text.includes('square'), JSON.stringify(v.card));
    await customProblem(page, 'Simplify x² + x²');
    await page.fill('#line-0', 'x⁴');
    await page.click('#btn-check');
    await tryAgain(page);
    v = await pmv(page);
    ok('pm, one shape: "x² + x²" as x⁴ gets two x² squares with the caption about the outlined squares', v.card && v.card.pic === 'shapes' && v.card.labels.join() === 'x²,x²' && v.card.caption === 'The outlined terms are all x² squares, the same shape. Does adding squares of the same shape make a new shape?', JSON.stringify(v.card));
    // the copies: the copies picture, nothing to press, and no "Yes" after the fix
    await customProblem(page, 'Simplify 5x − 3(x − 2)');
    await page.fill('#line-0', '5x − 3x − 2');
    await page.click('#btn-check');
    await tryAgain(page);
    v = await pmv(page);
    ok('pm, copies: a number outside that reached one term gets the copies picture with nothing to press (no flip demo)', v.card && v.card.pic === 'tiles' && v.card.kind === 'group-copies' && v.card.caption === 'Every copy has the same tiles. Count the tiles in all the copies.' && v.card.buttons.length === 0 && v.actions.join() === 'I’d like a hint', JSON.stringify(v.card));
    await page.fill('#line-0', '5x − 3x + 6');
    await page.click('#btn-check');
    v = await pmv(page);
    ok('pm, copies: after the fix nothing "flipped", so no "Yes" picture', !v.fixed && !v.card && v.text.includes('So far, so good'), JSON.stringify(v));
    // x·x: no card (its shapes would spell x²); the text ladder as before
    await customProblem(page, 'Simplify x·x + x');
    await page.fill('#line-0', '3x');
    await page.click('#btn-check');
    await tryAgain(page);
    await page.click('#btn-pm-hint');
    await page.waitForSelector('text=Hint 1');
    v = await pmv(page);
    ok('pm, x·x: a term written as a product gets no card, hint 1 comes as before', !v.card && v.hints.join() === 'Hint 1' && !v.text.includes('x²'), JSON.stringify(v));
    ok('pm, review fixes: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // An equation keeps the hints it had before V3: no card, and a dropped minus is still "moved a term" (built-in hint, no AI)
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    await customProblem(page, 'Solve 8 − (2x + 3) = 1');
    await page.fill('#line-0', '8 + 2x + 3 = 1');
    await page.click('#btn-check');
    await tryAgain(page);
    await page.click('#btn-pm-hint');
    await page.waitForSelector('text=Hint 1');
    const v = await pmv(page);
    ok('pm, equation: no like-terms card (the section-3 balance of the problem instead), and the dropped minus in an equation gets the "moved a term" question as before V3', !v.card && (await page.$eval('#feedback-body figure.vz', (f) => f.dataset.pic)) === 'balance' && v.hints.join() === 'Hint 1' && v.text.includes('Moving a term to the other side really means adding or subtracting it on both sides.') && v.ladder === 'Picture, then hint 1 of 5', v.text + ' | ' + v.ladder);
    ok('pm, equation: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // A phone turned: the card's picture is drawn again for the narrow width, the figure and its words kept
  {
    const { page, ctx, errors } = await newPage(browser, { viewport: { width: 844, height: 390 } });
    await groupCheck(page);
    const before = await page.evaluate(() => { const f = document.querySelector('#feedback-body figure.pm'), s = f.querySelector('svg'); f.__kept = true; f.querySelector('.pic-frame__words').__kept = true; return { w: Number(s.getAttribute('width')), words: f.querySelector('.pic-frame__words').textContent }; });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    const after = await page.evaluate(() => {
      const f = document.querySelector('#feedback-body figure.pm'), s = f.querySelector('svg'), r = s.getBoundingClientRect(), p = f.querySelector('.pic-frame__words');
      return { kept: !!f.__kept && !!p.__kept, w: Number(s.getAttribute('width')), scale: r.width / Number(s.getAttribute('width')), fits: r.right <= window.innerWidth && document.documentElement.scrollWidth <= window.innerWidth, words: p.textContent, outlined: f.querySelectorAll('svg .is-outlined').length, button: !!f.querySelector('.pm-demo') };
    });
    ok('pm, phone turned: the picture is drawn again for the narrow width at full scale (same figure, same words, the outlines and the button kept, no sideways scrolling)',
      after.kept && after.w < before.w && after.scale >= 0.95 && after.fits && after.words === before.words && after.outlined >= 3 && after.button, JSON.stringify({ before, after }));
    ok('pm, phone turned: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // The AI coach: no hint request until the button; then the prompt carries what the picture said; a leaky nudge is still blocked
  {
    const { page, ctx, errors } = await newPage(browser, { mock: true });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    await sampleCheck(page, '3x + 5 − x + 2');
    await page.waitForTimeout(700);
    let v = await pmv(page);
    const before = await page.evaluate(() => window.__calls.filter((c) => c.kind === 'hint1' || c.kind === 'hint2').length);
    ok('pm + AI: the card shows and no hint is asked of the coach until the student presses the button', v.card && v.card.pic === 'termGroups' && before === 0 && !v.text.includes('Writing a question') && v.actions.join() === 'I’d like a hint', String(before));
    await page.click('#btn-pm-hint');
    await page.waitForSelector('text=From the AI coach');
    const call = await page.evaluate(() => window.__calls.filter((c) => c.kind === 'hint1').pop());
    const data = call ? JSON.parse(call.input.slice(call.input.indexOf('Data:') + 5, call.input.lastIndexOf('Reply with only JSON'))) : null;
    ok('pm + AI: hint 1 is asked for with the caption in hints_already_given and a picture_shown note (no student text beyond the lines)',
      data && data.hints_already_given[0] === 'These are two kinds of terms. Each kind keeps its own total.' && /^term groups of line 1 \(unlike-number\), as written, with the caption: These are two kinds/.test(data.checker_notes.picture_shown) &&
      data.hints_already_given.length === 1, JSON.stringify(data && { given: data.hints_already_given, note: data.checker_notes.picture_shown }));
    await page.evaluate(() => { window.__hint2 = 'The x terms make 2x, so line 2 should be 2x + 7.'; });
    await page.click('text=I’m still stuck');
    await page.waitForSelector('text=Hint 2');
    v = await pmv(page);
    ok('pm + AI: a nudge that gives the answer away is still blocked and the built-in nudge shows, under the card', !v.text.includes('2x + 7') && v.text.includes('Built-in hint') && v.card && v.cardFirst, v.text);
    await page.check('#teacher-toggle');
    ok('pm + AI: the guard log names the blocked hint', (await text(page, '#teacher')).includes('Hint 2 blocked'));
    ok('pm + AI: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // Spanish (?lang=es): the whole card, the demo and the hint in Spanish; the switch redraws the card
  {
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    await groupCheck(page);
    let v = await pmv(page);
    ok('pm, es: the card in Spanish: "Dibujo", "El problema como dibujo.", the tiles\' words and "Marcados", the caption, "Muéstrame el cambio", the source line, "Quiero una pista", the ladder',
      v.card && v.card.tag === 'Dibujo' && v.card.of === 'El problema como dibujo.' && v.card.words[0].startsWith('Fichas de álgebra.') && v.card.words[0].endsWith('Marcados: x, 2.') &&
      v.card.caption === 'El menos del marco resta todas las fichas de adentro. ¿Qué fichas restó la línea 1?' && v.card.buttons.join() === 'Muéstrame el cambio|off' &&
      v.card.src === 'Dibujo del revisor de matemáticas' && v.actions.join() === 'Quiero una pista' && v.ladder === 'Dibujo, todavía sin pista' && !/[A-Za-z]+ tiles/.test(v.text), JSON.stringify(v));
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-tiles-es.png') });
    await page.click('.pm-demo');
    v = await pmv(page);
    ok('pm, es: the demo in Spanish', v.card.of === 'Aquí hay otro grupo: 4x − (2x + 3).' && v.card.caption === 'Cada ficha del marco cambió de signo: 2x pasó a ser −2x, 3 pasó a ser −3. Ahora cambia el signo de cada ficha de tu grupo y vuelve a escribir la línea 1.' &&
      v.card.buttons.join() === 'Mostrar mi grupo otra vez|on' && v.card.words[1].startsWith('Fichas de álgebra con los paréntesis abiertos'), JSON.stringify(v.card));
    await page.click('#lang-toggle');
    v = await pmv(page);
    ok('pm, es: switching to English draws the card again in English, as it was (the demo still open)', v.card && v.card.lang === 'en' && v.card.of === 'Here is a different group: 4x − (2x + 3).' && v.card.buttons.join() === 'Show my group again|on' && v.actions.join() === 'I’d like a hint', JSON.stringify(v.card));
    await page.click('#lang-toggle');
    await page.click('#btn-pm-hint');
    await page.waitForSelector('text=Pista 1');
    v = await pmv(page);
    ok('pm, es: "Quiero una pista" brings the reworded question in Spanish under the card', v.text.includes('¿Los términos que juntaste en la línea 1 son del mismo tipo?') || v.text.includes('la línea 1'), v.text);
    // the language switched while the flagged line is edited: the kept card, the verdict and the label all change language
    await page.type('#line-0', ' ');
    v = await pmv(page);
    const esStale = v.text.startsWith('Cambiaste tu trabajo') && v.card && v.card.readOnly === 'true' && v.card.lang === 'es';
    await page.click('#lang-toggle');
    v = await pmv(page);
    const enLabel = await page.evaluate(() => document.querySelector('#feedback-body .coach-label').textContent);
    ok('pm, es: switching the language while the flagged line is edited puts the kept verdict, the coach label and the card in the new language together',
      esStale && v.text.startsWith('You changed your work') && enLabel === 'Coach' && v.card && v.card.lang === 'en' && v.card.readOnly === 'true' && /^(The problem as a picture\.|Here is a different group)/.test(v.card.of), JSON.stringify({ esStale, text: v.text.slice(0, 60), enLabel, card: v.card }));
    await page.click('#lang-toggle');
    v = await pmv(page);
    ok('pm, es: and back to Spanish', v.text.startsWith('Cambiaste tu trabajo') && (await page.evaluate(() => document.querySelector('#feedback-body .coach-label').textContent)) === 'Tutor' && v.card.lang === 'es', v.text.slice(0, 60));
    ok('pm, es: the other three kinds draw in Spanish (screenshots pm-*-es.png)', (await pmShots(page, 'es')) === PM_ALL);
    ok('pm, es: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // Phone (390 px): the card fits with no sideways scrolling, its buttons are big enough; dark; forced colors; reduced motion
  {
    const { page, ctx, errors } = await newPage(browser, { viewport: { width: 390, height: 844 }, scale: 2 });
    await groupCheck(page);
    await page.click('.pm-demo');
    const m = await page.evaluate(() => {
      const fig = document.querySelector('#feedback-body figure.pm'), r = fig.getBoundingClientRect();
      const small = Array.from(document.querySelectorAll('#feedback-body button')).filter((b) => b.offsetParent !== null).map((b) => { const q = b.getBoundingClientRect(); return b.textContent + ' ' + Math.round(q.width) + 'x' + Math.round(q.height); }).filter((s) => { const [w, h] = s.split(' ').pop().split('x').map(Number); return w < 24 || h < 24; });
      const over = Array.from(fig.querySelectorAll('svg')).map((s) => s.getBoundingClientRect()).filter((q) => q.right > window.innerWidth + 1 || q.left < -1).length;
      return { scroll: document.documentElement.scrollWidth, inner: window.innerWidth, right: Math.round(r.right), small, over, svgs: fig.querySelectorAll('svg').length };
    });
    ok('pm, phone: no sideways scrolling, the demo\'s two pictures fit the width, the buttons are at least 24 px', m.scroll <= m.inner && m.right <= m.inner && m.over === 0 && m.small.length === 0 && m.svgs === 2, JSON.stringify(m));
    ok('pm, phone: the four kinds draw (screenshots pm-*-phone.png)', (await pmShots(page, 'phone')) === PM_ALL);
    ok('pm, phone: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx, errors } = await newPage(browser, { dark: true });
    await groupCheck(page);
    const c = await page.evaluate(() => {
      const bg = getComputedStyle(document.querySelector('#feedback-body .coach')).backgroundColor;
      return { bg, frame: getComputedStyle(document.querySelector('#feedback-body .pic-bracket--focus .pic-bracket__frame')).stroke, tile: getComputedStyle(document.querySelector('#feedback-body g.is-outlined .tile__face')).stroke,
        caption: getComputedStyle(document.querySelector('#feedback-body figcaption')).color, lead: getComputedStyle(document.querySelector('#feedback-body .pm-of')).color };
    });
    const low = [];
    if (!(contrast(c.frame, c.bg) >= 3)) low.push('frame ' + contrast(c.frame, c.bg).toFixed(2));
    if (!(contrast(c.tile, c.bg) >= 3)) low.push('outlined tile ' + contrast(c.tile, c.bg).toFixed(2));
    if (!(contrast(c.caption, c.bg) >= 4.5)) low.push('caption ' + contrast(c.caption, c.bg).toFixed(2));
    if (!(contrast(c.lead, c.bg) >= 4.5)) low.push('lead ' + contrast(c.lead, c.bg).toFixed(2));
    ok('pm, dark: the frame in focus and the outlined tiles clear 3:1 on the coach box, the words 4.5:1', !low.length && contrast(c.bg, 'rgb(0, 0, 0)') < 2, low.join(', ') + ' ' + JSON.stringify(c));
    ok('pm, dark: the four kinds draw (screenshots pm-*-dark.png)', (await pmShots(page, 'dark')) === PM_ALL);
    ok('pm, dark: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx, errors } = await newPage(browser, { forced: true });
    await groupCheck(page);
    await page.click('.pm-demo');
    const fc = await page.evaluate(() => {
      const d = document.createElement('div');
      d.style.cssText = 'background-color: Highlight; color: HighlightText';
      document.body.appendChild(d);
      const sys = { hi: getComputedStyle(d).backgroundColor, hiText: getComputedStyle(d).color };
      d.remove();
      const btn = document.querySelector('.pm-demo');
      return { sys, active: matchMedia('(forced-colors: active)').matches, frame: getComputedStyle(document.querySelector('#feedback-body .pic-bracket--focus .pic-bracket__frame')).stroke,
        tile: getComputedStyle(document.querySelector('#feedback-body g.is-outlined .tile__face')).stroke, btnBg: getComputedStyle(btn).backgroundColor, btnText: getComputedStyle(btn).color, on: btn.classList.contains('is-on'), text: btn.textContent };
    });
    ok('pm, forced colors: the frame in focus and the outlined tiles take the system highlight; the flip button while the demo shows does too (and says so in words)',
      fc.active && fc.frame === fc.sys.hi && fc.tile === fc.sys.hi && fc.btnBg === fc.sys.hi && fc.btnText === fc.sys.hiText && fc.on === true && fc.text === 'Show my group again', JSON.stringify(fc));
    await page.focus('#btn-example');
    await tabKey(page);
    const ring = await page.evaluate(() => {
      const d = document.createElement('div');
      d.style.color = 'CanvasText';
      document.body.appendChild(d);
      const sys = getComputedStyle(d).color;
      d.remove();
      const btn = document.querySelector('.pm-demo');
      return { focused: document.activeElement === btn, on: btn.classList.contains('is-on'), outline: getComputedStyle(btn).outlineColor, sys };
    });
    ok('pm, forced colors: the focus ring of the flip button while the demo shows is the system text color, under the user\'s theme like every other control', ring.focused && ring.on && ring.outline === ring.sys, JSON.stringify(ring));
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'pm-tiles-forced.png') });
    ok('pm, forced colors: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx, errors } = await newPage(browser, { reduced: true });
    await groupCheck(page);
    await page.click('.pm-demo');
    const rm = await page.evaluate(() => ({ animations: document.getAnimations().length, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
      btn: getComputedStyle(document.querySelector('.pm-demo')).transitionDuration }));
    ok('pm, reduced motion: nothing moves in the card', rm.reduce && rm.animations === 0 && rm.btn.split(',').every((d) => parseFloat(d) === 0), JSON.stringify(rm));
    ok('pm, reduced motion: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // On the class server: the card adds nothing to the class totals (only code, problem, outcome, was, mistakes go out)
  {
    const os = require('os');
    const { createServer } = require('../server/index.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-e2e-pm-'));
    const server = createServer({ client: null, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
      classes: { file: path.join(dir, 'classes.json'), max: 50, createLimit: { max: 20, windowMs: 3600000 }, eventLimit: { max: 500, windowMs: 300000 } } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
    const S1 = await serverPage(browser, base + '/?class=' + made.code);
    const sp = S1.page;
    await sp.waitForSelector('#class-leave');
    const sent = [];
    sp.on('request', (r) => { if (!/fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push({ what: r.method() + ' ' + new URL(r.url()).pathname, body: r.postData() }); });
    await pickProblem(sp, '3x + 5 − x + 2');
    await sp.fill('#line-0', '3x − x + 5 + 2');
    await sp.press('#line-0', 'Enter');
    await sp.fill('#line-1', '9x');
    await sp.click('#btn-check');
    await tryAgain(sp);
    const v = await pmv(sp);
    ok('class + pm: the card shows on the served page too', v.card && v.card.pic === 'termGroups', JSON.stringify(v.card && v.card.pic));
    await sp.click('#btn-pm-hint');
    await sp.waitForSelector('text=Hint 1');
    await sp.fill('#line-1', '2x + 7');
    await sp.click('#btn-check');
    await sp.waitForTimeout(400);
    const events = sent.filter((x) => x.what === 'POST /api/class/event').map((x) => JSON.parse(x.body));
    const FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes'];
    ok('class + pm: only /api/class/event is sent, its bodies have only the 5 fields (the picture, the flip and the hint add nothing), and the problem counts as finished with its mistake type',
      sent.every((x) => x.what === 'POST /api/class/event') && events.length === 1 && events.every((b) => Object.keys(b).every((k) => FIELDS.includes(k))) &&
      events[0].problem === 'expr-13' && events[0].outcome === 'finished' && events[0].mistakes.join() === 'combine-unlike', JSON.stringify(sent));
    ok('class + pm: nothing in browser storage but the teacher toggle', await sp.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
    ok('class + pm: no page errors', S1.errors.length === 0, S1.errors.join(' | '));
    await S1.ctx.close();
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // ------------------------------------------------ 4d. "Like terms practice" (V4): the help fades, and "did it click"
  // The path by keyboard only: Watch (each Next step adds one line with its badge, then the caption is said; focus stays
  // on Next step, then My turn), Finish (line 1 "Done for you", the explore button there), On your own (no explore
  // button, no picture card on a slip, the hint waits behind "I'd like a hint", the ladder says "No hint yet"); the why
  // question after a problem done on one's own; the parentheses levels with "Open the frame"; expr-5 in the explore
  // panel; Spanish; phone width and rotation; dark and forced colors; the teacher view; nothing stored or sent; the
  // class server gets five-field bodies with "custom", and nothing for Watch.
  const Fd = require('../src/fading.js');
  function pathViewIn() {
    const q = (s) => document.querySelector(s), qa = (s) => Array.from(document.querySelectorAll(s)), a = document.activeElement;
    return {
      strip: qa('.path-stage').map((e) => e.textContent + (e.getAttribute('aria-current') === 'step' ? '*' : '')), level: (q('.path-level') || {}).textContent || '',
      msg: (q('.path-msg') || {}).textContent || '', intro: (q('.path-stage-intro') || {}).textContent || '', watchLines: qa('.path-line .path-line__text').map((e) => e.textContent),
      badges: qa('.path-line .row-badge').map((e) => e.textContent), picture: qa('.path-pic svg').map((s) => s.getAttribute('role') + '|' + (s.getAttribute('aria-label') || '').length),
      caption: (q('.path-pic figcaption') || {}).textContent || '', buttons: qa('#topic-body .path button').map((b) => b.textContent),
      workHidden: q('#work').hidden, feedbackHidden: q('#feedback').hidden, status: q('#path-status').textContent.trim(),
      lines: qa('.line-input').map((e) => e.value), rowBadges: qa('#lines .row-badge').map((e) => e.textContent), described: (q('#line-0') || { getAttribute: () => null }).getAttribute('aria-describedby'),
      problem: (q('#problem-line') || {}).textContent || '', explore: !q('#btn-explore').hidden, focus: a ? a.id || a.getAttribute('data-fk') || a.tagName : null,
      fb: (q('#feedback-body') || {}).textContent || '', card: !!q('#feedback-body figure.pm'), ladder: (q('.ladder') || { getAttribute: () => null }).getAttribute('aria-label'),
      ckWhy: (q('.ck-why') || {}).textContent || '', tabs: qa('.tab').map((b) => b.textContent)
    };
  }
  const pathv = (page) => page.evaluate(pathViewIn);
  // the lines of the problem on the sheet, as the pictures would write them (the engine checked each one)
  async function pathLines(page) {
    // "Simplify ..." (or "Simplifica ..."), "Combine like terms in ...", or a V5 pilot's "Subtract A from B"
    const shown = (await pathv(page)).problem.trim();
    const w = Fd.worked(/^(Subtract|Resta)\s/.test(shown) ? shown : 'Simplify ' + shown.replace(/^\s*(Simplify|Simplifica|Combine like terms(?: in)?|Combina los términos semejantes)\s*/, ''));
    return w.ok ? w.lines.map((l) => l.text) : [];
  }
  // type the rest of the work (after any line done for the student) and check it, by keyboard
  async function pathSolve(page, wrongAt) {
    const lines = await pathLines(page), v = await pathv(page);
    let i = v.lines[0] && v.lines[0] === lines[0] ? 1 : 0;
    for (let k = i; k < lines.length; k++) {
      await page.focus('#line-' + k);
      await page.fill('#line-' + k, k === wrongAt ? '99x + 1' : lines[k]);
      if (k < lines.length - 1) { await page.press('#line-' + k, 'Enter'); }
    }
    await page.focus('#btn-check');
    await page.keyboard.press('Enter');
    return lines;
  }
  async function pathWatchAll(page) { for (let n = 0; n < 10 && await page.$('#path-next-step'); n++) await page.keyboard.press('Enter'); }
  async function pathMyTurn(page) { await page.focus('#path-my-turn'); await page.keyboard.press('Enter'); }
  async function pathNextKey(page) { await page.focus('#path-next'); await page.keyboard.press('Enter'); }
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = [];
    page.on('request', (r) => { if (!/artifact\.test|fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push(r.method() + ' ' + r.url()); });
    let v = await pathv(page);
    ok('path: the tab "Like terms practice" comes last', v.tabs[v.tabs.length - 1] === 'Like terms practice', JSON.stringify(v.tabs));
    await page.focus('#tab-path');
    await page.keyboard.press('Enter');
    v = await pathv(page);
    ok('path: starts at Level 1, Watch: the strip says where the student is in words (Watch: now, with aria-current), the level, the stage\'s first sentence',
      v.strip.join() === 'Watch: now*,Finish: later,On your own: later' && v.level === 'Level 1 of 4: Terms with x and numbers' &&
      v.intro === 'Watch the pictures work this problem. Press Next step to see each line.' && v.status.includes('Watch the pictures work this problem.'), JSON.stringify(v));
    ok('path: in Watch there is no sheet to type on and nothing to check (step 2 and 3 are hidden), no line is shown yet, focus is on Next step',
      v.workHidden && v.feedbackHidden && v.watchLines.length === 0 && v.focus === 'path-next-step' && v.buttons.join() === 'Next step,My turn', JSON.stringify(v));
    const plan = await pathLines(page);
    await page.keyboard.press('Enter');
    v = await pathv(page);
    ok('path: Next step puts line 1 on the list with "Written with the pictures", then says "Step 1 of n." with the line and its caption; focus stays on Next step',
      v.watchLines.length === 1 && v.watchLines[0].endsWith(plan[0]) && v.badges.join() === 'Written with the pictures' && v.status.startsWith('Step 1 of ' + plan.length + '. Line 1: ' + plan[0] + '.') &&
      v.status.includes('Line 1 puts each kind of term together.') && v.focus === 'path-next-step', JSON.stringify(v));
    ok('path: the picture of the step is an image with its words, outlined terms named', v.picture.length === 1 && /^img\|\d+/.test(v.picture[0]) && v.caption === 'Line 1 puts each kind of term together.', JSON.stringify(v.picture));
    await pathWatchAll(page);
    v = await pathv(page);
    ok('path: after the last step, every line is on the list, the last caption says it is finished, Next step is gone and focus is on My turn',
      v.watchLines.length === plan.length && v.caption.endsWith('No two terms are the same kind now, so it is finished. Now you finish one.') && v.buttons.join() === 'My turn' && v.focus === 'path-my-turn', JSON.stringify(v));
    // once the work is finished, a second picture shows the result, so the picture matches the finished line (8x + 8)
    const pics = await page.evaluate(() => Array.from(document.querySelectorAll('.path-pic .path-pic__box')).map((b) => ({ of: (b.querySelector('.pm-of') || {}).textContent || '', label: (b.querySelector('svg') || { getAttribute: () => null }).getAttribute('aria-label') })));
    ok('path: the finished problem shows two pictures, "The move in line 3: these terms join." (the terms still apart, outlined) and "After line 3: each kind of term is now one group." whose words are "8 x tiles. 8 unit tiles."',
      pics.length === 2 && pics[0].of === 'The move in line ' + plan.length + ': these terms join.' && /3 unit tiles\. 5 unit tiles\./.test(pics[0].label || '') &&
      pics[1].of === 'After line ' + plan.length + ': each kind of term is now one group.' && pics[1].label === 'Algebra tiles. 8 x tiles. 8 unit tiles.', JSON.stringify(pics));
    await page.screenshot({ path: path.join(SHOTS, 'path-watch.png'), fullPage: true });
    await page.keyboard.press('Enter');
    v = await pathv(page);
    ok('path: My turn moves to Finish: a new problem, line 1 done for the student with the "Done for you" badge (read with the line), focus on line 2, the explore button is there',
      v.strip.join() === 'Watch: done,Finish: now*,On your own: later' && !v.workHidden && v.lines[0] && v.rowBadges.join() === 'Done for you' && v.described === 'badge-0' &&
      v.focus === 'line-1' && v.explore && v.status.includes('Line 1 is done for you.') && v.intro === 'Line 1 is done for you. Finish the problem, then press Check my work.', JSON.stringify(v));
    await page.screenshot({ path: path.join(SHOTS, 'path-finish.png'), fullPage: true });
    await pathSolve(page);
    v = await pathv(page);
    ok('path: Finish done: the usual "Every step checks out"', v.fb.includes('Every step checks out'), v.fb.slice(0, 120));
    ok('path: no why question after a Finish problem (it had help)', v.ckWhy === '', v.ckWhy);
    await pathNextKey(page);
    v = await pathv(page);
    ok('path: Next problem after a Finish with no hint: On your own, with the move said and shown; no explore button, no line done',
      v.strip.join() === 'Watch: done,Finish: done,On your own: now*' && v.msg === 'You finished it. Next, try one on your own.' && !v.explore && !v.rowBadges.length &&
      v.status === 'You finished it. Next, try one on your own. This one is all yours, with no pictures. You can still ask for a hint.' && v.focus === 'line-0', JSON.stringify(v));
    // a slip On your own: no card, the hint waits
    await pathSolve(page, 1);
    v = await pathv(page);
    ok('path: a slip On your own gets no picture card and no hint yet: only the mark and "I’d like a hint"', !v.card && !v.fb.includes('Hint 1') && v.fb.includes('I’d like a hint'), JSON.stringify(v));
    await page.screenshot({ path: path.join(SHOTS, 'path-own-slip.png'), fullPage: true });
    await page.focus('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-fk="hint-1"]');
    ok('path: "I’d like a hint" by keyboard brings hint 1, and focus lands on it', await page.evaluate(() => document.activeElement.getAttribute('data-fk')) === 'hint-1');
    const fix = await pathLines(page);
    await page.fill('#line-1', fix[1]);
    await page.focus('#btn-check'); await page.keyboard.press('Enter');
    await pathNextKey(page);
    v = await pathv(page);
    ok('path: a hint On your own: back to Finish, kindly', v.strip.join() === 'Watch: done,Finish: now*,On your own: later' && v.msg === 'Good effort. Let’s do the next one with a little help.', JSON.stringify(v));
    // the teacher view
    await page.check('#teacher-toggle');
    const tv = await page.textContent('#teacher');
    ok('path, teacher view: "Did it click?" with the path, the three parts, a row per problem (Watch, Finish, On your own) and the skill rows',
      tv.includes('Did it click? (this visit)') && tv.includes('Path: Level 1 of 4 (Terms with x and numbers), Finish.') && tv.includes('0 of 3 parts this visit') &&
      tv.includes('Level 1 Watch') && tv.includes('worked example') && tv.includes('Level 1 On your own') && tv.includes('finished with help') && tv.includes('hint 1') &&
      tv.includes('found-combine-like-terms') && tv.includes('↳ found-integer-add-sub') && tv.includes('Later-day check: the teacher’s, on paper') && tv.includes('done for the student (practice path)'), tv.slice(-1200));
    ok('path, teacher view: the path rows say each move', tv.includes('Finish (Terms with x and numbers): finished without help → up to On your own') && tv.includes('On your own (Terms with x and numbers): finished with help, hints up to 1, 1 check flagged a line → back a stage'), tv.slice(-900));
    ok('path: nothing sent anywhere, nothing in browser storage but the teacher toggle', sent.length === 0 &&
      await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0), JSON.stringify(sent));
    ok('path: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    // review fixes: a slip in Finish fixed alone (hint 1 opened by itself) still moves up; hints On your own survive a
    // trip to another tab; the why question keeps its nodes, and stays away after Skip and a second Check
    const { page, ctx, errors } = await newPage(browser, {});
    await page.click('#tab-path');
    await pathMyTurn(page);
    await pathSolve(page, 1);
    let v = await pathv(page);
    ok('fixes: a slip in Finish is only marked at the first check (no card, no hint yet)', !v.card && !v.fb.includes('Hint 1') && v.fb.includes('I’d like a hint'), v.fb.slice(0, 200));
    const fx = await pathLines(page);
    await page.fill('#line-1', fx[1]);
    await page.click('#btn-check');
    await pathNextKey(page);
    v = await pathv(page);
    ok('fixes: fixed alone, with no hint asked for: up to On your own', v.msg === 'You finished it. Next, try one on your own.', v.msg);
    await pathSolve(page, 1);
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('[data-fk="hint-1"]');
    const fy = await pathLines(page);
    await page.fill('#line-1', fy[1]);
    await page.click('#btn-check');
    await page.click('#tab-expression');
    await page.click('#tab-path');
    await pathNextKey(page);
    v = await pathv(page);
    ok('fixes: a hint On your own still counts after a trip to another tab: back to Finish', v.msg === 'Good effort. Let’s do the next one with a little help.', v.msg);
    await page.check('#teacher-toggle');
    // the path rows only (the Simplify tab's first problem, expr-1, has its own row)
    const rows = await page.$$eval('#teacher table', (ts) => ts.length > 1 ? Array.from(ts[1].querySelectorAll('tbody tr')).filter((r) => r.cells[1].textContent === 'path').length : 0);
    ok('fixes: the trip to another tab adds no path row to "Did it click?" (Watch, Finish, On your own, Finish)', rows === 4, String(rows));
    await page.uncheck('#teacher-toggle');
    // a new visit for the why question
    const P2 = await newPage(browser, {});
    const p2 = P2.page;
    await p2.click('#tab-path'); await pathMyTurn(p2); await pathSolve(p2); await pathNextKey(p2); await pathSolve(p2);
    await p2.evaluate(() => { document.querySelector('.ck-why__q').__mark = 1; });
    const ch = await p2.$$eval('.ck-why .explore-choice', (bs) => bs.map((b) => b.textContent));
    const wrong = ch.findIndex((c) => !/count the same thing/.test(c));
    await p2.click('.ck-why [data-fk^="ck:"]:nth-child(' + (wrong + 1) + ')');
    ok('fixes: a try again keeps the question and the choices as they were (only the answer is new)', await p2.evaluate(() => document.querySelector('.ck-why__q').__mark === 1 && document.querySelectorAll('.ck-why .explore-choice').length === 4));
    await p2.click('.ck-why [data-fk="ck-skip"]');
    await p2.click('#btn-check');
    ok('fixes: after Skip, a second Check doesn\'t bring the question back', (await pathv(p2)).ckWhy === '');
    ok('fixes: no page errors', errors.length === 0 && P2.errors.length === 0, errors.concat(P2.errors).join(' | '));
    await P2.ctx.close();
    await ctx.close();
  }
  {
    // the climb with the why question, then the parentheses levels
    const { page, ctx, errors } = await newPage(browser, {});
    await page.click('#tab-path');
    await page.keyboard.press('Enter');   // one step, then My turn early
    await pathMyTurn(page);
    await pathSolve(page);
    await pathNextKey(page);
    await pathSolve(page);
    let v = await pathv(page);
    ok('why: after a problem done on one\'s own, one quick question under "Every step checks out", with Skip', /^One quick question: why do .+ and .+ go together\?/.test(v.ckWhy) && v.ckWhy.includes('Skip'), v.ckWhy);
    const choices = await page.$$eval('.ck-why .explore-choice', (bs) => bs.map((b) => b.textContent));
    const right = choices.findIndex((c) => /count the same thing/.test(c));
    const wrong = choices.findIndex((c, i) => i !== right);
    await page.focus('.ck-why [data-fk^="ck:"]:nth-child(' + (wrong + 1) + ')');
    await page.keyboard.press('Enter');
    v = await pathv(page);
    ok('why: a reason that isn\'t it gets its answer and "Try once more", focus stays on the choices', v.ckWhy.includes('Try once more.') && /^ck:/.test(v.focus), v.ckWhy + ' ' + v.focus);
    await page.focus('.ck-why [data-fk^="ck:"]:nth-child(' + (right + 1) + ')');
    await page.keyboard.press('Enter');
    v = await pathv(page);
    ok('why: the right reason on try 2: "Yes. ...", the choices go, focus on the answer', v.ckWhy.includes('Yes. Terms with the same letter and power are called like terms.') && !v.ckWhy.includes('Skip') &&
      await page.evaluate(() => document.activeElement.classList.contains('ck-why__notes')), v.ckWhy);
    await page.check('#teacher-toggle');
    let tv = await page.textContent('#teacher');
    ok('why, teacher view: right on try 2 does not count (try 1 only); 1 of 3 without help', tv.includes('right on try 2 (after a problem; counts only on try 1)') && tv.includes('Without help: 1 of 3 varied problems') && tv.includes('pressed My turn early'), tv.slice(-1500));
    await page.uncheck('#teacher-toggle');
    await pathNextKey(page);
    v = await pathv(page);
    ok('path: up a level after a problem done on one\'s own: "You did that one on your own. Next up: Terms with x² too."', v.msg === 'You did that one on your own. Next up: Terms with x² too.' && v.level === 'Level 2 of 4: Terms with x² too' && v.strip[0] === 'Watch: now*', JSON.stringify(v));
    // level 2 quickly, skipping the why question
    await pathMyTurn(page); await pathSolve(page); await pathNextKey(page); await pathSolve(page);
    v = await pathv(page);
    ok('why: asked again (at most twice a visit) while none counts', /^One quick question/.test(v.ckWhy), v.ckWhy);
    await page.click('.ck-why [data-fk="ck-skip"]');
    ok('why: Skip takes the question away', (await pathv(page)).ckWhy === '');
    await pathNextKey(page);
    v = await pathv(page);
    ok('path: level 3, a minus sign before parentheses, Watch', v.level === 'Level 3 of 4: A minus sign before parentheses', v.level);
    await page.keyboard.press('Enter');
    v = await pathv(page);
    ok('path, level 3: the first worked line opens the parentheses with the flip caption, and the tiles show the frame opened', v.watchLines.length === 1 && !v.watchLines[0].includes('(') &&
      v.caption === 'The minus on the frame takes away every tile inside it, so each tile flips. Line 1 shows the parentheses opened.' && v.picture.length === 1, JSON.stringify(v));
    await page.screenshot({ path: path.join(SHOTS, 'path-watch-flip.png'), fullPage: true });
    await pathMyTurn(page);
    v = await pathv(page);
    ok('path, level 3 Finish 1: the opened line is done for the student', v.lines[0] && !v.lines[0].includes('(') && v.problem.includes('(') && v.rowBadges.join() === 'Done for you', JSON.stringify(v));
    await pathSolve(page);
    await pathNextKey(page);
    v = await pathv(page);
    ok('path, level 3 Finish 2: nothing done this time, the student opens the parentheses (the pictures are there)', v.lines.join('') === '' && v.msg === 'You finished it. Let’s finish one more like it.' &&
      v.intro === 'This time you open the parentheses. The pictures are here if you want them.' && v.explore, JSON.stringify(v));
    await page.click('#btn-explore');
    await page.waitForSelector('#explore [data-fk="openFrame"]');
    ok('explore: the panel starts at "Open the frame" with the prompt about the minus frame', (await text(page, '#explore-prompt')).startsWith('The minus on the frame takes away every tile inside it. Press Open the frame.') &&
      await page.evaluate(() => document.activeElement.getAttribute('data-fk')) === 'openFrame');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#line-0') && document.querySelector('#line-0').value.trim() !== '');
    v = await pathv(page);
    ok('explore: Open the frame writes the opened line (checked ok) with "Written with the pictures", and the usual start follows', !v.lines[0].includes('(') && v.rowBadges.join() === 'Written with the pictures' &&
      (await text(page, '#explore-status')).includes('Line 1 shows the parentheses opened.') && (await text(page, '#explore-prompt')).includes('Tap a term'), JSON.stringify(v) + (await text(page, '#explore-status')));
    ok('path, explore: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    // expr-5 on the Simplify tab: the explore button now shows (decision 4), and starts at Open the frame
    const { page, ctx, errors } = await newPage(browser, {});
    await pickProblem(page, '4x² − 3x + 2 − (x² − 5x + 6)');
    ok('explore: expr-5 now offers the pictures', await page.evaluate(() => !document.getElementById('btn-explore').hidden));
    await page.click('#btn-explore');
    await page.waitForSelector('#explore [data-fk="openFrame"]');
    await exBtn(page, 'openFrame');
    await page.waitForFunction(() => document.querySelector('#line-0').value.trim() !== '');
    ok('explore: expr-5 opened by the pictures', /4x² − 3x \+ 2 − x² \+ 5x − 6/.test(await page.inputValue('#line-0')), await page.inputValue('#line-0'));
    await pickProblem(page, '5x − 3(x − 2)');
    ok('explore: expr-7 (a number before parentheses) still has no button', await page.evaluate(() => document.getElementById('btn-explore').hidden));
    ok('explore expr-5: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    // Spanish
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    await page.click('#tab-path');
    let v = await pathv(page);
    ok('path, Spanish: the tab, the strip, the level and the buttons in Spanish', v.tabs.includes('Práctica de términos semejantes') && v.strip.join() === 'Mira: ahora*,Termina: después,Por tu cuenta: después' &&
      v.level === 'Nivel 1 de 4: Términos con x y números' && v.buttons.join() === 'Siguiente paso,Me toca', JSON.stringify(v));
    await page.click('#path-next-step');
    v = await pathv(page);
    ok('path, Spanish: "Paso 1 de n." and the caption in Spanish', v.status.startsWith('Paso 1 de') && v.status.includes('La línea 1: ') && v.caption === 'La línea 1 junta cada tipo de término.', v.status);
    await page.click('#path-my-turn');
    v = await pathv(page);
    ok('path, Spanish: "Hecha para ti"', v.rowBadges.join() === 'Hecha para ti' && v.intro.startsWith('La línea 1 ya está hecha.'), JSON.stringify(v));
    await pathSolve(page); await pathNextKey(page); await pathSolve(page);
    v = await pathv(page);
    ok('path, Spanish: the why question in Spanish', /^Una pregunta rápida: ¿por qué .+ van juntos\?/.test(v.ckWhy) && v.ckWhy.includes('Saltar'), v.ckWhy);
    await page.screenshot({ path: path.join(SHOTS, 'path-es.png'), fullPage: true });
    ok('path, Spanish: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  for (const look of [{ name: 'phone', viewport: { width: 390, height: 844 } }, { name: 'phone-dark', viewport: { width: 390, height: 844 }, dark: true }, { name: 'phone-forced', viewport: { width: 390, height: 844 }, forced: true }]) {
    const { page, ctx, errors } = await newPage(browser, look);
    await page.click('#tab-path');
    for (let n = 0; n < 3; n++) if (await page.$('#path-next-step')) await page.click('#path-next-step');
    const tabsFit = await page.evaluate(() => Array.from(document.querySelectorAll('#topic-tabs .tab')).map((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth; }));
    ok('path, ' + look.name + ': the topic tabs wrap, so every tab (the last, "Like terms practice", too) is on screen', tabsFit.length >= 8 && tabsFit.every(Boolean), JSON.stringify(tabsFit));
    const fit = await page.evaluate(() => ({ page: document.documentElement.scrollWidth <= window.innerWidth + 1, pic: Array.from(document.querySelectorAll('.path-pic svg')).every((s) => s.getBoundingClientRect().right <= document.querySelector('.path-pic__box').getBoundingClientRect().right + 1) }));
    ok('path, ' + look.name + ': nothing wider than the screen, the picture fits its box', fit.page && fit.pic, JSON.stringify(fit));
    await page.screenshot({ path: path.join(SHOTS, 'path-' + look.name + '.png'), fullPage: true });
    if (look.name === 'phone') {
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(300);
      // the worked problem is finished after its 3 steps, so there are two pictures: the last move and the result
      const fit2 = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.querySelectorAll('.path-pic svg').length === 2);
      ok('path, phone turned: the pictures are drawn again for the new width, nothing too wide', fit2);
      await page.click('#path-my-turn');
      const fin = await pathv(page);
      ok('path, phone: Finish with its badge', fin.rowBadges.join() === 'Done for you', JSON.stringify(fin.rowBadges));
    }
    ok('path, ' + look.name + ': no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    // the class server: Watch sends nothing; Finish and On your own count as "custom" with the five fields
    const os = require('os');
    const { createServer } = require('../server/index.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-e2e-path-'));
    const server = createServer({ client: null, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html'), teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
      classes: { file: path.join(dir, 'classes.json'), max: 50, createLimit: { max: 20, windowMs: 3600000 }, eventLimit: { max: 500, windowMs: 300000 } } });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
    const S1 = await serverPage(browser, base + '/?class=' + made.code);
    const sp = S1.page;
    await sp.waitForSelector('#class-leave');
    const sent = [];
    sp.on('request', (r) => { if (!/fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push({ what: r.method() + ' ' + new URL(r.url()).pathname, body: r.postData() }); });
    await sp.click('#tab-path');
    for (let n = 0; n < 8 && await sp.$('#path-next-step'); n++) await sp.click('#path-next-step');
    await sp.waitForTimeout(200);
    ok('class + path: Watch sends nothing', sent.length === 0, JSON.stringify(sent));
    await sp.click('#path-my-turn');
    await pathSolve(sp);
    await sp.waitForTimeout(400);
    await sp.click('#path-next');
    await pathSolve(sp, 1);
    await sp.waitForTimeout(400);
    const events = sent.filter((x) => x.what === 'POST /api/class/event').map((x) => JSON.parse(x.body));
    const FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes'];
    ok('class + path: only five-field bodies with problem "custom" (Finish finished; On your own counted when checked)', sent.every((x) => x.what === 'POST /api/class/event') && events.length >= 1 &&
      events.every((b) => Object.keys(b).every((k) => FIELDS.includes(k)) && b.problem === 'custom') && events[0].outcome === 'finished', JSON.stringify(events));
    ok('class + path: no page errors', S1.errors.length === 0, S1.errors.join(' | '));
    await S1.ctx.close();
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // ------------------------------------------------ 4e. The like-terms pilot (V5): "Subtract A from B" and a negative times parentheses
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await pickProblem(page, 'Subtract (x² − 3x + 4) from (5x² + x − 2)');
    let pl = await text(page, '#problem-line');
    ok('pilot: "Subtract A from B" shows with its verb and "from"', /^Subtract\s*\(x² − 3x \+ 4\)\s*from\s*\(5x² \+ x − 2\)/.test(pl.trim()), pl);
    await page.click('#btn-sample');
    await page.click('#btn-check');
    await tryAgain(page);
    await page.click('#btn-pm-hint');
    await page.waitForSelector('text=Hint 1');
    let fb = await text(page, '#feedback-body');
    ok('pilot: the reversed subtraction gets no picture (no card, and no section-3 picture: the reading of "Subtract A from B" stays hidden), and its own first hint', !(await page.$('#feedback-body figure.pm')) && !(await page.$('#feedback-body figure.vz')) && fb.includes('When you subtract A from B, which one do you start with? Check the order in line 1.'), fb.slice(0, 400));
    await page.check('#teacher-toggle');
    ok('pilot: the teacher view names it', (await text(page, '#teacher')).includes('Wrote a subtraction in reverse order'));
    await page.uncheck('#teacher-toggle');
    // a negative number times parentheses: the V3 card (no explore button, as before)
    await pickProblem(page, '−2(x − 4) + 3x');
    ok('pilot: −2(x − 4) + 3x has no explore button', await page.evaluate(() => document.getElementById('btn-explore').hidden));
    await page.click('#btn-sample');
    await page.click('#btn-check');
    await tryAgain(page);
    const card = await page.evaluate(() => { const f = document.querySelector('#feedback-body figure.pm'); return f ? f.dataset.pic + '/' + f.dataset.kind : null; });
    ok('pilot: its planted sign slip gets the tiles with the frame', card === 'tiles/group-sign', String(card));
    // the solution of a pilot problem checks complete on the page
    await pickProblem(page, '9x − (4x − 6)');
    await page.fill('#line-0', '9x − 4x + 6');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', '5x + 6');
    await page.click('#btn-check');
    ok('pilot: 9x − (4x − 6) solved', (await text(page, '#feedback-body')).includes('Every step checks out'));
    ok('pilot: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    const ES = await newPage(browser, { query: '?lang=es' });
    await pickProblem(ES.page, 'Resta (x² − 3x + 4) de (5x² + x − 2)');
    pl = await text(ES.page, '#problem-line');
    ok('pilot, Spanish: "Resta A de B"', /^Resta\s*\(x² − 3x \+ 4\)\s*de\s*\(5x² \+ x − 2\)/.test(pl.trim()), pl);
    await ES.page.click('#btn-sample');
    await ES.page.click('#btn-check');
    await tryAgain(ES.page);
    await ES.page.click('#btn-pm-hint');
    await ES.page.waitForSelector('text=Pista 1');
    ok('pilot, Spanish: the first hint in Spanish', (await text(ES.page, '#feedback-body')).includes('Cuando restas A de B, ¿con cuál empiezas? Revisa el orden en la línea 1.'));
    ok('pilot, Spanish: no page errors', ES.errors.length === 0, ES.errors.join(' | '));
    await ES.ctx.close();
  }

  // ------------------------------------------------ 4k. Small steps, section 1: show where, then what, then practice (by keyboard)
  // The first check only marks the line (the part under a wavy line, "look again", the screen-reader words); a later line
  // that doesn't follow the one before it is marked too; the first try that doesn't work names the slip; the second opens
  // the warm-up (three questions, then back with the work untouched); the mistake's home skill on the tree; the tutor log.
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const look = () => page.evaluate(() => {
      const row = document.querySelector('.row.is-wrong'), fb = document.getElementById('feedback-body'), mk = row && row.querySelector('.look-mark');
      return { flagged: row ? row.id : null, mark: mk ? mk.textContent : null, note: row && row.querySelector('.row-note') ? row.querySelector('.row-note').textContent : null,
        sr: row ? row.querySelector('.mark .sr-only').textContent : null, after: Array.from(document.querySelectorAll('.row.is-after')).map((r) => r.id + ':' + (r.querySelector('.look-mark') || {}).textContent + ':' + r.querySelector('.mark .sr-only').textContent),
        fb: fb.textContent, focus: document.activeElement ? (document.activeElement.getAttribute('data-fk') || document.activeElement.id) : null,
        wavy: mk ? getComputedStyle(mk).textDecorationStyle : null, lines: Array.from(document.querySelectorAll('.line-input')).map((i) => i.value) };
    });
    const checkKey = async () => { await page.focus('#btn-check'); await page.keyboard.press('Enter'); };
    await customProblem(page, 'Solve 2(x + 3) = 14');
    await page.fill('#line-0', '2x + 3 = 14');
    await page.click('#btn-add');
    await page.fill('#line-1', '2x = 11');
    await page.click('#btn-add');
    await page.fill('#line-2', '2x = 10');
    await checkKey();
    let v = await look();
    ok('s1: the first check marks line 1 with the 3 under a wavy line, "look again" and the screen-reader words, names the kind of slip right away with the engine\'s reason, and keeps hint 1 behind "I\'d like a hint"',
      v.flagged === 'row-0' && v.mark === '3' && v.wavy === 'wavy' && v.note === 'look again' && v.sr === 'Take another look at line 1, at 3.' &&
      v.fb.includes('Take another look at line 1') && v.fb.includes('This looks like a slip with the distributive property. Line 1 doesn’t follow from the problem.') && v.fb.includes('I’d like a hint') && !/needs another look|Hint 1|wrong|incorrect/i.test(v.fb), JSON.stringify(v));
    ok('s1: line 3 (2x = 10) doesn’t follow from line 2 and is marked too, at the 10; line 2 follows from the slip and is not a new slip', v.after.join() === 'row-2:10:Line 3 doesn’t follow from the line before it. Take another look.', JSON.stringify(v.after));
    await page.locator('#work').screenshot({ path: path.join(SHOTS, 's1-look-mark.png') });
    // the first try that doesn't work: the slip is named, the coach box opens with "I'd like a hint"
    await page.fill('#line-0', '2x + 5 = 14');
    await checkKey();
    v = await look();
    ok('s1: the first try that doesn’t work names the slip in kind words, with the mark moved to the 5', v.mark === '5' && v.fb.includes('Take another look at line 1') &&
      v.fb.includes('This looks like a slip with the distributive property.') && v.fb.includes('I’d like a hint') && !/wrong|incorrect/i.test(v.fb), JSON.stringify(v));
    // the second try that doesn't work: the warm-up, by keyboard
    await page.fill('#line-0', '2x + 4 = 14');
    await checkKey();
    v = await look();
    ok('s1: the second try that doesn’t work opens the warm-up, worded as a warm-up, with question 1 of 3 (the easiest)', v.fb.includes('Let’s warm up on this move.') && v.fb.includes('Question 1 of 3') && v.fb.includes('3(x + 2)') && !/punish|wrong/i.test(v.fb), v.fb.slice(0, 300));
    ok('s1: Tab from Check reaches the warm-up answer box', await tabUntil(page, () => document.activeElement.id === 'warm-input'));
    // the warm-up box: its message, the hint after a miss, the answer when shown, the buttons, whether typing is still open
    const warm = () => page.evaluate(() => {
      const q = (s) => document.querySelector(s), inp = q('#warm-input');
      return { msg: (q('[data-fk="warm-msg"]') || {}).textContent || '', hint: (q('.warm-q .hint') || {}).textContent || '', shown: (q('.warm-shown') || {}).textContent || '',
        buttons: Array.from(document.querySelectorAll('.warm-q .coach-actions button')).map((b) => b.textContent), open: !!inp && !inp.disabled, value: inp ? inp.value : null,
        focus: document.activeElement ? (document.activeElement.getAttribute('data-fk') || document.activeElement.id) : null, fb: document.getElementById('feedback-body').textContent };
    });
    // question 1: a miss, then right. The first miss gets a hint and one more try (no answer yet); the right answer clears the hint
    await page.keyboard.type('3x + 5');
    await page.keyboard.press('Enter');
    let w = await warm();
    ok('s1 warm-up, a miss: "Not yet. Read the hint, then try this one once more.", the hint (the question for what the engine saw), "Check again" and "Show me how", typing still open, no answer shown, focus on the message',
      w.msg === 'Not yet. Read the hint, then try this one once more.' && w.hint.includes('Hint 1') && w.hint.includes('Compare line 1 with the problem.') && w.buttons.join() === 'Check again,Show me how' &&
      w.open && w.shown === '' && w.focus === 'warm-msg' && !/3x \+ 6|wrong|incorrect/.test(w.fb), JSON.stringify(w));
    await page.fill('#warm-input', '3x + 6');
    await page.press('#warm-input', 'Enter');
    w = await warm();
    v = await look();
    ok('s1 warm-up, then right: "Nice.", the hint gone, focus on the message, then "On to the next one."', w.msg === 'Nice.' && w.hint === '' && w.shown === '' && v.focus === 'warm-msg' && w.buttons.join() === 'On to the next one.' && !w.open, JSON.stringify(w));
    ok('s1: Tab reaches the next button', await tabUntil(page, () => document.activeElement.getAttribute('data-fk') === 'warm-next'));
    await page.keyboard.press('Enter');
    v = await look();
    ok('s1: question 2 of 3, focus in its answer box', v.fb.includes('Question 2 of 3') && v.fb.includes('4(2x − 5)') && v.focus === 'warm-input', JSON.stringify(v));
    // question 2: the same slip as the student's own, then a second miss: the item's answer to compare with, then on (no third try)
    await page.keyboard.type('8x − 5');
    await page.keyboard.press('Enter');
    w = await warm();
    ok('s1 warm-up, the same slip: "That’s the same slip. Here is the help once more." with the step-c question, and one more try', w.msg === 'That’s the same slip. Here is the help once more.' &&
      w.hint.includes('which terms inside the group does it multiply') && w.buttons.join() === 'Check again,Show me how' && w.open && w.shown === '', JSON.stringify(w));
    await page.fill('#warm-input', '8x − 9');
    await page.press('#warm-input', 'Enter');
    w = await warm();
    ok('s1 warm-up, a second miss: "Here is how it comes out. Compare it with your answer." with the item’s answer under an "Answer" tag, typing closed, only the way on',
      w.msg === 'Here is how it comes out. Compare it with your answer.' && /^Answer\s*8x [−-] 20$/.test(w.shown.trim()) && !w.open && w.buttons.join() === 'On to the next one.' && w.focus === 'warm-msg', JSON.stringify(w));
    await page.focus('[data-fk="warm-next"]');
    await page.keyboard.press('Enter');
    // question 3: a miss, then "Show me how": the answer, then "Back to your problem"
    await page.keyboard.type('6x − 4');
    await page.keyboard.press('Enter');
    w = await warm();
    ok('s1 warm-up, question 3, a miss: the hint and "Show me how"', w.msg === 'Not yet. Read the hint, then try this one once more.' && w.buttons.join() === 'Check again,Show me how' && w.fb.includes('Question 3 of 3'), JSON.stringify(w));
    await page.focus('[data-fk="warm-show"]');
    await page.keyboard.press('Enter');
    w = await warm();
    ok('s1 warm-up, "Show me how": the item’s answer under its tag, then "Back to your problem" (no loop)', w.msg === 'Here is how it comes out. Compare it with your answer.' && /^Answer\s*6x [−-] 3$/.test(w.shown.trim()) &&
      !w.open && w.buttons.join() === 'Back to your problem' && w.focus === 'warm-msg', JSON.stringify(w));
    await page.focus('[data-fk="warm-back"]');
    await page.keyboard.press('Enter');
    v = await look();
    ok('s1: back from the warm-up: the work is just as the student left it, the slip still named, focus on the marked line',
      v.lines.join('|') === '2x + 4 = 14|2x = 11|2x = 10' && v.fb.includes('This looks like a slip with the distributive property.') && v.focus === 'line-0', JSON.stringify(v));
    // another slip on the same line: no second warm-up (never a loop)
    await page.fill('#line-0', '2x + 7 = 14');
    await checkKey();
    v = await look();
    ok('s1: a third try that doesn’t work stays with the named slip and the coach box: the warm-up never loops', !v.fb.includes('warm up') && v.fb.includes('This looks like a slip'), v.fb.slice(0, 200));
    // the fix
    await page.fill('#line-0', '2x + 6 = 14');
    await page.fill('#line-1', '2x = 8');
    await page.fill('#line-2', 'x = 4');
    await checkKey();
    v = await look();
    ok('s1: the fix: every step checks out, no marks left', v.flagged === null && v.after.length === 0 && v.fb.includes('Every step checks out'), JSON.stringify(v));
    // the tree: the mistake's home skill (found-distribute) is "working on it"; the tutor log
    await page.click('#view-tab-tree');
    const st = await treeStatus(page, 'found-distribute', true);
    // with section 5's pool, "Distribute a positive number" waits on skills under it, so the stumble shows on a locked box
    // (the tutor view still logs it); on an open skill it reads "Working on it"
    ok('s1: the slip’s home skill shows the stumble on the tree ("Working on it" when open; the tutor log either way)', /^(working|locked)\|/.test(st), st);
    await page.check('#tree-tutor');
    const tut = await text(page, '#tree-tutor-summary');
    ok('s1: the tutor view logs the mistake: its type, its skill, 4 tries (three before the warm-up and one after), the warm-up', tut.includes('Mistakes this visit') && tut.includes('Distributed to only part of the parentheses') && tut.includes(SKILL_NAME['found-distribute']) &&
      /Distributed to only part of the parentheses[^\n]*Distribute a positive number[^\n]*4[^\n]*yes/.test(tut.replace(/\s+/g, ' ')), tut.slice(tut.indexOf('Mistakes this visit'), tut.indexOf('Mistakes this visit') + 300));
    await page.uncheck('#tree-tutor');
    ok('s1: nothing stored but the teacher toggle', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
    ok('s1: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // a done skill stays done and glows "ready for a refresh" after a slip of its kind; the Spanish words; the photo lines
  {
    const SCODE = require('../src/savecode.js');
    const { page, ctx, errors } = await newPage(browser, {});
    await page.click('#view-tab-tree');
    const d = new Date(), dayStr = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    await page.fill('#save-input', SCODE.encode({ day: dayStr, done: ['found-distribute'] }));
    await page.click('#save-load');
    ok('s1 refresh: found-distribute loaded as done', (await treeStatus(page, 'found-distribute')) === 'done');
    await page.click('#view-tab-practice');
    await customProblem(page, 'Simplify 4(x + 5)');
    await page.fill('#line-0', '4x + 5');
    await page.click('#btn-check');
    await page.click('#view-tab-tree');
    const st = await treeStatus(page, 'found-distribute', true);
    ok('s1 refresh: after a distributing slip the done skill stays done and shows "Ready for a refresh"', st.startsWith('refresh|') && st.includes('Ready for a refresh'), st);
    await page.click('#view-tab-practice');
    await page.fill('#line-0', '4x + 20');
    await page.click('#btn-check');
    await page.click('#view-tab-tree');
    ok('s1 refresh: solved with no help again, the glow goes', (await treeStatus(page, 'found-distribute')) === 'done');
    ok('s1 refresh: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Algebra 1 plan, item 1: a term taken away inside one side (Dulce's line, 3x + 5x + 4 = 20 as 2x + 4 = 20) is named
  // "combining terms on one side", never "moving a term to the other side": no "changed sides" wording anywhere in the
  // box through the ladder, no balance with the both-pans caption (visuals.byMistake gives this slip no picture), hint 3
  // the lin-combine-first worked example (multi-step), the later lines left alone, the stumble on lin-combine-first, the
  // tutor log's new label. (The worked example card draws its own picture of the example's problem, section 4's
  // behavior for every lin-combine-first example: a level balance with no caption; its label is read apart.)
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const box = () => page.evaluate(() => {
      const fb = document.getElementById('feedback-body'), figs = Array.from(fb.querySelectorAll('figure')), ex = fb.querySelector('.exm-card');
      // (Part 2, item 4 put the "same pan vs both pans" balance in this box, figure.ct: its own words are checked in its own block below)
      const ct = fb.querySelector('figure.ct');
      const outside = (e) => (!ex || !ex.contains(e)) && (!ct || !ct.contains(e));
      return { text: ct ? fb.textContent.replace(ct.textContent, '') : fb.textContent, labels: Array.from(fb.querySelectorAll('[aria-label]')).filter(outside).map((e) => e.getAttribute('aria-label')).join(' | '),
        pics: figs.map((f) => f.dataset.pic || f.className), captions: figs.filter((f) => f !== ct).map((f) => (f.querySelector('figcaption') || {}).textContent || ''),
        exPic: ex && ex.querySelector('svg') ? { label: ex.querySelector('svg').getAttribute('aria-label'), caption: !!ex.querySelector('figcaption') } : null,
        flagged: Array.from(document.querySelectorAll('.row.is-wrong')).map((r) => r.id), after: Array.from(document.querySelectorAll('.row.is-after')).map((r) => r.id) };
    });
    const SIDES = /changed sides|to the other side|Both pans|\bpans?\b/i;
    await customProblem(page, 'Solve 3x + 5x + 4 = 20');
    await page.fill('#line-0', '2x + 4 = 20');
    await page.click('#btn-add');
    await page.fill('#line-1', '2x = 16');
    await page.click('#btn-add');
    await page.fill('#line-2', 'x = 8');
    await page.click('#btn-check');
    let v = await box();
    ok('s1, inverse inside one side: Dulce’s line is named "combining terms on one side" on the first check; only line 1 is marked, lines 2 and 3 follow from it and are left alone',
      v.flagged.join() === 'row-0' && v.after.length === 0 && v.text.includes('This looks like a slip with combining terms on one side.') && v.text.includes('I’d like a hint'), JSON.stringify(v));
    ok('s1, inverse inside one side: no "changed sides" wording, no balance with the both-pans caption; the only picture is the Part 2 contrast balance, nothing worked out',
      !SIDES.test(v.text + ' ' + v.labels + ' ' + v.captions.join(' ')) && v.pics.join() === 'contrast' && !/8x|x = 2\b/.test(v.text + ' ' + v.labels), JSON.stringify({ pics: v.pics, captions: v.captions, text: v.text.slice(0, 200) }));
    await tryAgain(page);
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('text=Hint 1');
    await page.click('[data-fk="still-stuck"]');
    await page.waitForSelector('text=Hint 2');
    await page.click('[data-fk="show-example"]');
    await page.waitForSelector('text=Hint 3');
    v = await box();
    const h3 = await page.$eval('#feedback-body [data-fk="hint-3"]', (e) => ({ text: e.textContent, problem: (e.querySelector('.ex-problem') || {}).textContent || '', steps: e.querySelectorAll('.exm-steps li').length, src: (e.querySelector('.hint-src') || {}).textContent || '' }));
    ok('s1, inverse inside one side: hints 1 and 2 are the catalog’s (the same side; the side that lost a term), still no "changed sides" wording in the box and no coach-box picture but the contrast balance',
      v.text.includes('Are the two x-terms on the same side of the equals sign?') && v.text.includes('In line 1, one side lost a term and the other side stayed the same.') && !SIDES.test(v.text + ' ' + v.labels) && v.pics.join() === 'contrast', JSON.stringify({ labels: v.labels, pics: v.pics, text: v.text.slice(0, 400) }));
    ok('s1, inverse inside one side: hint 3 is the lin-combine-first worked example (combine first, then undo), multi-step, never the student’s numbers; its own picture, when it draws, is the example’s level balance with no caption',
      /Here’s a similar problem, worked correctly:/.test(h3.text) && /4x \+ 5 − x = 17/.test(h3.problem) && h3.steps === 3 && h3.src === 'Worked example, checked step by step by the math checker' && !/8x|x = 2\b/.test(h3.text) &&
      (!v.exPic || (/left pan: 4x, 5, −x\. On the right pan: 17\./.test(v.exPic.label) && !v.exPic.caption)), JSON.stringify({ h3, exPic: v.exPic }));
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 's1-inverse-inside-side.png') });
    // the tree and the tutor log: the stumble lands on lin-combine-first with the new label
    await page.click('#view-tab-tree');
    const st = await treeStatus(page, 'lin-combine-first');
    ok('s1, inverse inside one side: the stumble lands on "combine first" on the tree ("Working on it" when open; the tutor log either way)', /^(working|locked)$/.test(st), st);
    await page.check('#tree-tutor');
    const tut = (await text(page, '#tree-tutor-summary')).replace(/\s+/g, ' ');
    ok('s1, inverse inside one side: the tutor log reads the new label with its home skill', tut.includes('Took a term away inside one side instead of combining') && tut.includes(SKILL_NAME['lin-combine-first']), tut.slice(tut.indexOf('Mistakes this visit'), tut.indexOf('Mistakes this visit') + 300));
    await page.uncheck('#tree-tutor');
    ok('s1, inverse inside one side: nothing stored but the teacher toggle', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
    ok('s1, inverse inside one side: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------ 4l. Small steps, section 2: "What's next?", copy-down lines, the gentle offer, the phone keyboard
  {
    const { page, ctx, errors } = await newPage(browser, { viewport: { width: 400, height: 800 }, scale: 2, clock: true });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const nx = () => page.evaluate(() => {
      const n = document.querySelector('#feedback-body .next');
      return { text: n ? n.textContent : null, levels: n ? n.querySelectorAll('.next-level').length : 0, mark: n && n.querySelector('.next-mark') ? n.querySelector('.next-mark').textContent : null,
        menu: n ? Array.from(n.querySelectorAll('.next-move')).map((b) => b.textContent + '|' + b.getAttribute('aria-pressed') + (b.disabled ? '|off' : '')) : [],
        note: n && n.querySelector('.next-note') ? n.querySelector('.next-note').textContent : null, pic: n ? n.querySelectorAll('.next-pic svg').length : 0,
        example: n && n.querySelector('.example') ? n.querySelector('.example').textContent : null,
        focus: document.activeElement ? (document.activeElement.getAttribute('data-fk') || document.activeElement.id) : null,
        offer: document.getElementById('next-offer').hidden ? null : document.getElementById('next-offer').textContent,
        lines: Array.from(document.querySelectorAll('.line-input')).map((i) => i.value + (i.closest('.row').classList.contains('is-copy') ? '*' : '')),
        keys: Array.from(document.querySelectorAll('#keys .key')).filter((k) => k.offsetParent !== null).map((k) => k.textContent), scrollW: document.documentElement.scrollWidth };
    });
    await customProblem(page, 'Solve 2(x + 3) = 14');
    // the phone keyboard: the first keys, "More keys", insertion by keyboard, no sideways scrolling at 400 px
    let v = await nx();
    ok('s2, keys: at 400 px the keyboard shows x, x², the signs, parentheses, the fraction bar, ≤ and ≥, and "More keys"; the page fits', v.keys.join(' ') === 'x x² ( ) − / ≤ ≥ More keys' && v.scrollW <= 400, JSON.stringify(v.keys) + ' ' + v.scrollW);
    await page.focus('#line-0');
    await page.keyboard.type('2');
    await page.focus('button[aria-label="Insert x²"]');
    await page.keyboard.press('Enter');
    ok('s2, keys: a key pressed by keyboard inserts at the caret', (await page.inputValue('#line-0')) === '2^2');
    await page.focus('#keys-more');
    await page.keyboard.press('Enter');
    v = await nx();
    ok('s2, keys: "More keys" opens the rest and says so (aria-expanded), focus stays on it', v.keys.length > 12 && v.keys[v.keys.length - 1] === 'Fewer keys' && v.focus === 'keys-more' && await page.$eval('#keys-more', (b) => b.getAttribute('aria-expanded') === 'true'), JSON.stringify(v.keys));
    await page.keyboard.press('Enter');
    ok('s2, keys: "Fewer keys" closes them again', (await nx()).keys.length === 9);
    await page.fill('#line-0', '');
    // "What's next?" from the problem: four levels by keyboard, nothing shows the next line
    await page.focus('#btn-next');
    await page.keyboard.press('Enter');
    v = await nx();
    ok('s2, next 1: the part to look at (the group 2(x + 3)) marked in the problem, focus on the help, no line written for the student', v.levels === 1 && v.mark === '2(x + 3)' && v.text.includes('Look at this part of the problem.') && v.focus === 'nx-level-1' && !v.text.includes('2x + 6'), JSON.stringify(v));
    await page.focus('[data-fk="nx-more"]');
    await page.keyboard.press('Enter');
    v = await nx();
    ok('s2, next 2: a menu of 4 moves holding "Distribute", focus on level 2', v.levels === 2 && v.menu.length === 4 && v.menu.some((m) => m.startsWith('Distribute|')) && v.focus === 'nx-level-2', JSON.stringify(v.menu));
    await page.focus('[data-fk="nx-move-combine-like-terms"]');
    await page.keyboard.press('Enter');
    v = await nx();
    ok('s2, next 2: a move that isn’t next: "That’s not the move this hint has in mind. Try another one.", the button marked tried, focus on the note', v.note === 'That’s not the move this hint has in mind. Try another one.' && v.menu.some((m) => m.startsWith('Combine like terms|true')) && v.focus === 'nx-pick-note', JSON.stringify(v));
    await page.focus('[data-fk="nx-move-distribute"]');
    await page.keyboard.press('Enter');
    v = await nx();
    ok('s2, next 2: the right move: "Yes, that’s the move.", the menu closes', v.note === 'Yes, that’s the move. Try it on your next line.' && v.menu.every((m) => m.endsWith('|off')), JSON.stringify(v));
    await page.focus('[data-fk="nx-more"]');
    await page.keyboard.press('Enter');
    v = await nx();
    const pic3 = await page.evaluate(() => { const s = document.querySelector('#feedback-body .next .next-pic svg'); return s ? { model: s.getAttribute('data-model'), role: s.getAttribute('role'), label: s.getAttribute('aria-label'), texts: Array.from(s.querySelectorAll('text')).map((t) => t.textContent) } : null; });
    ok('s2, next 3: the picture level: the area model of 2(x + 3) (section 3), an SVG with role img and its words, focus on level 3; the product and the answer appear nowhere',
      v.levels === 3 && v.focus === 'nx-level-3' && v.pic === 1 && pic3 && pic3.model === 'area' && pic3.role === 'img' && pic3.label === 'An area model. It shows 2(x + 3). Down the side: 2. Across the top: x, 3. Each box inside is blank. What goes in each one?' &&
      pic3.texts.join() === 'x,3,2,?,?' && !v.text.includes('2x + 6') && !/x = 4\b/.test(v.text), JSON.stringify({ pic: v.pic, levels: v.levels, pic3 }));
    await page.focus('[data-fk="nx-more"]');
    await page.keyboard.press('Enter');
    v = await nx();
    ok('s2, next 4: a worked example of the move with other numbers, its steps, the move and the why; never the student’s line or answer', v.levels === 4 && v.example && v.example.includes('Move') && v.example.includes('Why') &&
      /Solve \d\(x \+ \d\) = \d+/.test(v.example) && !v.example.includes('2(x + 3)') && !/x = 4\b/.test(v.example) && !(await page.$('[data-fk="nx-more"]')), v.example);
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 's2-next-levels.png') });
    // copy-down: Enter makes the next line a copy of the line above, marked until changed; an unchanged copy isn't checked
    await page.fill('#line-0', '2x + 6 = 14');
    await page.press('#line-0', 'Enter');
    v = await nx();
    ok('s2, copy: Enter starts the new line as a copy of the line above, marked as a copy, with its words for a screen reader', v.lines.join('|') === '2x + 6 = 14|2x + 6 = 14*' &&
      (await page.$eval('#line-1', (i) => document.getElementById(i.getAttribute('aria-describedby')).textContent)) === 'Copied from the line above. Change the part you’re working on.', JSON.stringify(v.lines));
    ok('s2, copy: focus is at the end of the copied line', await page.evaluate(() => document.activeElement.id === 'line-1' && document.activeElement.selectionStart === document.activeElement.value.length));
    await page.click('#btn-check');
    v = await nx();
    ok('s2, copy: an unchanged copy isn’t a step: the check sees one line, unfinished, and no mark on the copy', !(await page.$('#row-1.is-wrong')) && !(await page.$('#row-1.is-ok')) && (await text(page, '#feedback-body')).includes('Every step is correct so far'), (await text(page, '#feedback-body')).slice(0, 200));
    await page.fill('#line-1', '2x = 8');
    v = await nx();
    ok('s2, copy: once changed, the copy mark goes', v.lines.join('|') === '2x + 6 = 14|2x = 8', JSON.stringify(v.lines));
    await page.click('#btn-add');
    v = await nx();
    ok('s2, copy: "+ Add a line" copies the last line too', v.lines.join('|') === '2x + 6 = 14|2x = 8|2x = 8*', JSON.stringify(v.lines));
    await page.fill('#line-2', 'x = 4');
    await page.click('#btn-check');
    ok('s2, copy: finished', (await text(page, '#feedback-body')).includes('Every step checks out'));
    await page.click('#btn-next');
    v = await nx();
    ok('s2, next: on a finished problem it says so kindly', v.text.includes('You finished this one. Nice work.'), v.text);
    // the gentle offer after 45 seconds with no change, not while finished; it goes when the student types
    await customProblem(page, 'Solve 5x + 8 = 43');
    await page.fill('#line-0', '5x = 35');
    await page.click('#btn-check');
    await page.clock.runFor(44000);
    ok('s2, offer: nothing before 45 seconds', (await nx()).offer === null);
    await page.clock.runFor(2000);
    v = await nx();
    ok('s2, offer: after 45 seconds with no change, one quiet line offers "What’s next?"', v.offer === 'If you’re stuck, press “What’s next?” for one small step.', JSON.stringify(v.offer));
    await page.type('#line-0', ' ');
    ok('s2, offer: typing takes the offer away', (await nx()).offer === null);
    await page.fill('#line-0', '5x = 35');
    await page.click('#btn-add');
    await page.fill('#line-1', 'x = 7');
    await page.click('#btn-check');
    await page.clock.runFor(50000);
    ok('s2, offer: no offer on a finished problem', (await nx()).offer === null);
    // graded practice sets: "Practice this skill" opens the easiest problem first
    await page.click('#view-tab-tree');
    // (with section 5's pool the one-step equation waits on the integer skills; "Add and subtract integers" is open at the start)
    await treeShow(page, 'found-integer-add-sub');
    await treeOpen(page, 'found-integer-add-sub');
    await page.click('#tree-details .tree-practice');
    const shown = (await text(page, '#problem-line')).trim(), poolD = require('../data/problems-pool.json').problems;
    const openedP = poolD.find((p) => (p.story && shown.includes(p.story)) || (p.text && shown.includes(p.text.replace(/^Simplify /, ''))));
    ok('s2, sets: "Practice this skill" starts with a one-move problem (an easy one from the pool)', !!openedP && openedP.level === 1 && openedP.skills[0] === 'found-integer-add-sub', shown + ' → ' + (openedP && openedP.id));
    // the tutor view logs the moves "What's next?" was pressed for
    await page.click('#view-tab-tree');
    await page.check('#tree-tutor');
    const tut = await text(page, '#tree-tutor-summary');
    ok('s2, tutor view: the moves "What’s next?" was used for', tut.includes('“What’s next?” this visit, by move') && tut.includes('Distribute × 1'), tut.slice(tut.indexOf('What’s next'), tut.indexOf('What’s next') + 200));
    await page.uncheck('#tree-tutor');
    ok('s2: no sideways scrolling at 400 px', (await nx()).scrollW <= 400);
    ok('s2: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    // Spanish: the button, the levels and the move names in Spanish
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    await page.click('#btn-next');
    const es = await text(page, '#feedback-body .next');
    ok('s2, es: "¿Qué sigue?" in Spanish, level 1 in Spanish', (await text(page, '#btn-next')) === '¿Qué sigue?' && es.includes('Ayuda 1 de 4') && es.includes('Mira esta parte'), es.slice(0, 200));
    await page.click('[data-fk="nx-more"]');
    const es2 = await page.$$eval('.next-move', (bs) => bs.map((b) => b.textContent));
    ok('s2, es: the moves in Spanish', es2.includes('Distribuir') && es2.length === 4, JSON.stringify(es2));
    ok('s2, es: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }


  // ------------------------------------------------ 4m. Small steps, section 3: the visual hint in the coach box (and at level 3, above)
  // A slip with no like-terms card (the distributive property) gets the picture mapped to its home skill, drawn from
  // the line before (here the problem): an SVG with role img and its words, kept through the hint ladder, nothing
  // worked out in it; the Spanish words; dark and forced colors draw without errors; nothing stored.
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const vz = () => page.evaluate(() => {
      const f = document.querySelector('#feedback-body figure.vz'), s = f && f.querySelector('svg'), fb = document.getElementById('feedback-body');
      return { fig: !!f, pic: f ? f.dataset.pic : null, of: f && f.querySelector('.pm-of') ? f.querySelector('.pm-of').textContent : null, caption: f && f.querySelector('figcaption') ? f.querySelector('figcaption').textContent : null,
        role: s ? s.getAttribute('role') : null, label: s ? s.getAttribute('aria-label') : null, texts: s ? Array.from(s.querySelectorAll('text')).map((t) => t.textContent) : [], kept: !!(f && f.__kept),
        text: fb.textContent, labels: Array.from(fb.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label')).join(' | '), figures: fb.querySelectorAll('figure').length };
    });
    await customProblem(page, 'Solve 2(x + 3) = 14');
    await page.fill('#line-0', '2x + 3 = 14');
    await page.click('#btn-check');
    let v = await vz();
    ok('s3: the first check names the slip and brings its picture right away', v.fig && v.pic === 'area' && v.text.includes('This looks like a slip with the distributive property.'), v.text.slice(0, 120));
    await tryAgain(page);
    v = await vz();
    ok('s3: the named slip (distributive property) gets the area model of the problem: the figure, "The problem as a picture.", an SVG with role img and its words, the caption',
      v.fig && v.pic === 'area' && v.of === 'The problem as a picture.' && v.role === 'img' && v.label === 'An area model. It shows 2(x + 3). Down the side: 2. Across the top: x, 3. Each box inside is blank. What goes in each one?' &&
      v.caption === 'Each box inside gets the product of its row and its column.' && v.texts.join() === 'x,3,2,?,?' && v.figures === 1, JSON.stringify(v));
    ok('s3: nothing in the box, its labels or the picture reads the product, the next line or the answer', !/2x \+ 6|2x\+6|x = 4\b|2x = 8/.test(v.text + ' ' + v.labels + ' ' + v.texts.join(' ')), v.text + ' | ' + v.labels);
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 's3-area-light.png') });
    await page.evaluate(() => { document.querySelector('#feedback-body figure.vz').__kept = true; });
    await page.click('[data-fk="pm-hint"]');
    await page.waitForSelector('text=Hint 1');
    v = await vz();
    ok('s3: through "I’d like a hint" the figure is the same node (not read again) and hint 1 comes under it', v.kept && v.fig && v.text.includes('Hint 1') && v.figures === 1, JSON.stringify({ kept: v.kept, figures: v.figures }));
    // a fix: the picture goes with the verdict
    await page.fill('#line-0', '2x + 6 = 14');
    await page.click('#btn-check');
    v = await vz();
    ok('s3: once the line is fixed, no figure is left', !v.fig && v.text.includes('So far, so good'), v.text.slice(0, 100));
    // the balance for an equation slip (undo adding): the line before as a picture
    await customProblem(page, 'Solve 3x + 5 = 20');
    await page.fill('#line-0', '3x = 25');
    await page.click('#btn-check');
    await tryAgain(page);
    v = await vz();
    ok('s3: an undo-adding slip gets the balance of the problem (its home skill’s first picture): both pans as written, level', v.fig && v.pic === 'balance' && v.label === 'A balance scale. On the left pan: 3x, 5. On the right pan: 20. The pans are level.' && !/3x = 15|x = 5\b/.test(v.text + v.labels), JSON.stringify(v));
    ok('s3: no page errors', errors.length === 0, errors.join(' | '));
    ok('s3: nothing stored but the teacher toggle', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
    await ctx.close();
    // Spanish, dark, forced colors
    const ES = await newPage(browser, { query: '?lang=es', dark: true, forced: true });
    await ES.page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    await ES.page.click('#tab-custom');
    await ES.page.fill('#custom-problem', 'Resuelve 2(x + 3) = 14');
    await useTyped(ES.page);
    await ES.page.fill('#line-0', '2x + 3 = 14');
    await ES.page.click('#btn-check');
    await tryAgain(ES.page);
    const es = await ES.page.evaluate(() => {
      const f = document.querySelector('#feedback-body figure.vz'), s = f && f.querySelector('svg'), cell = s && s.querySelector('.vz-cell');
      return { label: s ? s.getAttribute('aria-label') : null, of: f && f.querySelector('.pm-of') ? f.querySelector('.pm-of').textContent : null, stroke: cell ? getComputedStyle(cell).stroke : null, forced: matchMedia('(forced-colors: active)').matches };
    });
    ok('s3, Spanish + forced colors: the words in Spanish, the picture drawn in the system colors', es.label === 'Un modelo de área. Muestra 2(x + 3). Por el lado: 2. Por arriba: x, 3. Cada casilla de adentro está vacía. ¿Qué va en cada una?' && es.of === 'El problema como dibujo.' && es.forced && es.stroke && es.stroke !== 'none', JSON.stringify(es));
    await ES.page.locator('#feedback').screenshot({ path: path.join(SHOTS, 's3-area-es-forced.png') });
    ok('s3, Spanish: no page errors', ES.errors.length === 0, ES.errors.join(' | '));
    await ES.ctx.close();
  }

  // ------------------------------------------------ 4n. Small steps, section 4: "See an example" (worked examples)
  // Always there next to Check: a worked example of the problem's skill with other numbers, every step with its move and
  // why, the skill's picture, easier and harder ones by keyboard, never the student's problem; the hint ladder's
  // "Show me a similar example" gives the same kind of example; a skill with no examples gets the template one;
  // Spanish; the tutor log; nothing stored.
  {
    const { page, ctx, errors } = await newPage(browser, { viewport: { width: 400, height: 800 } });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const xv = () => page.evaluate(() => {
      const x = document.querySelector('#feedback-body .exm');
      return x ? { text: x.textContent, level: x.querySelector('.exm-level') ? x.querySelector('.exm-level').textContent : null, problem: x.querySelector('.ex-problem') ? x.querySelector('.ex-problem').textContent : null,
        steps: Array.from(x.querySelectorAll('.exm-steps > li')).map((li) => (li.querySelector('.exm-line') || li).textContent.trim()), moves: Array.from(x.querySelectorAll('.ex-move')).map((e) => e.textContent), whys: Array.from(x.querySelectorAll('.ex-why')).map((e) => e.textContent),
        pic: x.querySelectorAll('svg').length, picLabel: x.querySelector('svg') ? x.querySelector('svg').getAttribute('aria-label') : null, btns: Array.from(x.querySelectorAll('button')).map((b) => b.textContent),
        focus: document.activeElement ? (document.activeElement.getAttribute('data-fk') || document.activeElement.id) : null, scrollW: document.documentElement.scrollWidth } : null;
    });
    await customProblem(page, 'Solve 2x + 3 = 11');
    ok('s4: the button is next to Check, with its words for a screen reader', (await page.$eval('#btn-example', (b) => b.textContent + '|' + b.getAttribute('aria-label'))) === 'See an example|A worked example of this kind of problem, with other numbers. Never your own problem.');
    await page.focus('#btn-example');
    await page.keyboard.press('Enter');
    let v = await xv();
    ok('s4: Enter opens a typical worked example of the two-step skill (not the student\'s problem), each step with its line, move and why, the balance picture, focus on the panel, "Show a harder one" and Close',
      v && v.level === 'A typical one' && v.problem === 'Solve 5x − 7 = 18' && v.steps.join('|') === '5x = 25|x = 5' && v.moves.join('|') === 'Move Undo adding or subtracting (on both sides)|Move Undo multiplying or dividing (on both sides)' &&
      v.whys.join('|') === 'Why 7 was taken away, so add 7 to both sides.|Why Divide both sides by 5.' && v.pic === 1 && v.picLabel === 'A balance scale. On the left pan: 5x, −7. On the right pan: 18. The pans are level.' &&
      v.btns.join('|') === 'Show a harder one|Close' && v.focus === 'exm-top' && v.scrollW <= 400, JSON.stringify(v));
    ok('s4: nothing in the example is the student\'s problem or its answer', !/2x \+ 3 = 11|x = 4\b|2x = 8/.test(v.text), v.text);
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 's4-example-phone.png') });
    await page.focus('[data-fk="exm-harder"]');
    await page.keyboard.press('Enter');
    v = await xv();
    ok('s4: "Show a harder one" by keyboard: the harder example, now "Show an easier one", focus back on the panel', v.level === 'A harder one' && v.problem === 'Solve 9 − 4x = 21' && v.btns.join('|') === 'Show an easier one|Close' && v.focus === 'exm-top', JSON.stringify({ level: v.level, problem: v.problem, btns: v.btns, focus: v.focus }));
    ok('s4: the easy example (the student\'s own problem) is never offered: the harder one has no "harder" and the typical one no "easier"', !v.btns.includes('Show a harder one'));
    await page.focus('[data-fk="exm-close"]');
    await page.keyboard.press('Enter');
    ok('s4: Close removes the panel and puts focus back on the button', (await xv()) === null && (await page.evaluate(() => document.activeElement.id)) === 'btn-example');
    // the hint ladder's example is the same kind of worked example (built-in, no AI)
    await page.fill('#line-0', '2x = 14');
    await page.click('#btn-check');
    await tryAgain(page);
    await page.click('[data-fk="pm-hint"]');
    await page.waitForSelector('text=Hint 1');
    await page.click('[data-fk="still-stuck"]');
    await page.waitForSelector('text=Hint 2');
    await page.click('[data-fk="show-example"]');
    await page.waitForSelector('text=Hint 3');
    const h3 = await page.$eval('#feedback-body [data-fk="hint-3"]', (e) => ({ text: e.textContent, moves: e.querySelectorAll('.ex-move').length, src: e.querySelector('.hint-src').textContent }));
    ok('s4: the ladder\'s "Show me a similar example" is a worked example of the slip\'s skill with its moves and whys, marked as checked step by step', /Here’s a similar problem, worked correctly:/.test(h3.text) && h3.moves >= 1 && /Move /.test(h3.text) && /Why /.test(h3.text) && h3.src === 'Worked example, checked step by step by the math checker' && !/2x \+ 3 = 11|x = 4\b/.test(h3.text), JSON.stringify(h3));
    // a quadratic: part 2's generated examples (data/examples-pool.json) for its skill, with levels, never the student's numbers
    await customProblem(page, 'Solve x² − 5x + 6 = 0');
    await page.click('#btn-example');
    v = await xv();
    ok('s4: a quadratic: a generated worked example of its skill (part 2), with its moves and level buttons, never the student\'s problem', v && /Solve x² \+ \d+x \+ \d+ = 0/.test(v.text) && /Move Factor/.test(v.text) && !/x² − 5x \+ 6/.test(v.text) && v.btns.includes('Close') && v.btns.length >= 2, JSON.stringify({ text: v && v.text.slice(0, 160), btns: v && v.btns }));
    await page.focus('[data-fk="exm-close"]');
    await page.keyboard.press('Enter');
    // a shape with no skill (no real solutions): the template example of the next move with other numbers, no level buttons
    await customProblem(page, 'Solve 2x² − 5x + 6 = 0');
    await page.click('#btn-example');
    v = await xv();
    ok('s4: a problem with no skill example: the template example of the next move (the quadratic formula) with other numbers, no level buttons', v && v.level === null && /Move Use the quadratic formula/.test(v.text) && /Solve x² [+−] \d*x [+−] \d+ = 0/.test(v.text) && !/2x² − 5x \+ 6/.test(v.text) && v.btns.join() === 'Close', JSON.stringify({ text: v && v.text.slice(0, 160), btns: v && v.btns }));
    // a word problem: its example is a story example, the equation never the student's
    await page.click('#tab-word');
    await page.click('.problem-btn >> nth=0');
    await page.click('#btn-example');
    v = await xv();
    ok('s4: a word problem gets a story example (Story tag) or the note that none fits, and no page errors', v && (/Story /.test(v.text) || /No example for this one yet/.test(v.text)) && errors.length === 0, (v && v.text.slice(0, 200)) + ' ' + errors.join(' | '));
    // the tutor log
    await page.click('#view-tab-tree');
    await page.check('#tree-tutor');
    const tut = await text(page, '#tree-tutor-summary');
    ok('s4: the tutor view lists the worked examples seen this visit, by skill', /Worked examples this visit, by skill/.test(tut) && /Solve a two-step linear equation \(\d\)/.test(tut), tut.slice(tut.indexOf('Worked examples'), tut.indexOf('Worked examples') + 200));
    await page.uncheck('#tree-tutor');
    ok('s4: nothing stored but the teacher toggle', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
    await ctx.close();
    // Spanish
    const ES = await newPage(browser, { query: '?lang=es' });
    await ES.page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    await ES.page.click('#tab-custom');
    await ES.page.fill('#custom-problem', 'Resuelve 2x + 3 = 11');
    await useTyped(ES.page);
    await ES.page.click('#btn-example');
    const es = await ES.page.evaluate(() => { const x = document.querySelector('#feedback-body .exm'); return { btn: document.getElementById('btn-example').textContent, text: x ? x.textContent : null, problem: x && x.querySelector('.ex-problem') ? x.querySelector('.ex-problem').textContent : null }; });
    ok('s4, Spanish: the button, the problem (the verb translated), the moves and whys in Spanish', es.btn === 'Ver un ejemplo' && es.problem === 'Resuelve 5x − 7 = 18' && /Uno típico/.test(es.text) && /Movimiento Deshacer una suma o resta/.test(es.text) && /Por qué Se quitó 7, así que suma 7 en los dos lados\./.test(es.text) && /Una balanza\./.test(await ES.page.$eval('#feedback-body .exm svg', (s) => s.getAttribute('aria-label'))), JSON.stringify(es).slice(0, 400));
    ok('s4, Spanish: no page errors', ES.errors.length === 0, ES.errors.join(' | '));
    await ES.ctx.close();
  }

  // 4n, plan item 10: the level-3 example prefers the problem's own skill. On "Solve 3x + 5x + 4 = 20" (lin-combine-first)
  // the engine names 8x + 4 = 20 → 8x = 24 as move-term-sign, home found-one-step-equation (a prerequisite through
  // lin-two-step): hint 3 and "See an example" show the multi-step example of lin-combine-first, not "Solve 3x = 21";
  // a slip on a one-step problem keeps the one-step example. Nothing stored, no page errors.
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const exOf = (sel) => page.evaluate((sel) => {
      const x = document.querySelector(sel);
      return x ? { text: x.textContent, problem: x.querySelector('.ex-problem') ? x.querySelector('.ex-problem').textContent : null, steps: Array.from(x.querySelectorAll('.exm-steps > li .exm-line')).map((e) => e.textContent.trim()), src: x.querySelector('.hint-src') ? x.querySelector('.hint-src').textContent : null } : null;
    }, sel);
    await customProblem(page, 'Solve 3x + 5x + 4 = 20');
    await page.fill('#line-0', '8x + 4 = 20');
    await page.click('#btn-add');
    await page.fill('#line-1', '8x = 24');
    await page.click('#btn-check');
    const named = await text(page, '#feedback-body');
    ok('s4, own skill: the slip on line 2 is named as a moved term (home skill: one-step equations)', /line 2/.test(named) && /moving a term to the other side/.test(named), named.slice(0, 300));
    await askHint(page);
    await page.click('[data-fk="still-stuck"]'); await page.waitForSelector('[data-fk="hint-2"]');
    await page.click('[data-fk="show-example"]'); await page.waitForSelector('[data-fk="hint-3"]');
    let v = await exOf('#feedback-body [data-fk="hint-3"]');
    ok('s4, own skill: hint 3 is the multi-step example of the problem\'s skill (combine first), three steps, checked step by step', v && v.problem === 'Solve 4x + 5 − x = 17' && v.steps.join('|') === '3x + 5 = 17|3x = 12|x = 4' && v.src === 'Worked example, checked step by step by the math checker', JSON.stringify(v));
    ok('s4, own skill: not the one-step example, and nothing from the student\'s problem or its answer', v && !/Solve 3x = 21|x = 7\b|3x \+ 5x \+ 4|8x = 16|x = 2\b/.test(v.text), v && v.text);
    await page.click('#btn-example');
    await page.waitForSelector('#feedback-body .exm');
    v = await exOf('#feedback-body .exm');
    ok('s4, own skill: "See an example" shows the same multi-step example', v && v.problem === 'Solve 4x + 5 − x = 17', JSON.stringify(v && { problem: v.problem, steps: v.steps }));
    await page.click('[data-fk="exm-close"]');
    // a one-step problem: the slip's home skill is the problem's skill, so the one-step example stays
    await customProblem(page, 'Solve 5x = 30');
    await page.fill('#line-0', 'x = 25');
    await page.click('#btn-check');
    await askHint(page);
    await page.click('[data-fk="still-stuck"]'); await page.waitForSelector('[data-fk="hint-2"]');
    await page.click('[data-fk="show-example"]'); await page.waitForSelector('[data-fk="hint-3"]');
    v = await exOf('#feedback-body [data-fk="hint-3"]');
    ok('s4, own skill: a one-step problem keeps the one-step example', v && v.problem === 'Solve 3x = 21' && v.steps.join('|') === 'x = 7', JSON.stringify(v && { problem: v.problem, steps: v.steps }));
    ok('s4, own skill: nothing stored but the teacher toggle, no page errors', (await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0)) && errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------ 4q. The hint ladder's levels 4 and 5: a guided step, then the full solution
  // On the opening sample (lin-1), by keyboard: after the example, "Guide me through this step" names the move for the
  // flagged line with its description (never the line or the answer); after that, "Show the full solution" lists the
  // bank's own solution (the engine finished it first) with its source line and "Hint 5 of 5"; the solve after it counts
  // as help on the skill tree (0 of 3 with no hints, "the full solution" in the tutor view, the skill not done); a typed
  // problem gets the guided step but no solution button; Spanish. Both levels are built in, with or without the AI coach.
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const lvOf = (pg) => pg.evaluate(() => {
      const b = document.getElementById('feedback-body'), a = document.activeElement, q = (s) => b.querySelector(s), tx = (s) => (q(s) ? q(s).textContent : '');
      return { text: b.textContent, hints: Array.from(b.querySelectorAll('.hint:not(.pm):not(.vz) .hint-tag')).map((e) => e.textContent),
        actions: Array.from(b.querySelectorAll('.coach-actions button')).map((x) => x.textContent),
        ladder: (q('.ladder') || { getAttribute: () => null }).getAttribute('aria-label'), rungs: b.querySelectorAll('.ladder i').length, on: b.querySelectorAll('.ladder i.on').length,
        focus: a ? (a.getAttribute('data-fk') || a.id || a.tagName) : null,
        h4: tx('[data-fk="hint-4"]'), h5: tx('[data-fk="hint-5"]'), src4: tx('[data-fk="hint-4"] .hint-src'), src5: tx('[data-fk="hint-5"] .hint-src'),
        sol: Array.from(b.querySelectorAll('[data-fk="hint-5"] ol li')).map((li) => li.textContent) };
    });
    const lv = () => lvOf(page);
    // Tab until the coach box's button is focused (through the example's own buttons on the way), then Enter
    const tabTo = async (fk) => { for (let i = 0; i < 60; i++) { if (await page.evaluate((fk) => !!document.activeElement && document.activeElement.getAttribute('data-fk') === fk, fk)) return true; await tabKey(page); } return false; };
    await page.focus('#line-0');
    const r1 = await tabTo('pm-hint'); await page.keyboard.press('Enter'); await page.waitForSelector('[data-fk="hint-1"]');
    const r2 = await tabTo('still-stuck'); await page.keyboard.press('Enter'); await page.waitForSelector('[data-fk="hint-2"]');
    const r3 = await tabTo('show-example'); await page.keyboard.press('Enter'); await page.waitForSelector('[data-fk="hint-3"]');
    let v = await lv();
    ok('ladder 4–5: after the example the box offers "Guide me through this step" and only that; the ladder has 5 rungs, 3 lit, "hint 3 of 5"', r1 && r2 && r3 && v.actions.join() === 'Guide me through this step' && v.rungs === 5 && v.on === 3 && /[Hh]int 3 of 5$/.test(v.ladder), JSON.stringify({ r: [r1, r2, r3], actions: v.actions, rungs: v.rungs, on: v.on, ladder: v.ladder }));
    const r4 = await tabTo('guide-step'); await page.keyboard.press('Enter'); await page.waitForSelector('[data-fk="hint-4"]');
    v = await lv();
    ok('ladder 4–5: hint 4 by keyboard names the move for line 1 from the problem (Distribute, with its description) and the note to write only that change as line 1; built in; focus lands on it',
      r4 && v.hints.join() === 'Hint 1,Hint 2,Hint 3,Hint 4' && v.h4.includes('Use this move on the problem: Distribute. Multiply the number in front by every term inside the parentheses.') && v.h4.includes('Write only that one change as line 1, then press Check my work.') && v.src4 === 'Built-in hint' && v.focus === 'hint-4', JSON.stringify({ r4, hints: v.hints, h4: v.h4, src4: v.src4, focus: v.focus }));
    ok('ladder 4–5: hint 4 never shows the next line or the answer', !/2x \+ 6|2x = 8|x = 4\b/.test(v.h4), v.h4);
    ok('ladder 4–5: after hint 4 the box offers "Show the full solution" (a bank problem whose solution the engine finishes), 4 rungs lit, "hint 4 of 5"', v.actions.join() === 'Show the full solution' && v.on === 4 && /[Hh]int 4 of 5$/.test(v.ladder), JSON.stringify({ actions: v.actions, on: v.on, ladder: v.ladder }));
    const r5 = await tabTo('show-solution'); await page.keyboard.press('Enter'); await page.waitForSelector('[data-fk="hint-5"]');
    v = await lv();
    ok('ladder 4–5: the Solution panel lists the bank\'s solution line by line (each named for a screen reader) with the intro, the "try it again" words and the source line; focus on it; no button left; "Hint 5 of 5"',
      r5 && v.hints.join() === 'Hint 1,Hint 2,Hint 3,Hint 4,Solution' && v.sol.length === 3 && v.sol[0].startsWith('Line 1: ') && /2x \+ 6 = 14/.test(v.sol[0]) && /2x = 8/.test(v.sol[1]) && /x = 4/.test(v.sol[2]) &&
      v.h5.includes('Here is this problem worked out, one change per line.') && v.h5.includes('Read each line and ask what changed. Then clear your work and try it again without looking.') && v.src5 === 'Solution checked step by step by the math checker' &&
      v.focus === 'hint-5' && v.actions.length === 0 && v.on === 5 && /[Hh]int 5 of 5$/.test(v.ladder), JSON.stringify({ r5, hints: v.hints, sol: v.sol, src5: v.src5, focus: v.focus, actions: v.actions, on: v.on, ladder: v.ladder }));
    // the solve after it: finished, but with help
    await page.fill('#line-0', '2x + 6 = 14');
    await page.fill('#line-1', '2x = 8');
    await page.fill('#line-2', 'x = 4');
    await page.click('#btn-check');
    const fb = await text(page, '#feedback-body'), stripH = await text(page, '#tree-strip');
    ok('ladder 4–5: the solve after the full solution is finished but counts as help on the tree', fb.includes('Every step checks out') && stripH.includes(': solved with help.'), fb.slice(0, 300) + ' | ' + stripH);
    await page.click('#view-tab-tree');
    await page.check('#tree-tutor');
    await treeOpen(page, 'lin-distribute');
    const det = await text(page, '#tree-details'), st = await treeStatus(page, 'lin-distribute');
    ok('ladder 4–5: the tutor view counts the solve as solved with help, lists "the guided step" and "the full solution" among the help used, and the skill is not done', /Solved with help\s*1/.test(det) && det.includes('the guided step × 1') && det.includes('the full solution × 1') && st !== 'done', st + ' ' + det.slice(0, 600));
    await page.uncheck('#tree-tutor');
    await page.click('#view-tab-practice');
    // a typed problem: the guided step, but no stored solution and so no "Show the full solution"
    await customProblem(page, 'Solve 3(x + 2) = 15');
    await page.fill('#line-0', '3x + 2 = 15');
    await page.click('#btn-check');
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]'); await page.waitForSelector('[data-fk="hint-1"]');
    await page.click('[data-fk="still-stuck"]'); await page.waitForSelector('[data-fk="hint-2"]');
    await page.click('[data-fk="show-example"]'); await page.waitForSelector('[data-fk="hint-3"]');
    await page.click('[data-fk="guide-step"]'); await page.waitForSelector('[data-fk="hint-4"]');
    v = await lv();
    ok('ladder 4–5, typed problem: the guided step names Distribute (never 3x + 6 or x = 3) and there is no "Show the full solution" button; 5 rungs, "hint 4 of 5"', /Distribute/.test(v.h4) && !/3x \+ 6|x = 3\b/.test(v.h4) && v.actions.length === 0 && v.rungs === 5 && /[Hh]int 4 of 5$/.test(v.ladder), JSON.stringify({ h4: v.h4, actions: v.actions, rungs: v.rungs, ladder: v.ladder }));
    ok('ladder 4–5: nothing stored but the teacher toggle, no page errors', (await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0)) && errors.length === 0, errors.join(' | '));
    await ctx.close();
    // with the AI mock: levels 4 and 5 are still built in (no model call)
    const AI = await newPage(browser, { mock: true });
    await AI.page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    await AI.page.click('[data-fk="pm-hint"], [data-fk="look-hint"]'); await AI.page.waitForSelector('[data-fk="hint-1"]');
    await AI.page.click('[data-fk="still-stuck"]'); await AI.page.waitForSelector('[data-fk="hint-2"]');
    await AI.page.click('[data-fk="show-example"]'); await AI.page.waitForSelector('[data-fk="hint-3"]', { timeout: 15000 });
    const calls3 = await AI.page.evaluate(() => window.__calls.length);
    await AI.page.click('[data-fk="guide-step"]'); await AI.page.waitForSelector('[data-fk="hint-4"]');
    await AI.page.click('[data-fk="show-solution"]'); await AI.page.waitForSelector('[data-fk="hint-5"]');
    v = await lvOf(AI.page);
    const calls5 = await AI.page.evaluate(() => window.__calls.length);
    ok('ladder 4–5, AI coach on: hints 4 and 5 are built in and ask the model nothing', calls5 === calls3 && v.src4 === 'Built-in hint' && v.src5 === 'Solution checked step by step by the math checker' && v.hints.join() === 'Hint 1,Hint 2,Hint 3,Hint 4,Solution' && AI.errors.length === 0, JSON.stringify({ calls3, calls5, src4: v.src4, src5: v.src5, hints: v.hints, errors: AI.errors }));
    await AI.ctx.close();
    // Spanish
    const ES = await newPage(browser, { query: '?lang=es' });
    await ES.page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    await ES.page.click('[data-fk="pm-hint"], [data-fk="look-hint"]'); await ES.page.waitForSelector('[data-fk="hint-1"]');
    await ES.page.click('[data-fk="still-stuck"]'); await ES.page.waitForSelector('[data-fk="hint-2"]');
    await ES.page.click('[data-fk="show-example"]'); await ES.page.waitForSelector('[data-fk="hint-3"]');
    const esBtn4 = (await lvOf(ES.page)).actions.join();
    await ES.page.click('[data-fk="guide-step"]'); await ES.page.waitForSelector('[data-fk="hint-4"]');
    const esBtn5 = (await lvOf(ES.page)).actions.join();
    await ES.page.click('[data-fk="show-solution"]'); await ES.page.waitForSelector('[data-fk="hint-5"]');
    v = await lvOf(ES.page);
    ok('ladder 4–5, Spanish: the buttons, the tags (Pista 4, Solución), the guided step with the move in Spanish, the solution panel\'s words and source line, "de 5"',
      esBtn4 === 'Guíame en este paso' && esBtn5 === 'Mostrar la solución completa' && v.hints.join() === 'Pista 1,Pista 2,Pista 3,Pista 4,Solución' &&
      v.h4.includes('Usa este movimiento en el problema: Distribuir. Multiplica el número de afuera por cada término de adentro del paréntesis.') && v.h4.includes('Escribe solo ese cambio como la línea 1 y luego presiona Revisar mi trabajo.') &&
      v.h5.includes('Aquí está este problema resuelto, un cambio por línea.') && v.src5 === 'Solución revisada paso a paso por el revisor de matemáticas' && v.sol.length === 3 && v.sol[0].startsWith('La línea 1: ') && /de 5$/.test(v.ladder) && ES.errors.length === 0,
      JSON.stringify({ esBtn4, esBtn5, hints: v.hints, h4: v.h4, h5: v.h5.slice(0, 120), src5: v.src5, sol: v.sol, ladder: v.ladder, errors: ES.errors }));
    await ES.ctx.close();
  }

  // ------------------------------------------------ 4o. Small steps, section 5: the generated practice pool, the check-up items, the missions
  // The topic lists keep the generated problems behind "More practice" (by keyboard, aria-expanded); a pool problem
  // checks like any other and its story shows in Spanish; the check-up asks from the item pool and a retake gets new
  // questions; the tree's "Practice this skill" opens a pool problem; nothing stored.
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    await page.click('#tab-linear');
    const n0 = await page.$$eval('.problem-btn', (b) => b.length);
    const more = await page.$eval('#more-practice', (b) => ({ text: b.textContent, open: b.getAttribute('aria-expanded') }));
    ok('s5: the Equations list shows the hand-written problems and a "More practice (n)" button, closed', n0 === 10 && /^More practice \(\d+\)$/.test(more.text) && more.open === 'false', JSON.stringify({ n0, more }));
    await page.focus('#more-practice');
    await page.keyboard.press('Enter');
    const n1 = await page.$$eval('.problem-btn', (b) => b.length), pool1 = await page.$$eval('.problem-btn--pool', (b) => b.length);
    ok('s5: Enter opens the pool (dozens more problems, marked), the button reads "Fewer problems" and keeps focus', n1 > 40 && pool1 === n1 - n0 && (await page.$eval('#more-practice', (b) => b.textContent + '|' + b.getAttribute('aria-expanded'))) === 'Fewer problems|true' && (await page.evaluate(() => document.activeElement.id)) === 'more-practice', JSON.stringify({ n1, pool1 }));
    await page.click('.problem-btn--pool >> nth=0');
    const ptext = await page.$eval('.problem-line', (e) => e.textContent);
    ok('s5: a pool problem opens like any other', /^Solve /.test(ptext) && !(await page.$('#feedback-body .verdict--wrong')), ptext);
    await page.fill('#line-0', 'x = 1000000');
    await page.click('#btn-check');
    ok('s5: a pool problem is checked by the engine (a line that doesn’t follow is marked)', !!(await page.$('.row.is-wrong')));
    await tabKey(page);
    await page.click('#more-practice');
    ok('s5: "Fewer problems" hides the pool again but keeps the problem being worked on in the list', (await page.$$eval('.problem-btn--pool', (b) => b.length)) === 1 && (await page.$eval('#more-practice', (b) => b.getAttribute('aria-expanded'))) === 'false');
    // the Numbers topic is new and all pool: its first problem opens, so its list shows
    await page.click('#tab-number');
    ok('s5: the new Numbers topic holds number-only problems, all from the pool', (await page.$$eval('.problem-btn:not(.problem-btn--pool)', (b) => b.length)) === 0 && (await page.$$eval('.problem-btn--pool', (b) => b.length)) > 20 && /^Simplify /.test(await page.$eval('.problem-btn--pool', (b) => b.textContent)));
    // the check-up asks from the item pool; a retake gets new questions
    await page.click('#view-tab-tree');
    await page.click('#diag-start');
    const q = async () => page.evaluate(() => ({ count: document.getElementById('diag-count').textContent, id: document.getElementById('diag-problem').getAttribute('data-problem'), text: document.getElementById('diag-problem').textContent }));
    const first = [];
    for (let i = 0; i < 17; i++) { const qi = await q().catch(() => null); if (!qi) break; first.push(qi.id); await page.click('[data-fk="diag-skip"], #diag-skip'); }
    ok('s5: the check-up asks up to 17 questions and at least one comes from the item pool', first.length >= 5 && first.some((id) => /^item:/.test(id)), JSON.stringify(first));
    await page.click('#diag-close');
    await page.click('#diag-start');
    const second = [];
    for (let i = 0; i < 8; i++) { const qi = await q().catch(() => null); if (!qi) break; second.push(qi.id); await page.click('#diag-skip'); }
    ok('s5: a retake asks new item-pool questions (none of the first run\'s items again)', second.some((id) => /^item:/.test(id)) && second.filter((id) => /^item:/.test(id)).every((id) => !first.includes(id)), JSON.stringify({ first, second }));
    await page.click('#diag-stop');
    ok('s5: nothing stored but the teacher toggle', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
    ok('s5: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    // Spanish: a pool story in Spanish
    const ES = await newPage(browser, { query: '?lang=es' });
    await ES.page.click('#tab-word');
    await ES.page.click('#more-practice');
    await ES.page.click('.problem-btn--pool >> nth=0');
    const es = await ES.page.evaluate(() => ({ btn: document.getElementById('more-practice').textContent, story: document.querySelector('.problem-line').textContent }));
    ok('s5, Spanish: the pool button and a pool story in Spanish', es.btn === 'Menos problemas' && /[¿¡]|\b(tiene|cuesta|era|Sea)\b/.test(es.story), JSON.stringify(es));
    ok('s5, Spanish: no page errors', ES.errors.length === 0, ES.errors.join(' | '));
    await ES.ctx.close();
  }
  // ------------------------------------------------ 4p. Part 2, section 6: "Unlock with a quick check" on a locked skill
  {
    const ENG = require('../src/engine.js');
    const PDATA = require('../src/problems.js');
    const DITEMS = require('../data/diagnostic-items.json').items;
    const statusOf = (page, id) => treeStatus(page, id);
    const NAME_EN = {};
    Object.keys(SKILL_NAME).forEach((id) => { NAME_EN[id] = SKILL_NAME[id].replace(/\s*\[enrichment\]$/, ''); });
    // the right answer for the question shown (an item of the pool or a practice problem; a system needs both values)
    const answerFor = (key) => {
      const m = /^item:.*:(\d+)$/.exec(key);
      if (m) return DITEMS[Number(m[1])].answer;
      const p = PDATA.problems.find((x) => 'problem:' + x.id === key), A = ENG.analyzeProblem(p.text);
      return A.kind === 'system' ? A.answerText : p.solution[p.solution.length - 1];
    };
    const runCheck = async (page, right) => {
      const keys = [], on = [];
      let n = 0;
      while (await page.$('#unl-answer') && n < 8) {
        const key = await page.$eval('#unl-problem', (e) => e.dataset.key);
        keys.push(key); on.push(await text(page, '#unl-on'));
        await page.fill('#unl-answer', right ? answerFor(key) : 'x = 999');
        await page.press('#unl-answer', 'Enter');
        n++;
      }
      return { keys, on, n };
    };
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#view-tab-tree');
      // a skill whose every question is a two-word classification (a guess could answer it) has no unlock check (Part 3 review)
      await treeOpen(page, 'found-classify-rational');
      ok('unlock check: a locked skill whose every question is a guess (rational or irrational) offers no check', (await statusOf(page, 'found-classify-rational')) === 'locked' && !(await page.$('#unl-offer')));
      await treeOpen(page, 'lin-distribute');
      ok('unlock check: a locked skill offers "Unlock with a quick check" under what it needs', (await statusOf(page, 'lin-distribute')) === 'locked' && !!(await page.$('#unl-offer')) &&
        (await text(page, '#tree-unlock-check')).includes('A few typed questions on this skill and the ones under it.'));
      await page.click('#unl-offer');
      ok('unlock check: question 1 of up to 6, on the target skill, focus on the answer box', await page.evaluate((nm) => document.activeElement.id === 'unl-answer' &&
        document.getElementById('unl-count').textContent === 'Question 1 of up to 6' && document.getElementById('unl-on').textContent.includes(nm), NAME_EN['lin-distribute']));
      await page.fill('#unl-answer', '%%%');
      await page.press('#unl-answer', 'Enter');
      ok('unlock check: an answer it can\'t read: a kind note, the same question', (await text(page, '#unl-note')).includes('I can’t read that yet.') && (await text(page, '#unl-count')) === 'Question 1 of up to 6');
      const run1 = await runCheck(page, true);
      const done = await text(page, '#tree-unlock-check');
      ok('unlock check (all right): between 4 and 6 questions, the target twice first, then the skills under it', run1.n >= 4 && run1.n <= 6 && run1.on[0].includes(NAME_EN['lin-distribute']) && run1.on[1].includes(NAME_EN['lin-distribute']) &&
        run1.on.slice(2).every((x) => !x.includes(NAME_EN['lin-distribute'])), JSON.stringify(run1.on));
      ok('unlock check (all right): "You opened it!", focus on the title, the skill open for today, the prerequisites covered marked done', done.includes('You opened it!') && done.includes(NAME_EN['lin-distribute'] + ' is open for today.') &&
        done.includes('Also marked done:') && await page.evaluate(() => document.activeElement.id === 'unl-done') && ['open', 'working'].includes(await statusOf(page, 'lin-distribute')), done.slice(0, 300));
      ok('unlock check (all right): the details say the check opened it, and "Practice this skill" is there', (await text(page, '#tree-details')).includes('You opened this skill with a quick check today.') && !!(await page.$('#unl-practice')));
      await page.check('#tree-tutor');
      ok('tutor view: the unlock check row', /Unlock check\s*passed \(\d questions, \d missed\)/.test(await text(page, '#tree-details')));
      await page.uncheck('#tree-tutor');
      ok('unlock check: nothing stored but the teacher toggle', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher')));
      ok('unlock check (pass): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#view-tab-tree');
      await treeOpen(page, 'quad-factor-solve');
      await page.click('#unl-offer');
      const run1 = await runCheck(page, false);
      const done = await text(page, '#tree-unlock-check');
      const gapName = (done.match(/Let’s build up (.+?) first\./) || [])[1];
      ok('unlock check (all missed): "Not yet, and that is fine", the gap named kindly, the skill still locked', done.includes('Not yet, and that is fine') && !!gapName && (await statusOf(page, 'quad-factor-solve')) === 'locked' &&
        run1.n >= 4 && run1.on[1] && !run1.on[1].includes(NAME_EN['quad-factor-solve']), done.slice(0, 300) + ' | ' + JSON.stringify(run1.on));
      ok('unlock check (all missed): the gap is a skill under the target', !!gapName && Object.values(NAME_EN).includes(gapName), gapName);
      await page.click('#unl-again');
      const run2 = await runCheck(page, false);
      ok('unlock check: a retake asks new questions', run2.keys[0] !== run1.keys[0] && run2.keys.every((k) => !run1.keys.includes(k)), JSON.stringify([run1.keys, run2.keys]));
      await page.click('#unl-practice');
      ok('unlock check (not passed): "Practice {gap}" opens practice on the gap skill', await page.evaluate(() => !document.getElementById('view-practice').hidden && document.getElementById('problem-line').textContent.trim().length > 3));
      await page.click('#view-tab-tree');
      await treeOpen(page, 'quad-factor-solve');
      await page.click('#unl-offer');
      await page.click('#unl-stop');
      ok('unlock check: "Stop for now" never opens the skill', (await text(page, '#tree-unlock-check')).includes('You stopped the check.') && (await statusOf(page, 'quad-factor-solve')) === 'locked' && !!(await page.$('#unl-again')));
      await page.click('#unl-close');
      ok('unlock check: "Back to the skill" puts the offer back with focus', await page.evaluate(() => document.activeElement.id === 'unl-offer'));
      ok('unlock check (fail): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 390, height: 844 }, scale: 2 });
      await page.click('#view-tab-tree');
      await treeOpen(page, 'lin-distribute');
      ok('unlock check, Spanish: the offer', (await text(page, '#unl-offer')) === 'Desbloquear con una revisión rápida');
      await page.click('#unl-offer');
      const es = await page.evaluate(() => ({ count: document.getElementById('unl-count').textContent, w: document.documentElement.scrollWidth, small: Array.from(document.querySelectorAll('#tree-unlock-check button, #unl-answer')).filter((b) => b.getBoundingClientRect().height < 44).length }));
      ok('unlock check, Spanish on a phone: the question in Spanish, fits, 44 px controls', es.count === 'Pregunta 1 de 6 como máximo' && es.w <= 390 && es.small === 0, JSON.stringify(es));
      ok('unlock check, Spanish: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ 4f. The skill tree tab (T1, Part A): the world map, every skill and link once, keyboard, work kept
  // Part A: the tab is the explorer's student mode (src/tree-explorer.js). The old canvas checks are rewritten to check the
  // same things of the new layout: every skill once (across the regions' climbs), every link once (a line inside a region
  // or a chip across regions), labels, keyboard reach, no sideways page scroll from 320 to 1280 px, Spanish, dark, forced
  // colors and dist/standalone.html; and the new pieces: hash links, the drawer, search, "Set as goal", no audit pieces.
  {
    const MAPJ = require('../data/skills.json');
    const LINKS = MAPJ.reduce((n, s) => n + (s.prerequisites || []).length, 0);
    const UNITS = Array.from(new Set(MAPJ.map((s) => s.unit)));
    const unitOfJ = Object.fromEntries(MAPJ.map((s) => [s.id, s.unit]));
    const wantSame = MAPJ.flatMap((s) => (s.prerequisites || []).filter((p) => unitOfJ[p] === s.unit).map((p) => p + '>' + s.id)).sort().join();
    const wantChips = MAPJ.flatMap((s) => (s.prerequisites || []).filter((p) => unitOfJ[p] !== s.unit).map((p) => p + '>' + s.id)).sort().join();
    // every region's climb, one after another through its hash link: the skills, the lines and the chips drawn
    const allClimbs = async (page) => {
      const out = { ids: [], lines: [], chips: [], labels: 0, stops: 0, units: [], stopsPer: [], reach: [] };
      for (const u of UNITS) {
        await page.evaluate((x) => { location.hash = '#branch-' + x; }, u);
        await page.waitForFunction((x) => document.getElementById('tree-explorer').getAttribute('data-shown') === '#branch-' + x && !!document.querySelector('.te-branch[data-unit="' + x + '"]'), u);
        await page.waitForFunction(() => document.querySelectorAll('.te-lines path').length > 0 || document.querySelectorAll('.te-skill').length < 2);
        const f = await page.evaluate(() => {
          const nodes = Array.from(document.querySelectorAll('#tree-explorer .tree-node'));
          return { ids: nodes.map((b) => b.dataset.id), lines: Array.from(document.querySelectorAll('#tree-explorer .te-line')).map((p) => p.dataset.from + '>' + p.dataset.to),
            chips: Array.from(document.querySelectorAll('#tree-explorer .te-chip')).map((c) => c.dataset.needs + '>' + c.closest('.te-node').dataset.id),
            labels: nodes.filter((b) => (b.getAttribute('aria-label') || '').trim().length > 3 && b.dataset.status).length, stops: nodes.filter((b) => b.tabIndex === 0).length };
        });
        // keyboard reach: from the climb's one Tab stop, the arrow keys, Home and End (climbKeys) reach every skill, and the
        // Tab stop follows focus (one skill with tabindex 0, the focused one)
        const reach = await page.evaluate(() => {
          const all = Array.from(document.querySelectorAll('#tree-explorer .te-climb .te-skill')), start = all.find((b) => b.tabIndex === 0);
          if (!start) return { reached: 0, total: all.length, follows: false };
          const seen = new Set([start]), queue = [start];
          let follows = true;
          while (queue.length) {
            const b = queue.shift();
            for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End']) {
              b.focus();
              b.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
              const a = document.activeElement;
              if (!all.includes(a)) continue;
              if (a.tabIndex !== 0 || all.filter((x) => x.tabIndex === 0).length !== 1) follows = false;
              if (!seen.has(a)) { seen.add(a); queue.push(a); }
            }
          }
          return { reached: seen.size, total: all.length, follows };
        });
        out.ids.push(...f.ids); out.lines.push(...f.lines); out.chips.push(...f.chips); out.labels += f.labels; out.stops += f.stops; out.units.push(u); out.stopsPer.push(u + ':' + f.stops);
        out.reach.push(Object.assign({ u }, reach));
      }
      return out;
    };
    const pageFacts = () => ({ pageW: document.documentElement.scrollWidth, winW: window.innerWidth, cards: Array.from(document.querySelectorAll('#tree-explorer .te-board .te-card')).filter((c) => c.offsetParent).length,
      lcards: Array.from(document.querySelectorAll('#tree-explorer .te-lcard')).filter((c) => c.offsetParent).length });
    // the tab's order (A10): the check-up first, then the legend and the tutor summary, the tree, and the rocket bar, the
    // quest, the missions, the save code and the toolbox below it, in the markup (so by keyboard too) and on the screen
    const treeOrder = () => {
      const ids = ['tree-diag', 'tree-explorer', 'tree-hud', 'tree-quest', 'tree-missions', 'tree-save', 'tree-tools'];
      const els = ids.map((id) => document.getElementById(id));
      const domOrder = els.every((e, i) => e && (i === 0 || (els[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)));
      const shown = els.filter((e) => e && !e.hidden), tops = shown.map((e) => Math.round(e.getBoundingClientRect().top));
      const screenOrder = tops.every((y, i) => i === 0 || y >= tops[i - 1]);
      const panel = document.getElementById('tree-diag').parentElement;
      const kids = Array.from(panel.children).filter((e) => !/^(H2|P)$/.test(e.tagName));
      const between = kids.slice(kids.indexOf(els[0]) + 1, kids.indexOf(els[1])).map((e) => e.id);
      return { domOrder, screenOrder, shown: shown.map((e) => e.id), tops, first: kids[0] && kids[0].id, between };
    };
    // every visible text node on the tree tab with a font size under 12 px (hidden boxes, screen-reader-only words and
    // unrendered text skipped): the small words on the cards, the skills and under the rocket must stay readable
    const treeSmallText = () => {
      const out = [], walker = document.createTreeWalker(document.getElementById('view-tree'), NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        const el = n.parentElement;
        if (!n.nodeValue.trim() || !el || el.closest('.sr-only, script, style')) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = document.createRange(); r.selectNodeContents(n);
        if (!Array.from(r.getClientRects()).some((q) => q.width > 0 && q.height > 0)) continue;
        const px = parseFloat(cs.fontSize);
        if (px < 12) out.push(n.nodeValue.trim().slice(0, 30) + ' @ ' + px.toFixed(1) + 'px (' + (el.getAttribute('class') || el.tagName) + ')');
      }
      return out;
    };
    const shownIs = (page, h) => page.waitForFunction((x) => document.getElementById('tree-explorer').getAttribute('data-shown') === x, h);
    // the tabs, the world map, every skill and link once, labels, by keyboard, the drawer, work kept across tabs (the Artifact file)
    {
      const { page, ctx, errors } = await newPage(browser, {});
      const requests = [];
      page.on('request', (r) => { const u = r.url(); if (!/^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//.test(u) && !/^data:/.test(u)) requests.push(r.method() + ' ' + u); });
      ok('skill tree: the tab bar has "Practice" and "Skill tree" with Practice open, and the tree is drawn only when its tab opens', await page.evaluate(() => {
        const tabs = Array.from(document.querySelectorAll('#view-tabs [role="tab"]'));
        return tabs.map((x) => x.textContent.trim()).join('|').includes('Practice') && tabs[1].textContent.includes('Skill tree') &&
          tabs[0].getAttribute('aria-selected') === 'true' && !document.getElementById('view-practice').hidden && document.getElementById('view-tree').hidden &&
          document.getElementById('view-tree').getAttribute('aria-labelledby') === 'view-tab-tree' && document.querySelectorAll('#tree-explorer .te-card').length === 0;
      }));
      // work in progress: type a line, check it, open a hint
      await page.click('#btn-clear');
      await page.fill('#line-0', '2x + 6 = 14');
      await page.click('#btn-add');
      await page.fill('#line-1', 'x = 5');
      await page.click('#btn-check');
      const before = { lines: await page.$$eval('.line-input', (xs) => xs.map((x) => x.value)), fb: await text(page, '#feedback-body') };
      // a work line with keyboard focus shows a ring (a text field matches :focus-visible whenever it has focus)
      await page.focus('#line-1');
      const ring = await page.evaluate(() => { const cs = getComputedStyle(document.getElementById('line-1')); return { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor, bg: cs.backgroundColor, matches: document.getElementById('line-1').matches(':focus-visible') }; });
      ok('work lines: a focused line shows a 2 px focus ring in the pen color', ring.matches && ring.style === 'solid' && ring.width === '2px' && ring.color !== ring.bg && ring.color !== 'rgba(0, 0, 0, 0)', JSON.stringify(ring));
      // to the tree by keyboard: focus Practice, ArrowRight
      await page.focus('#view-tab-practice');
      await page.keyboard.press('ArrowRight');
      ok('skill tree: ArrowRight on the tab bar opens the tree tab and moves focus to it', await page.evaluate(() =>
        document.activeElement.id === 'view-tab-tree' && document.getElementById('view-tab-tree').getAttribute('aria-selected') === 'true' &&
        document.getElementById('view-practice').hidden && !document.getElementById('view-tree').hidden));
      const map = await page.evaluate(() => ({ shown: document.getElementById('tree-explorer').getAttribute('data-shown'), cards: Array.from(document.querySelectorAll('#tree-explorer .te-board .te-card')).map((c) => ({ unit: c.dataset.unit, tag: c.tagName, label: c.getAttribute('aria-label'), text: c.textContent })),
        roads: document.querySelectorAll('#tree-explorer .te-road').length, numbers: document.querySelectorAll('#tree-explorer .te-road__n').length, title: document.getElementById('te-map-title').textContent }));
      ok('skill tree: it opens on the world map: 11 region cards as buttons, each with its name, "n of m done" in words and a label', map.shown === '#map' && map.title === 'World map' && map.cards.length === 11 &&
        map.cards.every((c) => c.tag === 'BUTTON' && / of \d+ done/.test(c.text) && /Open this region\./.test(c.label)) && UNITS.every((u) => map.cards.some((c) => c.unit === u)), JSON.stringify(map).slice(0, 400));
      ok('skill tree: the map draws the roads between regions, with no audit link counts on them', map.roads > 0 && map.numbers === 0, JSON.stringify([map.roads, map.numbers]));
      ok('skill tree: a new student\'s rocket ("You are here") sits on Ground work, where the first skills open', await page.evaluate(() =>
        document.querySelectorAll('#tree-explorer .te-board [data-here]').length === 1 && !!document.querySelector('#tree-explorer .te-board .te-card[data-unit="foundations"] [data-here] .te-rocket')));
      const aud = await page.evaluate(() => { const r = document.getElementById('tree-explorer'), t = r.textContent; return { tools: r.querySelectorAll('.te-tools, .te-filters, #te-example, .te-notebox, .te-flag, .te-roadlist').length, words: /audit|Audit|Notes|Standards|Problems|example progress|engine/i.test(t) }; });
      ok('skill tree: the student tab never shows the audit pieces (filters, flags, notes, problems, standards, example progress, "Audit mode")', aud.tools === 0 && !aud.words, JSON.stringify(aud));
      const pf = await page.evaluate(pageFacts);
      ok('skill tree: no page scroll sideways at 1280 px on the world map', pf.pageW <= pf.winW && pf.cards === 11, JSON.stringify(pf));
      const ord = await page.evaluate(treeOrder);
      ok('skill tree: the check-up comes first and the tree right after it (the legend, the tutor summary, "My own problem" and the naming bar between); the rocket bar, the quest, the missions, the save code and the toolbox follow, in the markup and on the screen',
        ord.domOrder && ord.screenOrder && ord.first === 'tree-diag' && ord.between.join() === 'tree-legend,tree-tutor-summary,tree-own-box,tree-name' && ord.shown.includes('tree-hud') && ord.shown.includes('tree-save'), JSON.stringify(ord));
      const small = await page.evaluate(treeSmallText);
      ok('skill tree at 1280 px: no visible words under 12 px on the world map (the cards, the rocket\'s words)', small.length === 0, small.slice(0, 8).join(' | '));
      // every region's climb: every skill once, every link once (a line inside a region, a chip across regions)
      const all = await allClimbs(page);
      ok('skill tree: every skill appears exactly once across the regions\' climbs (' + MAPJ.length + ')', all.ids.length === MAPJ.length && new Set(all.ids).size === MAPJ.length && MAPJ.every((s) => all.ids.includes(s.id)), all.ids.length + ' / ' + new Set(all.ids).size);
      ok('skill tree: every prerequisite link is drawn once: a line inside a region, a chip naming a skill in another region (' + LINKS + ')',
        all.lines.length + all.chips.length === LINKS && all.lines.slice().sort().join() === wantSame && all.chips.slice().sort().join() === wantChips, all.lines.length + ' + ' + all.chips.length);
      ok('skill tree: every skill has a label with its state in words, and each region\'s climb is one Tab stop', all.labels === MAPJ.length && all.stopsPer.length === UNITS.length && all.stopsPer.every((x) => /:1$/.test(x)), JSON.stringify([all.labels, all.stopsPer]));
      ok('skill tree: in every region the arrow keys reach every skill from the climb\'s Tab stop, and the Tab stop follows focus', all.reach.length === UNITS.length && all.reach.every((x) => x.total > 0 && x.reached === x.total && x.follows), JSON.stringify(all.reach.filter((x) => x.reached !== x.total || !x.follows)));
      ok('skill tree: the two bonus skills are marked "Bonus" in words', (await page.evaluate(() => 0)) === 0 && await (async () => {
        let n = 0;
        for (const id of ['lin-ineq-compound', 'quad-factor-a-not-1']) { await treeShow(page, id); n += await page.$eval('.tree-node[data-id="' + id + '"]', (b) => b.textContent.includes('Bonus') && /Bonus\./.test(b.getAttribute('aria-label')) ? 1 : 0); }
        return n === 2;
      })());
      // keyboard in a climb
      await page.evaluate(() => { location.hash = '#branch-linear-equations'; });
      await shownIs(page, '#branch-linear-equations');
      const bottom = await page.evaluate(() => { const b = document.querySelector('.te-row[data-depth="0"] .tree-node'); b.focus(); return b.dataset.id; });
      await page.keyboard.press('ArrowUp');
      const up = await page.evaluate(() => document.activeElement.dataset.id);
      await page.keyboard.press('ArrowRight');
      const right = await page.evaluate(() => document.activeElement.dataset.id);
      await page.keyboard.press('ArrowDown');
      const down = await page.evaluate(() => document.activeElement.closest('.te-row').dataset.depth);
      ok('skill tree: arrow keys move focus from skill to skill in a climb (up a row, along it, back down)', bottom && up && right && bottom !== up && up !== right && down === '0' &&
        await page.evaluate((ids) => ids.every((id) => !!document.querySelector('.te-row:not([data-depth="0"]) .tree-node[data-id="' + id + '"]')), [up, right]), [bottom, up, right, down].join(' > '));
      await page.keyboard.press('End');
      await page.keyboard.press('Home');
      ok('skill tree: Home goes back to the first skill at the bottom', await page.evaluate((id) => document.activeElement.dataset.id === id, bottom));
      // chips: Tab from a skill goes on to its own chips, then out of the climb (no other skill or chip on the way)
      await page.focus('.tree-node[data-id="lin-distribute"]');
      await tabKey(page);
      const tab1 = await page.evaluate(() => { const a = document.activeElement; return { chip: a.classList.contains('te-chip'), of: a.closest('.te-node') && a.closest('.te-node').dataset.id }; });
      const nChips = await page.$$eval('.te-node[data-id="lin-distribute"] .te-chip', (cs) => cs.length);
      for (let i = 1; i < nChips; i++) await tabKey(page);
      await tabKey(page);
      const tab2 = await page.evaluate(() => ({ inClimb: !!document.activeElement.closest('.te-climb'), tag: document.activeElement.tagName + '#' + document.activeElement.id + '.' + document.activeElement.className }));
      ok('skill tree: Tab from a skill goes on to its own chips ("Needs: …"), then out of the climb', tab1.chip && tab1.of === 'lin-distribute' && nChips > 0 && !tab2.inClimb, JSON.stringify([tab1, nChips, tab2]));
      // pick a skill by keyboard: the drawer, then "go to" one it needs
      await page.focus('.tree-node[data-id="lin-distribute"]');
      await page.keyboard.press('Enter');
      await shownIs(page, '#skill-lin-distribute');
      const det = await text(page, '#tree-details');
      ok('skill tree: Enter opens the drawer with the skill\'s panel: name, region, description, what it needs first and opens up', det.includes(SKILL_NAME['lin-distribute']) && det.includes('Equations and inequalities') &&
        det.includes('Needs first') && det.includes(SKILL_NAME['lin-combine-first']) && det.includes('Opens up') && det.includes(SKILL_NAME['lin-special-cases']) &&
        await page.evaluate(() => document.activeElement.id === 'te-panel-title' && !document.getElementById('te-panel').hidden), det.slice(0, 300));
      ok('skill tree: the picked skill stands out (aria-current, "Picked" in words) and what it needs and opens is lit, said in words', await page.evaluate(() =>
        document.querySelector('.tree-node[data-id="lin-distribute"]').getAttribute('aria-current') === 'true' && document.querySelector('.tree-node[data-id="lin-distribute"]').textContent.includes('Picked') &&
        !!document.querySelector('.te-node.is-need .tree-node[data-id="lin-combine-first"]') && !!document.querySelector('.te-node.is-opens') && document.querySelector('.te-lightnote').textContent.includes('what it needs (↓)') &&
        document.querySelectorAll('.te-line.is-lit').length > 0));
      ok('skill tree: a skill\'s chips name what it needs from another region, with the region', await page.evaluate(() => {
        const c = document.querySelector('.te-node[data-id="lin-distribute"] .te-chip');
        return !!c && c.textContent.includes('Needs:') && c.textContent.includes('Ground work') && /Go there\./.test(c.getAttribute('aria-label'));
      }));
      ok('skill tree: the address names the skill (a link to it works)', await page.evaluate(() => location.hash === '#skill-lin-distribute'));
      await page.click('#tree-details .tree-go >> nth=0');
      const goTo = (MAPJ.find((s) => s.id === 'lin-distribute').prerequisites || [])[0];
      await shownIs(page, '#skill-' + goTo);
      ok('skill tree: "go to" opens that skill: its region, its panel, focus on the panel', await page.evaluate((id) => document.querySelector('.tree-node[aria-current="true"]').dataset.id === id &&
        document.activeElement.id === 'te-panel-title' && document.querySelector('#tree-details h3').textContent.length > 0, goTo));
      await page.keyboard.press('Escape');
      ok('skill tree: Escape closes the drawer and puts focus back on the skill', await page.evaluate((id) => document.getElementById('te-panel').hidden && document.activeElement.dataset.id === id && location.hash === '#branch-' + 'linear-equations', goTo));
      // a chip goes to the skill in its region
      await page.click('.te-node[data-id="lin-distribute"] .te-chip');
      ok('skill tree: a chip opens the skill it names, in its own region', await page.evaluate(() => document.querySelector('.te-branch').dataset.unit === 'foundations' && location.hash === '#skill-found-distribute-negative'));
      // search
      await page.fill('#te-search', 'slope');
      const hits = await page.$$eval('#te-search-list button', (bs) => bs.map((b) => b.dataset.id));
      await page.press('#te-search', 'Enter');
      await shownIs(page, '#skill-' + hits[0]);
      ok('skill tree: "Find a skill" lists matches and Enter opens the first', hits.length > 0 && await page.evaluate((id) => document.querySelector('.tree-node[aria-current="true"]').dataset.id === id, hits[0]), hits.join());
      // set as goal
      await page.evaluate(() => { location.hash = '#skill-quad-factor-solve'; });
      await shownIs(page, '#skill-quad-factor-solve');
      await page.click('[data-key="goal"]');
      const goal = await page.evaluate(() => ({ pressed: document.querySelector('[data-key="goal"]').getAttribute('aria-pressed'), route: document.querySelectorAll('.te-route li').length, head: (document.querySelector('.te-goalbox h4') || {}).textContent,
        steps: Array.from(document.querySelectorAll('.te-tag--route, .te-tag--goal')).map((x) => x.textContent), note: document.querySelector('.te-lightnote').textContent }));
      ok('skill tree: "Set as goal" lists the route from the bottom up and numbers its steps on the climb', goal.pressed === 'true' && goal.route > 3 && /Route to this goal: \d+ steps/.test(goal.head) && goal.steps.some((x) => /Step \d+/.test(x)) && goal.steps.some((x) => /Goal/.test(x)) && /Your goal:/.test(goal.note), JSON.stringify(goal));
      // the map review: every skill of the shown region carries its id and problem count; the panel's words
      ok('skill tree: no map review words until the teacher switch is on', !(await text(page, '#tree-details')).includes('Skill id'));
      await page.check('#tree-review');
      const rev = await page.evaluate(() => ({ meta: document.querySelectorAll('#tree-explorer .tree-node__meta').length, nodes: document.querySelectorAll('#tree-explorer .tree-node').length, det: document.getElementById('tree-details').textContent,
        first: (document.querySelector('.tree-node[data-id="quad-factor-solve"] .tree-node__meta') || {}).textContent }));
      ok('skill tree: the map review shows each skill\'s id and problem count, and the panel\'s standards, checker, problems and mistakes', rev.meta === rev.nodes && rev.nodes > 5 && /^quad-factor-solve · \d+ problems/.test(rev.first) &&
        ['Skill id', 'Standards', 'Checker', 'Practice problems', 'Common mistakes'].every((w) => rev.det.includes(w)), JSON.stringify(rev).slice(0, 300));
      await page.uncheck('#tree-review');
      // back to Practice: the work is as it was; the address drops the tree link
      await page.click('#view-tab-practice');
      const after = { lines: await page.$$eval('.line-input', (xs) => xs.map((x) => x.value)), fb: await text(page, '#feedback-body') };
      ok('skill tree: switching tabs keeps the work in progress (lines and feedback)', JSON.stringify(after) === JSON.stringify(before) && before.lines.join('|') === '2x + 6 = 14|x = 5', JSON.stringify([before, after]).slice(0, 300));
      ok('skill tree: on Practice the address carries no tree link', await page.evaluate(() => location.hash === ''));
      await page.click('#view-tab-tree');
      ok('skill tree: back on the tree, the same skill is picked and its link is back in the address', await page.evaluate(() =>
        document.querySelector('.tree-node[aria-current="true"]').dataset.id === 'quad-factor-solve' && location.hash === '#skill-quad-factor-solve' && !document.getElementById('te-panel').hidden));
      // a tree link typed while on Practice opens the tree tab; the work underneath is kept
      await page.click('#view-tab-practice');
      await page.evaluate(() => { location.hash = '#skill-lin-two-step'; });
      await shownIs(page, '#skill-lin-two-step');
      ok('skill tree: a tree link from the address (#skill-…) opens the tree tab at that skill', await page.evaluate(() => !document.getElementById('view-tree').hidden && document.getElementById('view-practice').hidden &&
        document.querySelector('.tree-node[aria-current="true"]').dataset.id === 'lin-two-step'));
      // Back goes to the entry before: Practice (where the link was typed), then the tree view left for it
      await page.goBack();
      await page.waitForFunction(() => !document.getElementById('view-practice').hidden).catch(() => {});
      const back1 = { lines: await page.$$eval('.line-input', (xs) => xs.map((x) => x.value)), fb: await text(page, '#feedback-body'), hash: await page.evaluate(() => location.hash), practice: await page.evaluate(() => !document.getElementById('view-practice').hidden && document.getElementById('view-tree').hidden) };
      ok('skill tree: the browser\'s Back after a typed tree link shows Practice again, with the work in progress', back1.practice && back1.hash === '' && JSON.stringify([back1.lines, back1.fb]) === JSON.stringify([before.lines, before.fb]), JSON.stringify(back1).slice(0, 200));
      await page.goBack();
      await shownIs(page, '#skill-quad-factor-solve').catch(() => {});
      ok('skill tree: Back again steps back to the tree view before it, with its drawer as the address says', await page.evaluate(() => !document.getElementById('view-tree').hidden && location.hash === '#skill-quad-factor-solve' &&
        !document.getElementById('te-panel').hidden && document.querySelector('.tree-node[aria-current="true"]').dataset.id === 'quad-factor-solve'));
      await page.click('#view-tab-practice');
      const after2 = { lines: await page.$$eval('.line-input', (xs) => xs.map((x) => x.value)), fb: await text(page, '#feedback-body') };
      ok('skill tree: after a tree link, Practice still has the work in progress', JSON.stringify(after2) === JSON.stringify(before), JSON.stringify(after2).slice(0, 200));
      ok('skill tree: an unrelated hash leaves the page as it is', await page.evaluate(async () => { location.hash = '#feedback'; await new Promise((r) => setTimeout(r, 120)); return document.getElementById('view-tree').hidden; }));
      // the picker hook for a later caller (Part B): taps call onPick instead of opening the drawer; "used again" chips
      await page.click('#view-tab-tree');
      ok('skill tree: a broken tree link (#branch-nowhere) on the tree tab leaves the page as it is (no switch to Practice)', await page.evaluate(async () => {
        const was = document.getElementById('tree-explorer').getAttribute('data-shown');
        location.hash = '#branch-nowhere'; await new Promise((r) => setTimeout(r, 120));
        return !document.getElementById('view-tree').hidden && document.getElementById('tree-explorer').getAttribute('data-shown') === was;
      }));
      const pk = await page.evaluate(async () => {
        const X = window.StepCheckTreeExplorer.mounted, got = [];
        X.close();
        X.show('#branch-linear-equations');
        X.pick({ onPick: (id) => got.push(id), used: ['lin-two-step'], usedText: 'Used again', picked: ['lin-two-step'] });
        document.querySelector('.tree-node[data-id="lin-distribute"]').click();
        const r = { got: got.slice(), drawer: !document.getElementById('te-panel').hidden, chip: (document.querySelector('.tree-node[data-id="lin-two-step"] .te-tag--used') || {}).textContent,
          pressed: document.querySelector('.tree-node[data-id="lin-two-step"]').getAttribute('aria-pressed') };
        X.pick(null);
        r.after = !document.querySelector('.te-tag--used') && !document.querySelector('.tree-node[aria-pressed]');
        return r;
      });
      ok('skill tree: the tree can open as a skill picker for a later caller (onPick, "used again" chips, picked skills pressed), then go back', pk.got.join() === 'lin-distribute' && !pk.drawer && pk.chip === 'Used again' && pk.pressed === 'true' && pk.after, JSON.stringify(pk));
      ok('skill tree: nothing stored but the teacher toggle, nothing sent', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0) && requests.length === 0, requests.join(' | '));
      ok('skill tree: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // the page opened with a tree link: the tree tab at that skill, the Practice tab ready underneath
    {
      const { page, ctx, errors } = await newPage(browser, { query: '#skill-lin-distribute' });
      await shownIs(page, '#skill-lin-distribute');
      ok('skill tree: a page opened with #skill-… shows that skill on the tree tab, and Practice is ready underneath', await page.evaluate(() => !document.getElementById('view-tree').hidden &&
        document.querySelector('#tree-details h3').id === 'te-panel-title' && document.querySelectorAll('.line-input').length > 0 && document.getElementById('feedback-body').textContent.length > 0));
      // Escape while typing an answer in the drawer (the unlock check) keeps the drawer and the words; in an empty field it closes
      await page.click('#unl-offer');
      await page.fill('#unl-answer', 'x = 8');
      await page.focus('#unl-answer');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
      const esc = await page.evaluate(() => ({ drawer: !document.getElementById('te-panel').hidden, val: (document.getElementById('unl-answer') || {}).value, focus: document.activeElement.id, hash: location.hash }));
      if (await page.isVisible('#unl-answer')) { await page.fill('#unl-answer', ''); await page.keyboard.press('Escape'); }
      await shownIs(page, '#branch-linear-equations').catch(() => {});
      ok('skill tree: Escape in the drawer while an answer is typed keeps the drawer and the answer; in an empty field it closes the drawer', esc.drawer && esc.val === 'x = 8' && esc.focus === 'unl-answer' && esc.hash === '#skill-lin-distribute' &&
        await page.evaluate(() => document.getElementById('te-panel').hidden), JSON.stringify(esc));
      ok('skill tree: opened with a link, no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // Part A review: coming back to the tree after work on Practice (a typed link, Back, Forward) draws the whole tab
    // fresh: the rocket bar's XP and words, the save code, the region's name in the page's language
    {
      const { page, ctx, errors } = await newPage(browser, {});
      const tab = () => page.evaluate(() => ({ tree: !document.getElementById('view-tree').hidden, xp: document.getElementById('hud-xp').textContent, save: document.getElementById('save-code').textContent,
        hud: document.getElementById('tree-hud').textContent, title: (document.getElementById('te-branch-title') || {}).textContent || '', hash: location.hash }));
      await page.click('#view-tab-tree');
      await page.click('.te-board .te-card[data-unit="linear-equations"]');
      await shownIs(page, '#branch-linear-equations');
      const t0 = await tab();
      await page.click('#view-tab-practice');
      await page.click('#btn-clear');
      await solveOnPage(page, require('../src/problems.js').problems.find((p) => p.id === 'lin-1'));
      await page.waitForSelector('#tree-strip .tree-strip__go');
      await page.click('#lang-toggle');
      await page.evaluate(() => { location.hash = '#branch-quadratics'; });
      await shownIs(page, '#branch-quadratics');
      const typed = await tab();
      ok('skill tree: a typed link from Practice draws the whole tab fresh: the XP and the save code after a solve, the rocket bar and the region in the page\'s new language',
        typed.tree && t0.xp === '0' && Number(typed.xp) > 0 && typed.save !== t0.save && typed.hud.includes('Listo para el Regents') && typed.title.includes('Cuadráticas'), JSON.stringify([t0, typed]));
      const labels = await page.evaluate(() => [document.querySelector('#tree-explorer .te-bar').getAttribute('aria-label'), document.getElementById('te-panel').getAttribute('aria-label')]);
      ok('skill tree: after a language change the toolbar\'s and the drawer\'s screen-reader names are in the new language too', labels[0] === 'Busca una habilidad' && labels[1] === 'Sobre esta habilidad', JSON.stringify(labels));
      // Back and Forward step through the tabs as well as the tree's views; Practice comes back with its work
      const L1 = require('../src/problems.js').problems.find((p) => p.id === 'lin-1').solution.join('|');
      const practiceOn = () => page.evaluate(() => ({ practice: !document.getElementById('view-practice').hidden, tree: !document.getElementById('view-tree').hidden, hash: location.hash,
        lines: Array.from(document.querySelectorAll('.line-input')).map((x) => x.value).join('|'), strip: !!document.querySelector('#tree-strip .tree-strip__go'), tab: document.getElementById('view-tab-practice').getAttribute('aria-selected') }));
      const viewIs = (want) => page.waitForFunction((w) => !document.getElementById('view-' + w).hidden, want).catch(() => {});
      await page.goBack();
      await viewIs('practice');
      const b1 = await practiceOn();
      ok('skill tree: Back from a tree view opened from Practice shows Practice again, with its work and the finished problem as they were', b1.practice && !b1.tree && b1.tab === 'true' && b1.hash === '' && b1.lines === L1 && b1.strip, JSON.stringify(b1));
      await page.goBack();
      await viewIs('tree');
      await shownIs(page, '#branch-linear-equations').catch(() => {});
      const b2 = await tab();
      ok('skill tree: Back again shows the region left for Practice (its own entry was kept), drawn fresh in the page\'s language', b2.hash === '#branch-linear-equations' && b2.title.includes('Ecuaciones y desigualdades') && b2.xp === typed.xp && b2.save === typed.save, JSON.stringify(b2));
      await page.goForward();
      await viewIs('practice');
      const f1 = await practiceOn();
      await page.goForward();
      await viewIs('tree');
      await shownIs(page, '#branch-quadratics').catch(() => {});
      ok('skill tree: Forward shows Practice on its entry (the tree tab hidden) and the tree on the next', f1.practice && !f1.tree && f1.lines === L1 && await page.evaluate(() => document.getElementById('view-practice').hidden), JSON.stringify(f1));
      // a region's link (#branch-…) never leaves the drawer open: a skill opened, Escape, then Back twice
      const q1 = await page.evaluate(() => document.querySelector('.te-row[data-depth="0"] .tree-node').dataset.id);
      await page.click('.tree-node[data-id="' + q1 + '"]');
      await shownIs(page, '#skill-' + q1);
      await page.keyboard.press('Escape');
      await shownIs(page, '#branch-quadratics');
      await page.goBack();
      await shownIs(page, '#skill-' + q1).catch(() => {});
      const d1 = await page.evaluate(() => ({ hash: location.hash, drawer: !document.getElementById('te-panel').hidden }));
      await page.goBack();
      await shownIs(page, '#branch-quadratics').catch(() => {});
      const d2 = await page.evaluate(() => ({ hash: location.hash, drawer: !document.getElementById('te-panel').hidden, focus: document.activeElement && document.activeElement.dataset.id }));
      ok('skill tree: the drawer matches the address on Back: open on #skill-…, closed on #branch-… (focus on the skill it showed)', d1.hash === '#skill-' + q1 && d1.drawer && d2.hash === '#branch-quadratics' && !d2.drawer && d2.focus === q1, JSON.stringify([q1, d1, d2]));
      ok('skill tree: coming back to the tree, no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // a region card's words: no period added after "!" ("Mission: Ready for launch!"), and in Spanish today's quest
    // ("Reto de hoy") and the mission ("Misión: …") don't share a word (Ground work done, loaded by a save code)
    for (const lq of ['', '?lang=es']) {
      const d0 = new Date(), dayS = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-' + String(d0.getDate()).padStart(2, '0');
      const doneG = MAPJ.filter((x) => x.unit === 'foundations').map((x) => x.id);
      const codeG = require('../src/savecode.js').encode({ day: dayS, done: doneG, fresh: Object.fromEntries(doneG.map((id) => [id, dayS])), xp: 100, streak: 1, freezes: 0, abilities: [], solved: 5, quests: 0 });
      const { page, ctx, errors } = await newPage(browser, { query: lq });
      await page.click('#view-tab-tree');
      await page.fill('#save-input', codeG);
      await page.click('#save-load');
      await page.waitForFunction(() => !!document.querySelector('.te-board .te-card[data-unit="foundations"] [data-mission="ready"]'));
      const g = await page.evaluate(() => ({ label: document.querySelector('.te-board .te-card[data-unit="foundations"]').getAttribute('aria-label'), quest: (document.querySelector('.te-board .te-badge--quest') || {}).textContent || '',
        mission: (document.querySelector('.te-board .te-card[data-unit="foundations"] [data-mission]') || {}).textContent || '' }));
      const es = lq === '?lang=es';
      ok('skill tree' + (es ? ', Spanish' : '') + ': a region card\'s label adds no period after "!" ("' + (es ? 'Misión: ¡Listo para despegar!' : 'Mission: Ready for launch!') + '")' + (es ? ', and today\'s quest is "Reto de hoy", not a second "Misión"' : ''),
        !/[!?]\./.test(g.label) && g.label.includes(es ? 'Misión: ¡Listo para despegar! ' : 'Mission: Ready for launch! ') && (!es || (g.quest.includes('Reto de hoy') && !/Misi/.test(g.quest) && g.mission.includes('Misión'))), JSON.stringify(g));
      ok('skill tree' + (es ? ', Spanish' : '') + ': a card with a ready mission, no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // "Open it on your tree" after a solve, then Back: Practice with its work, never the page before the app
    {
      const { page, ctx, errors } = await newPage(browser, { before: true });
      await page.click('#btn-clear');
      await solveOnPage(page, require('../src/problems.js').problems.find((p) => p.id === 'lin-1'));
      await page.click('#tree-strip .tree-strip__go');
      await shownIs(page, '#skill-lin-distribute');
      await page.goBack();
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => ({ app: !!document.getElementById('view-practice'), practice: document.getElementById('view-practice') && !document.getElementById('view-practice').hidden, hash: location.hash,
        lines: Array.from(document.querySelectorAll('.line-input')).map((x) => x.value).join('|') }));
      ok('skill tree: Back after "Open it on your tree" shows Practice with the solved work, and stays on the page', r.app && r.practice && r.hash === '' && r.lines === require('../src/problems.js').problems.find((p) => p.id === 'lin-1').solution.join('|'), JSON.stringify(r));
      await page.goForward();
      await shownIs(page, '#skill-lin-distribute').catch(() => {});
      ok('skill tree: Forward opens the skill on the tree again', await page.evaluate(() => !document.getElementById('view-tree').hidden && !document.getElementById('te-panel').hidden && location.hash === '#skill-lin-distribute'));
      ok('skill tree: Back and Forward between the tabs, no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // phone width: no page scroll sideways (map list, a climb, the drawer), the drawer is a bottom sheet, tap targets
    for (const vw of [320, 390]) {
      const { page, ctx, errors } = await newPage(browser, { viewport: { width: vw, height: 800 }, scale: 2 });
      await page.click('#view-tab-tree');
      const f = await page.evaluate(pageFacts);
      ok('skill tree at ' + vw + ' px: the world map is a list of the 11 regions by level, with no page scroll sideways', f.pageW <= vw && f.cards === 0 && f.lcards === 11, JSON.stringify(f));
      const wide = [];
      for (const h0 of ['#branch-foundations', '#branch-quadratics', '#skill-lin-distribute', '#skill-quad-factor-solve']) {
        await page.evaluate((x) => { location.hash = x; }, h0);
        await shownIs(page, h0);
        await page.waitForTimeout(60);
        const w = await page.evaluate(() => document.documentElement.scrollWidth);
        if (w > vw) wide.push(h0 + ' ' + w);
      }
      ok('skill tree at ' + vw + ' px: no page scroll sideways in a climb or with the drawer open', !wide.length, wide.join(' | '));
      const sheet = await page.evaluate(() => { const p = document.getElementById('te-panel'), r = p.getBoundingClientRect(), n = document.querySelector('.tree-node[data-id="quad-factor-solve"]').getBoundingClientRect(); return { pos: getComputedStyle(p).position, bottom: Math.round(r.bottom), h: window.innerHeight, top: r.top, nodeTop: n.top, nodeBottom: n.bottom }; });
      ok('skill tree at ' + vw + ' px: the drawer is a bottom sheet and the picked skill stays in view above it', sheet.pos === 'fixed' && sheet.bottom === sheet.h && sheet.nodeTop >= -1 && sheet.nodeBottom <= sheet.top + 1, JSON.stringify(sheet));
      ok('skill tree at ' + vw + ' px: tab buttons, region cards and skill buttons are at least 44 px tall', await page.evaluate(() =>
        Array.from(document.querySelectorAll('.view-tab, #tree-explorer .tree-node, #tree-explorer .te-chip')).filter((b) => b.offsetParent).every((b) => b.getBoundingClientRect().height >= (b.classList.contains('te-chip') ? 24 : 44))));
      await page.keyboard.press('Escape').catch(() => {});
      await page.evaluate(() => { location.hash = '#map'; });
      await shownIs(page, '#map');
      const ordP = await page.evaluate(treeOrder), smallP = await page.evaluate(treeSmallText);
      ok('skill tree at ' + vw + ' px: the check-up, then the tree, then the rocket bar, the quest, the missions and the save code, top to bottom', ordP.domOrder && ordP.screenOrder && ordP.first === 'tree-diag', JSON.stringify(ordP));
      ok('skill tree at ' + vw + ' px: no visible words under 12 px', smallP.length === 0, smallP.slice(0, 8).join(' | '));
      ok('skill tree at ' + vw + ' px: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // the in-between widths: no page scroll sideways from 320 to 1280 px on the map, a climb and the drawer
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#view-tab-tree');
      const wide = [];
      for (const w of [320, 480, 640, 760, 900, 1000, 1100, 1280]) {
        await page.setViewportSize({ width: w, height: 800 });
        for (const h0 of ['#map', '#branch-functions', '#skill-sys-elimination']) {
          await page.evaluate((x) => { location.hash = x; }, h0);
          await shownIs(page, h0);
          await page.waitForTimeout(40);
          const sw = await page.evaluate(() => document.documentElement.scrollWidth);
          if (sw > w) wide.push(w + ' ' + h0 + ' ' + sw);
        }
      }
      ok('skill tree: no page scroll sideways from 320 to 1,280 px (world map, a climb, the drawer)', !wide.length, wide.join(' | '));
      ok('skill tree (widths): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // Spanish
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
      await page.click('#view-tab-tree');
      const es = await page.evaluate(() => ({ tab: document.getElementById('view-tab-tree').textContent, title: document.getElementById('tree-title').textContent, map: document.getElementById('te-map-title').textContent,
        names: Array.from(document.querySelectorAll('#tree-explorer .te-board .te-card__name')).map((x) => x.textContent), label: document.querySelector('#tree-explorer .te-board .te-card').getAttribute('aria-label'),
        search: document.querySelector('label[for="te-search"]').textContent }));
      ok('skill tree, Spanish: tab, title, map, region names and labels, search in Spanish', es.tab.includes('Árbol de habilidades') && es.title === 'Tu árbol de habilidades' && es.map === 'Mapa del mundo' &&
        es.names.includes('Bases (grados 6–8)') && es.names.includes('Cuadráticas') && /hechas\./.test(es.label) && /Abre esta región\./.test(es.label) && es.search === 'Busca una habilidad', JSON.stringify(es).slice(0, 400));
      await treeShow(page, 'lin-ineq-compound');
      const climb = await page.evaluate(() => ({ skill: document.querySelector('.tree-node[data-id="lin-distribute"] .tree-node__name').textContent, bonus: document.querySelector('.tree-node[data-id="lin-ineq-compound"]').textContent,
        back: document.querySelector('[data-key="nav-map"]').textContent, chip: (document.querySelector('.te-chip') || {}).textContent, status: document.querySelector('.tree-node[data-id="lin-distribute"] .tree-node__status').textContent }));
      ok('skill tree, Spanish: a climb in Spanish: skill names (T6), "Extra", the chips, the states, "Mapa del mundo"', climb.skill === ES_SKILLS['lin-distribute'].name && climb.bonus.includes('Extra') && climb.back === '← Mapa del mundo' &&
        /Necesita:/.test(climb.chip) && /Cerrada/.test(climb.status), JSON.stringify(climb));
      await treeOpen(page, 'lin-distribute');
      ok('skill tree, Spanish: the drawer all in Spanish: the skill\'s name and description (T6)', await page.evaluate((w) => {
        const d = document.getElementById('tree-details');
        return d.textContent.includes('Necesita antes') && d.textContent.includes('Abre') && d.querySelector('h3').textContent === w.name && !d.querySelector('h3').getAttribute('lang') &&
          d.textContent.includes(w.studentDescription) && document.querySelector('[data-key="goal"]').textContent.includes('Elegir como meta') && document.querySelector('[data-key="panel-close"]').textContent.includes('Cerrar');
      }, ES_SKILLS['lin-distribute']));
      await page.click('#lang-toggle');
      ok('skill tree: switching language redraws the tree in English with the same skill picked', await page.evaluate(() =>
        document.getElementById('view-tab-tree').textContent.includes('Skill tree') && document.querySelector('.te-branch__title').textContent.includes('Equations and inequalities') &&
        document.querySelector('.tree-node[aria-current="true"]').dataset.id === 'lin-distribute' && document.querySelector('#tree-details h3').textContent.length > 0 && document.querySelector('[data-key="goal"]').textContent.includes('Set as goal')));
      ok('skill tree, Spanish: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // dark and forced colors: the skills' words readable, the picked skill marked
    for (const mode of ['dark', 'forced']) {
      const { page, ctx, errors } = await newPage(browser, mode === 'dark' ? { dark: true } : { forced: true });
      await page.focus('#line-0');
      const ring = await page.evaluate(() => { const cs = getComputedStyle(document.getElementById('line-0')); return { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor, bg: getComputedStyle(document.querySelector('.sheet')).backgroundColor }; });
      ok('work lines, ' + mode + ': the focus ring on a line is drawn and stands out from the sheet',ring.style === 'solid' && ring.width === '2px' && (mode === 'forced' || contrast(ring.color, ring.bg) >= 3), JSON.stringify(ring));
      await page.click('#view-tab-tree');
      const cardC = await page.evaluate(() => { const c = document.querySelector('#tree-explorer .te-board .te-card'), n = getComputedStyle(c.querySelector('.te-card__name')); return { text: n.color, bg: getComputedStyle(c).backgroundColor }; });
      await treeOpen(page, 'lin-distribute');
      const c = await page.evaluate(() => {
        const b = document.querySelector('.tree-node[data-id="lin-distribute"]'), cs = getComputedStyle(b), n = getComputedStyle(b.querySelector('.tree-node__name'));
        const o = document.querySelector('.tree-node:not([aria-current])[data-status="locked"]'), os = getComputedStyle(o);
        const t = getComputedStyle(document.querySelector('.te-branch__title'));
        return { text: n.color, bg: cs.backgroundColor, ring: cs.boxShadow + '|' + cs.outlineStyle + cs.outlineColor, other: os.boxShadow + '|' + os.outlineStyle + os.outlineColor, title: t.color, page: getComputedStyle(document.querySelector('.tree-panel')).backgroundColor };
      });
      ok('skill tree, ' + mode + ': region and skill names readable (contrast ≥ 4.5), the picked skill marked differently from the others', (mode === 'forced' || (contrast(c.text, c.bg) >= 4.5 && contrast(cardC.text, cardC.bg) >= 4.5 && contrast(c.title, c.page) >= 4.5)) && c.ring !== c.other, JSON.stringify([c, cardC]));
      ok('skill tree, ' + mode + ': no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // the same tab in dist/standalone.html
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.route('https://standalone.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(path.join(ROOT, 'dist', 'standalone.html'), 'utf8') }));
      await page.route('https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(MATHJS) }));
      await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      await page.goto('https://standalone.test/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#row-0');
      await page.click('#view-tab-tree');
      const f = await page.evaluate(pageFacts);
      const all = await allClimbs(page);
      ok('skill tree in dist/standalone.html: the same tab, every skill and every link once', f.cards === 11 && new Set(all.ids).size === MAPJ.length && all.lines.length + all.chips.length === LINKS && f.pageW <= f.winW, JSON.stringify([f, all.ids.length, all.lines.length]));
      ok('skill tree in dist/standalone.html: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ 4g. Progress on the skill tree (T2): states, locks, the done rule, both tabs
  {
    const PDATA = require('../src/problems.js');
    const sol = (id) => PDATA.problems.find((p) => p.id === id).solution;
    const NAME = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]$/, '');
    const statusOf = (page, id) => treeStatus(page, id, true);
    async function typeLines(page, lines) {
      for (let i = 0; i < lines.length; i++) {
        if (i > 0) await page.click('#btn-add');
        await page.fill('#line-' + i, lines[i]);
      }
      await page.click('#btn-check');
    }
    async function practiceFromTree(page, id) {
      await page.click('#view-tab-tree');
      await treeShow(page, id);
      await treeOpen(page, id);
      await page.click('#tree-details .tree-practice');
    }
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#view-tab-tree');
      // every region's climb in turn (Part A: a skill shows in its own region): the states, and each skill's icon and words
      const startAll = await treeAllStatus(page);
      let words = true;
      for (const u of Array.from(new Set(Object.values(SKILL_UNIT)))) {
        await treeShow(page, Object.keys(SKILL_UNIT).find((id) => SKILL_UNIT[id] === u));
        words = words && await page.evaluate(() => Array.from(document.querySelectorAll('#tree-explorer .tree-node')).every((b) => {
          const st = b.querySelector('.tree-node__status');
          return st && b.querySelector('.te-skill__icon').textContent.trim().length > 0 && st.textContent.trim().length > 2 && b.getAttribute('aria-label').includes(st.textContent.replace(/^\s*\S+\s*/, '').trim());
        }));
      }
      const by = (x) => Object.keys(startAll).filter((id) => startAll[id] === x).sort();
      const start = { open: by('open'), locked: by('locked').length, soon: by('soon').length, legend: await page.$$eval('#tree-legend li', (ls) => ls.map((li) => li.querySelector('span:last-child').textContent)), words };
      ok('tree progress: the sample the page opens with is not help: no skill is "working on it" at the start', by('working').length === 0 && Object.keys(startAll).length === 141);
      // (Part 4: found-plot-points opens, and func-is-function, found-inequality-graph, stat-dot-plot-histogram and
      // stat-scatter-association lock behind it; every skill can be finished, so none is coming soon)
      ok('tree progress: a new visit starts with 4 skills open, 137 locked and none coming soon (Part 3: 5, 105 and 31; part 2\'s content: 52 locked and 85 coming soon before)', start.open.join() === 'found-gcf,found-integer-add-sub,found-plot-points,found-term-meaning' && start.locked === 137 && start.soon === 0, JSON.stringify(start));
      ok('tree progress: every box shows its state with an icon and words, also in its label; the legend names all 6 states', start.words &&
        start.legend.join('|') === 'Open|Working on it|Done|Ready for a refresh|Locked|Coming soon', JSON.stringify(start.legend));
      await treeOpen(page, 'lin-distribute');
      const lockedDet = await text(page, '#tree-details');
      ok('tree progress: a locked skill says what it needs, with no practice button', lockedDet.includes('Locked.') && lockedDet.includes('It opens when these skills are done:') &&
        lockedDet.includes(NAME('lin-combine-first')) && !(await page.$('#tree-details .tree-practice')), lockedDet.slice(0, 300));
      await treeOpen(page, 'num-classify').catch(() => {});
      // tree to practice: the skill's first problem, by keyboard
      // with section 5's pool, "Combine like terms" waits on "Read a term"; the tutor opens it for the visit so the
      // practice-to-tree flow below runs on the same skill as before
      await page.check('#tree-tutor');
      await treeOpen(page, 'found-combine-like-terms');
      await page.click('#tree-unlock');
      await page.uncheck('#tree-tutor');
      await page.focus('.tree-node[data-id="found-combine-like-terms"]');
      await page.keyboard.press('Enter');
      ok('tree progress: an open skill shows its progress and "Practice this skill"', (await text(page, '#tree-details')).includes('0 of 3 on your own · 0 mixed · 0 later in this visit') &&
        (await text(page, '#tree-details')).includes('Still to do: explain one step in your own words.') && !!(await page.$('#tree-details .tree-practice')));
      await page.focus('#tree-details .tree-practice');
      await page.keyboard.press('Enter');
      // the problem that opens: the skill's easiest (with section 5's pool, a generated one comes before expr-13)
      const shownOf = async (skill) => { const t = (await text(page, '#problem-line')).trim(); return PDATA.problems.find((q) => (q.skills || [])[0] === skill && ((q.story && t.includes(q.story)) || (q.text && t.includes(q.text.replace(/^\S+\s*/, ''))))); };
      const shownProblem = () => shownOf('found-combine-like-terms');
      const p1 = await shownProblem();
      ok('tree progress: "Practice this skill" opens the Practice tab with one of the skill\'s problems, focus on line 1', !!p1 && await page.evaluate(() =>
        !document.getElementById('view-practice').hidden && document.getElementById('view-tab-practice').getAttribute('aria-selected') === 'true' && document.activeElement.id === 'line-0'), p1 && p1.id);
      // practice to tree: three problems with no hints, then an explanation
      await typeLines(page, p1.solution);
      let fb = await text(page, '#feedback-body');
      ok('tree progress: a solved problem counts on the tree, said in "What you just practiced" under "You solved it"', (await text(page, '#tree-strip')).includes(NAME('found-combine-like-terms') + ': 1 of 3 solved on your own.') && fb.includes('Every step checks out'), fb.slice(0, 400));
      // the owner's done rule (Part 2, item 4a) wants one solve after two problems of other skills and one with a
      // different first move than the problem before: two equations (undo a number) between the first and the second
      await page.click('#tab-linear');
      await page.click('.problem-btn[data-id="lin-8"]');
      await typeLines(page, sol('lin-8'));
      await page.click('.problem-btn[data-id="lin-4"]');
      await typeLines(page, sol('lin-4'));
      await practiceFromTree(page, 'found-combine-like-terms');
      const p2 = await shownProblem();
      ok('tree progress: the next "Practice this skill" skips the problem already solved', !!p2 && p2.id !== p1.id, p2 && p2.id);
      await typeLines(page, p2.solution);
      await practiceFromTree(page, 'found-combine-like-terms');
      const p3 = await shownProblem();
      ok('tree progress: the third is new too', !!p3 && p3.id !== p1.id && p3.id !== p2.id, p3 && p3.id);
      await typeLines(page, p3.solution);
      fb = await text(page, '#feedback-body');
      ok('tree progress: after 3 problems, the note asks for one explained step', (await text(page, '#tree-strip')).includes(': 3 of 3 solved on your own.') && fb.includes('Now explain one step below to finish it.'), fb.slice(0, 400));
      ok('tree progress: not done before the explanation', (await statusOf(page, 'found-combine-like-terms')).startsWith('open|'));
      await page.fill('#explain-text', 'I put the x terms together');
      await page.click('[data-fk="explain-done"]');
      fb = await text(page, '#feedback-body');
      ok('tree progress: "Done explaining" (no AI coach) finishes the skill, said in the feedback', fb.includes('Skill tree: ' + NAME('found-combine-like-terms') + ' is done!') && fb.includes('Thanks! You can read it with your tutor.'), fb.slice(0, 500));
      await page.click('#tree-strip .tree-strip__go');
      ok('tree progress: "Open it on your tree" opens the tree on the done skill, marked "Done"', await page.evaluate(() => {
        const b = document.querySelector('.tree-node[data-id="found-combine-like-terms"]');
        return !document.getElementById('view-tree').hidden && b.dataset.status === 'done' && b.textContent.includes('Done') && b.getAttribute('aria-current') === 'true' && document.activeElement.id === 'te-panel-title' &&
          document.getElementById('tree-details').textContent.includes('This skill stays done.');
      }));
      // (with the pool, "standard form" also waits on the integer skills, so it stays locked; the done skill leaves its needs)
      await treeOpen(page, 'expr-poly-standard-form');
      const needsNow = await text(page, '#tree-details');
      const missingBlock = (needsNow.match(/It opens when these skills are done:((?:→ [^→]*)+)/) || [])[1] || '';
      // the list ends at the next heading (which ends with a colon): the "Needs" list after it names every prerequisite
      const missingNames = missingBlock.split('Needs first')[0].split('→').map((x) => x.split('·')[0].trim()).filter(Boolean);
      ok('tree progress: finishing a skill takes it off the missing list of the skills over it', (missingNames.length > 0 && !missingNames.includes(NAME('found-combine-like-terms'))) || (await statusOf(page, 'expr-poly-standard-form')).startsWith('open|'), JSON.stringify(missingNames));
      // working on it: a flagged line (the tutor opens "Distribute a positive number" first: with the pool it waits on skills under it)
      await page.click('#view-tab-tree');
      await page.check('#tree-tutor');
      await treeOpen(page, 'found-distribute');
      await page.click('#tree-unlock');
      await page.uncheck('#tree-tutor');
      await practiceFromTree(page, 'found-distribute');
      await typeLines(page, ['3x − 4 + 2x']);
      await page.click('#view-tab-tree');
      ok('tree progress: a flagged line marks the skill "Working on it" (gently, in words)', (await statusOf(page, 'found-distribute')).startsWith('working|') &&
        (await statusOf(page, 'found-distribute')).includes('Working on it'));
      await treeOpen(page, 'found-distribute');
      ok('tree progress: "working on it" in the details is kind', (await text(page, '#tree-details')).includes('You’re working on this one. Every try helps.'));
      // the tutor view and the tutor's unlock
      await page.check('#tree-tutor');
      const tut = await text(page, '#tree-tutor-summary');
      ok('tutor view: the gaps this visit and the skills done', tut.includes('Gaps') && tut.includes(NAME('found-distribute')) && tut.includes('1 flagged') && tut.includes(NAME('found-combine-like-terms')), tut.slice(0, 400));
      ok('tutor view: boxes show clean, helped and flagged counts', (await page.$eval('.tree-node[data-id="found-combine-like-terms"] .tree-node__meta', (m) => m.textContent)).includes('3 clean'));
      await treeOpen(page, 'lin-distribute');
      await page.click('#tree-unlock');
      const unl = { st: await statusOf(page, 'lin-distribute'), det: await text(page, '#tree-details'), btn: !!(await page.$('#tree-details .tree-practice')),
        focus: await page.evaluate(() => document.activeElement.id + '|' + document.activeElement.textContent) };
      ok('tutor view: "Unlock this skill for this session" opens a locked skill, and the student sees why', unl.st.startsWith('open|') &&
        unl.det.includes('Your tutor opened this skill for today.') && unl.btn && unl.focus === 'tree-unlock|Lock it again', JSON.stringify(unl).slice(0, 500));
      await page.click('#tree-unlock');
      ok('tutor view: "Lock it again" undoes it', (await statusOf(page, 'lin-distribute')).startsWith('locked|'));
      await page.uncheck('#tree-tutor');
      ok('tutor view: off, no tutor words on the tree', !(await page.$('.tree-node__meta')) && await page.$eval('#tree-tutor-summary', (e) => e.hidden));
      // no built-in problem left: the "Your own" tab with one of the same shape ("Multiply monomials" has one problem,
      // expr-8, and waits on the powers skill: the tutor opens it first)
      await page.click('#view-tab-tree');
      await page.check('#tree-tutor');
      await treeOpen(page, 'expr-mult-monomials');
      await page.click('#tree-unlock');
      await page.uncheck('#tree-tutor');
      // (part 2 gave the skill a pool of problems: every built-in one is solved first, expr-8 and the pool's)
      let ownRounds = 0, own = null;
      while (ownRounds++ < 14) {
        await practiceFromTree(page, 'expr-mult-monomials');
        own = await page.evaluate(() => ({ tab: document.getElementById('tab-custom').getAttribute('aria-selected'), note: (document.getElementById('tree-like') || {}).textContent || '', focus: document.activeElement.id,
          pid: (document.querySelector('.problem-btn[aria-pressed="true"]') || {}).dataset ? document.querySelector('.problem-btn[aria-pressed="true"]').dataset.id : null }));
        if (own.tab === 'true') break;
        await page.click('#btn-clear');
        await typeLines(page, sol(own.pid));
      }
      ok('tree progress: with no built-in problem left, "Your own" with a problem to copy the shape of', own.tab === 'true' && own.note.includes('To practice ' + NAME('expr-mult-monomials') + ', type a new problem like this one:') && own.focus === 'custom-problem', JSON.stringify(own));
      // one distribute problem solved alone first (whichever the skill opens), then the typed one: 2 of 3
      await practiceFromTree(page, 'found-distribute');
      await page.click('#btn-clear');
      const pd = await shownOf('found-distribute');
      await typeLines(page, pd.solution);
      await page.click('#tab-custom');
      await page.fill('#custom-problem', 'Simplify 4(x + 5) + x');
      await useTyped(page);
      await typeLines(page, ['4x + 20 + x', '5x + 20']);
      ok('tree progress: a typed problem counts for the skills of its shape (expr-1 fixed alone, then the typed one: 2 of 3)', (await text(page, '#tree-strip')).includes(NAME('found-distribute') + ': 2 of 3 solved on your own.'),
        (await text(page, '#tree-strip')).slice(0, 300));
      ok('tree progress: nothing stored but the teacher toggle', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher')));
      ok('tree progress: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // help asked for: the problem doesn't count, and with the AI coach on "Check my reason" counts as the explanation
    {
      const { page, ctx, errors } = await newPage(browser, { mock: true });
      // the one-step skill waits on the integer skills now: the tutor opens it first
      await page.click('#view-tab-tree');
      await page.check('#tree-tutor');
      await treeOpen(page, 'found-one-step-equation');
      await page.click('#tree-unlock');
      await page.uncheck('#tree-tutor');
      await practiceFromTree(page, 'found-one-step-equation');
      // whichever problem the skill opens first (the easy pool story): its planted slip, marked on the first check
      // (section 1) with "I'd like a hint" waiting, then the hint ladder, then the fix
      const shownT = (await text(page, '#problem-line')).trim();
      const q1 = PDATA.problems.find((q) => (q.skills || [])[0] === 'found-one-step-equation' && ((q.story && shownT.includes(q.story)) || (q.text && shownT.includes(q.text.replace(/^\S+\s*/, '')))));
      await typeLines(page, q1.sample);
      await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
      await page.waitForSelector('#feedback-body .coach');
      await page.click('[data-fk="still-stuck"]');
      await page.waitForSelector('[data-fk="hint-2"]');
      for (let i = 0; i < Math.max(q1.sample.length, q1.solution.length); i++) {
        if (i >= q1.sample.length) await page.click('#btn-add');
        await page.fill('#line-' + i, q1.solution[i] || '');
      }
      await page.click('#btn-check');
      const fb = await text(page, '#feedback-body');
      ok('tree progress: a problem finished after asking for a hint does not count', (await text(page, '#tree-strip')).includes(': solved with help.') && fb.includes('Every step checks out'), fb.slice(0, 400));
      await page.fill('#explain-text', 'I multiplied both sides by 6');
      await page.click('#feedback-body .explain button:has-text("Check my reason")');
      await page.click('#view-tab-tree');
      ok('tree progress: help asked for marks "Working on it"', (await statusOf(page, 'found-one-step-equation')).startsWith('working|'));
      await treeOpen(page, 'found-one-step-equation');
      ok('tree progress (AI coach on): "Check my reason" counts as the explained step, whatever the verdict', (await text(page, '#tree-details')).includes('You explained a step in your own words.'));
      ok('tree progress (AI mock): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // Spanish and phone width
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 390, height: 844 }, scale: 2 });
      await page.click('#view-tab-tree');
      await treeShow(page, 'found-integer-add-sub');
      const es = await page.evaluate(() => ({ legend: Array.from(document.querySelectorAll('#tree-legend li')).map((li) => li.querySelector('span:last-child').textContent).join('|'),
        open: document.querySelector('.tree-node[data-id="found-integer-add-sub"]').textContent, pageW: document.documentElement.scrollWidth }));
      ok('tree progress, Spanish: the states in Spanish; the page fits a phone', es.legend === 'Abierta|Trabajando en ella|Hecha|Lista para repasar|Cerrada|Muy pronto' && es.open.includes('Abierta') && es.pageW <= 390, JSON.stringify(es));
      await treeOpen(page, 'found-integer-add-sub');
      ok('tree progress, Spanish: "Practicar esta habilidad"', (await text(page, '#tree-details .tree-practice')) === 'Practicar esta habilidad');
      ok('tree progress, Spanish: the open skill stays in view above the drawer on a phone', await page.evaluate(() => {
        const sheet = document.getElementById('te-panel').getBoundingClientRect(), r = document.querySelector('.tree-node[data-id="found-integer-add-sub"]').getBoundingClientRect();
        return r.top >= -1 && r.bottom <= sheet.top + 1 && r.left >= 0 && r.right <= window.innerWidth;
      }));
      ok('tree progress, Spanish: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // Tree, part 1: the "On your tree" strip after a finished problem, and "Came up this visit" on a skill's details. Part A:
    // the strip is "What you just practiced": the region's mini-map with the skill lit, the region's name, the strip's
    // words and "Open it on your tree" 
    {
      const ENG1 = require('../src/engine.js');
      const STR1 = require('../src/strings.js');
      const prob = (id) => PDATA.problems.find((p) => p.id === id);
      // the planted slip of a bank problem's sample: its id, home skill and label in both languages
      const slip = (id) => { const p = prob(id), r = ENG1.check(p.text, p.sample), mid = PDATA.pickMistake(r); return { mid, skill: PDATA.skillOfMistake(mid), en: PDATA.mistakeById(mid).label, es: (STR1.es.mistakes[mid] || [])[0] }; };
      const strip = (page) => page.evaluate(() => { const el = document.getElementById('tree-strip'); const b = el.querySelector('.tree-strip__go'); /* "Open it on your tree" (the card may also have "Show the skills it used") */ return { n: document.querySelectorAll('#tree-strip').length, role: el.getAttribute('role'), text: (el.querySelector('.tree-strip__text') || {}).textContent || '', btn: b ? b.textContent : null, aria: b ? b.getAttribute('aria-label') : null, empty: el.childNodes.length === 0, h: el.offsetHeight, right: el.getBoundingClientRect().right,
        title: (el.querySelector('.tree-strip__title') || {}).textContent || '', where: (el.querySelector('.tree-strip__where') || {}).textContent || '', map: el.querySelector('svg') ? el.querySelector('svg').getAttribute('aria-label') : null,
        mapRole: el.querySelector('svg') ? el.querySelector('svg').getAttribute('role') : null, lit: Array.from(el.querySelectorAll('svg .is-lit')).map((d) => d.dataset.id), dots: el.querySelectorAll('svg circle').length }; });
      const fixLines = async (page, p) => { for (let i = 0; i < Math.max(p.sample.length, p.solution.length); i++) { if (i >= p.sample.length) await page.click('#btn-add'); await page.fill('#line-' + i, p.solution[i] || ''); } await page.click('#btn-check'); };
      const s2 = slip('lin-2'), s3 = slip('lin-3');
      {
        const { page, ctx, errors } = await newPage(browser, {});
        const sent = [];
        page.on('request', (r) => { if (!/artifact\.test|fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push(r.method() + ' ' + r.url()); });
        ok('on your tree: nothing shows before a problem is finished', (await strip(page)).empty);
        // a bank problem solved alone: the strip names its main skill with the clean count against the done rule's need
        await page.click('#btn-clear');
        await typeLines(page, prob('lin-1').solution);
        let st = await strip(page);
        ok('on your tree: a bank problem solved alone shows one strip (role="status") with the skill and "1 of 3 solved on your own"', st.n === 1 && st.role === 'status' &&
          st.text === NAME('lin-distribute') + ': 1 of 3 solved on your own.' && st.btn === 'Open it on your tree' && st.aria === 'Open ' + NAME('lin-distribute') + ' on your tree', JSON.stringify(st));
        ok('on your tree: the strip sits outside the feedback box, so it is read once', await page.evaluate(() => !document.getElementById('feedback-body').contains(document.getElementById('tree-strip'))));
        const note = await page.evaluate(() => { const n = document.querySelector('#feedback-body .tree-note'); return n ? { text: n.textContent, btn: !!n.querySelector('button') } : null; });
        ok('on your tree: the "You solved it" box leaves the progress line and the tree button to the card below it (so the progress is said once) and keeps the streak and the XP',
          !!note && !note.btn && !/problems with no hints|See it on the tree/.test(note.text) && note.text.includes('Streak started') && note.text.includes('+10 XP'), JSON.stringify(note));
        const eqCount = require('../data/skills.json').filter((x) => x.unit === 'linear-equations').length;
        ok('what you just practiced: "What you just practiced", a mini-map of the region (a picture with its words) with the skill lit, and the region\'s name',
          st.title === 'What you just practiced' && st.mapRole === 'img' && st.map === 'Map of Equations and inequalities. ' + NAME('lin-distribute') + ' is lit.' && st.lit.join() === 'lin-distribute' &&
          st.dots === eqCount && st.where.includes('Equations and inequalities'), JSON.stringify(st));
        // the link by keyboard: the tree tab, the node selected, in view and focused
        await page.focus('.tree-strip__go');
        await page.keyboard.press('Enter');
        // the page settles (fonts, layout) before a student sees it: give the skill up to 3 s to be in view, then report its box
        await page.waitForFunction(() => { const b = document.querySelector('.tree-node[data-id="lin-distribute"]'); if (!b) return false; const r = b.getBoundingClientRect();
          return r.top >= -1 && r.bottom <= window.innerHeight + 1 && r.left >= 0 && r.right <= window.innerWidth; }, null, { timeout: 3000 }).catch(() => {});
        const went = await page.evaluate(() => {
          const b = document.querySelector('.tree-node[data-id="lin-distribute"]'), r = b.getBoundingClientRect();
          return { tree: !document.getElementById('view-tree').hidden, tab: document.getElementById('view-tab-tree').getAttribute('aria-selected'), current: b.getAttribute('aria-current'), focused: document.activeElement.id === 'te-panel-title',
            inView: r.top >= -1 && r.bottom <= window.innerHeight + 1 && r.left >= 0 && r.right <= window.innerWidth, details: document.getElementById('tree-details').querySelector('h3').textContent, hash: location.hash,
            box: [r.left, r.top, r.right, r.bottom].map(Math.round), win: [window.innerWidth, window.innerHeight, Math.round(window.scrollY)], fonts: document.fonts.status };
        });
        ok('on your tree: "Open it on your tree" by keyboard opens the tree tab at the skill: its region, picked and in view, its panel in the drawer with focus', went.tree && went.tab === 'true' && went.current === 'true' && went.focused && went.inView &&
          went.details === NAME('lin-distribute') && went.hash === '#skill-lin-distribute', JSON.stringify(went));
        {
          // the tree's fonts load when it first shows; when they arrive late (a slow runner), their swap must not push the
          // skill out of view: it keeps a margin from the window's edge, and it is brought back once the fonts are in
          const late = await newPage(browser, { fontDelay: 400 });
          await late.page.click('#btn-clear');
          for (let i = 0; i < prob('lin-1').solution.length; i++) { if (i > 0) await late.page.click('#btn-add'); await late.page.fill('#line-' + i, prob('lin-1').solution[i]); }
          await late.page.click('#btn-check');
          await late.page.waitForSelector('.tree-strip__go');
          await late.page.focus('.tree-strip__go');
          await late.page.keyboard.press('Enter');
          const box = () => late.page.evaluate(() => { const r = document.querySelector('.tree-node[data-id="lin-distribute"]').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: window.innerHeight, fonts: document.fonts.status }; });
          const lv0 = await box();
          await late.page.evaluate(() => document.fonts.ready);
          await late.page.waitForTimeout(100);
          const lv = await box();
          ok('on your tree: with the fonts arriving late, "Open it on your tree" leaves the skill fully in view while they load and after they swap in', lv0.top >= 0 && lv0.bottom <= lv0.h && lv.fonts === 'loaded' && lv.top >= 0 && lv.bottom <= lv.h, JSON.stringify([lv0, lv]));
          await late.ctx.close();
        }
        // a new problem clears the strip; a flagged line fixed alone: the strip again, and "Came up this visit" on the slip's home skill
        await page.click('#view-tab-practice');
        await page.click('.problem-btn[data-id="lin-2"]');
        ok('on your tree: a new problem clears the strip', (await strip(page)).empty);
        await typeLines(page, prob('lin-2').sample);
        ok('on your tree: a flagged check shows no strip', (await strip(page)).empty);
        await fixLines(page, prob('lin-2'));
        st = await strip(page);
        ok('on your tree: fixed alone and finished: the strip is replaced, not stacked', st.n === 1 && st.text === NAME('lin-vars-both-sides') + ': 1 of 3 solved on your own.', JSON.stringify(st));
        await page.click('#view-tab-tree');
        await treeShow(page, s2.skill);
        await treeOpen(page, s2.skill);
        let det = await text(page, '#tree-details');
        ok('came up this visit: the slip\'s home skill lists it with its label, once, fixed alone once', det.includes('Came up this visit') && det.includes(s2.en + ': once, fixed alone once.'), det.slice(-300));
        ok('came up this visit: one row per mistake id, carrying the id', await page.$eval('#tree-details .tree-came li', (li) => li.dataset.mistake) === s2.mid);
        await treeOpen(page, 'lin-distribute');
        ok('came up this visit: a skill nothing came up on shows no such heading', !(await text(page, '#tree-details')).includes('Came up this visit'));
        // a hint asked for, then finished: the help wording, and the slip not fixed alone
        await page.click('#view-tab-practice');
        await page.click('.problem-btn[data-id="lin-3"]');
        await typeLines(page, prob('lin-3').sample);
        await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
        await page.waitForSelector('#feedback-body .coach');
        await fixLines(page, prob('lin-3'));
        st = await strip(page);
        ok('on your tree: a solve after a hint says so kindly and does not count', st.n === 1 && st.text === NAME('lin-distribute') + ': solved with help. Help is fine; this one just doesn’t count toward done.', JSON.stringify(st));
        await page.click('#view-tab-tree');
        await treeShow(page, s3.skill);
        await treeOpen(page, s3.skill);
        det = await text(page, '#tree-details');
        ok('came up this visit: with a hint asked in between, "not fixed alone yet"', det.includes(s3.en + ': once, not fixed alone yet.'), det.slice(-300));
        ok('came up this visit: the tutor log keeps its own shape beside it', await page.evaluate(() => { document.getElementById('tree-tutor').click(); const t = document.getElementById('tree-tutor-summary').textContent; document.getElementById('tree-tutor').click(); return t.includes('Mistakes this visit') && t.includes('Tries'); }));
        // three problems of one skill solved alone, then the explained step: "3 of 3", then "done!" (the tutor opens the skill first)
        const shownOf1 = async (skill) => { const tx = (await text(page, '#problem-line')).trim(); return PDATA.problems.find((q) => (q.skills || [])[0] === skill && ((q.story && tx.includes(q.story)) || (q.text && tx.includes(q.text.replace(/^\S+\s*/, ''))))); };
        await page.check('#tree-tutor');
        await treeShow(page, 'found-combine-like-terms');
        await treeOpen(page, 'found-combine-like-terms');
        await page.click('#tree-unlock');
        await page.uncheck('#tree-tutor');
        for (let i = 0; i < 3; i++) {
          await practiceFromTree(page, 'found-combine-like-terms');
          const q = await shownOf1('found-combine-like-terms');
          await typeLines(page, q.solution);
          if (i === 0) {
            // the owner's done rule (Part 2, item 4a): one solve after two problems of other skills, one with a
            // different first move than the problem before (the hinted lin-3 above opened parentheses; these undo a number)
            await page.click('#tab-linear');
            await page.click('.problem-btn[data-id="lin-8"]');
            await typeLines(page, prob('lin-8').solution);
            await page.click('.problem-btn[data-id="lin-4"]');
            await typeLines(page, prob('lin-4').solution);
          }
        }
        st = await strip(page);
        ok('on your tree: the third clean solve says "3 of 3 solved on your own"', st.n === 1 && st.text === NAME('found-combine-like-terms') + ': 3 of 3 solved on your own.', JSON.stringify(st));
        await page.fill('#explain-text', 'I put the x terms together');
        await page.click('[data-fk="explain-done"]');
        st = await strip(page);
        ok('on your tree: once the explained step finishes the skill, the strip says "done!"', st.n === 1 && st.text === NAME('found-combine-like-terms') + ': done!', JSON.stringify(st));
        // Clear empties it
        await page.click('#view-tab-practice');
        await page.click('#btn-clear');
        ok('on your tree: Clear empties the strip', (await strip(page)).empty);
        ok('on your tree: nothing sent anywhere, nothing in browser storage but the teacher toggle', sent.length === 0 &&
          await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0), sent.join(' | '));
        ok('on your tree: no page errors', errors.length === 0, errors.join(' | '));
        await ctx.close();
      }
      // Spanish, on a phone
      {
        const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 390, height: 844 }, scale: 2 });
        await page.click('#btn-clear');
        await typeLines(page, prob('lin-1').solution);
        const st = await strip(page);
        ok('on your tree, Spanish on a phone: the strip in Spanish, inside 390 px, no sideways scroll', st.text === ES_SKILLS['lin-distribute'].name + ': 1 de 3 resueltos por tu cuenta.' && st.btn === 'Ábrelo en tu árbol' && st.h > 0 && st.right <= 390 &&
          await page.evaluate(() => document.documentElement.scrollWidth <= 390), JSON.stringify(st));
        await page.click('.problem-btn[data-id="lin-2"]');
        await typeLines(page, prob('lin-2').sample);
        await fixLines(page, prob('lin-2'));
        ok('on your tree, Spanish: the mini-map\'s words in Spanish', (await strip(page)).title === 'Lo que acabas de practicar' && /^Mapa de Ecuaciones/.test((await strip(page)).map), JSON.stringify(await strip(page)));
        await page.focus('.tree-strip__go');
        await page.keyboard.press('Enter');
        ok('on your tree, Spanish: the link lands on the skill, its panel open with focus', await page.evaluate(() => document.querySelector('.tree-node[data-id="lin-vars-both-sides"]').getAttribute('aria-current') === 'true' && document.activeElement.id === 'te-panel-title'));
        await treeShow(page, s2.skill);
        await treeOpen(page, s2.skill);
        const det = await text(page, '#tree-details');
        ok('came up this visit, Spanish: the heading and the row with the Spanish label', det.includes('Salió en esta visita') && det.includes(s2.es + ': una vez, corregido por tu cuenta una vez.') &&
          await page.evaluate(() => document.documentElement.scrollWidth <= 390), det.slice(-300));
        ok('on your tree, Spanish: no page errors', errors.length === 0, errors.join(' | '));
        await ctx.close();
      }
      // forced colors: the strip keeps a visible edge and its button
      {
        const { page, ctx, errors } = await newPage(browser, { forced: true });
        await page.click('#btn-clear');
        await typeLines(page, prob('lin-1').solution);
        const fc = await page.evaluate(() => { const el = document.getElementById('tree-strip'), cs = getComputedStyle(el); return { h: el.offsetHeight, border: cs.borderLeftStyle + ' ' + cs.borderLeftWidth, btn: !!el.querySelector('button') && el.querySelector('button').offsetHeight > 0 }; });
        ok('on your tree, forced colors: the strip shows with a solid edge and its button', fc.h > 0 && fc.border === 'solid 6px' && fc.btn, JSON.stringify(fc));
        ok('on your tree, forced colors: no page errors', errors.length === 0, errors.join(' | '));
        await ctx.close();
      }
    }
  }

  // ------------------------------------------------ 4h. The check-up (T3): a short diagnostic in the tree tab
  {
    const ENG = require('../src/engine.js');
    const PDATA = require('../src/problems.js');
    // a check-up question is a check-up item (section 5: "item:<skill>:<k>") or a practice problem
    const DITEMS = require('../data/diagnostic-items.json');
    const finalOf = (pid) => { const m = /^item:.*:(\d+)$/.exec(pid); if (m) return DITEMS.items[Number(m[1])].answer; const p = PDATA.problems.find((x) => x.id === pid); const A = ENG.analyzeProblem(p.text); return A.kind === 'system' ? A.answerText : p.solution[p.solution.length - 1]; };
    const doneCount = async (page) => doneOf(await treeAllStatus(page)).length;
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#view-tab-tree');
      const card = await text(page, '#tree-diag');
      ok('check-up: a new visit offers it, about 10 minutes, "Not sure yet" invited', card.includes('New here? Start with a quick check-up') && card.includes('about 10 minutes and finds the skills you already know') && card.includes('press Not sure yet whenever you like') && !!(await page.$('#diag-start')), card);
      await page.click('#diag-start');
      ok('check-up: question 1, focus on the answer box, labelled, with the problem', await page.evaluate(() => document.activeElement.id === 'diag-answer' &&
        document.getElementById('diag-count').textContent === 'Question 1 of up to 17' && document.activeElement.getAttribute('aria-label') === 'Your final answer' &&
        document.getElementById('diag-problem').textContent.length > 5));
      await page.fill('#diag-answer', '%%%');
      await page.press('#diag-answer', 'Enter');
      ok('check-up: an answer it can\'t read: a kind note, the same question', (await text(page, '#tree-diag')).includes('I can’t read that yet. Try writing it like x = 5.') &&
        (await text(page, '#diag-count')) === 'Question 1 of up to 17');
      // answer everything right, by keyboard, until it ends
      let n = 0, sawVerdict = false;
      const askedKinds = [];
      while (await page.$('#diag-answer') && n < 20) {
        const pid = await page.$eval('#diag-problem', (e) => e.dataset.problem);
        { const m = /^item:.*:(\d+)$/.exec(pid); askedKinds.push(ENG.analyzeProblem(m ? DITEMS.items[Number(m[1])].text : PDATA.problems.find((x) => x.id === pid).text).kind); }
        await page.fill('#diag-answer', finalOf(pid));
        await page.press('#diag-answer', 'Enter');
        const box = await text(page, '#tree-diag');
        if (/\b(correct|incorrect|wrong|right)\b/i.test(box)) sawVerdict = true;
        n++;
      }
      const done = await text(page, '#tree-diag');
      ok('check-up: never more than 17 questions (15 before section 5\'s items), and it never says right or wrong', n <= 17 && !sawVerdict, n + ' ' + done);
      ok('check-up: never a question a guess can answer (a two-word classification: Part 3 review)', askedKinds.length > 0 && !askedKinds.includes('classify'), askedKinds.join());
      const focusDone = await page.evaluate(() => document.activeElement.id === 'diag-done');
      const marked = await doneCount(page);
      ok('check-up: at the end it says how many skills are known, and they are done on the tree', done.includes('Check-up done') && /You already know \d+ skills\. They are marked done on your tree\./.test(done) &&
        marked >= 20 && focusDone && Number((done.match(/know (\d+) skills/) || [])[1]) === marked, marked + ' ' + done);
      await page.click('#view-tab-practice');
      await page.click('#view-tab-tree');
      ok('check-up: the tree keeps it across tabs', (await doneCount(page)) === marked);
      await page.click('#diag-close');
      ok('check-up: "See my tree" moves focus to a skill to practice, and offers the check-up again', await page.evaluate(() => {
        const a = document.activeElement; return a.classList.contains('tree-node') && /open|working/.test(a.dataset.status);
      }) && (await text(page, '#tree-diag')).includes('Take the check-up again'));
      await page.check('#tree-tutor');
      await treeOpen(page, 'lin-distribute');
      ok('tutor view: the check-up\'s answer for a skill', /Check-up(answered: knew it|known from a harder answer)/.test((await text(page, '#tree-details')).replace(/\s+/g, '')) ||
        /Check-up\s*(answered: knew it|known from a harder answer)/.test(await text(page, '#tree-details')), (await text(page, '#tree-details')).slice(-400));
      ok('check-up: nothing stored', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher')));
      ok('check-up: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // "not sure" to everything, then a second check-up stopped early
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#view-tab-tree');
      await page.click('#diag-start');
      let n = 0;
      while (await page.$('#diag-skip') && n < 20) { await page.click('#diag-skip'); n++; }
      ok('check-up: "Not sure yet" to every question: nothing marked, a kind ending', (await doneCount(page)) === 0 && (await text(page, '#tree-diag')).includes('Your tree is ready. Start with an open skill.'), String(n));
      await page.click('#diag-close');
      await page.click('#diag-start');
      const pid = await page.$eval('#diag-problem', (e) => e.dataset.problem);
      await page.fill('#diag-answer', finalOf(pid));
      await page.click('#diag-next');
      await page.click('#diag-stop');
      ok('check-up: "Stop for now" keeps what was found', (await text(page, '#tree-diag')).includes('You stopped the check-up. The skills found so far are marked done.'));
      ok('check-up ("not sure", stopped): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // Spanish, phone width
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 390, height: 844 }, scale: 2 });
      await page.click('#view-tab-tree');
      ok('check-up, Spanish: the offer', (await text(page, '#tree-diag')).includes('¿Eres nuevo? Empieza con una revisión rápida'));
      await page.click('#diag-start');
      const es = await page.evaluate(() => ({ count: document.getElementById('diag-count').textContent, skip: document.getElementById('diag-skip').textContent,
        ph: document.getElementById('diag-answer').placeholder, w: document.documentElement.scrollWidth,
        small: Array.from(document.querySelectorAll('#tree-diag button, #diag-answer')).filter((b) => b.getBoundingClientRect().height < 44).length }));
      ok('check-up, Spanish: the question in Spanish, fits a phone, 44 px controls', es.count === 'Pregunta 1 de 17 como máximo' && es.skip === 'Todavía no sé' && es.ph === 'Como x = 5' && es.w <= 390 && es.small === 0, JSON.stringify(es));
      ok('check-up, Spanish: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ 4i. The save code (T4): save, copy, load in a new visit
  {
    const ENG = require('../src/engine.js');
    const PDATA = require('../src/problems.js');
    // a check-up question is a check-up item (section 5: "item:<skill>:<k>") or a practice problem
    const DITEMS = require('../data/diagnostic-items.json');
    const finalOf = (pid) => { const m = /^item:.*:(\d+)$/.exec(pid); if (m) return DITEMS.items[Number(m[1])].answer; const p = PDATA.problems.find((x) => x.id === pid); const A = ENG.analyzeProblem(p.text); return A.kind === 'system' ? A.answerText : p.solution[p.solution.length - 1]; };
    const doneIds = async (page) => doneOf(await treeAllStatus(page)).join();
    let code = '', saved = '';
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://artifact.test' });
      await page.click('#view-tab-tree');
      const fresh = await page.$eval('#save-code', (e) => e.textContent);
      ok('save code: a new visit shows a short code and how to keep it', /^[0-9A-Z]{4}(-[0-9A-Z]{1,4}){3,5}$/.test(fresh) &&
        (await text(page, '#tree-save')).includes('Write this code down or take a photo of it.'), fresh);
      await page.click('#diag-start');
      for (let n = 0; n < 6 && await page.$('#diag-answer'); n++) {
        const pid = await page.$eval('#diag-problem', (e) => e.dataset.problem);
        await page.fill('#diag-answer', finalOf(pid));
        await page.press('#diag-answer', 'Enter');
      }
      if (await page.$('#diag-stop')) await page.click('#diag-stop');
      code = await page.$eval('#save-code', (e) => e.textContent);
      saved = await doneIds(page);
      ok('save code: it changes as the tree changes', code !== fresh && saved.length > 0, code);
      await page.click('#save-copy');
      ok('save code: "Copy code" copies it and says so', (await page.evaluate(() => navigator.clipboard.readText())) === code && (await text(page, '#save-note')) === 'Copied.');
      ok('save code: nothing stored in the browser', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
      ok('save code: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#view-tab-tree');
      const typo = code.slice(0, 5) + (code[5] === 'A' ? 'B' : 'A') + code.slice(6);
      await page.fill('#save-input', typo);
      await page.press('#save-input', 'Enter');
      ok('save code: a typo is caught, kindly, with focus on the note', (await text(page, '#save-note')).includes('That code doesn’t match. Check each letter and number, then try again.') &&
        await page.evaluate(() => document.activeElement.id === 'save-note') && (await doneIds(page)) === '');
      await page.fill('#save-input', code.toLowerCase().replace(/-/g, ' '));
      await page.click('#save-load');
      ok('save code: loading it in a new visit brings the tree back (any case, spaces instead of dashes)', (await doneIds(page)) === saved &&
        /Welcome back! Your tree is loaded with \d+ done skills\./.test(await text(page, '#save-note')), (await text(page, '#save-note')));
      ok('save code: the loaded tree makes the same code', (await page.$eval('#save-code', (e) => e.textContent)) === code);
      ok('save code (load): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 320, height: 700 }, scale: 2 });
      await page.click('#view-tab-tree');
      const es = await page.evaluate(() => ({ t: document.getElementById('tree-save').textContent, w: document.documentElement.scrollWidth,
        small: Array.from(document.querySelectorAll('#tree-save button, #save-input')).filter((b) => b.getBoundingClientRect().height < 44).length }));
      ok('save code, Spanish at 320 px: the words, no sideways scroll, 44 px controls', es.t.includes('Tu código para guardar') && es.t.includes('Cargar mi árbol') && es.w <= 320 && es.small === 0, JSON.stringify(es).slice(0, 300));
      ok('save code, Spanish: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ 4j. The game layer (T5): XP, streak, quest, Regents ready, rocket, missions, toolbox
  {
    const SCODE = require('../src/savecode.js');
    const PRG = require('../src/progress.js');
    const PDATA = require('../src/problems.js');
    const MAPJ = require('../data/skills.json');
    const catJ = PRG.catalog(MAPJ, PDATA.problems, PDATA.typedSkillIds);
    // a save code with every skill of the expressions branch done (and what's under them), made today
    const dayStr = await (async () => { const d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })();
    const under = new Set();
    const down = (id) => (catJ.byId[id].prerequisites || []).forEach((p) => { if (!under.has(p)) { under.add(p); down(p); } });
    const exprIds = MAPJ.filter((s) => s.unit === 'expressions' && catJ.byId[s.id].canFinish).map((s) => s.id);
    exprIds.forEach((id) => { under.add(id); down(id); });
    const exprCode = SCODE.encode({ day: dayStr, done: [...under], fresh: {}, xp: 400, streak: 0, freezes: 0, abilities: [] });
    let afterLaunch = '';
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#view-tab-tree');
      const hud = await text(page, '#tree-hud');
      ok('game: the bar under the tree: XP, streak, freeze days, Regents ready 0%, the rocket in words, next on the path', hud.includes('0 XP') && hud.includes('day streak') && hud.includes('freeze days') &&
        hud.includes('Regents ready: 0%') && hud.includes('Rocket: 0 of 12 parts, 0 upgrades, 0 decorations. Launches: 0 of 6, now at the launch pad.') && hud.includes('Next on your path:'), hud);
      ok('game: the progress bar is labelled with its value', await page.$eval('#tree-hud [role="progressbar"]', (b) => b.getAttribute('aria-valuenow') === '0' && b.getAttribute('aria-label') === 'Regents ready'));
      // the rocket (part 2, section 7): a picture with words, the journey map, and a next upgrade always in view
      const rkOf = () => page.evaluate(() => ({ svg: (document.querySelector('#tree-hud .rocket') || {}).getAttribute ? document.querySelector('#tree-hud .rocket').getAttribute('aria-label') : null,
        map: (document.querySelector('#tree-hud .rocket-map') || {}).getAttribute ? document.querySelector('#tree-hud .rocket-map').getAttribute('aria-label') : null,
        next: (document.getElementById('hud-rocket-next') || {}).textContent, part: (document.getElementById('hud-rocket-part') || {}).textContent,
        parts: document.querySelectorAll('#tree-hud .rocket .rocket__part.is-built').length, ups: document.querySelectorAll('#tree-hud .rocket .rocket__up').length,
        mapWords: document.querySelectorAll('#tree-hud .rocket-map text').length, mapStops: document.querySelectorAll('#tree-hud .rocket-map .rocket-map__stop').length }));
      const rk0 = await rkOf();
      ok('rocket: drawn as a picture with its words, the journey map at the launch pad, and the next upgrade and next part in view', rk0.svg === 'Your rocket: 0 of 12 parts built, 0 upgrades, 0 flames on the trail, 0 decorations.' &&
        rk0.map === 'Journey map: at the launch pad, stop 1 of 7.' && /^Next( upgrade)?: /.test(rk0.next) && rk0.part === 'Next part: finish one more skill for the launch pad.' && rk0.parts === 0 && rk0.ups === 0, JSON.stringify(rk0));
      ok('rocket: the journey map has its 7 stops and no tiny words under them (the stop is named in its label)', rk0.mapStops === 7 && rk0.mapWords === 0, JSON.stringify(rk0));
      ok('game: the quest, 6 missions locked (the foundations one is new), 8 tools to earn', (await text(page, '#tree-quest')).includes('Today’s quest (about 10 minutes)') &&
        await page.$$eval('.mission--locked', (x) => x.length) === 6 && await page.$$eval('.tool:not(.is-earned)', (x) => x.length) === 8);
      // next on the path: practice, solve it with no hints
      await page.click('#hud-practice');
      const pid = await page.evaluate(() => document.getElementById('problem-line').textContent);
      // the path's first skill opens a story from the pool now (section 5), so match by the story too
      const prob = PDATA.problems.find((p) => p.story && pid.includes(p.story)) ||
        PDATA.problems.find((p) => p.text && pid.replace(/\s+/g, ' ').includes(p.text.replace(/^(Solve|Simplify|Factor)\s+/, '').trim()));
      // (a one-word classification, the path's first skill while its prerequisite is coming soon, also needs its reason)
      if (prob) await solveOnPage(page, prob);
      const fb = await text(page, '#feedback-body');
      ok('game: a problem solved with no hints: XP and a new streak, said under "You solved it"', !!prob && fb.includes('+10 XP') && fb.includes('Streak started: 1 day.'), (prob ? prob.id : 'no problem') + ' ' + fb.slice(0, 400));
      await page.click('#view-tab-tree');
      ok('game: the bar shows the new XP, the streak and the quest count', (await text(page, '#hud-xp')) === '12' && (await text(page, '#hud-streak')) === '1' && (await text(page, '#tree-quest')).includes('(1 of 2)'),
        [await text(page, '#hud-xp'), await text(page, '#hud-streak'), await text(page, '#tree-quest')].join(' | '));
      const rk1 = await rkOf();
      ok('rocket: one problem solved counts toward the next upgrade (one more problem, the quest or a streak day is next)', /^Next( upgrade)?: (solve 1 more problem|finish today’s quest|1 more streak day)/.test(rk1.next) && rk1.ups === 0, JSON.stringify(rk1));
      // a save code with the starting skills done: the skills over them open, with a short animation
      await page.fill('#save-input', SCODE.encode({ day: dayStr, done: ['found-one-step-equation', 'found-combine-like-terms', 'found-distribute', 'found-distribute-negative', 'expr-mult-monomials'] }));
      await page.click('#save-load');
      // the skills that opened sit in their own regions: each gets the animation the first time its climb is drawn
      let opened = 0;
      for (const u of ['foundations', 'expressions', 'linear-equations', 'number', 'functions']) {
        await treeShow(page, Object.keys(SKILL_UNIT).find((id) => SKILL_UNIT[id] === u));
        opened += await page.$$eval('.tree-node.just-opened', (x) => x.length);
      }
      ok('game: a skill that just opened gets a short animation', opened > 0, String(opened));
      // a save code with the expressions branch done: the mission opens, its tools are earned
      await page.fill('#save-input', exprCode);
      await page.click('#save-load');
      ok('game: loading a tree opens the branch\'s mission, earns its tools, raises Regents ready, builds rocket parts', await page.$('.mission--ready[data-branch="expressions"] .mission__go') !== null &&
        await page.$$eval('.tool.is-earned', (x) => x.map((e) => e.dataset.ability).join()) !== '' && (await page.$eval('.tool[data-ability="factor-finder"]', (e) => e.classList.contains('is-earned'))) &&
        !/Regents ready: 0%/.test(await text(page, '#tree-hud')) && !/Rocket: 0 of 12/.test(await text(page, '#tree-hud')), await text(page, '#tree-hud'));
      const rk2 = await rkOf();
      // (with a body built and no launch yet, the second line points at the first trip instead of the next part)
      ok('rocket: with the expressions branch done, every part is built and the first trip is the next thing to see', rk2.svg.startsWith('Your rocket: 12 of 12 parts built') && rk2.parts === 12 && rk2.part === 'Next trip: solve a mission with no help to reach orbit.', JSON.stringify(rk2));
      await page.click('.mission--ready[data-branch="expressions"] .mission__go');
      ok('game: "Try the launch" opens the boss problem on Practice', (await page.$eval('#custom-problem', (e) => e.value)) === 'Simplify (2x + 3)(x − 4) − (x² − 5x + 2)');
      await page.fill('#line-0', '2x² − 8x + 3x − 12 − x² + 5x − 2');
      await page.click('#btn-add');
      await page.fill('#line-1', 'x² − 14');
      await page.click('#btn-check');
      const launch = await text(page, '#feedback-body');
      ok('game: the boss solved with no hints is a launch, with its XP', launch.includes('Launch! You finished the Expressions and polynomials mission.') && launch.includes('XP'), launch.slice(0, 400));
      await page.click('#view-tab-tree');
      ok('game: the mission is launched and the rocket has a flame', await page.$('.mission--launched[data-branch="expressions"]') !== null && (await text(page, '#hud-rocket')).includes('Launches: 1 of 6') && await page.$('.rocket__flame') !== null);
      const rk3 = await rkOf();
      ok('rocket: a launch moves the journey map one stop on, to orbit, and the next part (a star) is back in view', rk3.map === 'Journey map: at orbit, stop 2 of 7.' && (await text(page, '#hud-rocket')).includes('now at orbit') && rk3.part === 'Next part: finish one more skill for a star on the map.', JSON.stringify(rk3));
      afterLaunch = await page.$eval('#save-code', (e) => e.textContent);
      ok('game: nothing stored', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher')));
      ok('game: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await newPage(browser, { reduced: true });
      await page.click('#view-tab-tree');
      await page.fill('#save-input', afterLaunch);
      await page.click('#save-load');
      ok('game: the save code carries XP, the streak and the launch', Number(await text(page, '#hud-xp')) > 400 && (await text(page, '#hud-streak')) === '1' && await page.$('.mission--launched[data-branch="expressions"]') !== null);
      ok('game, reduced motion: no animation on opened skills or the rocket', await page.evaluate(() =>
        Array.from(document.querySelectorAll('.tree-node.just-opened, .rocket')).every((e) => getComputedStyle(e).animationName === 'none')));
      ok('game (load, reduced motion): no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 390, height: 844 }, scale: 2 });
      await page.click('#view-tab-tree');
      const es = await page.evaluate(() => ({ hud: document.getElementById('tree-hud').textContent, q: document.getElementById('tree-quest').textContent, tools: document.getElementById('tree-tools').textContent, w: document.documentElement.scrollWidth }));
      const allEs = await page.evaluate((W) => Array.from(document.querySelectorAll('.tree-node')).every((b) => {
        const w = W[b.dataset.id]; return w && b.querySelector('.tree-node__name').textContent === w.name && b.getAttribute('aria-label').startsWith(w.name);
      }), ES_SKILLS);
      ok('Spanish (T6): every one of the 141 skills shows its Spanish name, also in its label', allEs);
      ok('Spanish (T6): the next skill on the path and the quest name skills in Spanish', Object.values(ES_SKILLS).some((w) => es.hud.includes(w.name)) && Object.values(ES_SKILLS).some((w) => es.q.includes(w.name)));
      ok('rocket, Spanish on a phone: the picture, the map and the next lines in Spanish', await page.evaluate(() => document.querySelector('#tree-hud .rocket').getAttribute('aria-label').startsWith('Tu cohete: 0 de 12 piezas') &&
        document.querySelector('#tree-hud .rocket-map').getAttribute('aria-label') === 'Mapa del viaje: en la plataforma, parada 1 de 7.' && /^Siguiente/.test(document.getElementById('hud-rocket-next').textContent) && /^Siguiente pieza/.test(document.getElementById('hud-rocket-part').textContent)));
      ok('game, Spanish on a phone: the bar, the quest and the toolbox in Spanish; no sideways scroll', es.hud.includes('Listo para el Regents: 0%') && es.q.includes('Reto de hoy') && es.tools.includes('Pares cero') && es.w <= 390, JSON.stringify(es).slice(0, 300));
      ok('game, Spanish: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ 5. The hidden dev page for the pictures (dist/pictures-dev.html)
  // Each named test expression is typed into the page's labelled box; what the page draws must match the scenes
  // src/pictures.js gives in Node for the same structure, width and state.
  {
    const DEV = require('../src/pictures-dev.js');
    const ENG = require('../src/engine.js');
    const PICS = require('../src/pictures.js');
    const PCFG = require('../src/pictures-config.js');
    const STR = require('../src/strings.js');
    const sayEn = (txt) => PICS.words(txt, (k, p) => ENG.fillMessage(STR.en[k], p));
    const RICH = '5x² − 3x + 2 − (2x² + x − 7)';   // every kind of tile, positive and negative, and parentheses
    const COPIES = '5x − 3(x − 2)';                // a group taken away, in 3 copies: minus tabs and "1 of 3" badges
    const DEV_COUNT = 81;                          // the named matrix (test/pictures.js checks the dev page has the same list)
    const devErrors = [];
    // shapes with a term, counted by term and sign, the way draw() marks them (data-term, data-sign)
    const nodeCounts = (sc) => {
      const c = {};
      sc.shapes.forEach((sh) => {
        if (!sh.termId) return;
        const sign = sh.type === 'jump' ? (sh.by < 0 ? -1 : (sh.by > 0 ? 1 : 0)) : sh.sign;
        const k = sh.termId + '|' + (sign == null ? '' : sign);
        c[k] = (c[k] || 0) + 1;
      });
      return c;
    };
    const sorted = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
    // tile parts below 3:1 against what is behind them: edge vs the page, minus sign vs its patch, stripes vs the tile
    const lowContrast = (colors) => {
      const low = [];
      colors.forEach((c) => {
        if (!(contrast(c.edge, c.bg) >= 3)) low.push(c.kind + ' edge ' + contrast(c.edge, c.bg).toFixed(2));
        if (c.neg && !(contrast(c.minus, c.back) >= 3)) low.push(c.kind + ' minus ' + contrast(c.minus, c.back).toFixed(2));
        if (c.neg && !(contrast(c.hatch, c.face) >= 3)) low.push(c.kind + ' stripes ' + contrast(c.hatch, c.face).toFixed(2));
      });
      return low;
    };
    const kindsSeen = (colors) => new Set(colors.map((c) => c.kind + (c.neg ? '-' : '+'))).size;
    // the pictures the page should show for a structure: [pic, state, like, explore-mode view]. The explore views:
    // the tiles with a zero pair picked (when a kind has a positive and a negative term outside parentheses), and
    // the term groups before sorting and with one kind sorted (when a kind has a term not waiting in parentheses)
    const expected = (T) => {
      const side = T.sides[0], expr = T.kind === 'expr', states = expr && side.groups.length ? ['written', 'opened'] : ['written'], out = [];
      const terms = expr ? Object.fromEntries(side.terms.map((t) => [t.id, t])) : {}, groups = expr ? Object.fromEntries(side.groups.map((g) => [g.id, g])) : {};
      const free = (id) => { const g = groups[terms[id].group]; return !g || (g.factor.n === g.factor.d && !g.divided); };
      const hasPair = expr && side.likes.some((L) => { const loose = L.termIds.map((id) => terms[id]).filter((t) => !t.group && t.value.n); return loose.some((t) => t.value.n < 0) && loose.some((t) => t.value.n > 0); });
      const hasKind = expr && side.likes.some((L) => L.termIds.some(free));
      ['symbols', 'tiles'].forEach((pic) => states.forEach((st) => out.push([pic, st, null, ''])));
      if (hasPair) out.push(['tiles', 'written', null, 'pair']);
      ['shapes', 'termGroups'].forEach((pic) => states.forEach((st) => out.push([pic, st, null, ''])));
      if (expr) out.push(['termGroups', 'written', null, 'unsorted']);
      if (hasKind) out.push(['termGroups', 'written', null, 'part-sorted']);
      if (!expr) out.push(['numberLine', 'written', null, '']);
      else side.likes.forEach((L) => states.forEach((st) => out.push(['numberLine', st, L.like, ''])));
      return out.map((x) => x.join(' ').replace(/ +/g, ' ').trim()).join(', ');
    };

    ok('dev page: not linked from the student or teacher pages, not served by the server, and noindex',
      ['algebra-step-checker.html', 'standalone.html', 'teacher.html'].every((f) => !fs.readFileSync(path.join(ROOT, 'dist', f), 'utf8').includes('pictures-dev')) &&
      !fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8').includes('pictures-dev') && /<meta name="robots" content="noindex/.test(devHtml));

    // Desktop, light: the whole named matrix, typed in with the keyboard
    {
      const { page, ctx, errors } = await devPage(browser, {});
      await tabKey(page);
      ok('dev page: Tab reaches the expression box first', await page.evaluate(() => document.activeElement && document.activeElement.id === 'pd-input'));
      const items = DEV.matrix.flatMap((g) => g.items), missing = [], counts = [], aria = [], refusals = [], marks = [], geometry = [], views = {};
      let pictures = 0, negTiles = 0, posTiles = 0, refusedLines = 0;
      for (const expr of items) {
        await devDraw(page, expr);
        const art = await page.$eval('#pd-out article', (a) => ({ ok: a.dataset.ok === '1', reason: a.dataset.reason || null, refused: (a.querySelector('.pd-refused') || {}).textContent || '' }));
        const figs = await page.evaluate(devFigures), T = ENG.terms(expr);
        geometry.push(...(await page.evaluate(devGeometry)));
        if (!T.ok) {
          refusedLines++;
          if (art.ok || art.reason !== T.reason || figs.length || !art.refused.includes(T.reason) || !art.refused.includes(sayEn(PICS.symbols(T, {}).text))) refusals.push(expr + ': ' + JSON.stringify(art));
          continue;
        }
        const shown = figs.map((f) => [f.pic, f.state, f.like || '', f.variant].join(' ').replace(/ +/g, ' ').trim()).join(', ');
        if (shown !== expected(T)) missing.push(expr + ': shows ' + shown + '; want ' + expected(T));
        // the explore views use the line's own terms: its first zero pair, and the terms of its first kind
        const more = DEV.explore(T);
        for (const f of figs) {
          if (f.variant === 'pair' && JSON.stringify(f.extra) !== JSON.stringify({ pair: more.pair })) missing.push(expr + ': zero pair ' + JSON.stringify(f.extra));
          if (f.variant === 'part-sorted' && JSON.stringify(f.extra) !== JSON.stringify({ sorted: more.kind })) missing.push(expr + ': sorted ' + JSON.stringify(f.extra));
          if (f.variant) views[f.variant] = (views[f.variant] || 0) + (f.ok ? 1 : 0);
        }
        for (const f of figs) {
          const opts = Object.assign({ width: f.width, state: f.state }, f.extra || {});
          if (f.like) opts.like = f.like;
          const sc = PICS[f.pic](T, opts), where = expr + ' ' + f.pic + ' ' + f.state + (f.like ? ' ' + f.like : '') + (f.variant ? ' ' + f.variant : '');
          pictures++;
          if (sc.ok !== f.ok) { counts.push(where + ': drawn on the page ' + f.ok + ', in Node ' + sc.ok); continue; }
          if (!sc.ok) {
            if (sc.reason !== f.reason || f.svgs || !f.why.includes(sayEn(sc.text)) || !f.why.includes(sc.reason)) refusals.push(where + ': ' + f.reason + ' / ' + sc.reason + ' / ' + f.why);
            continue;
          }
          if (sorted(f.counts) !== sorted(nodeCounts(sc))) counts.push(where + ': page ' + sorted(f.counts) + ', Node ' + sorted(nodeCounts(sc)));
          if (f.svgs !== 1 || f.role !== 'img' || !f.label || !f.label.trim() || f.label !== sayEn(sc.text) || f.desc !== f.label || !f.descHidden) aria.push(where + ': ' + JSON.stringify([f.role, f.label, f.desc, f.descHidden]));
          if (!f.negMarked || !f.posClean) marks.push(where);
          negTiles += f.neg; posTiles += f.pos;
        }
      }
      ok('dev page: each of the ' + items.length + ' test expressions, typed into the box, shows its symbols, tiles as written and opened, shapes, term groups and number lines, and the explore views (a zero pair, before sorting, one kind sorted)',
        items.length === DEV_COUNT && !missing.length && pictures > 300 && views.pair > 10 && views.unsorted > 50 && views['part-sorted'] > 50, missing.slice(0, 4).join(' | ') + ' (' + pictures + ' pictures, ' + JSON.stringify(views) + ')');
      ok('dev page: the shapes counted by data-term and data-sign match the Node scenes, picture by picture', !counts.length, counts.slice(0, 4).join(' | '));
      ok('dev page: every picture is an <svg role="img"> whose aria-label is the text description shown under it (that copy is aria-hidden, so it isn\'t heard twice)', !aria.length, aria.slice(0, 4).join(' | '));
      ok('dev page: no text runs past its picture or chip or over other text, nothing is drawn over a number-line label, every arrowhead shows (all ' + DEV_COUNT + ' expressions)',
        !geometry.length, geometry.length + ': ' + geometry.slice(0, 4).join(' | '));
      ok('dev page: a picture or line that isn\'t drawn says why in words, with the same reason code as in Node', !refusals.length && refusedLines === 8, refusals.slice(0, 4).join(' | ') + ' (' + refusedLines + ' refused lines)');
      ok('dev page: negative tiles have a minus sign and stripes, positive tiles neither', !marks.length && negTiles > 50 && posTiles > 50, marks.slice(0, 4).join(' | ') + ' (' + negTiles + ' negative, ' + posTiles + ' positive)');

      // the explore views on a like-terms line: the picked pair is drawn (2 outlined tiles, a line, a 0), the tray
      // chips have no kind (no kind color class, no data-like), one kind sorted, and the shapes picture
      await devDraw(page, '3x + 5 − x + 2');
      const ex = await page.evaluate(() => {
        const fig = (v) => document.querySelector('#pd-out figure[data-variant="' + v + '"]');
        const pair = fig('pair'), tray = fig('unsorted'), part = fig('part-sorted');
        return {
          paired: pair.querySelectorAll('g.tile--paired').length, lines: pair.querySelectorAll('.pic-pair__line').length, zero: (pair.querySelector('.pic-pair__zero') || {}).textContent,
          trayChips: tray.querySelectorAll('g.pic-chip.pic-k-unsorted').length, trayLike: tray.querySelectorAll('g.pic-chip[data-like]').length,
          trayWords: tray.querySelector('svg').getAttribute('aria-label'), partWords: part.querySelector('svg').getAttribute('aria-label'),
          shapes: Array.from(document.querySelectorAll('#pd-out figure[data-pic="shapes"] g.pic-shape')).map((g) => g.getAttribute('data-term')),
          shapeWords: document.querySelector('#pd-out figure[data-pic="shapes"] svg').getAttribute('aria-label')
        };
      });
      ok('dev page: the explore views of "3x + 5 − x + 2": a zero pair drawn with a 0, the tray before sorting lists the terms only (no kind color or data-like), one kind sorted, the shapes picture',
        ex.paired === 2 && ex.lines === 1 && ex.zero === '0' && ex.trayChips === 4 && ex.trayLike === 0 && ex.trayWords === 'Term groups. Not sorted yet: 3 x, 5, negative x, 2.' &&
        ex.partWords === 'Term groups. Not sorted yet: 5, 2. x terms: 3 x, negative x.' && ex.shapes.join(' ') === 't0.0 t0.1 t0.2 t0.3' &&
        ex.shapeWords === 'Shapes with labels. 3 x is a long x bar. 5 is a small number square. negative x is a long x bar. 2 is a small number square.', JSON.stringify(ex));

      // a test-expression button from the keyboard
      await page.focus('.pd-ex[data-expr="3x + 2"]');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('#pd-out article').dataset.expr === '3x + 2');
      ok('dev page: a test-expression button works from the keyboard and shows it is chosen',
        await page.$eval('.pd-ex[data-expr="3x + 2"]', (b) => b.getAttribute('aria-pressed') === 'true') && (await page.$eval('#pd-input', (i) => i.value)) === '3x + 2');

      // light colors (getComputedStyle), then the theme switch
      await devDraw(page, RICH);
      const light = await page.evaluate(devTileColors);
      ok('dev page, light: tile edges, minus signs and stripes clear 3:1 against what is behind them (every kind, both signs)',
        kindsSeen(light) === 6 && !lowContrast(light).length, kindsSeen(light) + ' kinds; ' + lowContrast(light).slice(0, 6).join(', '));
      ok('dev page, light: a negative tile has the same color as a positive one of its kind', ['x2', 'x', '1'].every((k) => new Set(light.filter((c) => c.kind === k).map((c) => c.face)).size === 1));
      await devDraw(page, COPIES);
      const lightFrames = await page.evaluate(devFrameColors);
      ok('dev page, light: frames, the group minus sign and the "1 of 3" badges clear 3:1 (badge text 4.5:1)', lightFrames.length === 3 && !lowFrames(lightFrames).length, lowFrames(lightFrames).join(', '));
      await devDraw(page, RICH);
      await page.screenshot({ path: path.join(SHOTS, 'pictures-dev-light.png'), fullPage: true });
      await page.check('input[name="pd-theme"][value="dark"]');
      const switched = await page.evaluate(devTileColors);
      ok('dev page: the theme switch turns on dark mode, and tile edges, minus signs and stripes still clear 3:1',
        (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark' && kindsSeen(switched) === 6 && contrast(switched[0].bg, 'rgb(0, 0, 0)') < 2 &&
        !lowContrast(switched).length, (switched[0] || {}).bg + ' ' + lowContrast(switched).slice(0, 6).join(', '));
      await devDraw(page, COPIES);
      const switchedFrames = await page.evaluate(devFrameColors);
      ok('dev page, dark switch: frames, the group minus sign and the "1 of 3" badges still clear 3:1 (badge text 4.5:1)', switchedFrames.length === 3 && !lowFrames(switchedFrames).length, lowFrames(switchedFrames).join(', '));
      devErrors.push(...errors.map((e) => 'light: ' + e));
      await ctx.close();
    }

    // Dark (the browser's setting), forced colors, grayscale
    {
      const { page, ctx, errors } = await devPage(browser, { dark: true });
      await devDraw(page, RICH);
      const dark = await page.evaluate(devTileColors);
      ok('dev page, dark: tile edges, minus signs and stripes clear 3:1 against what is behind them (every kind, both signs)',
        kindsSeen(dark) === 6 && !lowContrast(dark).length && contrast((dark[0] || {}).bg, 'rgb(0, 0, 0)') < 2, lowContrast(dark).slice(0, 6).join(', ') + ' bg ' + (dark[0] || {}).bg);
      await page.screenshot({ path: path.join(SHOTS, 'pictures-dev-dark.png'), fullPage: true });
      await devDraw(page, COPIES);
      const darkFrames = await page.evaluate(devFrameColors);
      ok('dev page, dark: frames, the group minus sign and the "1 of 3" badges clear 3:1 (badge text 4.5:1)', darkFrames.length === 3 && !lowFrames(darkFrames).length, lowFrames(darkFrames).join(', '));
      devErrors.push(...errors.map((e) => 'dark: ' + e));
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await devPage(browser, { forced: true });
      await devDraw(page, RICH);
      // Chromium doesn't recolor SVG by itself, so src/pictures.css must map faces to Canvas and marks to CanvasText
      const forced = await page.evaluate(devTileColors), off = [];
      const sys = await page.evaluate(() => {
        const d = document.createElement('div');
        d.style.cssText = 'color: CanvasText; background-color: Canvas';
        document.body.appendChild(d);
        const r = { canvas: getComputedStyle(d).backgroundColor, text: getComputedStyle(d).color, active: matchMedia('(forced-colors: active)').matches };
        d.remove();
        return r;
      });
      forced.forEach((c) => {
        if (c.face !== sys.canvas || c.edge !== sys.text) off.push(c.kind + ' face ' + c.face + ' edge ' + c.edge);
        if (c.neg && (c.hatch !== sys.text || c.minus !== sys.text || c.back !== sys.canvas)) off.push(c.kind + ' marks ' + [c.hatch, c.minus, c.back].join(' '));
      });
      ok('dev page, forced colors: tile faces take the system background and edges, stripes and minus signs the system text color, so they still differ',
        sys.active && contrast(sys.canvas, sys.text) >= 3 && kindsSeen(forced) === 6 && !off.length, JSON.stringify(sys) + ' ' + off.slice(0, 4).join(', '));
      // frames, minus tabs, badges and number-line labels on their patches take system colors too
      await devDraw(page, COPIES);
      const ff = await page.evaluate(devFrameColors), offF = [];
      ff.forEach((c) => {
        if (c.frame !== sys.text || c.tab !== sys.canvas || c.minus !== sys.text || c.badge !== sys.canvas || c.badgeText !== sys.text) offF.push(JSON.stringify(c));
      });
      const nl = await page.evaluate(() => Array.from(document.querySelectorAll('#pd-out .pic-nl__labels')).map((g) => {
        const back = g.querySelector('.pic-nl__tick-back'), label = g.querySelector('.pic-nl__tick-label');
        return { back: back && getComputedStyle(back).fill, label: label && getComputedStyle(label).fill };
      }));
      nl.forEach((c) => { if (c.back !== sys.canvas || c.label !== sys.text) offF.push('number line labels ' + JSON.stringify(c)); });
      ok('dev page, forced colors: frames, the group minus sign, the "1 of 3" badges and the number-line labels on their patches take system colors',
        ff.length === 3 && nl.length > 0 && !offF.length, offF.slice(0, 4).join(', '));
      await page.screenshot({ path: path.join(SHOTS, 'pictures-dev-forced.png'), fullPage: true });
      devErrors.push(...errors.map((e) => 'forced: ' + e));
      await ctx.close();
    }
    {
      const { page, ctx, errors } = await devPage(browser, {});
      await devDraw(page, RICH);
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'achromatopsia' });
      await page.screenshot({ path: path.join(SHOTS, 'pictures-dev-gray.png'), fullPage: true });
      devErrors.push(...errors.map((e) => 'gray: ' + e));
      await ctx.close();
    }

    // Phone: no sideways scrolling, even with the whole list; tiles keep their size
    {
      const { page, ctx, errors } = await devPage(browser, { viewport: { width: 390, height: 844 }, scale: 2 });
      await page.screenshot({ path: path.join(SHOTS, 'pictures-dev-phone.png'), fullPage: true });
      await page.click('#pd-all');
      await page.waitForFunction((n) => document.querySelectorAll('#pd-out article[data-done="1"]').length === n, DEV_COUNT);
      const r = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        wide: Array.from(document.querySelectorAll('#pd-out svg')).filter((s) => s.getBoundingClientRect().right > window.innerWidth + 0.5).length,
        unit: Math.min.apply(null, Array.from(document.querySelectorAll('#pd-out .tile--1 .tile__face')).map((e) => e.getBoundingClientRect().width)),
        figWidth: Math.max.apply(null, Array.from(document.querySelectorAll('#pd-out figure')).map((f) => Number(f.dataset.width)))
      }));
      ok('dev page, phone: no horizontal scroll with all ' + DEV_COUNT + ' expressions, every picture inside the screen', !r.overflow && r.wide === 0, JSON.stringify(r));
      const geoPhone = await page.evaluate(devGeometry);
      ok('dev page, phone: with all ' + DEV_COUNT + ' expressions, no text runs past its picture or chip or over other text, nothing is drawn over a number-line label, every arrowhead shows',
        !geoPhone.length, geoPhone.length + ': ' + geoPhone.slice(0, 4).join(' | '));
      ok('dev page, phone: unit tiles stay at the configured size (not scaled down)', r.unit >= PCFG.tiles.unit - 0.01 && r.figWidth <= 330, JSON.stringify(r));
      devErrors.push(...errors.map((e) => 'phone: ' + e));
      await ctx.close();
    }

    // Spanish picture labels (?lang=es); the page's own words stay English
    {
      const { page, ctx, errors } = await devPage(browser, { query: '?lang=es' });
      const labels = () => {
        const attr = (sel, name) => { const e = document.querySelector(sel); return (e && e.getAttribute(name)) || ''; };
        return {
          tiles: attr('figure[data-pic="tiles"] svg', 'aria-label'), lang: attr('figure[data-pic="tiles"] svg', 'lang'),
          bins: Array.from(document.querySelectorAll('figure[data-pic="termGroups"] svg text')).map((e) => e.textContent).join(' | '),
          line: attr('figure[data-pic="numberLine"][data-ok="1"] svg', 'aria-label'),
          h1: document.querySelector('h1').textContent, radio: (document.querySelector('input[name="pd-lang"]:checked') || {}).value
        };
      };
      const es = await page.evaluate(labels);
      ok('dev page, ?lang=es: picture labels and descriptions in Spanish, page in English', es.tiles.startsWith('Fichas de álgebra') && es.bins.includes('Términos con x') &&
        /recta numérica/.test(es.line) && es.lang === 'es' && es.h1 === 'Pictures for like terms' && es.radio === 'es', JSON.stringify(es));
      await page.focus('input[name="pd-lang"][value="en"]');
      await page.keyboard.press('Space');
      await page.waitForFunction(() => /^Algebra tiles/.test((document.querySelector('figure[data-pic="tiles"] svg') || { getAttribute: () => '' }).getAttribute('aria-label') || '')).catch(() => {});
      const en = await page.evaluate(labels);
      ok('dev page: the labels switch back to English from the keyboard', en.tiles.startsWith('Algebra tiles') && en.bins.includes('x terms') && en.lang === 'en' && en.radio === 'en', JSON.stringify(en));
      // x − −3 has no parentheses: the words ask to work out the two signs, in Spanish too, and the caption says so
      await page.focus('input[name="pd-lang"][value="es"]');
      await page.keyboard.press('Space');
      await page.waitForFunction(() => /^Fichas/.test((document.querySelector('figure[data-pic="tiles"] svg') || { getAttribute: () => '' }).getAttribute('aria-label') || ''));
      await devDraw(page, 'x − −3');
      const flip = await page.evaluate(() => {
        const f = document.querySelector('figure[data-pic="numberLine"][data-state="written"][data-like="1"]');
        return { why: f ? f.querySelector('.pd-why').textContent : '', cap: (document.querySelector('figure[data-pic="tiles"][data-state="opened"] figcaption') || {}).textContent || '',
          words: Array.from(document.querySelectorAll('#pd-out svg')).map((s) => s.getAttribute('aria-label')).concat(Array.from(document.querySelectorAll('#pd-out .pd-why span[lang]')).map((s) => s.textContent)).join(' ') };
      });
      ok('dev page, ?lang=es: "x − −3" asks to work out the two signs, never to open parentheses',
        flip.why.includes('Primero resuelve los dos signos.') && flip.why.includes('closed-flip') && !/paréntesis/.test(flip.words) && flip.cap === 'Signs worked out', JSON.stringify(flip));
      devErrors.push(...errors.map((e) => 'es: ' + e));
      await ctx.close();
    }
    ok('dev page: no page errors', devErrors.length === 0, devErrors.join(' | '));

    // The student page carries the pictures and the explore flow (V2), and draws nothing until the student asks
    {
      const { page, ctx, errors } = await newPage(browser, {});
      // (the named slip's own picture may show in the coach box right away; the explore pictures wait for the button)
      ok('student page: the pictures code is on the page (one file plus math.js), and no explore picture is drawn until "Explore with pictures" is pressed', await page.evaluate(() =>
        document.querySelectorAll('g.tile, [data-slot], #pd-out, .explore-frame').length === 0 && typeof window.StepCheckPictures === 'object' && typeof window.StepCheckExplore === 'object' &&
        typeof window.StepCheckPicturesConfig === 'object' && typeof window.StepCheck.terms === 'function' && document.getElementById('explore').hidden &&
        Array.from(document.scripts).filter((s) => s.src).map((s) => s.src).join() === 'https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js'));
      ok('student page: no page errors next to the dev page checks', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ Part 2, item 1: the teacher hand-off card by tree node
  // "Show your teacher" in the session summary once a problem is finished, the card (English, a region, keyboard, focus
  // to its heading and back), one row per node touched with "came up", flags and a move, the same card and the node
  // marker in the tutor view, no student input in its text, nothing stored or sent, Spanish button, 390 px.
  {
    const PDATA = require('../src/problems.js');
    const prob = (id) => PDATA.problems.find((p) => p.id === id);
    const NAME = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]$/, '');
    async function typeLines(page, lines) {
      for (let i = 0; i < lines.length; i++) {
        if (i > 0) await page.click('#btn-add');
        await page.fill('#line-' + i, lines[i]);
      }
      await page.click('#btn-check');
    }
    const fixLines = async (page, p) => { for (let i = 0; i < Math.max(p.sample.length, p.solution.length); i++) { if (i >= p.sample.length) await page.click('#btn-add'); await page.fill('#line-' + i, p.solution[i] || ''); } await page.click('#btn-check'); };
    const cardInfo = (page, sel) => page.evaluate((s) => {
      const c = document.querySelector(s);
      if (!c) return null;
      return { role: c.getAttribute('role'), lang: c.getAttribute('lang'), aria: c.getAttribute('aria-label'), text: c.textContent, rows: Array.from(c.querySelectorAll('.ho-rows li')).map((li) => ({ skill: li.dataset.skill, flags: li.dataset.flags, text: li.textContent })),
        focusTitle: document.activeElement === c.querySelector('.ho-card__title'), close: !!c.querySelector('#ho-close') };
    }, sel);
    {
      const { page, ctx, errors } = await newPage(browser, {});
      const sent = [];
      page.on('request', (r) => { if (!/artifact\.test|fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push(r.method() + ' ' + r.url()); });
      ok('hand-off: no button before a problem is finished (the opening sample is not finished)', !(await page.$('#ho-show')) && !(await page.$('.ho-card')));
      // a bank problem solved alone
      await page.click('#btn-clear');
      await typeLines(page, prob('lin-1').solution);
      const btn = await page.evaluate(() => { const b = document.getElementById('ho-show'); return b ? { text: b.textContent, expanded: b.getAttribute('aria-expanded'), inSession: !!b.closest('#session'), tag: b.tagName } : null; });
      ok('hand-off: a finished problem shows "Show your teacher" in the session summary, a real button, closed', btn && btn.text === 'Show your teacher' && btn.expanded === 'false' && btn.inSession && btn.tag === 'BUTTON', JSON.stringify(btn));
      ok('hand-off: the card waits behind the button', !(await page.$('#ho-card')));
      // open by keyboard: focus moves to the card's heading
      await page.focus('#ho-show');
      await page.keyboard.press('Enter');
      let c = await cardInfo(page, '#ho-card');
      ok('hand-off: Enter opens the card right there: an English region "For your teacher" with a Close button, focus on its heading', c && c.role === 'region' && c.lang === 'en' && c.aria === 'For your teacher' && c.close && c.focusTitle &&
        await page.evaluate(() => document.getElementById('ho-show').getAttribute('aria-expanded') === 'true' && document.getElementById('ho-card').closest('#session') !== null), JSON.stringify(c).slice(0, 400));
      ok('hand-off: "Finished alone: 1. With help: 0." and one row for the node, "alone 1, with help 0", no hints, the default move, nothing to recheck yet', c && c.text.includes('Finished alone: 1. With help: 0.') && c.rows.length === 1 &&
        c.rows[0].skill === 'lin-distribute' && c.rows[0].text.includes(NAME('lin-distribute')) && c.rows[0].text.includes('alone 1, with help 0') && c.rows[0].text.includes('no hints asked') &&
        c.rows[0].text.includes('try: watch one problem start to finish') && c.rows[0].flags === '' && c.text.includes('Recheck on paper another day: none yet.'), JSON.stringify(c).slice(0, 600));
      // close by keyboard: focus back on the button
      await page.focus('#ho-close');
      await page.keyboard.press('Enter');
      ok('hand-off: Close puts the card away and focus back on the button', !(await page.$('#ho-card')) && await page.evaluate(() => document.activeElement.id === 'ho-show' && document.getElementById('ho-show').getAttribute('aria-expanded') === 'false'));
      // a distinctive typed problem with a flagged line: its text never reaches the card
      await customProblem(page, 'Solve 7x + 1234 = 9999');
      await typeLines(page, ['7x = 8700']);
      // a flagged line fixed alone on lin-2: "came up" on the node worked, a foundation slip on a linear node (prerequisite gap)
      await page.click('#tab-linear');
      await page.click('.problem-btn[data-id="lin-2"]');
      await typeLines(page, prob('lin-2').sample);
      await fixLines(page, prob('lin-2'));
      await page.click('#ho-show');
      c = await cardInfo(page, '#ho-card');
      const r2 = c && c.rows.find((r) => r.skill === 'lin-vars-both-sides');
      ok('hand-off: a flagged line fixed alone: the node worked lists "came up: <label> (1; fixed alone 1)", the prerequisite-gap flag and its move', !!r2 && r2.text.includes('alone 1, with help 0') &&
        r2.text.includes('came up: ' + PDATA.mistakeById('move-term-sign').label + ' (1; fixed alone 1)') && r2.flags === 'prerequisite-gap' && r2.text.includes('flag: a prerequisite gap (a foundation skill)') &&
        r2.text.includes('try: a 2-minute warm-up on the foundation skill, then back to this one'), JSON.stringify(r2));
      ok('hand-off: flagged nodes come first; "Finished alone: 2."', c && c.rows.every((r, i) => !r.flags || c.rows.slice(0, i).every((q) => !!q.flags)) && c.rows[0].flags !== '' && c.text.includes('Finished alone: 2. With help: 0.'), JSON.stringify(c && c.rows.map((r) => r.skill + ':' + r.flags)));
      ok('hand-off: the card has none of the typed problem or work, no dates and no student lines', c && !/1234|9999|8700|8765|\d{4}-\d{2}-\d{2}|[=]/.test(c.text) && !c.text.includes('2x − 7'), c && c.text.slice(0, 400));
      // the row's button opens the node on the tree (reuses the tree's own pick)
      await page.click('#ho-card-details > summary');   // the rows sit under "Details" on the short card
      await page.click('#ho-card .ho-go');
      ok('hand-off: a row\'s button opens the tree tab with that node selected and its panel focused', await page.evaluate(() => {
        const b = document.querySelector('.tree-node[data-id="lin-vars-both-sides"]');
        return !document.getElementById('view-tree').hidden && b.getAttribute('aria-current') === 'true' && document.activeElement.id === 'te-panel-title' && document.getElementById('tree-details').querySelector('h3').textContent.length > 0;
      }));
      // rapid hints on lin-3: four rungs within seconds, three of them less than 5 s after the one before; the same slip three times across
      // lin-3 and two typed problems: the same-mistake flag and the student's one message
      await page.click('#view-tab-practice');
      await page.click('#tab-linear');
      await page.click('.problem-btn[data-id="lin-3"]');
      await typeLines(page, prob('lin-3').sample);
      await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
      await page.click('[data-fk="still-stuck"]');
      await page.click('[data-fk="show-example"]');
      await page.click('[data-fk="guide-step"]');
      await page.waitForSelector('[data-fk="hint-4"]');
      ok('hand-off: no student message before the same slip came up three times', !(await page.$('#session .ho-flag')));
      await customProblem(page, 'Solve −3(x − 5) = 9');
      await typeLines(page, ['−3x − 15 = 9']);
      await customProblem(page, 'Solve −4(x − 2) = 12');
      await typeLines(page, ['−4x − 8 = 12']);
      const msg = await page.evaluate(() => { const m = document.querySelector('#session .ho-flag'); return m ? { text: m.textContent, lang: m.closest('[lang]').getAttribute('lang') } : null; });
      ok('hand-off: the same slip three times on one node: the student\'s message (the count from the config, no promise of real objects), in the page\'s language, under the summary', msg && msg.text === 'The same kind of step has been hard 3 times now. Your teacher can show it another way, so it’s a good time to ask.' && msg.lang === 'en', JSON.stringify(msg));
      // (the card opened before the tab switch is still open: it survives tab switches within the visit)
      ok('hand-off: the open card survives the tab switch', !!(await page.$('#ho-card')));
      if (!(await page.$('#ho-card'))) await page.click('#ho-show');
      c = await cardInfo(page, '#ho-card');
      const r3 = c && c.rows.find((r) => r.skill === 'lin-distribute');
      ok('hand-off: lin-distribute: the slip three times, deepest hint 4 of 5, flags same-mistake, rapid-hints and the gap, the mistake\'s own move first', !!r3 &&
        r3.text.includes('came up: ' + PDATA.mistakeById('distribute-negative').label + ' (3; fixed alone 0)') && r3.text.includes('deepest hint 4 of 5') && r3.flags === 'same-mistake rapid-hints prerequisite-gap' &&
        r3.text.includes('flag: the same mistake 3 times, rapid hint clicks, a prerequisite gap (a foundation skill)') && r3.text.includes('try: draw the area model together, then watch one problem'), JSON.stringify(r3));
      // (review fix c) the slip's home skill, never worked on, gets no row of its own; the row worked on prints its flagged lines
      ok('hand-off: no row for the slip\'s home skill (found-distribute-negative, reached only by a stumble); the row worked on says "lines flagged n"', c && !c.rows.some((r) => r.skill === 'found-distribute-negative') &&
        /lines flagged [1-9]\d*/.test(r3 ? r3.text : '') && c.rows.every((r) => !/alone 0, with help 0; no hints asked/.test(r.text) || /lines flagged|came up/.test(r.text)), JSON.stringify(c && c.rows.map((r) => r.skill + ': ' + r.text.slice(0, 120))));
      await page.click('#ho-close');
      // the tutor view: the same card and the node marker
      await page.click('#view-tab-tree');
      await page.check('#tree-tutor');
      const tut = await cardInfo(page, '#tree-tutor-summary #ho-card-tutor');
      ok('tutor view: the same card in the summary (no Close there), with the same rows', tut && tut.role === 'region' && tut.lang === 'en' && !tut.close && tut.text.includes('Finished alone: 2. With help: 0.') &&
        JSON.stringify(tut.rows) === JSON.stringify(c.rows), JSON.stringify(tut && tut.rows).slice(0, 400));
      const meta = await page.$eval('.tree-node[data-id="lin-distribute"] .tree-node__meta', (m) => m.textContent);
      ok('tutor view: the node carries a ⚑ marker with the flag words', meta.includes('⚑ the same mistake 3 times, rapid hint clicks, a prerequisite gap (a foundation skill)'), meta);
      ok('tutor view: a node with no flag has no marker', !(await page.$eval('.tree-node[data-id="lin-vars-both-sides"] .tree-node__meta', (m) => m.textContent)).includes('⚑') ||
        (await page.$eval('.tree-node[data-id="lin-vars-both-sides"] .tree-node__meta', (m) => m.textContent)).includes('prerequisite gap'));
      await treeShow(page, 'lin-distribute');
      await treeOpen(page, 'lin-distribute');
      const det = await text(page, '#tree-details');
      ok('tutor view: the details add "Flags" and "Try" rows', det.includes('Flags') && det.includes('the same mistake 3 times') && det.includes('Try') && det.includes('draw the area model together'), det.slice(-400));
      await page.uncheck('#tree-tutor');
      ok('tutor view: off, the card leaves the tree tab', !(await page.$('#ho-card-tutor')));
      // (the "did it click" row's new later-day words are checked where that table shows, in the practice-path block above)
      ok('hand-off: nothing sent anywhere, nothing in browser storage but the teacher toggle', sent.length === 0 &&
        await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0), sent.join(' | '));
      ok('hand-off: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // Spanish, on a 390 px phone: the student's button in Spanish, the card still English, no sideways scroll
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 390, height: 844 }, scale: 2 });
      await page.click('#btn-clear');
      await typeLines(page, prob('lin-1').solution);
      ok('hand-off, es: the button reads "Muéstraselo a tu maestro"', (await text(page, '#ho-show')) === 'Muéstraselo a tu maestro');
      await page.click('#ho-show');
      const c = await cardInfo(page, '#ho-card');
      await page.click('#ho-card-details > summary');   // the rows sit under "Details" on the short card: open it to measure them
      const fit = await page.evaluate(() => ({ pageW: document.documentElement.scrollWidth, winW: window.innerWidth, right: document.getElementById('ho-card').getBoundingClientRect().right, rowRight: Math.max(...Array.from(document.querySelectorAll('#ho-card .ho-rows li *')).map((e) => e.getBoundingClientRect().right)) }));
      ok('hand-off, es: the card itself stays English (lang="en") with the same words', c && c.lang === 'en' && c.text.includes('Finished alone: 1. With help: 0.') && c.text.includes('Recheck on paper another day'), JSON.stringify(c).slice(0, 300));
      ok('hand-off, es, 390 px: no sideways page scroll, the card and its rows fit', fit.pageW <= fit.winW && fit.right <= fit.winW && fit.rowRight <= fit.winW, JSON.stringify(fit));
      await page.screenshot({ path: path.join(SHOTS, 'handoff-es-phone.png'), fullPage: false });
      ok('hand-off, es: nothing stored but the teacher toggle, no page errors', (await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0)) && errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ P2-1, review fixes: a code never pads the recheck list; an open card follows the tree tab;
  // rapid hints measured from the moment the hint landed (a slow AI coach on a fake clock)
  {
    const PDATA = require('../src/problems.js');
    const SCODE = require('../src/savecode.js');
    const DITEMS = require('../data/diagnostic-items.json');
    const ENG = require('../src/engine.js');
    const finalOf = (pid) => { const m = /^item:.*:(\d+)$/.exec(pid); if (m) return DITEMS.items[Number(m[1])].answer; const p = PDATA.problems.find((x) => x.id === pid); const A = ENG.analyzeProblem(p.text); return A.kind === 'system' ? A.answerText : p.solution[p.solution.length - 1]; };
    const NAME = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]$/, '');
    const recheckOf = (page, sel) => page.evaluate((x) => { const e = document.querySelector(x + ' .ho-recheck'); return e ? e.textContent : null; }, sel);
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await page.click('#btn-clear');
      const sol = PDATA.problems.find((p) => p.id === 'lin-1').solution;
      for (let i = 0; i < sol.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, sol[i]); }
      await page.click('#btn-check');
      await page.click('#ho-show');
      ok('hand-off fixes: the card is open, nothing to recheck yet', (await recheckOf(page, '#ho-card')) === 'Recheck on paper another day: none yet.');
      // (a) a save code made today, holding two skills finished earlier this week: done on the tree, never on the recheck list
      await page.click('#view-tab-tree');
      const d = new Date(), dayStr = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      await page.fill('#save-input', SCODE.encode({ day: dayStr, done: ['found-integer-add-sub', 'found-integer-mult-div'], fresh: { 'found-integer-add-sub': dayStr, 'found-integer-mult-div': dayStr } }));
      await page.click('#save-load');
      ok('hand-off fixes (a): the code\'s skills are done on the tree', (await treeStatus(page, 'found-integer-add-sub')) === 'done');
      await page.check('#tree-tutor');
      ok('hand-off fixes (a): the tutor card does not list skills loaded from a code made today', (await recheckOf(page, '#ho-card-tutor')) === 'Recheck on paper another day: none yet.', await recheckOf(page, '#ho-card-tutor'));
      await page.click('#view-tab-practice');
      ok('hand-off fixes (a, b): the open session card agrees after the code load', (await recheckOf(page, '#ho-card')) === 'Recheck on paper another day: none yet.', await recheckOf(page, '#ho-card'));
      // (b) the check-up marks skills done from the tree tab: the open session card follows, and matches the tutor card
      await page.click('#view-tab-tree');
      await page.click('#diag-start');
      let n = 0;
      while (await page.$('#diag-answer') && n < 20) {
        const pid = await page.$eval('#diag-problem', (e) => e.dataset.problem);
        await page.fill('#diag-answer', finalOf(pid));
        await page.press('#diag-answer', 'Enter');
        n++;
      }
      const tutorLine = await recheckOf(page, '#ho-card-tutor');
      await page.click('#view-tab-practice');
      const sessionLine = await recheckOf(page, '#ho-card');
      ok('hand-off fixes (b): after the check-up the open session card lists the skills it marked done, the same as the tutor card', !!sessionLine && sessionLine !== 'Recheck on paper another day: none yet.' && sessionLine === tutorLine &&
        !sessionLine.includes(NAME('found-integer-add-sub')) && !sessionLine.includes(NAME('found-integer-mult-div')), sessionLine + ' | ' + tutorLine);
      const cards = await page.evaluate(() => [document.getElementById('ho-card'), document.getElementById('ho-card-tutor')].map((c) => c ? Array.from(c.querySelectorAll('.ho-rows li')).map((li) => li.textContent).join('|') + c.querySelector('.ho-totals').textContent : null));
      ok('hand-off fixes (b): the session card and the tutor card agree row for row', cards[0] !== null && (cards[1] === null || cards[0] === cards[1]), JSON.stringify(cards).slice(0, 300));
      ok('hand-off fixes: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // (d) the rapid-hints interval starts when the hint is on screen: a coach that takes 6 s per hint and a student who asks
    // for the next one the moment it lands is "rapid"; the same student waiting 5.5 s after each one lands is not
    for (const waitAfter of [0, 5500]) {
      const { page, ctx, errors } = await newPage(browser, { mock: true, clock: true });
      await page.clock.runFor(1000);
      await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
      await page.evaluate(() => { window.__aiDelay = 6000; });
      await page.click('#tab-linear');
      await page.click('.problem-btn[data-id="lin-3"]');
      const sample = PDATA.problems.find((p) => p.id === 'lin-3').sample;
      for (let i = 0; i < sample.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, sample[i]); }
      await page.click('#btn-check');
      const ask = async (sel, landed, wait) => {
        await page.click(sel);
        await page.clock.runFor(wait);
        await page.waitForSelector(landed);
        if (waitAfter) await page.clock.runFor(waitAfter);
      };
      await ask('[data-fk="pm-hint"], [data-fk="look-hint"]', '[data-fk="hint-1"]', 6500);
      await ask('[data-fk="still-stuck"]', '[data-fk="hint-2"]', 6500);
      await ask('[data-fk="show-example"]', '[data-fk="hint-3"]', 13000);
      await ask('[data-fk="guide-step"]', '[data-fk="hint-4"]', 100);
      await page.click('#view-tab-tree');
      await page.check('#tree-tutor');
      const row = await page.evaluate(() => { const li = document.querySelector('#ho-card-tutor .ho-rows li[data-skill="lin-distribute"]'); return li ? { flags: li.dataset.flags, text: li.textContent } : null; });
      if (!waitAfter) ok('hand-off fixes (d): a slow coach (6 s a hint) and a student who asks the moment each hint lands: rapid-hints', !!row && row.flags.split(' ').includes('rapid-hints') && row.text.includes('deepest hint 4 of 5'), JSON.stringify(row));
      else ok('hand-off fixes (d): the same student waiting 5.5 s after each hint lands: no rapid-hints flag', !!row && !row.flags.split(' ').includes('rapid-hints') && row.text.includes('deepest hint 4 of 5'), JSON.stringify(row));
      ok('hand-off fixes (d): no page errors (' + waitAfter + ' ms)', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ P2-2. "Which move comes first?" (Algebra 1 plan, part 2, item 2)
  // The topic tab is locked at the start and shows the rule; one solve of lin-combine-first and one of lin-vars-both-sides
  // open it; the sort by keyboard only (feedback words, the ✓/○ status beside each equation, the reason); mixed practice
  // with the move picked before line 1 by keyboard, the sheet closed until then, the solve counted clean on the tree; the
  // box on the lin-distribute node; Spanish; 320 px with no sideways scroll; forced colors; nothing stored or sent.
  {
    const PDATA = require('../src/problems.js');
    const WDATA = require('../data/which-move.json');
    const NAME = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]$/, '');
    const solOf = (id) => PDATA.problems.find((p) => p.id === id).solution;
    async function typeLines(page, lines) {
      for (let i = 0; i < lines.length; i++) {
        if (i > 0) await page.click('#btn-add');
        await page.fill('#line-' + i, lines[i]);
      }
      await page.click('#btn-check');
    }
    // the two solves that open the section
    async function unlockWhich(page) {
      await page.click('#tab-linear');
      await page.click('.problem-btn[data-id="lin-9"]');
      await typeLines(page, solOf('lin-9'));
      await page.click('.problem-btn[data-id="lin-2"]');
      await typeLines(page, solOf('lin-2'));
    }
    // the bank problem on the sheet (a mixed problem is one of the bank's, never a line of work)
    const onSheet = async (page) => { const txt = (await text(page, '#problem-line')).replace(/\s/g, ''); return PDATA.problems.find((p) => p.text && p.text.replace(/\s/g, '') === txt) || null; };
    const RULE = 'Solve one problem of ' + NAME('lin-combine-first') + ' and one of ' + NAME('lin-vars-both-sides') + ', or finish both skills, and this opens.';
    {
      const { page, ctx, errors } = await newPage(browser, {});
      const sent = [];
      page.on('request', (r) => { if (!/artifact\.test|fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push(r.method() + ' ' + r.url()); });
      ok('which: the topic tab is on the Practice tab', await page.$eval('#tab-which', (b) => b.textContent === 'Which move comes first?' && b.getAttribute('role') === 'tab'));
      await page.click('#tab-which');
      const locked = await page.evaluate(() => ({ text: document.querySelector('#which-locked p').textContent, links: Array.from(document.querySelectorAll('#which-locked .tree-go')).map((b) => b.textContent.trim()),
        work: document.getElementById('work').hidden, fb: document.getElementById('feedback').hidden, items: document.querySelectorAll('.which-item').length, picker: document.getElementById('which-pick').hidden }));
      ok('which, locked: the rule in words with links to the two skills, no sheet, no items', locked.text === RULE && locked.links.length === 2 && locked.links[0].includes(NAME('lin-combine-first')) && locked.links[1].includes(NAME('lin-vars-both-sides')) &&
        locked.work && locked.fb && locked.items === 0 && locked.picker, JSON.stringify(locked));
      // the tree node's box shows the rule while locked
      await page.click('#view-tab-tree');
      await treeShow(page, 'lin-distribute');
      await treeOpen(page, 'lin-distribute');
      const tb0 = await page.evaluate(() => { const b = document.querySelector('#tree-details .tree-which'); return b ? { st: b.getAttribute('data-which'), text: b.querySelector('p').textContent, btn: !!b.querySelector('button') } : null; });
      ok('which, locked: the lin-distribute node shows the rule instead of the way in', tb0 && tb0.st === 'locked' && tb0.text === RULE && !tb0.btn, JSON.stringify(tb0));
      await treeShow(page, 'found-integer-add-sub');
      await treeOpen(page, 'found-integer-add-sub');
      ok('which: a node outside the three has no box', await page.evaluate(() => !document.querySelector('#tree-details .tree-which')));
      await page.click('#view-tab-practice');
      // one solve of each: the tab opens
      await unlockWhich(page);
      await page.click('#tab-which');
      const open = await page.evaluate(() => ({ intro: (document.querySelector('.which-intro') || {}).textContent, items: document.querySelectorAll('.which-item').length,
        legends: Array.from(document.querySelectorAll('.which-item legend')).map((l) => l.textContent.replace(/\s+/g, ' ').trim()), radios: document.querySelectorAll('.which-item input[type="radio"]').length,
        labels: Array.from(document.querySelectorAll('#wm-item-S1 .which-choice span')).map((s) => s.textContent), st: Array.from(document.querySelectorAll('.which-item__st')).map((s) => s.textContent),
        ready: !!document.getElementById('which-ready'), work: document.getElementById('work').hidden }));
      ok('which, open: the intro, ten equations as legends, three labelled radios each, "no pick yet" beside each, no sheet yet',
        open.intro === 'Before you solve, pick the first move for each equation. You can change your pick after you see the reason.' && open.items === 10 && open.radios === 30 &&
        open.legends[0] === 'Equation 1: Solve 3x + 5x + 4 = 20○no pick yet' && open.legends[9].startsWith('Equation 10: Solve 2x + 6 + 4x = 30') &&
        open.labels.join('|') === 'Distribute first|Combine like terms first, on one side|Same thing to both sides first' && open.st.every((s) => s === '○no pick yet') && !open.ready && open.work, JSON.stringify(open));
      // the sort by keyboard only: Tab to the first equation's radios, the arrow keys pick a bin
      await page.focus('#tab-which');
      ok('which, keyboard: Tab reaches the first equation\'s first radio', await tabUntil(page, () => document.activeElement.id === 'wm-S1-distribute'));
      await page.keyboard.press('ArrowRight');   // combine: the recommended move for S1
      await page.waitForSelector('#wm-fb-S1');
      const s1 = await page.evaluate(() => ({ focus: document.activeElement.id, checked: document.querySelector('#wm-item-S1 input:checked').value, fb: document.getElementById('wm-fb-S1').textContent,
        st: document.querySelector('#wm-item-S1 .which-item__st').textContent, verdict: document.getElementById('wm-item-S1').getAttribute('data-verdict'), q: document.getElementById('wm-rq-S1').textContent, status: document.getElementById('path-status').textContent.trim() }));
      ok('which, S1 combine by arrow key: focus stays, "Your pick works…", ✓ works, the reason question', s1.focus === 'wm-S1-combine' && s1.checked === 'combine' && s1.fb === 'Your pick works, and it leaves the fewest terms to carry.' &&
        s1.st === '✓works' && s1.verdict === 'recommended' && s1.q === 'Does this move only rewrite one side, or does it take something new off both sides?' && s1.status === s1.fb, JSON.stringify(s1));
      ok('which, keyboard: Tab reaches the reason', await tabUntil(page, () => document.activeElement.id === 'wmr-S1-rewrite'));
      await page.keyboard.press('Space');
      await page.waitForSelector('#wm-rfb-S1');
      ok('which, S1 reason "rewrites one side": yes', (await text(page, '#wm-rfb-S1')) === 'Yes, that is just what this move does.' && await page.evaluate(() => document.activeElement.id === 'wmr-S1-rewrite'));
      // a pick can change: S1 to both sides (allowed, not the fewest terms); the reason is asked again
      await page.focus('#wm-S1-combine');
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.getElementById('wm-item-S1').getAttribute('data-verdict') === 'legal');
      const s1b = await page.evaluate(() => ({ fb: document.getElementById('wm-fb-S1').textContent, st: document.querySelector('#wm-item-S1 .which-item__st').textContent, rfb: !!document.getElementById('wm-rfb-S1') }));
      ok('which, S1 changed to both sides: allowed, with the nudge, still ✓, the reason asked again', s1b.fb === 'That move is allowed, and it is not the one with the fewest terms. Look for two terms of the same kind on one side.' && s1b.st === '✓works' && !s1b.rfb, JSON.stringify(s1b));
      // S2 picked as combine: not a first move here, ○
      await page.focus('#wm-S2-distribute');
      await page.keyboard.press('ArrowRight');
      await page.waitForSelector('#wm-fb-S2');
      const s2 = await page.evaluate(() => ({ fb: document.getElementById('wm-fb-S2').textContent, st: document.querySelector('#wm-item-S2 .which-item__st').textContent, cls: document.getElementById('wm-fb-S2').className }));
      ok('which, S2 combine: "no two terms of the same kind…", ○ not a first move here', s2.fb === 'There are no two terms of the same kind on one side here. Which move changes both sides the same way?' && s2.st === '○not a first move here' && /is-not/.test(s2.cls), JSON.stringify(s2));
      // S3 by both sides (allowed): the nudge names the parentheses; then the rest by the recommended bin, keyboard only
      await page.focus('#wm-S3-distribute');
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
      await page.waitForSelector('#wm-fb-S3');
      ok('which, S3 both sides: allowed, "Look for parentheses you can open."', (await text(page, '#wm-fb-S3')) === 'That move is allowed, and it is not the one with the fewest terms. Look for parentheses you can open.');
      for (const it of WDATA.items.slice(3)) {
        await page.focus('#wm-' + it.id + '-distribute');
        const steps = ['distribute', 'combine', 'both-sides'].indexOf(it.bins.recommended);
        if (steps === 0) await page.keyboard.press('Space');   // the first radio: Space picks it
        for (let k = 0; k < steps; k++) await page.keyboard.press('ArrowRight');
        await page.waitForSelector('#wm-fb-' + it.id);
      }
      const ready = await page.evaluate(() => ({ ready: (document.getElementById('which-ready') || {}).textContent, look: (document.getElementById('which-ready-look') || {}).textContent || null, btn: (document.getElementById('which-mixed') || {}).textContent,
        rec: document.querySelectorAll('.which-item[data-verdict="recommended"]').length, works: document.querySelectorAll('.which-item__st.is-works').length }));
      ok('which, all picked: "Ready: 9 of 10 picks were a first move that works.", at the pass line (no extra line), the Mixed practice button', ready.ready === 'Ready: 9 of 10 picks were a first move that works.' && ready.look === null && ready.btn === 'Mixed practice' && ready.rec === 7 && ready.works === 9, JSON.stringify(ready));
      // below the pass line: one kind line, the button stays
      await page.focus('#wm-S5-both-sides'); await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.getElementById('which-ready-look'));
      ok('which, 8 of 10: the look-again line, the button never blocked', (await text(page, '#which-ready-look')) === 'If you like, take another look at the equations marked “not a first move here” before you go on.' && (await text(page, '#which-ready')) === 'Ready: 8 of 10 picks were a first move that works.' && !!(await page.$('#which-mixed')));
      await page.focus('#wm-S5-combine'); await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => !document.getElementById('which-ready-look'));
      // mixed practice: the sheet with the move picker over it, the lines and buttons disabled until the pick
      await page.focus('#which-mixed');
      await page.keyboard.press('Enter');
      await page.waitForSelector('#which-pick:not([hidden])');
      const mx = await page.evaluate(() => ({ title: document.getElementById('which-mixed-title').textContent, work: document.getElementById('work').hidden, focus: document.activeElement.closest('#which-pick') ? document.activeElement.getAttribute('data-bin') : null,
        btns: Array.from(document.querySelectorAll('#which-pick button')).map((b) => b.textContent), line: document.getElementById('line-0').disabled, check: document.getElementById('btn-check').disabled, next: document.getElementById('btn-next').disabled,
        example: document.getElementById('btn-example').disabled, add: document.getElementById('btn-add').disabled, items: document.querySelectorAll('.which-item').length, sample: document.getElementById('btn-sample').disabled, problem: document.getElementById('problem-line').textContent }));
      const p1 = await onSheet(page);
      ok('which, mixed: "equation 1 of 4", a bank problem on the sheet, the three move buttons with focus on the first, line 1 and every button closed until the pick', mx.title === 'Mixed practice: equation 1 of 4' && !mx.work && mx.focus === 'distribute' &&
        mx.btns.join('|') === 'Distribute first|Combine like terms first, on one side|Same thing to both sides first' && mx.line && mx.check && mx.next && mx.example && mx.add && mx.sample && mx.items === 0 && !!p1 && /^Solve /.test(mx.problem), JSON.stringify(mx) + ' ' + (p1 && p1.id));
      ok('which, mixed: the problem is one of the three skills and not one solved this visit', !!p1 && ['lin-combine-first', 'lin-vars-both-sides', 'lin-distribute'].includes(p1.skills[0]) && p1.id !== 'lin-9' && p1.id !== 'lin-2', p1 && p1.id + ' ' + p1.skills);
      // the pick by keyboard: the second button (combine) by Tab and Enter; the words, then the sheet opens with focus on line 1
      await tabKey(page);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => !document.getElementById('line-0').disabled);
      const pk = await page.evaluate(() => ({ picked: document.getElementById('which-picked').textContent, fb: document.getElementById('which-pick-fb').textContent, verdict: document.getElementById('which-pick-fb').getAttribute('data-verdict'),
        focus: document.activeElement.id, check: document.getElementById('btn-check').disabled, btns: document.querySelectorAll('#which-pick button').length, hint: document.querySelectorAll('.coach, .hint').length }));
      const WM = require('../src/which.js');
      const legal = WM.legalMoves(p1.text), rec = WM.recommendedMove(p1.text), expect = !legal.includes('combine') ? 'none' : rec === 'combine' ? 'recommended' : 'legal';
      ok('which, mixed: "Your pick: Combine…", the feedback for this problem, focus on line 1, the sheet open, no hint opened', pk.picked === 'Your pick: Combine like terms first, on one side.' && pk.verdict === expect && / Now write your first line\.$/.test(pk.fb) &&
        pk.focus === 'line-0' && !pk.check && pk.btns === 0 && pk.hint === 0, JSON.stringify(pk) + ' expected ' + expect);
      // solve it: the tree counts it clean (the pick is not help)
      await typeLines(page, p1.solution);
      const st = await page.evaluate(() => ({ strip: (document.querySelector('#tree-strip .tree-strip__text') || {}).textContent || '', done: document.querySelector('.verdict--ok') !== null, next: !!document.getElementById('which-next') }));
      ok('which, mixed solved: "You solved it", the strip says solved on your own (the pick counted no help)', st.done && st.strip.startsWith(NAME(p1.skills[0]) + ': ') && /solved on your own|done!/.test(st.strip) && !/help/.test(st.strip) && st.next, JSON.stringify(st));
      // the record: the mixed solve counted on the skill under the problem's bank id (review fix j), so "Practice this skill" skips it
      await page.click('#which-next');
      await page.waitForSelector('#which-pick:not([hidden])');
      const p2 = await onSheet(page);
      ok('which, next: equation 2 of 4, a different problem, the picker again', (await text(page, '#which-mixed-title')) === 'Mixed practice: equation 2 of 4' && !!p2 && p2.id !== p1.id && await page.$eval('#line-0', (e) => e.disabled), p2 && p2.id);
      ok('which: nothing sent, nothing stored but the teacher toggle', sent.length === 0 && await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0), JSON.stringify(sent));
      // the tree node's way in, and the tutor rows
      await page.click('#view-tab-tree');
      await treeShow(page, 'lin-distribute');
      await treeOpen(page, 'lin-distribute');
      const tb = await page.evaluate(() => { const b = document.querySelector('#tree-details .tree-which'); return b ? { st: b.getAttribute('data-which'), h: b.querySelector('h4').textContent, text: b.querySelector('p').textContent, btn: (b.querySelector('button') || {}).textContent } : null; });
      ok('which, open: the lin-distribute node has the box with "Try it"', tb && tb.st === 'open' && tb.h === 'Which move comes first?' && tb.text === 'Sort ten equations by their first move, then solve a mixed set.' && tb.btn === 'Try it', JSON.stringify(tb));
      await page.check('#tree-tutor');
      const tut = await text(page, '#tree-tutor-summary');
      ok('which, tutor view: the sort counts, the per-item rows and the mixed picks in English', /“Which move comes first\?” this visit/.test(tut) && /Sort: 10 of 10 picked, 9 a first move that works/.test(tut) && /reasons right: 0 of 0 answered/.test(tut) && /Mixed: 1: Combine like terms/.test(tut) && /solved alone/.test(tut), tut.slice(tut.indexOf('Which move'), tut.indexOf('Which move') + 300));
      await page.uncheck('#tree-tutor');
      await page.click('#tree-details .tree-which__go');
      const back = await page.evaluate(() => ({ practice: !document.getElementById('view-practice').hidden, tab: document.getElementById('tab-which').getAttribute('aria-selected'), focus: document.activeElement.id, title: (document.getElementById('which-mixed-title') || {}).textContent }));
      ok('which: "Try it" opens the Practice tab on this topic, where it was', back.practice && back.tab === 'true' && back.focus === 'tab-which' && back.title === 'Mixed practice: equation 2 of 4', JSON.stringify(back));
      // back to the sort keeps the picks
      await page.click('#which-back');
      const srt = await page.evaluate(() => ({ items: document.querySelectorAll('.which-item').length, picked: document.querySelectorAll('.which-item input:checked').length, work: document.getElementById('work').hidden, focus: document.activeElement.id, picker: document.getElementById('which-pick').hidden }));
      ok('which, back to the sort: the ten picks are kept, the sheet is hidden, focus on the first radio', srt.items === 10 && srt.picked === 10 && srt.work && srt.focus === 'wm-S1-distribute' && srt.picker, JSON.stringify(srt));
      ok('which: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // Spanish
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
      ok('which, Spanish: the tab', (await text(page, '#tab-which')) === '¿Qué paso va primero?');
      await page.click('#tab-which');
      ok('which, Spanish, locked: the rule', (await text(page, '#which-locked p')) === 'Resuelve un problema de ' + ES_SKILLS['lin-combine-first'].name + ' y uno de ' + ES_SKILLS['lin-vars-both-sides'].name + ', o termina las dos habilidades, y esto se abre.', await text(page, '#which-locked p'));
      await unlockWhich(page);
      await page.click('#tab-which');
      await page.click('label[for="wm-S2-combine"]');
      await page.waitForSelector('#wm-fb-S2');
      const es = await page.evaluate(() => ({ intro: document.querySelector('.which-intro').textContent, labels: Array.from(document.querySelectorAll('#wm-item-S1 .which-choice span')).map((s) => s.textContent), fb: document.getElementById('wm-fb-S2').textContent,
        st: document.querySelector('#wm-item-S2 .which-item__st').textContent, q: document.getElementById('wm-rq-S2').textContent, lang: document.documentElement.lang }));
      ok('which, Spanish: the intro, the bins, the feedback, the status and the reason question', es.intro === 'Antes de resolver, elige el primer paso para cada ecuación. Puedes cambiar tu elección después de ver la razón.' &&
        es.labels.join('|') === 'Distribuir primero|Juntar términos semejantes primero, en un lado|Lo mismo en los dos lados primero' && es.fb === 'Aquí no hay dos términos de la misma clase en un lado. ¿Qué paso cambia los dos lados de la misma manera?' &&
        es.st === '○aquí no es un primer paso' && es.q === '¿Este paso solo reescribe un lado, o quita algo nuevo en los dos lados?' && es.lang === 'es', JSON.stringify(es));
      ok('which, Spanish: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // (review fix h) while the move picker waits: the math keys are off and write nothing, Tab from the picker skips the
    // closed sheet's keys and row ×, and the quiet "What's next?" offer waits (a fake clock); after the pick all come back
    {
      const { page, ctx, errors } = await newPage(browser, { clock: true });
      await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
      await unlockWhich(page);
      await page.click('#tab-which');
      for (const it of WDATA.items) await page.click('label[for="wm-' + it.id + '-' + it.bins.recommended + '"]');
      await page.click('#which-mixed');
      await page.waitForSelector('#which-pick:not([hidden])');
      const keys0 = await page.evaluate(() => ({ keys: document.querySelectorAll('#keys button').length, off: Array.from(document.querySelectorAll('#keys button')).every((b) => b.disabled),
        del: Array.from(document.querySelectorAll('#lines .row-del')).every((b) => b.disabled), line: document.getElementById('line-0').disabled }));
      ok('which, picker waiting: every math key and each row × is off, line 1 too', keys0.keys > 0 && keys0.off && keys0.del && keys0.line, JSON.stringify(keys0));
      await page.evaluate(() => { const k = document.querySelector('#keys button.key--first') || document.querySelector('#keys button.key'); k.click(); k.click(); });
      ok('which, picker waiting: a math key writes nothing into line 1', (await page.$eval('#line-0', (e) => e.value)) === '');
      await page.focus('#which-pick button[data-bin="both-sides"]');
      const seen = [];
      for (let i = 0; i < 6; i++) {
        await tabKey(page);
        seen.push(await page.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.className || a.tagName) + (a.closest('#keys') ? '@keys' : '') + (a.classList.contains('row-del') ? '@row' : '') : ''; }));
      }
      ok('which, picker waiting: Tab from the last move button never lands on a math key or a row ×', seen.every((x) => !/@keys|@row/.test(x)), seen.join(' | '));
      await page.clock.runFor(46000);
      const offer0 = await page.evaluate(() => ({ hidden: document.getElementById('next-offer').hidden, next: document.getElementById('btn-next').disabled }));
      ok('which, picker waiting: 46 s later no "What’s next?" offer (that button is off)', offer0.hidden && offer0.next, JSON.stringify(offer0));
      await page.click('#which-pick button[data-bin="both-sides"]');
      await page.waitForFunction(() => !document.getElementById('line-0').disabled);
      const keys1 = await page.evaluate(() => ({ off: Array.from(document.querySelectorAll('#keys button')).some((b) => b.disabled), del: Array.from(document.querySelectorAll('#lines .row-del')).some((b) => b.disabled) }));
      ok('which, after the pick: the keys and the row × are back', !keys1.off && !keys1.del, JSON.stringify(keys1));
      await page.evaluate(() => { document.getElementById('line-0').focus(); document.querySelector('#keys button.key').click(); });
      ok('which, after the pick: a math key writes into line 1', (await page.$eval('#line-0', (e) => e.value)).length > 0);
      await page.fill('#line-0', '');
      await page.clock.runFor(46000);
      const offer1 = await page.evaluate(() => ({ hidden: document.getElementById('next-offer').hidden, text: document.getElementById('next-offer').textContent, next: document.getElementById('btn-next').disabled }));
      ok('which, after the pick: the quiet offer comes back after 45 s, with "What’s next?" on', !offer1.hidden && offer1.text === 'If you’re stuck, press “What’s next?” for one small step.' && !offer1.next, JSON.stringify(offer1));
      ok('which, picker clock: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // (review fix l) every mixed equation already solved this visit: the page says so instead of the closing line
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await unlockWhich(page);
      await page.click('#tab-which');
      for (const it of WDATA.items) await page.click('label[for="wm-' + it.id + '-' + it.bins.recommended + '"]');
      // solve every mixed equation through the mixed set itself, round after round (each round never draws one solved before)
      let rounds = 0, solvedN = 0;
      while (rounds < 12) {
        rounds++;
        await page.click('#which-mixed');
        await page.waitForSelector('#which-pick:not([hidden]), #which-closing');
        if (await page.$('#which-closing')) break;
        while (await page.$('#which-pick:not([hidden]) button[data-bin]')) {
          await page.click('#which-pick button[data-bin="both-sides"]');
          const p = await onSheet(page);
          for (let i = 0; i < p.solution.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, p.solution[i]); }
          await page.click('#btn-check');
          solvedN++;
          await page.click('#which-next');
          await page.waitForSelector('#which-pick:not([hidden]) button[data-bin], #which-closing');
        }
        if (rounds === 1) {
          const closing = await text(page, '#which-closing');
          ok('which, a full round: the closing line as before', closing === 'You picked a first move for every equation and solved them. Nice work.', closing);
        }
        await page.click('#which-back');
      }
      ok('which, an empty draw: every mixed equation solved over ' + rounds + ' rounds (' + solvedN + ' problems)', solvedN >= 15 && rounds < 12, rounds + ' ' + solvedN);
      const none = await page.evaluate(() => ({ text: document.getElementById('which-closing').textContent, none: document.getElementById('which-closing').getAttribute('data-none'), focus: document.activeElement.id, status: document.getElementById('path-status').textContent.trim() }));
      ok('which, an empty draw: "Every mixed equation is already solved this visit. Nice work." with focus there', none.text === 'Every mixed equation is already solved this visit. Nice work.' && none.none === 'true' && none.focus === 'which-closing', JSON.stringify(none));
      ok('which, an empty draw: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // 320 px: no sideways scroll, locked and open, the sort and the picker
    {
      const { page, ctx, errors } = await newPage(browser, { viewport: { width: 320, height: 700 } });
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= 320 && document.body.scrollWidth <= 320);
      await page.click('#tab-which');
      ok('which, 320 px, locked: no sideways scroll', await wide());
      await unlockWhich(page);
      await page.click('#tab-which');
      await page.click('label[for="wm-S1-combine"]');
      await page.waitForSelector('#wm-fb-S1');
      ok('which, 320 px, the sort with a pick: no sideways scroll, the radios at least 40 px tall', await wide() && await page.$eval('#wm-item-S1 .which-choice', (l) => l.getBoundingClientRect().height >= 40));
      for (const it of WDATA.items.slice(1)) await page.click('label[for="wm-' + it.id + '-' + it.bins.recommended + '"]');
      await page.click('#which-mixed');
      await page.waitForSelector('#which-pick:not([hidden])');
      ok('which, 320 px, the move picker: no sideways scroll, every button at least 44 px tall', await wide() && await page.$$eval('#which-pick button', (bs) => bs.every((b) => b.getBoundingClientRect().height >= 44 && b.getBoundingClientRect().right <= 320)));
      ok('which, 320 px: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // forced colors: the picked choice and the status keep a visible edge, the words are there
    {
      const { page, ctx, errors } = await newPage(browser, { forced: true });
      await unlockWhich(page);
      await page.click('#tab-which');
      await page.click('label[for="wm-S1-combine"]');
      await page.waitForSelector('#wm-fb-S1');
      const fc = await page.evaluate(() => {
        const l = document.querySelector('label[for="wm-S1-combine"]'), cs = getComputedStyle(l), st = document.querySelector('#wm-item-S1 .which-item__st'), ico = getComputedStyle(st.querySelector('.which-ico'));
        return { active: matchMedia('(forced-colors: active)').matches, border: cs.borderTopWidth + ' ' + cs.borderTopStyle, icoBorder: ico.borderTopWidth + ' ' + ico.borderTopStyle, st: st.textContent, fb: document.getElementById('wm-fb-S1').offsetHeight > 0,
          fbBorder: getComputedStyle(document.getElementById('wm-fb-S1')).borderLeftWidth };
      });
      ok('which, forced colors: the picked choice has a 2 px edge, the status icon its ring, the feedback its bar, and the words show', fc.active && fc.border === '2px solid' && fc.icoBorder === '2px solid' && fc.st === '✓works' && fc.fb && fc.fbBorder === '4px', JSON.stringify(fc));
      ok('which, forced colors: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  // ------------------------------------------------ P2 3b. The check-up's credit rule: one level down, then one easy probe
  // (the page runs src/diagnostic.js; the test mirrors its plan in Node to know which question is the probe)
  {
    const ENG = require('../src/engine.js'), PDATA = require('../src/problems.js'), PROG = require('../src/progress.js'), DIAG = require('../src/diagnostic.js');
    const DITEMS = require('../data/diagnostic-items.json'), SKILLS = require('../data/skills.json');
    const cat = PROG.catalog(SKILLS, PDATA.problems, PDATA.typedSkillIds);
    const plan = DIAG.plan(cat, PDATA.problems, { items: DITEMS.items, used: {} });
    const finalOf = (pid) => { const m = /^item:.*:(\d+)$/.exec(pid); if (m) return DITEMS.items[Number(m[1])].answer; const p = PDATA.problems.find((x) => x.id === pid); const A = ENG.analyzeProblem(p.text); return A.kind === 'system' ? A.answerText : p.solution[p.solution.length - 1]; };
    const { page, ctx, errors } = await newPage(browser, {});
    await page.click('#view-tab-tree');
    await page.click('#diag-start');
    let st = DIAG.init();
    const q1 = DIAG.next(plan, st);
    const pid1 = await page.$eval('#diag-problem', (e) => e.dataset.problem);
    ok('credit rule: the page asks the plan\'s first question', pid1 === plan.item[q1], pid1 + ' vs ' + plan.item[q1] + ' (' + q1 + ')');
    await page.fill('#diag-answer', finalOf(pid1));
    await page.press('#diag-answer', 'Enter');
    st = DIAG.answer(plan, st, q1, true);
    const probe = st.confirm.length ? st.confirm[0].probe : null;
    const pid2 = await page.$eval('#diag-problem', (e) => e.dataset.problem);
    ok('credit rule: after a right answer, question 2 is the easy probe in that branch (under the skill, not one level down)',
      !!probe && pid2 === plan.item[probe] && plan.under[q1].includes(probe) && !plan.direct[q1].includes(probe) && (await text(page, '#diag-count')) === 'Question 2 of up to 17', JSON.stringify({ q1, probe, pid2 }));
    // the tutor view in the middle of the check-up: a deep skill waits, a direct prerequisite is known from the harder answer
    const pendingId = Object.keys(st.pending)[0], directId = plan.direct[q1][0];
    await page.check('#tree-tutor');
    await treeOpen(page, pendingId);
    ok('tutor view: a deep skill under a right answer waits on one easy question', (await text(page, '#tree-details')).includes('waits on one easy question in its branch (a harder answer was right)'), (await text(page, '#tree-details')).slice(-300));
    await treeOpen(page, directId);
    ok('tutor view: the direct prerequisite is known from the harder answer', (await text(page, '#tree-details')).includes('known from a harder answer'), (await text(page, '#tree-details')).slice(-300));
    ok('credit rule: the question in progress keeps its place while the tree is looked at', (await text(page, '#diag-count')) === 'Question 2 of up to 17' && (await page.$eval('#diag-problem', (e) => e.dataset.problem)) === pid2);
    // the probe right: everything under the root is known; stop, and the tree shows exactly the result's known skills done
    await page.fill('#diag-answer', finalOf(pid2));
    await page.press('#diag-answer', 'Enter');
    st = DIAG.answer(plan, st, probe, true);
    await page.click('#diag-stop');
    const res = DIAG.result(plan, DIAG.stop(st));
    const doneIds = doneOf(await treeAllStatus(page));
    ok('credit rule: a right probe credits the rest of the branch, and the tree marks exactly those skills done (' + res.known.length + ')',
      plan.under[q1].every((x) => res.known.includes(x)) && doneIds.join() === res.known.join(), JSON.stringify({ doneIds, known: res.known }));
    ok('credit rule: the deep skill is done after the probe, and the check-up says how many', doneIds.includes(pendingId) && (await text(page, '#tree-diag')).includes('You already know ' + res.known.length + ' skills.'), await text(page, '#tree-diag'));
    ok('credit rule: nothing stored', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
    ok('credit rule: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ------------------------------------------------ 4r. Algebra 1 plan, Part 2, item 4: the "same pan vs both pans" balance
  // Dulce's line in the coach box: the line before, her line on the pans (it tips, the left pan up) and the same line
  // with the like terms ringed (level), each frame an SVG with role img and its own words, "Before" / "After" captions
  // as text, no kind total, solution or next line anywhere; the figure is kept through a hint request (its words are
  // read once); the second slip of the visit shows by itself, the third waits behind "Show me the balance" (keyboard);
  // the node panels of "combine first" and "both sides" draw the config example and hide it (keyboard); Spanish, reduced
  // motion, dark, forced colors and 390 px (the frames stack, nothing moves, no sideways scroll); nothing stored.
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    const ct = () => page.evaluate(() => {
      const fb = document.getElementById('feedback-body'), f = fb.querySelector('figure.ct'), outer = f && f.querySelector('svg.vz--contrast');
      const frames = outer ? Array.from(outer.querySelectorAll('svg')) : [], btn = f && f.querySelector('[data-fk="ct-show"]');
      return { fig: !!f, kind: f ? f.dataset.kind : null, pic: f ? f.dataset.pic : null, role: outer ? outer.getAttribute('role') : null, groupLabel: outer ? outer.getAttribute('aria-label') : null, cols: outer ? outer.dataset.cols : null,
        frames: frames.map((s) => ({ role: s.getAttribute('role'), label: s.getAttribute('aria-label'), tilt: s.dataset.tilt, x: s.getAttribute('x') })),
        caps: outer ? Array.from(outer.children).filter((c) => c.tagName.toLowerCase() === 'text').map((c) => c.textContent + '|' + c.getAttribute('aria-hidden')) : [],
        texts: outer ? Array.from(outer.querySelectorAll('text')).map((t) => t.textContent) : [], captions: f ? Array.from(f.querySelectorAll('figcaption p')).map((p) => p.textContent) : [],
        of: f && f.querySelector('.pm-of') ? f.querySelector('.pm-of').textContent : null, button: !!btn, buttonText: btn ? btn.textContent : null,
        text: fb.textContent, labels: Array.from(fb.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label')), kept: !!(f && f.__kept), figures: fb.querySelectorAll('figure').length,
        rings: outer ? outer.querySelectorAll('.vz-ring').length : 0, focused: document.activeElement === f, animations: document.getAnimations().length };
    });
    const LEAK = /8x|x = 2\b|x=2\b|8x \+ 4 = 20|2x = 16/;
    await customProblem(page, 'Solve 3x + 5x + 4 = 20');
    await page.fill('#line-0', '2x + 4 = 20');
    await page.click('#btn-check');
    let v = await ct();
    ok('contrast: Dulce’s line brings the balance right away: a figure, "The problem as a picture.", one labelled group of three role img frames',
      v.fig && v.pic === 'contrast' && v.kind === 'shown' && v.role === 'group' && v.groupLabel === 'A balance scale, before and after.' && v.of === 'The problem as a picture.' && v.frames.length === 3 && v.frames.every((f) => f.role === 'img') && v.figures === 1, JSON.stringify(v).slice(0, 600));
    ok('contrast: the frames’ words: before (level), her line (the left pan up), the same pan (level, 3x and 5x in one ring)',
      v.frames.length === 3 && v.frames[0].label === 'Before. On the left pan: 3x, 5x, 4. On the right pan: 20. The pans are level.' && v.frames[0].tilt === '0' &&
      v.frames[1].label === 'After: one pan only. On the left pan: 2x, 4. On the right pan: 20. The left pan went up: it lost some weight.' && v.frames[1].tilt === '1' &&
      v.frames[2].label === 'After: same pan. On the left pan: 3x, 5x, 4. On the right pan: 20. The pans are level. Together in one ring: 3x, 5x.' && v.frames[2].tilt === '0' && v.rings === 1, JSON.stringify(v.frames));
    ok('contrast: "Before" / "After" captions as text, hidden from the reader (each frame’s words begin with them), and the two sentences under the picture',
      v.caps.join(',') === 'Before|true,After: one pan only|true,After: same pan|true' &&
      v.captions.join(' ') === 'One pan only: taking something off just one pan makes the scale tip. The two sides are no longer equal. Same pan: putting the like terms together does not change what this pan weighs. The other pan stays as it is.', JSON.stringify({ caps: v.caps, captions: v.captions }));
    ok('contrast: no "8x", no solution and no next line anywhere in the box, its labels or the drawn texts; every drawn text is a written term or a caption',
      !LEAK.test(v.text + ' ' + v.labels.join(' ') + ' ' + v.texts.join(' ')) && v.texts.every((tx) => ['3x', '5x', '4', '20', '2x', 'Before', 'After: one pan only', 'After: same pan'].includes(tx)), JSON.stringify({ texts: v.texts }));
    ok('contrast: each frame’s words sit on one element only (read once)', v.labels.filter((l) => l.startsWith('Before.')).length === 1 && v.labels.filter((l) => l.startsWith('After: same pan.')).length === 1 && v.labels.filter((l) => l.startsWith('After: one pan only.')).length === 1, v.labels.join(' | '));
    await page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'contrast-coach-light.png') });
    // through "I'd like a hint" the figure is the same node (its words are not read again)
    await page.evaluate(() => { document.querySelector('#feedback-body figure.ct').__kept = true; });
    await page.click('[data-fk="pm-hint"]');
    await page.waitForSelector('text=Hint 1');
    v = await ct();
    ok('contrast: through "I’d like a hint" the figure is kept (not read again) and hint 1 comes under it', v.kept && v.fig && v.text.includes('Hint 1') && v.figures === 1 && !LEAK.test(v.text), JSON.stringify({ kept: v.kept, figures: v.figures }));
    // the second automatic show, then the third waits behind the button
    await customProblem(page, 'Solve 2x + 6x + 3 = 19');
    await page.fill('#line-0', '4x + 3 = 19');
    await page.click('#btn-check');
    v = await ct();
    ok('contrast: the second slip of the visit shows the balance by itself again (autoShowPerVisit: 2)', v.fig && v.kind === 'shown' && v.frames.length === 3 && v.frames[0].label === 'Before. On the left pan: 2x, 6x, 3. On the right pan: 19. The pans are level.' && !/8x|x = 2\b/.test(v.text), JSON.stringify(v).slice(0, 300));
    await customProblem(page, 'Solve x + 4x + 5 = 25');
    await page.fill('#line-0', '3x + 5 = 25');
    await page.click('#btn-check');
    v = await ct();
    ok('contrast: the third waits behind "Show me the balance": the figure holds the button and no frame, the slip is still named',
      v.fig && v.kind === 'wait' && v.button && v.buttonText === 'Show me the balance' && v.frames.length === 0 && v.text.includes('This looks like a slip with combining terms on one side.'), JSON.stringify({ kind: v.kind, button: v.buttonText, frames: v.frames.length }));
    await page.focus('[data-fk="ct-show"]');
    await page.keyboard.press('Enter');
    v = await ct();
    ok('contrast: the press (keyboard) draws the frames in the figure’s place and moves focus to it; no "5x", no solution',
      v.fig && v.kind === 'shown' && !v.button && v.frames.length === 3 && v.frames[0].label === 'Before. On the left pan: x, 4x, 5. On the right pan: 25. The pans are level.' && v.focused && v.figures === 1 && !/5x|x = 4\b/.test(v.text + v.labels.join(' ')), JSON.stringify({ kind: v.kind, frames: v.frames.length, focused: v.focused, text: v.text.slice(0, 200) }));
    ok('contrast: nothing stored but the teacher toggle', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0));
    // the node panel: "See the balance picture" on "combine first" draws the config example in both modes, and hides it
    await page.click('#view-tab-tree');
    await treeOpen(page, 'lin-combine-first');
    const panel = () => page.evaluate(() => {
      const b = document.getElementById('tree-contrast-btn'), pics = document.getElementById('tree-contrast-pics');
      return { btn: b ? b.textContent : null, expanded: b ? b.getAttribute('aria-expanded') : null, focused: document.activeElement === b, pics: !!pics, frames: pics ? pics.querySelectorAll('svg[role="img"]').length : 0,
        modes: pics ? Array.from(pics.querySelectorAll('figure')).map((f) => f.dataset.mode) : [], of: pics && pics.querySelector('.pm-of') ? pics.querySelector('.pm-of').textContent : null,
        captions: pics ? Array.from(pics.querySelectorAll('figcaption')).map((c) => c.textContent) : [], text: pics ? pics.textContent + ' ' + Array.from(pics.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label')).join(' ') : '' };
    });
    let p = await panel();
    ok('contrast, node panel: "See the balance picture" on "combine first", closed at first', p.btn === 'See the balance picture' && p.expanded === 'false' && !p.pics, JSON.stringify(p));
    await page.focus('#tree-contrast-btn');
    await page.keyboard.press('Enter');
    p = await panel();
    ok('contrast, node panel: the press draws the example in the same-pan and both-pans modes (four frames) with the captions, focus kept on the button, nothing worked out',
      p.expanded === 'true' && p.btn === 'Hide the balance picture' && p.focused && p.modes.join() === 'same-pan,both-pans' && p.frames === 4 && p.of === 'For 3x + 5x + 4 = 20:' && p.captions.length === 2 && p.captions[0].startsWith('Same pan:') && p.captions[1].startsWith('Both pans:') && !/8x|x = 2\b|8x \+ 4 = 20|16/.test(p.text), JSON.stringify(p).slice(0, 600));
    await page.locator('#tree-details').screenshot({ path: path.join(SHOTS, 'contrast-tree-light.png') });
    await page.keyboard.press('Enter');
    p = await panel();
    ok('contrast, node panel: the second press hides the picture, focus stays on the button', p.expanded === 'false' && !p.pics && p.btn === 'See the balance picture' && p.focused, JSON.stringify(p));
    await treeOpen(page, 'lin-vars-both-sides');
    await page.click('#tree-contrast-btn');
    p = await panel();
    ok('contrast, node panel: "both sides" draws 4x + 10 = 2x + 16 in the both-pans mode (no like terms on one pan, so no same-pan frame), the 2x crossed off each pan',
      p.modes.join() === 'both-pans' && p.frames === 2 && p.of === 'For 4x + 10 = 2x + 16:' && /Taken off each pan: 2x\./.test(p.text) && !/x = 3\b|2x \+ 10 = 16/.test(p.text), JSON.stringify(p).slice(0, 400));
    await treeOpen(page, 'found-distribute');
    ok('contrast, node panel: a skill without a config example has no button', await page.evaluate(() => !document.getElementById('tree-contrast-btn')));
    ok('contrast: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    // Spanish, reduced motion, dark, forced colors, 390 px
    {
      const R = await newPage(browser, { query: '?lang=es', reduced: true, dark: true, forced: true, viewport: { width: 390, height: 844 } });
      await R.page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
      await R.page.click('#tab-custom');
      await R.page.fill('#custom-problem', 'Resuelve 3x + 5x + 4 = 20');
      await useTyped(R.page);
      await R.page.fill('#line-0', '2x + 4 = 20');
      await R.page.click('#btn-check');
      const rm = await R.page.evaluate(() => {
        const f = document.querySelector('#feedback-body figure.ct'), outer = f && f.querySelector('svg.vz--contrast'), frames = outer ? Array.from(outer.querySelectorAll('svg')) : [];
        const ring = outer && outer.querySelector('.vz-ring'), beam = outer && outer.querySelector('.vz-beam'), box = outer && outer.querySelector('.vz-chip__box');
        return { frames: frames.length, cols: outer && outer.dataset.cols, xs: frames.map((s) => s.getAttribute('x')).join(), labels: frames.map((s) => s.getAttribute('aria-label')), group: outer && outer.getAttribute('aria-label'),
          captions: f ? Array.from(f.querySelectorAll('figcaption p')).map((p) => p.textContent) : [], animations: document.getAnimations().length,
          reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, forced: matchMedia('(forced-colors: active)').matches, dark: matchMedia('(prefers-color-scheme: dark)').matches,
          ring: ring ? getComputedStyle(ring).stroke : null, beam: beam ? getComputedStyle(beam).stroke : null, box: box ? getComputedStyle(box).stroke : null,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1, fits: outer ? outer.getBoundingClientRect().right <= window.innerWidth && outer.getBoundingClientRect().width > 100 : false };
      });
      ok('contrast, Spanish + 390 px: the three frames stack (one column), the words in Spanish, the picture fits with no sideways scroll',
        rm.frames === 3 && rm.cols === '1' && rm.xs === '0,0,0' && rm.group === 'Una balanza, antes y después.' && rm.labels[0] === 'Antes. En el platillo izquierdo: 3x, 5x, 4. En el platillo derecho: 20. Los platillos están nivelados.' &&
        rm.labels[1].startsWith('Después: un solo platillo.') && rm.captions.length === 2 && rm.captions[0].startsWith('Un solo platillo:') && rm.captions[1].startsWith('Mismo platillo:') && !rm.overflow && rm.fits, JSON.stringify(rm));
      ok('contrast, reduced motion + dark + forced colors: nothing moves, the beam, the ring and the chips are drawn with strokes in the system colors',
        rm.reduce && rm.dark && rm.forced && rm.animations === 0 && rm.ring && rm.ring !== 'none' && rm.beam && rm.beam !== 'none' && rm.box && rm.box !== 'none', JSON.stringify(rm));
      await R.page.locator('#feedback').screenshot({ path: path.join(SHOTS, 'contrast-coach-es-phone-forced.png') });
      ok('contrast, Spanish phone: nothing stored, no page errors', (await R.page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0)) && R.errors.length === 0, R.errors.join(' | '));
      await R.ctx.close();
    }
  }
  // ------------------------------------------------ Part 2, item 5: rewards. A solve on your own earns the full XP (10), a
  // solve with help a smaller amount (4), never zero; the line under "You solved it" says why; the bar under the tree says
  // the two amounts; nothing is ever taken away; the rocket counts a helped solve at half a problem. English and Spanish.
  {
    const PD5 = require('../src/problems.js'), SC5 = require('../src/savecode.js');
    const prob5 = (id) => PD5.problems.find((p) => p.id === id);
    const lines5 = async (page, lines) => { for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); } await page.click('#btn-check'); };
    const fix5 = async (page, p) => { for (let i = 0; i < Math.max(p.sample.length, p.solution.length); i++) { if (i >= p.sample.length) await page.click('#btn-add'); await page.fill('#line-' + i, p.solution[i] || ''); } await page.click('#btn-check'); };
    const hudXp = async (page) => Number(await text(page, '#hud-xp'));
    const rocket5 = (page) => page.evaluate(() => ({ ups: document.querySelectorAll('#tree-hud .rocket .rocket__up').length, words: (document.getElementById('hud-rocket') || {}).textContent || '',
      next: (document.getElementById('hud-rocket-next') || {}).textContent || '' }));
    const LANGS = [
      { q: '', tag: 'rewards', alone: 'Solved on your own: +10 XP.', help: 'Solved with help: +4 XP. Help is never taken away.', note: 'On your own +10, with help +4. Nothing is ever taken away.', ups0: '0 upgrades', ups1: '1 upgrades', whole: /solve 1 more problem|1 more streak day|today’s quest/ },
      { q: '?lang=es', tag: 'rewards (es)', alone: 'Resuelto por tu cuenta: +10 XP.', help: 'Resuelto con ayuda: +4 XP. La ayuda nunca se quita.', note: 'Por tu cuenta +10, con ayuda +4. Nunca se quita nada.', ups0: '0 mejoras', ups1: '1 mejoras', whole: /resuelve 1 problema más|1 día más de racha|reto de hoy/ }
    ];
    for (const L of LANGS) {
      const { page, ctx, errors } = await newPage(browser, { query: L.q });
      const sent = [];
      page.on('request', (r) => { if (!/artifact\.test|fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push(r.method() + ' ' + r.url()); });
      // the bar under the tree: one quiet line under the XP stat with both amounts, from the config
      await page.click('#view-tab-tree');
      ok(L.tag + ': the HUD has one quiet line under the XP stat with both amounts', (await text(page, '#hud-xp-note')) === L.note &&
        await page.$eval('#hud-xp-note', (e) => !!e.closest('li') && e.closest('li').querySelector('#hud-xp') !== null && document.querySelectorAll('#hud-xp-note').length === 1), await text(page, '#hud-xp-note'));
      const xp0 = await hudXp(page);
      // a bank problem solved with no help: the full amount, and the line says why
      await page.click('#view-tab-practice');
      await page.click('.problem-btn[data-id="lin-2"]');
      await lines5(page, prob5('lin-2').solution);
      const fbA = await text(page, '#feedback-body');
      ok(L.tag + ': a clean bank solve says "' + L.alone + '" and no total line', fbA.includes(L.alone) && !fbA.includes(L.help) && !/XP in all|XP en total/.test(fbA), fbA.slice(0, 400));
      await page.click('#view-tab-tree');
      const xp1 = await hudXp(page);
      ok(L.tag + ': the HUD XP went up by the attempt (2) and the solve on your own (10)', xp1 === xp0 + 12, xp0 + ' -> ' + xp1);
      // a solve after asking a hint: the smaller amount, never zero; the HUD goes up by 4 plus the attempt, never down
      await page.click('#view-tab-practice');
      await page.click('.problem-btn[data-id="lin-3"]');
      await lines5(page, prob5('lin-3').sample);
      await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
      await page.waitForSelector('#feedback-body .coach');
      await fix5(page, prob5('lin-3'));
      const fbH = await text(page, '#feedback-body');
      ok(L.tag + ': a solve after a hint says "' + L.help + '" and no total line', fbH.includes(L.help) && !fbH.includes(L.alone) && !/XP in all|XP en total/.test(fbH), fbH.slice(0, 400));
      await page.click('#view-tab-tree');
      const xp2 = await hudXp(page);
      ok(L.tag + ': the HUD XP went up by 4 plus the attempt XP (2), never down', xp2 === xp1 + 6 && xp2 > xp1, xp1 + ' -> ' + xp2);
      // the rocket: one solve alone and one with help is a problem and a half, so no upgrade yet and a whole problem to the next
      const r1 = await rocket5(page);
      ok(L.tag + ': the rocket counts the helped solve at half: no upgrade yet after one alone and one with help, the next a whole problem away', r1.ups === 0 && r1.words.includes(L.ups0) && L.whole.test(r1.next) && !/0\.5|1\.5|,5/.test(r1.next), JSON.stringify(r1));
      // one more solve on your own: two and a half problems, the first upgrade
      await page.click('#view-tab-practice');
      await page.click('.problem-btn[data-id="lin-1"]');
      await lines5(page, prob5('lin-1').solution);
      ok(L.tag + ': a third solve, on your own, says so', (await text(page, '#feedback-body')).includes(L.alone));
      await page.click('#view-tab-tree');
      const r2 = await rocket5(page), xp3 = await hudXp(page);
      ok(L.tag + ': the first upgrade after two solves alone and one with help (2.5 problems); XP up by 12 again', r2.ups === 1 && r2.words.includes(L.ups1) && xp3 === xp2 + 12, JSON.stringify(r2) + ' ' + xp2 + ' -> ' + xp3);
      // the save code is unchanged (version 1): it carries one count of problems solved, nothing about help
      const code5 = SC5.decode(await page.$eval('#save-code', (e) => e.textContent));
      ok(L.tag + ': the save code carries the three solves and nothing about help', code5.ok && code5.snapshot.solved === 3 && code5.snapshot.xp === xp3 && !('helped' in code5.snapshot), JSON.stringify(code5.snapshot || code5));
      ok(L.tag + ': nothing stored or sent', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher')) && sent.length === 0, sent.join(' | '));
      ok(L.tag + ': no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ------------------------------------------------ Part 2, item 4a: mastery within a visit and the wheel-spinning guard. Three
  // solves alone do not finish a skill: the node panel counts "on your own · mixed · later in this visit" with a note on
  // what is missing; a solve after two other skills is "later in this visit"; a mixed-practice solve is "mixed" and
  // finishes the skill once explained. The guard: eight checked problems with no solve alone mark a skill stuck (never a
  // lockout): the node panel's smaller step with two links, the two nodes marked on the tree, the quest and "next on your
  // path" move on, the teacher card's row says stuck, the coach box offers the warm-up first, the skill still opens from
  // the tree. Spanish at 390 px. Nothing stored or sent.
  {
    const PDM = require('../src/problems.js');
    const WDM = require('../data/which-move.json');
    const NAME = (id) => SKILL_NAME[id].replace(/\s*\[enrichment\]$/, '');
    const probM = (id) => PDM.problems.find((p) => p.id === id);
    async function typeLines(page, lines) {
      for (let i = 0; i < lines.length; i++) { if (i > 0) await page.click('#btn-add'); await page.fill('#line-' + i, lines[i]); }
      await page.click('#btn-check');
    }
    async function practiceFromTree(page, id) {
      await page.click('#view-tab-tree');
      await treeShow(page, id);
      await treeOpen(page, id);
      await page.click('#tree-details .tree-practice');
    }
    async function unlockSkill(page, id) {
      await page.click('#view-tab-tree');
      await page.check('#tree-tutor');
      await treeShow(page, id);
      await treeOpen(page, id);
      await page.click('#tree-unlock');
      await page.uncheck('#tree-tutor');
    }
    const shownOf = async (page, skill) => { const tx = (await text(page, '#problem-line')).trim(); return PDM.problems.find((q) => (q.skills || [])[0] === skill && ((q.story && tx.includes(q.story)) || (q.text && tx.includes(q.text.replace(/^\S+\s*/, ''))))); };
    const onSheet = async (page) => { const txt = (await text(page, '#problem-line')).replace(/\s/g, ''); return PDM.problems.find((p) => p.text && p.text.replace(/\s/g, '') === txt) || null; };
    // the node panel's status box as data
    const panel = (page, id) => page.evaluate((x) => {
      const b = document.querySelector('.tree-node[data-id="' + x + '"]'), d = document.getElementById('tree-details');
      return { status: b.dataset.status, progress: (d.querySelector('.tree-status__progress') || {}).textContent || null, notes: Array.from(d.querySelectorAll('.tree-status__note')).map((p) => p.dataset.need + ': ' + p.textContent),
        explained: /You explained a step|Explicaste un paso/.test(d.textContent), stays: /This skill stays done|Esta habilidad queda hecha/.test(d.textContent),
        stuck: d.querySelector('.tree-stuck') ? { text: d.querySelector('.tree-stuck p').textContent, links: Array.from(d.querySelectorAll('.tree-stuck .tree-go')).map((l) => l.textContent.trim()) } : null, practice: !!d.querySelector('.tree-practice') };
    }, id);
    const openNode = async (page, id) => { await page.click('#view-tab-tree'); await treeShow(page, id); await treeOpen(page, id); return panel(page, id); };
    // a typed problem checked once with a line that needs another look: one try, no solve
    async function tryTyped(page, problem, line) {
      await page.click('#view-tab-practice');
      await page.click('#tab-custom');
      await page.fill('#custom-problem', problem);
      await useTyped(page);
      await typeLines(page, [line]);
    }
    const SK = 'lin-combine-first';
    // the done rule
    {
      const { page, ctx, errors } = await newPage(browser, {});
      const sent = [];
      page.on('request', (r) => { if (!/artifact\.test|fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push(r.method() + ' ' + r.url()); });
      await unlockSkill(page, SK);
      const p0 = await openNode(page, SK);
      ok('mastery: an open skill starts at "0 of 3 on your own · 0 mixed · 0 later in this visit" with no note yet', p0.progress === '0 of 3 on your own · 0 mixed · 0 later in this visit' && p0.notes.length === 0 && !p0.stuck, JSON.stringify(p0));
      // three typed problems of the skill (each starts by combining like terms, so no solve has a first move unlike the
      // problem before it; the tree's own first problem is a story, which starts with writing the equation), solved alone
      // in a row (so none is later in this visit)
      async function solveTyped(page, problem, lines) {
        await page.click('#view-tab-practice');
        await page.click('#tab-custom');
        await page.fill('#custom-problem', problem);
        await useTyped(page);
        await typeLines(page, lines);
      }
      const LCF = [['Solve 3x + 2x = 40', ['5x = 40', 'x = 8']], ['Solve 4x + 3x = 21', ['7x = 21', 'x = 3']], ['Solve 2x + 5x = 14', ['7x = 14', 'x = 2']], ['Solve 6x + 2x = 32', ['8x = 32', 'x = 4']]];
      for (let i = 0; i < 3; i++) await solveTyped(page, LCF[i][0], LCF[i][1]);
      await page.fill('#explain-text', 'I put the x terms together first');
      await page.click('[data-fk="explain-done"]');
      const strip3 = await text(page, '#tree-strip .tree-strip__text');
      ok('mastery: the strip after the third solve alone says "3 of 3 solved on your own", never "done!"', strip3 === NAME(SK) + ': 3 of 3 solved on your own.', strip3);
      const p3 = await openNode(page, SK);
      ok('mastery: three solves alone in a row with the same first move and the explained step: "3 of 3 on your own · 0 mixed · 0 later in this visit", not done, with both notes (the mixed set named: the skill is in it)',
        p3.progress === '3 of 3 on your own · 0 mixed · 0 later in this visit' && p3.status !== 'done' && p3.explained && !p3.stays &&
        p3.notes.join('|') === 'varied: One more solve from the mixed set, or starting with a different first move, finishes this.|spaced: One more solve later in this visit, after 2 problems of other skills, finishes this.', JSON.stringify(p3));
      // two problems of another skill (the same first move, so only the spacing changes), then a fourth: "1 later in this visit"
      await unlockSkill(page, 'found-combine-like-terms');
      await solveTyped(page, 'Simplify 3y + 5y', ['8y']);
      await solveTyped(page, 'Simplify 2a + 7a', ['9a']);
      await solveTyped(page, LCF[3][0], LCF[3][1]);
      const p4 = await openNode(page, SK);
      ok('mastery: a fourth solve after two problems of another skill: "1 later in this visit", still not done, one note left',
        p4.progress === '3 of 3 on your own · 0 mixed · 1 later in this visit' && p4.status !== 'done' && p4.notes.length === 1 && /^varied:/.test(p4.notes[0]), JSON.stringify(p4));
      // a skill the mixed set does not draw from: the varied note names only the first move (fix f)
      await solveTyped(page, 'Simplify 4n + 2n + 1', ['6n + 1']);
      await page.fill('#explain-text', 'I added the n terms');
      await page.click('[data-fk="explain-done"]');
      const pF = await openNode(page, 'found-combine-like-terms');
      ok('mastery: a skill outside the mixed set: "3 of 3 · 0 mixed · 0 later", the varied note names only a different first move, and the spaced note',
        pF.progress === '3 of 3 on your own · 0 mixed · 0 later in this visit' && pF.status !== 'done' &&
        pF.notes.join('|') === 'varied: One more solve that starts with a different first move than the problem before finishes this.|spaced: One more solve later in this visit, after 2 problems of other skills, finishes this.', JSON.stringify(pF));
      // a mixed-practice solve (item 2's flow): the section opens after one solve of each of its two skills
      await page.click('#view-tab-practice');
      await page.click('#tab-linear');
      await page.click('.problem-btn[data-id="lin-2"]');
      await typeLines(page, probM('lin-2').solution);
      await page.click('#tab-which');
      for (const it of WDM.items) { await page.click('label[for="wm-' + it.id + '-' + it.bins.recommended + '"]'); await page.waitForSelector('#wm-fb-' + it.id); }
      await page.click('#which-mixed');
      await page.waitForSelector('#which-pick:not([hidden])');
      let mixedId = null, rounds = 0;
      while (rounds++ < 4) {
        const pm = await onSheet(page);
        await page.click('#which-pick button[data-bin="' + (pm.skills[0] === SK ? 'combine' : 'both-sides') + '"]');
        await page.waitForFunction(() => !document.getElementById('line-0').disabled);
        await typeLines(page, pm.solution);
        if (pm.skills[0] === SK) { mixedId = pm.id; break; }
        await page.click('#which-next');
        await page.waitForSelector('#which-pick:not([hidden])');
      }
      const stripM = await text(page, '#tree-strip .tree-strip__text');
      ok('mastery: a mixed-practice solve of the skill finishes it: the strip says "done!"', !!mixedId && stripM === NAME(SK) + ': done!', mixedId + ' ' + stripM);
      const pM = await openNode(page, SK);
      ok('mastery: the node panel: done, "This skill stays done."', pM.status === 'done' && pM.stays && !pM.stuck, JSON.stringify(pM));
      const tutM = await page.evaluate(() => { document.getElementById('tree-tutor').click(); const t = document.getElementById('tree-details').textContent; document.getElementById('tree-tutor').click(); return t.slice(t.indexOf('Mastery'), t.indexOf('Mastery') + 160); });
      // (the mixed solve is spaced too when other mixed problems came before it: 1 or 2 of 1)
      ok('mastery: the tutor view counts varied and later-in-this-visit solves', /^Mastery\s*varied 1 of 1, later in this visit [12] of 1; problems tried since the last solve alone 0, problems with the full solution since then 0/.test(tutM), tutM);
      ok('mastery: nothing sent, nothing stored but the teacher toggle', sent.length === 0 && await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0), sent.join(' | '));
      ok('mastery: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // the wheel-spinning guard
    {
      const { page, ctx, errors } = await newPage(browser, {});
      const sent = [];
      page.on('request', (r) => { if (!/artifact\.test|fonts\.(googleapis|gstatic)\.com|mathjs/.test(r.url())) sent.push(r.method() + ' ' + r.url()); });
      // the quest names the first skill on the path (worked out as the page does: GM.path over a new visit's catalog)
      await page.click('#view-tab-tree');
      const quest0 = await text(page, '#tree-quest'), next0 = await text(page, '.hud-next'), first0 = pathOnNewVisit([])[0];
      ok('guard: on a new visit the quest and "next on your path" name the first skill on the path', !!first0 && first0 !== SK && quest0.includes(NAME(first0)) && next0.includes(NAME(first0)), first0 + ': ' + quest0 + ' | ' + next0);
      await unlockSkill(page, SK);
      await unlockSkill(page, 'lin-vars-both-sides');
      // eight typed problems of the skill, each checked once with a line that needs another look (the eighth marks it stuck)
      const EQS = ['Solve 3x + 2x = 40', 'Solve 4x + 3x = 21', 'Solve 2x + 5x = 14', 'Solve 6x + 2x = 32', 'Solve x + 4x = 25', 'Solve 7x + x = 24', 'Solve 2x + 9x = 22', 'Solve 5x + 3x = 48'];
      for (let i = 0; i < 7; i++) await tryTyped(page, EQS[i], '6x = ' + EQS[i].split('= ')[1]);
      const p7 = await openNode(page, SK);
      ok('guard: seven tries with no solve alone: not stuck yet, "working on it"', !p7.stuck && p7.status === 'working' && p7.practice, JSON.stringify(p7));
      await tryTyped(page, EQS[7], '6x = 48');
      const p8 = await openNode(page, SK);
      ok('guard: the eighth try marks it stuck: the smaller-step message with two links (the prerequisite and a sibling), the status unchanged, "Practice this skill" still there',
        !!p8.stuck && p8.status === 'working' && p8.practice && p8.stuck.text === 'Let’s try a smaller step first. ' + NAME('lin-two-step') + ' is one skill down your tree; ' + NAME('lin-vars-both-sides') + ' is a good one to mix in.' &&
        p8.stuck.links.length === 2 && p8.stuck.links[0].includes(NAME('lin-two-step')) && p8.stuck.links[1].includes(NAME('lin-vars-both-sides')), JSON.stringify(p8));
      const marks = await page.evaluate(() => Array.from(document.querySelectorAll('.tree-node--suggest')).map((b) => ({ id: b.dataset.id, mark: (b.querySelector('.tree-node__suggest') || {}).textContent, aria: b.getAttribute('aria-label'), outline: getComputedStyle(b).outlineStyle })));
      ok('guard: the prerequisite and the sibling are marked on the tree with an outline, the words "Try this" and their label', marks.length === 2 && marks.map((m) => m.id).sort().join() === 'lin-two-step,lin-vars-both-sides' &&
        marks.every((m) => m.mark === 'Try this' && m.aria.endsWith('A good next step.') && m.outline === 'dashed'), JSON.stringify(marks));
      const quest8 = await text(page, '#tree-quest'), next8 = await text(page, '.hud-next');
      ok('guard: the quest and "next on your path" no longer name the stuck skill', !quest8.includes(NAME(SK)) && !next8.includes(NAME(SK)) && next8.includes(NAME('lin-vars-both-sides')), quest8 + ' | ' + next8);
      // the first link opens the prerequisite's node
      await page.click('#tree-details .tree-stuck .tree-go');
      ok('guard: the first link opens the prerequisite on the tree (its panel in the drawer, with focus)', await page.evaluate(() => document.querySelector('.tree-node[aria-current="true"]').dataset.id === 'lin-two-step' && document.activeElement.id === 'te-panel-title' &&
        document.querySelector('#tree-details h3').textContent.length > 0));
      // the teacher card picks the flag up by itself
      await page.check('#tree-tutor');
      const row = await page.evaluate((x) => { const li = document.querySelector('#ho-card-tutor .ho-rows li[data-skill="' + x + '"]'); return li ? { flags: li.dataset.flags, words: li.querySelector('.ho-row__words').textContent } : null; }, SK);
      ok('guard: the teacher card\'s row says stuck and the prerequisite-first move', row && /\bstuck\b/.test(row.flags) && row.words.includes('flag: stuck (many tries, no solve alone)') && row.words.includes('try: go one skill down the tree: practice the prerequisite first'), JSON.stringify(row));
      await page.uncheck('#tree-tutor');
      // no lockout: the skill still opens from the tree, and the coach box leads with the warm-up before hint 1
      await practiceFromTree(page, SK);
      const q = await shownOf(page, SK);
      ok('guard: "Practice this skill" still opens one of the skill\'s problems (never a lockout)', !!q && await page.evaluate(() => !document.getElementById('view-practice').hidden), q && q.id);
      // the solution up to the combined line (a story's first line sets up its equation), then a slip the engine names
      // (the number subtracted instead of divided: inverse-operation)
      const AXB = /^(\d+)([a-z]) = (\d+)$/, upTo = q.solution.findIndex((l) => AXB.test(l)), m1 = upTo >= 0 ? AXB.exec(q.solution[upTo]) : null;
      await typeLines(page, m1 ? q.solution.slice(0, upTo + 1).concat([m1[2] + ' = ' + (Number(m1[3]) - Number(m1[1]))]) : q.solution.slice(0, -1).concat(['x = 999']));
      const coach = await page.evaluate(() => ({ btns: Array.from(document.querySelectorAll('#feedback-body .coach-actions button')).map((b) => b.getAttribute('data-fk')), warm: (document.querySelector('[data-fk="stuck-warm"]') || {}).textContent || null,
        fb: document.getElementById('feedback-body').textContent.slice(0, 200), lines: Array.from(document.querySelectorAll('.line-input')).map((l) => l.value) }));
      ok('guard: the coach box offers "Try a smaller step first" before "I\'d like a hint", and the hint ladder stays reachable', coach.btns[0] === 'stuck-warm' && coach.btns.includes('pm-hint') && coach.warm === 'Try a smaller step first', q.id + ' ' + JSON.stringify(coach));
      await page.click('[data-fk="stuck-warm"]');
      await page.waitForSelector('#feedback-body .warm').catch(() => {});
      const warm = await page.evaluate(() => ({ box: !!document.querySelector('#feedback-body .warm'), focus: document.activeElement.id, fb: document.getElementById('feedback-body').textContent.slice(0, 160) }));
      ok('guard: the warm-up opens with focus on its answer box', warm.box && warm.focus === 'warm-input', JSON.stringify(warm));
      ok('guard: nothing sent, nothing stored but the teacher toggle', sent.length === 0 && await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0), sent.join(' | '));
      ok('guard: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // fix e: a problem whose stuck skill is not its main one (expr-1: distributing, then combining like terms) still gets the
    // stuck behaviour in the coach box: the warm-up offered before hint 1
    {
      const { page, ctx, errors } = await newPage(browser, {});
      await unlockSkill(page, 'found-combine-like-terms');
      const FCLT = ['Simplify 3y + 5y', 'Simplify 2a + 7a', 'Simplify 4n + 6n', 'Simplify 5b + 2b', 'Simplify 6k + 3k', 'Simplify 2m + 8m', 'Simplify 7c + 4c', 'Simplify 3w + 9w'];
      for (const t0 of FCLT) await tryTyped(page, t0, '100y');
      const pS = await openNode(page, 'found-combine-like-terms');
      ok('guard, second skill: eight typed tries mark "Combine like terms" stuck', !!pS.stuck, JSON.stringify(pS));
      await page.click('#view-tab-practice');
      await page.click('#tab-expression');
      await page.click('.problem-btn[data-id="expr-1"]');
      await typeLines(page, probM('expr-1').sample.slice(0, 1));
      const coach2 = await page.evaluate(() => Array.from(document.querySelectorAll('#feedback-body .coach-actions button')).map((b) => b.getAttribute('data-fk')));
      ok('guard, second skill: on expr-1 (main skill "Distribute", "Combine like terms" second) the coach box leads with "Try a smaller step first"', coach2[0] === 'stuck-warm' && coach2.includes('pm-hint'), JSON.stringify(coach2));
      ok('guard, second skill: no page errors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // Spanish at 390 px: the progress line, the notes and the smaller step, no sideways scroll (the open foundations skill
    // to mix in is found-plot-points since Part 4's graphs; found-inequality-graph locks behind it)
    {
      const { page, ctx, errors } = await newPage(browser, { query: '?lang=es', viewport: { width: 390, height: 844 }, scale: 2 });
      const INTS = ['Simplify 3 − 13', 'Simplify −5 + 7', 'Simplify −8 − 8', 'Simplify 4 − 9', 'Simplify −2 − 7', 'Simplify 6 − 11', 'Simplify −3 + 1', 'Simplify 2 − 8'];
      for (const t0 of INTS) await tryTyped(page, t0, '100');
      const es = await openNode(page, 'found-integer-add-sub');
      ok('mastery, Spanish on a phone: the progress line in Spanish and the smaller-step message, one link (no prerequisite under a root skill), no sideways scroll',
        es.progress === '0 de 3 por tu cuenta · 0 mixtos · 0 más tarde en esta visita' && !!es.stuck && es.stuck.text === 'Probemos primero un paso más pequeño. ' + ES_SKILLS['found-plot-points'].name + ' es buena para mezclar.' && es.stuck.links.length === 1 &&
        await page.evaluate(() => document.documentElement.scrollWidth <= 390 && document.querySelector('.tree-node--suggest .tree-node__suggest').textContent === 'Intenta esta'), JSON.stringify(es));
      // stuck, the skill leaves the path: the quest names the first skill on the path without it (worked out as the page does)
      const questEs = await text(page, '#tree-quest'), nextEs = pathOnNewVisit(['found-integer-add-sub'])[0];
      ok('mastery, Spanish: the quest that named the stuck skill moves to the next skill on the path', pathOnNewVisit([]).indexOf('found-integer-add-sub') >= 0 && !!nextEs && nextEs !== 'found-integer-add-sub' &&
        !questEs.includes(ES_SKILLS['found-integer-add-sub'].name) && questEs.includes(ES_SKILLS[nextEs].name), nextEs + ': ' + questEs);
      ok('mastery, Spanish: nothing stored, no page errors', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher')) && errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // One-word classifications (extension 7): a wrong word is flagged with the engine's question and no reasons; the
  // right word opens "Why?" with radio buttons, all by keyboard; arrowing through the choices is never a pick; a reason
  // that does not fit says so in words and is marked, then the right one closes the box; Spanish words; nothing stored
  {
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = [];
    page.on('request', (rq) => { if (!/fonts\.(googleapis|gstatic)\.com|artifact\.test|cdn\.jsdelivr/.test(rq.url())) sent.push(rq.method() + ' ' + rq.url()); });
    await customProblem(page, 'Is √50 rational or irrational?');
    await page.fill('#line-0', 'rational');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    const flagged = await page.evaluate(() => ({ text: document.getElementById('feedback-body').textContent, radios: document.querySelectorAll('input[name="cl-why"]').length }));
    ok('classify: a wrong word is flagged with the engine’s question about the number, and no reasons yet', /fraction of two whole numbers/.test(flagged.text) && flagged.radios === 0 && !/\birrational\b/.test(flagged.text.replace(/rational or irrational/g, '')), JSON.stringify(flagged));
    await page.fill('#line-0', 'irrational');
    await page.click('#btn-check');
    await page.waitForSelector('input[name="cl-why"]');
    const box = await page.evaluate(() => ({
      verdict: document.querySelector('#feedback-body .verdict--ok') ? document.querySelector('#feedback-body .verdict--ok').textContent : '',
      legend: (document.querySelector('.cl-why legend') || {}).textContent,
      labels: Array.from(document.querySelectorAll('input[name="cl-why"]')).map((r) => { const l = document.querySelector('label[for="' + r.id + '"]'); return l ? l.textContent : ''; }),
      checked: document.querySelectorAll('input[name="cl-why"]:checked').length
    }));
    const right = await page.evaluate(() => window.StepCheck.check('Is √50 rational or irrational?', ['irrational']).reasons.map((x) => x.right));
    ok('classify: the right word opens "Why?" with 2–3 labeled radio buttons, none picked, and no reason holds the word', /pick the reason/.test(box.verdict) && box.legend === 'Why?' && box.labels.length >= 2 && box.labels.length <= 3 &&
      box.labels.every((l) => l && !/\b(irrational|rational)\b/i.test(l)) && box.checked === 0 && right.filter(Boolean).length === 1, JSON.stringify(box));
    // keyboard only: Tab into the group, arrows move the choice (no check happens), Tab to the button, Enter
    const wrongIdx = right.indexOf(false), rightIdx = right.indexOf(true);
    await page.focus('#cl-why-0');
    await page.keyboard.press('Space');
    for (let k = 0; k < wrongIdx; k++) await page.keyboard.press('ArrowDown');
    const afterArrows = await page.evaluate(() => ({ status: document.querySelector('.cl-why__status').textContent, tried: document.querySelectorAll('.cl-why__choice.is-tried').length }));
    ok('classify: arrowing through the reasons never checks one', afterArrows.status === '' && afterArrows.tried === 0, JSON.stringify(afterArrows));
    await tabKey(page);
    const onBtn = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-fk'));
    await page.keyboard.press('Enter');
    await page.waitForSelector('.cl-why__status:not(:empty)');
    const missed = await page.evaluate(() => ({ status: document.querySelector('.cl-why__status').textContent, role: document.querySelector('.cl-why__status').getAttribute('role'),
      tried: Array.from(document.querySelectorAll('.cl-why__choice.is-tried label')).map((l) => l.textContent), focus: document.activeElement && document.activeElement.getAttribute('data-fk') }));
    ok('classify: a reason that does not fit says so in words (role=status), is marked "(not this one)", and focus stays on the button', onBtn === 'cl-why-check' && /Not quite/.test(missed.status) && missed.role === 'status' &&
      missed.tried.length === 1 && /\(not this one\)/.test(missed.tried[0]) && missed.focus === 'cl-why-check', JSON.stringify(missed));
    await page.focus('#cl-why-' + rightIdx);
    await page.keyboard.press('Space');
    await page.focus('[data-fk="cl-why-check"]');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.cl-why.is-done');
    const done = await page.evaluate(() => ({ status: document.querySelector('.cl-why__status').textContent, chosen: Array.from(document.querySelectorAll('.cl-why__choice.is-right label')).map((l) => l.textContent),
      disabled: Array.from(document.querySelectorAll('input[name="cl-why"]')).every((r) => r.disabled), button: !!document.querySelector('[data-fk="cl-why-check"]'),
      focus: document.activeElement && document.activeElement.getAttribute('data-fk'), text: document.getElementById('feedback-body').textContent }));
    ok('classify: the right reason closes the box: said in words (a second look, kindly), marked, the choices locked', /Yes, that is the reason/.test(done.status) && /second look/.test(done.status) && done.chosen.length === 1 &&
      /\(the reason\)/.test(done.chosen[0]) && done.disabled && !done.button, JSON.stringify(done));
    ok('classify: with the button gone, keyboard focus lands on the words that say the reason fits (not the page body)', done.focus === 'cl-why-status', JSON.stringify({ focus: done.focus }));
    ok('classify: a reason that did not fit, then the right one picked alone, is not help: the solve is not "with help"', !/with help/i.test(done.text), done.text.slice(0, 400));
    // "See an example" (balanced sets): a classify problem's examples are chosen without its answer and end on both
    // words; the first one shown and "Show an easier one" / "Show a harder one" by keyboard reach them all; never the
    // student's own number; no AI example is asked for
    await page.focus('#btn-example');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#feedback-body .exm .exm-steps');
    const exNow = () => page.evaluate(() => {
      const x = document.querySelector('#feedback-body .exm'), ls = x ? Array.from(x.querySelectorAll('.exm-steps .exm-line')).map((e) => e.textContent.trim()) : [];
      return { last: ls[ls.length - 1] || '', problem: x && x.querySelector('.ex-problem') ? x.querySelector('.ex-problem').textContent : '', btns: x ? Array.from(x.querySelectorAll('button')).map((b) => b.getAttribute('data-fk')) : [],
        focus: document.activeElement ? document.activeElement.getAttribute('data-fk') : null };
    });
    let exCur = await exNow();
    const exSeen = [exCur];
    while (exCur.btns.includes('exm-easier')) { await page.focus('[data-fk="exm-easier"]'); await page.keyboard.press('Enter'); exCur = await exNow(); exSeen.push(exCur); }
    while (exCur.btns.includes('exm-harder')) { await page.focus('[data-fk="exm-harder"]'); await page.keyboard.press('Enter'); exCur = await exNow(); exSeen.push(exCur); }
    const exWordsSeen = Array.from(new Set(exSeen.map((x) => x.last))).sort();
    ok('classify: "See an example" by keyboard shows a balanced set: examples ending on both words (rational and irrational), never the student\'s own number, focus on the panel',
      exWordsSeen.join('|') === 'irrational|rational' && exSeen.every((x) => !/√50|sqrt\(50\)/.test(x.problem)) && exCur.focus === 'exm-top', JSON.stringify(exSeen));
    await page.focus('[data-fk="exm-close"]');
    await page.keyboard.press('Enter');
    // Spanish: the words, the engine's question, the reasons
    const es = (await newPage(browser, { query: '?lang=es' }));
    await customProblem(es.page, '¿Es √16 racional o irracional?');
    await es.page.fill('#line-0', 'irracional');
    await es.page.click('#btn-check');
    await es.page.waitForSelector('#feedback-body .verdict');
    const esWrong = await es.page.evaluate(() => document.getElementById('feedback-body').textContent);
    await es.page.fill('#line-0', 'racional');
    await es.page.click('#btn-check');
    await es.page.waitForSelector('input[name="cl-why"]');
    const esBox = await es.page.evaluate(() => ({ legend: document.querySelector('.cl-why legend').textContent, labels: Array.from(document.querySelectorAll('.cl-why label')).map((l) => l.textContent) }));
    ok('classify (Spanish): the engine’s question in Spanish, then "¿Por qué?" with Spanish reasons that never hold the word', /fracción de dos números enteros/.test(esWrong) && esBox.legend === '¿Por qué?' &&
      esBox.labels.some((l) => /cuadrado perfecto/.test(l)) && esBox.labels.every((l) => !/\b(racional|irracional)\b/i.test(l)), JSON.stringify({ esWrong: esWrong.slice(0, 200), esBox }));
    // the example's answer line in Spanish too (lineEs), never the English word
    await es.page.focus('#btn-example');
    await es.page.keyboard.press('Enter');
    await es.page.waitForSelector('#feedback-body .exm .exm-steps');
    const esEx = await es.page.evaluate(() => Array.from(document.querySelectorAll('#feedback-body .exm .exm-line')).map((e) => e.textContent.trim()));
    ok('classify (Spanish): the example\'s word line shows in Spanish (racional / irracional), never in English', esEx.length > 0 && /^(racional|irracional)$/.test(esEx[esEx.length - 1]) && esEx.every((l) => !/\b(rational|irrational)\b/.test(l)), JSON.stringify(esEx));
    ok('classify (Spanish): no page errors', es.errors.length === 0, es.errors.join(' | '));
    await es.ctx.close();
    // phone width: no sideways scroll with the box open
    await page.setViewportSize({ width: 320, height: 700 });
    ok('classify: the "Why?" box fits a 320 px phone with no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= 321));
    ok('classify: nothing stored but the teacher toggle, nothing sent', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0) && sent.length === 0, sent.join(' | '));
    ok('classify: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Meaning questions (Algebra 1 plan, Part 4, item 14; extension 9): the question and its choices with no markup, a
  // pick that is not the key gets a nudge (never the key) and another try, two letters are no answer, the right pick
  // opens "In your own words" (keyboard only, kept in memory, never sent), the teacher view shows the picks and their
  // words, the node panel counts first-try-right solves, Spanish, a phone, dark and forced colors, nothing stored or sent
  {
    const PD = require('../src/problems.js'), ENG = require('../src/engine.js');
    const byIdP = (id) => PD.problems.find((p) => p.id === id);
    const openPool = async (page, id) => {
      await page.click('#view-tab-practice').catch(() => {});
      await page.click('#tab-word');
      if (!(await page.$('.problem-btn[data-id="' + id + '"]'))) await page.click('#more-practice');
      await page.click('.problem-btn[data-id="' + id + '"]');
      await page.waitForSelector('#problem-line .in-opt');
    };
    const pageWords = (page) => page.evaluate(() => document.body.innerText + ' ' + Array.from(document.querySelectorAll('[aria-label],[placeholder],[title]')).map((e) => (e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('placeholder') || '') + ' ' + (e.getAttribute('title') || '')).join(' '));
    const MARKUP = /\[\s*(?:key|tag|skill|es)\b/i;
    const nodePanel = async (page, id) => {
      await page.click('#view-tab-tree');
      await treeShow(page, id);
      await treeOpen(page, id);
      return page.evaluate(() => { const d = document.getElementById('tree-details'), p = d.querySelector('.tree-status__progress'); return { count: p ? p.textContent : null, interpret: p ? p.getAttribute('data-interpret') : null, text: d.textContent }; });
    };
    const writeWords = async (page, words) => {
      await page.waitForSelector('#in-words');
      await page.focus('#in-words');
      await page.keyboard.type(words);
      await page.focus('[data-fk="in-words-save"]');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.in-words.is-saved');
    };
    const { page, ctx, errors } = await newPage(browser, { mock: true });
    const sent = [];
    page.on('request', (rq) => { if (!/fonts\.(googleapis|gstatic)\.com|artifact\.test|cdn\.jsdelivr/.test(rq.url())) sent.push(rq.method() + ' ' + rq.url()); });
    // (item 13 opens stat-scatter-association, so this skill is locked behind it: the tutor opens it for the visit first)
    await page.click('#view-tab-tree');
    await page.check('#tree-tutor');
    await treeShow(page, 'stat-correlation-causation');
    await treeOpen(page, 'stat-correlation-causation');
    await page.click('#tree-unlock');
    await page.uncheck('#tree-tutor');
    const P1 = byIdP('pool-stat-correlation-causation-2'), R1 = ENG.analyzeProblem(P1.text), key1 = R1.interpret.key;
    await openPool(page, P1.id);
    const shown = await page.evaluate(() => ({ line: document.getElementById('problem-line').textContent, opts: Array.from(document.querySelectorAll('#problem-line .in-opt')).map((o) => o.textContent.trim()),
      list: (document.querySelector('#problem-line .in-opts') || {}).getAttribute && document.querySelector('#problem-line .in-opts').getAttribute('role'), label: document.querySelector('#problem-line .in-opts').getAttribute('aria-label'),
      ph: document.getElementById('line-0').getAttribute('placeholder'), btn: document.querySelector('.problem-btn[aria-pressed="true"]').textContent }));
    ok('meaning question: the question and its 4 choices (A) to (D) as a labeled list, the markup and the key never shown', shown.opts.length === 4 && shown.opts.every((o, i) => o.indexOf('(' + 'ABCD'[i] + ')') === 0) &&
      shown.list === 'list' && shown.label === 'Choices' && !MARKUP.test(shown.line) && !/\[es\]/.test(shown.line) && shown.line.includes(R1.interpret.stem.en), JSON.stringify(shown));
    ok('meaning question: its button in the list shows the question only, and the first line asks for a letter or the words', !/\(A\)/.test(shown.btn) && shown.btn.includes(R1.interpret.stem.en) && /letter, like B/.test(shown.ph), JSON.stringify(shown));
    ok('meaning question: no markup anywhere on the page, words or labels', !MARKUP.test(await pageWords(page)));
    // a pick that is not the key: flagged with a nudge that never names the key's words or letter; no words box yet
    await page.fill('#line-0', P1.sample[0]);
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    const fb1 = await page.evaluate(() => ({ text: document.getElementById('feedback-body').textContent, box: !!document.getElementById('in-words'), wrong: !!document.querySelector('.row.is-wrong') }));
    const keyWords = R1.interpret.keyText.en;
    ok('meaning question: a pick that is not the key is flagged on line 1 with a short nudge (no named slip, which could name the key\'s meaning), never the key\'s words, and no words box yet', fb1.wrong && !fb1.box && /change together/.test(fb1.text) && !/slip with/.test(fb1.text) && !fb1.text.includes(keyWords) &&
      !ENG.leakCheck(fb1.text.replace(/Line 1[^.]*\./, ''), R1), fb1.text.slice(0, 300));
    // two letters are no answer
    await page.fill('#line-0', 'A or ' + key1);
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    ok('meaning question: two letters ("A or …") are no answer: it asks for one', /Pick just one answer/.test(await text(page, '#feedback-body')) && !(await page.$('#in-words')), await text(page, '#feedback-body'));
    // the key with words after it ("B because …") reads as the key; the words box opens; saving empty says so; keyboard only
    await page.fill('#line-0', key1 + ' because a link is not a cause');
    await page.focus('#btn-check');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#in-words');
    const box = await page.evaluate(() => ({ verdict: document.querySelector('#feedback-body .verdict').textContent, label: document.querySelector('label[for="in-words"]').textContent, note: document.getElementById('in-words-note').textContent,
      describedby: document.getElementById('in-words').getAttribute('aria-describedby'), explain: !!document.getElementById('explain-text') }));
    ok('meaning question: the key ("… because …") finishes it and opens "In your own words" with a label and a note that nothing is graded; no AI explanation box', /own words/.test(box.verdict) && box.label === 'What it means, in your own words' &&
      /Nobody grades/.test(box.note) && box.describedby === 'in-words-note' && !box.explain, JSON.stringify(box));
    await page.focus('[data-fk="in-words-save"]');
    await page.keyboard.press('Enter');
    ok('meaning question: saving with nothing written asks for a few words (role=status)', /Write a few words first/.test(await text(page, '.in-words__status')) && (await page.getAttribute('.in-words__status', 'role')) === 'status');
    const MINE = 'The two go up together but that does not mean one causes the other';
    await writeWords(page, MINE);
    const saved = await page.evaluate(() => ({ status: document.querySelector('.in-words__status').textContent, focus: document.activeElement && document.activeElement.getAttribute('data-fk'), ro: document.getElementById('in-words').readOnly }));
    ok('meaning question: the words are saved on the page, focus lands on the words saying so, and it says a second pick does not count', /Saved/.test(saved.status) && /more than one pick/.test(saved.status) && saved.focus === 'in-words-status' && saved.ro, JSON.stringify(saved));
    // the teacher view: the picks in order and their words, as text
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('meaning question: the teacher view shows the key, the picks in order and "their words", with no markup', tv.includes('Their words') && tv.includes(MINE) && tv.includes(P1.sample[0] + ', then ' + key1) && !MARKUP.test(tv), tv.slice(0, 600));
    await page.uncheck('#teacher-toggle');
    // Part 4 review: a hint asked while the saved words are on the page: the prompt to the coach holds neither the markup
    // nor the student's words (the check at the end of this block is then about real prompts)
    await page.fill('#line-0', P1.sample[0]);
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    await askHint(page);
    const hintCalls = await page.evaluate((mine) => { const c = (window.__calls || []).filter((x) => x.kind === 'hint1' || x.kind === 'hint2'); return { n: c.length, clean: c.every((x) => !/\[\s*(?:key|tag|skill)\b/i.test(x.input) && x.input.indexOf(mine) < 0) }; }, MINE);
    ok('meaning question: a hint asked after the words are saved reaches the coach with neither the markup nor the student\'s words', hintCalls.n > 0 && hintCalls.clean, JSON.stringify(hintCalls));
    // the node panel: a second pick counts toward nothing
    const n0 = await nodePanel(page, 'stat-correlation-causation');
    ok('meaning question: the node panel counts first-try-right solves with their words (0 of 2 after a second pick) and says why', n0.interpret === 'true' && /0 of 2/.test(n0.count) && /lucky guess/.test(n0.text), JSON.stringify(n0));
    // Part 4 review: a first pick that missed stays missed after leaving the problem and coming back (memory only)
    const P4 = byIdP('pool-stat-correlation-causation-5'), I4 = ENG.analyzeProblem(P4.text).interpret, miss4 = I4.letters.find((L) => L !== I4.key);
    await openPool(page, P4.id);
    await page.fill('#line-0', miss4);
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    await openPool(page, 'pool-stat-correlation-causation-8');
    await openPool(page, P4.id);
    await page.fill('#line-0', I4.key);
    await page.click('#btn-check');
    await writeWords(page, 'Things that are linked do not always cause each other');
    const back4 = await text(page, '.in-words__status');
    const n0b = await nodePanel(page, 'stat-correlation-causation');
    ok('meaning question: a first pick that missed still counts toward nothing after leaving the problem and coming back', /more than one pick/.test(back4) && !/first try/.test(back4) && /0 of 2/.test(n0b.count), JSON.stringify({ back4, n0b }));
    // two more, right on the first pick: the skill is done
    for (const id of ['pool-stat-correlation-causation-3', 'pool-stat-correlation-causation-6']) {
      const Pk = byIdP(id), kk = ENG.analyzeProblem(Pk.text).interpret;
      await openPool(page, id);
      await page.fill('#line-0', kk.keyText.en);   // the key's words this time
      await page.click('#btn-check');
      await writeWords(page, 'A link alone does not show a cause');
      ok('meaning question (' + id + '): the key\'s words finish it, and the saved note says it was the first pick', /first try/.test(await text(page, '.in-words__status')), await text(page, '.in-words__status'));
    }
    const n2 = await nodePanel(page, 'stat-correlation-causation');
    const st2 = await treeStatus(page, 'stat-correlation-causation');
    ok('meaning question: two first-try-right solves with their words finish the skill', st2 === 'done', JSON.stringify({ st2, n2 }));
    // "See an example": another question with its chosen choice, no markup, never this question
    await openPool(page, 'pool-stat-correlation-causation-9');
    await page.focus('#btn-example');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#feedback-body .exm .exm-steps');
    const ex = await page.evaluate(() => ({ problem: document.querySelector('#feedback-body .exm .ex-problem').textContent, opts: document.querySelectorAll('#feedback-body .exm .ex-problem .in-opt').length, lines: Array.from(document.querySelectorAll('#feedback-body .exm .exm-line')).map((e) => e.textContent.trim()) }));
    const R9 = ENG.analyzeProblem(byIdP('pool-stat-correlation-causation-9').text);
    ok('meaning question: "See an example" shows another question with its choices and the chosen one, no markup, never the student\'s question', ex.opts >= 3 && ex.lines.length >= 1 && !MARKUP.test(ex.problem) && !ex.problem.includes(R9.interpret.stem.en), JSON.stringify(ex));
    ok('meaning question: no AI example was asked for, and no prompt to the coach held the markup or the student\'s words', await page.evaluate((mine) => (window.__calls || []).length > 0 && (window.__calls || []).every((c) => c.kind !== 'example' && !/\[\s*key\b/i.test(c.input) && c.input.indexOf(mine) < 0), MINE));
    // a phone, dark: no sideways scroll with the choices and the box
    await page.setViewportSize({ width: 320, height: 700 });
    await page.click('#view-tab-practice').catch(() => {});
    await page.fill('#line-0', ENG.analyzeProblem(byIdP('pool-stat-correlation-causation-9').text).interpret.key);
    await page.click('#btn-check');
    await page.waitForSelector('#in-words');
    ok('meaning question: the choices and the words box fit a 320 px phone with no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= 321));
    ok('meaning question: nothing stored but the teacher toggle, nothing sent (the words stay on the page)', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0) && sent.length === 0, sent.join(' | '));
    ok('meaning question: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    // Spanish, dark and forced colors: the question and the choices in Spanish, the Spanish words of the key finish it
    const es = await newPage(browser, { query: '?lang=es', dark: true, forced: true });
    const P2 = byIdP('pool-linf-interpret-2'), R2 = ENG.analyzeProblem(P2.text);
    await openPool(es.page, P2.id);
    const esShown = await es.page.evaluate(() => ({ line: document.getElementById('problem-line').textContent, label: document.querySelector('#problem-line .in-opts').getAttribute('aria-label'), ph: document.getElementById('line-0').getAttribute('placeholder') }));
    ok('meaning question (Spanish): the question and every choice in Spanish, no English words and no markup', esShown.line.includes(R2.interpret.stem.es) && R2.interpret.options.every((o) => esShown.line.includes(o.es)) &&
      !/\b(What|does|mean|slope|the|each|for)\b/.test(esShown.line) && !MARKUP.test(esShown.line) && esShown.label === 'Opciones' && /Escribe una letra/.test(esShown.ph), JSON.stringify(esShown));
    await es.page.fill('#line-0', R2.interpret.keyText.es);
    await es.page.click('#btn-check');
    await es.page.waitForSelector('#in-words');
    ok('meaning question (Spanish): the key\'s Spanish words finish it and the words box is in Spanish', (await text(es.page, 'label[for="in-words"]')) === 'Lo que significa, con tus palabras', await text(es.page, '#feedback-body'));
    ok('meaning question (Spanish, dark, forced colors): no page errors', es.errors.length === 0, es.errors.join(' | '));
    await es.ctx.close();
  }

  // Guessable problems (Part 4 review): an association alone and a graph picked by its letter count toward done only when
  // the first check that picked was right; a later right answer is kind ("right on a later try") but counts toward
  // nothing, also after leaving the problem and coming back; a fresh problem right on the first check counts
  {
    const PD = require('../src/problems.js');
    const byIdP = (id) => PD.problems.find((p) => p.id === id);
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = [];
    page.on('request', (rq) => { if (!/fonts\.(googleapis|gstatic)\.com|artifact\.test|cdn\.jsdelivr/.test(rq.url())) sent.push(rq.method() + ' ' + rq.url()); });
    const openBank = async (id) => {
      const pr = byIdP(id);
      await page.click('#view-tab-practice').catch(() => {});
      await page.click('#tab-' + pr.topic);
      if (!(await page.$('.problem-btn[data-id="' + id + '"]'))) await page.click('#more-practice');
      await page.click('.problem-btn[data-id="' + id + '"]');
    };
    const check = async (line) => { await page.fill('#line-0', line); await page.click('#btn-check'); await page.waitForSelector('#feedback-body .verdict'); };
    const countOf = async (skill) => {
      await page.click('#view-tab-tree');
      await treeShow(page, skill);
      await treeOpen(page, skill);
      return page.evaluate(() => { const p = document.querySelector('#tree-details .tree-status__progress'); return p ? p.textContent : ''; });
    };
    const stripText = () => page.evaluate(() => { const el = document.querySelector('#tree-strip .tree-strip__text'); return el ? el.textContent : ''; });
    await page.click('#view-tab-tree');
    await page.check('#tree-tutor');
    for (const sk of ['stat-scatter-association', 'func-graph-story']) {
      await treeShow(page, sk);
      await treeOpen(page, sk);
      if (await page.$('#tree-unlock')) await page.click('#tree-unlock');
    }
    await page.uncheck('#tree-tutor');
    for (const [skill, missId, okId] of [['stat-scatter-association', 'pool-stat-scatter-association-2', 'pool-stat-scatter-association-3'], ['func-graph-story', 'pool-func-graph-story-2', 'pool-func-graph-story-5']]) {
      const before = await countOf(skill), Pm = byIdP(missId), Po = byIdP(okId);
      await openBank(missId);
      await check(Pm.sample[0]);   // the first check picks the other answer
      await openBank(okId);        // leave, then come back: the first pick still missed
      await openBank(missId);
      await check(Pm.solution[0]);
      const strip1 = await stripText(), mid = await countOf(skill);
      ok('guessable (' + skill + '): right on a later try (after leaving and coming back) is kind and counts toward nothing', !!(await page.$('#feedback-body .verdict--ok')) && /right on a later try/.test(strip1) && mid === before, JSON.stringify({ strip1, before, mid }));
      await openBank(okId);
      await check(Po.solution[0]);
      const strip2 = await stripText(), after = await countOf(skill);
      ok('guessable (' + skill + '): a problem right on its first check counts', /1 of/.test(strip2) && after !== before && /1 of/.test(after), JSON.stringify({ strip2, after }));
    }
    ok('guessable: nothing stored but the teacher toggle, nothing sent', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0) && sent.length === 0, sent.join(' | '));
    ok('guessable: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Function notation (extension 12) on the Spanish page: the problem's words in Spanish (the rules and the math as
  // written), and the graph phrase read in Spanish words
  {
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    await customProblem(page, 'f(x) = 4x − 8 and g(x) = f(x − 4). How does the graph of g compare to the graph of f?');
    const shown = (await text(page, '#problem-line')).trim();
    ok('function notation (Spanish): the problem is shown in Spanish', shown === 'f(x) = 4x − 8 y g(x) = f(x − 4). ¿Cómo se compara la gráfica de g con la de f?', shown);
    await page.fill('#line-0', 'derecha 4');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    ok('function notation (Spanish): "derecha 4" finishes it', !!(await page.$('#feedback-body .verdict--ok')), await text(page, '#feedback-body'));
    await customProblem(page, 'Simplify g(x) for f(x) = 3x − 9 and g(x) = f(x) + 2');
    const shown2 = (await text(page, '#problem-line')).trim();
    ok('function notation (Spanish): "Simplify g(x) for …" is shown whole in Spanish', shown2 === 'Simplifica g(x) para f(x) = 3x − 9 y g(x) = f(x) + 2', shown2);
    ok('function notation (Spanish): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Data lists (Part 4, item 13; extension 13): a data problem that names a plot gets it drawn under the problem from its
  // list. A box plot waits until the five numbers check out (a dot plot of the data stands in, with a note), then shows;
  // nothing in the plot names an answer (the leak guard on every word and label, no line of fit on a scatter plot); a
  // flagged line gets the engine's sentence and the named slip; Spanish words; 320 px; dark and forced colors; nothing
  // stored or sent.
  {
    const BOX = 'Make a box plot of 4, 7, 9, 12, 15, 18, 21, 24, 30. Find the five-number summary.';
    const plotOf = (page) => page.evaluate(() => {
      const el = document.getElementById('data-plot'), fig = el && el.querySelector('figure'), svg = fig && fig.querySelector('svg');
      return el ? { hidden: el.hidden, model: fig ? fig.dataset.model : null, later: fig ? fig.dataset.later : null, cap: fig ? fig.querySelector('figcaption').textContent : null,
        role: svg ? svg.getAttribute('role') : null, label: svg ? svg.getAttribute('aria-label') : '', text: fig ? fig.textContent : '', note: fig && fig.querySelector('.data-plot__later') ? fig.querySelector('.data-plot__later').textContent : '',
        fit: svg ? svg.querySelectorAll('.vz-line, .vz-curve').length : 0, dots: svg ? svg.querySelectorAll('.vz-dot').length : 0, box: svg ? svg.querySelectorAll('.vz-box').length : 0 } : null;
    });
    const leakIn = (page, problem, words) => page.evaluate(([pr, ws]) => { const P = window.StepCheck.analyzeProblem(pr); return ws.map((w) => window.StepCheck.leakCheck(w, P)).filter(Boolean).map((l) => l.form); }, [problem, words]);
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = [];
    page.on('request', (rq) => { if (!/fonts\.(googleapis|gstatic)\.com|artifact\.test|cdn\.jsdelivr/.test(rq.url())) sent.push(rq.method() + ' ' + rq.url()); });
    await customProblem(page, BOX);
    const before = await plotOf(page);
    ok('data: a box plot problem shows a dot plot of the data first, labeled (role=img, its words), with a note that the box plot waits',
      before && !before.hidden && before.model === 'dataPlot' && before.later === 'box' && before.role === 'img' && /A dot plot of 9 values/.test(before.label) && before.cap === 'Dot plot of the data' && /shows up here once your answer checks out/.test(before.note) && before.box === 0, JSON.stringify(before));
    ok('data: nothing in the waiting plot gives an answer away (the leak guard on the label and every word)', (await leakIn(page, BOX, [before.label, before.text])).length === 0 && !/22\.5|\bQ1\b|median/i.test(before.label + before.text), before.label);
    // a flagged line: the engine's sentence and the named slip
    await page.fill('#line-0', 'min = 4, Q1 = 9, median = 15, Q3 = 21, max = 30');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    const fb = await text(page, '#feedback-body');
    ok('data: quartiles with the median in both halves are flagged on line 1 with the engine\'s words and the named slip', /Line 1 gives a value that does not fit the ordered data/.test(fb) && /the halves for the quartiles/.test(fb) && !/22\.5/.test(fb), fb.slice(0, 300));
    ok('data: the box plot still waits while the work needs another look', (await plotOf(page)).model === 'dataPlot');
    await page.fill('#line-0', 'min = 4, Q1 = 8, median = 15, Q3 = 22.5, max = 30');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict--ok');
    const after = await plotOf(page);
    ok('data: once the five numbers check out, the box plot is drawn (a box, its words with the numbers), no note', after.model === 'boxPlot' && after.box === 1 && !after.note && /Smallest 4, Q1 8, median 15, Q3 22\.5, largest 30/.test(after.label) && after.cap === 'Box plot of the data', JSON.stringify(after));
    ok('data: the done message names the data', /every line matches the data/.test(await text(page, '#feedback-body')));
    // a scatter plot draws at once: the points only, no line of fit and no r, and no direction word
    const SC = 'Make a scatter plot of (1, 2), (2, 4), (3, 5), (4, 9). Describe the association.';
    await customProblem(page, SC);
    const sc = await plotOf(page);
    ok('data: a scatter plot is drawn at once: one dot per point, no line of fit, no r, no direction word', sc.model === 'scatter' && sc.dots === 4 && sc.fit === 0 && !/\br\b|positive|negative/i.test(sc.label + sc.text) && /A scatter plot of 4 points/.test(sc.label), JSON.stringify(sc));
    await page.fill('#line-0', 'negative association');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    const fb2 = await text(page, '#feedback-body');
    ok('data: the other direction is flagged with the engine\'s question about the points and named', /does not match how the points go/.test(fb2) && /the direction of the association/.test(fb2), fb2.slice(0, 300));
    // a problem with no plot named shows none
    await customProblem(page, 'Find the median of 3, 8, 5, 10, 2.');
    ok('data: a problem that names no plot shows none', (await plotOf(page)).hidden === true);
    await page.setViewportSize({ width: 320, height: 700 });
    await customProblem(page, BOX);
    ok('data: the plot fits a 320 px phone with no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= 321 && document.querySelector('#data-plot svg').getBoundingClientRect().width <= 320));
    ok('data: nothing stored but the teacher toggle, nothing sent', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0) && sent.length === 0, sent.join(' | '));
    ok('data: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    // Spanish: the problem, the caption and the note in Spanish; Spanish words on the line finish it
    const es = await newPage(browser, { query: '?lang=es' });
    await customProblem(es.page, BOX);
    const shownEs = (await text(es.page, '#problem-line')).trim(), pEs = await plotOf(es.page);
    ok('data (Spanish): the problem is shown whole in Spanish, the plot\'s caption, words and note too', shownEs === 'Haz un diagrama de caja de 4, 7, 9, 12, 15, 18, 21, 24, 30. Halla el resumen de cinco números.' &&
      pEs.cap === 'Diagrama de puntos de los datos' && /Un diagrama de puntos de 9 valores/.test(pEs.label) && /aparece aquí cuando tu respuesta esté bien/.test(pEs.note), shownEs + ' | ' + JSON.stringify(pEs));
    await es.page.fill('#line-0', 'mínimo = 4, Q1 = 8, mediana = 15, Q3 = 22.5, máximo = 30');
    await es.page.click('#btn-check');
    await es.page.waitForSelector('#feedback-body .verdict--ok');
    ok('data (Spanish): Spanish labels finish it and the box plot shows, its words in Spanish', /Mínimo 4, Q1 8, mediana 15/.test((await plotOf(es.page)).label));
    ok('data (Spanish): no page errors', es.errors.length === 0, es.errors.join(' | '));
    await es.ctx.close();
    // dark mode and forced colors: the box and the bars keep an edge
    for (const mode of [{ dark: true }, { forced: true }]) {
      const m = await newPage(browser, mode);
      await customProblem(m.page, 'Make a histogram of 12, 15, 21, 24, 28, 30, 35 with intervals 10–19, 20–29 and 30–39. Find the mean.');
      const hs = await m.page.evaluate(() => { const b = document.querySelector('#data-plot .vz-bar'); const cs = b && getComputedStyle(b); return b ? { stroke: cs.stroke, width: cs.strokeWidth, n: document.querySelectorAll('#data-plot .vz-bar').length } : null; });
      ok('data (' + (mode.dark ? 'dark' : 'forced colors') + '): a histogram that does not show the answer draws at once, each bar with a visible edge', hs && hs.n === 3 && hs.stroke !== 'none' && parseFloat(hs.width) > 0, JSON.stringify(hs));
      ok('data (' + (mode.dark ? 'dark' : 'forced colors') + '): no page errors', m.errors.length === 0, m.errors.join(' | '));
      await m.ctx.close();
    }
  }

  // Graphs (Part 4, item 15a; extension 6) on the typed sheet: a graph problem is answered by typed lines (the grid comes
  // next); the finished message is the graph's own, a slip gets its named sentence, and on the Spanish page the problem is
  // shown in Spanish and Spanish lines are read the same way
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await customProblem(page, 'Graph y > 2x − 1.');
    await page.fill('#line-0', 'solid line y = 2x − 1, shaded above');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    const fb0 = await text(page, '#feedback-body');
    ok('graphs: a solid line for > is flagged on line 1, with the kind of slip named', !(await page.$('#feedback-body .verdict--ok')) && /dashed or a solid boundary line|boundary line that does not fit/i.test(fb0), fb0.slice(0, 300));
    await page.fill('#line-0', 'dashed line y = 2x − 1, shaded above');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict--ok');
    ok('graphs: the typed description finishes it, with the graph\'s finished words', (await text(page, '#feedback-body')).includes('Every line fits the graph'), (await text(page, '#feedback-body')).slice(0, 300));
    await customProblem(page, 'The graph of f is the segment from (−2, 1) to (3, 6), with closed dots at both ends. State the domain and range.');
    await page.fill('#line-0', 'domain: −2 ≤ x ≤ 3; range: [1, 6]');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    ok('graphs: a graph shown in words is read, its domain and range typed in two notations', !!(await page.$('#feedback-body .verdict--ok')), await text(page, '#feedback-body'));
    ok('graphs: nothing stored', await page.evaluate(() => { try { return Object.keys(localStorage).every((k) => /teacher|view/i.test(k)); } catch (e) { return true; } }));
    ok('graphs: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    await customProblem(page, 'Graph y = x² − 4x + 3. Label the vertex, the zeros and the y-intercept.');
    const shown = (await text(page, '#problem-line')).trim();
    ok('graphs (Spanish): the problem is shown in Spanish', shown === 'Grafica y = x² − 4x + 3. Marca el vértice, los ceros y el intercepto con el eje y.', shown);
    await page.fill('#line-0', 'vértice (2, −1); ceros (1, 0), (3, 0); intercepto con el eje y (0, 3)');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict');
    ok('graphs (Spanish): the labeled key points in Spanish finish it', !!(await page.$('#feedback-body .verdict--ok')) && (await text(page, '#feedback-body')).includes('Cada línea va con la gráfica'), await text(page, '#feedback-body'));
    await customProblem(page, 'Plot the point that is 3 units to the right of the origin and 2 units down.');
    const shown2 = (await text(page, '#problem-line')).trim();
    ok('graphs (Spanish): a plot problem is shown in Spanish', shown2 === 'Ubica el punto que está 3 unidades a la derecha del origen y 2 unidades hacia abajo.', shown2);
    ok('graphs (Spanish): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Data and graph answers on the Spanish page (Part 4 review): a warm-up answer shown after a skip and the level-5 full
  // solution of a bank problem are in Spanish words (StepCheck.dataPhrase, StepCheck.graphPhrase), the math as written,
  // never an English word
  {
    const PD = require('../src/problems.js');
    const EN_WORDS = /\b(?:mode|median|mean|range|IQR|lower|upper|half|min|max|minimum|maximum|strong|moderate|weak|positive|negative|association|point|at|dashed|solid|line|shaded|above|below|through|and)\b/;
    const openBank = async (page, id) => {
      const p = PD.problems.find((q) => q.id === id);
      await page.click('#tab-' + p.topic);
      if (!(await page.$('.problem-btn[data-id="' + id + '"]'))) await page.click('#more-practice');
      await page.click('.problem-btn[data-id="' + id + '"]');
    };
    const toSolution = async (page) => {
      await page.click('#btn-sample');
      await page.click('#btn-check');
      await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]'); await page.waitForSelector('[data-fk="hint-1"]');
      await page.click('[data-fk="still-stuck"]'); await page.waitForSelector('[data-fk="hint-2"]');
      await page.click('[data-fk="show-example"]'); await page.waitForSelector('[data-fk="hint-3"]');
      await page.click('[data-fk="guide-step"]'); await page.waitForSelector('[data-fk="hint-4"]');
      await page.click('[data-fk="show-solution"]'); await page.waitForSelector('[data-fk="hint-5"]');
      return page.evaluate(() => Array.from(document.querySelectorAll('[data-fk="hint-5"] ol li')).map((li) => li.textContent));
    };
    // a warm-up opened by two more tries that don't work, then skipped through: the answers shown
    const warmShown = async (page, problem, tries) => {
      await customProblem(page, problem);
      for (const line of tries) { await page.fill('#line-0', line); await page.click('#btn-check'); }
      await page.waitForSelector('#warm-input');
      return (await warmThrough(page)).map((s) => s.split('|')[1].replace(/^\s*Respuesta\s*/, '').trim());
    };
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    // the level-5 solution of a box plot (lower half, five-number summary) and of a point on a number line
    await openBank(page, 'pool-stat-box-plot-2');
    const dSol = await toSolution(page);
    ok('es answers: the full solution of a data problem is in Spanish words ("mitad inferior", "mínimo", "mediana", "máximo"), never English',
      dSol.length === 3 && dSol[1].includes('mitad inferior: 4, 14, 15') && dSol[2].includes('mínimo = 4, Q1 = 14, mediana = 16, Q3 = 20, máximo = 26') && dSol.every((l) => !EN_WORDS.test(l)), JSON.stringify(dSol));
    await openBank(page, 'pool-found-plot-points-3');
    const gSol = await toSolution(page);
    ok('es answers: the full solution of a point on a number line reads "punto en −6", never English', gSol.length === 1 && gSol[0].includes('punto en −6') && gSol.every((l) => !EN_WORDS.test(l)), JSON.stringify(gSol));
    // the warm-up answers of a data slip (the median of a list not put in order) and a graph slip (a solid line for >)
    const dWarm = await warmShown(page, 'Find the median of 9, 2, 8, 4, 5.', ['median = 8', 'mediana = 8', 'la mediana = 8']);
    ok('es answers: the warm-up answers of a data slip are in Spanish ("mediana = …"), never English', dWarm.length === 3 && dWarm.every((a) => /^mediana = \d+$/.test(a)), JSON.stringify(dWarm));
    const gWarm = await warmShown(page, 'Graph y > x + 1.', ['solid line y = x + 1, shaded above', 'línea continua y = x + 1, sombreado arriba', 'solid line y = x + 1, shaded above ']);
    ok('es answers: the warm-up answers of a graph slip are in Spanish ("línea discontinua …, sombreado …"), never English', gWarm.length === 3 && gWarm.every((a) => /^línea (?:discontinua|continua) .*, sombreado/.test(a) && !EN_WORDS.test(a)), JSON.stringify(gWarm));
    ok('es answers: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------ 4q grid. Part 4, item 15b (extension 6): the grid on the page
  // A graph problem gets a grid (or a number line) under the sheet. Keyboard only: arrows move the cursor (read out in a
  // live region), Enter places a point, the toggles say aria-pressed, "Write this line" writes the engine's words as the
  // next line and the normal check runs; Escape goes back to the sheet. A mouse click places a point too. A read or
  // choose problem shows only the graph it gives (role img, the problem's words, no answer). Spanish, 320 px, dark and
  // forced colors; nothing stored or sent.
  {
    const ENG = require('../src/engine.js');
    const { page, ctx, errors } = await newPage(browser, {});
    const sent = [];
    page.on('request', (rq) => { if (!/fonts\.(googleapis|gstatic)\.com|artifact\.test|cdn\.jsdelivr/.test(rq.url())) sent.push(rq.method() + ' ' + rq.url()); });
    const gridState = () => page.evaluate(() => ({
      hidden: document.getElementById('grid-panel').hidden,
      lines: Array.from(document.querySelectorAll('.line-input')).map((i) => i.value),
      status: (document.getElementById('gd-status') || {}).textContent || '',
      marks: Array.from(document.querySelectorAll('#gd-board circle[data-value]')).map((c) => c.getAttribute('data-value')),
      label: (document.querySelector('#gd-board svg') || { getAttribute: () => '' }).getAttribute('aria-label'),
      focus: document.activeElement ? (document.activeElement.id || document.activeElement.getAttribute('data-fk')) : null,
      ok: !!document.querySelector('#feedback-body .verdict--ok'), fb: document.getElementById('feedback-body').textContent
    }));
    await customProblem(page, 'Graph y = 2x + 1.');
    let st = await gridState();
    ok('4q grid: a graph problem shows the grid under the sheet, with role application, a label and an empty picture', !st.hidden && !!(await page.$('#gd-board[role="application"][aria-label][tabindex="0"]')) && /No points yet/.test(st.label) && /from −10 to 10/.test(st.label), JSON.stringify(st));
    // keyboard only: Tab from the sheet's last control reaches the board
    await page.focus('#line-0');
    let tabs = 0;
    while (tabs < 40 && (await page.evaluate(() => document.activeElement && document.activeElement.id)) !== 'gd-board') { await tabKey(page); tabs++; }
    ok('4q grid: Tab reaches the grid', (await page.evaluate(() => document.activeElement.id)) === 'gd-board', 'tabs ' + tabs);
    for (const k of ['ArrowUp', 'Enter', 'ArrowRight', 'ArrowUp', 'ArrowUp']) await page.keyboard.press(k);
    st = await gridState();
    ok('4q grid: the arrows move the cursor and the live region reads where it is', /^At \(1, 3\)\.\s?$/.test(st.status) && st.marks.join('|') === '(0, 1)' && !!(await page.$('#gd-status[role="status"][aria-live="polite"]')), JSON.stringify(st));
    await page.keyboard.press('Enter');
    st = await gridState();
    ok('4q grid: Enter places a point and says so; the picture\'s words name the student\'s points', /^Point placed at \(1, 3\)\.\s?$/.test(st.status) && st.marks.join('|') === '(0, 1)|(1, 3)' && /Your points: \(0, 1\), \(1, 3\)\./.test(st.label) && !!(await page.$('#gd-board .gd-userline')), JSON.stringify(st));
    await tabKey(page);
    ok('4q grid: the next Tab lands on "Write this line"', (await page.evaluate(() => document.activeElement.getAttribute('data-fk'))) === 'gd-write');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#feedback-body .verdict');
    st = await gridState();
    ok('4q grid: "Write this line" writes the engine\'s words on line 1, the check runs and the engine finishes it', st.lines.join('|') === 'through (0, 1) and (1, 3)' && st.ok && /Line 1 written: through \(0, 1\) and \(1, 3\)\./.test(st.status) && ENG.check('Graph y = 2x + 1.', st.lines).state === 'complete', JSON.stringify(st));
    await page.focus('#gd-board');
    await page.keyboard.press('Escape');
    ok('4q grid: Escape goes back to the sheet', (await page.evaluate(() => document.activeElement.id)) === 'line-0');
    // half squares (Part 4 review): a crossing at a half gets the usual whole-square grid, so neither the window nor the
    // square tells the answer; Shift with an arrow moves half a square, and the help words and the board's label say so
    await customProblem(page, 'Graph y = x + 1 and y = −x + 2. Where do the lines cross?');
    st = await gridState();
    ok('4q grid: a crossing at a half gets the usual −10 to 10 grid of whole squares', /from −10 to 10/.test(st.label) && /One square is 1 across and 1 up/.test(st.label) && !/0\.5/.test(st.label), st.label);
    await page.focus('#gd-board');
    for (const k of ['Shift+ArrowRight', 'ArrowUp', 'Shift+ArrowUp']) await page.keyboard.press(k);
    st = await gridState();
    const halfWords = await page.evaluate(() => [document.getElementById('gd-help').textContent, document.getElementById('gd-board').getAttribute('aria-label')]);
    ok('4q grid: Shift with an arrow moves half a square; the help and the board\'s label say so', /^At \(0\.5, 1\.5\)\.\s?$/.test(st.status) && /hold Shift to move half a square/.test(halfWords[0]) && /Shift with an arrow moves half a square/.test(halfWords[1]), JSON.stringify([st.status, halfWords]));
    await page.keyboard.press('Enter');
    await page.click('[data-fk="gd-write"]');
    await page.waitForSelector('#feedback-body .verdict');
    st = await gridState();
    ok('4q grid: the half point placed by Shift is written in the engine\'s words and finishes it', st.lines.join('|') === '(0.5, 1.5)' && st.ok, JSON.stringify(st.lines));
    // a boundary: two points, then the toggles by keyboard (aria-pressed), then the line; a slip is the engine's to flag
    await customProblem(page, 'Graph y > 2x − 1.');
    await page.focus('#gd-board');
    for (const k of ['ArrowDown', 'Enter', 'ArrowRight', 'ArrowUp', 'ArrowUp', 'Enter']) await page.keyboard.press(k);
    await page.focus('[data-fk="gd-style-solid"]');
    await page.keyboard.press('Enter');
    await page.focus('[data-fk="gd-shade-above"]');
    await page.keyboard.press('Space');
    const pressed = await page.evaluate(() => Array.from(document.querySelectorAll('.gd-toggle')).map((b) => b.getAttribute('data-fk') + '=' + b.getAttribute('aria-pressed')).join(' '));
    ok('4q grid: the toggles say aria-pressed, and focus stays on the toggle pressed', pressed === 'gd-style-dashed=false gd-style-solid=true gd-shade-above=true gd-shade-below=false' && (await page.evaluate(() => document.activeElement.getAttribute('data-fk'))) === 'gd-shade-above', pressed);
    ok('4q grid: the picture shades the side and says so in words', !!(await page.$('#gd-board polygon.gd-shade')) && /The line is solid\. Shaded above the line\./.test((await gridState()).label));
    await page.click('[data-fk="gd-write"]');
    await page.waitForSelector('#feedback-body .verdict');
    st = await gridState();
    ok('4q grid: a solid line for > is written as it is and the engine flags line 1 (the grid never judges)', st.lines[0] === 'solid line y = 2x − 1, shaded above' && !st.ok && /dashed or a solid boundary line|boundary line/i.test(st.fb), JSON.stringify(st).slice(0, 400));
    await page.click('[data-fk="gd-style-dashed"]');
    await page.click('[data-fk="gd-write"]');
    await page.waitForSelector('#feedback-body .verdict');
    st = await gridState();
    ok('4q grid: the dashed line goes on as the next line (line 2) and the check runs; line 1 stays flagged until the student changes it', st.lines.join('|') === 'solid line y = 2x − 1, shaded above|dashed line y = 2x − 1, shaded above' && !st.ok &&
      (await page.evaluate(() => document.getElementById('row-0').classList.contains('is-wrong'))), JSON.stringify(st.lines));
    await page.click('#row-0 .row-del');
    await page.click('#btn-check');
    await page.waitForSelector('#feedback-body .verdict--ok');
    ok('4q grid: with line 1 taken away, the grid\'s dashed line finishes it', (await gridState()).lines.join('|') === 'dashed line y = 2x − 1, shaded above');
    // the mouse: a click on the grid point (2, 3) places it
    await customProblem(page, 'Plot the point (2, 3).');
    await page.$eval('#gd-board', (e) => e.scrollIntoView({ block: 'center' }));
    const spot = await page.evaluate(() => {
      const svg = document.querySelector('#gd-board svg'), r = svg.getBoundingClientRect(), k = r.width / svg.viewBox.baseVal.width;
      const axes = Array.from(svg.querySelectorAll('line.gd-axis')), hor = axes.find((l) => l.getAttribute('y1') === l.getAttribute('y2')), ver = axes.find((l) => l.getAttribute('x1') === l.getAttribute('x2'));
      const ax = Number(ver.getAttribute('x1')), ay = Number(hor.getAttribute('y1'));
      const xs = Array.from(svg.querySelectorAll('line.gd-gridline')).filter((l) => l.getAttribute('x1') === l.getAttribute('x2')).map((l) => Number(l.getAttribute('x1'))).sort((a, b) => a - b);
      const ys = Array.from(svg.querySelectorAll('line.gd-gridline')).filter((l) => l.getAttribute('y1') === l.getAttribute('y2')).map((l) => Number(l.getAttribute('y1'))).sort((a, b) => a - b);
      const sx = xs.find((x) => x > ax) - ax, sy = ay - ys.filter((y) => y < ay).pop();
      return { x: r.left + (ax + 2 * sx) * k, y: r.top + (ay - 3 * sy) * k };
    });
    await page.mouse.click(spot.x, spot.y);
    st = await gridState();
    ok('4q grid: a mouse click places the point under it and focus moves to the grid', st.marks.join('|') === '(2, 3)' && st.focus === 'gd-board' && /Point placed at \(2, 3\)/.test(st.status), JSON.stringify(st));
    await page.click('[data-fk="gd-write"]');
    await page.waitForSelector('#feedback-body .verdict--ok');
    ok('4q grid: written by mouse, "(2, 3)" finishes it', (await gridState()).lines.join('|') === '(2, 3)');
    // a read problem: only the graph it gives, labeled with its words; no grid, no answer, no key point marked
    const readText = 'The graph of f is the parabola y = −x² + 4x. Find the zeros and the y-intercept.';
    await customProblem(page, readText);
    const rd = await page.evaluate(() => ({ board: !!document.getElementById('gd-board'), figs: document.querySelectorAll('#grid-panel figure svg[role="img"]').length,
      label: (document.querySelector('#grid-panel figure svg') || { getAttribute: () => '' }).getAttribute('aria-label'), dots: document.querySelectorAll('#grid-panel figure circle').length,
      texts: Array.from(document.querySelectorAll('#grid-panel figure text')).map((x) => x.textContent), title: (document.querySelector('#grid-panel h3') || {}).textContent }));
    const rdP = ENG.analyzeProblem(readText);
    ok('4q grid: a read problem draws the graph it gives (role img, its own words as the label) with no grid, no dot and only tick numbers and axis names', !rd.board && rd.figs === 1 && rd.title === 'The graph in the problem' &&
      rd.label === 'The graph from the problem: The graph of f is the parabola y = −x² + 4x.' && rd.dots === 0 && rd.texts.every((x) => /^[−\d.]+$|^[xy]$/.test(x)), JSON.stringify(rd));
    ok('4q grid: the read picture\'s label gives no answer away (the engine\'s leak guard)', !ENG.leakCheck(rd.label.replace('The graph of f is the parabola y = −x² + 4x.', ''), rdP) && !/\(0, 0\)|\(4, 0\)/.test(rd.label + rd.texts.join(' ')), rd.label);
    await customProblem(page, 'Which graph shows y = 2x + 5? A: the line through (0, 5) and (2, 6). B: the line through (0, 5) and (1, 7). C: the line through (5, 0) and (6, 2).');
    const ch = await page.evaluate(() => Array.from(document.querySelectorAll('#grid-panel figure')).map((f) => f.getAttribute('data-letter') + ':' + f.querySelector('svg').getAttribute('aria-label')));
    ok('4q grid: a choose problem draws each graph labeled with its letter and its own words', ch.length === 3 && ch[0] === 'A:Graph A: the line through (0, 5) and (2, 6)' && ch[2] === 'C:Graph C: the line through (5, 0) and (6, 2)', JSON.stringify(ch));
    // a problem that is not a graph: no panel
    await customProblem(page, 'Solve 2x + 3 = 11');
    ok('4q grid: a problem that is not a graph has no grid', (await gridState()).hidden);
    // phone width: the grid scales, no sideways scroll
    await customProblem(page, 'Graph y = 12x + 21 and y = 15x. Where do the lines cross?');
    await page.setViewportSize({ width: 320, height: 700 });
    await customProblem(page, 'Graph y = 4x + 7 and y = −2x + 37. Where do the lines cross?');
    const phone = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, board: document.getElementById('gd-board').getBoundingClientRect().width, svg: document.querySelector('#gd-board svg').getBoundingClientRect().right, panel: document.getElementById('grid-panel').getBoundingClientRect().right }));
    ok('4q grid: at 320 px the grid fits its panel with no sideways scroll', phone.sw <= 321 && phone.svg <= phone.panel + 0.5, JSON.stringify(phone));
    await page.focus('#gd-board');
    await page.keyboard.press('Home');
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    for (let i = 0; i < 5; i++) await page.keyboard.press('PageUp');
    for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await page.click('[data-fk="gd-write"]');
    await page.waitForSelector('#feedback-body .verdict');
    st = await gridState();
    ok('4q grid: on a phone, Page Up and the arrows reach the crossing (5, 27) and it finishes', st.lines.join('|') === '(5, 27)' && st.ok, JSON.stringify(st).slice(0, 300));
    ok('4q grid: nothing stored but the teacher toggle, nothing sent', await page.evaluate(() => Object.keys(localStorage).every((k) => k === 'stepcheck-teacher') && sessionStorage.length === 0) && sent.length === 0, sent.join(' | '));
    ok('4q grid: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    // Spanish: the number line by keyboard, its labels, its status and the line it writes in Spanish
    const { page, ctx, errors } = await newPage(browser, { query: '?lang=es' });
    await customProblem(page, 'Graph x ≥ −2 on a number line.');
    const es0 = await page.evaluate(() => ({ title: document.querySelector('#grid-panel h3').textContent, aria: document.getElementById('gd-board').getAttribute('aria-label'),
      btns: Array.from(document.querySelectorAll('#grid-panel button')).map((b) => b.textContent), label: document.querySelector('#gd-board svg').getAttribute('aria-label') }));
    ok('4q grid (Spanish): the number line\'s title, keys, buttons and words are in Spanish', es0.title === 'Grafícalo en la recta numérica' && /^Recta numérica\./.test(es0.aria) && /Mayús con una flecha mueve media marca/.test(es0.aria) &&
      es0.btns.join('|') === 'Círculo abierto|Punto cerrado|Sombrear a la izquierda|Sombrear a la derecha|Escribir esta línea|Borrar la cuadrícula' && /^Una recta numérica de −10 a 10\./.test(es0.label), JSON.stringify(es0));
    await page.focus('#gd-board');
    for (const k of ['Home', 'ArrowLeft', 'ArrowLeft', 'ArrowUp', 'Enter']) await page.keyboard.press(k);
    const said = await page.evaluate(() => document.getElementById('gd-status').textContent);
    await page.focus('[data-fk="gd-dot-closed"]'); await page.keyboard.press('Enter');
    await page.focus('[data-fk="gd-shade-right"]'); await page.keyboard.press('Enter');
    await page.focus('[data-fk="gd-write"]'); await page.keyboard.press('Enter');
    await page.waitForSelector('#feedback-body .verdict');
    const es1 = await page.evaluate(() => ({ line: document.getElementById('line-0').value, ok: !!document.querySelector('#feedback-body .verdict--ok'), fb: document.getElementById('feedback-body').textContent, status: document.getElementById('gd-status').textContent,
      ray: !!document.querySelector('#gd-board .gd-ray'), label: document.querySelector('#gd-board svg').getAttribute('aria-label') }));
    ok('4q grid (Spanish): placing reads "Punto puesto en −2", the line written is Spanish and the engine finishes it', /^Punto puesto en −2\.\s?$/.test(said) && es1.line === 'punto cerrado en −2, sombreado a la derecha' && es1.ok && es1.fb.includes('Cada línea va con la gráfica') && /^Línea 1 escrita/.test(es1.status) &&
      es1.ray && /Un punto cerrado en −2\. Sombreado a la derecha\./.test(es1.label), JSON.stringify({ said, es1 }));
    await customProblem(page, 'The table shows f and g. x: 0, 1, 2, 3, 4; f(x): 0, 3, 6, 9, 12; g(x): 8, 7, 6, 5, 4. For what x is f(x) = g(x)?');
    const es2 = await page.evaluate(() => Array.from(document.querySelectorAll('#grid-panel figure svg')).map((s) => s.getAttribute('aria-label')));
    ok('4q grid (Spanish): a table problem draws its table with the problem\'s Spanish words, and keeps the grid', es2.length === 1 && /^La tabla del problema: La tabla muestra f y g\./.test(es2[0]) && !/\?/.test(es2[0]) && !!(await page.$('#gd-board')), JSON.stringify(es2));
    ok('4q grid (Spanish): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  for (const mode of ['dark', 'forced']) {
    const { page, ctx, errors } = await newPage(browser, mode === 'dark' ? { dark: true } : { forced: true });
    await customProblem(page, 'Graph y ≤ x + 1.');
    await page.focus('#gd-board');
    for (const k of ['ArrowUp', 'Enter', 'ArrowRight', 'ArrowUp', 'Enter']) await page.keyboard.press(k);
    await page.click('[data-fk="gd-shade-below"]');
    const look = await page.evaluate(() => {
      const cs = (sel, p) => { const e = document.querySelector(sel); return e ? getComputedStyle(e)[p] : null; };
      const probe = document.createElement('span'); probe.style.color = 'Highlight'; document.body.appendChild(probe); const hl = getComputedStyle(probe).color; probe.remove();
      return { plot: cs('#gd-board .gd-plot', 'fill'), sheet: getComputedStyle(document.body).getPropertyValue('--sheet').trim(), mark: cs('#gd-board .gd-mark', 'fill'), shade: cs('#gd-board .gd-shade', 'fill'), boundary: cs('#gd-board .gd-boundary', 'stroke'), hl,
        pressed: cs('[data-fk="gd-shade-below"]', 'borderTopColor'), check: getComputedStyle(document.querySelector('[data-fk="gd-shade-below"]'), '::before').content };
    });
    if (mode === 'dark') ok('4q grid (dark): the grid takes the dark colors', look.plot === 'rgb(21, 28, 38)' && look.mark !== 'rgb(36, 69, 196)' && look.check.includes('✓'), JSON.stringify(look));
    else ok('4q grid (forced colors): marks, boundary and shading use the system highlight, and a pressed toggle keeps its check mark', look.mark === look.hl && look.boundary === look.hl && look.shade === look.hl && look.check.includes('✓'), JSON.stringify(look));
    ok('4q grid (' + mode + '): no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ------------------------------------------------ 4s. Part B: "My own problem" and naming the skills on the tree
  await ownChecks(browser);

  // ------------------------------------------------ 4t. Used skills light up on "What you just practiced"
  await usedChecks(browser);

  // ------------------------------------------------ 4u. The skills a problem used count toward finishing them (step K)
  await usedCreditChecks(browser);

  // ------------------------------------------------ 4v. The quick check-up (step N): cards, Start here, region checks
  await quickChecks(browser);
  await handoffShortChecks(browser);

  // ------------------------------------------------ 4w. "Find the mistake" (six improvements, Part 1, item 3)
  await findChecks(browser);
  await speakChecks(browser);
  await glossChecks(browser);
  await reviewChecks(browser);

  // ------------------------------------------------ the skill tree explorer (dist/tree-explorer.html)
  await explorerChecks(browser);

  await finish();
})().catch(async (e) => {
  console.error(e);
  results.filter((r) => !r.pass).forEach((r) => console.log('FAIL ' + r.name + '  -- ' + String(r.detail).slice(0, 300)));
  process.exitCode = 1;
  if (browser) await browser.close().catch(() => {});
});
