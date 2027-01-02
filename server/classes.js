/*
 * Class totals for the teacher dashboard. Privacy review: docs/privacy/privacy-review.md.
 *
 * For each class code the server keeps only counts, one set per day: how many problems were finished and how
 * many were started but not finished (by problem id), and in how many problems each mistake type came up, and
 * (Classroom-ready version 1, K26, behind its own switch) in how many problems of each id each mistake type came up
 * ("slips": a flat map "problemId mistakeId" -> count, made from the same fields, never a new field), and
 * (trial step 6) how many finished problems were finished each way ("paths": clean, alone, help, shown, answer; from
 * the message's sixth field, `path`, which only a finished problem may carry).
 * A day is the school's day (K25 / K26: one time-zone setting, CLASS_TZ), still the date only, never a time.
 * There are no names, no accounts, no student work, and nothing that tells one student from another.
 * Days older than 30 are deleted, and a class with no practice for 30 days is deleted with its code.
 * The teacher's dashboard key is stored only as a SHA-256 hash.
 *
 * Everything lives in one JSON file, written atomically (temp file + rename) with owner-only permissions.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const D = require('../src/problems.js');

const RETENTION_DAYS = 30;
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // no 0/O or 1/I/L, so codes are easy to read aloud
const CODE_LENGTH = 6;
const CODE_RE = new RegExp('^[' + CODE_ALPHABET + ']{' + CODE_LENGTH + '}$');
const PROBLEM_IDS = D.problems.map((p) => p.id).concat(['custom']);   // a problem the student typed is just "custom"
const MISTAKE_IDS = D.mistakes.map((m) => m.id);
const EVENT_FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes', 'path'];
const OUTCOMES = ['finished', 'unfinished'];
// trial step 6: how a finished problem was finished, one word, the trial's measure of "students fix their own slips":
// clean (no line flagged, no help), alone (a line flagged and fixed with no help), help (with help the done rule counts),
// shown (the full worked solution came up), answer (the answer alone on a problem with steps). Counts only.
const PATHS = ['clean', 'alone', 'help', 'shown', 'answer'];
// Every kind of count a day holds, and the only keys of a day that are kept when the file is read: record() writes these
// five and nothing else. A new kind of count goes here, with its own check in the loader.
const DAY_KEYS = ['finished', 'unfinished', 'mistakes', 'slips', 'paths'];
const DAY_MS = 24 * 60 * 60 * 1000;
// trial step 7: the most problem-and-mistake pairs one class keeps for one day (its slips). A real class meets a few
// hundred; without a cap, anyone with the class code could post every pair (1,352 problems × 85 mistakes) every day and
// grow the file by megabytes, which the server writes out whole. Past the cap a day's mistake counts still grow.
const SLIP_KEYS_MAX = 3000;

function normalizeCode(s) { return typeof s === 'string' ? s.toUpperCase().replace(/[^0-9A-Z]/g, '') : ''; }
function validCode(s) { return CODE_RE.test(normalizeCode(s)); }
function dayString(ms) { return new Date(ms).toISOString().slice(0, 10); }
// K25 / K26: the school's calendar day for a moment (the date only), and calendar-date arithmetic (never "now minus 24
// hours", which is wrong once a year at the clock change)
function dayIn(tz) {
  let fmt = null;
  try { fmt = tz ? new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }) : null; } catch (e) { fmt = null; }
  return (ms) => {
    if (!fmt) return dayString(ms);
    const parts = fmt.formatToParts(new Date(ms)), get = (t) => (parts.find((x) => x.type === t) || {}).value;
    return get('year') + '-' + get('month') + '-' + get('day');
  };
}
function addDays(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const SLIP_KEY = (problem, mistake) => problem + ' ' + mistake;
function hashKey(key) { return crypto.createHash('sha256').update(String(key)).digest('hex'); }

// One message from a student's page: { code, problem, outcome, was?, mistakes?, path? } (path on a finished problem only). Any other field is refused,
// so the server can't be sent student work by mistake. Returns an error code, or null when it is fine.
function validateEvent(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'bad_request';
  if (Object.keys(body).some((k) => EVENT_FIELDS.indexOf(k) < 0)) return 'unknown_field';
  if (!validCode(body.code)) return 'unknown_class';
  if (PROBLEM_IDS.indexOf(body.problem) < 0) return 'unknown_problem';
  if (OUTCOMES.indexOf(body.outcome) < 0) return 'bad_outcome';
  if (body.was !== undefined && body.was !== 'unfinished') return 'bad_outcome';
  if (body.path !== undefined && (body.outcome !== 'finished' || PATHS.indexOf(body.path) < 0)) return 'bad_path';
  if (body.mistakes !== undefined) {
    if (!Array.isArray(body.mistakes) || body.mistakes.length > MISTAKE_IDS.length) return 'unknown_mistake';
    if (body.mistakes.some((m) => MISTAKE_IDS.indexOf(m) < 0)) return 'unknown_mistake';
  }
  return null;
}

/*
 * createClassStore({ file, now, log, max }) loads the file (or starts empty) and returns the store.
 *   file  where the totals are kept
 *   now   clock in ms (tests pass a fake one)
 *   log   function (line) for problems with the file; lines never include codes, keys or counts
 *   max   most classes the server will hold
 *   tz    the school's time zone for Today and Yesterday (default America/New_York; '' for UTC days)
 *   slips true: keep the per-problem slip counts and give each problem's top slip (default true)
 *   slipMin  the fewest times a slip must come up on a problem in a period before it is that problem's top slip
 *         (default 3); the server leaves the slip out below it, so a small group's one student is never named by a cell
 */
function createClassStore(opts) {
  const file = opts.file;
  const now = opts.now || Date.now;
  const log = opts.log || (() => {});
  const max = opts.max || 500;
  const localDay = dayIn(opts.tz === undefined ? 'America/New_York' : opts.tz);
  const keepSlips = opts.slips !== false;
  const slipMin = typeof opts.slipMin === 'number' && opts.slipMin > 0 ? opts.slipMin : 3;
  let data = { format: 1, classes: {} };
  let timer = null;
  let loaded = true;
  let lastPrune = -Infinity;

  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (saved && saved.format === 1 && saved.classes && typeof saved.classes === 'object' && !Array.isArray(saved.classes)) {
      for (const code of Object.keys(saved.classes)) {
        const c = saved.classes[code];
        const ok = CODE_RE.test(code) && c && typeof c.keyHash === 'string' && typeof c.made === 'string' && c.days && typeof c.days === 'object';
        if (ok) {
          // a day whose three count maps are not plain objects of numbers is dropped (a damaged or hand-edited file)
          const isCounts = (m) => m && typeof m === 'object' && !Array.isArray(m) && Object.keys(m).every((k) => typeof m[k] === 'number' && isFinite(m[k]));
          let dropped = 0;
          for (const d of Object.keys(c.days)) {
            const day = c.days[d];
            if (!(day && isCounts(day.finished) && isCounts(day.unfinished) && isCounts(day.mistakes))) { delete c.days[d]; dropped++; continue; }
            // K26: the slips map, when there, is checked like the others; a key that is not a known problem and a known
            // mistake drops the map (never the day's other counts)
            if (day.slips !== undefined && !(isCounts(day.slips) && Object.keys(day.slips).every((k) => { const p = k.split(' '); return p.length === 2 && PROBLEM_IDS.indexOf(p[0]) >= 0 && MISTAKE_IDS.indexOf(p[1]) >= 0; }))) {
              delete day.slips; log({ classes: 'data file had a damaged slips map; it was dropped' });
            }
            // trial step 6: the paths map (how finished problems were finished), when there, is held to what record()
            // writes: whole counts, zero or more, under the five words of PATHS. Anything else drops the map with one
            // log line (never the day's other counts), as for slips. It is kept from one start of the server to the
            // next: until the fix step of December 2026 it was not on the list below, so every restart deleted every
            // day's paths.
            if (day.paths !== undefined && !(isCounts(day.paths) && Object.keys(day.paths).every((k) => PATHS.indexOf(k) >= 0 && Number.isInteger(day.paths[k]) && day.paths[k] >= 0))) {
              delete day.paths; log({ classes: 'data file had a damaged paths map; it was dropped' });
            }
            for (const k of Object.keys(day)) if (DAY_KEYS.indexOf(k) < 0) delete day[k];   // a key the store does not know is never kept
          }
          if (dropped) log({ classes: 'data file had ' + dropped + ' damaged day(s); they were dropped' });
          data.classes[code] = c;
        }
      }
    } else { loaded = false; log({ classes: 'data file is not in the expected format; starting with no classes' }); }
  } catch (e) {
    loaded = false;
    if (e.code !== 'ENOENT') log({ classes: 'data file could not be read; starting with no classes' });
  }

  function write() {
    if (timer) { clearTimeout(timer); timer = null; }
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
      fs.renameSync(tmp, file);
    } catch (e) {
      log({ classes: 'could not write the data file (' + (e.code || 'error') + ')' });
    }
  }
  // Counts are written within a second; new classes and deletions are written at once.
  function writeSoon() {
    if (timer) return;
    timer = setTimeout(write, 1000);
    if (timer.unref) timer.unref();
  }

  // Delete days older than RETENTION_DAYS, and classes with no practice left in that window.
  function prune(force) {
    const t = now();
    if (!force && t - lastPrune < 60 * 1000) return false;
    lastPrune = t;
    const cutoff = addDays(localDay(t), -(RETENTION_DAYS - 1));
    let changed = false;
    for (const code of Object.keys(data.classes)) {
      const c = data.classes[code];
      for (const day of Object.keys(c.days)) if (day < cutoff) { delete c.days[day]; changed = true; }
      if (!Object.keys(c.days).length && c.made < cutoff && !(opts.holds && opts.holds(code))) { delete data.classes[code]; changed = true; }
    }
    if (changed) write();
    return changed;
  }
  prune(true);
  const sweep = setInterval(() => prune(true), 60 * 60 * 1000);
  if (sweep.unref) sweep.unref();

  function find(code) {
    prune();
    const c = data.classes[normalizeCode(code)];
    return c && validCode(code) ? c : null;
  }
  function keyMatches(c, key) {
    if (typeof key !== 'string' || !key) return false;
    const a = Buffer.from(hashKey(key), 'hex'), b = Buffer.from(String(c.keyHash), 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  // Sum of the day sets of some days. K26: each problem's top slip ("other" never) with its count and the problem's
  // tries, only when that slip itself came up slipMin times or more in the period (K26 §3: below it the server leaves
  // the slip out, so the browser never receives a small count that could point at one student); the per-problem slips
  // are never sent as such.
  function sumDays(c, keep) {
    const out = { finished: {}, unfinished: {}, mistakes: {}, paths: {} }, slips = {};
    for (const day of Object.keys(c.days)) {
      if (!keep(day)) continue;
      for (const kind of Object.keys(out)) {
        const counts = c.days[day][kind] || {};
        for (const id of Object.keys(counts)) out[kind][id] = (out[kind][id] || 0) + counts[id];
      }
      const sl = c.days[day].slips || {};
      for (const k of Object.keys(sl)) slips[k] = (slips[k] || 0) + sl[k];
    }
    if (keepSlips) {
      out.top = {};
      for (const k of Object.keys(slips)) {
        const [problem, mistake] = k.split(' ');
        if (mistake === 'other' || problem === 'custom') continue;
        const tries = (out.finished[problem] || 0) + (out.unfinished[problem] || 0);
        if (slips[k] < slipMin) continue;
        const cur = out.top[problem];
        if (!cur || slips[k] > cur.n || (slips[k] === cur.n && mistake < cur.id)) out.top[problem] = { id: mistake, n: slips[k], tries };
      }
    }
    return out;
  }
  // the last `days` days of the school's calendar, today included
  function sum(c, days) { const from = addDays(localDay(now()), -(days - 1)); return sumDays(c, (d) => d >= from); }
  function hasCounts(day) { return day && ['finished', 'unfinished', 'mistakes'].some((k) => day[k] && Object.keys(day[k]).length); }

  return {
    retentionDays: RETENTION_DAYS,

    // A new class: a short code for students and a long secret key for the teacher's dashboard link.
    create() {
      prune(true);
      if (Object.keys(data.classes).length >= max) return { error: 'class_limit' };
      let code = '';
      for (let i = 0; i < 50 && (!code || data.classes[code]); i++) {
        code = '';
        for (let j = 0; j < CODE_LENGTH; j++) code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
      }
      if (data.classes[code]) return { error: 'class_limit' };
      const key = crypto.randomBytes(18).toString('base64url');
      data.classes[code] = { keyHash: hashKey(key), made: localDay(now()), days: {} };
      write();
      return { code, key, retentionDays: RETENTION_DAYS };
    },

    exists(code) { return !!find(code); },
    // was the file of totals read? When it was not, no class is known, and the record by class number is not thrown away for it
    loaded() { return loaded; },
    // does this key open this class? (the record by class number asks; null: no such class)
    opens(code, key) { const c = find(code); return c ? keyMatches(c, key) : null; },

    // Count one finished or unfinished problem and the mistake types that came up in it. `was: "unfinished"`
    // means the page already counted this problem as unfinished (the student left the page) and the student
    // came back: the count moves to finished, or stays put while new mistake types are added.
    record(ev) {
      const c = find(ev.code);
      if (!c) return false;
      const today = localDay(now());
      const day = c.days[today] || (c.days[today] = { finished: {}, unfinished: {}, mistakes: {} });
      for (const k of ['finished', 'unfinished', 'mistakes']) if (!day[k] || typeof day[k] !== 'object') day[k] = {};
      if (keepSlips && (!day.slips || typeof day.slips !== 'object')) day.slips = {};
      if (ev.was !== 'unfinished') {
        day[ev.outcome][ev.problem] = (day[ev.outcome][ev.problem] || 0) + 1;
      } else if (ev.outcome === 'finished') {
        // the problem was counted unfinished today or on the calendar day before (the school's days)
        for (const d of [today, addDays(today, -1)]) {
          const u = c.days[d] && c.days[d].unfinished;
          if (u && u[ev.problem] > 0) {
            if (--u[ev.problem] === 0) delete u[ev.problem];
            break;
          }
        }
        day.finished[ev.problem] = (day.finished[ev.problem] || 0) + 1;
      }
      if (ev.outcome === 'finished' && PATHS.indexOf(ev.path) >= 0) {
        if (!day.paths || typeof day.paths !== 'object') day.paths = {};
        day.paths[ev.path] = (day.paths[ev.path] || 0) + 1;
      }
      new Set(ev.mistakes || []).forEach((m) => {
        day.mistakes[m] = (day.mistakes[m] || 0) + 1;
        const sk = SLIP_KEY(ev.problem, m);
        if (keepSlips && (day.slips[sk] || Object.keys(day.slips).length < SLIP_KEYS_MAX)) day.slips[sk] = (day.slips[sk] || 0) + 1;
      });
      writeSoon();
      return true;
    },

    // The dashboard's numbers: sums for today, the last day with practice before today ("yesterday": on a Monday, the
    // Friday), the last 7 and the last 30 school days. Nothing per student.
    totals(code, key) {
      const c = find(code);
      if (!c) return { error: 'unknown_class' };
      if (!keyMatches(c, key)) return { error: 'forbidden' };
      const today = localDay(now());
      const before = Object.keys(c.days).filter((d) => d < today && hasCounts(c.days[d])).sort();
      const yday = before.length ? before[before.length - 1] : null;
      return { code: normalizeCode(code), retentionDays: RETENTION_DAYS, today, yesterdayDay: yday, slips: keepSlips, slipMin,
        periods: { today: sumDays(c, (d) => d === today), yesterday: sumDays(c, (d) => d === yday), 7: sum(c, 7), 30: sum(c, 30) } };
    },

    // The teacher's delete-all button: the class code and every count, gone from memory and disk now.
    remove(code, key) {
      const c = find(code);
      if (!c) return { error: 'unknown_class' };
      if (!keyMatches(c, key)) return { error: 'forbidden' };
      delete data.classes[normalizeCode(code)];
      write();
      return { deleted: true };
    },

    prune: () => prune(true),
    flush() { if (timer) write(); },
    close() { clearInterval(sweep); if (timer) write(); }
  };
}

// normalizeCode, validCode, CODE_ALPHABET, PROBLEM_IDS and MISTAKE_IDS are exported for tests to reach; nothing reads them today.
module.exports = { createClassStore, validateEvent, normalizeCode, validCode, RETENTION_DAYS, CODE_ALPHABET, PROBLEM_IDS, MISTAKE_IDS, PATHS, SLIP_KEYS_MAX, dayIn, addDays };
