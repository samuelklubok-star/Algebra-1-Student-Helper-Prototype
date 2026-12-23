/*
 * How long a student on a slow phone waits before the first screen can be used (page size and speed, item 7a; step Q10).
 * Usage: node scripts/load-time.js [--page <file>] [--runs 5] [--no-throttle] [--json]
 *   --page   the built page to time (default dist/standalone.html); a page built from an older commit works too
 *   --runs   how many cold loads of each kind (default 5; the median and the range are printed)
 *
 * What it does, with plain Playwright as test/e2e.js does (Chromium at /opt/pw-browsers/chromium, else Playwright's own):
 *  - serves the page from server/index.js on a free port, twice over: as the server sends it to a browser that reads gzip
 *    (the server gzips the page since this step), and with gzip turned off (what the server sent before, and what a plain
 *    file host with no compression sends);
 *  - opens it in a new browser profile each time (nothing cached, nothing compiled before), with Chrome's own slow-phone
 *    settings through the DevTools protocol: the network at 1.6 Mbps down, 750 kbps up and 563 ms of delay per request
 *    ("Slow 4G"), and the processor slowed 4 times;
 *  - math.js and the font list are not part of the page file. A stand-in on this machine sends math.js gzipped, as the
 *    CDN does, and an empty font list, through the same slow network, so their wait is in the number;
 *  - the clock runs from the start of the navigation to the first moment when the first screen is there, its main button is
 *    visible and enabled, and the browser is free to answer a tap. The first screen is the quick check-up's first card
 *    ("I can do this") since December 2026; on a page built before that it is the work sheet (its first line and the Check
 *    button), so an older build can still be timed beside a new one. Then the script presses that button and waits for what
 *    it opens, to be sure it really works; that press is not timed;
 *  - the longest task: the longest time the browser could not answer a tap, from the start until that moment.
 *
 * It also prints the bytes that crossed the network for the page each way. Nothing is stored or sent anywhere else: both
 * servers listen on 127.0.0.1 only and are closed at the end. No AI key is used (the coach is off).
 *
 * The numbers move with the machine: run it on a quiet machine before quoting them, and compare a "before" and an
 * "after" page in the same sitting.
 */
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const { createServer } = require(path.join(ROOT, 'server', 'index.js'));

// "Slow 4G" as this step's brief gives it; bytes per second for the DevTools protocol
const NET = { downKbps: 1600, upKbps: 750, latencyMs: 563 };
const CPU_SLOWDOWN = 4;
const MATHJS = path.join(ROOT, 'node_modules', 'mathjs', 'lib', 'browser', 'math.js');

function args(argv) {
  const o = { page: path.join(ROOT, 'dist', 'standalone.html'), runs: 5, throttle: true, json: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--page') o.page = path.resolve(argv[++i]);
    else if (argv[i] === '--runs') o.runs = Math.max(1, parseInt(argv[++i], 10) || 5);
    else if (argv[i] === '--no-throttle') o.throttle = false;
    else if (argv[i] === '--json') o.json = true;
  }
  return o;
}
const median = (list) => { const s = list.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const secs = (ms) => (ms / 1000).toFixed(1) + ' s';
const kb = (n) => (n / 1024).toFixed(0) + ' KB';
const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const close = (server) => new Promise((resolve) => server.close(resolve));

// Runs in the page before any of its scripts: notes the moment the first screen is usable, and the longest task before it.
const WATCH = `(() => {
  const on = (id) => { const b = document.getElementById(id); return !!(b && !b.disabled && b.offsetParent !== null); };
  const usable = () => on('qc-can') || (!!document.getElementById('row-0') && on('btn-check'));
  window.__longest = 0;
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__longest = Math.max(window.__longest, e.duration); })).observe({ type: 'longtask', buffered: true }); } catch (e) { /* no long tasks in this browser */ }
  const mo = new MutationObserver(() => {
    if (!usable()) return;
    mo.disconnect();
    setTimeout(() => { window.__usableAt = performance.now(); }, 0);   // after the task that started the app: the browser is free to answer a tap
  });
  mo.observe(document, { childList: true, subtree: true });
})();`;

async function oneLoad(browser, url, standIn, o) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });   // a phone, a new profile: cold
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  // math.js and the font list go to the stand-in, through the same slow network (the page never sees another address)
  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: 'https://cdn.jsdelivr.net/*' }, { urlPattern: 'https://fonts.googleapis.com/*' }, { urlPattern: 'https://fonts.gstatic.com/*' }] });
  cdp.on('Fetch.requestPaused', (ev) => {
    const to = /jsdelivr/.test(ev.request.url) ? standIn + '/math.js' : standIn + '/fonts.css';
    cdp.send('Fetch.continueRequest', { requestId: ev.requestId, url: to }).catch(() => {});
  });
  await cdp.send('Network.enable');
  let pageBytes = 0;
  const ids = {};
  cdp.on('Network.requestWillBeSent', (ev) => { ids[ev.requestId] = ev.request.url; });
  cdp.on('Network.loadingFinished', (ev) => { if (ids[ev.requestId] === url) pageBytes = ev.encodedDataLength; });
  if (o.throttle) {
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: NET.latencyMs, downloadThroughput: NET.downKbps * 1000 / 8, uploadThroughput: NET.upKbps * 1000 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  }
  await page.addInitScript(WATCH);
  await page.goto(url, { waitUntil: 'commit', timeout: 180000 });
  await page.waitForFunction(() => typeof window.__usableAt === 'number', null, { timeout: 180000, polling: 100 });
  await page.waitForTimeout(50);   // the last long task is reported a moment after it ends
  const t = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const paint = performance.getEntriesByType('paint').find((p) => p.name === 'first-contentful-paint');
    return { usable: window.__usableAt, frame: paint ? paint.startTime : null, pageArrived: nav.responseEnd || null, longest: Math.round(window.__longest), card: !!document.getElementById('qc-can') };
  });
  // the button really works: press it, and what it opens comes (not timed)
  if (t.card) {
    const was = await page.evaluate(() => document.getElementById('qc-head').textContent);
    await page.click('#qc-can', { timeout: 60000 });
    await page.waitForFunction((x) => { const e = document.getElementById('qc-head'); return !!e && e.textContent !== x; }, was, { timeout: 60000 });   // the next card, or its question
  } else {
    await page.click('#btn-check', { timeout: 60000 });
    await page.waitForFunction(() => (document.getElementById('feedback-body').textContent || '').trim().length > 0, null, { timeout: 60000 });
  }
  await ctx.close();
  return Object.assign(t, { pageBytes: pageBytes, errors: errors });
}

async function main(argv) {
  const o = args(argv);
  if (!fs.existsSync(o.page)) { console.error('load-time: ' + o.page + ' is missing. Run npm run build first.'); return 2; }
  let chromium;
  try { chromium = require('playwright').chromium; } catch (e) { console.error('load-time: Playwright is not installed (npm ci).'); return 2; }
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }).catch(() => chromium.launch());

  // the stand-in for the CDN and the font host
  const mathGz = zlib.gzipSync(fs.readFileSync(MATHJS));
  const standIn = http.createServer((req, res) => {
    if (req.url === '/math.js') { res.writeHead(200, { 'content-type': 'application/javascript', 'content-encoding': 'gzip', 'access-control-allow-origin': '*' }); res.end(mathGz); return; }
    res.writeHead(200, { 'content-type': 'text/css', 'access-control-allow-origin': '*' }); res.end('');
  });
  const standInBase = 'http://127.0.0.1:' + (await listen(standIn));

  // the page from server/index.js: once as it serves it (gzip), once with gzip off
  const raw = fs.statSync(o.page).size;
  const out = { page: path.relative(ROOT, o.page) || o.page, rawBytes: raw, throttle: o.throttle, runs: o.runs, kinds: [] };
  for (const kind of [{ id: 'gzip', label: 'server/index.js, gzip on (as it serves the page now)', gzip: true }, { id: 'plain', label: 'no compression (server/index.js before this step, or a plain file host)', gzip: false }]) {
    const server = createServer({ page: o.page, client: null, log: () => {} });
    if (!kind.gzip) server.prependListener('request', (req) => { delete req.headers['accept-encoding']; });
    const url = 'http://127.0.0.1:' + (await listen(server)) + '/';
    const runs = [];
    for (let i = 0; i < o.runs; i++) {
      const r = await oneLoad(browser, url, standInBase, o);
      runs.push(r);
      if (!o.json) console.log('  ' + kind.id + ' run ' + (i + 1) + ': usable at ' + secs(r.usable) + (r.frame !== null ? ', first words at ' + secs(r.frame) : '') + (r.pageArrived ? ', page arrived at ' + secs(r.pageArrived) : '') + ', longest task ' + r.longest + ' ms' + (r.errors.length ? '  ERRORS: ' + r.errors.join(' | ') : ''));
    }
    await close(server);
    const u = runs.map((r) => r.usable), f = runs.map((r) => r.frame).filter((x) => x !== null);
    out.kinds.push({ id: kind.id, label: kind.label, transferBytes: runs[0].pageBytes, usableMs: u, medianMs: median(u), minMs: Math.min.apply(null, u), maxMs: Math.max.apply(null, u),
      frameMedianMs: f.length ? median(f) : null, longestMedianMs: median(runs.map((r) => r.longest)), firstScreen: runs[0].card ? 'the check-up\'s first card' : 'the work sheet', errors: runs.reduce((n, r) => n + r.errors.length, 0) });
  }
  await close(standIn);
  await browser.close();

  if (o.json) { console.log(JSON.stringify(out, null, 2)); return 0; }
  console.log('');
  console.log('Load time: ' + out.page + ' (' + kb(out.rawBytes) + ' on disk), ' + o.runs + ' cold loads each' +
    (o.throttle ? ', network ' + (NET.downKbps / 1000) + ' Mbps down / ' + NET.upKbps + ' kbps up / ' + NET.latencyMs + ' ms delay, processor slowed ' + CPU_SLOWDOWN + ' times' : ', no slowdown'));
  console.log('math.js (' + kb(mathGz.length) + ' gzipped) comes through the same slow network from a stand-in for the CDN.');
  out.kinds.forEach((k) => {
    console.log('- ' + k.label + ': ' + kb(k.transferBytes) + ' over the network; ' + k.firstScreen + ' usable after ' + secs(k.medianMs) + ' (median; ' + secs(k.minMs) + ' to ' + secs(k.maxMs) + ')' +
      (k.frameMedianMs !== null ? '; the first words are on screen after ' + secs(k.frameMedianMs) : '') + '; longest task ' + Math.round(k.longestMedianMs) + ' ms' + (k.errors ? '; ' + k.errors + ' page errors' : ''));
  });
  console.log('target: the first screen usable within 3.0 s: ' + (out.kinds[0].medianMs <= 3000 ? 'met' : 'not met by ' + secs(out.kinds[0].medianMs - 3000)) + ' (gzip on)');
  return 0;
}

if (require.main === module) main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (e) => { console.error(e); process.exit(1); });   // (exit: a run that broke leaves its browser and servers open)
module.exports = { NET: NET, CPU_SLOWDOWN: CPU_SLOWDOWN, median: median };
