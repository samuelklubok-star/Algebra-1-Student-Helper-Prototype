#!/usr/bin/env node
/*
 * Screenshots for a design review (dev only; not part of `npm test` or the build).
 *
 *     node scripts/design-shots.js <outDir> [--only=name,name,...] [--looks=390-light-en,...] [--jobs=3] [--no-voice] [--list]
 *
 * Drives the BUILT pages (run `npm run build` first): dist/standalone.html for the student app, and server/index.js
 * started in this process on a free port (with a temporary classes file, deleted at the end) for the class server's
 * student page and the Teacher app at /teacher. Writes one PNG per scenario and look (full page, device scale 1) and
 * `index.md`, which lists every shot: file, screen, width, theme, language, the state it shows and how it got there.
 * A scenario whose state sits further down a long page also gets a window-sized `--view.png` scrolled to it.
 * A step that fails is written into index.md (and the shot is still taken, marked FAILED) and the run goes on.
 *
 * The same scenarios can be run again after a redesign: the page is driven only by stable ids, `data-fk` hooks and
 * data attributes, never by the words on screen. What is fixed, as test/e2e.js fixes it for the screen-reader snapshots:
 * Math.random and the date (ARIA_FIX: 2026-11-10, 10:00), math.js and the fonts served locally (Bricolage Grotesque and
 * Atkinson Hyperlegible Next from DESIGN_FONTS when it is set, else their size-adjusted fallbacks, as in test/e2e.js), a device voice for
 * "Read aloud" (the mocked speechSynthesis the snapshots use; --no-voice: none, NO_SPEECH), and Claude's `sample`
 * capability mocked where a scenario shows the AI coach (long two-sentence hints). The page opens on
 * the check-up (diagnostic.openOnLoad); the scenarios that are not about it turn that off (NO_OPEN_CHECKUP). The
 * scenarios that pick a bank problem outside the skills a new student has open turn off Practice's "open skills only"
 * (NO_OPEN_ONLY). Everything else is the page as a student meets it: the fold, the asking steps, no teacher link.
 * The Teacher app's pages are not given the fixed date (the server counts by the real day).
 *
 * Each scenario runs at 390, 768 and 1440 px light, 390 and 1440 px dark, and 390 px Spanish (?lang=es), unless it says
 * otherwise (the Teacher app is English only). Nothing here is required by any test; it only reads the repository.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const CHROMIUM = '/opt/pw-browsers/chromium';

const args = process.argv.slice(2);
const OUT = args.find((a) => !a.startsWith('--'));
const ONLY = ((args.find((a) => a.startsWith('--only=')) || '').slice(7)).split(',').map((s) => s.trim()).filter(Boolean);
const JOBS = Math.max(1, Number((args.find((a) => a.startsWith('--jobs=')) || '--jobs=3').slice(7)) || 3);
const LIST = args.includes('--list');
const NO_VOICE = args.includes('--no-voice');
const TOP = args.includes('--top');   // also the first window of each page, as it opens (file--top.png)
const LOOKS = ((args.find((a) => a.startsWith('--looks=')) || '').slice(8)).split(',').map((s) => s.trim()).filter(Boolean);   // e.g. 1440-light-en

const PROBLEMS = require(path.join(ROOT, 'src/problems.js'));
const FIND = require(path.join(ROOT, 'src/find.js'));
const SKILL_UNIT = Object.fromEntries(require(path.join(ROOT, 'data/skills.json')).map((s) => [s.id, s.unit]));
const byId = Object.fromEntries(PROBLEMS.problems.map((p) => [p.id, p]));

// ------------------------------------------------------------------ what test/e2e.js does, copied (not required)
const STANDALONE = path.join(ROOT, 'dist', 'standalone.html');
const MATHJS = path.join(ROOT, 'node_modules/mathjs/lib/browser/math.js');
const CDN_HEADERS = { 'access-control-allow-origin': '*' };
// The two web faces (Bricolage Grotesque, Atkinson Hyperlegible Next) are served to no test: test/e2e.js
// measures their size-adjusted fallbacks. For screenshots that show the real type, point DESIGN_FONTS at a folder that
// holds the @fontsource packages unpacked (e.g. `npm pack @fontsource/bricolage-grotesque @fontsource/atkinson-hyperlegible-next`
// and each .tgz unpacked into <folder>/<package name>/package); without it the shots use the fallbacks, as the tests do.
const DESIGN_FONTS = process.env.DESIGN_FONTS || '';
const FONT_FILES = {};
[['Bricolage Grotesque', 'bricolage-grotesque'], ['Atkinson Hyperlegible Next', 'atkinson-hyperlegible-next']].forEach(([fam, slug]) => [400, 600, 700].forEach((w) => ['normal', 'italic'].forEach((st) => {
  if (!DESIGN_FONTS) return;
  // a face's files: the unpacked package in DESIGN_FONTS, else the installed @fontsource package (both faces are devDependencies)
  const dir = fs.readdirSync(DESIGN_FONTS).find((d) => d.indexOf(slug) >= 0 && fs.existsSync(path.join(DESIGN_FONTS, d, 'package', 'files')));
  const name = slug + '-latin-' + w + '-' + st + '.woff2', own = path.join(ROOT, 'node_modules', '@fontsource', slug, 'files', name);
  const file = dir ? path.join(DESIGN_FONTS, dir, 'package', 'files', name) : fs.existsSync(own) ? own : null;
  if (file && fs.existsSync(file)) FONT_FILES[fam + '|' + w + '|' + st] = { fam, w, st, file, rel: slug + '-' + w + '-' + st + '.woff2' };
})));
const fontCss = Object.keys(FONT_FILES).map((k) => FONT_FILES[k])
  .map(({ fam, w, st, rel }) => `@font-face{font-family:'${fam}';font-weight:${w};font-style:${st};font-display:swap;src:url(https://fonts.gstatic.com/local/${rel}) format('woff2')}`).join('\n');
const fontFileOf = (rel) => { const k = Object.keys(FONT_FILES).find((x) => FONT_FILES[x].rel === rel); return k ? FONT_FILES[k].file : null; };

// Math.random a fixed run of numbers, the clock from 2026-11-10 10:00 on (test/e2e.js ARIA_FIX)
const ARIA_FIX = '(() => { let s = 20261110; Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; ' +
  'const Real = Date, t0 = Real.now(), base = new Real(2026, 10, 10, 10, 0, 0).getTime(), now = () => base + (Real.now() - t0); ' +
  'function Fixed(...a) { return new.target ? (a.length ? new Real(...a) : new Real(now())) : new Real(now()).toString(); } ' +
  'Fixed.prototype = Real.prototype; Fixed.now = now; Fixed.parse = Real.parse; Fixed.UTC = Real.UTC; window.Date = Fixed; })();';
const NO_SPEECH = '(() => { try { Object.defineProperty(window, "speechSynthesis", { configurable: true, get() { return undefined; } }); } catch (e) { /* as it is */ } })();';
// a device with its own English and Spanish voices (test/e2e.js speakMock('mixed'), as the screen-reader snapshots use):
// the "Read aloud" buttons show, as on most phones and laptops. Nothing is spoken (headless). --no-voice: NO_SPEECH instead
// (the "Read aloud needs a voice" line).
const DEVICE_VOICES = `(() => {
  const V = (name, lang, local, def) => ({ name, lang, localService: local, default: !!def, voiceURI: name });
  const voices = [V('Cloud English', 'en-US', false, true), V('Cloud Spanish', 'es-ES', false), V('Device English', 'en-US', true), V('Device Spanish', 'es-MX', true)];
  const on = {};
  const synth = { speaking: false, pending: false, paused: false, getVoices() { return voices.slice(); }, speak() {}, cancel() {}, pause() {}, resume() {},
    addEventListener(type, fn) { (on[type] = on[type] || []).push(fn); }, removeEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, get() { return synth; } });
  window.SpeechSynthesisUtterance = function (text) { this.text = text; this.voice = null; this.lang = ''; this.rate = 1; this.pitch = 1; this.volume = 1; this.onend = null; this.onerror = null; };
})();`;
const NO_OPEN_CHECKUP = '(() => { const prev = Object.getOwnPropertyDescriptor(window, "StepCheckTreeConfig"); let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return prev && prev.get ? prev.get() : c; }, set(v) { if (v && v.diagnostic) v.diagnostic.openOnLoad = false; if (prev && prev.set) prev.set(v); else c = v; } }); })();';
const NO_ASKING = '(() => { const prev = Object.getOwnPropertyDescriptor(window, "StepCheckStepsConfig"); let c; Object.defineProperty(window, "StepCheckStepsConfig", { configurable: true, get() { return prev && prev.get ? prev.get() : c; }, set(v) { if (v && v.asking) v.asking.on = false; if (prev && prev.set) prev.set(v); else c = v; } }); })();';
const NO_OPEN_ONLY = '(() => { const prev = Object.getOwnPropertyDescriptor(window, "StepCheckTreeConfig"); let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return prev && prev.get ? prev.get() : c; }, set(v) { if (v && v.progress) v.progress.practiceOpenOnly = false; if (prev && prev.set) prev.set(v); else c = v; } }); })();';

// Claude's `sample` capability, as test/e2e.js mocks it, with LONG hints (two long sentences each) about line 9 of the
// long work below; neither names the fixed line or the answer, so the page's leak guard lets them through.
const LONG_HINT_1 = 'In line 9 the 10 crossed from the left side of the equals sign over to the right side, and when a term moves across like that, something about it has to change along the way. Look closely at the sign in front of that 10 in line 8 and again in line 9: what should happen to it so that both sides stay balanced?';
const LONG_HINT_2 = 'Line 8 says that taking 10 away from 2x leaves nothing at all, so try undoing that take-away on both sides of the equation instead of carrying the 10 across by itself. When you add the same amount to each side and write every piece out in full, which number do you get on the right side of line 9?';
const LONG_HINT_1_ES = 'En la línea 9 el 10 pasó del lado izquierdo del signo igual al lado derecho, y cuando un término cruza así, algo en él tiene que cambiar en el camino. Mira con cuidado el signo delante de ese 10 en la línea 8 y otra vez en la línea 9: ¿qué debe pasarle para que los dos lados sigan en equilibrio?';
const LONG_HINT_2_ES = 'La línea 8 dice que quitarle 10 a 2x no deja nada, así que intenta deshacer esa resta en los dos lados de la ecuación en vez de pasar el 10 solo. Si sumas la misma cantidad a cada lado y escribes cada parte completa, ¿qué número te queda en el lado derecho de la línea 9?';
const MOCK = `
(() => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const es = /[?&]lang=es(&|$)/.test(location.search);   // the coach answers in the page's language
  const sample = async () => ({ text: 'ok', truncated: false, modelTierApplied: 'default' });
  sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 5, maxInputBytes: 20000000, mediaTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] }, tools: { maxCount: 8 } });
  sample.json = async (input, opts) => {
    opts = opts || {};
    let kind = 'other';
    if (input.includes('Transcribe the math EXACTLY')) kind = 'transcribe';
    else if (input.includes('Write the PROBLEM exactly')) kind = 'problem';
    else if (input.includes('Write a SHORT worked example')) kind = 'example';
    else if (input.includes('guiding question')) kind = 'hint1';
    else if (input.includes('specific nudge')) kind = 'hint2';
    else if (input.includes('explained one step')) kind = 'explain';
    else if (input.includes('why two terms go together')) kind = 'why';
    await wait(150);
    if (opts.signal && opts.signal.aborted) throw { code: 'cancelled', message: 'stopped' };
    switch (kind) {
      case 'transcribe': return { problem: null, lines: ['2x + 3 = 14', '2x = 11', 'x = 5.5'], unclear: [1] };
      case 'problem': return { problem: 'Solve 3x + 5x + 4 = 20', sure: true };
      case 'hint1': return { misconception: 'move-term-sign', message: es ? ${JSON.stringify(LONG_HINT_1_ES)} : ${JSON.stringify(LONG_HINT_1)} };
      case 'hint2': return { misconception: 'move-term-sign', message: es ? ${JSON.stringify(LONG_HINT_2_ES)} : ${JSON.stringify(LONG_HINT_2)} };
      case 'example':
        return { misconception: 'move-term-sign', example_problem: es ? 'Resuelve 3x − 6 = 0' : 'Solve 3x − 6 = 0', example_steps: ['3x − 6 + 6 = 0 + 6', '3x = 6', 'x = 2'],
          point: es ? 'Fíjate que sumar 6 a los dos lados mantiene la ecuación en equilibrio.' : 'Notice that adding 6 to both sides keeps the equation balanced.' };
      case 'explain': return { verdict: 'good', feedback: 'Yes! Subtracting 6 from both sides keeps the equation balanced.' };
      case 'why': return { verdict: 'good', feedback: 'Yes! 3x and −x are both x terms, so they count the same thing.' };
      default: return {};
    }
  };
  window.claude = { use: async (name) => { await wait(50); return name === 'sample' ? sample : null; } };
})();`;

// the save code of the screen-reader checklist's flow 7 (docs/screen-reader-checklist.md): 10 done skills, enough for
// Regents practice (regents.minDone 8)
const CODE_10 = '0H60-00CG-0000-042M-V153-4J0J-W2MB-GKN';

// (LONG_HINT_*_ES: the same in Spanish, for ?lang=es)
// The long work for "practice-flagged" / "practice-hints": bank problem lin-5, eight lines that check out, then a slip
// the checker names (move-term-sign, line 9), and two lines that follow from it (11 lines in all).
const LONG_PROBLEM = 'lin-5';
const LONG_LINES = ['4·x − 4·1 − 2(x + 3) = 0', '4x − 4 − 2(x + 3) = 0', '4x − 4 − 2·x − 2·3 = 0', '4x − 4 − 2x − 6 = 0',
  '4x − 2x − 4 − 6 = 0', '(4x − 2x) − (4 + 6) = 0', '2x − 4 − 6 = 0', '2x − 10 = 0', '2x = −10', 'x = −10/2', 'x = −5'];

// ------------------------------------------------------------------ looks
const H = { 320: 720, 390: 844, 768: 1024, 1366: 768, 1440: 900 };
const look = (width, theme, lang, text) => ({ width, theme, lang, text: text || '', id: width + '-' + theme + '-' + lang + (text ? '-' + text : '') });
// a look named with --looks= that a scenario does not list is made for it: "1366-light-en", "390-dark-es", and with a
// text size from the Display panel as a fourth part, "1366-light-en-xl" (large or xl)
const lookOf = (id) => { const m = /^(\d{3,4})-(light|dark)-(en|es)(?:-(large|xl))?$/.exec(id); return m ? look(+m[1], m[2], m[3], m[4]) : null; };
const DEFAULT_LOOKS = [look(390, 'light', 'en'), look(768, 'light', 'en'), look(1440, 'light', 'en'), look(390, 'dark', 'en'), look(1440, 'dark', 'en'), look(390, 'light', 'es')];
const ENGLISH_LOOKS = DEFAULT_LOOKS.filter((l) => l.lang === 'en');

// ------------------------------------------------------------------ the class server (one for the run)
let SERVER = null;
async function server() {
  if (SERVER) return SERVER;
  const { createServer } = require(path.join(ROOT, 'server/index.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'design-shots-'));
  const srv = createServer({ client: null, log: () => {}, page: STANDALONE, teacherPage: path.join(ROOT, 'dist', 'teacher.html'),
    classes: { file: path.join(dir, 'classes.json'), max: 500, createLimit: { max: 500, windowMs: 3600000 }, eventLimit: { max: 5000, windowMs: 300000 } } });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  SERVER = { srv, dir, base: 'http://127.0.0.1:' + srv.address().port };
  return SERVER;
}
async function stopServer() {
  if (!SERVER) return;
  await new Promise((r) => SERVER.srv.close(r));
  fs.rmSync(SERVER.dir, { recursive: true, force: true });
  SERVER = null;
}
async function makeClass(base, events) {
  const made = await (await fetch(base + '/api/class', { method: 'POST' })).json();
  for (const ev of events || []) {
    await fetch(base + '/api/class/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ code: made.code }, ev)) });
  }
  if (SERVER && SERVER.srv.classes && SERVER.srv.classes.flush) SERVER.srv.classes.flush();
  return made;
}
const CLASS_EVENTS = [
  { problem: 'lin-1', outcome: 'finished' }, { problem: 'lin-1', outcome: 'finished', mistakes: ['distribute-partial'] },
  { problem: 'lin-2', outcome: 'unfinished', mistakes: ['move-term-sign'] }, { problem: 'lin-2', outcome: 'finished', mistakes: ['move-term-sign'] },
  { problem: 'lin-3', outcome: 'unfinished', mistakes: ['distribute-negative'] }, { problem: 'lin-3', outcome: 'unfinished', mistakes: ['distribute-negative', 'move-term-sign'] },
  { problem: 'quad-6', outcome: 'unfinished', mistakes: ['neg-b-dropped', 'discriminant-sign'] }, { problem: 'quad-6', outcome: 'finished', mistakes: ['discriminant-sign'] },
  { problem: 'word-2', outcome: 'finished', mistakes: ['rate-start-swap'] }, { problem: 'custom', outcome: 'unfinished', mistakes: ['arithmetic'] },
  { problem: 'custom', outcome: 'finished', mistakes: ['arithmetic', 'rate-start-swap'] }, { problem: 'lin-5', outcome: 'finished' }
];

// ------------------------------------------------------------------ opening a page
const QUIET = /^https:\/\/(artifact\.test|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//;
async function routes(page) {
  await page.route('https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', headers: CDN_HEADERS, body: fs.readFileSync(MATHJS) }));
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: fontCss }));
  await page.route('https://fonts.gstatic.com/**', (r) => {
    const rel = (r.request().url().split('/local/')[1] || '');
    const file = fontFileOf(rel);
    if (rel && file && fs.existsSync(file)) r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(file) });
    else r.fulfill({ status: 404, body: '' });
  });
}
// opts: { mock, openCheckup, allOpen, noAsking, init, query (added to the address), server: 'student' | 'teacher', path, noFix }
async function open(browser, lk, opts) {
  opts = opts || {};
  const ctx = await browser.newContext({ viewport: { width: lk.width, height: H[lk.width] || 900 }, colorScheme: lk.theme === 'dark' ? 'dark' : 'light', deviceScaleFactor: 1,
    locale: lk.lang === 'es' ? 'es-US' : 'en-US', permissions: opts.server ? ['clipboard-read', 'clipboard-write'] : [] });
  // nothing leaves this machine: a host the routes below do not serve gets no answer (page routes win over this one)
  await ctx.route('**', (r) => { const u = r.request().url(); if (/^https?:\/\/127\.0\.0\.1[:/]/.test(u) || /^(data|blob):/.test(u)) r.continue(); else r.abort(); });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/status of (403|404|429)\b|net::ERR_FAILED/.test(m.text())) errors.push('console: ' + m.text()); });
  await routes(page);
  if (!opts.server) {
    await page.route('https://artifact.test/**', (r) => {
      const u = new URL(r.request().url());
      if (u.pathname === '/') r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(STANDALONE, 'utf8') });
      else r.fulfill({ status: 404, contentType: 'text/plain', body: '' });   // /api/coach/status and the rest: no server here
    });
  }
  if (!opts.noFix) await page.addInitScript(ARIA_FIX);
  await page.addInitScript(NO_VOICE ? NO_SPEECH : DEVICE_VOICES);
  if (opts.mock) await page.addInitScript(MOCK);
  if (!opts.openCheckup && opts.server !== 'teacher') await page.addInitScript(NO_OPEN_CHECKUP);
  if (opts.allOpen) await page.addInitScript(NO_OPEN_ONLY);
  if (opts.noAsking) await page.addInitScript(NO_ASKING);
  if (opts.init) await page.addInitScript(opts.init);
  const qs = [lk.lang === 'es' && opts.server !== 'teacher' ? 'lang=es' : '', opts.query || ''].filter(Boolean).join('&'), q = qs ? '?' + qs : '';
  if (opts.server) {
    const S = await server();
    await page.goto(S.base + (opts.path || '/') + q, { waitUntil: 'domcontentloaded' });
  } else {
    await page.goto('https://artifact.test/' + q, { waitUntil: 'domcontentloaded' });
  }
  if (opts.server === 'teacher') await page.waitForSelector('#t-main section');
  else await page.waitForFunction(() => !!(window.StepCheckBoot && window.StepCheckBoot.ready && document.getElementById('row-0')), null, { timeout: 30000 });
  await page.evaluate(() => Promise.race([document.fonts.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))]));
  // a text size of the Display panel: the same attribute the panel sets, and the page laid out again
  if (lk.text) { await page.evaluate((size) => { document.documentElement.setAttribute('data-text', size); window.dispatchEvent(new Event('resize')); }, lk.text); await page.waitForTimeout(250); }
  // for a moment after a step changes the page takes no press (one press answers one step). A press that came too soon would
  // be tried again by Playwright, which scrolls the page each time: wait for the moment to pass, so a shot shows the landing
  const press = page.click.bind(page);
  page.click = async (sel, o) => { await page.waitForFunction(() => !document.querySelector('.is-turning, .is-fresh')); return press(sel, o); };
  return { ctx, page, errors };
}

// ------------------------------------------------------------------ helpers the scenarios share
const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
async function openDetails(page, id) { await page.evaluate((x) => { const d = document.getElementById(x); if (d) d.open = true; }, id); }
// a control inside the sheet's "More" list (Clear, Show me sample work)
async function moreClick(page, sel) {
  // the calm sample ("Trail", step R2): "More" waits for the first Check, and the sample's own Clear is on its note
  if (sel === '#btn-clear' && await page.evaluate(() => { const w = document.getElementById('work'); return !!w && w.classList.contains('is-calm') && !!document.getElementById('btn-sample-clear'); })) return page.click('#btn-sample-clear');
  if (await page.evaluate((s) => { const e = document.querySelector(s); return !!e && !!e.closest('#sheet-more'); }, sel)) await openDetails(page, 'sheet-more');
  await page.click(sel);
}
// a bank problem from "Pick a problem": the fold open, its topic, then its button (behind "More practice" if need be)
async function pickProblem(page, id) {
  const p = byId[id];
  await openDetails(page, 'pick-fold');
  await page.click('#tab-' + p.topic);
  if (!(await page.$('.problem-btn[data-id="' + id + '"]')) && await page.$('#more-practice')) await page.click('#more-practice');
  await page.click('.problem-btn[data-id="' + id + '"]');
  await page.waitForFunction(() => !!document.getElementById('line-0'));
}
// the student's lines, typed the way a student does: each line, then Enter for the next (the "+ Add a line" button when
// Enter adds none)
async function typeLines(page, lines) {
  for (let i = 0; i < lines.length; i++) {
    if (i > 0 && !(await page.$('#line-' + i))) {
      await page.press('#line-' + (i - 1), 'Enter');
      await page.waitForSelector('#line-' + i, { timeout: 1500 }).catch(() => {});
      if (!(await page.$('#line-' + i))) await page.click('#btn-add');
    }
    await page.fill('#line-' + i, lines[i]);
  }
}
async function clearSheet(page) {
  await moreClick(page, '#btn-clear');
  await page.waitForFunction(() => { const l = document.getElementById('line-0'); return !!l && l.value === ''; });
  await page.evaluate(() => { const d = document.getElementById('sheet-more'); if (d) d.open = false; });
}
async function check(page) { await page.click('#btn-check'); await page.waitForTimeout(300); }
async function solveSample(page) {   // the opening sample (lin-1), solved
  await clearSheet(page);
  await typeLines(page, byId['lin-1'].solution);
  await check(page);
  await page.waitForSelector('#row-0.is-ok');
}
async function longFlagged(page) {
  await pickProblem(page, LONG_PROBLEM);
  await typeLines(page, LONG_LINES);
  await check(page);
  await page.waitForSelector('.row.is-wrong');
}
async function hint1(page) {
  await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
  await page.waitForSelector('[data-fk="hint-1"]');
  await page.waitForFunction(() => !document.querySelector('[data-fk="pm-thinking"]'), null, { timeout: 8000 }).catch(() => {});
}
// up the ladder to level 4 (the last level before the full solution)
async function hintsToFour(page) {
  await hint1(page);
  for (let i = 0; i < 6 && !(await page.$('[data-fk="hint-4"]')); i++) {
    const b = await page.$('[data-fk="still-stuck"], [data-fk="show-example"], [data-fk="guide-step"]');
    if (!b) break;
    const before = await page.evaluate(() => document.querySelectorAll('[data-fk^="hint-"]').length);
    await b.click();
    await page.waitForFunction((n) => document.querySelectorAll('[data-fk^="hint-"]').length > n, before, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(250);
  }
  if (!(await page.$('[data-fk="hint-4"]'))) throw new Error('the hint ladder stopped before level 4 (levels shown: ' + (await page.$$eval('[data-fk^="hint-"]', (es) => es.map((e) => e.dataset.fk).join(','))) + ')');
}
async function aiOn(page) { await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on', null, { timeout: 12000 }); }
async function openEarlier(page) { await page.evaluate(() => document.querySelectorAll('[data-fk="help-earlier"]').forEach((d) => { d.open = true; })); await page.waitForTimeout(150); }
// the AI coach's words are the ones on the page (the leak guard did not swap in the built-in hint)
async function aiHintShown(page, fk, words) {
  const got = await page.$eval('[data-fk="' + fk + '"]', (e) => e.textContent).catch(() => '');
  if (got.indexOf(words.slice(0, 40)) < 0) throw new Error(fk + ' is not the mocked AI hint (the page shows: ' + got.slice(0, 120) + ')');
}
async function showTree(page) { if (await page.evaluate(() => document.getElementById('view-tree').hidden)) await page.click('#view-tab-tree'); await page.waitForSelector('#tree-explorer .te-map, #tree-explorer .tree-node', { state: 'attached' }); }
async function loadCode(page, code) {
  await showTree(page);
  await page.waitForSelector('#save-input', { state: 'attached' });
  await page.fill('#save-input', code);
  await page.press('#save-input', 'Enter');
  await page.waitForSelector('#save-note');
}
// the quick check-up, walked with "New to me" (and "Not sure yet", "Skip", "Next") until its done screen
async function checkupToDone(page) {
  for (let i = 0; i < 60; i++) {
    const kind = await page.evaluate(() => document.getElementById('qc-done') ? 'done' : document.getElementById('qc-can') ? 'card' : document.getElementById('qc-notsure-yet') ? 'question' :
      document.getElementById('qc-skip') ? 'anyway' : document.getElementById('qc-next') ? 'end' : 'none');
    if (kind === 'done') return;
    if (kind === 'none') throw new Error('the check-up showed a screen with none of its buttons');
    await page.click({ card: '#qc-new', question: '#qc-notsure-yet', anyway: '#qc-skip', end: '#qc-next' }[kind]);
    await page.waitForTimeout(80);
  }
  throw new Error('the check-up did not reach its done screen in 60 presses');
}
// "Today's session", worked to its closing screen: the Learn step's Next, each problem's bank solution, Next
// `stopAt`: a selector to stop at as soon as it is on the page (a solved problem inside the session)
// "In your own words" and "What is it asking?": the words skipped, then each answer until the sheet opens
async function pastAsking(page) {
  for (let i = 0; i < 14 && !(await vis(page, '#line-0')); i++) {
    if (await vis(page, '#ask-words-skip')) await page.click('#ask-words-skip');
    else if (await vis(page, '#ask-pick-go')) await page.click('#ask-pick-go');
    else {
      const id = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('[id^="ask-ch-"]')).find((e) => e.getClientRects().length && !e.disabled && e.getAttribute('aria-disabled') !== 'true'); return b ? b.id : null; });
      if (id) await page.click('#' + id);
    }
    await page.waitForTimeout(150);
  }
}
// the session as a student reaches it, with no opt-out: the opening check-up to its done screen, then its one button
// (step R6's review: pictures of a session opened any other way missed what the asking steps showed)
async function shippedSession(page) { await page.waitForSelector('#qc-can'); await checkupToDone(page); await page.click('#qc-go'); await page.waitForSelector('#ss-learn-go'); await page.waitForTimeout(300); }
async function shippedPractice(page) { await shippedSession(page); await page.click('#ss-learn-go'); await page.waitForSelector('#ss-step-title[data-step="practice"]'); await page.waitForTimeout(300); }
async function shippedSlip(page) { await shippedPractice(page); await pastAsking(page); await page.fill('#line-1', '99'); await page.click('#btn-check'); await page.waitForSelector('#row-1.is-wrong'); await page.waitForTimeout(500); }
async function shippedExit(page) { await shippedSession(page); await sessionToEnd(page, 90000, '#ss-step-title[data-step="exit"]'); await pastAsking(page); await page.waitForTimeout(400); }
async function shippedExitMiss(page) {
  await shippedExit(page);
  const sol = byId[await page.getAttribute('#ss-step-title', 'data-key')].solution;
  await typeLines(page, sol.slice(0, -1).concat(['99'])); await page.click('.ss-sure__btn'); await page.click('#btn-check'); await page.waitForSelector('#ss-exit-verdict'); await page.waitForTimeout(500);
  return sol;
}
async function sessionToEnd(page, budgetMs, stopAt) {
  const t0 = Date.now();
  for (let i = 0; i < 40; i++) {
    if (Date.now() - t0 > budgetMs) throw new Error('the session did not end within ' + Math.round(budgetMs / 1000) + ' s (step ' + i + ')');
    if (await vis(page, '#ss-close-title')) return;
    if (stopAt && await vis(page, stopAt)) return;
    if (await vis(page, '#ask-words-skip') || await vis(page, '#ask-pick-title')) { await pastAsking(page); continue; }   // the asking steps of a story, as shipped
    if (await vis(page, '#ss-next-fb')) { await page.click('#ss-next-fb'); await page.waitForTimeout(250); continue; }
    if (await vis(page, '#ss-learn-go')) { await page.click('#ss-learn-go'); await page.waitForTimeout(250); continue; }
    if (await vis(page, '#ss-finish')) { await page.click('#ss-finish'); await page.waitForTimeout(250); continue; }
    const key = await page.evaluate(() => { const t = document.getElementById('ss-step-title'); return t ? t.getAttribute('data-key') : null; });
    const prob = key && byId[key];
    const lineEmpty = await page.evaluate(() => { const l = document.getElementById('line-0'); return !!l && l.getClientRects().length > 0; });
    if (prob && lineEmpty && prob.solution) {
      const have = await page.$$eval('.line-input', (xs) => xs.map((x) => x.value));
      if (have[0] && have[0].trim()) { for (let k = 1; k < prob.solution.length; k++) { if (!(await page.$('#line-' + k))) await page.click('#btn-add'); await page.fill('#line-' + k, prob.solution[k]); } }
      else { await clearSheet(page).catch(() => {}); await typeLines(page, prob.solution); }
      await page.click('#btn-check');
      await page.waitForSelector('#ss-next-fb, #ss-close-title, #ss-next', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(300);
      continue;
    }
    if (await vis(page, '#ss-next')) { await page.click('#ss-next'); await page.waitForTimeout(250); continue; }
    throw new Error('the session is at a step this script cannot work (key ' + key + ')');
  }
  throw new Error('the session did not end in 40 steps');
}

// ------------------------------------------------------------------ the scenarios
// Each: name, screen, state (what the shot shows), how (how it got there), looks, opts (for open()), run(page, lk)
const S = [];
const add = (s) => S.push(Object.assign({ looks: DEFAULT_LOOKS, opts: {} }, s));

add({ name: 'checkup-first', landed: true, screen: 'Skill tree tab, opening check-up', state: 'the opening quick check-up\'s first card (no tabs, no skip)',
  how: 'page load (diagnostic.openOnLoad as built)', opts: { openCheckup: true },
  run: async (page) => { await page.waitForSelector('#qc-open-title'); } });
add({ name: 'checkup-question', landed: true, screen: 'Skill tree tab, opening check-up', state: 'the question after "I can do this" (with the asking steps, as built)',
  how: 'page load, #qc-can on each card until the question shows (the first card is a warm-up)', opts: { openCheckup: true },
  run: async (page) => {
    await page.waitForSelector('#qc-can');
    // the first card is a warm-up: "I can do this" on it moves on to the next card; on the entry card it opens the question
    for (let i = 0; i < 6 && await page.$('#qc-can'); i++) { await page.click('#qc-can'); await page.waitForTimeout(150); }
    await page.waitForSelector('#qc-answer, #qc-notsure-yet');
  } });
add({ name: 'checkup-done', landed: true, screen: 'Skill tree tab, opening check-up', state: 'the check-up\'s done screen ("Your starting point")',
  how: 'page load, then #qc-new on every card (#qc-notsure-yet / #qc-skip / #qc-next where those show) until #qc-done', opts: { openCheckup: true },
  run: async (page) => { await page.waitForSelector('#qc-can'); await checkupToDone(page); } });

add({ name: 'practice-sample', screen: 'Practice tab', state: 'Practice as it opens with the check-up off: today\'s session card, the sample work with its flagged line 1 and the coach box',
  how: 'page load with NO_OPEN_CHECKUP', run: async () => {} });
add({ name: 'practice-flagged', focus: '[data-fk="hint-1"]', screen: 'Practice tab', state: 'long work (11 lines, ' + LONG_PROBLEM + ') with line 9 flagged and hint 1 in the coach box; AI coach off (built-in hints)',
  how: 'NO_OPEN_CHECKUP + NO_OPEN_ONLY; #pick-fold, #tab-linear, .problem-btn[data-id=' + LONG_PROBLEM + ']; lines typed with Enter; #btn-check; [data-fk=pm-hint]', opts: { allOpen: true },
  run: async (page) => { await longFlagged(page); await hint1(page); } });
// (step R3) an early line: the coach's card is level with line 2, the right column's cards under it
add({ name: 'practice-flagged-early', focus: '[data-fk="hint-1"]', screen: 'Practice tab', state: 'short work (3 lines, ' + LONG_PROBLEM + ') with line 2 flagged and hint 1 in the coach\'s card; AI coach off (built-in hints)',
  how: 'as practice-flagged, with three lines and the slip in line 2', opts: { allOpen: true },
  run: async (page) => { await pickProblem(page, LONG_PROBLEM); await typeLines(page, ['4x − 4 − 2(x + 3) = 0', '4x − 4 − 2x + 6 = 0', '2x + 2 = 0']); await check(page); await page.waitForSelector('.row.is-wrong'); await hint1(page); } });
add({ name: 'practice-hint1-ai', focus: '[data-fk="hint-1"]', screen: 'Practice tab', state: 'the same work with hint 1 from the AI coach (mocked ON): a LONG two-sentence hint',
  how: 'as practice-flagged with Claude\'s sample mocked (window.claude); [data-fk=pm-hint]', opts: { allOpen: true, mock: true },
  run: async (page, lk) => { await aiOn(page); await longFlagged(page); await hint1(page); await aiHintShown(page, 'hint-1', lk.lang === 'es' ? LONG_HINT_1_ES : LONG_HINT_1); } });
add({ name: 'practice-hints-ai', focus: '[data-fk="help-earlier"]', screen: 'Practice tab', state: 'the same work, hints up to level 4 (the last before the full solution), AI coach mocked ON with long two-sentence hints; "Earlier help" opened',
  how: 'as practice-hint1-ai; then still-stuck / show-example / guide-step until [data-fk=hint-4]; [data-fk=help-earlier] opened', opts: { allOpen: true, mock: true },
  run: async (page, lk) => { await aiOn(page); await longFlagged(page); await hintsToFour(page); await openEarlier(page); const es = lk.lang === 'es'; await aiHintShown(page, 'hint-1', es ? LONG_HINT_1_ES : LONG_HINT_1); await aiHintShown(page, 'hint-2', es ? LONG_HINT_2_ES : LONG_HINT_2); } });
add({ name: 'practice-hints-off', focus: '[data-fk="hint-4"]', screen: 'Practice tab', state: 'the same work, hints up to level 4, AI coach off (built-in hints); "Earlier help" opened',
  how: 'as practice-flagged; then still-stuck / show-example / guide-step until [data-fk=hint-4]; [data-fk=help-earlier] opened', opts: { allOpen: true },
  run: async (page) => { await longFlagged(page); await hintsToFour(page); await openEarlier(page); } });
// (step R4: on the sample, whose line 1 is flagged, "See an example" is the ladder's example rung, hint 3)
add({ name: 'practice-example', focus: '[data-fk="hint-3"], [data-fk="exm-top"]', screen: 'Practice tab', state: '"See an example" on the sample problem (line 1 flagged): the coach\'s ladder at its example rung, hint 3',
  how: 'NO_OPEN_CHECKUP; #btn-example', run: async (page) => { await page.click('#btn-example'); await page.waitForSelector('[data-fk="hint-3"], [data-fk="exm-top"]'); } });
// (step R4) the ladder at hint 3 and at hint 5, and the example's own panel with a lost-line panel open
add({ name: 'practice-hint3', focus: '[data-fk="hint-3"]', screen: 'Practice tab', state: 'long work, line 9 flagged, the ladder at hint 3 (a worked example); AI coach off',
  how: 'as practice-flagged; still-stuck; show-example', opts: { allOpen: true },
  run: async (page) => { await longFlagged(page); await hint1(page); await page.click('[data-fk="still-stuck"]'); await page.waitForSelector('[data-fk="hint-2"]'); await page.click('[data-fk="show-example"]'); await page.waitForSelector('[data-fk="hint-3"]'); } });
add({ name: 'practice-hint5', focus: '[data-fk="hint-5"]', screen: 'Practice tab', state: 'long work, line 9 flagged, the ladder at hint 5 (the full solution); AI coach off',
  how: 'as practice-hints-off; then show-solution', opts: { allOpen: true },
  run: async (page) => { await longFlagged(page); await hintsToFour(page); await page.click('[data-fk="show-solution"]'); await page.waitForSelector('[data-fk="hint-5"]'); } });
add({ name: 'practice-example-lost', focus: '.lost-panel', screen: 'Practice tab', state: '"See an example" on a problem with no line flagged: the example\'s panel, with "I get lost here" open on line 2',
  how: 'pick ' + LONG_PROBLEM + '; #btn-example; [data-fk=lost-line-2]', opts: { allOpen: true },
  run: async (page) => { await pickProblem(page, LONG_PROBLEM); await page.click('#btn-example'); await page.waitForSelector('#help-panel .exm [data-fk="lost-line-2"]'); await page.click('#help-panel .exm [data-fk="lost-line-2"]'); await page.waitForSelector('#help-panel .lost-panel'); } });
add({ name: 'practice-next', focus: '[data-fk="nx-level-3"]', screen: 'Practice tab', state: '"What\'s next?" at its picture level (level 3) on lin-1 with one line done',
  how: 'NO_OPEN_CHECKUP; Clear, line 1 of lin-1 typed, Check, #btn-next, then [data-fk=nx-more] until [data-fk=nx-level-3]',
  run: async (page) => {
    await clearSheet(page); await typeLines(page, byId['lin-1'].solution.slice(0, 1)); await check(page);
    await page.click('#btn-next');
    await page.waitForSelector('[data-fk="nx-level-1"]');
    for (let i = 0; i < 3 && !(await page.$('[data-fk="nx-level-3"]')); i++) { await page.click('[data-fk="nx-more"]'); await page.waitForTimeout(250); }
    await page.waitForSelector('[data-fk="nx-level-3"] .next-pic svg', { timeout: 5000 });
  } });
add({ name: 'practice-solved', landed: true, focus: '#feedback-body .solved-band', screen: 'Practice tab', state: 'a finished problem: the solved band with "Next problem" under it, then "What you just practiced"',
  how: 'NO_OPEN_CHECKUP; Clear (under More), lin-1\'s solution typed, #btn-check', run: async (page) => { await solveSample(page); await page.waitForTimeout(600); } });
add({ name: 'word-problem', landed: true, focus: '#ask-pick-title', screen: 'Practice tab', state: 'word-4 (the longest story) with the asking steps: own words typed, "What is it asking?" choices showing',
  how: 'NO_OPEN_CHECKUP + NO_OPEN_ONLY; #tab-word, .problem-btn[data-id=word-4]; #ask-words filled, Enter', opts: { allOpen: true },
  run: async (page, lk) => {
    await pickProblem(page, 'word-4');
    await page.waitForSelector('#ask-words');
    await page.fill('#ask-words', lk.lang === 'es' ? 'Cuántos gigas puede comprar con 50 dólares' : 'How many gigabytes Jordan can buy with $50 a month');
    await page.press('#ask-words', 'Enter');
    await page.waitForSelector('#ask-pick-title');
  } });
add({ name: 'own-problem', landed: true, focus: '#own-msg', screen: 'Practice tab, "My own problem"', state: 'an unreadable typed problem: the kind note and the three example forms',
  how: 'NO_OPEN_CHECKUP; #mode-fold, #tab-custom, "hello there" in #custom-problem, #own-use',
  run: async (page) => { await openDetails(page, 'pick-fold'); await openDetails(page, 'mode-fold'); await page.click('#tab-custom'); await page.fill('#custom-problem', 'hello there'); await page.click('#own-use'); await page.waitForSelector('#own-msg [role="alert"]'); } });

const MAP_LOOKS = DEFAULT_LOOKS.concat([look(1440, 'dark', 'es')]);
add({ name: 'tree-map', screen: 'Skill tree tab', state: 'the world map of a new student', how: 'NO_OPEN_CHECKUP; #view-tab-tree', looks: MAP_LOOKS,
  run: async (page) => { await showTree(page); await page.waitForSelector('#tree-explorer .te-map'); } });
add({ name: 'tree-region', screen: 'Skill tree tab', state: 'one region\'s climb (' + SKILL_UNIT['lin-distribute'] + ')', how: 'NO_OPEN_CHECKUP; #view-tab-tree; location.hash = #branch-' + SKILL_UNIT['lin-distribute'],
  run: async (page) => { await showTree(page); await page.evaluate((u) => { location.hash = '#branch-' + u; }, SKILL_UNIT['lin-distribute']); await page.waitForSelector('#tree-explorer .tree-node[data-id="lin-distribute"]', { state: 'visible' }); } });
add({ name: 'tree-drawer', focus: '#tree-details', screen: 'Skill tree tab', state: 'a skill\'s drawer open (lin-distribute)', how: 'as tree-region, then .tree-node[data-id=lin-distribute]',
  run: async (page) => {
    await showTree(page); await page.evaluate((u) => { location.hash = '#branch-' + u; }, SKILL_UNIT['lin-distribute']);
    await page.waitForSelector('#tree-explorer .tree-node[data-id="lin-distribute"]', { state: 'visible' });
    await page.click('#tree-explorer .tree-node[data-id="lin-distribute"]');
    await page.waitForSelector('#tree-details'); await page.waitForTimeout(300);
  } });

// ---- the tree tab's other states ("Trail", step R7): real progress, the largest regions, an open and a locked drawer,
// the check-up's starting points, the tree as the skill picker, the Regents card, the quest opened
const toHash = async (page, hash) => { await page.evaluate((x) => { location.hash = x; }, hash); await page.waitForFunction((x) => document.getElementById('tree-explorer').getAttribute('data-shown') === x, hash); await page.waitForTimeout(200); };
add({ name: 'tree-map-progress', screen: 'Skill tree tab', state: 'the world map with real progress (a save code with 10 done skills): the strip with its chips, the map, the Regents card', how: 'NO_OPEN_CHECKUP; save code ' + CODE_10 + ' loaded; #map; scrolled to the top', looks: MAP_LOOKS,
  run: async (page) => { await loadCode(page, CODE_10); await toHash(page, '#map'); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-region-big', screen: 'Skill tree tab', state: 'the largest climb (Ground work: 21 skills in 5 rows) for a new student', how: 'NO_OPEN_CHECKUP; #view-tab-tree; #branch-foundations',
  run: async (page) => { await showTree(page); await toHash(page, '#branch-foundations'); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-region-quadratics', screen: 'Skill tree tab', state: 'a climb with a row of 7 skills and 20 needs from other regions (Quadratics, 18 skills), all locked', how: 'NO_OPEN_CHECKUP; #view-tab-tree; #branch-quadratics',
  run: async (page) => { await showTree(page); await toHash(page, '#branch-quadratics'); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-region-progress', screen: 'Skill tree tab', state: 'a climb with done, open and locked skills (Numbers and roots, after the save code with 10 done skills)', how: 'NO_OPEN_CHECKUP; save code loaded; #branch-number',
  run: async (page) => { await loadCode(page, CODE_10); await toHash(page, '#branch-number'); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-drawer-open', focus: '#te-panel-title', screen: 'Skill tree tab', state: 'an open skill\'s drawer (found-integer-add-sub): its sentence, "Practice this skill", the checklist', how: 'NO_OPEN_CHECKUP; #view-tab-tree; #skill-found-integer-add-sub',
  run: async (page) => { await showTree(page); await toHash(page, '#skill-found-integer-add-sub'); await page.waitForSelector('#tree-details'); } });
add({ name: 'tree-start-here', screen: 'Skill tree tab', state: 'after the opening check-up ("New to me" on every card): the map with "Your starting point"', how: 'the page as it opens; the check-up walked to its done screen; #qc-close ("See my tree")', opts: { openCheckup: true },
  run: async (page) => { await page.waitForSelector('#qc-can'); await checkupToDone(page); await page.click('#qc-close'); await page.waitForTimeout(400); } });
add({ name: 'tree-picker', screen: 'Skill tree tab, naming the skills', state: 'the tree as the skill picker: "Which skills did you use?" after a typed problem, a skill\'s drawer open while picking', how: 'NO_OPEN_CHECKUP + NO_ASKING; "My own problem": 3x + 5x + 4 = 20 solved; #nm-open; the region of lin-combine-first; that skill tapped', opts: { noAsking: true },
  run: async (page) => {
    await openDetails(page, 'pick-fold'); await openDetails(page, 'mode-fold'); await page.click('#tab-custom'); await page.fill('#custom-problem', 'Solve 3x + 5x + 4 = 20'); await page.click('#own-use');
    if (await page.$('#own-box[data-stage="confirm"] #own-reading')) await page.click('#own-use');
    await page.waitForFunction(() => { const l = document.getElementById('line-0'); return !!l && l.getClientRects().length > 0; });
    await typeLines(page, ['8x + 4 = 20', '8x = 16', 'x = 2']); await check(page);
    await page.waitForSelector('#nm-open'); await page.click('#nm-open'); await page.waitForSelector('#tree-name:not([hidden])');
    await toHash(page, '#branch-linear-equations');
    await page.click('#tree-explorer .tree-node[data-id="lin-combine-first"]'); await page.waitForSelector('#tree-details #nm-use'); await page.waitForTimeout(300);
  } });
add({ name: 'tree-regents', focus: '#tree-ready', screen: 'Skill tree tab', state: 'the "Regents ready" card: the bar, "Regents practice" under it and its switches (10 done skills)', how: 'NO_OPEN_CHECKUP; save code loaded; #tree-ready',
  run: async (page) => { await loadCode(page, CODE_10); await page.waitForSelector('#tree-ready:not([hidden]) #rg-start'); } });
add({ name: 'tree-quest', screen: 'Skill tree tab', state: 'the strip with today\'s quest opened', how: 'NO_OPEN_CHECKUP; #view-tab-tree; #tree-quest-sum',
  run: async (page) => { await showTree(page); await page.click('#tree-quest-sum'); await page.evaluate(() => window.scrollTo(0, 0)); } });

// ---- the states the design review of step R7 asked for: a card of the last rows just tapped (as it lands: no scripted
// scroll), another skill picked, one slip, one solve, a finished region and map, right after a save code, a stopped session
const SAVECODE = require(path.join(ROOT, 'src/savecode.js'));
const ALL_SKILLS = require(path.join(ROOT, 'data/skills.json'));
const codeOf = (done, o) => SAVECODE.encode(Object.assign({ day: '2026-11-10', done, fresh: Object.fromEntries(done.map((id) => [id, '2026-11-10'])), xp: 340, streak: 4, freezes: 1, abilities: [], solved: 14, quests: 2 }, o || {}));
const unitIds = (u) => ALL_SKILLS.filter((s) => s.unit === u).map((s) => s.id);
const tapSkill = async (page, id) => { await page.click('#tree-explorer .te-skill[data-id="' + id + '"]'); await page.waitForFunction((x) => document.getElementById('tree-explorer').getAttribute('data-shown') === '#skill-' + x, id); await page.waitForTimeout(400); };
const practiceFrom = async (page, id, good) => {   // the drawer's own button, then the problem's worked lines or its planted slip
  await showTree(page); await toHash(page, '#skill-' + id); await page.click('#te-panel .tree-practice'); await page.waitForSelector('#view-practice:not([hidden]) #line-0');
  if (await page.$('#ask-skip')) await page.click('#ask-skip').catch(() => {});
  const shown = await page.textContent('#problem-line'), hit = PROBLEMS.problems.filter((p) => shown.includes(p.story || p.text) || (!!p.storyEs && shown.includes(p.storyEs))).sort((a, b) => b.text.length - a.text.length)[0];
  await typeLines(page, good ? hit.solution : hit.sample); await check(page);
};
const LAPTOP = [look(1366, 'light', 'en'), look(1366, 'dark', 'en'), look(1366, 'light', 'es'), look(768, 'light', 'en'), look(390, 'light', 'en')];
add({ name: 'tree-tap-last-row', landed: true, focus: '#te-panel-title', screen: 'Skill tree tab', state: 'a card of the last row of Ground work just tapped, as it lands', how: 'NO_OPEN_CHECKUP; #view-tab-tree; the region\'s card; the last skill tapped', looks: LAPTOP,
  run: async (page) => { await showTree(page); await page.click('#tree-explorer .te-card[data-unit="foundations"]'); await page.waitForSelector('.te-branch'); await tapSkill(page, 'found-percent-change'); } });
add({ name: 'tree-pick-other', landed: true, focus: '#te-panel-title', screen: 'Skill tree tab', state: 'one slip on a greatest common factor problem, then another skill picked: "You are here" beside "Picked"', how: 'found-gcf practiced with its planted slip; #branch-foundations; found-integer-mult-div tapped', looks: LAPTOP, opts: { noAsking: true },
  run: async (page) => { await practiceFrom(page, 'found-gcf', false); await showTree(page); await toHash(page, '#branch-foundations'); await tapSkill(page, 'found-integer-mult-div'); } });
add({ name: 'tree-slip', screen: 'Skill tree tab', state: 'after one slip on a greatest common factor problem: the strip and the map', how: 'found-gcf practiced with its planted slip; #map', looks: LAPTOP, opts: { noAsking: true },
  run: async (page) => { await practiceFrom(page, 'found-gcf', false); await showTree(page); await toHash(page, '#map'); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-solve', screen: 'Skill tree tab', state: 'after one solve on her own: the skill\'s card with its pips, "1 of 3 on your own"', how: 'found-integer-add-sub practiced with its worked lines; #branch-foundations', looks: LAPTOP, opts: { noAsking: true },
  run: async (page) => { await practiceFrom(page, 'found-integer-add-sub', true); await showTree(page); await toHash(page, '#branch-foundations'); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-after-code', screen: 'Skill tree tab', state: 'right after a save code with two regions done: the strip says "Start here today"; done regions beside open and locked ones', how: 'NO_OPEN_CHECKUP; a code with Ground work, Numbers and roots and lin-two-step done; scrolled to the top', looks: LAPTOP,
  run: async (page) => { await loadCode(page, codeOf(unitIds('foundations').concat(unitIds('number'), ['lin-two-step']))); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-region-done', screen: 'Skill tree tab', state: 'a finished region (Numbers and roots, 7 of 7)', how: 'the same code; #branch-number', looks: LAPTOP,
  run: async (page) => { await loadCode(page, codeOf(unitIds('foundations').concat(unitIds('number'), ['lin-two-step']))); await toHash(page, '#branch-number'); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-map-done', screen: 'Skill tree tab', state: 'a finished map: every skill done, two missions flown', how: 'NO_OPEN_CHECKUP; a code with all 141 skills; scrolled to the top', looks: LAPTOP,
  run: async (page) => { await loadCode(page, codeOf(ALL_SKILLS.map((s) => s.id), { xp: 2400, streak: 7, solved: 60, quests: 6, abilities: ['launch-foundations', 'launch-expressions'] })); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-session', screen: 'Skill tree tab', state: 'a session stopped for now: "Keep going", its note under the button', how: 'NO_OPEN_CHECKUP; #ss-start-tree; #ss-stop; #view-tab-tree', looks: LAPTOP,
  run: async (page) => { await showTree(page); await page.click('#ss-start-tree'); await page.waitForSelector('#ss-stop'); await page.click('#ss-stop'); await showTree(page); await page.evaluate(() => window.scrollTo(0, 0)); } });
for (const n of [3, 10]) add({ name: 'tree-rocket-' + n, screen: 'Skill tree tab', state: 'the rocket with ' + n + ' parts (' + n + ' skills done)', how: 'NO_OPEN_CHECKUP; a code with ' + n + ' done skills; #map', looks: [look(1366, 'light', 'en'), look(1366, 'dark', 'en')],
  run: async (page) => { await loadCode(page, codeOf(unitIds('foundations').slice(0, n), { solved: 6 })); await page.evaluate(() => window.scrollTo(0, 0)); } });
add({ name: 'tree-locked', screen: 'Skill tree tab', state: 'a region where nothing can be practiced yet: what opens it, with a way in', how: 'NO_OPEN_CHECKUP; #branch-quadratics', looks: LAPTOP,
  run: async (page) => { await showTree(page); await toHash(page, '#branch-quadratics'); await page.evaluate(() => window.scrollTo(0, 0)); } });

// (the session's pictures are taken as a student gets there: no opt-out, the asking steps on)
const STORY_FIRST = '(() => { const prev = Object.getOwnPropertyDescriptor(window, "StepCheckStepsConfig"); let c; Object.defineProperty(window, "StepCheckStepsConfig", { configurable: true, get() { return prev && prev.get ? prev.get() : c; }, set(v) { v.session.plainFirst = false; if (prev && prev.set) prev.set(v); else c = v; } }); })();';
const AS_SHIPPED = 'the page as shipped: the opening check-up ("New to me" on every card), #qc-go';
add({ name: 'session-learn', landed: true, screen: 'Practice tab, "Today\'s session"', state: 'today\'s session started: its Learn step', how: AS_SHIPPED, opts: { openCheckup: true },
  run: async (page) => { await shippedSession(page); } });
add({ name: 'session-asking', landed: true, screen: 'Practice tab, "Today\'s session"', state: 'a story in the session as it opens: "In your own words" over the sheet that waits (a new skill starts with a plain problem since step Q1)', how: 'the page as shipped, session.plainFirst off so that a story is first; #qc-go, #ss-learn-go', opts: { openCheckup: true, init: STORY_FIRST },
  run: async (page) => { await shippedPractice(page); await page.waitForSelector('#ask-words'); } });
add({ name: 'session-slip', landed: true, screen: 'Practice tab, "Today\'s session"', state: 'the first practice problem after a slip on line 2', how: AS_SHIPPED + ', #ss-learn-go, past the asking steps, "99" in line 2, Check', opts: { openCheckup: true },
  run: async (page) => { await shippedSlip(page); } });
add({ name: 'session-hint', landed: true, screen: 'Practice tab, "Today\'s session"', state: 'the same slip with hint 1', how: 'as session-slip, then [data-fk=pm-hint]', opts: { openCheckup: true },
  run: async (page) => { await shippedSlip(page); await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]'); await page.waitForSelector('[data-fk="hint-1"]'); await page.waitForTimeout(600); } });
add({ name: 'session-exit-miss', landed: true, screen: 'Practice tab, "Today\'s session"', state: 'the last question after a first Check that is not right yet', how: 'as session-exit, a last line of "99", a "how sure" pick, Check', opts: { openCheckup: true },
  run: async (page) => { await shippedExitMiss(page); } });
add({ name: 'session-exit-fixed', landed: true, screen: 'Practice tab, "Today\'s session"', state: 'the last question, fixed: the band says so, "Finish today\'s session" right under it', how: 'as session-exit-miss, then the right last line, Check', opts: { openCheckup: true },
  run: async (page) => { const sol = await shippedExitMiss(page); await page.fill('#line-' + (sol.length - 1), sol[sol.length - 1]); await page.click('#btn-check'); await page.waitForSelector('#feedback-body .solved-band'); await page.waitForTimeout(600); } });
add({ name: 'session-closing', landed: true, focus: '#ss-close-title', screen: 'Practice tab, "Today\'s session"', state: 'today\'s session\'s closing screen', how: AS_SHIPPED + '; each step: #ss-learn-go / the asking steps / #ss-next / #ss-finish, or the bank solution typed + Check + #ss-next-fb, until #ss-close-title (90 s budget)',
  opts: { openCheckup: true }, run: async (page) => { await shippedSession(page); await sessionToEnd(page, 90000); } });
add({ name: 'checkup-anyway', landed: true, screen: 'Skill tree tab, opening check-up', state: '"Want to try one anyway?" after "Not sure" on the first card', how: 'page load, #qc-not-sure', opts: { openCheckup: true },
  run: async (page) => { await page.waitForSelector('#qc-not-sure'); await page.click('#qc-not-sure'); await page.waitForSelector('#qc-skip'); await page.waitForTimeout(300); } });

// step R6: the check-up's graph card and its question (the quick check-up started on the graphs chain, for the picture),
// a session's practice problem under its bar, the last question, and a "Quick review" question
const GRAPH_FIRST = '(() => { const prev = Object.getOwnPropertyDescriptor(window, "StepCheckTreeConfig"); let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return prev && prev.get ? prev.get() : c; }, set(v) { if (v && v.diagnostic && v.diagnostic.quick) v.diagnostic.quick.branches = ["linear-functions", "functions"]; if (prev && prev.set) prev.set(v); else c = v; } }); })();';
add({ name: 'checkup-graph', landed: true, screen: 'Skill tree tab, opening check-up', state: 'a check-up card with a graph (the first card when the check-up starts on the graphs chain)',
  how: 'page load with diagnostic.quick.branches = ["linear-functions", "functions"] (for the picture)', opts: { openCheckup: true, init: GRAPH_FIRST },
  run: async (page) => { await page.waitForSelector('#qc-can'); await page.waitForSelector('#tree-diag svg.vz--given', { timeout: 8000 }); await page.waitForTimeout(200); } });
add({ name: 'checkup-graph-question', landed: true, screen: 'Skill tree tab, opening check-up', state: 'the graph card\'s question after "I can do this"',
  how: 'as checkup-graph, then #qc-can', opts: { openCheckup: true, init: GRAPH_FIRST },
  run: async (page) => { await page.waitForSelector('#qc-can'); await page.click('#qc-can'); await page.waitForSelector('#qc-notsure-yet, #qc-ask'); await page.waitForTimeout(300); } });
add({ name: 'session-practice', landed: true, screen: 'Practice tab, "Today\'s session"', state: 'the sheet of a session\'s first practice problem, line 1 done for the student (nothing checked yet)',
  how: AS_SHIPPED + ', #ss-learn-go, past the asking steps', opts: { openCheckup: true },
  run: async (page) => { await shippedPractice(page); await pastAsking(page); await page.waitForTimeout(400); } });
add({ name: 'session-exit', landed: true, screen: 'Practice tab, "Today\'s session"', state: 'the session\'s last question, "One more on your own" (nothing checked yet)',
  how: 'as session-closing, stopped when the step is "exit"', opts: { openCheckup: true },
  run: async (page) => { await shippedExit(page); } });
add({ name: 'review-question', landed: true, screen: 'Skill tree tab, "Quick review"', state: 'a "Quick review" question (a save code with 10 done skills loaded)',
  how: 'NO_OPEN_CHECKUP; save code ' + CODE_10 + ' loaded on the tree tab; #rv-start',
  run: async (page) => { await loadCode(page, CODE_10); await page.waitForSelector('#rv-start', { timeout: 8000 }); await page.click('#rv-start'); await page.waitForSelector('#rv-answer'); await page.waitForTimeout(300); } });
// step R5: a problem solved inside the session (the band, the session's own Next under it)
add({ name: 'session-solved', landed: true, focus: '#feedback-body .solved-band', screen: 'Practice tab, "Today\'s session"', state: 'a problem solved inside today\'s session: the solved band with the session\'s Next under it',
  how: 'as session-closing, stopped at the first solved problem (.solved-band with #ss-next-fb)', opts: { openCheckup: true },
  run: async (page) => { await shippedSession(page); await sessionToEnd(page, 90000, '#feedback-body .solved-band'); await page.waitForTimeout(600); } });
// step R5: a finished skill's own block. The picture uses a done rule of one solve (the real rule needs three, a mixed
// one and a later one: no first visit ever sees this block), so one typed problem finishes its skill.
const ONE_SOLVE_DONE = '(() => { const prev = Object.getOwnPropertyDescriptor(window, "StepCheckTreeConfig"); let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return prev && prev.get ? prev.get() : c; }, set(v) { if (v && v.progress) { v.progress.done.problems = 1; v.progress.done.explanation.need = false; v.progress.done.varied.need = 0; v.progress.done.spaced.need = 0; } if (prev && prev.set) prev.set(v); else c = v; } }); })();';
add({ name: 'skill-done', landed: true, focus: '#skill-block', screen: 'Practice tab', state: 'a finished skill: its own block under the solved band (the Done stamp, "New skill open" buttons, the ledger, the save code with Copy)',
  how: 'NO_OPEN_CHECKUP; a done rule of ONE solve for the picture (progress.done.problems = 1, no explanation, mixed or later solve); "My own problem": "Simplify −5 + 7", the line "2", #btn-check', opts: { init: ONE_SOLVE_DONE },
  run: async (page, lk) => {
    await openDetails(page, 'pick-fold'); await openDetails(page, 'mode-fold'); await page.click('#tab-custom');
    await page.fill('#custom-problem', (lk.lang === 'es' ? 'Simplifica' : 'Simplify') + ' −5 + 7'); await page.click('#own-use');
    if (await page.$('#own-box[data-stage="confirm"] #own-reading')) await page.click('#own-use');
    await page.waitForFunction(() => { const l = document.getElementById('line-0'); return !!l && l.getClientRects().length > 0 && l.value === ''; });
    await page.fill('#line-0', '2'); await check(page); await page.waitForSelector('#skill-block'); await page.waitForTimeout(700);
  } });

async function findStart(page) {
  await pickProblem(page, 'lin-1');   // a solve of lin-1 from the list (the opening sample is not counted for "Find the mistake")
  await typeLines(page, byId['lin-1'].solution); await check(page); await page.waitForSelector('#row-0.is-ok');
  await openDetails(page, 'pick-fold'); await openDetails(page, 'mode-fold');
  await page.click('#tab-find');
  await page.waitForSelector('#find[data-phase="list"][data-ready="true"]');
  const skill = (await page.$('.find-skill[data-skill="lin-distribute"]')) ? 'lin-distribute' : await page.getAttribute('.find-skill', 'data-skill');
  await page.click('.find-skill[data-skill="' + skill + '"]');
  await page.waitForSelector('#find[data-phase="spot"]');
}
add({ name: 'find-spot', landed: true, screen: 'Practice tab, "Find the mistake"', state: 'a round\'s first screen (tap the line)', how: 'NO_OPEN_CHECKUP + NO_OPEN_ONLY; lin-1 picked from Equations and solved; #mode-fold, #tab-find, .find-skill[data-skill=lin-distribute]',
  opts: { allOpen: true }, run: findStart });
add({ name: 'find-picked', landed: true, focus: '#find-msg', screen: 'Practice tab, "Find the mistake"', state: 'after tapping the slip line (what happened? choices)', how: 'as find-spot, then #find-line-<slip+1> (the slip from src/find.js item())', opts: { allOpen: true },
  run: async (page) => {
    await findStart(page);
    const id = await page.getAttribute('#find', 'data-item'), it = byId[id] && FIND.item(byId[id], {});
    if (!it || !it.ok) throw new Error('no find item for ' + id);
    await page.click('#find-line-' + (it.slip + 1));
    await page.waitForTimeout(400);
  } });

add({ name: 'regents', landed: true, focus: '#rg-title', screen: 'Practice tab, Regents practice', state: 'a Regents practice question', how: 'NO_OPEN_CHECKUP; save code ' + CODE_10 + ' (10 done skills) loaded on the tree tab; #rg-start',
  run: async (page) => { await loadCode(page, CODE_10); await openDetails(page, 'tree-more'); await page.waitForSelector('#rg-start', { state: 'attached' }); await page.click('#rg-start'); await page.waitForSelector('#rg-title'); await page.waitForTimeout(300); } });
// step R8: the other ways to practice, every state of each (docs/design-system.md, "The other ways to practice"). The
// same presses at every look: a Regents choice is tried in the order shown until one is right (or not), and a shown-work
// question is solved with its item's own solution, read from the page's questions.
async function openMode(page, tab) { await openDetails(page, 'pick-fold'); await openDetails(page, 'mode-fold'); await page.click('#tab-' + tab); }
const findItem = async (page) => { const id = await page.getAttribute('#find', 'data-item'), it = byId[id] && FIND.item(byId[id], {}); if (!it || !it.ok) throw new Error('no find item for ' + id); return it; };
async function findSpotted(page) { await findStart(page); const it = await findItem(page); await page.click('#find-line-' + (it.slip + 1)); await page.waitForSelector('#find[data-phase="label"]'); return it; }
async function findSay(page) { const it = await findSpotted(page); await page.click('button.choice[data-id="' + it.mistake + '"]'); await page.waitForSelector('#find[data-phase="say"]'); return it; }
async function findFix(page, lk) { const it = await findSay(page); await page.fill('#find-words', lk.lang === 'es' ? 'Multiplicar el 3 por los dos' : 'Multiply the 3 by both parts'); await page.click('#find-say-go'); await page.waitForSelector('#find[data-phase="fix"]'); return it; }
const FIND_SCREEN = 'Practice tab, "Find the mistake"', FIND_OPTS = { allOpen: true };
add({ name: 'find-empty', landed: true, screen: FIND_SCREEN, state: 'before any skill is practiced', how: '#tab-find', run: async (page) => { await openMode(page, 'find'); await page.waitForSelector('#find[data-ready="true"]'); } });
add({ name: 'find-list', landed: true, screen: FIND_SCREEN, state: 'the list of skills', how: 'one problem solved; #tab-find', opts: FIND_OPTS,
  run: async (page) => { await pickProblem(page, 'lin-1'); await typeLines(page, byId['lin-1'].solution); await check(page); await page.waitForSelector('#row-0.is-ok'); await openMode(page, 'find'); await page.waitForSelector('#find[data-ready="true"]'); } });
add({ name: 'find-more', landed: true, screen: FIND_SCREEN, state: '"More skills" open: the search and the rest by region', how: 'the teacher view on; #tab-find, #find-more', opts: { allOpen: true, query: 'teacher=1' },
  run: async (page) => { await page.evaluate(() => { document.getElementById('for-teachers').open = true; }); await page.check('#teacher-toggle'); await openMode(page, 'find'); await page.waitForSelector('#find-more'); await page.click('#find-more'); await page.waitForSelector('.find-group'); await page.waitForTimeout(300); } });
add({ name: 'find-missed', landed: true, screen: FIND_SCREEN, state: 'a line that checks out was tapped', how: 'as find-spot, then another line', opts: FIND_OPTS,
  run: async (page) => { await findStart(page); const it = await findItem(page); await page.click('#find-line-' + (it.slip === 0 ? 2 : 1)); await page.waitForSelector('#find-msg'); } });
add({ name: 'find-tried', landed: true, screen: FIND_SCREEN, state: 'one of the three choices tried', how: 'as find-picked, then a choice that is not it', opts: FIND_OPTS,
  run: async (page) => { const it = await findSpotted(page); await page.click('button.choice:not([data-id="' + it.mistake + '"])'); await page.waitForTimeout(200); } });
add({ name: 'find-projector', landed: true, screen: FIND_SCREEN, state: 'projector view (teacher view on)', how: 'as find-spot with ?teacher=1, the teacher switch, #find-proj', opts: { allOpen: true, query: 'teacher=1' }, looks: [look(1366, 'light', 'en')],
  run: async (page) => { await findStart(page); await page.evaluate(() => { document.getElementById('for-teachers').open = true; }); await page.check('#teacher-toggle'); await page.click('#find-proj'); await page.waitForTimeout(300); } });
add({ name: 'find-say', landed: true, screen: FIND_SCREEN, state: 'the right choice shown, the own-words step', how: 'as find-picked, then the right choice', opts: FIND_OPTS, run: findSay });
add({ name: 'find-fix', landed: true, screen: FIND_SCREEN, state: 'the fix step', how: 'as find-say, words typed, #find-say-go', opts: FIND_OPTS, run: findFix });
add({ name: 'find-fix-hint', landed: true, screen: FIND_SCREEN, state: 'the fix step with its hint open', how: 'as find-fix, #find-hint-go', opts: FIND_OPTS, run: async (page, lk) => { await findFix(page, lk); await page.click('#find-hint-go'); await page.waitForSelector('#find-hint'); } });
add({ name: 'find-done', landed: true, screen: FIND_SCREEN, state: 'the round is over: the two lines side by side', how: 'as find-fix, the corrected line typed', opts: FIND_OPTS,
  run: async (page, lk) => { const it = await findFix(page, lk); await page.fill('#find-fix', it.corrected); await page.click('#find-fix-go'); await page.waitForSelector('#find[data-phase="done"], #find[data-phase="after"]'); await page.waitForTimeout(300); } });

const WHICH_SCREEN = 'Practice tab, "Which move comes first?"', WHICH_ITEMS = require(path.join(ROOT, 'data/which-move.json')).items;
async function whichSort(page) {
  for (const id of ['lin-9', 'lin-2']) { await pickProblem(page, id); await typeLines(page, byId[id].solution); await check(page); await page.waitForSelector('#row-0.is-ok'); }
  await openMode(page, 'which'); await page.waitForSelector('#which-items');
}
async function whichAll(page) { await whichSort(page); for (const it of WHICH_ITEMS) { await page.evaluate((id) => document.getElementById(id).click(), 'wm-' + it.id + '-' + it.bins.recommended); await page.waitForSelector('#wm-fb-' + it.id, { state: 'attached' }); } await page.click('#wm-go-' + WHICH_ITEMS[WHICH_ITEMS.length - 1].id); await page.waitForSelector('#which-mixed'); }
add({ name: 'which-locked', landed: true, screen: WHICH_SCREEN, state: 'what opens it', how: 'NO_OPEN_ONLY; #tab-which', opts: { allOpen: true }, run: async (page) => { await openMode(page, 'which'); await page.waitForSelector('#which-locked'); } });
add({ name: 'which-sort', landed: true, screen: WHICH_SCREEN, state: 'the sort, nothing picked', how: 'lin-9 and lin-2 solved; #tab-which', opts: { allOpen: true }, run: whichSort });
add({ name: 'which-works', landed: true, screen: WHICH_SCREEN, state: 'the recommended first move picked, "Next equation"', how: 'as which-sort, S1: combine', opts: { allOpen: true },
  run: async (page) => { await whichSort(page); await page.click('label[for="wm-S1-combine"]'); await page.waitForSelector('#wm-go-S1'); } });
add({ name: 'which-reason', landed: true, screen: WHICH_SCREEN, state: 'another move that works, and the reason answered', how: 'as which-sort, S1: both sides, takes', opts: { allOpen: true },
  run: async (page) => { await whichSort(page); await page.click('label[for="wm-S1-both-sides"]'); await page.waitForSelector('#wm-fb-S1'); await page.click('label[for="wmr-S1-takes"]'); await page.waitForSelector('#wm-rfb-S1'); } });
add({ name: 'which-not', landed: true, screen: WHICH_SCREEN, state: 'a pick that is not a first move', how: 'as which-sort, S1: distribute', opts: { allOpen: true }, run: async (page) => { await whichSort(page); await page.click('label[for="wm-S1-distribute"]'); await page.waitForSelector('#wm-fb-S1'); } });
add({ name: 'which-ready', landed: true, screen: WHICH_SCREEN, state: 'all ten sorted', how: 'as which-sort, every recommended move', opts: { allOpen: true }, run: whichAll });
add({ name: 'which-mixed', landed: true, screen: WHICH_SCREEN, state: 'mixed practice: the move picked before line 1', how: 'as which-ready, #which-mixed', opts: { allOpen: true }, run: async (page) => { await whichAll(page); await page.click('#which-mixed'); await page.waitForSelector('#which-pick:not([hidden]) button'); await page.waitForTimeout(200); } });
add({ name: 'which-mixed-picked', landed: true, screen: WHICH_SCREEN, state: 'mixed practice: the pick made, the sheet open', how: 'as which-mixed, the second move', opts: { allOpen: true }, run: async (page) => { await whichAll(page); await page.click('#which-mixed'); await page.waitForSelector('#which-pick:not([hidden]) button'); await page.click('#which-pick button[data-bin="combine"]'); await page.waitForSelector('#which-picked'); await page.waitForTimeout(200); } });

const RG_SCREEN = 'Practice tab, Regents practice';
async function rgSet(page, day) { await loadCode(page, CODE_10); await openDetails(page, 'tree-more'); await page.waitForSelector('#rg-start', { state: 'attached' }); if (day) await page.evaluate(() => document.getElementById('rg-day').click()); await page.click('#rg-start'); await page.waitForSelector('#rg-title'); await page.waitForTimeout(200); }
const rgPhase = (page) => page.getAttribute('#regents', 'data-phase');
async function rgTo(page, want) {   // on to the first question `want` accepts
  for (let i = 0; i < 12; i++) { if (await want()) return; await page.click((await vis(page, '#rg-hand-in')) ? '#rg-hand-in' : '#rg-next'); await page.waitForTimeout(150); }
  throw new Error('the set has no such question');
}
async function rgMissed(page) {   // the first choice of a question that is not right on its first pick
  for (let i = 0; i < 8; i++) { await page.click('#rg-choices .rg-choice[data-choice="0"]'); await page.waitForSelector('#rg-fb'); if (await page.$('.choice.is-tried')) return; await page.click('#rg-next'); await page.waitForTimeout(150); }
  throw new Error('no miss');
}
async function rgSolve(page, upTo, slip) {   // the shown-work question on the sheet, by its own solution (upTo: fewer lines; slip: added to the last)
  const lines = await page.evaluate(() => { const sq = (x) => String(x || '').replace(/[\s·*−-]/g, ''), txt = sq(document.querySelector('#problem-line').textContent); const it = (window.StepCheckRegentsItems.items || window.StepCheckRegentsItems).find((x) => x.type === 'cr' && ([x.story, x.storyEs, x.text, x.textEs].some((w) => w && sq(w) === txt) || (!x.story && x.text.length > 12 && txt.endsWith(sq(x.text.replace(/^\S+\s/, ''))))));   // (in Spanish only the instruction differs)
    return it && it.solution; });
  if (!lines) throw new Error('no solution for the question on the sheet');
  const use = upTo ? lines.slice(0, upTo) : lines; if (slip) use[use.length - 1] += slip;
  await typeLines(page, use); await check(page); await page.waitForTimeout(400);
}
add({ name: 'regents-tried', landed: true, screen: RG_SCREEN, state: 'a choice tried that is not it', how: 'as regents, #rg-choices first choice', run: async (page) => { await rgSet(page); await rgMissed(page); } });
add({ name: 'regents-right', landed: true, screen: RG_SCREEN, state: 'the right choice after a try', how: 'as regents-tried, the next choices until one is right', run: async (page) => { await rgSet(page); await rgMissed(page); for (let k = 1; k < 4 && !(await page.$('.rg-choice.is-right')); k++) { await page.click('#rg-choices .rg-choice[data-choice="' + k + '"]'); await page.waitForTimeout(150); } } });
add({ name: 'regents-work', landed: true, screen: RG_SCREEN, state: 'a question with shown work, nothing typed', how: 'as regents, #rg-next to the first shown-work question', run: async (page) => { await rgSet(page); await rgTo(page, async () => (await rgPhase(page)) === 'cr'); } });
add({ name: 'regents-credit', landed: true, screen: RG_SCREEN, state: 'shown work checked: all its credits', how: 'as regents-work, the item\'s solution, #btn-check', run: async (page) => { await rgSet(page); await rgTo(page, async () => (await rgPhase(page)) === 'cr'); await rgSolve(page); } });
add({ name: 'regents-slip', landed: true, screen: RG_SCREEN, state: 'shown work with a slip in line 1: the coach\'s card, then what the work would earn', how: 'as regents-work, the first line of the solution with + 1 at its end, #btn-check', run: async (page) => { await rgSet(page); await rgTo(page, async () => (await rgPhase(page)) === 'cr'); await rgSolve(page, 1, ' + 1'); } });
add({ name: 'regents-graph', landed: true, screen: RG_SCREEN, state: 'a question on the grid', how: 'as regents, #rg-next to the grid question', run: async (page) => { await rgSet(page); await rgTo(page, async () => (await rgPhase(page)) === 'cr' && await vis(page, '#grid-panel')); } });
add({ name: 'regents-day-graph', landed: true, screen: RG_SCREEN, state: '"Like the real day": the question on the grid', how: 'as regents-day, #rg-next / #rg-hand-in to the grid question', run: async (page) => { await rgSet(page, true); await rgTo(page, async () => (await rgPhase(page)) === 'cr' && await vis(page, '#grid-panel')); } });
add({ name: 'regents-end', landed: true, screen: RG_SCREEN, state: 'the end of a set: some credits earned', how: 'as regents, two questions tried, shown work solved, #rg-next to the end', run: async (page) => { await rgSet(page); await rgMissed(page); await page.click('#rg-next'); for (let k = 0; k < 4 && !(await page.$('.rg-choice.is-right')); k++) { await page.click('#rg-choices .rg-choice[data-choice="' + k + '"]'); await page.waitForTimeout(100); } await rgTo(page, async () => (await rgPhase(page)) === 'cr'); await rgSolve(page); await rgTo(page, async () => (await rgPhase(page)) === 'end'); } });
add({ name: 'regents-day', landed: true, screen: RG_SCREEN, state: '"Like the real day": a choice picked, nothing said about it', how: 'the switch #rg-day on, #rg-start, the first choice', run: async (page) => { await rgSet(page, true); await page.click('#rg-choices .rg-choice[data-choice="0"]'); await page.waitForSelector('#rg-fb'); } });

const OWN_SCREEN = 'Practice tab, "My own problem"', ownText = (lk) => (lk.lang === 'es' ? 'Resuelve' : 'Solve') + ' 3x + 5x + 4 = 20';
add({ name: 'own-empty', landed: true, screen: OWN_SCREEN, state: 'nothing typed yet', how: '#tab-custom', run: async (page) => { await openMode(page, 'custom'); } });
add({ name: 'own-read', landed: true, screen: OWN_SCREEN, state: '"Is this your problem?" with the checker\'s reading', how: 'a problem typed, #own-use', run: async (page, lk) => { await openMode(page, 'custom'); await page.fill('#custom-problem', ownText(lk)); await page.click('#own-use'); await page.waitForSelector('#own-reading'); } });
add({ name: 'own-used', landed: true, screen: OWN_SCREEN, state: 'the problem is on the sheet', how: 'as own-read, #own-use', run: async (page, lk) => { await openMode(page, 'custom'); await page.fill('#custom-problem', ownText(lk)); await page.click('#own-use'); await page.waitForSelector('#own-reading'); await page.click('#own-use'); await page.waitForTimeout(300); } });
add({ name: 'own-slip', landed: true, screen: OWN_SCREEN, state: 'a slip in the problem\'s first line: the coach\'s card beside it', how: 'as own-used, "2x + 4 = 20", #btn-check', run: async (page, lk) => { await openMode(page, 'custom'); await page.fill('#custom-problem', ownText(lk)); await page.click('#own-use'); await page.waitForSelector('#own-reading'); await page.click('#own-use'); await page.waitForTimeout(200); await page.fill('#line-0', '2x + 4 = 20'); await check(page); await page.waitForSelector('#row-0.is-wrong'); await page.waitForTimeout(300); } });
add({ name: 'path-watch', landed: true, screen: 'Practice tab, "Like terms practice"', state: 'the Watch stage', how: 'NO_OPEN_ONLY; #tab-path', opts: { allOpen: true }, run: async (page) => { await openMode(page, 'path'); await page.waitForSelector('#path-level'); await page.click('#path-next-step'); await page.waitForTimeout(300); } });
add({ name: 'path-finish', landed: true, screen: 'Practice tab, "Like terms practice"', state: 'the Finish stage: line 1 done for her', how: 'as path-watch, #path-my-turn', opts: { allOpen: true }, run: async (page) => { await openMode(page, 'path'); await page.waitForSelector('#path-level'); await page.click('#path-my-turn'); await page.waitForTimeout(400); } });
add({ name: 'own-photo', landed: true, screen: OWN_SCREEN, state: 'a photo of the problem chosen (the AI coach mocked ON)', how: '#own-photo-input', opts: { mock: true }, run: async (page) => { await aiOn(page); await openMode(page, 'custom'); await page.setInputFiles('#own-photo-input', { name: 'problem.png', mimeType: 'image/png', buffer: await page.screenshot({ clip: { x: 0, y: 200, width: 320, height: 200 } }) }); await page.waitForSelector('#own-photo-thumb'); await page.waitForTimeout(200); } });

add({ name: 'ask-words', landed: true, screen: 'Practice tab, a word problem', state: 'word-4: "In your own words"', how: 'word-4 picked', opts: { allOpen: true }, run: async (page) => { await pickProblem(page, 'word-4'); await page.waitForSelector('#ask-words'); } });
async function askPick(page, lk) { await pickProblem(page, 'word-4'); await page.waitForSelector('#ask-words'); await page.fill('#ask-words', lk.lang === 'es' ? 'Cuántos gigas puede comprar' : 'How many gigabytes Jordan can buy'); await page.press('#ask-words', 'Enter'); await page.waitForSelector('#ask-pick-title'); }
async function askMiss(page, n) {   // n choices that are not it (a right one ends the step: start over with the others)
  let hit = 0; for (let k = 0; k < 3 && hit < n; k++) { if (!(await page.$('#ask-ch-' + k + ':not([aria-disabled="true"])'))) continue; const words = await page.$eval('#ask-ch-' + k, (e) => e.textContent); if (/an inequality|una desigualdad|as an ineq/i.test(words)) continue; await page.click('#ask-ch-' + k); await page.waitForTimeout(150); hit++; }
}
add({ name: 'ask-tried', landed: true, screen: 'Practice tab, a word problem', state: 'one choice tried, the hint under them', how: 'as word-problem, a choice that is not it', opts: { allOpen: true }, run: async (page, lk) => { await askPick(page, lk); await askMiss(page, 1); } });
add({ name: 'ask-shown', landed: true, screen: 'Practice tab, a word problem', state: 'two tries: the right one shown with its "Answer" tag', how: 'as ask-tried, one more', opts: { allOpen: true }, run: async (page, lk) => { await askPick(page, lk); await askMiss(page, 2); } });
add({ name: 'ask-work', landed: true, screen: 'Practice tab, a word problem', state: 'the sheet open under "Your words" and "Find"', how: 'as ask-shown, #ask-pick-go', opts: { allOpen: true }, run: async (page, lk) => { await askPick(page, lk); await askMiss(page, 2); await page.click('#ask-pick-go'); await page.waitForSelector('#ask[data-stage="work"]'); await page.waitForTimeout(200); } });
add({ name: 'display', screen: 'header, Display panel', state: 'the Display panel open', how: 'NO_OPEN_CHECKUP; #display-toggle',
  run: async (page) => { await page.click('#display-toggle'); await page.waitForSelector('#dp-title'); } });
add({ name: 'savecode', focus: '#tree-save', screen: 'Skill tree tab, save box', state: 'a save code shown (after a save code with 10 done skills was loaded)', how: 'NO_OPEN_CHECKUP; save code loaded on the tree tab (#save-input, Enter)',
  run: async (page) => { await loadCode(page, CODE_10); await page.waitForSelector('#save-code'); await page.$eval('#tree-save', (e) => e.scrollIntoView()); } });
add({ name: 'glossary', focus: '#gl-pop', screen: 'Practice tab', state: 'a math word\'s card open (the first dotted word of the problem line)', how: 'NO_OPEN_CHECKUP; #problem-line .gl-term (first)',
  run: async (page) => { await page.click('#problem-line .gl-term, .gl-term'); await page.waitForSelector('#gl-pop'); } });
add({ name: 'handoff', focus: '#ho-card', screen: 'Practice tab', state: '"Show your teacher" card open after one solved problem', how: 'NO_OPEN_CHECKUP; lin-1 solved; #ho-show',
  run: async (page) => { await solveSample(page); await page.waitForSelector('#ho-show', { state: 'attached' }); await page.click('#ho-show'); await page.waitForSelector('#ho-card'); await page.$eval('#ho-card', (e) => e.scrollIntoView()); } });

// the Teacher app (English only)
add({ name: 'teacher-signin', screen: 'Teacher app (/teacher)', state: 'the sign-in screen beside "Make a new class"', how: 'class server in this process; /teacher', looks: ENGLISH_LOOKS,
  opts: { server: 'teacher', path: '/teacher', noFix: true }, run: async (page) => { await page.waitForSelector('#si-code'); } });
add({ name: 'teacher-new-class', screen: 'Teacher app (/teacher)', state: 'a new class: its code and key shown once', how: '/teacher; #btn-make', looks: ENGLISH_LOOKS,
  opts: { server: 'teacher', path: '/teacher', noFix: true }, run: async (page) => { await page.click('#btn-make'); await page.waitForSelector('#made-code'); } });
async function teacherSignIn(page) {
  const made = await makeClass(SERVER.base, CLASS_EVENTS);
  await page.fill('#si-code', made.code); await page.fill('#si-key', made.key); await page.click('#si-go');
  await page.waitForSelector('#t-mistakes, #t-body'); await page.waitForTimeout(300);
}
add({ name: 'teacher-dashboard', screen: 'Teacher app (/teacher)', state: 'the dashboard as it opens after sign-in (Today), ' + CLASS_EVENTS.length + ' class events', how: 'POST /api/class, POST /api/class/event ×' + CLASS_EVENTS.length + '; /teacher; #si-code, #si-key, #si-go',
  looks: ENGLISH_LOOKS, opts: { server: 'teacher', path: '/teacher', noFix: true }, run: teacherSignIn });
add({ name: 'teacher-dashboard-7d', screen: 'Teacher app (/teacher)', state: 'the dashboard\'s 7-day view ("What to reteach tomorrow")', how: 'as teacher-dashboard, then #period-7',
  looks: ENGLISH_LOOKS, opts: { server: 'teacher', path: '/teacher', noFix: true }, run: async (page) => { await teacherSignIn(page); await page.click('#period-7'); await page.waitForTimeout(300); } });

// states
add({ name: 'state-unreadable', focus: '#btn-check', screen: 'Practice tab', state: 'an unreadable line checked (the error state)', how: 'NO_OPEN_CHECKUP; Clear; "2x + = )14" typed; #btn-check',
  run: async (page) => { await clearSheet(page); await typeLines(page, ['2x + = )14']); await check(page); await page.waitForSelector('#row-0.is-unreadable'); } });
add({ name: 'state-ai-off', focus: '#how-ai', screen: 'Practice tab, footer', state: 'the AI coach off: "How it works" open with its "The AI coach is off" line (the header pill is hidden while off)', how: 'NO_OPEN_CHECKUP; no sample mock, no server; the footer\'s first <details> opened',
  run: async (page) => { await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'off', null, { timeout: 12000 }); await page.evaluate(() => { const d = document.querySelector('.foot details'); d.open = true; d.scrollIntoView(); }); } });
add({ name: 'state-class-join', screen: 'student app on the class server', state: 'the "Join a class" box open in the header', how: 'class server; / ; #class-toggle', opts: { server: 'student', path: '/' },
  run: async (page) => { await page.waitForSelector('#class-toggle:not([hidden])'); await page.click('#class-toggle'); await page.waitForSelector('#class-code'); } });
add({ name: 'state-class-join-error', screen: 'student app on the class server', state: 'the join box with a code in the wrong shape (its kind message)', how: 'as state-class-join; "abc" in #class-code, Enter', opts: { server: 'student', path: '/' },
  run: async (page) => { await page.waitForSelector('#class-toggle:not([hidden])'); await page.click('#class-toggle'); await page.fill('#class-code', 'abc'); await page.press('#class-code', 'Enter'); await page.waitForFunction(() => (document.getElementById('class-msg') || {}).textContent); } });

// ------------------------------------------------------------------ the run
async function shoot(browser, sc, lk, outDir) {
  const file = sc.name + '--' + lk.id + '.png', t0 = Date.now();
  const row = { file, scenario: sc.name, screen: sc.screen, width: lk.width, theme: lk.theme, lang: lk.lang, state: sc.state, how: sc.how, ok: true, note: '' };
  let P = null;
  try {
    P = await open(browser, lk, sc.opts);
    await sc.run(P.page, lk);
  } catch (e) {
    row.ok = false; row.note = String(e && e.message || e).split('\n')[0].slice(0, 300);
  }
  if (P) {
    try {
      await P.page.waitForTimeout(200);
      // the window exactly as the page left it after the scenario's last press (no scroll by this script): where a
      // student lands. The --view shot below is centred by this script, so it cannot show that.
      if (sc.landed) { const lfile = file.replace(/\.png$/, '--landed.png'); await P.page.screenshot({ path: path.join(outDir, lfile), animations: 'disabled' }); row.landed = lfile; }
      if (TOP) { await P.page.evaluate(() => window.scrollTo(0, 0)); await P.page.waitForTimeout(100); await P.page.screenshot({ path: path.join(outDir, file.replace(/\.png$/, '--top.png')), animations: 'disabled' }); }
      await P.page.screenshot({ path: path.join(outDir, file), fullPage: true, animations: 'disabled' });
      // and one window's worth around the state the scenario is about, when that sits further down a long page
      if (sc.focus) {
        const vfile = file.replace(/\.png$/, '--view.png');
        const found = await P.page.evaluate((q) => { const e = document.querySelector(q); if (!e || !e.getClientRects().length) return false; e.scrollIntoView({ block: 'center' }); return true; }, sc.focus).catch(() => false);
        if (found) { await P.page.waitForTimeout(150); await P.page.screenshot({ path: path.join(outDir, vfile), animations: 'disabled' }); row.view = vfile; }
        else row.note += (row.note ? '; ' : '') + 'no ' + sc.focus + ' on screen for the window shot';
      }
    } catch (e) { row.ok = false; row.note += (row.note ? '; ' : '') + 'screenshot: ' + String(e && e.message || e).split('\n')[0].slice(0, 200); row.file = ''; }
    if (P.errors.length) row.note += (row.note ? '; ' : '') + 'page errors: ' + P.errors.slice(0, 3).join(' | ').slice(0, 300);
    await P.ctx.close().catch(() => {});
  } else row.file = '';
  row.ms = Date.now() - t0;
  return row;
}

function indexMd(rows, started, ms, ran) {
  const esc = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const failed = rows.filter((r) => !r.ok);
  const out = ['# Design review screenshots', '',
    rows.length + ' shots, ' + failed.length + ' with a failed step. Last run of `node scripts/design-shots.js`: ' + started + ', ' + ran + ' shots in ' + Math.round(ms / 1000) + ' s' +
    (ran < rows.length ? ' (an --only / --looks run; the other rows are from earlier runs into this folder)' : '') + '.', '',
    'Full-page PNGs at device scale 1. Student pages: dist/standalone.html with a fixed Math.random and date (2026-11-10), math.js and the web faces served locally (when DESIGN_FONTS is set), ' +
    (NO_VOICE ? 'no speech in the browser' : 'a mocked device voice (the "Read aloud" buttons show)') + ', and no teacher link (?teacher=1 is never added). ' +
    'Class server pages: server/index.js in this process (temporary classes file). A FAILED shot shows the page where the step stopped. ' +
    'A "view" shot is one window (not the full page) scrolled to the state the scenario is about.', ''];
  out.push('| File | Window shot | Scenario | Screen | Width | Theme | Lang | State shown | How it got there | Result |');
  out.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rows) out.push('| ' + (r.file ? '[' + r.file + '](' + r.file + ')' : '(none)') + ' | ' + (r.view ? '[view](' + r.view + ')' : '') + (r.landed ? ' [as landed](' + r.landed + ')' : '') + ' | ' + esc(r.scenario) + ' | ' + esc(r.screen) + ' | ' + r.width + ' | ' + r.theme + ' | ' + r.lang + ' | ' + esc(r.state) + ' | ' + esc(r.how) + ' | ' + (r.ok ? 'ok' : '**FAILED**') + (r.note ? ': ' + esc(r.note) : '') + ' |');
  if (failed.length) { out.push('', '## Failed steps', ''); failed.forEach((r) => out.push('- `' + r.scenario + '` ' + r.width + ' ' + r.theme + ' ' + r.lang + ': ' + esc(r.note))); }
  return out.join('\n') + '\n';
}

async function main() {
  if (LIST) { S.forEach((s) => console.log(s.name.padEnd(24) + s.looks.map((l) => l.id).join(', '))); return; }
  if (!OUT) { console.error('Usage: node scripts/design-shots.js <outDir> [--only=name,...] [--jobs=3] [--list]'); process.exit(2); }
  for (const f of [STANDALONE, path.join(ROOT, 'dist', 'teacher.html')]) if (!fs.existsSync(f)) { console.error('Missing ' + path.relative(ROOT, f) + ': run `npm run build` first.'); process.exit(2); }
  const chosen = ONLY.length ? S.filter((s) => ONLY.includes(s.name) || ONLY.some((o) => o.endsWith('*') && s.name.startsWith(o.slice(0, -1)))) : S;
  if (!chosen.length) { console.error('No scenario matches --only=' + ONLY.join(',') + ' (see --list)'); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true });
  const started = new Date().toISOString(), t0 = Date.now();
  const browser = fs.existsSync(CHROMIUM) ? await chromium.launch({ executablePath: CHROMIUM }) : await chromium.launch();
  const jobs = [];
  chosen.forEach((sc) => {
    sc.looks.forEach((lk) => { if (!LOOKS.length || LOOKS.includes(lk.id)) jobs.push({ sc, lk }); });
    LOOKS.forEach((id) => { const lk = lookOf(id); if (lk && !sc.looks.some((x) => x.id === id) && (lk.lang === 'en' || sc.looks.some((x) => x.lang === 'es'))) jobs.push({ sc, lk }); });
  });
  const rows = new Array(jobs.length);
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const i = next++, j = jobs[i];
      rows[i] = await shoot(browser, j.sc, j.lk, OUT);
      console.log((rows[i].ok ? 'ok     ' : 'FAILED ') + j.sc.name + ' ' + j.lk.id + ' (' + (rows[i].ms / 1000).toFixed(1) + ' s)' + (rows[i].note ? ' ' + rows[i].note : ''));
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, worker));
  } finally {
    await browser.close().catch(() => {});
    await stopServer();
  }
  const ms = Date.now() - t0;
  // a run with --only keeps the rows of the other scenarios already in index.md
  const indexFile = path.join(OUT, 'index.md');
  let all = rows;
  if ((ONLY.length || LOOKS.length) && fs.existsSync(path.join(OUT, '.rows.json'))) {
    try {
      const prev = JSON.parse(fs.readFileSync(path.join(OUT, '.rows.json'), 'utf8'));
      const order = S.map((s) => s.name);
      const key = (r) => r.scenario + '|' + r.width + '-' + r.theme + '-' + r.lang, mine = new Set(rows.map(key));
      all = prev.filter((r) => !mine.has(key(r))).concat(rows).sort((a, b) => order.indexOf(a.scenario) - order.indexOf(b.scenario));
    } catch (e) { /* write this run's rows only */ }
  }
  fs.writeFileSync(path.join(OUT, '.rows.json'), JSON.stringify(all, null, 1));
  fs.writeFileSync(indexFile, indexMd(all, started, ms, rows.length));
  const failed = rows.filter((r) => !r.ok).length;
  console.log('\n' + rows.length + ' shots in ' + Math.round(ms / 1000) + ' s, ' + failed + ' with a failed step. ' + indexFile);
}

main().catch((e) => { console.error(e); stopServer().finally(() => process.exit(1)); });
