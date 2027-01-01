/*
 * The record by class number, for the Teacher app's class plan (step T5). OFF unless the server is started with
 * CLASS_STUDY=on, and it may be turned on only after the owner and the school approve it in writing
 * (docs/privacy/student-progress-decision.md). With it off this file is never used: every /api/study address answers the
 * server's usual 404, a class message with a number is refused, and nothing is written.
 *
 * What it keeps, for one class code: one row per press of Check by a student who typed a class number, and one row per
 * check-in question. A row holds a day, a class number (1 to 40), ids from fixed lists, counts and yes / no. Never a name,
 * a line of work, an answer, a problem's words, a time of day, how long anything took, or anything about a device.
 * A message with any other field is refused, so none of these can arrive by mistake.
 *
 * One file per class, study-<class code>.json, in the folder given (beside the class totals' file), written atomically with
 * owner-only permissions. Deleted: on its last day (KEEP below), with its class, or by the teacher (one student, one
 * student's day, or the whole class).
 */
const fs = require('fs');
const path = require('path');
const { PROBLEM_IDS, MISTAKE_IDS, PATHS, validCode, normalizeCode, dayIn, addDays } = require('./classes.js');

const SKILL_IDS = require('../data/skills.json').map((s) => s.id);
const MAX_NUM = 40;
const KEEP_DAYS = 30;            // choice A of the decision page, used unless the school picked an end date
const KEEP_MAX = 180;            // choice B: an end date at most this many days ahead
const ROWS_A_DAY = 400;          // the most rows one number adds in one day (a busy period is about 40)
const ROWS_A_CLASS = 60000;      // the most rows one class holds
const CHECKIN_MAX = 10;          // the most questions one check-in holds (the plan asks 5)
const FIELDS = ['code', 'num', 'problem', 'skill', 'firstCheckRight', 'attempt', 'hintTop', 'assisted', 'mistakes', 'outcome', 'path', 'answerOnly'];
const ROW = ['day'].concat(FIELDS.slice(1));
const FILE_RE = /^study-([0-9A-Z]{6})\.json$/, TMP_RE = /^study-[0-9A-Z]{6}\.json\.tmp$/;

const isNum = (n) => Number.isInteger(n) && n >= 1 && n <= MAX_NUM;
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && addDays(d, 0) === d;
const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const plain = (b) => !!b && typeof b === 'object' && !Array.isArray(b);

// What is wrong with the fields of one row, or null
function badRow(b) {
  if (!isNum(b.num)) return 'bad_number';
  if (PROBLEM_IDS.indexOf(b.problem) < 0) return 'unknown_problem';
  if (SKILL_IDS.indexOf(b.skill) < 0) return 'unknown_skill';
  if (typeof b.firstCheckRight !== 'boolean' || typeof b.assisted !== 'boolean' || !whole(b.attempt, 1, 999) || !whole(b.hintTop, 0, 5)) return 'bad_request';
  if (b.answerOnly !== undefined && typeof b.answerOnly !== 'boolean') return 'bad_request';
  if (b.outcome !== undefined && b.outcome !== 'finished') return 'bad_outcome';
  if (b.path !== undefined && (b.outcome !== 'finished' || PATHS.indexOf(b.path) < 0)) return 'bad_path';
  if (b.mistakes !== undefined && (!Array.isArray(b.mistakes) || b.mistakes.length > 20 || b.mistakes.some((m) => MISTAKE_IDS.indexOf(m) < 0))) return 'unknown_mistake';
  return null;
}
// One press of Check: { code, num, problem, skill, firstCheckRight, attempt, hintTop, assisted, mistakes?, outcome?, path?,
// answerOnly? }. Any other field is refused. Returns an error code, or null when it is fine.
function validateStudy(b) {
  if (!plain(b)) return 'bad_request';
  if (Object.keys(b).some((k) => FIELDS.indexOf(k) < 0)) return 'unknown_field';
  if (!validCode(b.code)) return 'unknown_class';
  return badRow(b);
}
// One weekly check-in: { code, num, questions: [{ skill, right }] }
function validateCheckin(b) {
  if (!plain(b)) return 'bad_request';
  if (Object.keys(b).some((k) => ['code', 'num', 'questions'].indexOf(k) < 0)) return 'unknown_field';
  if (!validCode(b.code)) return 'unknown_class';
  if (!isNum(b.num)) return 'bad_number';
  if (!Array.isArray(b.questions) || !b.questions.length || b.questions.length > CHECKIN_MAX || !b.questions.every(plain)) return 'bad_request';
  if (b.questions.some((q) => Object.keys(q).some((k) => k !== 'skill' && k !== 'right'))) return 'unknown_field';
  if (b.questions.some((q) => SKILL_IDS.indexOf(q.skill) < 0)) return 'unknown_skill';
  return b.questions.every((q) => typeof q.right === 'boolean') ? null : 'bad_request';
}

// How long rows are kept (CLASS_STUDY_KEEP): nothing or "30" is 30 days; a date is the class's end date, at most 180 days
// ahead, when every row goes. Anything else is an error, and the record then stays off (never kept longer by a typing slip).
function readKeep(text, today) {
  const t = String(text === undefined || text === null ? '' : text).trim();
  if (t === '' || t === String(KEEP_DAYS)) return { days: KEEP_DAYS };
  if (!isDay(t) || t > addDays(today, KEEP_MAX)) return null;
  return { until: t };
}

/*
 * createStudyStore({ dir, now, log, tz, keep, classExists })
 *   dir          the folder of the files
 *   keep         what readKeep() gave: { days } or { until }
 *   classExists  function (code): a class that is gone takes its rows with it
 */
function createStudyStore(opts) {
  const dir = opts.dir, now = opts.now || Date.now, log = opts.log || (() => {}), keep = opts.keep, classExists = opts.classExists || (() => true);
  const localDay = dayIn(opts.tz === undefined ? 'America/New_York' : opts.tz);
  const classes = {}, dirty = new Set();
  let timer = null, lastPrune = -Infinity;
  const fileOf = (code) => path.join(dir, 'study-' + code + '.json');
  const today = () => localDay(now());

  // a row read from a file is held to the same rules as one that arrives: anything else is dropped, whole
  const goodRow = (r) => plain(r) && Object.keys(r).every((k) => ROW.indexOf(k) >= 0) && isDay(r.day) && badRow(r) === null;
  const goodAsk = (r) => plain(r) && Object.keys(r).every((k) => ['day', 'num', 'skill', 'right'].indexOf(k) >= 0) && isDay(r.day) && isNum(r.num) && SKILL_IDS.indexOf(r.skill) >= 0 && typeof r.right === 'boolean';
  let names = [];
  try { names = fs.readdirSync(dir); } catch (e) { if (e.code !== 'ENOENT') log({ study: 'the folder could not be read' }); }
  for (const name of names) {
    if (TMP_RE.test(name)) { try { fs.rmSync(path.join(dir, name), { force: true }); } catch (e) { /* tried again at the next start */ } continue; }   // left by a crash
    const m = FILE_RE.exec(name);
    if (!m || !validCode(m[1])) continue;
    try {
      const s = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
      if (!plain(s) || s.format !== 1 || !Array.isArray(s.rows) || !Array.isArray(s.checkins)) throw new Error('format');
      const c = { rows: s.rows.filter(goodRow), checkins: s.checkins.filter(goodAsk) };
      if (c.rows.length !== s.rows.length || c.checkins.length !== s.checkins.length) { log({ study: 'a file had damaged rows; they were dropped' }); dirty.add(m[1]); }
      classes[m[1]] = c;
    } catch (e) { log({ study: 'a file could not be read; that class starts with no rows' }); }
  }

  function write(code) {
    dirty.delete(code);
    try {
      const c = classes[code];
      if (!c || (!c.rows.length && !c.checkins.length)) { delete classes[code]; fs.rmSync(fileOf(code), { force: true }); return true; }
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      fs.writeFileSync(fileOf(code) + '.tmp', JSON.stringify({ format: 1, rows: c.rows, checkins: c.checkins }), { mode: 0o600 });
      fs.renameSync(fileOf(code) + '.tmp', fileOf(code));
      return true;
    } catch (e) { dirty.add(code); log({ study: 'could not write a file (' + (e.code || 'error') + ')' }); return false; }   // (tried again within the hour)
  }
  function flush() { if (timer) { clearTimeout(timer); timer = null; } Array.from(dirty).forEach(write); }
  // rows are written within two seconds; deletions at once
  function writeSoon(code) {
    dirty.add(code);
    if (timer) return;
    timer = setTimeout(flush, 2000);
    if (timer.unref) timer.unref();
  }
  const over = () => !!keep.until && today() > keep.until;
  function prune(force) {
    const t = now();
    if (!force && t - lastPrune < 60 * 1000) return;
    lastPrune = t;
    const from = keep.days ? addDays(today(), -(keep.days - 1)) : '', gone = over();
    for (const code of Object.keys(classes)) {
      const c = classes[code], n = c.rows.length + c.checkins.length, stay = (r) => !gone && r.day >= from;
      if (!classExists(code)) { c.rows = []; c.checkins = []; } else { c.rows = c.rows.filter(stay); c.checkins = c.checkins.filter(stay); }
      if (c.rows.length + c.checkins.length !== n) write(code);
    }
  }
  prune(true);
  flush();
  const sweep = setInterval(() => { prune(true); flush(); }, 60 * 60 * 1000);
  if (sweep.unref) sweep.unref();
  const of = (code) => { const k = normalizeCode(code); return classes[k] || (classes[k] = { rows: [], checkins: [] }); };
  const monday = (day) => addDays(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7));

  return {
    keep,
    over,
    // one press of Check: 'ok', 'over' (past the end date) or 'full' (a number or a class at its limit)
    record(ev) {
      prune();
      if (over()) return 'over';
      const c = of(ev.code), day = today();
      let mine = 0;
      for (let i = c.rows.length - 1; i >= 0 && c.rows[i].day === day; i--) if (c.rows[i].num === ev.num) mine++;
      if (mine >= ROWS_A_DAY || c.rows.length >= ROWS_A_CLASS) return 'full';
      const row = { day };
      FIELDS.slice(1).forEach((k) => { if (ev[k] !== undefined && !(k === 'mistakes' && !ev[k].length) && !(k === 'answerOnly' && !ev[k])) row[k] = k === 'mistakes' ? Array.from(new Set(ev[k])) : ev[k]; });
      c.rows.push(row);
      writeSoon(normalizeCode(ev.code));
      return 'ok';
    },
    // one check-in a week for a number (Monday to Sunday, the school's days): a second one is 'already' and changes nothing
    checkin(ev) {
      prune();
      if (over()) return 'over';
      const c = of(ev.code), day = today(), from = monday(day);
      if (c.checkins.some((r) => r.num === ev.num && r.day >= from)) return 'already';
      ev.questions.forEach((q) => c.checkins.push({ day, num: ev.num, skill: q.skill, right: q.right }));
      writeSoon(normalizeCode(ev.code));
      return 'ok';
    },
    // everything the Teacher app plans from, in the shape of src/teacher-progress.js
    read(code) {
      prune(true);
      const c = classes[normalizeCode(code)] || { rows: [], checkins: [] }, nums = new Set(c.rows.concat(c.checkins).map((r) => r.num));
      return { today: today(), students: Array.from(nums).sort((a, b) => a - b).map((num) => ({ num })), rows: c.rows, checkins: c.checkins, keep };
    },
    // the teacher's deletes: one number, or one day of it. Gone from memory and disk now. Returns how many rows went
    remove(code, num, day) {
      const k = normalizeCode(code), c = classes[k];
      if (!c) return 0;
      const n = c.rows.length + c.checkins.length, stay = (r) => r.num !== num || (day !== undefined && r.day !== day);
      c.rows = c.rows.filter(stay); c.checkins = c.checkins.filter(stay);
      const gone = n - c.rows.length - c.checkins.length;
      return !gone || write(k) ? gone : null;   // null: not saved, so it is not said to be gone
    },
    // a slip caught the same day (21 typed for 12): one day's rows go to the other number
    move(code, day, from, to) {
      const k = normalizeCode(code), c = classes[k];
      let n = 0;
      if (c) c.rows.concat(c.checkins).forEach((r) => { if (r.day === day && r.num === from) { r.num = to; n++; } });
      return !n || write(k) ? n : null;
    },
    removeClass(code) { const k = normalizeCode(code); if (validCode(k)) { classes[k] = { rows: [], checkins: [] }; write(k); } },
    prune: () => prune(true),
    flush,
    close() { clearInterval(sweep); flush(); }
  };
}

// are there rows on disk from a time the switch was on?
function hasFile(dir, code) { return fs.existsSync(path.join(dir, 'study-' + code + '.json')); }
// How long rows from a time the switch was on are kept after it is off: what CLASS_STUDY_KEEP says; if it can't be read, the
// most a school can have chosen, so a typing slip never deletes a record early
function keepOld(text, today) { return readKeep(text, today) || { days: KEEP_MAX }; }
function hasFiles(dir) { try { return fs.readdirSync(dir).some((n) => FILE_RE.test(n)); } catch (e) { return false; } }

module.exports = { createStudyStore, hasFiles, hasFile, keepOld, validateStudy, validateCheckin, readKeep, isNum, isDay, FIELDS, ROWS_A_DAY, KEEP_DAYS, KEEP_MAX };
