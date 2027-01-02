/*
 * Tests for the AI coach server (server/index.js). The Anthropic API is mocked: no API key, no network.
 * Usage: node test/server.js
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const Anthropic = require('@anthropic-ai/sdk');
const { createServer, settingsFromEnv, SYSTEM, schoolHtml, SCHOOL_META } = require('../server/index.js');

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) pass++;
  else { fail++; console.log('FAIL server: ' + name + (detail !== undefined ? ' -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
}

// A mock client: records every call and answers with whatever the test queued.
function mockClient() {
  const calls = [];
  const queue = [];
  const handle = (kind) => async (params, opts) => {
    calls.push({ kind, params, opts });
    const next = queue.shift() || { text: '{"misconception":"other","message":"What changed between the lines?"}' };
    if (next.hang) return new Promise((resolve, reject) => opts.signal.addEventListener('abort', () => reject(new Anthropic.APIUserAbortError())));
    if (next.error) throw next.error;
    return { stop_reason: next.stop || 'end_turn', content: next.content || [{ type: 'text', text: next.text }] };
  };
  return { calls, queue, messages: { create: handle('messages') }, beta: { messages: { create: handle('beta') } } };
}

// Class totals go to a fresh temporary file for each test server, never to server/.data/.
const tempDirs = [];
function tempClasses(extra) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-classes-'));
  tempDirs.push(dir);
  return Object.assign({ file: path.join(dir, 'classes.json'), max: 500, createLimit: { max: 5, windowMs: 3600000 }, eventLimit: { max: 300, windowMs: 300000 } }, extra || {});
}

async function withServer(opts, fn) {
  const logs = [];
  const page = path.join(os.tmpdir(), 'stepcheck-test-page.html');
  const teacherPage = path.join(os.tmpdir(), 'stepcheck-test-teacher.html');
  fs.writeFileSync(page, '<!doctype html><title>Algebra Step Checker</title>');
  fs.writeFileSync(teacherPage, '<!doctype html><title>Teacher dashboard</title>');
  const server = createServer(Object.assign({ log: (l) => logs.push(l), page, teacherPage }, settingsFromEnv({}), { classes: tempClasses() }, opts));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  try { await fn(base, logs, server); } finally { await new Promise((r) => server.close(r)); }
}

const post = (base, body, raw) => fetch(base + '/api/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: raw !== undefined ? raw : JSON.stringify(body) })
  .then(async (r) => ({ status: r.status, body: await r.json().catch(() => null), headers: r.headers }));
const call = (base, method, p, body, key, type) => fetch(base + p, {
  method, headers: Object.assign({ 'content-type': type || 'application/json' }, key ? { authorization: 'Bearer ' + key } : {}),
  body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body))
}).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null), headers: r.headers }));
const PROMPT = 'Problem: Solve 2(x + 3) = 14. Student line 1: 2x + 3 = 14. Reply with JSON.';
const PNG = Buffer.from('89504e470d0a1a0a', 'hex').toString('base64');

(async () => {
  // ---------------------------------------------------------------- page and status
  await withServer({ client: mockClient() }, async (base) => {
    const r = await fetch(base + '/');
    ok('serves the page at /', r.status === 200 && (r.headers.get('content-type') || '').includes('text/html') && (await r.text()).includes('Algebra Step Checker'));
    const s = await (await fetch(base + '/api/coach/status')).json();
    ok('status: configured, with image limits', s.ok === true && s.configured === true && s.limits.images.mediaTypes.includes('image/png'), s);
    ok('unknown path is 404', (await fetch(base + '/nope')).status === 404);
    ok('GET /api/coach is 405', (await fetch(base + '/api/coach')).status === 405);
    // the page gzipped (page size and speed, item 7a): only for a client that asks, the same bytes after unzipping,
    // and the teacher page the same way
    const raw = (p, enc) => new Promise((resolve, reject) => {
      require('http').get(base + p, { headers: enc ? { 'accept-encoding': enc } : {} }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      }).on('error', reject);
    });
    const big = '<!doctype html><title>Algebra Step Checker</title>' + '<p>2x + 3 = 14 \u2212 x\u00b2</p>'.repeat(4000);
    fs.writeFileSync(path.join(os.tmpdir(), 'stepcheck-test-page.html'), big);
    const plain = await raw('/', ''), zipped = await raw('/', 'gzip, deflate, br'), again = await raw('/', 'gzip');
    ok('page: sent as it is to a client that does not ask for gzip', plain.status === 200 && !plain.headers['content-encoding'] && plain.body.toString('utf8') === big && plain.headers.vary === 'accept-encoding', plain.headers);
    ok('page: gzipped for a client that asks, and the same page after unzipping', zipped.status === 200 && zipped.headers['content-encoding'] === 'gzip' && zipped.headers.vary === 'accept-encoding' &&
      (zipped.headers['content-type'] || '').includes('text/html') && require('zlib').gunzipSync(zipped.body).toString('utf8') === big && zipped.body.length < plain.body.length / 10, [zipped.headers, zipped.body.length, plain.body.length]);
    ok('page: the second gzipped answer is the same bytes', again.headers['content-encoding'] === 'gzip' && again.body.equals(zipped.body));
    // a client that names gzip only to refuse it (q=0) gets the page as it is; a weight above 0, capitals and "x-gzip" still get gzip
    for (const enc of ['gzip;q=0, identity', 'gzip; q=0.000, br', 'identity;q=1, *;q=0', 'br, zstd', 'notgzip, gzipped']) {
      const refused = await raw('/', enc);
      ok('page: sent as it is to a client that does not take gzip (Accept-Encoding: ' + enc + ')', refused.status === 200 && !refused.headers['content-encoding'] && refused.body.toString('utf8') === big && refused.headers.vary === 'accept-encoding', refused.headers);
    }
    for (const enc of ['GZIP;Q=0.5', 'br;q=1.0, gzip;q=0.8, *;q=0.1', 'x-gzip', 'deflate,gzip']) {
      const taken = await raw('/', enc);
      ok('page: gzipped for a client that takes gzip (Accept-Encoding: ' + enc + ')', taken.status === 200 && taken.headers['content-encoding'] === 'gzip' && taken.body.equals(zipped.body), taken.headers);
    }
    fs.writeFileSync(path.join(os.tmpdir(), 'stepcheck-test-page.html'), big + '<p>new</p>');
    const fresh = await raw('/', 'gzip');
    ok('page: a rebuilt page is gzipped anew, never the old copy', require('zlib').gunzipSync(fresh.body).toString('utf8') === big + '<p>new</p>');
    const viaFetch = await fetch(base + '/');
    ok('page: a browser-style client (fetch) reads the gzipped page as plain text', (await viaFetch.text()) === big + '<p>new</p>');
    const tz = await raw('/teacher', 'gzip');
    ok('page: the teacher page is gzipped the same way, with its own headers kept', tz.status === 200 && tz.headers['content-encoding'] === 'gzip' && require('zlib').gunzipSync(tz.body).toString('utf8').includes('Teacher dashboard') &&
      (tz.headers['content-security-policy'] || '').includes("frame-ancestors 'none'"), tz.headers);
    const hd = await new Promise((resolve, reject) => { const rq = require('http').request(base + '/', { method: 'HEAD', headers: { 'accept-encoding': 'gzip' } }, (res) => { res.resume(); res.on('end', () => resolve(res)); }); rq.on('error', reject); rq.end(); });
    ok('page: HEAD answers 200 with no body', hd.statusCode === 200 && hd.headers['content-encoding'] === 'gzip');
  });

  // ---------------------------------------------------------------- the page's ETag and the slip cap (trial step 7)
  {
    const getRaw = (base, p, hdr) => new Promise((resolve, reject) => { require('http').get(base + p, { headers: Object.assign({ 'accept-encoding': 'identity' }, hdr || {}) }, (res) => { const b = []; res.on('data', (c) => b.push(c)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(b) })); }).on('error', reject); });
    await withServer({}, async (base) => {
      const a = await getRaw(base, '/');
      ok('etag: the page has an ETag and still says no-cache', a.status === 200 && /^"[A-Za-z0-9_-]{27}"$/.test(a.headers.etag || '') && a.headers['cache-control'] === 'no-cache', a.headers);
      const b = await getRaw(base, '/', { 'if-none-match': a.headers.etag });
      ok('etag: asked again with it, a 304 with no body', b.status === 304 && b.body.length === 0 && b.headers.etag === a.headers.etag, b.status + ' ' + b.body.length);
      const c = await getRaw(base, '/', { 'if-none-match': '"something-else"' });
      ok('etag: another ETag gets the page', c.status === 200 && c.body.equals(a.body));
      const g = await getRaw(base, '/', { 'accept-encoding': 'gzip', 'if-none-match': a.headers.etag });
      ok('etag: the same ETag holds for the gzipped page (it is the page as sent before gzip)', g.status === 304, String(g.status));
      const t1 = await getRaw(base, '/teacher'), t2 = await getRaw(base, '/teacher', { 'if-none-match': t1.headers.etag });
      ok('etag: the teacher page too, its own headers kept on the 304', t2.status === 304 && (t2.headers['content-security-policy'] || '').includes("frame-ancestors 'none'"), t2.headers);
    });
    const CL = require('../server/classes.js');
    ok('slip cap: a number well above a real class', CL.SLIP_KEYS_MAX >= 2000);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-cap-')); tempDirs.push(dir);
    const store = CL.createClassStore({ file: path.join(dir, 'c.json'), now: () => Date.UTC(2026, 11, 10, 15), log: () => {}, max: 5, slips: true, slipMin: 1 });
    const made = store.create();
    let pairs = 0;
    for (const p of CL.PROBLEM_IDS.slice(0, 60)) { store.record({ code: made.code, problem: p, outcome: 'unfinished', mistakes: CL.MISTAKE_IDS.slice(0, 60) }); pairs += 60; }
    const day = JSON.parse(JSON.stringify(store.totals(made.code, made.key)));
    store.flush(); store.close();
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'c.json'), 'utf8'));
    const d = Object.values(saved.classes)[0].days, slips = Object.values(d)[0].slips;
    ok('slip cap: ' + pairs + ' pairs posted, at most ' + CL.SLIP_KEYS_MAX + ' kept for the day, every mistake count still grows', Object.keys(slips).length === CL.SLIP_KEYS_MAX && Object.values(day.periods.today.mistakes).every((n) => n === 60), Object.keys(slips).length);
  }

  // ---------------------------------------------------------------- how a finished problem was finished (trial step 6)
  {
    const CL = require('../server/classes.js');
    ok('path: a finished problem may carry its path (the sixth field)', CL.validateEvent({ code: '23456A', problem: 'lin-1', outcome: 'finished', path: 'alone' }) === null);
    for (const bad of [{ outcome: 'unfinished', path: 'alone' }, { outcome: 'finished', path: 'lucky' }, { outcome: 'finished', path: '' }, { outcome: 'finished', path: ['alone'] }]) {
      ok('path: refused ' + JSON.stringify(bad), CL.validateEvent(Object.assign({ code: 'ABCDEF', problem: 'lin-1' }, bad)) === 'bad_path', CL.validateEvent(Object.assign({ code: 'ABCDEF', problem: 'lin-1' }, bad)));
    }
    ok('path: the words are clean, alone, help, shown, answer', CL.PATHS.join() === 'clean,alone,help,shown,answer');
    await withServer({}, async (base) => {
      const made = await call(base, 'POST', '/api/class');
      const code = made.body.code, key = made.body.key;
      const ev = (b) => call(base, 'POST', '/api/class/event', Object.assign({ code }, b));
      for (const p of ['clean', 'alone', 'alone', 'help', 'shown', 'answer']) {
        const r = await ev({ problem: 'lin-1', outcome: 'finished', path: p });
        ok('path: a finished problem with path ' + p + ' is taken', r.status === 204 || r.status === 200, r.status);
      }
      await ev({ problem: 'lin-2', outcome: 'finished' });   // an older page: no path
      const tot = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      const P7 = tot.body.periods['7'];
      ok('path: the totals count each path, an event with none counted as finished only', JSON.stringify(P7.paths) === JSON.stringify({ clean: 1, alone: 2, help: 1, shown: 1, answer: 1 }) && P7.finished['lin-1'] === 6 && P7.finished['lin-2'] === 1, P7);
    });

    // A restart keeps the paths (the fix step, December 2026). The loader kept four kinds of count for each day and
    // deleted every other key, this fifth kind with them: each restart of the server lost how the problems of the days
    // before it were finished, from the dashboard, from its CSV and, at the next write, from the file.
    {
      const DAY = 24 * 60 * 60 * 1000;
      let clock = Date.UTC(2026, 9, 5, 15, 0, 0);            // 5 October 2026, 15:00 UTC
      const cls = tempClasses();
      let code, key;
      const pathsOnDisk = () => { const c = JSON.parse(fs.readFileSync(cls.file, 'utf8')).classes[code]; return c ? Object.keys(c.days).sort().map((d) => d + ' ' + JSON.stringify(c.days[d].paths || null)).join(' | ') : 'no class'; };
      await withServer({ classes: cls, now: () => clock }, async (base) => {
        const made = await call(base, 'POST', '/api/class');
        code = made.body.code; key = made.body.key;
        for (const p of ['clean', 'alone', 'alone', 'help']) await call(base, 'POST', '/api/class/event', { code, problem: 'lin-1', outcome: 'finished', path: p });
        clock += 2 * DAY;
        await call(base, 'POST', '/api/class/event', { code, problem: 'lin-2', outcome: 'finished', path: 'shown', mistakes: ['sign-slip'] });
      });
      const before = pathsOnDisk();
      ok('path, restart: when the server stops, the file holds each day\'s paths', before === '2026-10-05 {"clean":1,"alone":2,"help":1} | 2026-10-07 {"shown":1}', before);
      await withServer({ classes: cls, now: () => clock }, async (base, logs, server) => {
        const totals = async () => (await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key)).body;
        let tot = await totals();
        ok('path, restart: a new server on the same file still has today\'s paths in the dashboard\'s reply', JSON.stringify(tot.periods.today.paths) === '{"shown":1}' && tot.periods.today.finished['lin-2'] === 1, tot.periods.today);
        ok('path, restart: and the paths of the day before it, summed for the last 7 and 30 days', JSON.stringify(tot.periods['7'].paths) === '{"clean":1,"alone":2,"help":1,"shown":1}' && JSON.stringify(tot.periods['30'].paths) === JSON.stringify(tot.periods['7'].paths) &&
          JSON.stringify(tot.periods.yesterday.paths) === '{"clean":1,"alone":2,"help":1}', tot.periods);
        ok('path, restart: the other counts are there as before (finished, mistakes)', tot.periods['7'].finished['lin-1'] === 4 && tot.periods['7'].finished['lin-2'] === 1 && tot.periods['7'].mistakes['sign-slip'] === 1, tot.periods['7']);
        ok('path, restart: reading the file logged nothing about it', !/paths|damaged/.test(JSON.stringify(logs)), JSON.stringify(logs).slice(0, 300));
        // a problem finished after the restart adds to the day's paths, and the next write keeps every day's
        await call(base, 'POST', '/api/class/event', { code, problem: 'lin-2', outcome: 'finished', path: 'shown' });
        server.classes.flush();
        tot = await totals();
        ok('path, restart: a problem finished after the restart adds to the same day\'s paths, and the next write keeps the earlier day\'s too',
          JSON.stringify(tot.periods.today.paths) === '{"shown":2}' && pathsOnDisk() === '2026-10-05 {"clean":1,"alone":2,"help":1} | 2026-10-07 {"shown":2}', pathsOnDisk());
        // the 30 days: a day's paths go with the day, as its other counts do
        clock += 28 * DAY;                                      // 4 November: 5 October is 31 days old, 7 October is 29
        tot = await totals();
        ok('path, retention: after 30 days a day\'s paths are deleted with the day, from the reply and from the file; a later day keeps its own',
          JSON.stringify(tot.periods['30'].paths) === '{"shown":2}' && !tot.periods['30'].finished['lin-1'] && pathsOnDisk() === '2026-10-07 {"shown":2}', { reply: tot.periods['30'], file: pathsOnDisk() });
        // "Delete all class data" takes the paths with everything else
        const del = await call(base, 'DELETE', '/api/class/' + code, undefined, key);
        const left = fs.readFileSync(cls.file, 'utf8');
        ok('path, delete all: the class and every path count are gone from the file at once', del.status === 200 && pathsOnDisk() === 'no class' && !/paths|shown/.test(left), left.slice(0, 200));
      });
    }

    // A paths map that is not what the server writes (plain counts under the five words) is dropped when the file is
    // read: that map alone, with one line in the log, as a damaged slips map is. The day's other counts stay.
    {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stepcheck-paths-')); tempDirs.push(dir);
      const file = path.join(dir, 'c.json'), KEY = 'a-teacher-key-for-this-check';
      const write = (paths) => fs.writeFileSync(file, JSON.stringify({ format: 1, classes: { ABCDEF: { keyHash: crypto.createHash('sha256').update(KEY).digest('hex'), made: '2026-12-01',
        days: { '2026-12-09': Object.assign({ finished: { 'lin-1': 3 }, unfinished: { 'lin-2': 1 }, mistakes: { 'sign-slip': 2 }, slips: { 'lin-1 sign-slip': 2 } }, paths === undefined ? {} : { paths }) } } } }));
      const open = () => { const logs = []; const store = CL.createClassStore({ file, now: () => Date.UTC(2026, 11, 10, 15), log: (l) => logs.push(l), tz: '' }); const t = store.totals('ABCDEF', KEY).periods['7']; return { store, logs, t }; };
      const rest = (t) => t.finished['lin-1'] === 3 && t.unfinished['lin-2'] === 1 && t.mistakes['sign-slip'] === 2;
      for (const [name, paths] of [['a word the server never writes', { clean: 1, lucky: 2 }], ['a count that is not a number', { clean: 'many' }], ['a count that is no finite number', { alone: null }],
        ['a count below zero', { clean: 2, help: -1 }], ['a count that is not whole', { alone: 1.5 }], ['a list', ['clean', 'alone']], ['a word', 'clean'], ['nothing (null)', null], ['a number', 7]]) {
        write(paths);
        const g = open(), line = JSON.stringify(g.logs);
        ok('path, damaged file (' + name + '): the paths map is dropped, and only it: the day\'s finished, unfinished and mistake counts stay', rest(g.t) && Object.keys(g.t.paths).length === 0, g.t);
        ok('path, damaged file (' + name + '): one log line says a paths map was dropped, with no class code, problem or count in it', g.logs.length === 1 && /paths/.test(line) && !/ABCDEF|lin-|sign-slip|lucky|many/.test(line), line);
        // the next write leaves the damaged map out of the file, and nothing else
        g.store.record({ code: 'ABCDEF', problem: 'lin-1', outcome: 'finished', path: 'clean' }); g.store.flush(); g.store.close();
        const day9 = JSON.parse(fs.readFileSync(file, 'utf8')).classes.ABCDEF.days['2026-12-09'];
        ok('path, damaged file (' + name + '): the file written next has that day without the map and with its other counts', day9.paths === undefined && day9.finished['lin-1'] === 3 && day9.slips['lin-1 sign-slip'] === 2, day9);
      }
      // a map as the server writes it is kept; a day with none has none
      write({ clean: 2, alone: 1, help: 4, shown: 1, answer: 3 });
      let g = open();
      ok('path, file: a map of counts under the five words is kept as it is, with nothing logged', JSON.stringify(g.t.paths) === '{"clean":2,"alone":1,"help":4,"shown":1,"answer":3}' && rest(g.t) && g.logs.length === 0, { paths: g.t.paths, logs: g.logs });
      g.store.close();
      write(undefined);
      g = open();
      ok('path, file: a day written before trial step 6 (no paths map) reads as before', Object.keys(g.t.paths).length === 0 && rest(g.t) && g.logs.length === 0, { paths: g.t.paths, logs: g.logs });
      g.store.close();
      // a key of a day that the store does not know is still never kept (the loader's own rule, unchanged)
      fs.writeFileSync(file, JSON.stringify({ format: 1, classes: { ABCDEF: { keyHash: crypto.createHash('sha256').update(KEY).digest('hex'), made: '2026-12-01',
        days: { '2026-12-09': { finished: { 'lin-1': 3 }, unfinished: { 'lin-2': 1 }, mistakes: { 'sign-slip': 2 }, paths: { alone: 1 }, names: { 'lin-1': 'a name' } } } } } }));
      g = open();
      g.store.record({ code: 'ABCDEF', problem: 'lin-1', outcome: 'finished' }); g.store.flush(); g.store.close();
      const kept = Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).classes.ABCDEF.days['2026-12-09']).sort().join();
      ok('path, file: a key of a day the server does not know is still dropped; paths is no longer one of them', kept === 'finished,mistakes,paths,unfinished' && JSON.stringify(g.t.paths) === '{"alone":1}', kept);
    }
  }

  // ---------------------------------------------------------------- no third party (trial step 1)
  {
    const D = path.join(__dirname, '..', 'dist');
    if (fs.existsSync(path.join(D, 'school', 'fonts.css'))) {
      const realPage = path.join(D, 'standalone.html'), realTeacher = path.join(D, 'teacher.html');
      const getRaw = (base, p, enc) => new Promise((resolve, reject) => { require('http').get(base + p, { headers: { 'accept-encoding': enc || 'identity' } }, (res) => { const b = []; res.on('data', (c) => b.push(c)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(b) })); }).on('error', reject); });
      await withServer({ page: realPage, teacherPage: realTeacher, school: true }, async (base) => {
        const html = (await getRaw(base, '/')).body.toString('utf8');
        ok('self-host: the page names no Google Fonts or jsDelivr address', !/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net/.test(html));
        ok('self-host: the page loads math.js and the fonts from this server', html.includes('<script src="math.js"></script>') && /url\(fonts\/atkinson-hyperlegible-next-latin-400-normal\.woff2\)/.test(html) && html.includes(SCHOOL_META));
        const teacherHtml = (await getRaw(base, '/teacher')).body.toString('utf8');
        ok('self-host: the teacher page names no outside host and its worksheet engine loads /math.js', !/fonts\.googleapis\.com|cdn\.jsdelivr\.net/.test(teacherHtml) && teacherHtml.includes('"src":"math.js"'));
        const m = await getRaw(base, '/math.js');
        ok('self-host: /math.js is the pinned file, as JavaScript, kept a day', m.status === 200 && /^text\/javascript/.test(m.headers['content-type']) && m.body.equals(fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'mathjs', 'lib', 'browser', 'math.js'))) && /max-age=86400/.test(m.headers['cache-control']), m.headers);
        const mz = await getRaw(base, '/math.js', 'gzip');
        ok('self-host: /math.js is gzipped for a browser that reads gzip', mz.headers['content-encoding'] === 'gzip' && require('zlib').gunzipSync(mz.body).equals(m.body));
        const f = await getRaw(base, '/fonts/atkinson-hyperlegible-next-latin-700-normal.woff2');
        ok('self-host: a font file is sent as font/woff2, kept a week', f.status === 200 && f.headers['content-type'] === 'font/woff2' && /max-age=604800/.test(f.headers['cache-control']) && f.body.length > 1000, f.headers);
        for (const bad of ['/fonts/missing.woff2', '/fonts/..%2fmath.js', '/fonts/../school/index.html', '/fonts/Nunito.woff2', '/fonts/a.woff', '/fonts/']) {
          const r = await getRaw(base, bad);
          ok('self-host: ' + bad + ' is not found', r.status === 404, String(r.status));
        }
        const post = await fetch(base + '/math.js', { method: 'POST' });
        ok('self-host: POST /math.js is refused', post.status === 405);
      });
      await withServer({ page: realPage, teacherPage: realTeacher, selfHost: false }, async (base) => {
        const html = (await getRaw(base, '/')).body.toString('utf8');
        ok('self-host: selfHost false sends the page as built (the CDN line kept)', /cdn\.jsdelivr\.net\/npm\/mathjs/.test(html));
      });
    } else ok('self-host: dist/school/fonts.css is there (run npm run build)', false);
  }

  // ---------------------------------------------------------------- school mode (build step 4)
  {
    const m = mockClient();
    await withServer({ client: m, school: true }, async (base, logs) => {
      const s = await (await fetch(base + '/api/coach/status')).json();
      ok('school: status says school mode and the coach is not configured, even with a client', s.school === true && s.configured === false, s);
      const r = await post(base, { task: 'hint', prompt: PROMPT });
      ok('school: the coach answers 403 school_mode and calls no model', r.status === 403 && r.body && r.body.error === 'school_mode' && m.calls.length === 0, r);
      const t = await post(base, { task: 'transcribe', prompt: 'Read this.', image: { mediaType: 'image/png', data: PNG } });
      ok('school: the photo reader answers 403 too', t.status === 403 && m.calls.length === 0, t);
      ok('school: the refused call is logged with its status and no student text', logs.some((l) => l.status === 403) && !JSON.stringify(logs).includes('2x + 3'), logs);
      const plain = await (await fetch(base + '/', { headers: { 'accept-encoding': 'identity' } })).text();
      ok('school: the page is sent with the school meta line', plain.includes(SCHOOL_META) && plain.split(SCHOOL_META).length === 2, plain.slice(0, 200));
      const gz = await new Promise((resolve, reject) => { require('http').get(base + '/', { headers: { 'accept-encoding': 'gzip' } }, (res) => { const b = []; res.on('data', (c) => b.push(c)); res.on('end', () => resolve({ headers: res.headers, body: Buffer.concat(b) })); }).on('error', reject); });
      ok('school: the gzipped page carries the meta line too', gz.headers['content-encoding'] === 'gzip' && require('zlib').gunzipSync(gz.body).toString('utf8').includes(SCHOOL_META), gz.headers);
      const q = await (await fetch(base + '/?school=0', { headers: { 'accept-encoding': 'identity' } })).text();
      ok('school: a query on the link does not take the meta line away', q.includes(SCHOOL_META));
      const tp = await (await fetch(base + '/teacher', { headers: { 'accept-encoding': 'identity' } })).text();
      ok('school: the teacher dashboard page is not changed', !tp.includes(SCHOOL_META));
    });
    await withServer({ client: mockClient() }, async (base) => {
      const s = await (await fetch(base + '/api/coach/status')).json();
      ok('not school: status says school false and the coach configured', s.school === false && s.configured === true, s);
      const plain = await (await fetch(base + '/?school=1', { headers: { 'accept-encoding': 'identity' } })).text();
      ok('not school: no meta line, and ?school=1 on the link adds none', !plain.includes('stepcheck-school'), plain.slice(0, 200));
    });
    ok('school: schoolHtml puts the line right after <head>', schoolHtml('<!doctype html><html><head><title>x</title></head></html>') === '<!doctype html><html><head>' + SCHOOL_META + '<title>x</title></head></html>');
    ok('school: schoolHtml adds the line once only', schoolHtml(schoolHtml('<head></head>')) === '<head>' + SCHOOL_META + '</head>');
    ok('school: schoolHtml on a page with no head puts the line first', schoolHtml('<p>hi</p>') === SCHOOL_META + '<p>hi</p>');
    // step Q8: with class totals on, the student page's head says so ("Join a class" is in the header from the start)
    {
      const META = '<meta name="stepcheck-classes" content="on">', headed = path.join(os.tmpdir(), 'stepcheck-test-headed.html');
      const get = async (base, at) => (await fetch(base + at, { headers: { 'accept-encoding': 'identity' } })).text();
      fs.writeFileSync(headed, '<!doctype html><html><head><title>Algebra Step Checker</title></head><body></body></html>');
      await withServer({ client: mockClient(), page: headed, teacherPage: headed }, async (base) => {
        const html = await get(base, '/');
        ok('classes: the student page is sent with one line in its head that says class totals are on', html.split(META).length === 2 && html.indexOf(META) < html.indexOf('</head>'), html);
        ok('classes: the teacher dashboard page has no such line', !(await get(base, '/teacher')).includes('stepcheck-classes'));
      });
      await withServer({ client: mockClient(), page: headed, school: true }, async (base) => {
        const html = await get(base, '/');
        ok('classes: in school mode the page has both lines, each once', html.split(META).length === 2 && html.split(SCHOOL_META).length === 2, html);
      });
      await withServer({ client: mockClient(), page: headed, classes: false }, async (base) => {
        ok('classes: with class totals off the page has no such line, whatever its link says', !(await get(base, '/?classes=1')).includes('stepcheck-classes'));
      });
    }
    ok('settings: SCHOOL_MODE=on, 1 or true turns school mode on; anything else leaves it off', settingsFromEnv({ SCHOOL_MODE: 'on' }).school === true && settingsFromEnv({ SCHOOL_MODE: '1' }).school === true &&
      settingsFromEnv({ SCHOOL_MODE: 'TRUE' }).school === true && settingsFromEnv({ SCHOOL_MODE: 'off' }).school === false && settingsFromEnv({}).school === false);
  }

  // ---------------------------------------------------------------- no API key
  await withServer({ client: null }, async (base) => {
    const s = await (await fetch(base + '/api/coach/status')).json();
    ok('status without a key: not configured', s.configured === false, s);
    const r = await post(base, { task: 'hint', prompt: PROMPT });
    ok('coach without a key: 503 not_configured', r.status === 503 && r.body.error === 'not_configured', r);
  });

  // ---------------------------------------------------------------- a hint: quick model, parsed JSON
  {
    const m = mockClient();
    m.queue.push({ text: '```json\n{"misconception":"distribute-partial","message":"Which terms does the 2 multiply?"}\n```' });
    await withServer({ client: m }, async (base, logs) => {
      const r = await post(base, { task: 'hint', prompt: PROMPT });
      ok('hint: 200 with the parsed JSON', r.status === 200 && r.body.result.misconception === 'distribute-partial', r);
      const c = m.calls[0];
      ok('hint: uses the quick model (Haiku 4.5) without fallbacks or effort', c.kind === 'messages' && c.params.model === 'claude-haiku-4-5' && !c.params.fallbacks && !c.params.output_config, c.params);
      ok('hint: sends the prompt as the user message, with the coach system prompt', c.params.messages[0].content[0].text === PROMPT && c.params.system === SYSTEM);
      ok('hint: 10-second timeout and an abort signal', c.opts.timeout === 10000 && !!c.opts.signal);
      const line = JSON.stringify(logs);
      ok('log: one line with task, model, status and time', logs.some((l) => l.task === 'hint' && l.status === 200 && l.model === 'claude-haiku-4-5' && typeof l.ms === 'number'), logs);
      ok('log: no student text and no IP address', !line.includes('2x + 3') && !line.includes('127.0.0.1') && !line.includes('Which terms'), line);
    });
  }

  // ---------------------------------------------------------------- a worked example: default model with refusal fallback
  {
    const m = mockClient();
    m.queue.push({ content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '{"example_problem":"Solve 3(x - 2) = 9","example_steps":["3x - 6 = 9","x = 5"],"point":"Multiply both."}' }] });
    await withServer({ client: m }, async (base) => {
      const r = await post(base, { task: 'example', prompt: PROMPT });
      const c = m.calls[0];
      ok('example: 200, text read past the thinking block', r.status === 200 && r.body.result.example_steps.length === 2, r);
      ok('example: Sonnet 5.5 with fallbacks "default", its beta header and an effort', c.kind === 'beta' && c.params.model === 'claude-sonnet-5-5' && c.params.fallbacks === 'default' &&
        c.params.betas.includes('server-side-fallback-2026-07-01') && c.params.output_config.effort === 'medium', c.params);
      ok('example: 30-second timeout', c.opts.timeout === 30000);
    });
  }

  // ---------------------------------------------------------------- photo transcription
  {
    const m = mockClient();
    m.queue.push({ text: '{"problem":null,"lines":["2x + 6 = 14"],"unclear":[]}' });
    await withServer({ client: m }, async (base) => {
      const r = await post(base, { task: 'transcribe', prompt: 'Read this.', image: { mediaType: 'image/png', data: PNG } });
      const c = m.calls[0];
      ok('transcribe: image sent first, then the prompt', r.status === 200 && c.params.messages[0].content[0].type === 'image' &&
        c.params.messages[0].content[0].source.media_type === 'image/png' && c.params.messages[0].content[1].type === 'text', c && c.params);
      const bad = await post(base, { task: 'transcribe', prompt: 'Read this.', image: { mediaType: 'image/bmp', data: PNG } });
      ok('transcribe: unsupported image type rejected before any call', bad.status === 400 && bad.body.error === 'image_rejected' && m.calls.length === 1, bad);
      const notB64 = await post(base, { task: 'transcribe', prompt: 'Read this.', image: { mediaType: 'image/png', data: 'not base64!' } });
      ok('transcribe: data that is not base64 rejected', notB64.status === 400 && notB64.body.error === 'image_rejected');
      const imgOnHint = await post(base, { task: 'hint', prompt: PROMPT, image: { mediaType: 'image/png', data: PNG } });
      ok('an image on a hint request is refused', imgOnHint.status === 400);
    });
  }

  // ---------------------------------------------------------------- bad requests
  await withServer({ client: mockClient() }, async (base) => {
    ok('unknown task: 400', (await post(base, { task: 'essay', prompt: PROMPT })).body.error === 'unknown_task');
    for (const task of ['constructor', 'toString', 'hasOwnProperty', '__proto__']) {   // Object's own keys are no task (review 7-5)
      const r = await post(base, { task, prompt: PROMPT });
      ok('unknown task: "' + task + '" is 400 unknown_task', r.status === 400 && r.body && r.body.error === 'unknown_task', r);
    }
    ok('missing prompt: 400', (await post(base, { task: 'hint' })).status === 400);
    ok('prompt too long: 413', (await post(base, { task: 'hint', prompt: 'x'.repeat(12001) })).status === 413);
    ok('body that is not JSON: 400', (await post(base, null, '{nope')).status === 400);
    ok('body over 8 MB: 413', (await post(base, null, '"' + 'a'.repeat(9 * 1024 * 1024) + '"')).status === 413);
  });
  // Every answer gets its log line, with the status it was answered with (review 14c-4)
  await withServer({ client: mockClient() }, async (base, logs) => {
    const last = () => logs[logs.length - 1] || {};
    await post(base, { task: 'hint', prompt: 'x'.repeat(12001) });
    ok('log: a prompt too long is logged as 413 with its task', last().status === 413 && last().task === 'hint', last());
    await post(base, { task: 'hint' });
    ok('log: a missing prompt is logged as 400', last().status === 400, last());
    await post(base, { task: 'hasOwnProperty', prompt: PROMPT });
    ok('log: a task that is not one is logged with no task', last().status === 400 && last().task === null, last());
    let n = logs.length;
    ok('log: POST / is 405 and logged', (await fetch(base + '/', { method: 'POST' })).status === 405 && logs.length === n + 1 && last().status === 405 && last().path === '/', last());
    n = logs.length;
    ok('log: HEAD /api/coach/status is 405 and logged', (await fetch(base + '/api/coach/status', { method: 'HEAD' })).status === 405 && logs.length === n + 1 && last().status === 405, last());
    n = logs.length;
    ok('log: GET /api/coach/status is logged', (await fetch(base + '/api/coach/status')).status === 200 && logs.length === n + 1 && last().status === 200 && last().path === '/api/coach/status', last());
    n = logs.length;
    ok('log: an unknown path is 404 and logged without the path the client typed', (await fetch(base + '/my-secret-words')).status === 404 && logs.length === n + 1 && last().status === 404 && !JSON.stringify(last()).includes('secret'), last());
    n = logs.length;
    ok('log: a class route that does not exist is 404 and logged', (await fetch(base + '/api/class/a/b/c')).status === 404 && logs.length === n + 1 && last().status === 404, last());
  });
  await withServer({ client: mockClient(), classes: false }, async (base, logs) => {
    const n = logs.length;
    ok('log: class routes with classes off are 404 and logged', (await fetch(base + '/api/class', { method: 'POST' })).status === 404 && logs.length === n + 1 && logs[n].status === 404, logs);
  });

  // ---------------------------------------------------------------- what comes back from the API
  {
    const m = mockClient();
    m.queue.push({ text: 'Sure! Here is a hint without JSON.' });
    m.queue.push({ stop: 'refusal', content: [] });
    m.queue.push({ text: '{"error":"off-topic"}' });
    m.queue.push({ error: new Anthropic.RateLimitError(429, {}, 'rate limited', new Headers()) });
    m.queue.push({ error: new Anthropic.InternalServerError(500, {}, 'boom', new Headers()) });
    m.queue.push({ error: new Anthropic.AuthenticationError(401, {}, 'bad key', new Headers()) });
    m.queue.push({ stop: 'max_tokens', text: '{"message": "cut' });
    await withServer({ client: m }, async (base) => {
      const codes = [];
      for (let i = 0; i < 7; i++) codes.push((await post(base, { task: 'hint', prompt: PROMPT })).body.error);
      ok('reply without JSON: invalid_json', codes[0] === 'invalid_json', codes);
      ok('refusal: refused', codes[1] === 'refused', codes);
      ok('off-topic answer: refused', codes[2] === 'refused', codes);
      ok('API rate limit: rate_limited', codes[3] === 'rate_limited', codes);
      ok('API server error: upstream_error', codes[4] === 'upstream_error', codes);
      ok('bad API key: coach_unavailable', codes[5] === 'coach_unavailable', codes);
      ok('cut off at max_tokens: empty_completion', codes[6] === 'empty_completion', codes);
    });
  }

  // ---------------------------------------------------------------- timeout
  {
    const m = mockClient();
    m.queue.push({ hang: true });
    await withServer({ client: m, timeouts: { quick: 150, slow: 300 } }, async (base) => {
      const t0 = Date.now();
      const r = await post(base, { task: 'hint', prompt: PROMPT });
      ok('a request that hangs stops at the timeout: 504 timeout', r.status === 504 && r.body.error === 'timeout' && Date.now() - t0 < 2000, r);
    });
  }

  // ---------------------------------------------------------------- per-IP rate limit
  {
    let clock = 1000000;
    await withServer({ client: mockClient(), rateLimit: { max: 3, windowMs: 60000 }, now: () => clock }, async (base) => {
      const s = [];
      for (let i = 0; i < 4; i++) s.push((await post(base, { task: 'hint', prompt: PROMPT })).status);
      ok('rate limit: the 4th request in the window is 429', s.join() === '200,200,200,429', s);
      const r = await post(base, { task: 'hint', prompt: PROMPT });
      ok('rate limit: 429 says rate_limited with retry-after', r.body.error === 'rate_limited' && r.headers.get('retry-after') === '60');
      clock += 60000;
      ok('rate limit: a new window allows requests again', (await post(base, { task: 'hint', prompt: PROMPT })).status === 200);
    });
  }

  // ---------------------------------------------------------------- the coach's limit per address and class code (step Q10)
  // Two classes behind one school address used to share 30 requests per 5 minutes. The page sends its class code in a
  // header for the limit alone: it is never logged and never reaches the coach's request.
  {
    let clock = 1000000;
    const m = mockClient();
    const as = (base, code) => fetch(base + '/api/coach', { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, code ? { 'x-class-code': code } : {}), body: JSON.stringify({ task: 'hint', prompt: PROMPT }) }).then((r) => r.status);
    await withServer({ client: m, rateLimit: { max: 3, windowMs: 60000 }, now: () => clock }, async (base, logs) => {
      const A = (await call(base, 'POST', '/api/class')).body.code, B = (await call(base, 'POST', '/api/class')).body.code;
      const s = [];
      for (let i = 0; i < 4; i++) s.push(await as(base, A));
      ok('coach limit: one class at one address has the limit it had (the 4th request is 429)', s.join() === '200,200,200,429', s);
      ok('coach limit: another class at the same address still gets its hints', (await as(base, B)) === 200);
      ok('coach limit: so does a page in no class', (await as(base, '')) === 200);
      ok('coach limit: the code counts in any capitals, as it does everywhere', (await as(base, A.toLowerCase())) === 429);
      // a code no class has, or something that is no code, buys nothing: it counts by the address alone (one used above)
      const fake = [];
      for (const c of ['ZZZZZZ', '222222', 'x'.repeat(4000), 'constructor']) fake.push(await as(base, c));
      ok('coach limit: made-up codes share the address\'s own budget', fake.join() === '200,200,429,429', fake);
      const all = logs.join('\n');
      ok('coach limit: the class code is in no log line', logs.filter((l) => l.path === '/api/coach' || /api\/coach/.test(JSON.stringify(l))).length >= 10 && [A, B, 'ZZZZZZ'].every((c) => JSON.stringify(logs).toUpperCase().indexOf(c) < 0 && all.toUpperCase().indexOf(c) < 0), JSON.stringify(logs).slice(0, 300));
      ok('coach limit: nor in anything sent to the coach', m.calls.length > 0 && [A, B].every((c) => JSON.stringify(m.calls.map((k) => [k.params, Object.keys(k.opts || {})])).toUpperCase().indexOf(c) < 0));
      clock += 60000;
      ok('coach limit: a new window for every class', (await as(base, A)) === 200 && (await as(base, B)) === 200);
    });
    // the address as a whole has a limit too, so making class codes never lifts the cost without end
    await withServer({ client: mockClient(), rateLimit: { max: 3, windowMs: 60000, addressMax: 5 }, now: () => clock }, async (base) => {
      const codes = [];
      for (let i = 0; i < 3; i++) codes.push((await call(base, 'POST', '/api/class')).body.code);
      const s = [];
      for (const c of [codes[0], codes[0], codes[1], codes[1], codes[2], codes[2]]) s.push(await as(base, c));
      ok('coach limit: all the classes of one address together stop at the address\'s limit', s.join() === '200,200,200,200,200,429', s);
    });
    await withServer({ client: mockClient(), rateLimit: { max: 3, windowMs: 60000 }, classes: false, now: () => clock }, async (base) => {
      const s = [];
      for (const c of ['ABCDEF', 'BCDEFG', '', 'CDEFGH']) s.push(await as(base, c));
      ok('coach limit: with class totals off the address alone counts, as before', s.join() === '200,200,200,429', s);
    });
  }

  // ---------------------------------------------------------------- COACH_TRUST_PROXY: the address the proxy appended
  {
    let clock = 1000000;
    const xff = (base, v) => fetch(base + '/api/coach', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': v }, body: JSON.stringify({ task: 'hint', prompt: PROMPT }) }).then((r) => r.status);
    await withServer({ client: mockClient(), rateLimit: { max: 3, windowMs: 60000 }, trustProxy: true, now: () => clock }, async (base) => {
      const s = [];
      for (let i = 0; i < 5; i++) s.push(await xff(base, '10.0.0.' + i + ', 203.0.113.9'));
      ok('trust proxy: a client-set first X-Forwarded-For entry gets no new window (the last entry, the proxy\'s, counts)', s.join() === '200,200,200,429,429', s);
      ok('trust proxy: another real address the proxy appended has its own window', (await xff(base, '10.0.0.1, 203.0.113.10')) === 200 && (await xff(base, '203.0.113.11')) === 200);
    });
  }


  // ---------------------------------------------------------------- class totals: make a class, count, read, keep 30 days
  {
    const DAY = 24 * 60 * 60 * 1000;
    let clock = Date.UTC(2026, 9, 5, 15, 0, 0);            // 5 October 2026, 15:00 UTC
    const cls = tempClasses();
    let code, key;
    await withServer({ client: mockClient(), classes: cls, now: () => clock }, async (base, logs, server) => {
      const st = await (await fetch(base + '/api/coach/status')).json();
      ok('classes: status says class totals are on, kept 30 days', st.classes && st.classes.retentionDays === 30, st);
      const tp = await fetch(base + '/teacher');
      ok('classes: teacher page served, and other sites may not frame it', tp.status === 200 && (await tp.text()).includes('Teacher dashboard') &&
        (tp.headers.get('content-security-policy') || '').includes("frame-ancestors 'none'"));

      const made = await call(base, 'POST', '/api/class');
      code = made.body && made.body.code; key = made.body && made.body.key;
      ok('classes: a new class gets a 6-character code without look-alike letters, and a long key', made.status === 201 &&
        /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/.test(code) && typeof key === 'string' && key.length >= 22 && made.body.retentionDays === 30, made);
      const saved = fs.readFileSync(cls.file, 'utf8');
      ok('classes: the new class is written at once, with only a hash of the key', saved.includes(code) && !saved.includes(key) &&
        saved.includes(crypto.createHash('sha256').update(key).digest('hex')), saved.slice(0, 200));
      ok('classes: the data file is readable by its owner only', (fs.statSync(cls.file).mode & 0o777) === 0o600, (fs.statSync(cls.file).mode & 0o777).toString(8));

      ok('classes: a code that exists is found', (await call(base, 'GET', '/api/class/' + code)).status === 200);
      ok('classes: a code typed in lower case with a dash is found', (await call(base, 'GET', '/api/class/' + code.slice(0, 3).toLowerCase() + '-' + code.slice(3).toLowerCase())).status === 200);
      ok('classes: a code that doesn\'t exist is 404', (await call(base, 'GET', '/api/class/' + (code === 'ZZZZZZ' ? 'YYYYYY' : 'ZZZZZZ'))).status === 404);
      ok('classes: a code in the wrong shape is 404', (await call(base, 'GET', '/api/class/abc')).status === 404);

      const ev = (body, type) => call(base, 'POST', '/api/class/event', typeof body === 'string' ? body : Object.assign({ code }, body), undefined, type);
      ok('event: a finished problem with a mistake type is counted', (await ev({ problem: 'lin-1', outcome: 'finished', mistakes: ['distribute-partial'] })).status === 204);
      ok('event: an unfinished problem is counted, a repeated mistake type once', (await ev({ problem: 'lin-2', outcome: 'unfinished', mistakes: ['arithmetic', 'arithmetic'] })).status === 204);
      ok('event: a problem the student typed counts as "custom"', (await ev({ problem: 'custom', outcome: 'finished' })).status === 204);
      ok('event: sent as text/plain (how sendBeacon sends it) is accepted', (await ev(JSON.stringify({ code, problem: 'lin-3', outcome: 'unfinished' }), 'text/plain;charset=UTF-8')).status === 204);
      const fieldErr = await ev({ problem: 'lin-1', outcome: 'finished', lines: ['2x + 6 = 14'] });
      ok('event: any other field (like student work) is refused', fieldErr.status === 400 && fieldErr.body.error === 'unknown_field', fieldErr);
      ok('event: an unknown problem id is refused', (await ev({ problem: 'lin-99', outcome: 'finished' })).body.error === 'unknown_problem');
      ok('event: an unknown mistake id is refused', (await ev({ problem: 'lin-1', outcome: 'finished', mistakes: ['nope'] })).body.error === 'unknown_mistake');
      ok('event: an unknown outcome is refused', (await ev({ problem: 'lin-1', outcome: 'gave-up' })).body.error === 'bad_outcome');
      ok('event: "was" other than unfinished is refused', (await ev({ problem: 'lin-1', outcome: 'finished', was: 'finished' })).body.error === 'bad_outcome');
      ok('event: a class that doesn\'t exist is 404', (await ev({ code: code === 'ZZZZZZ' ? 'YYYYYY' : 'ZZZZZZ', problem: 'lin-1', outcome: 'finished' })).status === 404);
      ok('event: a body over 2 KB is 413', (await ev('{"code":"' + 'A'.repeat(3000) + '"}')).status === 413);
      ok('event: a body that is not JSON is 400', (await ev('{nope')).status === 400);

      ok('totals: no key is 403', (await call(base, 'GET', '/api/class/' + code + '/totals')).status === 403);
      ok('totals: a wrong key is 403', (await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key.slice(0, -2) + 'xx')).status === 403);
      let tot = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      let w = tot.body && tot.body.periods && tot.body.periods['7'];
      ok('totals: sums for the last 7 days', tot.status === 200 && w.finished['lin-1'] === 1 && w.unfinished['lin-2'] === 1 && w.unfinished['lin-3'] === 1 &&
        w.finished.custom === 1 && w.mistakes['distribute-partial'] === 1 && w.mistakes.arithmetic === 1, tot.body);

      // The student left the page (counted unfinished), came back and finished: the count moves.
      await ev({ problem: 'lin-2', outcome: 'finished', was: 'unfinished', mistakes: ['sign-slip'] });
      await ev({ problem: 'lin-3', outcome: 'unfinished', was: 'unfinished', mistakes: ['combine-unlike'] });
      w = (await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key)).body.periods['7'];
      ok('totals: "was unfinished" then finished moves the count to finished', !w.unfinished['lin-2'] && w.finished['lin-2'] === 1 && w.mistakes['sign-slip'] === 1, w);
      ok('totals: "was unfinished" and still unfinished adds only the new mistake types', w.unfinished['lin-3'] === 1 && w.mistakes['combine-unlike'] === 1, w);

      clock += 10 * DAY;
      await ev({ problem: 'lin-4', outcome: 'finished' });
      tot = (await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key)).body;
      ok('totals: the 7-day sums leave out older days, the 30-day sums keep them', !tot.periods['7'].finished['lin-1'] && tot.periods['7'].finished['lin-4'] === 1 &&
        tot.periods['30'].finished['lin-1'] === 1 && tot.periods['30'].finished['lin-4'] === 1, tot.periods);

      server.classes.flush();
      const file = JSON.parse(fs.readFileSync(cls.file, 'utf8'));
      const keysSeen = new Set();
      Object.values(file.classes).forEach((c) => { Object.keys(c).forEach((k) => keysSeen.add('class.' + k)); Object.values(c.days).forEach((d) => Object.keys(d).forEach((k) => keysSeen.add('day.' + k))); });
      // K26 (changed on purpose): a day also holds the per-problem slip counts ("problemId mistakeId" -> count)
      ok('classes: the file holds only codes, key hashes, dates and counts', [...keysSeen].sort().join() === 'class.days,class.keyHash,class.made,day.finished,day.mistakes,day.slips,day.unfinished', [...keysSeen].join());
      const slipKeys = Object.values(file.classes).flatMap((c) => Object.values(c.days).flatMap((d) => Object.keys(d.slips || {})));
      ok('classes: each slip key is a known problem id and a known mistake id, nothing else', slipKeys.length > 0 && slipKeys.every((k) => /^[a-z0-9-]+ [a-z0-9-]+$/.test(k)), slipKeys);
      const line = JSON.stringify(logs);
      ok('log: class routes are logged without the class code or key', !line.includes(code) && !line.includes(key) && line.includes('/api/class/:code/totals') && !line.includes('127.0.0.1'), line.slice(0, 300));
    });

    // A restart keeps the totals.
    await withServer({ client: mockClient(), classes: cls, now: () => clock }, async (base) => {
      const tot = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      ok('classes: totals survive a restart', tot.status === 200 && tot.body.periods['30'].finished['lin-4'] === 1, tot.body);

      clock += 25 * DAY;                                      // the first day is now 35 days old
      const t35 = (await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key)).body;
      const days = Object.keys(JSON.parse(fs.readFileSync(cls.file, 'utf8')).classes[code].days);
      ok('retention: days older than 30 are deleted, from the file too', !t35.periods['30'].finished['lin-1'] && t35.periods['30'].finished['lin-4'] === 1 &&
        days.join() === '2026-10-15', { totals: t35.periods['30'], days });
      clock += 31 * DAY;                                      // no practice for 31 days
      ok('retention: a class with no practice for 30 days is deleted with its code', (await call(base, 'GET', '/api/class/' + code)).status === 404 &&
        !fs.readFileSync(cls.file, 'utf8').includes(code));
    });
  }

  // ---------------------------------------------------------------- "What to reteach tomorrow" (ideas step 4) reads the totals as they are
  // The box on the dashboard is worked out in the teacher's browser from the 7-day mistake counts the totals already
  // carry: no new field in the answer, no new route. Here, the server's own totals go through the page's rules
  // (src/reteach.js pick) and give the top types of the last 7 days only; the built teacher page carries the box.
  {
    const DAY = 24 * 60 * 60 * 1000;
    let clock = Date.UTC(2026, 11, 1, 15, 0, 0);
    const RT = require('../src/reteach.js');
    const RC = require('../src/steps-config.js').reteach;
    const D = require('../src/problems.js');
    const built = path.join(__dirname, '..', 'dist', 'teacher.html');
    const opts = { client: mockClient(), classes: tempClasses(), now: () => clock };
    if (fs.existsSync(built)) opts.teacherPage = built;
    await withServer(opts, async (base) => {
      const made = await call(base, 'POST', '/api/class');
      const code = made.body.code, key = made.body.key;
      const ev = (b) => call(base, 'POST', '/api/class/event', Object.assign({ code }, b));
      for (let i = 0; i < 6; i++) await ev({ problem: 'lin-1', outcome: 'finished', mistakes: ['exponent-rules'] });   // 10 days before
      clock += 10 * DAY;
      for (const ms of [['distribute-negative', 'other'], ['distribute-negative', 'other'], ['distribute-negative', 'move-term-sign', 'other'], ['move-term-sign', 'combine-unlike'], ['combine-unlike', 'sign-slip']]) {
        await ev({ problem: 'lin-2', outcome: 'unfinished', mistakes: ms });
      }
      const tot = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      // (the merge with version 1: the totals answer is K25 / K26's, with Today, the last practice day and the top slip per
      // problem; the box adds no field of its own to it)
      ok('reteach: the totals answer is as before (K25 / K26: code, retention, the days, the slips, four periods of finished, unfinished, mistakes and the top slips; trial step 6 adds paths), with no field for the box',
        tot.status === 200 && Object.keys(tot.body).sort().join() === 'code,periods,retentionDays,slipMin,slips,today,yesterdayDay' && Object.keys(tot.body.periods).sort().join() === '30,7,today,yesterday' &&
        ['7', '30'].every((p) => Object.keys(tot.body.periods[p]).filter((k) => k !== 'top').sort().join() === 'finished,mistakes,paths,unfinished'), tot.body);
      const w = tot.body.periods[RC.period];
      const r = RT.pick(w.mistakes, RC, { label: (id) => D.mistakeById(id).label });
      ok('reteach: the page\'s rules on these totals give the top types of the last 7 days (not last week\'s, not "Other or unclear")',
        r.enough && r.rows.map((x) => x.id + ':' + x.n).join() === 'distribute-negative:3,combine-unlike:2,move-term-sign:2' && !w.mistakes['exponent-rules'] && tot.body.periods['30'].mistakes['exponent-rules'] === 6, { r, w });
      ok('reteach: no route of its own', (await call(base, 'GET', '/api/class/' + code + '/reteach', undefined, key)).status === 404);
      if (opts.teacherPage) {
        const html = await (await fetch(base + '/teacher')).text();
        ok('reteach: the teacher page the server sends carries the box, its rules and its warm-ups', html.includes('What to reteach tomorrow') && html.includes('root.StepCheckReteach = factory()') && html.includes('root.StepCheckReteachData = '));
      } else console.log('server: dist/teacher.html is not built, so the reteach box on the served page is not checked (run npm run build)');
    });
  }

  // ---------------------------------------------------------------- a damaged data file or a throw in a route never ends the server
  {
    const cls = tempClasses();
    const today = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(cls.file, JSON.stringify({ format: 1, classes: { K7M2QX: { keyHash: 'ab', made: today, days: { [today]: {}, '2026-01-02': { finished: { 'lin-1': 'x' }, unfinished: {}, mistakes: {} } } } } }));
    await withServer({ client: mockClient(), classes: cls }, async (base, logs, server) => {
      const r = await call(base, 'POST', '/api/class/event', { code: 'K7M2QX', problem: 'lin-1', outcome: 'finished', mistakes: ['sign-slip'] });
      ok('bad file: a day with no count maps is dropped on load and the next message is counted', r.status === 204, r);
      server.classes.record = () => { throw new Error('store boom: Solve 2x = 6'); };
      const r2 = await call(base, 'POST', '/api/class/event', { code: 'K7M2QX', problem: 'lin-2', outcome: 'finished' });
      ok('a throw inside a route: 500 server_error, no stack or message to the client', r2.status === 500 && r2.body && r2.body.error === 'server_error' && Object.keys(r2.body).length === 1, r2);
      const st = await fetch(base + '/api/coach/status');
      ok('a throw inside a route: the server still answers', st.status === 200);
      const last = logs.filter((l) => l.status === 500);
      ok('a throw inside a route: logged as the route and 500 only, never the error message', last.length === 1 && !JSON.stringify(logs).includes('boom') && !JSON.stringify(logs).includes('Solve'), logs);
    });
  }

  // ---------------------------------------------------------------- class totals: delete all, limits, turned off, bad file
  const delClasses = tempClasses();
  await withServer({ client: mockClient(), classes: delClasses }, async (base) => {
    const { code, key } = (await call(base, 'POST', '/api/class')).body;
    await call(base, 'POST', '/api/class/event', { code, problem: 'quad-1', outcome: 'finished', mistakes: ['forgot-plus-minus'] });
    ok('delete: a wrong key is 403 and deletes nothing', (await call(base, 'DELETE', '/api/class/' + code, undefined, 'wrong-key-wrong-key-123')).status === 403 &&
      (await call(base, 'GET', '/api/class/' + code)).status === 200);
    const del = await call(base, 'DELETE', '/api/class/' + code, undefined, key);
    const file = fs.readFileSync(delClasses.file, 'utf8');
    ok('delete: the right key deletes the class and its totals, on disk too', del.status === 200 && del.body.deleted === true &&
      (await call(base, 'GET', '/api/class/' + code)).status === 404 && (await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key)).status === 404 &&
      !file.includes(code), file);
  });
  await withServer({ client: mockClient(), classes: tempClasses({ max: 2, createLimit: { max: 3, windowMs: 3600000 } }) }, async (base) => {
    const s = [];
    for (let i = 0; i < 3; i++) s.push((await call(base, 'POST', '/api/class')).status);
    ok('limit: the server holds at most CLASS_MAX classes', s.join() === '201,201,503', s);
    const r = await call(base, 'POST', '/api/class');
    ok('limit: an address may make 3 codes an hour here (5 by default), then 429', r.status === 429 && r.headers.get('retry-after') === '3600', r.status);
  });
  await withServer({ client: mockClient(), classes: tempClasses({ eventLimit: { max: 3, windowMs: 300000 } }) }, async (base) => {
    const { code } = (await call(base, 'POST', '/api/class')).body;
    const s = [];
    for (let i = 0; i < 4; i++) s.push((await call(base, 'POST', '/api/class/event', { code, problem: 'lin-1', outcome: 'finished' })).status);
    ok('limit: class messages from one address are rate limited', s.join() === '204,204,204,429', s);
  });
  await withServer({ client: mockClient(), classes: false }, async (base) => {
    const st = await (await fetch(base + '/api/coach/status')).json();
    ok('off: status says class totals are off', st.classes === false, st);
    ok('off: no class routes and no teacher page', (await call(base, 'POST', '/api/class')).status === 404 && (await fetch(base + '/teacher')).status === 404);
    ok('off: the Teacher app\'s other addresses are not there either', (await fetch(base + '/teachers')).status === 404 && (await fetch(base + '/teacher/')).status === 404);
  });

  // ---------------------------------------------------------------- the Teacher app (December 2026)
  // /teacher/ and the friendly /teachers send the browser to /teacher (the # part, a private link's code and key, never
  // reaches the server, and the browser keeps it across the redirect: test/e2e.js teacher-app). A typed sign-in is the
  // totals route with the key as a Bearer header, as the private link's dashboard always was: no new route, nothing new
  // kept, and a wrong key or an unknown code answers in the same shape. Nothing logged holds the code or the key.
  {
    const http = require('http');
    const head = (base, method, p, extra) => new Promise((resolve, reject) => {
      const u = new URL(base + p);
      const rq = http.request({ hostname: u.hostname, port: u.port, path: u.pathname + u.search, method, headers: extra || {} }, (r) => {
        let d = ''; r.on('data', (c) => { d += c; }); r.on('end', () => resolve({ status: r.statusCode, headers: r.headers, body: d }));
      });
      rq.on('error', reject); rq.end();
    });
    const built = path.join(__dirname, '..', 'dist', 'teacher.html');
    const opts = { client: mockClient(), classes: tempClasses({ dashLimit: { max: 4, windowMs: 60000 } }) };
    if (fs.existsSync(built)) opts.teacherPage = built;
    await withServer(opts, async (base, logs) => {
      for (const p of ['/teacher/', '/teachers', '/teachers/', '/teachers?from=email']) {
        const r = await head(base, 'GET', p);
        ok('teacher app: GET ' + p + ' answers 302 to /teacher, with no body and no query carried', r.status === 302 && r.headers.location === '/teacher' && r.body === '' && r.headers['cache-control'] === 'no-cache', [r.status, r.headers]);
      }
      const hd = await head(base, 'HEAD', '/teachers');
      ok('teacher app: HEAD /teachers answers 302 too', hd.status === 302 && hd.headers.location === '/teacher', hd.status);
      const po = await head(base, 'POST', '/teachers');
      ok('teacher app: another method on /teachers is 405, never a redirect', po.status === 405 && !po.headers.location, po.status);
      ok('teacher app: other spellings are not the app (/teacherss, /teacher/x)', (await head(base, 'GET', '/teacherss')).status === 404 && (await head(base, 'GET', '/teacher/x')).status === 404);
      const followed = await fetch(base + '/teachers');
      const page = await followed.text();
      ok('teacher app: a client that follows the redirect lands on the Teacher app', followed.status === 200 && followed.url === base + '/teacher' && (followed.headers.get('content-security-policy') || '').includes("frame-ancestors 'none'"), followed.url);
      if (opts.teacherPage) {
        ok('teacher app: the page the server sends is the Teacher app, with its sign-in', /<title>Teacher app · Algebra Step Checker<\/title>/.test(page) && page.includes('Sign in to your class') && page.includes('Make a new class') &&
          page.includes('For teachers. Students use the student app at'), page.slice(0, 200));
      } else console.log('server: dist/teacher.html is not built, so the Teacher app page itself is not checked (run npm run build)');

      // the sign-in check, as the page does it
      const { code, key } = (await call(base, 'POST', '/api/class')).body;
      const other = code === 'ZZZZZZ' ? 'YYYYYY' : 'ZZZZZZ';
      const right = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      ok('sign-in: the right code and key answer 200 with the totals', right.status === 200 && right.body && right.body.periods && right.body.code === code, right.status);
      const wrong = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key.slice(0, -1) + (key.slice(-1) === 'x' ? 'y' : 'x'));
      ok('sign-in: a wrong key answers 403 with only an error code', wrong.status === 403 && JSON.stringify(wrong.body) === '{"error":"forbidden"}', wrong);
      const unknown = await call(base, 'GET', '/api/class/' + other + '/totals', undefined, key);
      ok('sign-in: an unknown code answers 404 with only an error code', unknown.status === 404 && JSON.stringify(unknown.body) === '{"error":"unknown_class"}', unknown);
      ok('sign-in: a code in the wrong shape answers 404 the same way', JSON.stringify((await call(base, 'GET', '/api/class/abc/totals', undefined, key)).body) === '{"error":"unknown_class"}');
      // the dashboard's own budget per address and code (4 here): the 3rd wrong try after the right one and the wrong one is the last
      const s = [];
      for (let i = 0; i < 3; i++) s.push((await call(base, 'GET', '/api/class/' + code + '/totals', undefined, 'not-the-key-' + i)).status);
      const limited = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      ok('sign-in: tries past the budget answer 429 with Retry-After (the window\'s seconds), even with the right key', s.join() === '403,403,429' && limited.status === 429 && limited.headers.get('retry-after') === '60' &&
        JSON.stringify(limited.body) === '{"error":"rate_limited"}', [s, limited.status, limited.headers.get('retry-after')]);
      ok('sign-in: another class code has a budget of its own', (await call(base, 'GET', '/api/class/' + other + '/totals', undefined, key)).status === 404);
      const line = JSON.stringify(logs);
      ok('sign-in: nothing logged holds the class code, the key, a wrong key or the header', !line.includes(code) && !line.includes(key) && !line.includes('not-the-key') && !/bearer|authorization/i.test(line) &&
        line.includes('/api/class/:code/totals') && logs.some((l) => l.path === '/teachers' && l.status === 302), line.slice(0, 400));
    });
  }
  {
    const cls = tempClasses();
    fs.writeFileSync(cls.file, 'not json at all');
    await withServer({ client: mockClient(), classes: cls }, async (base, logs) => {
      const made = await call(base, 'POST', '/api/class');
      ok('bad file: the server starts with no classes and says so without printing the file', made.status === 201 &&
        logs.some((l) => /could not be read/.test(l.classes || '')) && !JSON.stringify(logs).includes('not json'), logs);
    });
  }

  // ---------------------------------------------------------------- another site's page posting through a visitor's browser (review 7-3)
  {
    const http = require('http');
    // A POST with the headers a browser adds (Node's fetch sets no Sec-Fetch-Site of its own).
    const raw = (base, method, p, body, site, type, key) => new Promise((resolve, reject) => {
      const u = new URL(base + p);
      const headers = { 'content-type': type || 'application/json' };
      if (site) headers['sec-fetch-site'] = site;
      if (site === 'cross-site') headers.origin = 'https://elsewhere.example';
      if (key) headers.authorization = 'Bearer ' + key;
      const rq = http.request({ hostname: u.hostname, port: u.port, path: u.pathname, method, headers }, (r) => {
        let d = ''; r.on('data', (c) => { d += c; }); r.on('end', () => { let b = null; try { b = JSON.parse(d); } catch (e) { /* empty */ } resolve({ status: r.status || r.statusCode, body: b }); });
      });
      rq.on('error', reject); rq.end(body === undefined ? undefined : body);
    });
    const client = mockClient();
    await withServer({ client }, async (base, logs) => {
      const hint = JSON.stringify({ task: 'hint', prompt: PROMPT });
      for (const site of ['cross-site', 'same-site']) {
        const c = await raw(base, 'POST', '/api/coach', hint, site, 'text/plain;charset=UTF-8');
        ok('other site (' + site + '): a coach call is refused before the model is called', c.status === 403 && c.body && c.body.error === 'forbidden' && client.calls.length === 0, c);
        ok('other site (' + site + '): a new class code is refused', (await raw(base, 'POST', '/api/class', undefined, site)).status === 403);
      }
      const made = await raw(base, 'POST', '/api/class', undefined, 'same-origin');
      ok('same page: a new class code is made', made.status === 201, made);
      const code = made.body && made.body.code, key = made.body && made.body.key;
      const event = JSON.stringify({ code, problem: 'lin-1', outcome: 'finished' });
      ok('other site: a class message (text/plain, like sendBeacon) is refused', (await raw(base, 'POST', '/api/class/event', event, 'cross-site', 'text/plain;charset=UTF-8')).status === 403);
      ok('same page: a class message sent as text/plain is counted', (await raw(base, 'POST', '/api/class/event', event, 'same-origin', 'text/plain;charset=UTF-8')).status === 204);
      ok('no Sec-Fetch-Site (curl, an old browser): a class message is counted', (await raw(base, 'POST', '/api/class/event', event)).status === 204);
      const totals = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      const wk = totals.body && totals.body.periods && totals.body.periods['7'];
      ok('other site: its message added nothing to the class totals', wk && wk.finished['lin-1'] === 2, totals.body);
      ok('same page: a coach call goes through', (await raw(base, 'POST', '/api/coach', hint, 'same-origin')).status === 200 && client.calls.length === 1);
      ok('other site: a delete, even with the key, is refused', (await raw(base, 'DELETE', '/api/class/' + code, undefined, 'cross-site', undefined, key)).status === 403 &&
        (await call(base, 'GET', '/api/class/' + code)).status === 200);
      ok('other site: refusals are logged as 403 with no Origin', logs.filter((l) => l.status === 403).length === 6 && !JSON.stringify(logs).includes('elsewhere'), logs);
      ok('other site: a page and the status can still be read (GET)', (await raw(base, 'GET', '/api/coach/status', undefined, 'cross-site')).status === 200);
    });
  }

  // ---------------------------------------------------------------- Classroom-ready version 1 (K25, K26): the school's day,
  // Today and Yesterday, the top slip per problem with its minimum count, and the separate budgets
  {
    const HOUR = 60 * 60 * 1000;
    // 9 Dec 2026, 10:00 in New York (15:00 UTC): class work; 20:30 New York (01:30 UTC on 10 Dec): homework
    let clock = Date.UTC(2026, 11, 9, 15, 0, 0);
    const cls = tempClasses({ tz: 'America/New_York', slipMin: 3 });
    await withServer({ client: mockClient(), classes: cls, now: () => clock }, async (base, logs, server) => {
      const made = (await call(base, 'POST', '/api/class')).body, code = made.code, key = made.key;
      const ev = (body) => call(base, 'POST', '/api/class/event', Object.assign({ code }, body));
      const tot = async () => (await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key)).body;
      await ev({ problem: 'lin-1', outcome: 'unfinished', mistakes: ['sign-slip'] });
      await ev({ problem: 'lin-1', outcome: 'unfinished', mistakes: ['sign-slip'] });
      let T = await tot();
      ok('K25: Today holds the class work, by the school\'s day', T.today === '2026-12-09' && T.periods.today.unfinished['lin-1'] === 2 && T.yesterdayDay === null, T);
      ok('K26: a problem with 2 tries has no top slip (the server leaves the cell out)', !T.periods.today.top['lin-1'] && T.slipMin === 3 && T.slips === true, T.periods.today);
      await ev({ problem: 'lin-1', outcome: 'finished', mistakes: ['sign-slip', 'arithmetic'] });
      await ev({ problem: 'lin-1', outcome: 'finished', mistakes: ['other'] });
      T = await tot();
      ok('K26: at 3 tries or more, the top slip with its count and the problem\'s tries; never "other"', JSON.stringify(T.periods.today.top['lin-1']) === JSON.stringify({ id: 'sign-slip', n: 3, tries: 4 }), T.periods.today.top);
      ok('K26: the class-wide mistakes table is unchanged', T.periods.today.mistakes['sign-slip'] === 3 && T.periods.today.mistakes.other === 1, T.periods.today.mistakes);
      // a slip that came up once on a problem with 4 tries: the server leaves it out (K26 §3, the slip's own count)
      await ev({ problem: 'lin-3', outcome: 'unfinished', mistakes: ['sign-slip'] });
      await ev({ problem: 'lin-3', outcome: 'finished' });
      await ev({ problem: 'lin-3', outcome: 'finished' });
      await ev({ problem: 'lin-3', outcome: 'finished', mistakes: ['arithmetic'] });
      T = await tot();
      ok('K26: a slip that came up once (4 tries) is not given: the browser never receives the small count', !T.periods.today.top['lin-3'] && !JSON.stringify(T).includes('lin-3 '), T.periods.today.top);
      clock = Date.UTC(2026, 11, 10, 1, 30, 0);   // 20:30 New York, still 9 Dec there
      await ev({ problem: 'lin-2', outcome: 'finished' });
      T = await tot();
      ok('K25: evening homework is on the school\'s same day (not the next UTC day)', T.today === '2026-12-09' && T.periods.today.finished['lin-2'] === 1, T.today);
      clock = Date.UTC(2026, 11, 10, 13, 0, 0);   // 8:00 the next morning in New York
      T = await tot();
      ok('K26: the next morning, Yesterday holds the class work and the homework', T.today === '2026-12-10' && T.yesterdayDay === '2026-12-09' &&
        T.periods.yesterday.finished['lin-2'] === 1 && T.periods.yesterday.unfinished['lin-1'] === 2 && !Object.keys(T.periods.today.finished).length, T);
      clock = Date.UTC(2026, 11, 14, 13, 0, 0);   // the Monday after: Yesterday is the last day with practice
      T = await tot();
      ok('K26: on a later day, Yesterday is the last day with practice before today', T.yesterdayDay === '2026-12-09', T.yesterdayDay);
      ok('K26: the 7-day sums still hold it', T.periods['7'].finished['lin-1'] === 2, T.periods['7']);
      // a junk key in a day's slips map is dropped on load, never the day; an old file with no slips loads
      server.classes.flush();
      const file = JSON.parse(fs.readFileSync(cls.file, 'utf8'));
      file.classes[code].days['2026-12-09'].slips['Maria Lopez|sign-slip'] = 1;
      file.classes[code].days['2026-12-08'] = { finished: { 'lin-3': 1 }, unfinished: {}, mistakes: {}, name: 'Ana' };
      fs.writeFileSync(cls.file, JSON.stringify(file));
    });
    await withServer({ client: mockClient(), classes: cls, now: () => clock }, async (base, logs, server) => {
      const code2 = Object.keys(JSON.parse(fs.readFileSync(cls.file, 'utf8')).classes)[0];
      await call(base, 'POST', '/api/class/event', { code: code2, problem: 'lin-4', outcome: 'finished' });   // a write, so the file shows what was loaded
      server.classes.flush();
      const file = JSON.parse(fs.readFileSync(cls.file, 'utf8'));
      const c = Object.values(file.classes)[0];
      ok('K26: a damaged slips map is dropped on load, the day\'s counts kept', c.days['2026-12-09'] && !c.days['2026-12-09'].slips && c.days['2026-12-09'].finished['lin-1'] === 2 &&
        logs.some((l) => /slips map/.test(l.classes || '')) && !JSON.stringify(logs).includes('Maria'), c.days['2026-12-09']);
      ok('K26: a key the store does not know is never kept', c.days['2026-12-08'] && !('name' in c.days['2026-12-08']) && c.days['2026-12-08'].finished['lin-3'] === 1, c.days['2026-12-08']);
    });
    // CLASS_SLIPS=off: no slips kept, no top slip given
    await withServer({ client: mockClient(), classes: tempClasses({ slips: false }) }, async (base, logs, server) => {
      const made = (await call(base, 'POST', '/api/class')).body;
      for (let i = 0; i < 4; i++) await call(base, 'POST', '/api/class/event', { code: made.code, problem: 'lin-1', outcome: 'finished', mistakes: ['sign-slip'] });
      const T = (await call(base, 'GET', '/api/class/' + made.code + '/totals', undefined, made.key)).body;
      server.classes.flush();
      ok('K26: with slips off, no per-problem slips are kept or given', T.slips === false && !T.periods.today.top && !JSON.stringify(JSON.parse(fs.readFileSync(server.classes ? tempDirs.map((d) => path.join(d, 'classes.json')).filter((f) => fs.existsSync(f)).pop() : '', 'utf8'))).includes('slips'), T.periods.today);
    });
    // the same six fields: set, homework, at and time are refused
    await withServer({ client: mockClient() }, async (base) => {
      const made = (await call(base, 'POST', '/api/class')).body;
      for (const f of ['set', 'homework', 'at', 'time', 'position']) {
        const r = await call(base, 'POST', '/api/class/event', { code: made.code, problem: 'lin-1', outcome: 'finished', [f]: 1 });
        ok('K25/K26: any other field (' + f + ') is refused', r.status === 400 && r.body.error === 'unknown_field', r);
      }
    });
    // K25: the dashboard's own budget; one class's students never use up another's; a flood guard per address
    await withServer({ client: mockClient(), classes: tempClasses({ eventLimit: { max: 3, windowMs: 300000 }, dashLimit: { max: 2, windowMs: 300000 }, floodLimit: { max: 50, windowMs: 300000 } }) }, async (base) => {
      const a = (await call(base, 'POST', '/api/class')).body, b = (await call(base, 'POST', '/api/class')).body;
      const ev = (code) => call(base, 'POST', '/api/class/event', { code, problem: 'lin-1', outcome: 'finished' });
      const sa = [];
      for (let i = 0; i < 4; i++) sa.push((await ev(a.code)).status);
      ok('K25: class A is limited per address and code', sa.join() === '204,204,204,429', sa);
      ok('K25: class B on the same address still counts', (await ev(b.code)).status === 204);
      ok('K25: the dashboard reads while class A is at its limit', (await call(base, 'GET', '/api/class/' + a.code + '/totals', undefined, a.key)).status === 200);
      ok('K25: the dashboard has its own budget', (await call(base, 'GET', '/api/class/' + a.code + '/totals', undefined, a.key)).status === 200 &&
        (await call(base, 'GET', '/api/class/' + a.code + '/totals', undefined, a.key)).status === 429);
      ok('K25: a junk code is refused before it is counted', (await ev('ZZZZZZ')).status === 404);
    });
    // the school's day is calendar arithmetic: 00:30 the morning after the spring clock change
    const C = require('../server/classes.js');
    const ny = C.dayIn('America/New_York');
    ok('K26: the school\'s day across the spring clock change', ny(Date.UTC(2026, 2, 9, 4, 30)) === '2026-03-09' && C.addDays('2026-03-09', -1) === '2026-03-08' && ny(Date.UTC(2026, 2, 9, 3, 30)) === '2026-03-08');
  }

  // ---------------------------------------------------------------- the record by class number (step T5): off by default
  {
    const ST = require('../server/study.js'), TP = require('../src/teacher-progress.js'), MAP = require('../scripts/sample-class.js').build().map;
    const row = (code, over) => Object.assign({ code, num: 12, problem: 'lin-1', skill: 'lin-two-step', firstCheckRight: false, attempt: 1, hintTop: 2, assisted: true, mistakes: ['sign-slip'] }, over);
    const asks = (code, num, rights) => ({ code, num, questions: rights.map((right, i) => ({ skill: i < 3 ? 'lin-two-step' : 'found-combine-like-terms', right })) });
    const files = (dir) => fs.readdirSync(dir).filter((f) => f.indexOf('study-') === 0);
    // the review's fixes: rows are kept as long as was promised and no longer, whatever is switched off, and never lost to a
    // damaged file of totals; a delete that was not saved is not said to be done; a student's check has no minute in the log
    {
      const day = 86400000, T = Date.UTC(2027, 2, 10, 16), old = tempClasses(), dir = path.dirname(old.file);
      const put = (code, days) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'study-' + code + '.json'), JSON.stringify({ format: 1, checkins: [], rows: days.map((d) => ({ day: d, num: 12, problem: 'lin-1', skill: 'lin-two-step', firstCheckRight: true, attempt: 1, hintTop: 0, assisted: false })) })); };
      const kept = (code) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'study-' + code + '.json'), 'utf8')).rows.map((r) => r.day); } catch (e) { return []; } };
      const run = (o) => withServer(Object.assign({ client: mockClient(), now: () => T }, o), async () => {});
      fs.mkdirSync(dir, { recursive: true });
      put('K7M2QX', ['2027-01-20', '2027-03-09']);
      await run({ classes: false, oldStudy: { dir, keep: '' } });
      ok('study: with class totals off, rows left behind are still deleted on time', JSON.stringify(kept('K7M2QX')) === '["2027-03-09"]', kept('K7M2QX'));
      put('K7M2QX', ['2027-01-20', '2027-03-09']); fs.writeFileSync(old.file, '{ not json');
      await run({ classes: Object.assign({}, old, { study: { dir, keep: '2027-06-20', limit: { max: 10, windowMs: 1000 } } }) });
      ok('study: a damaged file of totals does not delete the records', kept('K7M2QX').length === 2, kept('K7M2QX'));
      await run({ classes: Object.assign({}, old, { study: { dir, keep: '2027-06-2O', limit: { max: 10, windowMs: 1000 } } }) });
      ok('study: a typing slip in how long to keep deletes nothing early', kept('K7M2QX').length === 2, kept('K7M2QX'));
      await run({ classes: Object.assign({}, old, { studyKeep: '2027-03-09' }) });
      ok('study: switched off, the end date the school chose still holds', kept('K7M2QX').length === 0, kept('K7M2QX'));
      // a class with no totals for 30 days stays while its record is inside the school's end date
      const two = tempClasses(); let clock = T, made = null; const dir2 = path.dirname(two.file), study = { dir: dir2, keep: '2027-06-20', limit: { max: 100, windowMs: 1000 } };
      await withServer({ client: mockClient(), now: () => clock, classes: Object.assign({}, two, { study }) }, async (base, logs, server) => {
        made = (await call(base, 'POST', '/api/class')).body;
        await call(base, 'POST', '/api/study/event', row(made.code)); server.study.flush();
        ok('study: a student’s check is logged by day, with no time', logs.filter((l) => l.path === '/api/study/event').every((l) => /^\d{4}-\d\d-\d\d$/.test(l.time)), logs);
        clock = T + 45 * day; server.classes.prune ? server.classes.prune(true) : null;
        const got = await call(base, 'GET', '/api/study/' + made.code, undefined, made.key);
        ok('study: a class is not deleted after 30 quiet days while its record is kept to an end date', got.status === 200 && got.body.rows.length === 1, got);
        // the folder can't be written: a delete is not said to be done
        const f = path.join(dir2, 'study-' + made.code + '.json'); fs.rmSync(f); fs.mkdirSync(path.join(f, 'x'), { recursive: true });
        const del = await call(base, 'DELETE', '/api/study/' + made.code + '/12', undefined, made.key);
        ok('study: a delete that was not saved answers "not saved"', del.status === 500 && del.body.error === 'not_saved', del);
        fs.rmSync(f, { recursive: true });
      });
      fs.writeFileSync(path.join(dir2, 'study-' + made.code + '.json.tmp'), '{}');
      await withServer({ client: mockClient(), now: () => clock, classes: Object.assign({}, two, { study }) }, async () => {});
      ok('study: a half-written file left by a crash is cleared at the next start', !fs.readdirSync(dir2).some((n) => /\.tmp$/.test(n)), fs.readdirSync(dir2));
    }
    // off: every address answers as an unknown one, a class message with a number is refused, the replies say nothing of it
    const off = tempClasses();
    await withServer({ client: mockClient(), classes: off }, async (base, logs, server) => {
      const { code, key } = (await call(base, 'POST', '/api/class')).body, unknown = await call(base, 'POST', '/api/nothing-here', {});
      const out = [];
      for (const [m, u, b, k] of [['POST', '/api/study/event', row(code)], ['POST', '/api/study/checkin', asks(code, 12, [true])], ['GET', '/api/study/' + code, undefined, key], ['DELETE', '/api/study/' + code + '/12', undefined, key], ['POST', '/api/study/' + code + '/move', { day: '2026-12-01', from: 1, to: 2 }, key]]) {
        const r = await call(base, m, u, b, k); out.push(r.status + JSON.stringify(r.body));
      }
      ok('study off: every address answers exactly as an unknown one', out.every((x) => x === '404' + JSON.stringify(unknown.body)) && unknown.status === 404, out);
      ok('study off: logged as an unknown path, without the class code', !JSON.stringify(logs).includes(code) && logs.filter((l) => l.path === '(unknown)').length === 6, logs);
      const ev = { code, problem: 'lin-1', outcome: 'finished', mistakes: [], path: 'clean' };
      const withNum = await call(base, 'POST', '/api/class/event', Object.assign({ num: 12 }, ev));
      ok('study off: a class message with a number is refused', withNum.status === 400 && withNum.body.error === 'unknown_field', withNum);
      const join = await call(base, 'GET', '/api/class/' + code), tot = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      ok('study off: joining and the totals say nothing about it', JSON.stringify(join.body) === '{"ok":true,"retentionDays":30}' && !('study' in tot.body), join.body);
      ok('study off: no store, no file', server.study === null && !files(path.dirname(off.file)).length);
    });
    ok('study: off by default, and on only for the word "on", never in school mode', settingsFromEnv({}).classes.study === false && settingsFromEnv({ CLASS_STUDY: '1' }).classes.study === false && settingsFromEnv({ CLASS_STUDY: 'off' }).classes.study === false &&
      settingsFromEnv({ CLASS_STUDY: 'on', SCHOOL_MODE: 'on' }).classes.study === false && settingsFromEnv({ CLASS_STUDY: 'on' }).classes.study.limit.max === 3000);

    // on
    let t = Date.UTC(2026, 11, 7, 15);   // Monday, December 7, 2026, 10 in the morning in New York
    const cls = tempClasses({ study: { keep: '', limit: { max: 3000, windowMs: 300000 } } }), dir = path.dirname(cls.file), opts = { client: mockClient(), now: () => t, classes: cls };
    let code, key;
    await withServer(opts, async (base, logs, server) => {
      ({ code, key } = (await call(base, 'POST', '/api/class')).body);
      const join = await call(base, 'GET', '/api/class/' + code), tot = await call(base, 'GET', '/api/class/' + code + '/totals', undefined, key);
      ok('study on: joining and the totals say so', join.body.study === true && tot.body.study === true);
      ok('study on: the class message still refuses a number', (await call(base, 'POST', '/api/class/event', { code, num: 12, problem: 'lin-1', outcome: 'finished' })).body.error === 'unknown_field');
      const sent = [row(code), row(code, { attempt: 2, mistakes: undefined, outcome: 'finished', path: 'help' }), row(code, { num: 3, firstCheckRight: true, hintTop: 0, assisted: false, mistakes: [], outcome: 'finished', path: 'clean', answerOnly: false })];
      const st = [];
      for (const b of sent) st.push((await call(base, 'POST', '/api/study/event', b)).status);
      ok('study on: a row for each check is taken', st.join() === '204,204,204', st);
      const bad = [[{ name: 'Elena' }, 'unknown_field'], [{ text: '2x = 6' }, 'unknown_field'], [{ day: '2026-12-07' }, 'unknown_field'], [{ secs10: 3 }, 'unknown_field'], [{ num: 0 }, 'bad_number'], [{ num: 41 }, 'bad_number'], [{ num: '12' }, 'bad_number'], [{ num: 1.5 }, 'bad_number'], [{ problem: '2x = 6' }, 'unknown_problem'],
        [{ skill: 'Elena' }, 'unknown_skill'], [{ mistakes: ['Elena'] }, 'unknown_mistake'], [{ mistakes: 'sign-slip' }, 'unknown_mistake'], [{ path: 'clean' }, 'bad_path'], [{ outcome: 'finished', path: 'Elena' }, 'bad_path'], [{ outcome: 'unfinished' }, 'bad_outcome'], [{ hintTop: 6 }, 'bad_request'], [{ attempt: 0 }, 'bad_request'], [{ assisted: 'yes' }, 'bad_request'], [{ answerOnly: 'x' }, 'bad_request'], [{ code: 'AAAAAA' }, 'unknown_class']];
      const got = [];
      for (const [over, want] of bad) { const r = await call(base, 'POST', '/api/study/event', row(code, over)); if (!r.body || r.body.error !== want) got.push([over, r.status, r.body]); }
      ok('study on: any other field, and any value off its list, is refused', !got.length, got);
      ok('study on: a message too big is refused', (await call(base, 'POST', '/api/study/event', row(code, { text: 'x'.repeat(3000) }))).status === 413);
      ok('study on: a check-in is taken, a second one the same week is not', (await call(base, 'POST', '/api/study/checkin', asks(code, 12, [true, false, true, true, false]))).status === 204 &&
        (await call(base, 'POST', '/api/study/checkin', asks(code, 12, [true, true, true]))).status === 409 && (await call(base, 'POST', '/api/study/checkin', asks(code, 3, [true, true, true]))).status === 204);
      const badIn = [[{ questions: [] }, 'bad_request'], [{ questions: [{ skill: 'lin-two-step', right: 1 }] }, 'bad_request'], [{ questions: [{ skill: 'x', right: true }] }, 'unknown_skill'], [{ questions: [{ skill: 'lin-two-step', right: true, answer: '3' }] }, 'unknown_field'], [{ name: 'E' }, 'unknown_field'], [{ num: 99 }, 'bad_number'], [{ questions: [null] }, 'bad_request']], g2 = [];
      for (const [over, want] of badIn) { const r = await call(base, 'POST', '/api/study/checkin', Object.assign(asks(code, 7, [true]), over)); if (!r.body || r.body.error !== want) g2.push([over, r.status, r.body]); }
      ok('study on: a check-in with anything else in it is refused', !g2.length, g2);

      const rec = (await call(base, 'GET', '/api/study/' + code, undefined, key)).body;
      const want = Object.assign({ day: '2026-12-07' }, sent[0]); delete want.code;
      ok('study on: the teacher reads the rows back as they came, with the school\'s day and nothing else', JSON.stringify(rec.students) === '[{"num":3},{"num":12}]' && JSON.stringify(rec.rows[0]) === JSON.stringify(want) && rec.rows.length === 3 && !('mistakes' in rec.rows[2]) && rec.checkins.length === 8 && rec.today === '2026-12-07' && rec.keep.days === 30, rec);
      ok('study on: the record is one the class plan reads', TP.check(rec, MAP) === '' && TP.plan(TP.model(rec, MAP)).days.length === 5, TP.check(rec, MAP));
      const no = [];
      for (const [m, u, b] of [['GET', ''], ['DELETE', '/12'], ['DELETE', '/12/2026-12-07'], ['POST', '/move', { day: '2026-12-07', from: 12, to: 21 }]]) no.push((await call(base, m, '/api/study/' + code + u, b, 'wrong-key-wrong-key-123')).status, (await call(base, m, '/api/study/' + code + u, b)).status);
      ok('study on: the wrong key or none opens, moves and deletes nothing', no.every((x) => x === 403) && (await call(base, 'GET', '/api/study/' + code, undefined, key)).body.rows.length === 3, no);
      server.study.flush();
      const text = fs.readFileSync(path.join(dir, 'study-' + code + '.json'), 'utf8');
      ok('study on: the file is the owner\'s alone, and the class totals\' file holds no number', (fs.statSync(path.join(dir, 'study-' + code + '.json')).mode & 0o77) === 0 && !/"num"/.test(fs.existsSync(cls.file) ? fs.readFileSync(cls.file, 'utf8') : '') && !/Elena|2x = 6/.test(text));
      ok('study on: the log holds no class code and no class number', !JSON.stringify(logs).includes(code) && logs.some((l) => l.path === '/api/study/:code') && !logs.some((l) => /\/12/.test(l.path)), logs.slice(-3));

      const mv = await call(base, 'POST', '/api/study/' + code + '/move', { day: '2026-12-07', from: 12, to: 21 }, key), after = (await call(base, 'GET', '/api/study/' + code, undefined, key)).body;
      ok('study on: one day\'s rows move to the right number', mv.body.moved === 7 && after.students.map((x) => x.num).join() === '3,21', mv.body);
      const g3 = [];
      for (const b of [{}, { day: 'x', from: 1, to: 2 }, { day: '2026-12-07', from: 1, to: 1 }, { day: '2026-12-07', from: 1, to: 41 }, { day: '2026-12-07', from: 1, to: 2, name: 'E' }]) g3.push((await call(base, 'POST', '/api/study/' + code + '/move', b, key)).status);
      ok('study on: a move that does not read is refused', g3.every((x) => x === 400), g3);
      ok('study on: one day of one student is deleted, and a day with nothing deletes nothing', (await call(base, 'DELETE', '/api/study/' + code + '/21/2026-12-06', undefined, key)).body.deleted === 0 && (await call(base, 'DELETE', '/api/study/' + code + '/21/2026-12-07', undefined, key)).body.deleted === 7);
      await call(base, 'POST', '/api/study/event', row(code));
      const del = await call(base, 'DELETE', '/api/study/' + code + '/12', undefined, key), disk = JSON.parse(fs.readFileSync(path.join(dir, 'study-' + code + '.json'), 'utf8'));
      ok('study on: one student is deleted from memory and from disk, and the others stay', del.body.deleted === 1 && disk.rows.concat(disk.checkins).every((r) => r.num === 3) && disk.rows.length === 1 && disk.checkins.length === 3, disk);
      ok('study on: numbers and days off the list are not addresses', (await call(base, 'DELETE', '/api/study/' + code + '/41', undefined, key)).status === 404 && (await call(base, 'DELETE', '/api/study/' + code + '/3/soon', undefined, key)).status === 404 && (await call(base, 'GET', '/api/study/' + code + '/3', undefined, key)).status === 405 && (await call(base, 'GET', '/api/study/a/b/c/d', undefined, key)).status === 404);
      let full = 0;
      for (let i = 0; i < ST.ROWS_A_DAY + 2; i++) if (server.study.record(row(code, { num: 30 })) === 'full') full++;
      ok('study on: one number adds only so many rows a day', full === 2, full);
      await call(base, 'DELETE', '/api/study/' + code + '/30', undefined, key);
      // names and typed work never reach the store: 300 messages with a strange field or value, and the file is read after
      let took = 0;
      const odd = ['Elena', '2x + 3 = 7', 'e@school.org', null, { a: 'Elena' }, ['Elena']];
      for (let i = 0; i < 300; i++) { const b = row(code), k = i % 2 ? ST.FIELDS[1 + (i % (ST.FIELDS.length - 1))] : 'f' + i; b[k] = odd[i % odd.length]; if (ST.validateStudy(b) === null) took++; }
      ok('study on: a fuzz of names and typed work is refused every time', took === 0, took);
    });
    // kept from one start of the server to the next, 30 days, then gone; gone with its class
    await withServer(opts, async (base, logs, server) => {
      const n = async () => (await call(base, 'GET', '/api/study/' + code, undefined, key)).body;
      ok('study on: the rows are there after a restart', (await n()).rows.length === 1);
      for (const day of [20, 29]) { t = Date.UTC(2026, 11, 7 + day, 15); await call(base, 'POST', '/api/class/event', { code, problem: 'lin-1', outcome: 'finished' }); }
      ok('study on: kept on the 30th day', (await n()).rows.length === 1);
      t = Date.UTC(2026, 11, 7 + 30, 15);
      const gone = await n();
      ok('study on: deleted after 30 days, the file too', gone.rows.length === 0 && gone.checkins.length === 0 && !files(dir).length, [gone, files(dir)]);
      await call(base, 'POST', '/api/study/event', row(code)); server.study.flush();
      ok('study on: "Delete all class data" takes the rows with it', files(dir).length === 1 && (await call(base, 'DELETE', '/api/class/' + code, undefined, key)).status === 200 && !files(dir).length);
      const again = (await call(base, 'POST', '/api/class')).body; code = again.code; key = again.key;
      await call(base, 'POST', '/api/study/event', row(code)); server.study.flush();
    });
    // a damaged file, and rows left behind when the switch is turned off: still deleted on time
    const f = path.join(dir, 'study-' + code + '.json'), kept = JSON.parse(fs.readFileSync(f, 'utf8'));
    kept.rows.push(Object.assign({}, kept.rows[0], { name: 'Elena' }), null, { day: 'x' }); fs.writeFileSync(f, JSON.stringify(kept));
    await withServer(opts, async (base, logs) => {
      const r = (await call(base, 'GET', '/api/study/' + code, undefined, key)).body;
      ok('study on: damaged rows are dropped and the rest is kept', r.rows.length === 1 && logs.some((l) => /damaged rows/.test(l.study || '')) && !/Elena/.test(fs.readFileSync(f, 'utf8')), r);
    });
    await withServer(Object.assign({}, opts, { classes: Object.assign({}, cls, { study: false }) }), async (base, logs, server) => {
      const r = await call(base, 'GET', '/api/study/' + code, undefined, key);
      ok('study turned off again: no address answers', r.status === 404 && r.body.error === 'not_found' && server.study === null);
    });
    t += 31 * 86400000;
    await withServer(Object.assign({}, opts, { classes: Object.assign({}, cls, { study: false }) }), async () => { ok('study turned off again: old rows are still deleted on time', !files(dir).length, files(dir)); });
    // the other choice: an end date
    const K = (x) => JSON.stringify(ST.readKeep(x, '2026-12-07'));
    ok('study: 30 days, or an end date at most 180 days ahead; anything else keeps it off', K('') === '{"days":30}' && K('30') === '{"days":30}' && K('2027-06-05') === '{"until":"2027-06-05"}' && K('2027-06-06') === 'null' && K('180') === 'null' && K('forever') === 'null' && K('2027-02-30') === 'null', [K('2027-06-05'), K('2027-06-06')]);
    t = Date.UTC(2026, 11, 7, 15);
    const end = tempClasses({ study: { keep: '2027-02-01', limit: { max: 3000, windowMs: 300000 } } });
    await withServer({ client: mockClient(), now: () => t, classes: end }, async (base) => {
      const c = (await call(base, 'POST', '/api/class')).body;
      await call(base, 'POST', '/api/study/event', row(c.code));
      for (let i = 0; i < 8; i++) { t = Date.UTC(2026, 11, 7 + i * 8, 15); await call(base, 'POST', '/api/class/event', { code: c.code, problem: 'lin-1', outcome: 'finished' }); }
      const on = (await call(base, 'GET', '/api/study/' + c.code, undefined, c.key)).body;
      t = Date.UTC(2027, 1, 2, 15); await call(base, 'POST', '/api/class/event', { code: c.code, problem: 'lin-1', outcome: 'finished' });
      const r = await call(base, 'POST', '/api/study/event', row(c.code)), join = await call(base, 'GET', '/api/class/' + c.code);
      ok('study: with an end date the rows stay until it, then all go and no more are taken', on.rows.length === 1 && r.status === 409 && !('study' in join.body) && (await call(base, 'GET', '/api/study/' + c.code, undefined, c.key)).body.rows.length === 0, [on.rows.length, r.status, join.body]);
    });
    await withServer({ client: mockClient(), classes: tempClasses({ study: { keep: 'forever', limit: { max: 9, windowMs: 1000 } } }) }, async (base, logs, server) => {
      ok('study: a length of keeping that does not read leaves it off, with a line in the log', server.study === null && logs.some((l) => /stays off/.test(l.study || '')) && (await call(base, 'GET', '/api/study/K7M2QX')).status === 404, logs);
    });
    await withServer({ client: mockClient(), classes: tempClasses({ study: { keep: '', limit: { max: 3, windowMs: 300000 } } }) }, async (base) => {
      const c = (await call(base, 'POST', '/api/class')).body, s = [];
      for (let i = 0; i < 4; i++) s.push((await call(base, 'POST', '/api/study/event', row(c.code))).status);
      ok('study: a limit of its own for one address and class', s.join() === '204,204,204,429', s);
    });
  }

  // ---------------------------------------------------------------- settings
  const s = settingsFromEnv({ ANTHROPIC_API_KEY: 'k', COACH_MODEL_QUICK: 'claude-opus-5-5', COACH_TIMEOUT_MS: '5000', COACH_RATE_LIMIT: '10' });
  ok('settings: models, timeouts and limits come from the environment', s.apiKey === 'k' && s.models.quick === 'claude-opus-5-5' && s.models.default === 'claude-sonnet-5-5' &&
    s.timeouts.quick === 5000 && s.timeouts.slow === 30000 && s.rateLimit.max === 10, s);
  const cs = settingsFromEnv({ CLASS_DATA_FILE: '/srv/classes.json', CLASS_MAX: '7', CLASS_CREATE_LIMIT: '2', CLASS_EVENT_LIMIT: '50' });
  ok('settings: class totals file, cap and limits come from the environment', cs.classes.file === '/srv/classes.json' && cs.classes.max === 7 &&
    cs.classes.createLimit.max === 2 && cs.classes.eventLimit.max === 50, cs.classes);
  ok('settings: CLASSES=off turns class totals off', settingsFromEnv({ CLASSES: 'off' }).classes === false);
  const d = settingsFromEnv({});
  ok('settings: class defaults are 500 classes, 5 new codes per hour, 600 messages per 5 minutes per address and class code (K25 §5: above a fast class), 1,500 per address, 120 dashboard loads, in server/.data/', d.classes.max === 500 &&
    d.classes.createLimit.max === 5 && d.classes.createLimit.windowMs === 3600000 && d.classes.eventLimit.max === 600 && d.classes.eventLimit.windowMs === 300000 &&
    d.classes.floodLimit.max === 1500 && d.classes.dashLimit.max === 120 &&
    d.classes.file.endsWith(path.join('server', '.data', 'classes.json')), d.classes);
  ok('settings: defaults are Haiku 4.5 / Sonnet 5.5, 10 s / 30 s, 30 requests per 5 minutes, localhost only', d.models.quick === 'claude-haiku-4-5' && d.models.default === 'claude-sonnet-5-5' &&
    d.timeouts.quick === 10000 && d.timeouts.slow === 30000 && d.rateLimit.max === 30 && d.rateLimit.windowMs === 300000 && d.host === '127.0.0.1' && d.apiKey === '', d);
  ok('settings: one address\'s coach requests stop at five classes\' worth, or at COACH_ADDRESS_LIMIT', d.rateLimit.addressMax === 150 && s.rateLimit.addressMax === 50 && settingsFromEnv({ COACH_ADDRESS_LIMIT: '400' }).rateLimit.addressMax === 400, [d.rateLimit, s.rateLimit]);

  tempDirs.forEach((d) => fs.rmSync(d, { recursive: true, force: true }));
  console.log(`AI coach server: ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.log('FAIL server: crashed ->', e && e.stack); process.exitCode = 1; });
