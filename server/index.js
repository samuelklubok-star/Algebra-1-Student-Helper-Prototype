/*
 * Algebra Step Checker: AI coach server.
 *
 * Serves dist/standalone.html and exposes the AI coach at POST /api/coach, so a page served by this
 * server can use Claude without each student signing in. The API key stays here, in ANTHROPIC_API_KEY.
 *
 *   GET  /                    the page (dist/standalone.html; run npm run build first), gzipped for a browser that reads gzip
 *   GET  /api/coach/status    { ok, configured, school, limits, classes } so the page knows what is on
 *
 * School mode (SCHOOL_MODE=on): the page is sent with <meta name="stepcheck-school" content="on">, so the AI coach, the
 * photo reader and the teacher view are off in it, and POST /api/coach answers 403 { error: "school_mode" }.
 *   POST /api/coach           { task: "hint" | "example" | "transcribe" | "explain", prompt, image? }
 *                             -> { result: <the JSON object the prompt asked for> } or { error: code }
 *
 * Class totals for the teacher dashboard (server/classes.js; turn off with CLASSES=off):
 *   GET    /teacher                  the Teacher app (dist/teacher.html): sign in with a class code and its teacher key, or
 *                                    make a class; see the totals. /teacher/ and /teachers answer 302 to /teacher.
 *   POST   /api/class                -> { code, key, retentionDays }: a new class code and its dashboard key
 *   GET    /api/class/:code          200 if the class exists, 404 if not (the student page checks a code)
 *   POST   /api/class/event          { code, problem, outcome, was?, mistakes?, path? } from a student's page
 *   GET    /api/class/:code/totals   the dashboard's sums (header Authorization: Bearer <key>)
 *   DELETE /api/class/:code          delete the class and all its totals (same header)
 *
 * Privacy: nothing a student writes or uploads is stored or logged. Each request logs only its path
 * (with any class code replaced by :code, a path it doesn't know by "(unknown)"), task, model, status and duration. Client IP addresses are held
 * in memory for the rate limits and dropped when their window ends. A coach request from a page in a class carries the class
 * code in a header (x-class-code), read for the limit alone: never logged, never sent on. Class totals are counts only; see
 * docs/privacy/privacy-review.md.
 *
 * The math engine still decides right and wrong, and the page still runs every hint through
 * leakCheck() and every example through verifyExample(); this server only carries the words.
 *
 * Usage: ANTHROPIC_API_KEY=... node server/index.js   (see README.md, "AI coach server"), or put ANTHROPIC_API_KEY in
 * a .env file at the repo root (git-ignored). The file is read with dotenv into this process's settings only: it
 * never changes process.env, and the key is never printed or logged. A variable set in the shell wins over .env.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const Anthropic = require('@anthropic-ai/sdk');
const dotenv = require('dotenv');
const { createClassStore, validateEvent, RETENTION_DAYS } = require('./classes.js');

const PAGE = path.join(__dirname, '..', 'dist', 'standalone.html');
const TEACHER_PAGE = path.join(__dirname, '..', 'dist', 'teacher.html');
// trial step 1: the files the pages load from this server, not from Google Fonts or the jsDelivr CDN (build.js writes them)
const SELF_DIR = path.join(__dirname, '..', 'dist', 'school');
const SELF_HOST = require('../scripts/self-host.js');
const CLASS_FILE = path.join(__dirname, '.data', 'classes.json');
const MAX_EVENT_BYTES = 2048;
const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;           // per image, after base64 decoding
const MAX_BODY_BYTES = 8 * 1024 * 1024;            // a 5 MB image is about 6.7 MB as base64
const MAX_PROMPT_CHARS = 12000;

const SYSTEM = 'You are the AI coach inside an Algebra 1 study app for high school students. ' +
  'The app\'s math checker decides what is right and wrong; you only write the words, or read the photo, that the request asks for. ' +
  'Follow the request\'s rules exactly and reply with only the JSON object it asks for, with no other text. ' +
  'If a request is not about studying algebra, reply with {"error": "off-topic"}.';

// Which model and how long each kind of request may take. Hints and explanations use the quick model
// and a short timeout; worked examples and photo reading use the default model and more time.
const TASKS = {
  hint: { tier: 'quick', maxTokens: 1024, timeout: 'quick' },
  explain: { tier: 'quick', maxTokens: 1024, timeout: 'quick' },
  example: { tier: 'default', maxTokens: 8000, timeout: 'slow', effort: 'medium' },
  transcribe: { tier: 'default', maxTokens: 4000, timeout: 'slow', effort: 'low', image: true }
};

function settingsFromEnv(env) {
  const num = (v, d) => (v !== undefined && v !== '' && isFinite(Number(v)) ? Number(v) : d);
  return {
    apiKey: env.ANTHROPIC_API_KEY || '',
    port: num(env.PORT, 3000),
    host: env.HOST || '127.0.0.1',
    models: { quick: env.COACH_MODEL_QUICK || 'claude-haiku-4-5', default: env.COACH_MODEL_DEFAULT || 'claude-sonnet-5-5' },
    timeouts: { quick: num(env.COACH_TIMEOUT_MS, 10000), slow: num(env.COACH_SLOW_TIMEOUT_MS, 30000) },
    // Step Q10: max counts one address and one class code together (one school address no longer shares one budget between
    // its classes); a page in no class counts by its address alone. addressMax is all of one address's coach requests,
    // whatever class codes they name, so making more classes never lifts the cost without end.
    rateLimit: { max: num(env.COACH_RATE_LIMIT, 30), windowMs: num(env.COACH_RATE_WINDOW_MS, 5 * 60 * 1000), addressMax: num(env.COACH_ADDRESS_LIMIT, 5 * num(env.COACH_RATE_LIMIT, 30)) },
    trustProxy: env.COACH_TRUST_PROXY === '1',
    // School mode (build step 4): SCHOOL_MODE=on (or 1) turns off the AI coach, the photo reader and the teacher view
    school: /^(on|1|true)$/i.test(String(env.SCHOOL_MODE || '').trim()),
    // Class totals: on unless CLASSES=off. Totals are always deleted after RETENTION_DAYS (30) days.
    // Classroom-ready version 1 (K25, K26): eventLimit counts one address and one class code together (two classes on one
    // school address no longer share a budget); floodLimit is the outer per-address guard; dashLimit is the dashboard's
    // own budget per address and code (its refresh never uses up the students'); tz is the school's day for Today and
    // Yesterday; slips (CLASS_SLIPS=off turns it off) keeps each problem's slip counts and slipMin hides a problem's top
    // slip under that many tries in a period.
    classes: env.CLASSES === 'off' ? false : {
      file: env.CLASS_DATA_FILE || CLASS_FILE,
      max: num(env.CLASS_MAX, 500),
      createLimit: { max: num(env.CLASS_CREATE_LIMIT, 5), windowMs: 60 * 60 * 1000 },
      eventLimit: { max: num(env.CLASS_EVENT_LIMIT, 600), windowMs: 5 * 60 * 1000 },   // K25 §5: above a fast class (~453)
      floodLimit: { max: num(env.CLASS_FLOOD_LIMIT, 1500), windowMs: 5 * 60 * 1000 },
      dashLimit: { max: num(env.CLASS_DASH_LIMIT, 120), windowMs: 5 * 60 * 1000 },
      tz: env.CLASS_TZ !== undefined ? env.CLASS_TZ : 'America/New_York',
      slips: env.CLASS_SLIPS !== 'off',
      slipMin: num(env.CLASS_SLIP_MIN, 3)
    }
  };
}

// Models that take the server-side refusal fallback and an effort setting (the Haiku 4.5 quick model takes neither).
function supportsFallback(model) { return /^claude-(opus-5|sonnet-5-5|fable-5-1)/.test(model); }

// Pull the JSON object out of the model's text (it may arrive wrapped in a code fence).
function parseJsonReply(text) {
  const t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try {
    const v = JSON.parse(t.slice(a, b + 1));
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch (e) { return null; }
}

// The task's settings, or null: only the tasks named in TASKS, never a key every object has ("constructor", "toString").
function taskSpec(task) {
  return typeof task === 'string' && Object.prototype.hasOwnProperty.call(TASKS, task) ? TASKS[task] : null;
}

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'bad_request';
  const spec = taskSpec(body.task);
  if (!spec) return 'unknown_task';
  if (typeof body.prompt !== 'string' || !body.prompt.trim()) return 'bad_request';
  if (body.prompt.length > MAX_PROMPT_CHARS) return 'prompt_too_long';
  if (body.image != null) {
    const im = body.image;
    if (!spec.image) return 'bad_request';
    if (!im || MEDIA_TYPES.indexOf(im.mediaType) < 0 || typeof im.data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(im.data)) return 'image_rejected';
    if (Math.floor(im.data.length * 3 / 4) > MAX_IMAGE_BYTES) return 'image_rejected';
  }
  return null;
}

// Fixed-window limit per client address. Entries are removed once their window has passed.
function makeRateLimiter(max, windowMs, now) {
  const seen = new Map();
  return function allow(key) {
    const t = now();
    for (const [k, v] of seen) if (t - v.start >= windowMs) seen.delete(k);
    const v = seen.get(key);
    if (!v) { seen.set(key, { start: t, count: 1 }); return true; }
    if (v.count >= max) return false;
    v.count++;
    return true;
  };
}

function sendEmpty(res, status) {
  res.writeHead(status, { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end();
}

function send(res, status, obj, extra) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-length': Buffer.byteLength(body)
  }, extra || {}));
  res.end(body);
}

// Read the body up to limit bytes. Past the limit, keep reading (up to twice the limit) but drop the
// data, so the client still gets a 413 answer instead of a dropped connection.
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0, over = false;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 2 * limit) { req.destroy(); return; }   // far too big: stop reading altogether
      if (over) return;
      if (size > limit) { over = true; chunks.length = 0; return; }
      chunks.push(c);
    });
    req.on('end', () => (over ? reject(Object.assign(new Error('too large'), { code: 'too_large' })) : resolve(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}

// Map an SDK error (or our own timeout) to the error codes the page already understands.
function errorCode(e, timedOut, hadImage) {
  if (timedOut) return [504, 'timeout'];
  if (e instanceof Anthropic.RateLimitError) return [429, 'rate_limited'];
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return [503, 'coach_unavailable'];
  if (e instanceof Anthropic.BadRequestError) return hadImage ? [400, 'image_rejected'] : [502, 'upstream_error'];
  if (e instanceof Anthropic.APIConnectionTimeoutError) return [504, 'timeout'];
  if (e instanceof Anthropic.APIError) return [502, 'upstream_error'];
  return [500, 'server_error'];
}

/*
 * createServer(options) returns an http.Server (not yet listening).
 * options: everything settingsFromEnv() returns, plus
 *   client  an Anthropic client, or anything with messages.create / beta.messages.create (tests pass a mock)
 *   log     function (line) for one log object per request (default: JSON to stdout)
 *   now     clock in ms (tests pass a fake one)
 *   page    path of the page to serve
 *   teacherPage  path of the teacher page
 * The returned server has .classes (the class store, or null) so tests can flush it.
 */
function createServer(options) {
  const o = Object.assign(settingsFromEnv({}), options || {});
  const client = o.client !== undefined ? o.client : (o.apiKey ? new Anthropic({ apiKey: o.apiKey, maxRetries: 1 }) : null);
  const log = o.log || ((line) => console.log(JSON.stringify(line)));
  const now = o.now || Date.now;
  const allow = makeRateLimiter(o.rateLimit.max, o.rateLimit.windowMs, now);
  const allowAddress = makeRateLimiter(o.rateLimit.addressMax || 5 * o.rateLimit.max, o.rateLimit.windowMs, now);
  const page = o.page || PAGE;
  const teacherPage = o.teacherPage || TEACHER_PAGE;
  const classes = o.classes ? createClassStore({ file: o.classes.file, now, log, max: o.classes.max, tz: o.classes.tz, slips: o.classes.slips, slipMin: o.classes.slipMin }) : null;
  const allowCreate = classes && makeRateLimiter(o.classes.createLimit.max, o.classes.createLimit.windowMs, now);
  const allowClass = classes && makeRateLimiter(o.classes.eventLimit.max, o.classes.eventLimit.windowMs, now);
  // K25: the outer per-address flood guard and the dashboard's own budget (defaults when a caller's settings predate them)
  const flood = classes && (o.classes.floodLimit || { max: Math.max(1500, o.classes.eventLimit.max * 5), windowMs: o.classes.eventLimit.windowMs });
  const dash = classes && (o.classes.dashLimit || { max: 120, windowMs: 5 * 60 * 1000 });
  const allowFlood = classes && makeRateLimiter(flood.max, flood.windowMs, now);
  const allowDash = classes && makeRateLimiter(dash.max, dash.windowMs, now);
  // Behind a proxy (COACH_TRUST_PROXY=1) the client's address is the LAST X-Forwarded-For entry: the one our proxy set or
  // appended. Entries before it come from the client and can be anything, so they never pick a rate-limit window.
  const clientIp = (req) => (o.trustProxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || 'unknown';
  // whose budget a coach request comes out of (step Q10): the address and the class together, and only for a class that
  // exists here, so a made-up code buys nothing; else the address alone
  const coachKey = (req, ip) => {
    const code = String(req.headers['x-class-code'] || '').toUpperCase();
    return classes && /^[0-9A-Z]{6}$/.test(code) && classes.exists(code) ? ip + '|' + code : ip;
  };
  // school mode (SCHOOL_MODE=on, build step 4): the page is sent with the school meta line, the coach answers nothing
  const schoolPage = (html) => Buffer.from(schoolHtml(html.toString('utf8')), 'utf8');
  // class totals on (step Q8): the page's head says so, so "Join a class" is in its header from the start
  const classesPage = (html) => { const text = html.toString('utf8'); return /<head[\s>]/i.test(text) ? Buffer.from(metaHtml(text, 'stepcheck-classes'), 'utf8') : html; };
  // No third party (trial step 1): each page is sent with its fonts and math.js from this server (/fonts/, /math.js,
  // read from dist/school/), so no outside host sees a student's address and a web filter can't block half the page.
  // o.selfHost false sends the page as built. With dist/school/fonts.css missing (no build yet) the page goes as built.
  const selfDir = o.selfDir || SELF_DIR;
  let selfCss = null;
  const selfHosted = (html) => {
    if (o.selfHost === false) return html;
    if (selfCss === null) { try { selfCss = fs.readFileSync(path.join(selfDir, 'fonts.css'), 'utf8'); } catch (e) { selfCss = ''; } }
    return selfCss ? Buffer.from(SELF_HOST.served(html.toString('utf8'), selfCss), 'utf8') : html;
  };
  // the files themselves: math.js and the font files by their exact names, kept by the browser for a day (a week for a
  // font: its name holds its weight and subset); never a path outside dist/school/
  function serveAsset(req, res, url, done) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { send(res, 405, { error: 'method_not_allowed' }); done(405); return; }
    const font = /^\/fonts\/([a-z0-9-]+\.woff2)$/.exec(url);
    const file = url === '/math.js' ? path.join(selfDir, 'math.js') : font ? path.join(selfDir, 'fonts', font[1]) : null;
    if (!file) { send(res, 404, { error: 'not_found' }); done(404, null, null, true); return; }
    fs.readFile(file, (err, body) => {
      if (err) { send(res, 404, { error: 'not_found' }); done(404); return; }
      const type = font ? 'font/woff2' : 'text/javascript; charset=utf-8';
      const head = { 'content-type': type, 'cache-control': 'public, max-age=' + (font ? 604800 : 86400), 'x-content-type-options': 'nosniff' };
      if (font || !readsGzip(req.headers['accept-encoding'])) { res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : body); done(200); return; }
      const kept = zipped.get(file);
      const sendGz = (gz) => { res.writeHead(200, Object.assign(head, { 'content-encoding': 'gzip', vary: 'accept-encoding' })); res.end(req.method === 'HEAD' ? undefined : gz); done(200); };
      if (kept && kept.raw.equals(body)) { sendGz(kept.gz); return; }
      zlib.gzip(body, (e, gz) => { if (e) { res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : body); done(200); return; } zipped.set(file, { raw: body, gz }); sendGz(gz); });
    });
  }
  const bearer = (req) => { const m = /^Bearer\s+(\S+)$/i.exec(String(req.headers.authorization || '')); return m ? m[1] : ''; };

  // A page is sent gzipped (Node's own zlib) to a browser that says it reads gzip: about a third of the bytes, which is
  // most of the wait on a slow phone connection (docs/page-size.md). The gzipped copy is kept while the file stays the same.
  const zipped = new Map();
  // Does the client take gzip? Each part of Accept-Encoding is read with its weight: "gzip;q=0" names gzip to refuse it.
  const readsGzip = (h) => String(h || '').split(',').some((p) => {
    const m = /^\s*(?:x-)?gzip\s*(?:;\s*q\s*=\s*([\d.]+))?\s*$/i.exec(p);
    return !!m && (m[1] === undefined || parseFloat(m[1]) > 0);
  });
  function servePage(req, res, file, headers, done, change) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { send(res, 405, { error: 'method_not_allowed' }); done(405); return; }
    fs.readFile(file, (err, html) => {
      if (err) { send(res, 500, { error: 'page_missing', hint: 'Run npm run build first.' }); done(500); return; }
      if (change) html = change(html);
      // trial step 7: an ETag (a hash of the page as sent), so a phone that has the page already asks "has it changed?"
      // and gets a 304 with no body, not 1.1 MB again; "no-cache" still makes it ask every time
      const etag = '"' + require('crypto').createHash('sha256').update(html).digest('base64url').slice(0, 27) + '"';
      if (String(req.headers['if-none-match'] || '').split(/\s*,\s*/).indexOf(etag) >= 0) {
        res.writeHead(304, Object.assign({ etag, 'cache-control': 'no-cache', vary: 'accept-encoding' }, headers)); res.end(); done(304); return;
      }
      const head = Object.assign({ 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', vary: 'accept-encoding', etag }, headers);
      const end = (body, extra) => { res.writeHead(200, Object.assign(head, extra)); res.end(req.method === 'HEAD' ? undefined : body); done(200); };
      if (!readsGzip(req.headers['accept-encoding'])) { end(html); return; }
      const kept = zipped.get(file);
      if (kept && kept.raw.equals(html)) { end(kept.gz, { 'content-encoding': 'gzip' }); return; }
      zlib.gzip(html, (e, gz) => {
        if (e) { end(html); return; }
        zipped.set(file, { raw: html, gz });
        end(gz, { 'content-encoding': 'gzip' });
      });
    });
  }

  // The class routes. Errors use the same { error: code } shape as the coach.
  async function classRoute(req, res, url, done) {
    const m = /^\/api\/class(?:\/([^/]+))?(\/totals)?$/.exec(url);
    if (!m) { send(res, 404, { error: 'not_found' }); done(404, null, null, true); return; }
    const ip = clientIp(req);
    if (!m[1]) {                                             // POST /api/class: a new class
      if (req.method !== 'POST') { send(res, 405, { error: 'method_not_allowed' }); done(405); return; }
      if (!allowCreate(ip)) { send(res, 429, { error: 'rate_limited' }, { 'retry-after': String(Math.ceil(o.classes.createLimit.windowMs / 1000)) }); done(429); return; }
      const made = classes.create();
      if (made.error) { send(res, 503, { error: made.error }); done(503); return; }
      send(res, 201, made); done(201); return;
    }
    const limited = (lim) => { send(res, 429, { error: 'rate_limited' }, { 'retry-after': String(Math.ceil(lim.windowMs / 1000)) }); done(429); };
    if (!allowFlood(ip)) { limited(flood); return; }
    if (m[1] === 'event' && !m[2]) {                         // POST /api/class/event: one finished or unfinished problem
      if (req.method !== 'POST') { send(res, 405, { error: 'method_not_allowed' }); done(405); return; }
      let body;
      try { body = JSON.parse(await readBody(req, MAX_EVENT_BYTES)); } catch (e) {
        const big = e && e.code === 'too_large';
        send(res, big ? 413 : 400, { error: big ? 'too_large' : 'bad_request' }); done(big ? 413 : 400); return;
      }
      const bad = validateEvent(body);
      if (bad) { send(res, bad === 'unknown_class' ? 404 : 400, { error: bad }); done(bad === 'unknown_class' ? 404 : 400); return; }
      // K25: counted per address AND class code, and only for a class that exists (junk codes never fill the limiter)
      if (!classes.exists(body.code)) { send(res, 404, { error: 'unknown_class' }); done(404); return; }
      if (!allowClass(ip + '|' + String(body.code).toUpperCase())) { limited(o.classes.eventLimit); return; }
      if (!classes.record(body)) { send(res, 404, { error: 'unknown_class' }); done(404); return; }
      sendEmpty(res, 204); done(204); return;
    }
    if (m[2]) {                                              // GET /api/class/:code/totals
      if (req.method !== 'GET') { send(res, 405, { error: 'method_not_allowed' }); done(405); return; }
      if (!allowDash(ip + '|' + String(m[1]).toUpperCase())) { limited(dash); return; }   // K25: the dashboard's own budget
      const out = classes.totals(m[1], bearer(req));
      const status = out.error ? (out.error === 'forbidden' ? 403 : 404) : 200;
      send(res, status, out); done(status); return;
    }
    if (!allowClass(ip)) { limited(o.classes.eventLimit); return; }   // a code check or a delete: the per-address budget, as before
    if (req.method === 'GET') {                              // GET /api/class/:code: does this class exist?
      const found = classes.exists(m[1]);
      send(res, found ? 200 : 404, found ? { ok: true, retentionDays: RETENTION_DAYS } : { error: 'unknown_class' }); done(found ? 200 : 404); return;
    }
    if (req.method === 'DELETE') {                           // DELETE /api/class/:code: the teacher's delete-all button
      const out = classes.remove(m[1], bearer(req));
      const status = out.error ? (out.error === 'forbidden' ? 403 : 404) : 200;
      send(res, status, out); done(status); return;
    }
    send(res, 405, { error: 'method_not_allowed' }); done(405);
  }

  async function coach(body) {
    const spec = taskSpec(body.task);
    const model = o.models[spec.tier];
    const content = [];
    if (body.image) content.push({ type: 'image', source: { type: 'base64', media_type: body.image.mediaType, data: body.image.data } });
    content.push({ type: 'text', text: body.prompt });
    const params = { model, max_tokens: spec.maxTokens, system: SYSTEM, messages: [{ role: 'user', content }] };
    const ctl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, o.timeouts[spec.timeout]);
    try {
      let msg;
      if (supportsFallback(model)) {
        // On a safety decline the API re-runs the request on Anthropic's recommended fallback model.
        msg = await client.beta.messages.create(Object.assign(params, {
          betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: spec.effort || 'low' }
        }), { signal: ctl.signal, timeout: o.timeouts[spec.timeout] });
      } else {
        msg = await client.messages.create(params, { signal: ctl.signal, timeout: o.timeouts[spec.timeout] });
      }
      if (!msg || msg.stop_reason === 'refusal') return { status: 422, body: { error: 'refused' }, model };
      const text = (msg.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
      const result = parseJsonReply(text);
      if (!result) return { status: 502, body: { error: msg.stop_reason === 'max_tokens' ? 'empty_completion' : 'invalid_json' }, model };
      if (result.error === 'off-topic') return { status: 422, body: { error: 'refused' }, model };
      return { status: 200, body: { result }, model };
    } catch (e) {
      const [status, code] = errorCode(e, timedOut, !!body.image);
      return { status, body: { error: code }, model };
    } finally {
      clearTimeout(timer);
    }
  }

  const server = http.createServer(async (req, res) => {
    const start = now();
    const url = (req.url || '/').split('?')[0];
    // Log the route, not the class code in it: the log should not become a record of a class's activity.
    const logPath = /^\/api\/class\/(?!event$)[^/]+/.test(url) ? url.replace(/^\/api\/class\/[^/]+/, '/api/class/:code') : url;
    // Every answer gets one line. A path the server doesn't know is logged as "(unknown)", never as the client typed it.
    const done = (status, task, model, unknown) => log({ time: new Date(start).toISOString(), path: unknown ? '(unknown)' : logPath, task: task || null, model: model || null, status, ms: now() - start });

    // Anything thrown in a route is one 500 and the usual log line (route and status, never the error's message,
    // which could hold a student's words); an unhandled rejection here would end the server for every student.
    try {
      await route(req, res, url, done);
    } catch (e) {
      if (!res.headersSent) send(res, 500, { error: 'server_error' });
      else res.destroy();
      done(500);
    }
  });

  async function route(req, res, url, done) {
    // A browser says where a request comes from (Sec-Fetch-Site). A POST or DELETE that another site's page sends
    // through a visitor's browser is refused: it would spend the coach's quota or change a class's totals. The page's
    // own requests say same-origin; a request with no such header (curl, an older browser) goes on as before.
    // Only the status is logged, never the other site's address.
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const site = String(req.headers['sec-fetch-site'] || '').toLowerCase();
      if (site === 'cross-site' || site === 'same-site') { send(res, 403, { error: 'forbidden' }); done(403); return; }
    }
    if (url === '/' || url === '/index.html') { servePage(req, res, page, {}, done, (html) => { const out = selfHosted(html), sent = o.school ? schoolPage(out) : out; return classes ? classesPage(sent) : sent; }); return; }
    if (url === '/math.js' || url.indexOf('/fonts/') === 0) { serveAsset(req, res, url, done); return; }
    if (url === '/teacher' && classes) {
      // frame-ancestors keeps other sites from framing the delete button
      servePage(req, res, teacherPage, { 'content-security-policy': "frame-ancestors 'none'", 'x-frame-options': 'DENY' }, done, selfHosted);
      return;
    }
    // The Teacher app's other addresses (December 2026): /teacher/ and the friendly /teachers go to /teacher. The query
    // is left behind (the app reads none); a browser keeps the # part (a private link's code and key) on its own, and
    // the server never sees it.
    if ((url === '/teacher/' || url === '/teachers' || url === '/teachers/') && classes) {
      if (req.method !== 'GET' && req.method !== 'HEAD') { send(res, 405, { error: 'method_not_allowed' }); done(405); return; }
      res.writeHead(302, { location: '/teacher', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-length': '0' });
      res.end();
      done(302);
      return;
    }

    if (url === '/api/coach/status') {
      if (req.method !== 'GET') { send(res, 405, { error: 'method_not_allowed' }); done(405); return; }
      send(res, 200, { ok: true, configured: !!client && !o.school, school: !!o.school, limits: { images: { mediaTypes: MEDIA_TYPES, maxBytes: MAX_IMAGE_BYTES } }, classes: classes ? { retentionDays: RETENTION_DAYS } : false });
      done(200); return;
    }

    if (url === '/api/class' || url.indexOf('/api/class/') === 0) {
      if (!classes) { send(res, 404, { error: 'not_found' }); done(404); return; }
      await classRoute(req, res, url, done);
      return;
    }

    if (url !== '/api/coach') { send(res, 404, { error: 'not_found' }); done(404, null, null, true); return; }
    if (req.method !== 'POST') { send(res, 405, { error: 'method_not_allowed' }); done(405); return; }
    if (o.school) { send(res, 403, { error: 'school_mode' }); done(403); return; }   // school mode: the coach is off for everyone
    if (!client) { send(res, 503, { error: 'not_configured' }); done(503); return; }

    const ip = clientIp(req);
    if (!allow(coachKey(req, ip)) || !allowAddress(ip)) { send(res, 429, { error: 'rate_limited' }, { 'retry-after': String(Math.ceil(o.rateLimit.windowMs / 1000)) }); done(429); return; }

    let body;
    try { body = JSON.parse(await readBody(req, MAX_BODY_BYTES)); } catch (e) {
      const big = e && e.code === 'too_large';
      send(res, big ? 413 : 400, { error: big ? 'too_large' : 'bad_request' }); done(big ? 413 : 400); return;
    }
    const bad = validate(body);
    if (bad) { const status = bad === 'prompt_too_long' ? 413 : 400; send(res, status, { error: bad }); done(status, body && taskSpec(body.task) ? body.task : null); return; }

    const out = await coach(body);
    send(res, out.status, out.body);
    done(out.status, body.task, out.model);
  }
  server.classes = classes;
  server.on('close', () => { if (classes) classes.close(); });
  return server;
}

// School mode (build step 4): the page's head carries <meta name="stepcheck-school" content="on">, which the page reads
// once as it starts (src/app.js SCHOOL). Added right after <head> (or at the start when there is none); a page that has
// it already is left as it is.
const SCHOOL_META = '<meta name="stepcheck-school" content="on">';
function schoolHtml(html) { return metaHtml(html, 'stepcheck-school'); }
// The same for class totals (step Q8): <meta name="stepcheck-classes" content="on">, so "Join a class" is in the page's
// header from the start and moves nothing when the status answer comes (src/app.js initClasses).
function metaHtml(html, name) {
  if (new RegExp('<meta\\s+name="' + name + '"', 'i').test(html)) return html;
  const line = '<meta name="' + name + '" content="on">', m = /<head[^>]*>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + line + html.slice(m.index + m[0].length) : line + html;
}

// The repo root's .env as plain values ({} when there is none): parsed, not loaded, so nothing global changes.
function envFile(file) {
  try { return dotenv.parse(fs.readFileSync(file)); } catch (e) { return {}; }
}

if (require.main === module) {
  const s = settingsFromEnv(Object.assign({}, envFile(path.join(__dirname, '..', '.env')), process.env));
  if (!fs.existsSync(PAGE)) console.warn('dist/standalone.html is missing. Run npm run build first.');
  if (!s.apiKey) console.warn('ANTHROPIC_API_KEY is not set: the page will work with built-in hints only.');
  const server = createServer(s).listen(s.port, s.host, () => {
    console.log(`Algebra Step Checker on http://${s.host}:${s.port} (AI coach ${s.apiKey ? 'on' : 'off'}; models ${s.models.quick} / ${s.models.default})`);
    console.log(s.classes ? `Class totals on: Teacher app http://${s.host}:${s.port}/teacher, data in ${s.classes.file} (deleted after ${RETENTION_DAYS} days)` : 'Class totals off (CLASSES=off)');
    // K24: a loopback address is only this computer; students can't open it
    if (/^(127\.|localhost$|::1$|0\.0\.0\.0$)/.test(String(s.host))) console.log('Note: students on other devices can\'t open this address. To use it with a class, set HOST and serve it over HTTPS (README, Settings).');
  });
  // Write any pending counts before the process stops.
  const stop = () => { if (server.classes) server.classes.close(); process.exit(0); };
  // The last net: a rejection nothing caught is one line in the log, never the end of the server (no stack, no message:
  // they could hold a student's words).
  process.on('unhandledRejection', (e) => console.error('unhandled error: ' + ((e && e.name) || 'unknown') + ' (the server keeps running)'));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

// envFile, parseJsonReply and TASKS are exported for tests to reach; nothing reads them today.
module.exports = { createServer, settingsFromEnv, envFile, parseJsonReply, validate, TASKS, SYSTEM, schoolHtml, SCHOOL_META };
