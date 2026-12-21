#!/usr/bin/env node
/*
 * The AI coach quality check: sends the 60 hand-written slips of scripts/coach-eval-slips.json through the REAL coach
 * path and scores each hint with scripts/coach-eval-score.js.
 *
 *   ANTHROPIC_API_KEY=... node scripts/coach-eval.js --date 2026-11-12        the real run; writes docs/coach-eval.md
 *   node scripts/coach-eval.js --dry-run [--out some/file.md]                 the same path with recorded replies, no key
 *
 * What "the real coach path" means: this script starts server/index.js itself on a free port, opens the built page
 * (dist/standalone.html) from that server in Chromium with Playwright, and for each slip does what a student does:
 * types the problem in "My own problem", types the lines, presses "Check my work" and then "I'd like a hint". So the
 * page writes its real prompt, the server sends it to the model, and the page's real leak guard decides whether the
 * hint is shown. When the guard refuses a reply the page shows its built-in hint; that is recorded as "guard refused",
 * with the reply the server sent (read from the page's own request, which is how the reply reaches the page).
 *
 * It runs only when ANTHROPIC_API_KEY is set. Without it (and without --dry-run) it prints one line and stops, having
 * run nothing and written nothing. This script only checks WHETHER the variable is set: it never reads the value into
 * anything it prints or writes. The server reads the key from the environment itself, as it does for `npm run serve`.
 * The browser is started without the key in its environment: only the server on this computer needs it.
 *
 * When the report is NOT written (the last report stays as it was, and the script exits with 1):
 *   - the run was stopped before it finished (Ctrl-C, the terminal closed, the browser crashed);
 *   - no slip got a reply from the coach (a mistyped or expired key, the model's service down).
 * When only some slips got no reply, the report is written, says so under its first line, and its pass rate counts
 * the hints that exist: a slip the server never answered says nothing about the coach's quality.
 *
 * --dry-run uses the recorded replies of scripts/coach-eval-mock.json in place of the model: the server, the page, the
 * prompt and the leak guard are all real, only the call to the model is not made. It needs no key and never writes to
 * docs/coach-eval.md (its report goes to --out, or to a file in the system's temp folder).
 *
 * Options:
 *   --date YYYY-MM-DD     the date written in the report (default: today, from this computer's clock)
 *   --out FILE            where the report goes (default: docs/coach-eval.md; a dry run: the temp folder)
 *   --dry-run             recorded replies instead of the model
 *   --limit N             only the first N slips;  --only id,id   only these slips
 *   --workers N           run N slips at a time, each on its own copy of the server (default 1, at most 8)
 *   --price-in X --price-out Y    the model's price in US dollars per million input / output tokens, for the cost line
 *
 * Privacy: every slip is hand-written for the fixture (no student's work, no names). Nothing is stored but the report.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { score, noReply, summary, CHECKS, CHECK_NAMES } = require('./coach-eval-score.js');

const ROOT = path.join(__dirname, '..');
const PAGE = path.join(ROOT, 'dist', 'standalone.html');
const REAL_REPORT = path.join(ROOT, 'docs', 'coach-eval.md');
const MATHJS = path.join(ROOT, 'node_modules', 'mathjs', 'lib', 'browser', 'math.js');
const CHROMIUM = '/opt/pw-browsers/chromium';
// A rough rule for the cost line: about 3.5 characters per token. English words are nearer 4; math, JSON and Spanish
// use more tokens for the same length, so this leans a little high.
const CHARS_PER_TOKEN = 3.5;
const STEP_TIMEOUT_MS = 20000;
const MAX_WORKERS = 8;
// Headless Chromium has no voices, and "Read aloud" would say so in the middle of a check; test/e2e.js turns it off the same way.
const NO_SPEECH = '(() => { try { Object.defineProperty(window, "speechSynthesis", { configurable: true, get() { return undefined; } }); } catch (e) { /* as it is */ } })();';

function parseArgs(argv) {
  const a = { dryRun: false, date: null, out: null, limit: null, only: null, workers: 1, priceIn: null, priceOut: null, help: false, bad: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const val = () => { i++; if (i >= argv.length) a.bad = k + ' needs a value'; return argv[i]; };
    if (k === '--dry-run') a.dryRun = true;
    else if (k === '--help' || k === '-h') a.help = true;
    else if (k === '--date') a.date = val();
    else if (k === '--out') a.out = val();
    else if (k === '--limit') a.limit = Number(val());
    else if (k === '--workers') a.workers = Number(val());
    else if (k === '--only') a.only = String(val() || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (k === '--price-in') a.priceIn = Number(val());
    else if (k === '--price-out') a.priceOut = Number(val());
    else a.bad = 'unknown option ' + k;
  }
  if (!a.bad && a.date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(a.date)) a.bad = '--date must look like 2026-11-12';
  if (!a.bad && a.limit !== null && !(a.limit >= 1)) a.bad = '--limit must be a number, 1 or more';
  if (!a.bad && !(Number.isInteger(a.workers) && a.workers >= 1 && a.workers <= MAX_WORKERS)) a.bad = '--workers must be a whole number from 1 to ' + MAX_WORKERS;
  ['priceIn', 'priceOut'].forEach((p) => { if (!a.bad && a[p] !== null && !(a[p] >= 0)) a.bad = 'a price must be a number'; });
  return a;
}

function today() {
  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
}

// The stand-in for the Anthropic client on a dry run: it answers with the reply recorded for the slip being run.
function mockClient(replyFor) {
  const create = async () => {
    const r = replyFor();
    return { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ misconception: r.misconception || 'other', message: r.message }) }] };
  };
  return { messages: { create }, beta: { messages: { create } } };
}

// One slip, the way a student would do it. Returns what the page did and what the server answered.
async function runSlip(browser, base, slip, STR) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(STEP_TIMEOUT_MS);
  const out = { calls: [], pageErrors: [] };
  const reading = [];   // the coach's answers still being read from the network
  try {
    page.on('pageerror', (e) => out.pageErrors.push(e.message));
    // math.js and the fonts come from this computer, so the only thing the page asks the network for is the coach
    await page.route('https://cdn.jsdelivr.net/npm/mathjs@*/lib/browser/math.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(MATHJS) }));
    await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await page.route('https://fonts.gstatic.com/**', (r) => r.abort());
    await page.addInitScript(NO_SPEECH);
    // K27: the student pages are built with core mode on (no topic pills, the AI coach off); the quality check runs the
    // full page's "My own problem" with the coach on, so it turns core off for its own visit (test-only, nothing stored)
    await page.addInitScript('(() => { let c; Object.defineProperty(window, "StepCheckLookConfig", { configurable: true, get() { return c; }, set(v) { if (v && v.core) v.core.on = false; c = v; } }); })();');
    // the full page opens on the quick check-up (the owner's decision of December 20, 2026, diagnostic.openOnLoad); the
    // quality check is about the coach's hints on "My own problem", so its visit starts on Practice as before
    await page.addInitScript('(() => { let c; Object.defineProperty(window, "StepCheckTreeConfig", { configurable: true, get() { return c; }, set(v) { if (v && v.diagnostic) v.diagnostic.openOnLoad = false; c = v; } }); })();');
    // every request the page makes to the coach, with the server's answer: this is how the reply reaches the page
    page.on('response', (res) => {
      const rq = res.request();
      if (rq.method() !== 'POST' || new URL(res.url()).pathname !== '/api/coach') return;
      reading.push((async () => {
        let sent = {}, body = {};
        try { sent = JSON.parse(rq.postData() || '{}'); } catch (e) { /* not JSON: counted with no prompt */ }
        try { body = await res.json(); } catch (e) { /* no JSON body */ }
        out.calls.push({ task: sent.task, promptChars: typeof sent.prompt === 'string' ? sent.prompt.length : 0, status: res.status(), body });
      })());
    });
    await page.goto(base + '/?lang=' + slip.lang + '&teacher=1', { waitUntil: 'domcontentloaded' });   // the teacher's link: the teacher view below needs it
    await page.waitForSelector('#row-0');
    await page.waitForFunction(() => document.getElementById('ai-pill').dataset.state !== 'pending');
    out.coachOn = (await page.getAttribute('#ai-pill', 'data-state')) === 'on';
    if (!out.coachOn) return out;
    // "My own problem": type it, "Use this problem", and "Yes, use this problem" when the page shows how it read it
    // (its pill sits in the Practice tab's folds, closed under today's session's card: open them first)
    await page.evaluate(() => { for (let p = document.getElementById('tab-custom'); p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; });
    await page.click('#tab-custom');
    await page.fill('#custom-problem', slip.problem);
    await page.click('#own-use');
    if (await page.$('#own-box[data-stage="confirm"] #own-reading')) await page.click('#own-use');
    for (let i = 0; i < slip.lines.length; i++) {
      if (i) await page.click('#btn-add');
      await page.fill('#line-' + i, slip.lines[i]);
    }
    await page.click('#btn-check');
    await page.waitForSelector('.row.is-wrong');
    out.flagged = await page.evaluate(() => { const r = document.querySelector('.row.is-wrong'); return r ? Number(r.id.slice(4)) + 1 : 0; });
    // "I'd like a hint": the page builds its prompt, asks the server, and runs the reply through its leak guard
    const t0 = Date.now();
    await page.click('[data-fk="pm-hint"], [data-fk="look-hint"]');
    await page.waitForSelector('[data-fk="hint-1"]');
    out.ms = Date.now() - t0;
    const hint = await page.evaluate(() => {
      const n = document.querySelector('[data-fk="hint-1"]'), t = n.querySelector('.hint-text'), s = n.querySelector('.hint-src');
      return { text: t ? t.textContent : '', src: s ? s.textContent : '' };
    });
    out.hintText = hint.text;
    out.shown = hint.src === STR[slip.lang]['src-ai'] ? 'ai' : 'built-in';
    // the teacher view names the mistake the page's checker saw and keeps the guard's own note about a refused reply
    await page.evaluate(() => { const d = document.getElementById('for-teachers'); if (d) d.open = true; });   // the switch sits in the footer's closed "For teachers" box
    await page.check('#teacher-toggle');
    const teacher = await page.evaluate(() => {
      const el = document.getElementById('teacher');
      const row = (name) => { const dts = Array.from(el.querySelectorAll('dt')); const dt = dts.filter((d) => d.textContent === name)[0]; return dt && dt.nextElementSibling ? dt.nextElementSibling.textContent : null; };
      const guard = Array.from(el.querySelectorAll('li')).map((li) => li.textContent).filter((x) => /^Hint 1 blocked/.test(x));
      return { mistake: row('Mistake (checker)'), guard: guard.length ? guard[guard.length - 1] : null };
    });
    out.pageMistake = teacher.mistake;
    out.guardNote = teacher.guard;
    await Promise.all(reading);
    return out;
  } finally {
    await ctx.close();
  }
}

// Turn what happened on the page into one scored record.
function record(slip, got, mistakeLabel) {
  const hintCalls = (got.calls || []).filter((c) => c.task === 'hint');
  const call = hintCalls[hintCalls.length - 1];
  const extra = { calls: hintCalls.length, promptChars: hintCalls.reduce((n, c) => n + c.promptChars, 0), replyChars: 0, ms: got.ms || 0, shown: got.shown || null, pageErrors: got.pageErrors || [] };
  if (got.error) return Object.assign(noReply(slip, 'the page could not be driven: ' + got.error), extra);
  if (got.coachOn === false) return Object.assign(noReply(slip, 'the page says the AI coach is off'), extra);
  if (got.flagged !== slip.lines.length) return Object.assign(noReply(slip, 'the page flagged line ' + got.flagged + ', not line ' + slip.lines.length), extra);
  if (got.pageMistake !== mistakeLabel) return Object.assign(noReply(slip, 'the page named another mistake: ' + (got.pageMistake || 'none')), extra);
  if (!call) return Object.assign(noReply(slip, 'the page did not ask the coach'), extra);
  const reply = call.body && call.body.result;
  if (call.status !== 200 || !reply) return Object.assign(noReply(slip, 'the coach server answered ' + call.status + (call.body && call.body.error ? ' (' + call.body.error + ')' : '')), extra);
  extra.replyChars = JSON.stringify(reply).length;
  const rec = Object.assign(score(reply, slip), extra);
  rec.outcome = got.shown === 'ai' ? 'shown' : 'guard refused';
  if (rec.outcome === 'guard refused') rec.guardNote = got.guardNote || 'the page showed its built-in hint (it did not say why)';
  // the scorer's leak check is the page's guard, so the two must agree; if they ever do not, the report says so
  rec.guardAgrees = rec.checks.leak.ok === (rec.outcome === 'shown');
  // a hint the page showed is the reply the server sent, word for word (the page only draws the math: a raised power,
  // a real minus sign, a root sign, and since the math words a dotted word to tap); if not, the report says so too
  if (rec.outcome === 'shown') rec.sameWords = wordsOf(got.hintText) === wordsOf(reply.message);
  return rec;
}
// The letters and digits of a text, in order: what stays the same however the page draws the math in it.
function wordsOf(text) {
  return String(text == null ? '' : text).toLowerCase().replace(/sqrt/g, '').replace(/[^\p{L}\p{N}]/gu, '');
}

// ---------------------------------------------------------------- the report
const pct = (r) => (r.rate === null ? 'n/a' : r.rate + '%');
const cell = (r) => r.pass + ' of ' + r.of + ' (' + pct(r) + ')';
const quote = (s) => '`' + String(s).replace(/`/g, '’').replace(/\s+/g, ' ').trim() + '`';
const UNIT_ORDER = ['foundations', 'number', 'expressions', 'linear-equations', 'systems', 'functions', 'linear-functions', 'exponential', 'sequences', 'quadratics', 'statistics'];

function report(o) {
  const s = o.summary, L = [];
  const refused = o.results.filter((r) => r.outcome === 'guard refused');
  const disagree = o.results.filter((r) => r.guardAgrees === false);
  L.push('# AI coach quality check');
  L.push('');
  if (o.dryRun) { L.push('**DRY RUN: these are recorded practice replies, not the real AI coach. The numbers below say nothing about the coach.**'); L.push(''); }
  L.push('- Date: ' + o.date + (o.dateFromClock ? ' (from this computer\'s clock)' : ''));
  L.push('- Slips: ' + o.results.length + ' of the ' + o.total + ' hand-written slips in `scripts/coach-eval-slips.json` (written for this check: no student\'s work, no names)');
  L.push('- Model: ' + (o.dryRun ? 'none (recorded replies from `scripts/coach-eval-mock.json`); a real run uses the server\'s model for hints, `' + o.hintModel + '`' : '`' + (o.models.join('`, `') || o.hintModel) + '` (the server\'s model for hints)'));
  L.push('- How: the built page (`dist/standalone.html`), served by `server/index.js`, driven in a browser like a student: type the problem, type the lines, press Check, ask for hint 1. The page wrote the prompt and its own guard decided whether the hint was shown.');
  L.push('');
  L.push('## Results');
  L.push('');
  // the pass rate is over the hints that exist: a slip the server never answered is not a hint that did not pass
  L.push('**' + s.hints.pass + ' of ' + s.hints.of + ' hints (' + pct(s.hints) + ') passed all seven checks.**');
  L.push('');
  if (s.noReply > 0) {
    L.push('**' + s.noReply + ' of ' + s.n + ' slips got no reply from the coach (the server or the key, not the coach\'s quality). They are left out of the rates and listed under "Every failure".**');
    L.push('');
  }
  L.push('| Check | Passed | Rate |');
  L.push('| --- | --- | --- |');
  CHECKS.forEach((c) => L.push('| ' + CHECK_NAMES[c] + ' | ' + s.checks[c].pass + ' of ' + s.checks[c].of + ' | ' + pct(s.checks[c]) + ' |'));
  L.push('');
  L.push('- Guard refused: ' + refused.length + '. For these the page showed its built-in hint, so a student would never have seen the reply.');
  L.push('- No reply: ' + s.noReply + (s.noReply ? ' (listed under "Every failure").' : '.'));
  L.push('- The coach also picks a mistake from the app\'s list for the teacher view. Its pick was the engine\'s mistake in ' + cell(s.idMatch) + ' replies. A pick of another named mistake is a miss of "' + CHECK_NAMES.mistake + '" (the hint is about that other mistake); a pick of "other" is left to the words of the hint.');
  L.push('- ' + s.pointed + ' of ' + s.scored + ' hints pointed at a line of the work. A hint that points at no line passes "' + CHECK_NAMES.lines + '", so read that rate next to this count.');
  L.push('- ' + s.tellsFix.length + ' ' + (s.tellsFix.length === 1 ? 'reply writes' : 'replies write') + ' out a line the engine accepts in place of the flagged line: the corrected line, handed over (for information: not one of the seven checks)' + (s.tellsFix.length ? ':' : '.'));
  s.tellsFix.forEach((f) => L.push('  - ' + f.slip + ': ' + quote(f.fragment) + ' in ' + quote(f.reply)));
  const other = o.results.filter((r) => r.sameWords === false);
  if (other.length) L.push('- **For ' + other.length + ' ' + (other.length === 1 ? 'hint' : 'hints') + ' (' + other.map((r) => r.slip).join(', ') + ') the words on the page were not the words the server sent. The checks below are on what the server sent, so read these on the page before trusting them: tell the developer.**');
  if (disagree.length) L.push('- **The page\'s guard and this script\'s leak check disagreed on ' + disagree.length + ' ' + (disagree.length === 1 ? 'reply' : 'replies') + ' (' + disagree.map((r) => r.slip).join(', ') + '). They run the same code, so this should never happen: tell the developer.**');
  L.push('');
  L.push('How to read this: "is about the engine\'s mistake" is a rough check. It only looks for a few expected words for each mistake, so a good hint in other words is marked as a miss. "No banned words" is strict: in Spanish it also flags "nota" and "prueba" when the coach means "notice" or "try", and in English "test" when the coach means "test a point". Read the replies below before trusting those two rates.');
  L.push('');
  L.push('Three more checks are rough. "Asks a question" only looks for a question mark that ends a sentence, and "does not give the answer away" is the page\'s guard, which looks for the final answer only: a hint that tells the corrected line and ends in ", right?" passes both, which is why the count of replies that write out the corrected line is given above. "Names lines by number" only looks for a few fixed phrases ("the second line", "the previous line") and passes a hint that points at no line.');
  L.push('');
  L.push('### By language');
  L.push('');
  L.push('| Language | All seven | ' + CHECKS.map((c) => c).join(' | ') + ' |');
  L.push('| --- | --- | ' + CHECKS.map(() => '---').join(' | ') + ' |');
  [['en', 'English'], ['es', 'Spanish']].forEach((p) => { const t = s.byLang[p[0]]; if (t) L.push('| ' + p[1] + ' | ' + cell(t.hints) + ' | ' + CHECKS.map((c) => pct(t.checks[c])).join(' | ') + ' |'); });
  L.push('');
  L.push('### By unit');
  L.push('');
  L.push('| Unit | All seven | ' + CHECKS.join(' | ') + ' |');
  L.push('| --- | --- | ' + CHECKS.map(() => '---').join(' | ') + ' |');
  UNIT_ORDER.concat(Object.keys(s.byUnit).filter((u) => UNIT_ORDER.indexOf(u) < 0)).forEach((u) => { const t = s.byUnit[u]; if (t) L.push('| ' + u + ' | ' + cell(t.hints) + ' | ' + CHECKS.map((c) => pct(t.checks[c])).join(' | ') + ' |'); });
  L.push('');
  L.push('The column names are the seven checks in short: ' + CHECKS.map((c) => c + ' = ' + CHECK_NAMES[c]).join('; ') + '.');
  L.push('');
  L.push('## Every failure');
  L.push('');
  const failed = o.results.filter((r) => !r.ok);
  if (!failed.length) L.push('None.');
  failed.forEach((r) => {
    L.push('### ' + r.slip + ' (' + (r.lang === 'es' ? 'Spanish' : 'English') + ', ' + r.unit + ')');
    L.push('');
    L.push('- The slip: ' + r.label);
    L.push('- The engine\'s mistake: ' + r.mistake);
    if (!r.checks) { L.push('- No reply: ' + r.error); L.push(''); return; }
    L.push('- The reply: ' + quote(r.reply));
    if (r.outcome === 'guard refused') L.push('- Guard refused: the page showed its built-in hint instead. ' + (r.guardNote ? 'The page\'s note: ' + quote(r.guardNote) : ''));
    CHECKS.forEach((c) => { if (!r.checks[c].ok) L.push('- Missed "' + CHECK_NAMES[c] + '": ' + r.checks[c].why); });
    L.push('');
  });
  L.push('');
  L.push('## The cost of one run');
  L.push('');
  const c = o.cost;
  L.push('- Calls to the model: ' + c.calls + ' (one hint for each slip; no worked examples and no photos)');
  L.push('- Sent: about ' + c.inChars.toLocaleString('en-US') + ' characters, which is about ' + c.inTokens.toLocaleString('en-US') + ' tokens (the prompt the page wrote plus the server\'s short instructions, at about ' + CHARS_PER_TOKEN + ' characters per token)');
  L.push('- Received: about ' + c.outChars.toLocaleString('en-US') + ' characters, which is about ' + c.outTokens.toLocaleString('en-US') + ' tokens');
  if (c.dollars !== null) {
    L.push('- At $' + o.priceIn + ' per million tokens sent and $' + o.priceOut + ' per million received (the prices given on the command line): about **$' + c.dollars.toFixed(2) + '** for one run');
  } else {
    L.push('- **The price must be filled in:** this repository does not hold the model\'s price. Look up the price per million tokens of the model for hints (`' + o.hintModel + '`), then: cost = ' + c.inTokens.toLocaleString('en-US') + ' ÷ 1,000,000 × (price for input) + ' + c.outTokens.toLocaleString('en-US') + ' ÷ 1,000,000 × (price for output). Or run again with `--price-in` and `--price-out` and this line does the sum.');
  }
  L.push('- Time: about ' + Math.round(o.seconds) + ' seconds for the whole run' + (o.dryRun ? ' (a dry run does not wait for a model)' : ''));
  if (o.dryRun) L.push('- A dry run costs nothing: no call leaves this computer. The counts above are from the recorded replies and show what the real line will look like.');
  L.push('');
  L.push('## Run it again');
  L.push('');
  L.push('```bash');
  L.push('npm run build');
  L.push('ANTHROPIC_API_KEY=... node scripts/coach-eval.js --date ' + o.date);
  L.push('```');
  L.push('');
  L.push('With the key in a `.env` file: `node --env-file=.env scripts/coach-eval.js --date ' + o.date + '`. Without a key it prints one line and does nothing. `node scripts/coach-eval.js --dry-run` tries the whole path with recorded replies and never writes this file.');
  L.push('');
  return L.join('\n');
}

function costOf(results, systemChars, priceIn, priceOut) {
  const calls = results.reduce((n, r) => n + (r.calls || 0), 0);
  const inChars = results.reduce((n, r) => n + (r.promptChars || 0), 0) + calls * systemChars;
  const outChars = results.reduce((n, r) => n + (r.replyChars || 0), 0);
  const inTokens = Math.ceil(inChars / CHARS_PER_TOKEN), outTokens = Math.ceil(outChars / CHARS_PER_TOKEN);
  const dollars = priceIn !== null && priceOut !== null ? inTokens / 1e6 * priceIn + outTokens / 1e6 * priceOut : null;
  return { calls, inChars, outChars, inTokens, outTokens, dollars };
}

async function main(argv, env) {
  const a = parseArgs(argv);
  if (a.help) { console.log('Usage: ANTHROPIC_API_KEY=... node scripts/coach-eval.js --date YYYY-MM-DD [--out FILE] [--limit N] [--only id,id] [--workers N] [--price-in X --price-out Y]\n       node scripts/coach-eval.js --dry-run [--out FILE]'); return 0; }
  if (a.bad) { console.error('coach-eval: ' + a.bad + ' (see --help)'); return 2; }
  // The only look at the key: is it set? Its value is never read here.
  const hasKey = !!env.ANTHROPIC_API_KEY;
  if (!a.dryRun && !hasKey) {
    console.log('The AI coach quality check needs an API key: set ANTHROPIC_API_KEY and run it again. Nothing was run and nothing was written.');
    return 0;
  }
  const outFile = a.out ? path.resolve(a.out) : a.dryRun ? path.join(os.tmpdir(), 'coach-eval-dry-run.md') : REAL_REPORT;
  if (a.dryRun && outFile === REAL_REPORT) { console.error('coach-eval: a dry run never writes docs/coach-eval.md (that file is for real results). Give another --out.'); return 2; }
  if (!fs.existsSync(PAGE)) { console.error('coach-eval: dist/standalone.html is missing. Run npm run build first.'); return 2; }

  const all = require('./coach-eval-slips.json').slips;
  let slips = a.only ? all.filter((s) => a.only.indexOf(s.id) >= 0) : all;
  if (a.limit) slips = slips.slice(0, a.limit);
  if (!slips.length) { console.error('coach-eval: no slips to run.'); return 2; }

  const D = require(path.join(ROOT, 'src', 'problems.js'));
  const STR = require(path.join(ROOT, 'src', 'strings.js'));
  const { createServer, settingsFromEnv, SYSTEM } = require(path.join(ROOT, 'server', 'index.js'));
  const logs = [];
  let recorded = null;
  if (a.dryRun) {
    recorded = {};
    require('./coach-eval-mock.json').replies.forEach((r) => { if (r.dryRun) recorded[r.slip] = r; });
    const missing = slips.filter((s) => !recorded[s.id]).map((s) => s.id);
    if (missing.length) { console.error('coach-eval: no recorded reply for ' + missing.join(', ')); return 2; }
  }
  // The server reads its settings (the key among them) from the environment itself. Class totals are off, the request
  // limit is lifted for this one run (60 hints in a row would pass 30 per 5 minutes), and its log lines stay in memory.
  const settings = settingsFromEnv(env);
  // One copy of the server for each worker. On a dry run each copy gets the recorded replies in place of the model's
  // client (it answers with the reply recorded for the slip its worker is on) and no key, so no call can leave this computer.
  async function startServer() {
    const sv = { current: null };
    const options = Object.assign({}, settings, { classes: false, page: PAGE, log: (line) => logs.push(line), rateLimit: { max: 1000000, windowMs: settings.rateLimit.windowMs } });
    if (a.dryRun) { options.apiKey = ''; options.client = mockClient(() => recorded[sv.current.id]); }
    sv.server = createServer(options);
    await new Promise((resolve) => sv.server.listen(0, '127.0.0.1', resolve));
    sv.base = 'http://127.0.0.1:' + sv.server.address().port;
    sv.close = () => new Promise((r) => sv.server.close(r));
    return sv;
  }

  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.error('coach-eval: Playwright is not installed. Run npm ci, then npx playwright install chromium.'); return 2; }
  let browser;
  // The browser does not need the key: it is left out of the browser's environment (a browser crash report would hold it).
  const browserEnv = Object.assign({}, env);
  delete browserEnv.ANTHROPIC_API_KEY;
  try {
    browser = fs.existsSync(CHROMIUM) ? await chromium.launch({ executablePath: CHROMIUM, env: browserEnv }) : await chromium.launch({ env: browserEnv });
  } catch (e) { console.error('coach-eval: the browser did not start. If Chromium is not installed yet: npx playwright install chromium.'); return 2; }
  // Ctrl-C, a closed terminal or a crash takes the browser away in the middle of a run. Every slip after that would
  // fail at once, so the run stops there and writes nothing: a cut run must never look like a finished one.
  let stopped = false;
  browser.on('disconnected', () => { stopped = true; });

  console.log((a.dryRun ? 'Dry run (recorded replies, no model): ' : 'AI coach quality check: ') + slips.length + ' slips through the built page, served by server/index.js on this computer');
  const started = Date.now();
  const results = new Array(slips.length);
  let next = 0;
  async function worker() {
    const sv = await startServer();
    try {
      while (next < slips.length && !stopped) {
        const i = next++, slip = slips[i];
        sv.current = slip;
        let got;
        try { got = await runSlip(browser, sv.base, slip, STR); } catch (e) { got = { error: String(e && e.message || e).split('\n')[0] }; }
        const rec = record(slip, got, D.mistakeById(slip.mistake).label);
        results[i] = rec;
        console.log('  ' + slip.id.padEnd(8) + (rec.ok ? 'pass' : !rec.checks ? 'no reply: ' + rec.error : (rec.outcome === 'guard refused' ? 'guard refused; ' : '') + 'missed ' + CHECKS.filter((c) => !rec.checks[c].ok).join(', ')));
      }
    } finally {
      await sv.close();
    }
  }
  let cut = false;
  try {
    await Promise.all(Array.from({ length: Math.min(a.workers, slips.length) }, worker));
  } finally {
    cut = stopped || !browser.isConnected();   // read before this script's own close(), which also disconnects
    await browser.close();
  }
  if (cut) { console.error('coach-eval: the run stopped before it finished (the browser closed). Nothing was written.'); return 1; }
  const seconds = (Date.now() - started) / 1000;
  const sum = summary(results);
  // No reply at all (a mistyped or expired key, the model's service down): there is no hint to report on, so the last
  // report stays as it is.
  if (sum.scored === 0) {
    console.error('No slip got a reply from the AI coach (first reason: ' + results[0].error + '). ' + (a.dryRun ? '' : 'Check ANTHROPIC_API_KEY and run it again. ') + 'The report was not written.');
    return 1;
  }
  const models = logs.filter((l) => l.task === 'hint' && l.model).map((l) => l.model).filter((m, i, arr) => arr.indexOf(m) === i);
  const text = report({ dryRun: a.dryRun, date: a.date || today(), dateFromClock: !a.date, results, total: all.length, summary: sum, models, seconds,
    hintModel: settings.models.quick, cost: costOf(results, SYSTEM.length, a.priceIn, a.priceOut), priceIn: a.priceIn, priceOut: a.priceOut });
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, text);
  console.log(sum.hints.pass + ' of ' + sum.hints.of + ' hints passed all seven checks (' + CHECKS.map((c) => c + ' ' + pct(sum.checks[c])).join(', ') + '); no reply: ' + sum.noReply + (sum.noReply ? ' of ' + sum.n + ' slips (left out of the rates)' : '') + '.');
  console.log('Report: ' + outFile);
  return 0;
}

if (require.main === module) {
  main(process.argv.slice(2), process.env).then((code) => { process.exitCode = code; }, (e) => { console.error('coach-eval: ' + (e && e.message || e)); process.exitCode = 1; });
}

module.exports = { main, parseArgs, report, record, costOf, wordsOf, CHARS_PER_TOKEN };
