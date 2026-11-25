/*
 * Class totals for the teacher dashboard. Privacy review: docs/privacy/privacy-review.md.
 *
 * For each class code the server keeps only counts, one set per day: how many problems were finished and how
 * many were started but not finished (by problem id), and in how many problems each mistake type came up.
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
const EVENT_FIELDS = ['code', 'problem', 'outcome', 'was', 'mistakes'];
const OUTCOMES = ['finished', 'unfinished'];
const DAY_MS = 24 * 60 * 60 * 1000;

function normalizeCode(s) { return typeof s === 'string' ? s.toUpperCase().replace(/[^0-9A-Z]/g, '') : ''; }
function validCode(s) { return CODE_RE.test(normalizeCode(s)); }
function dayString(ms) { return new Date(ms).toISOString().slice(0, 10); }
function hashKey(key) { return crypto.createHash('sha256').update(String(key)).digest('hex'); }

// One message from a student's page: { code, problem, outcome, was?, mistakes? }. Any other field is refused,
// so the server can't be sent student work by mistake. Returns an error code, or null when it is fine.
function validateEvent(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'bad_request';
  if (Object.keys(body).some((k) => EVENT_FIELDS.indexOf(k) < 0)) return 'unknown_field';
  if (!validCode(body.code)) return 'unknown_class';
  if (PROBLEM_IDS.indexOf(body.problem) < 0) return 'unknown_problem';
  if (OUTCOMES.indexOf(body.outcome) < 0) return 'bad_outcome';
  if (body.was !== undefined && body.was !== 'unfinished') return 'bad_outcome';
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
 */
function createClassStore(opts) {
  const file = opts.file;
  const now = opts.now || Date.now;
  const log = opts.log || (() => {});
  const max = opts.max || 500;
  let data = { format: 1, classes: {} };
  let timer = null;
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
            if (!(day && isCounts(day.finished) && isCounts(day.unfinished) && isCounts(day.mistakes))) { delete c.days[d]; dropped++; }
          }
          if (dropped) log({ classes: 'data file had ' + dropped + ' damaged day(s); they were dropped' });
          data.classes[code] = c;
        }
      }
    } else log({ classes: 'data file is not in the expected format; starting with no classes' });
  } catch (e) {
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
    const cutoff = dayString(t - (RETENTION_DAYS - 1) * DAY_MS);
    let changed = false;
    for (const code of Object.keys(data.classes)) {
      const c = data.classes[code];
      for (const day of Object.keys(c.days)) if (day < cutoff) { delete c.days[day]; changed = true; }
      if (!Object.keys(c.days).length && c.made < cutoff) { delete data.classes[code]; changed = true; }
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

  // Sum of the day sets from the last `days` days (today included).
  function sum(c, days) {
    const from = dayString(now() - (days - 1) * DAY_MS);
    const out = { finished: {}, unfinished: {}, mistakes: {} };
    for (const day of Object.keys(c.days)) {
      if (day < from) continue;
      for (const kind of Object.keys(out)) {
        const counts = c.days[day][kind] || {};
        for (const id of Object.keys(counts)) out[kind][id] = (out[kind][id] || 0) + counts[id];
      }
    }
    return out;
  }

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
      data.classes[code] = { keyHash: hashKey(key), made: dayString(now()), days: {} };
      write();
      return { code, key, retentionDays: RETENTION_DAYS };
    },

    exists(code) { return !!find(code); },

    // Count one finished or unfinished problem and the mistake types that came up in it. `was: "unfinished"`
    // means the page already counted this problem as unfinished (the student left the page) and the student
    // came back: the count moves to finished, or stays put while new mistake types are added.
    record(ev) {
      const c = find(ev.code);
      if (!c) return false;
      const today = dayString(now());
      const day = c.days[today] || (c.days[today] = { finished: {}, unfinished: {}, mistakes: {} });
      for (const k of ['finished', 'unfinished', 'mistakes']) if (!day[k] || typeof day[k] !== 'object') day[k] = {};
      if (ev.was !== 'unfinished') {
        day[ev.outcome][ev.problem] = (day[ev.outcome][ev.problem] || 0) + 1;
      } else if (ev.outcome === 'finished') {
        for (const d of [today, dayString(now() - DAY_MS)]) {
          const u = c.days[d] && c.days[d].unfinished;
          if (u && u[ev.problem] > 0) {
            if (--u[ev.problem] === 0) delete u[ev.problem];
            break;
          }
        }
        day.finished[ev.problem] = (day.finished[ev.problem] || 0) + 1;
      }
      new Set(ev.mistakes || []).forEach((m) => { day.mistakes[m] = (day.mistakes[m] || 0) + 1; });
      writeSoon();
      return true;
    },

    // The dashboard's numbers: sums for the last 7 and last 30 days. Nothing per day, nothing per student.
    totals(code, key) {
      const c = find(code);
      if (!c) return { error: 'unknown_class' };
      if (!keyMatches(c, key)) return { error: 'forbidden' };
      return { code: normalizeCode(code), retentionDays: RETENTION_DAYS, periods: { 7: sum(c, 7), 30: sum(c, 30) } };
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
module.exports = { createClassStore, validateEvent, normalizeCode, validCode, RETENTION_DAYS, CODE_ALPHABET, PROBLEM_IDS, MISTAKE_IDS };
