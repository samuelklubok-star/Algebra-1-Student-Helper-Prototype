/*
 * Tests for the AI coach server (server/index.js). The Anthropic API is mocked: no API key, no network.
 * Usage: node test/server.js
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');
const { createServer, settingsFromEnv, SYSTEM } = require('../server/index.js');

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

async function withServer(opts, fn) {
  const logs = [];
  const page = path.join(os.tmpdir(), 'stepcheck-test-page.html');
  fs.writeFileSync(page, '<!doctype html><title>Algebra Step Checker</title>');
  const server = createServer(Object.assign({ log: (l) => logs.push(l), page }, settingsFromEnv({}), opts));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  try { await fn(base, logs); } finally { await new Promise((r) => server.close(r)); }
}

const post = (base, body, raw) => fetch(base + '/api/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: raw !== undefined ? raw : JSON.stringify(body) })
  .then(async (r) => ({ status: r.status, body: await r.json().catch(() => null), headers: r.headers }));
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
  });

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
      ok('example: Opus 5.5 with fallbacks "default", its beta header and an effort', c.kind === 'beta' && c.params.model === 'claude-opus-5-5' && c.params.fallbacks === 'default' &&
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
    ok('missing prompt: 400', (await post(base, { task: 'hint' })).status === 400);
    ok('prompt too long: 413', (await post(base, { task: 'hint', prompt: 'x'.repeat(12001) })).status === 413);
    ok('body that is not JSON: 400', (await post(base, null, '{nope')).status === 400);
    ok('body over 8 MB: 413', (await post(base, null, '"' + 'a'.repeat(9 * 1024 * 1024) + '"')).status === 413);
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

  // ---------------------------------------------------------------- settings
  const s = settingsFromEnv({ ANTHROPIC_API_KEY: 'k', COACH_MODEL_QUICK: 'claude-opus-5-5', COACH_TIMEOUT_MS: '5000', COACH_RATE_LIMIT: '10' });
  ok('settings: models, timeouts and limits come from the environment', s.apiKey === 'k' && s.models.quick === 'claude-opus-5-5' && s.models.default === 'claude-opus-5-5' &&
    s.timeouts.quick === 5000 && s.timeouts.slow === 30000 && s.rateLimit.max === 10, s);
  const d = settingsFromEnv({});
  ok('settings: defaults are Haiku 4.5 / Opus 5.5, 10 s / 30 s, 30 requests per 5 minutes, localhost only', d.models.quick === 'claude-haiku-4-5' && d.models.default === 'claude-opus-5-5' &&
    d.timeouts.quick === 10000 && d.timeouts.slow === 30000 && d.rateLimit.max === 30 && d.rateLimit.windowMs === 300000 && d.host === '127.0.0.1' && d.apiKey === '', d);

  console.log(`AI coach server: ${pass}/${pass + fail}`);
  process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.log('FAIL server: crashed ->', e && e.stack); process.exitCode = 1; });
