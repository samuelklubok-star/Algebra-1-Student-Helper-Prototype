/*
 * End-to-end test of the built page in Chromium, with and without a mock of Claude's `sample` capability.
 * Usage: node test/e2e.js   (screenshots go to test/screens/)
 */
const fs = require('fs');
const path = require('path');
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
    else if (input.includes('Write a SHORT worked example')) kind = 'example';
    else if (input.includes('guiding question')) kind = 'hint1';
    else if (input.includes('specific nudge')) kind = 'hint2';
    else if (input.includes('explained one step')) kind = 'explain';
    calls.push({ kind, modelTier: opts.modelTier, images: !!opts.images, input });
    await wait(400);
    if (opts.signal && opts.signal.aborted) throw { code: 'cancelled', message: 'stopped' };
    if (window.__failNext) { window.__failNext = false; throw { code: 'rate_limited', message: 'slow down' }; }
    switch (kind) {
      case 'transcribe': return { problem: null, lines: ['2x + 3 = 14', '2x = 11', 'x = 5.5'], unclear: [1] };
      case 'hint1': return { misconception: 'distribute-partial', message: 'In line 1, the 2 is outside the parentheses. Which terms inside should it multiply?' };
      case 'hint2': return { misconception: 'distribute-partial', message: 'Look at the 3 in line 1. So x = 4.' };
      case 'example':
        exampleCalls++;
        if (exampleCalls === 1) return { misconception: 'distribute-partial', example_problem: 'Solve 3(x - 2) = 9', example_steps: ['3x - 2 = 9', 'x = 11/3'], point: 'See the 3?' };
        return { misconception: 'distribute-partial', example_problem: 'Solve 3(x - 2) = 9', example_steps: ['3x - 6 = 9', '3x = 15', 'x = 5'], point: 'Notice that the 3 multiplies both the x and the 2.' };
      case 'explain': return { verdict: 'good', feedback: 'Yes! Subtracting 6 from both sides keeps the equation balanced.' };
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

async function newPage(browser, opts) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 900 }, colorScheme: opts.dark ? 'dark' : 'light', deviceScaleFactor: opts.scale || 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.route('https://artifact.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: page_html }));
  await page.route('https://cdn.jsdelivr.net/npm/mathjs@15.2.0/lib/browser/math.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(MATHJS) }));
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: fontCss }));
  await page.route('https://fonts.gstatic.com/local/**', (r) => {
    const rel = r.request().url().split('/local/')[1];
    r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(FONT_DIR, rel)) });
  });
  if (opts.mock) await page.addInitScript(MOCK);
  dbg('goto');
  await page.goto('https://artifact.test/' + (opts.query || ''), { waitUntil: 'domcontentloaded' });
  dbg('loaded');
  await page.waitForSelector('#row-0');
  dbg('rows');
  await page.evaluate(() => Promise.race([document.fonts.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 3000))]));
  dbg('fonts');
  return { page, ctx, errors };
}

async function text(page, sel) { return (await page.textContent(sel)) || ''; }

let browser;
(async () => {
  browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }).catch(() => chromium.launch());

  // ------------------------------------------------ 1. No AI available
  {
    const { page, ctx, errors } = await newPage(browser, {});
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    ok('no-AI: pill says built-in hints', (await text(page, '#ai-pill')).includes('off'));
    ok('no-AI: sample loaded and line 1 flagged', await page.$eval('#row-0', (el) => el.classList.contains('is-wrong')));
    ok('no-AI: later lines not checked', await page.$eval('#row-2', (el) => el.classList.contains('is-unchecked')));
    const fb = await text(page, '#feedback-body');
    ok('no-AI: verdict names line 1', fb.includes('Line 1 needs another look'), fb);
    ok('no-AI: built-in distribution question', fb.includes('which terms inside the group does it multiply'), fb);
    ok('no-AI: photo box hidden', await page.$eval('#photo', (el) => el.hidden));
    await page.screenshot({ path: path.join(SHOTS, 'desktop-light-sample.png'), fullPage: true });
    // ladder without AI
    await page.click('text=I’m still stuck');
    await page.waitForSelector('text=Hint 2');
    ok('no-AI: nudge shown', (await text(page, '#feedback-body')).includes('number outside the parentheses multiplied every term'));
    await page.click('text=Show me a similar example');
    await page.waitForSelector('text=Hint 3');
    ok('no-AI: example fallback shown', (await text(page, '#feedback-body')).includes('ask your teacher'));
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
    await page.click('text=Use this problem');
    await page.fill('#line-0', '3x = 18');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', 'x = 6');
    await page.click('#btn-check');
    ok('no-AI: custom problem solved', (await text(page, '#feedback-body')).includes('Every step checks out'));
    // an equation with no solution ends without x by itself, and the finish message says so
    await page.fill('#custom-problem', 'Solve 2(x + 4) = 2x + 5');
    await page.click('text=Use this problem');
    await page.fill('#line-0', '2x + 8 = 2x + 5');
    await page.press('#line-0', 'Enter');
    await page.fill('#line-1', '8 = 5');
    await page.click('#btn-check');
    const noneFb = await text(page, '#feedback-body');
    ok('no-AI: no-solution equation finishes with a fitting message', noneFb.includes('your last line shows there is no solution') && !noneFb.includes('is by itself'), noneFb.slice(0, 200));
    // bad custom problem
    await page.fill('#custom-problem', 'Solve 2x + 3y = 7');
    await page.click('text=Use this problem');
    ok('no-AI: two-variable problem refused', (await text(page, '#topic-body')).includes('one variable'));
    // inequality flip, teacher view
    await page.click('#tab-inequality');
    await page.click('text=Solve −2x + 7');
    await page.click('#btn-sample');
    await page.click('#btn-check');
    ok('no-AI: inequality flip question', (await text(page, '#feedback-body')).includes('inequality symbol'));
    await page.check('#teacher-toggle');
    const tv = await text(page, '#teacher');
    ok('teacher view: answer and tags shown', tv.includes('≥') && tv.includes('inequality-flip'), tv.slice(0, 300));
    ok('teacher view: the problem\'s skills from the skill map', tv.includes('Skills') && tv.includes('Solve a linear inequality that requires reversing the sign'), tv.slice(0, 400));
    await page.uncheck('#teacher-toggle');
    // systems of two equations
    await page.click('#tab-system');
    await page.click('text=Solve the system: y = 2x + 1');
    await page.click('#btn-sample');
    await page.click('#btn-check');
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
    const qfFb = await text(page, '#feedback-body');
    ok('no-AI: quadratic formula −b² question', qfFb.includes('Line 1 needs another look') && qfFb.includes('b²'), qfFb.slice(0, 300));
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
    let fb = await text(page, '#feedback-body');
    ok('es: verdict in Spanish', fb.includes('La línea 1 necesita otra mirada'), fb.slice(0, 200));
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
    await page.click('#tab-custom');
    await page.fill('#custom-problem', 'Resuelve 3x − 7 = 11');
    await page.click('text=Usar este problema');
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
    const server = createServer({ client, log: () => {}, page: path.join(ROOT, 'dist', 'standalone.html') });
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
    await page.waitForSelector('text=From the AI coach');
    const fb = await text(page, '#feedback-body');
    ok('server: AI hint shown through /api/coach', fb.includes('which terms inside the parentheses does the 2 multiply'), fb.slice(0, 300));
    ok('server: request names the task and carries the prompt', requests.length > 0 && requests[0].task === 'hint' && requests[0].prompt.includes('SECRET'), requests[0] && requests[0].task);
    ok('server: hint went to the quick model', upstream.length > 0 && upstream[0].model === 'claude-haiku-4-5', upstream[0] && upstream[0].model);
    await page.check('#teacher-toggle');
    ok('server: teacher view names the coach server', (await text(page, '#teacher')).includes('on (coach server)'));
    ok('server: no page errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    await new Promise((r) => server.close(r));
  }

  // ------------------------------------------------ 4. Screenshots: phone light/dark, desktop dark
  {
    const { page, ctx } = await newPage(browser, { mock: true, viewport: { width: 390, height: 844 }, scale: 2 });
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state === 'on');
    await page.screenshot({ path: path.join(SHOTS, 'phone-light-top.png') });
    await page.click('#btn-check');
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
    await page.waitForSelector('text=From the AI coach');
    await page.screenshot({ path: path.join(SHOTS, 'phone-dark-full.png'), fullPage: true });
    await ctx.close();
  }
  {
    const { page, ctx } = await newPage(browser, { dark: true });
    await page.screenshot({ path: path.join(SHOTS, 'desktop-dark-sample.png'), fullPage: true });
    await ctx.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.pass);
  results.forEach((r) => console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.detail ? '  -- ' + String(r.detail).slice(0, 400) : '')));
  console.log(`\n${results.length - failed.length}/${results.length} browser checks passed`);
  process.exitCode = failed.length ? 1 : 0;
})().catch(async (e) => {
  console.error(e);
  results.filter((r) => !r.pass).forEach((r) => console.log('FAIL ' + r.name + '  -- ' + String(r.detail).slice(0, 300)));
  process.exitCode = 1;
  if (browser) await browser.close().catch(() => {});
});
