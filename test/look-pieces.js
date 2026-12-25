/*
 * Checks the friendly look's small pieces in Node: the line icons (src/look-icons.js), the decorative pictures
 * (src/look-art.js), the soft sounds (src/sound.js) and the look's config (src/look-config.js: the celebrations'
 * durations are the --dur-solve / --dur-skill tokens of src/style.css and within their limits; the page's sound cues
 * stay within the cue limits).
 * Usage: node test/look-pieces.js
 *
 *  - every icon and picture builds as plain data and through draw() with a stand-in DOM (createElementNS only, no
 *    innerHTML); every <svg> is aria-hidden and never takes focus; no picture holds a digit or a text node;
 *  - the code: no hex color in any of the three files, plain ES5, no DOM, storage, network, clock or console;
 *  - sound with a fake AudioContext: nothing before unlock(), plays after, blocked by mute, the class switch, the
 *    page's gate, Read aloud speaking and a hidden page; no cue for a mistake ever plays; each cue stays under its
 *    length limit; the gain never goes over the volume; quick attack and a release to near zero; a missing or failing
 *    AudioContext never throws.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const I = require('../src/look-icons.js');
const A = require('../src/look-art.js');
const SND = require('../src/sound.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }

// ------------------------------------------------------------------ a stand-in DOM
const SVG_NS = 'http://www.w3.org/2000/svg';
function fakeDoc() {
  function Elem(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.text = null; }
  Elem.prototype.setAttribute = function (k, v) { if (typeof v !== 'string') throw new Error('attribute ' + k + ' is not a string'); this.attrs[k] = v; };
  Elem.prototype.getAttribute = function (k) { return k in this.attrs ? this.attrs[k] : null; };
  Elem.prototype.appendChild = function (c) { this.children.push(c); return c; };
  Object.defineProperty(Elem.prototype, 'textContent', { get() { return this.text; }, set(v) { this.text = String(v); } });
  Object.defineProperty(Elem.prototype, 'innerHTML', { get() { return ''; }, set() { throw new Error('innerHTML used'); } });
  return {
    createElementNS(ns, tag) { if (ns !== SVG_NS) throw new Error('not SVG: ' + ns); return new Elem(tag); },
    createElement() { throw new Error('createElement used'); },
    createTextNode() { throw new Error('createTextNode used'); }
  };
}
function walk(e, fn) { fn(e); e.children.forEach((c) => walk(c, fn)); }
function attrsHex(e) { let bad = false; walk(e, (n) => { Object.keys(n.attrs).forEach((k) => { if (/#[0-9a-f]{3,8}\b/i.test(n.attrs[k])) bad = true; }); }); return bad; }

// ------------------------------------------------------------------ 1. icons
const WANT_ICONS = ['check', 'look', 'pending', 'speaker-on', 'speaker-off', 'settings', 'read-aloud', 'stop', 'close', 'hint',
  'example', 'next', 'tree', 'practice', 'toolbox', 'star', 'sparkle', 'info', 'lock', 'unlock', 'rocket', 'map', 'back', 'plus', 'minus'];
const iconNames = I.names();
WANT_ICONS.forEach((n) => ok(iconNames.indexOf(n) >= 0, 'icon ' + n + ' exists'));
ok(new Set(iconNames).size === iconNames.length, 'icon names are unique');
iconNames.forEach((n) => {
  const d = I.svg(n);
  ok(d && d.viewBox === '0 0 24 24' && Array.isArray(d.paths) && d.paths.length > 0, n + ': data with a 24 by 24 view box and paths');
  if (!d) return;
  d.paths.forEach((p, i) => {
    ok(typeof p.d === 'string' && /^M/.test(p.d) && !/NaN|undefined/.test(p.d), n + ' path ' + i + ' is a plain path');
    ok(p.fill === undefined || p.fill === 'currentColor', n + ' path ' + i + ': no fill but currentColor');
  });
  d.paths[0].d = 'changed';
  ok(I.svg(n).paths[0].d !== 'changed', n + ': svg() gives a fresh copy');
  const el = I.draw(n, fakeDoc());
  ok(el && el.tagName === 'svg', n + ': draw() gives an <svg>');
  if (!el) return;
  ok(el.attrs['aria-hidden'] === 'true' && el.attrs.focusable === 'false', n + ': aria-hidden and not focusable');
  ok(el.attrs.class === 'icon icon--' + n, n + ': class icon icon--' + n);
  ok(el.attrs.width === '1.25em' && el.attrs.height === '1.25em', n + ': 1.25em by default');
  ok(el.attrs.stroke === 'currentColor' && el.attrs['stroke-width'] === '2' && el.attrs['stroke-linecap'] === 'round' &&
    el.attrs['stroke-linejoin'] === 'round' && el.attrs.fill === 'none', n + ': currentColor, width 2, round caps and joins, no fill');
  ok(el.children.length === I.svg(n).paths.length && el.children.every((c) => c.tagName === 'path' && c.children.length === 0 && c.text === null),
    n + ': one <path> per path, no text');
  ok(!attrsHex(el), n + ': no hex color');
  const big = I.draw(n, fakeDoc(), { size: '2rem', className: 'big' });
  ok(big.attrs.width === '2rem' && big.attrs.class === 'icon icon--' + n + ' big', n + ': opts.size and opts.className');
});
ok(I.svg('nope') === null && I.draw('nope', fakeDoc()) === null && I.draw('check', null) === null, 'unknown icon or no document: null');
ok(I.svg('toString') === null && I.svg('__proto__') === null, 'no inherited names');
ok(new Set(iconNames.map((n) => JSON.stringify(I.svg(n).paths))).size === iconNames.length, 'no two icons are the same drawing');
// icons by role ("Trail", step R2): every role names a real icon; "look again" is not the tick and no search glass
// without its dot; the read-aloud and the sheet's own actions each have one
const roleNames = I.roles();
ok(roleNames.length >= 20 && roleNames.every((r) => iconNames.indexOf(I.role(r)) >= 0), 'every icon role names an icon of the set (' + roleNames.length + ' roles)');
ok(I.role('nope') === null && I.role('toString') === null, 'an unknown role has no icon');
ok(I.role('look-again') === 'look' && I.role('follows') === 'check' && I.role('look-again') !== I.role('follows'), 'roles: "look again" and "follows" have their own marks');
ok(I.svg('look').paths.some((p) => p.fill === 'currentColor'), 'roles: the "look again" glass carries its dot (a mark, not a search glass)');
['read-aloud', 'whats-next', 'example', 'math-keys', 'hint', 'new-to-me', 'not-sure', 'can-do', 'go-on'].forEach((r) => ok(!!I.role(r), 'roles: ' + r + ' has an icon'));
['compass', 'keys', 'list'].forEach((n) => ok(iconNames.indexOf(n) >= 0, 'icon ' + n + ' exists'));

// ------------------------------------------------------------------ 2. art
// (step B adds the four winter pieces, on purpose: they take their colors from the season tokens only, checked below)
const WANT_WINTER = ['tree', 'pine', 'flake', 'drift'];
const WANT_ART = ['stars', 'plane', 'notebook', 'burst', 'sparkle'].concat(WANT_WINTER);
const artNames = A.names();
ok(JSON.stringify(artNames.slice().sort()) === JSON.stringify(WANT_ART.slice().sort()), 'art pieces: ' + WANT_ART.join(', '));
const COLORS = ['var(--celebrate)', 'var(--sun)', 'var(--go)', 'var(--ink-3)', 'var(--sheet)'];
const WINTER_COLORS = ['var(--season-a)', 'var(--season-b)', 'var(--season-c)', 'var(--season-snow)'];
const ALLOWED_TAGS = ['path', 'circle', 'rect', 'ellipse', 'line', 'polygon', 'polyline', 'g'];
artNames.forEach((n) => {
  const sc = A.scene(n);
  ok(sc && typeof sc.viewBox === 'string' && sc.width > 0 && sc.height > 0 && Array.isArray(sc.shapes) && sc.shapes.length > 0, n + ': scene data');
  if (!sc) return;
  const winter = WANT_WINTER.indexOf(n) >= 0, colors = winter ? WINTER_COLORS : COLORS, classes = winter ? /^art-(season-a|season-b|season-c|snow)$/ : /^art-(celebrate|mark|pen|ink|sheet)$/;
  sc.shapes.forEach((s, i) => {
    ok(ALLOWED_TAGS.indexOf(s.tag) >= 0, n + ' shape ' + i + ': a plain shape (' + s.tag + '), never text');
    ok(classes.test(s.attrs.class || ''), n + ' shape ' + i + ': has a color class' + (winter ? ' of the winter looks' : ''));
    ['fill', 'stroke'].forEach((k) => {
      const v = s.attrs[k];
      ok(v === undefined || v === 'none' || colors.indexOf(v) >= 0, n + ' shape ' + i + ': ' + k + ' is ' + (winter ? 'a season color, never a status color, the sun or the pen' : 'a page color') + ' (' + v + ')');
    });
    Object.keys(s.attrs).forEach((k) => {
      ok(!/^on|^style$|^href$|^xlink/.test(k), n + ' shape ' + i + ': no ' + k + ' attribute');
      ok(!/animate|transition/i.test(k + s.attrs[k]), n + ' shape ' + i + ': no animation');
      ok(!/NaN|undefined/.test(String(s.attrs[k])), n + ' shape ' + i + ': ' + k + ' is a plain value');
    });
  });
  const el = A.draw(n, fakeDoc());
  ok(el && el.tagName === 'svg', n + ': draw() gives an <svg>');
  if (!el) return;
  ok(el.attrs['aria-hidden'] === 'true' && el.attrs.focusable === 'false', n + ': aria-hidden and not focusable');
  ok(el.attrs.class === 'art art--' + n, n + ': class art art--' + n);
  ok(el.attrs.viewBox === sc.viewBox && el.attrs.width === String(sc.width), n + ': view box and size from the scene');
  let texts = 0, digits = 0, tags = [];
  walk(el, (e) => { if (e.text !== null) { texts++; if (/\d/.test(e.text)) digits++; } tags.push(e.tagName); });
  ok(texts === 0 && digits === 0, n + ': no text node and no digit shown');
  ok(!tags.some((t) => /^(text|tspan|textPath|title|desc|foreignObject|animate|animateTransform|animateMotion|set|image|use|script)$/.test(t)),
    n + ': no text, image, script or animation element');
  ok(el.children.length === sc.shapes.length, n + ': one element per shape');
  ok(!attrsHex(el), n + ': no hex color');
  const sized = A.draw(n, fakeDoc(), { width: 40, height: 30, className: 'quiet' });
  ok(sized.attrs.width === '40' && sized.attrs.height === '30' && sized.attrs.class === 'art art--' + n + ' quiet', n + ': opts size and class');
});
ok(A.scene('nope') === null && A.draw('nope', fakeDoc()) === null && A.draw('stars', {}) === null && A.scene('constructor') === null,
  'unknown piece or no document: null');

// ------------------------------------------------------------------ 3. code
['look-icons.js', 'look-art.js', 'sound.js', 'look-config.js'].forEach((f) => {
  const raw = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
  ok(!/#[0-9a-fA-F]{3,8}\b/.test(raw), f + ': no hex color literal');
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const bare = code.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
  ok(!/=>/.test(bare) && !/`/.test(bare) && !/\blet\s/.test(bare) && !/\bconst\s/.test(bare) && !/\bclass\s/.test(bare), f + ' is plain ES5');
  ok(!/\.\.\.|\basync\b|\bawait\b|\bof\s+[A-Za-z_$]/.test(bare), f + ': no spread, async or for-of');
  ok(!/document|window\.|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|Date\.now|new Date|console\.|innerHTML|setTimeout|setInterval/.test(bare),
    f + ': no DOM, storage, network, clock or console');
});
{
  const raw = fs.readFileSync(path.join(__dirname, '..', 'src', 'sound.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  ok(!/createBuffer|decodeAudioData|AudioBuffer|new Audio\b|\.mp3|\.wav|\.ogg/.test(raw), 'sound.js: oscillators only, no files or buffers');
}

// ------------------------------------------------------------------ 4. sound
function fakeAudio(opts) {
  opts = opts || {};
  const log = { made: 0, oscs: [], gains: [], resumed: 0 };
  function Param(owner, name) { this.events = []; this.owner = owner; this.name = name; this._v = 0; }
  Object.defineProperty(Param.prototype, 'value', { get() { return this._v; }, set(v) { this._v = v; this.events.push(['value', v, 0]); } });
  Param.prototype.setValueAtTime = function (v, t) { this.events.push(['set', v, t]); };
  Param.prototype.linearRampToValueAtTime = function (v, t) { this.events.push(['linear', v, t]); };
  Param.prototype.exponentialRampToValueAtTime = function (v, t) { if (!(v > 0)) throw new RangeError('exponential ramp to ' + v); this.events.push(['exp', v, t]); };
  function Ctx() {
    if (opts.throws) throw new Error('no audio here');
    log.made++;
    this.currentTime = opts.time || 0;
    this.state = opts.state || 'running';
    this.destination = { dest: true };
  }
  Ctx.prototype.resume = function () { log.resumed++; this.state = 'running'; return Promise.resolve(); };
  Ctx.prototype.createOscillator = function () {
    const o = { type: 'sine', connected: [], frequency: new Param(null, 'frequency'), started: null, stopped: null };
    o.connect = function (n) { o.connected.push(n); return n; };
    o.disconnect = function () {};
    o.start = function (t) { o.started = t; };
    o.stop = function (t) { o.stopped = t; };
    log.oscs.push(o); return o;
  };
  Ctx.prototype.createGain = function () {
    const g = { gain: new Param(null, 'gain'), connected: [] };
    g.connect = function (n) { g.connected.push(n); return n; };
    g.disconnect = function () {};
    log.gains.push(g); return g;
  };
  return { Ctor: Ctx, log };
}
function player(extra, fake) {
  const f = fake || fakeAudio();
  const p = SND.create(Object.assign({ AudioContext: f.Ctor }, extra || {}));
  return { p, log: f.log };
}

// defaults
const D = SND.DEFAULTS;
ok(D.volume > 0 && D.volume <= 0.2, 'default volume is soft (' + D.volume + ')');
ok(SND.duration('solve') < 300 && SND.duration('solve') > 0, 'solve under 300 ms (' + SND.duration('solve') + ')');
ok(SND.duration('skill') < 900 && SND.duration('skill') > 0, 'skill under 900 ms (' + SND.duration('skill') + ')');
ok(SND.duration('tick') < 80 && SND.duration('tick') > 0, 'tick under 80 ms (' + SND.duration('tick') + ')');
ok(D.cues.tick.type === 'triangle' && D.cues.tick.notes.length === 1, 'tick is one triangle note');
ok(D.cues.solve.type === 'sine' && D.cues.solve.notes.length >= 2, 'solve is soft sine notes');
ok(D.cues.skill.notes.length >= 2 && D.cues.skill.notes.length <= 3 && D.cues.skill.notes.every((n, i, a) => !i || n > a[i - 1]), 'skill is a two- or three-note rise');
ok(JSON.stringify(SND.CUES) === JSON.stringify(['solve', 'skill', 'tick']), 'three cues only');

// lazy context, unlock
{
  const { p, log } = player();
  ok(log.made === 0 && p.state().created === false, 'no context at create');
  ok(p.play('solve') === false && log.made === 0 && log.oscs.length === 0, 'no play before unlock, and no context made');
  ok(JSON.stringify(p.state()) === JSON.stringify({ unlocked: false, muted: false, classOff: false, created: false }), 'state before unlock');
  p.unlock();
  ok(log.made === 0, 'unlock alone makes no context');
  ok(p.play('solve') === true && log.made === 1 && p.state().created === true, 'plays after unlock; context made on the first play');
  ok(p.play('tick') === true && log.made === 1, 'one context for every play');
}
// blockers
[
  ['muted', (p) => p.setMuted(true), (p) => p.setMuted(false)],
  ['class off', (p) => p.setClassOff(true), (p) => p.setClassOff(false)]
].forEach(([what, on, off]) => {
  const { p, log } = player();
  p.unlock(); on(p);
  ok(p.play('solve') === false && p.play('skill') === false && p.play('tick') === false && log.oscs.length === 0, 'blocked when ' + what);
  ok(p.state()[what === 'muted' ? 'muted' : 'classOff'] === true, 'state shows ' + what);
  off(p);
  ok(p.play('solve') === true, 'plays again when ' + what + ' is undone');
});
[
  ['the gate says no', { gate: () => false }],
  ['the gate gives a non-true value', { gate: () => 1 }],
  ['the gate throws', { gate: () => { throw new Error('x'); } }],
  ['Read aloud is speaking', { isSpeaking: () => true }],
  ['isSpeaking throws', { isSpeaking: () => { throw new Error('x'); } }],
  ['the page is hidden', { isHidden: () => true }],
  ['isHidden throws', { isHidden: () => { throw new Error('x'); } }]
].forEach(([what, extra]) => {
  const { p, log } = player(extra);
  p.unlock();
  ok(p.play('solve') === false && p.play('tick') === false && log.oscs.length === 0 && log.made === 0, 'blocked when ' + what);
});
{
  let speaking = true, hidden = false, gate = true;
  const { p } = player({ gate: () => gate, isSpeaking: () => speaking, isHidden: () => hidden });
  p.unlock();
  ok(p.play('solve') === false, 'live: blocked while speaking');
  speaking = false;
  ok(p.play('solve') === true, 'live: plays once speaking stops');
  hidden = true;
  ok(p.play('solve') === false, 'live: blocked while hidden');
  hidden = false; gate = false;
  ok(p.play('solve') === false, 'live: blocked when the gate closes');
  gate = true;
  ok(p.play('solve') === true, 'live: plays when the gate opens');
}
// no cue for a mistake
{
  const { p, log } = player({ config: { cues: { mistake: { notes: [200], noteMs: 50, gapMs: 0, type: 'sine' } } } });
  p.unlock();
  ['mistake', 'flag', 'flagged', 'warn', 'wrong', 'error', 'look', '', 'toString', '__proto__', null, undefined, 3, {}].forEach((c) => {
    ok(p.play(c) === false, 'cue ' + JSON.stringify(c) + ' never plays');
  });
  ok(log.oscs.length === 0 && log.made === 0, 'unknown cues make no sound and no context, even when the config names one');
}
// each cue's notes: length, gain, envelope
function measure(cue, config, volume) {
  const { p, log } = player({ config }, fakeAudio({ time: 5 }));
  p.unlock();
  const played = p.play(cue);
  const starts = log.oscs.map((o) => o.started), stops = log.oscs.map((o) => o.stopped);
  const ms = (Math.max.apply(null, stops) - Math.min.apply(null, starts)) * 1000;
  let maxGain = 0, envelopeOk = true, wired = true;
  log.gains.forEach((g, i) => {
    const ev = g.gain.events;
    ev.forEach((e) => { if (e[1] > maxGain) maxGain = e[1]; });
    const o = log.oscs[i];
    const lin = ev.find((e) => e[0] === 'linear'), exp = ev.find((e) => e[0] === 'exp'), first = ev[0];
    if (!first || first[0] !== 'set' || first[1] > 0.001 || first[2] !== o.started) envelopeOk = false;
    if (!lin || lin[2] - o.started < 0.002 || lin[2] - o.started > 0.0125) envelopeOk = false;           // a quick attack, never instant
    if (!exp || exp[1] > 0.001 || Math.abs(exp[2] - o.stopped) > 1e-9 || exp[2] <= lin[2]) envelopeOk = false; // release to near zero by the stop
    if (o.connected[0] !== g || g.connected[0] == null || !g.connected[0].dest) wired = false;
    if (o.started < 5) envelopeOk = false;
  });
  return { played, ms, maxGain, envelopeOk, wired, n: log.oscs.length, types: log.oscs.map((o) => o.type), freqs: log.oscs.map((o) => o.frequency.events[0] && o.frequency.events[0][1]) };
}
[['solve', 300], ['skill', 900], ['tick', 80]].forEach(([cue, limit]) => {
  const m = measure(cue);
  ok(m.played && m.n === D.cues[cue].notes.length, cue + ': one oscillator per note');
  ok(m.ms > 0 && m.ms < limit, cue + ': lasts ' + Math.round(m.ms) + ' ms, under ' + limit);
  ok(Math.abs(m.ms - SND.duration(cue)) < 1e-6, cue + ': duration() matches what is scheduled');
  ok(m.maxGain > 0 && m.maxGain <= D.volume + 1e-12, cue + ': gain peaks at ' + m.maxGain + ', never over the volume ' + D.volume);
  ok(m.envelopeOk, cue + ': starts near zero, quick attack, exponential release to near zero at the stop');
  ok(m.wired, cue + ': oscillator into gain into the destination');
  ok(m.types.every((t) => t === D.cues[cue].type) && JSON.stringify(m.freqs) === JSON.stringify(D.cues[cue].notes), cue + ': type and notes from the config');
});
// numbers only from opts.config
{
  const cfg = { volume: 0.05, cues: { solve: { notes: [440, 550, 660], noteMs: 50, gapMs: 10, type: 'triangle' } } };
  const m = measure('solve', cfg);
  ok(m.n === 3 && Math.abs(m.ms - 170) < 1e-6 && m.types.every((t) => t === 'triangle'), 'config: notes, lengths and type come from opts.config');
  ok(m.maxGain <= 0.05 + 1e-12 && m.maxGain > 0, 'config: gain never over the configured volume');
  const loud = measure('tick', { volume: 5, cues: { tick: { level: 3 } } });
  ok(loud.maxGain <= 1, 'config: volume and level are clamped to 1');
  const odd = measure('tick', { cues: { tick: { type: 'sawtooth', notes: ['x', -4, 300] } } });
  ok(odd.types.every((t) => t === 'triangle') && odd.n === 1 && odd.freqs[0] === 300, 'config: a harsh type or a bad note is ignored');
  const silent = player({ config: { volume: 0 } });
  silent.p.unlock();
  ok(silent.p.play('solve') === false && silent.log.oscs.length === 0, 'config: volume 0 plays nothing');
  ok(SND.DEFAULTS.volume === D.volume && SND.DEFAULTS.cues.solve.notes.length === 2, 'config: DEFAULTS untouched by a config');
}
// suspended context resumes, missing or failing AudioContext never throws
{
  const f = fakeAudio({ state: 'suspended' });
  const { p, log } = player({}, f);
  p.unlock();
  ok(p.play('solve') === true && log.resumed === 1, 'a suspended context is resumed on play');
}
[
  ['no AudioContext', {}],
  ['AudioContext undefined', { AudioContext: undefined }],
  ['AudioContext not a function', { AudioContext: {} }],
  ['AudioContext throws', { AudioContext: fakeAudio({ throws: true }).Ctor }],
  ['AudioContext without oscillators', { AudioContext: function () { this.destination = {}; } }],
  ['oscillator throws', { AudioContext: function () { this.destination = {}; this.currentTime = 0; this.createGain = () => ({}); this.createOscillator = () => { throw new Error('x'); }; } }]
].forEach(([what, o]) => {
  let threw = false, results = [];
  try {
    const p = SND.create(o);
    p.unlock(); p.setMuted(false); p.setClassOff(false);
    results = SND.CUES.map((c) => p.play(c)).concat([p.play('solve')]);
    p.state();
  } catch (e) { threw = true; }
  ok(!threw && results.every((r) => r === false), what + ': every play returns false, nothing throws');
});
{
  let threw = false;
  try { const p = SND.create(); p.unlock(); ok(p.play('solve') === false, 'create() with no options: silent'); } catch (e) { threw = true; }
  ok(!threw, 'create() with no options never throws');
}
// nothing kept but the four flags
{
  const { p } = player();
  p.unlock(); p.play('skill');
  ok(JSON.stringify(Object.keys(p.state()).sort()) === JSON.stringify(['classOff', 'created', 'muted', 'unlocked']), 'state() holds the four flags only');
  ok(Object.keys(p).sort().join() === 'play,setClassOff,setMuted,state,unlock', 'the player has no other methods');
}

// ------------------------------------------------------------------ 5. the look's config (src/look-config.js)
{
  const LC = require('../src/look-config.js');
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'style.css'), 'utf8');
  const token = (name) => { const m = new RegExp('--' + name + ':\\s*(\\d+)ms').exec(css); return m ? Number(m[1]) : null; };
  // (changed on purpose, step Q10: sound started on; a classroom is the safer default)
  ok(LC.celebrate && LC.celebrate.on === true, 'look-config: celebrations are on by default');
  ok(LC.sound && LC.sound.on === false, 'look-config: sound starts off');
  ok(LC.boot && LC.boot.mathWaitMs >= 10000 && LC.boot.mathWaitMs <= 20000, 'look-config: the start waits about 15 seconds for math.js before it says so (' + (LC.boot && LC.boot.mathWaitMs) + ')');
  ok(LC.celebrate.solveMs === token('dur-solve') && LC.celebrate.solveMs > 0 && LC.celebrate.solveMs <= 600, 'look-config: solveMs is the --dur-solve token and at most 600 ms (' + LC.celebrate.solveMs + ' / ' + token('dur-solve') + ')');
  ok(LC.celebrate.skillMs === token('dur-skill') && LC.celebrate.skillMs > 0 && LC.celebrate.skillMs <= 1500, 'look-config: skillMs is the --dur-skill token and at most 1500 ms (' + LC.celebrate.skillMs + ' / ' + token('dur-skill') + ')');
  ok(/prefers-reduced-motion: reduce\)\s*\{\s*:root \{ --dur-quick: 0ms; --dur-solve: 0ms; --dur-skill: 0ms; --dur-snow: 0ms; \}/.test(css), 'style.css: every duration is 0 under reduced motion');
  ok(JSON.stringify(Object.keys(LC.sound.cues).sort()) === JSON.stringify(SND.CUES.slice().sort()), 'look-config: the three cues, no other (none for a mistake)');
  [['solve', 300], ['skill', 900], ['tick', 80]].forEach(([cue, limit]) => {
    const ms = SND.duration(cue, LC.sound);
    ok(ms > 0 && ms < limit, 'look-config: the page\'s ' + cue + ' cue lasts ' + ms + ' ms, under ' + limit);
  });
  ok(LC.sound.volume > 0 && LC.sound.volume <= 0.2, 'look-config: a soft volume (' + LC.sound.volume + ')');
  // the page's player with the page's config: quiet before unlock, plays each cue after
  const notes = [];
  const Fake = function () { this.state = 'running'; this.currentTime = 0; this.destination = {}; };
  const prm = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  Fake.prototype.createOscillator = function () { const o = { frequency: { setValueAtTime(v) { o.hz = v; } }, connect() {}, disconnect() {}, start() { notes.push(o.hz); }, stop() {} }; return o; };
  Fake.prototype.createGain = function () { return { gain: prm(), connect() {}, disconnect() {} }; };
  const pl = SND.create({ config: LC.sound, AudioContext: Fake });
  ok(pl.play('solve') === false && notes.length === 0, 'look-config: the page\'s player is silent before the first press');
  pl.unlock();
  ok(pl.play('solve') && pl.play('skill') && pl.play('tick') && JSON.stringify(notes) === JSON.stringify(LC.sound.cues.solve.notes.concat(LC.sound.cues.skill.notes, LC.sound.cues.tick.notes)), 'look-config: the page\'s notes are the ones played');
}

// ------------------------------------------------------------------ 6. the Display panel's choices (src/look-config.js, display)
{
  const LC = require('../src/look-config.js'), STRS = require('../src/strings.js');
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'style.css'), 'utf8'), app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const D = LC.display || {}, ATTR = { accent: 'data-accent', theme: 'data-theme', text: 'data-text', season: 'data-season' };
  // step B: the winter looks are the fourth group, on purpose ("Let it snow" and sound are states of their own)
  ok(JSON.stringify(Object.keys(D).sort()) === '["accent","season","text","theme"]', 'display: the four groups (sound is the sound button\'s own state)');
  ok(JSON.stringify(D.accent.choices) === '["teal","coral","violet","blue","green"]' && JSON.stringify(D.theme.choices) === '["device","light","dark"]' && JSON.stringify(D.text.choices) === '["default","large","xl"]',
    'display: five accents, device / light / dark, three text sizes');
  ok(D.accent.start === 'teal' && D.theme.start === 'device' && D.text.start === 'default', 'display: with nothing picked everyone gets teal, the device\'s light or dark and the default size');
  Object.keys(ATTR).forEach((g) => {
    const G = D[g];
    ok(G.choices.indexOf(G.start) >= 0 && G.choices.indexOf(G.plain) >= 0, 'display: ' + g + '\'s start and plain are among its choices');
    ok(!new RegExp('\\[' + ATTR[g] + '="' + G.plain + '"\\]').test(css), 'display: ' + g + '\'s plain look (' + G.plain + ') is the stylesheet\'s own, with no block of its own');
    G.choices.filter((c) => c !== G.plain).forEach((c) => ok(new RegExp('\\[' + ATTR[g] + '="' + c + '"\\]').test(css), 'display: src/style.css has rules for ' + ATTR[g] + '="' + c + '"'));
    ['en', 'es'].forEach((l) => ok(!!STRS[l]['dp-' + g] && G.choices.every((c) => !!STRS[l]['dp-' + g + '-' + c]), 'display: the ' + g + ' group\'s legend and every choice have words in ' + l));
  });
  // the winter looks (step B): none at the start, for everyone; no link, address key or teacher switch knows the group
  ok(JSON.stringify(D.season.choices) === '["none","holiday","winter"]' && D.season.start === 'none' && D.season.plain === 'none', 'display: the winter look starts at none');
  const srcOf = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
  ok(!/season/i.test(srcOf('links.js')) && !/season|holiday|snow/i.test(srcOf('boot.js') + srcOf('shell.html')), 'display: no link and no page start knows the winter looks');
  ['en', 'es'].forEach((l) => ok(['dp-season-wait', 'dp-snow', 'dp-snow-on', 'dp-snow-off', 'dp-snow-note'].every((k) => !!STRS[l][k]), 'display: "Let it snow" and the two notes have words in ' + l));
  // what stands where: known pieces, sizes that fit a strip of at most 3rem, at most 12 flakes, no fall quicker than the token
  const W = LC.season || {}, css2 = css;
  ok(D.season.choices.every((c) => c === D.season.plain || (WANT_WINTER.indexOf((W.piece || {})[c]) >= 0 && /^(tree|pine)$/.test(W.piece[c]))) && W.piece.holiday === 'tree' && W.piece.winter === 'pine', 'winter looks: each draws its own tree');
  [['top', 2.5], ['foot', 3]].forEach(([k, high]) => ok((W[k] || []).length > 0 && W[k].length <= 24 && W[k].every((x) => /^[lrm]$/.test(x[0]) && x[1] >= 0 && (x[0] === 'm' ? x[1] < 97 : x[1] < 10) && x[2] > 0 && x[2] + 0.5 <= high && (x[3] === 0 || x[3] === 1)), 'winter looks: every tree of the ' + k + ' strip fits inside it'));
  ['top', 'foot'].forEach((k) => { const m = (W[k] || []).filter((x) => x[0] === 'm'); ok(m.every((x) => m.some((y) => y !== x && Math.abs(y[1] - x[1]) <= 2)), 'winter looks: no tree stands alone in the middle of the ' + k + ' strip (only its tip showed there, like a speck of dirt)'); });
  ok(/\.season-strip \{[^}]*height: calc\(2\.5 \* var\(--season-unit\)\)/.test(css2) && /\.season-strip--foot \{ height: calc\(3 \* var\(--season-unit\)\)/.test(css2) && (css2.match(/--season-unit: ([\d.]+)rem/g) || []).every((x) => parseFloat(/([\d.]+)rem/.exec(x)[1]) <= 1), 'winter looks: the strips are 2.5 and 3 units high, a unit at most 1rem: never taller than 3rem');
  ok((W.side || []).every((x) => /^[lr]$/.test(x[0]) && x[1] >= 0 && x[2] > 0 && x[2] <= 9 && (x[4] === 6 || x[4] === 12) && x[1] + x[2] * 60 / 84 <= x[4]), 'winter looks: a tree beside the page asks for 6rem of empty desk or more, and stands in it whole');
  ok((W.flakes || []).length > 0 && W.flakes.length <= 12 && W.flakes.every((f) => /^[lr]$/.test(f[0]) && f[1] >= 0 && f[1] <= 1 && f[2] > 0 && f[2] <= 1.2 && f[3] >= 1 && f[4] >= 0 && f[4] < 1), 'winter looks: at most 12 flakes, inside their side, none quicker than --dur-snow (' + (W.flakes || []).length + ')');
  D.accent.choices.forEach((c) => ok(new RegExp('--swatch-' + c + ':\\s*#[0-9a-f]{6}').test(css) && new RegExp('\\.dp-dot--' + c + '\\s*\\{\\s*background:\\s*var\\(--swatch-' + c + '\\)').test(css), 'display: ' + c + ' has its dot token and rule'));
  ['en', 'es'].forEach((l) => ok(['dp-btn', 'dp-title', 'dp-note', 'dp-close', 'dp-sound', 'dp-sound-on', 'dp-sound-off', 'dp-sound-teacher'].every((k) => !!STRS[l][k]), 'display: the button, the panel and the Sound group have words in ' + l));
  // memory only: the panel's code stores and sends nothing, and app.js holds none of the config's choices itself
  const dpSrc = app.slice(app.indexOf('// ---- the Display panel (friendly look, step 5)'), app.indexOf('function picRelayout()'));
  ok(dpSrc.length > 500 && !/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon/.test(dpSrc), 'display: the panel\'s code in src/app.js stores nothing and sends nothing');
  ok(!/'coral'|'violet'|'xl'|'large'/.test(dpSrc), 'display: src/app.js names no accent or size itself (they come from src/look-config.js)');
  ok(/function seasonDraw\(\)/.test(dpSrc) && !/holiday|'winter'|'pine'|'tree'/i.test(dpSrc.replace(/\/\/.*$/gm, '')), 'display: src/app.js names no winter look or its tree itself');
}

// ------------------------------------------------------------------ 6b. one way in on Practice (src/look-config.js, practice; review 2026-12, 4.1)
{
  const LC = require('../src/look-config.js'), STRS = require('../src/strings.js');
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  ok(LC.practice && LC.practice.fold === true, 'practice: the fold of "Pick a problem" is on by default');
  ['en', 'es'].forEach((l) => ok(['pk-first', 'pk-again', 'pk-modes'].every((k) => typeof STRS[l][k] === 'string' && STRS[l][k].length > 0), 'practice: the folds\' words in ' + l));
  const pfSrc = app.slice(app.indexOf('// ---- one way in on Practice'), app.indexOf('  function renderTopicBody()'));
  ok(pfSrc.length > 500 && !/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon/.test(pfSrc), 'practice: the fold\'s code stores nothing and sends nothing');
  ok(/h\('details'/.test(pfSrc) && /h\('summary'/.test(pfSrc), 'practice: the folds are the browser\'s own <details> and <summary> (keyboard and screen readers as for any fold)');
}

// ------------------------------------------------------------------ 6c. the access supports (src/look-config.js, access; Simplify review K22)
{
  const LC = require('../src/look-config.js'), STRS = require('../src/strings.js');
  const A = LC.access || {};
  ok(A.focusOnLoad === true && A.shortWindowPx === 450 && A.nextGuardMs === 400, 'access: focusOnLoad on, shortWindowPx 450, nextGuardMs 400');
  ['en', 'es'].forEach((l) => ok(['sr-skip-work', 'sr-skip-tree', 'sr-go-line', 'sr-math-word'].every((k) => typeof STRS[l][k] === 'string' && STRS[l][k].length > 0), 'access: the skip link\'s and the line button\'s words in ' + l));
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const sk = app.slice(app.indexOf('function accessCfg()'), app.indexOf('  if (document.readyState'));
  ok(sk.length > 500 && /classPage\(\)/.test(sk) && /focusOnLoad !== false/.test(sk) && /window\.top === window/.test(sk), 'access: focus on load reads the switch, the frame and the class page');
  ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon/.test(sk), 'access: the skip link and focus code stores nothing and sends nothing');
}

// ------------------------------------------------------------------ 5. the two instruction files
// CLAUDE.md is a short copy of .github/copilot-instructions.md: both name the look's four modules, and both list the same
// src modules as plain ES5 (review: the Copilot file named none of the four)
{
  const claude = fs.readFileSync(path.join(__dirname, '..', 'CLAUDE.md'), 'utf8');
  const copilot = fs.readFileSync(path.join(__dirname, '..', '.github', 'copilot-instructions.md'), 'utf8');
  // the bullet that holds the sentence: from the "\n- " before it to the sentence
  const es5 = (text, phrase) => { const at = text.indexOf(phrase); if (at < 0) return null; const from = text.lastIndexOf('\n- ', at);
    return (text.slice(from, at).match(/`src\/[^`]+`/g) || []).map((x) => x.slice(1, -1)).sort(); };
  const a = es5(claude, 'stay plain ES5'), b = es5(copilot, 'use plain ES5-style code');
  ['src/look-icons.js', 'src/look-art.js', 'src/sound.js', 'src/look-config.js'].forEach((f) => {
    ok(new RegExp('\\n- `' + f.replace('.', '\\.') + '` –').test(claude) && new RegExp('\\n- `' + f.replace('.', '\\.') + '` –').test(copilot), 'instructions: CLAUDE.md and .github/copilot-instructions.md each have an entry for ' + f);
    ok(!!a && !!b && a.indexOf(f) >= 0 && b.indexOf(f) >= 0, 'instructions: both list ' + f + ' as plain ES5');
  });
  ok(!!a && !!b && a.join() === b.join(), 'instructions: CLAUDE.md and .github/copilot-instructions.md list the same src modules as plain ES5 (' + (a && b ? a.filter((x) => b.indexOf(x) < 0).concat(b.filter((x) => a.indexOf(x) < 0)).join(', ') : 'a list is missing') + ')');
}

fails.forEach((f) => console.log('FAIL look-pieces: ' + f));
console.log(`Look pieces: ${iconNames.length} icons, ${artNames.length} pictures, ${SND.CUES.length} sounds; ${checks} checks: ${fails.length ? fails.length + ' failed' : 'all pass'}`);
process.exitCode = fails.length ? 1 : 0;
