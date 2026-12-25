/*
 * Checks the rules of "Today's session" (src/session.js; six improvements, Part 2, item 5) in Node.
 * Usage: node test/session.js
 *
 *  - where to start: target() and primary() on hand cases, the separate "Quick review" card;
 *  - the plan: every skip rule (no review due, no worked example, no done related skill, one problem left, no problem
 *    left), a "Finish" problem first when the skill has no attempts yet, the interleaved problems right before the exit
 *    question, the exit problem never one of the practice problems, never a problem solved this visit, the progress
 *    line (at most 5 names, no timer), the seed, config overrides;
 *  - the flow: a scripted student through a whole session; the hide list on until the exit question's first Check and
 *    off after; the first Check decides (a later one never changes it); "How sure are you about this answer?" before
 *    Check; "I'd like hints" (the skip); Stop then Keep going at every step, never a finished problem again;
 *  - the closing sentence keys on every combination of confidence and result; never a count of right answers;
 *  - the teacher summary, the hand-off card's exit slot (src/progress.js handoff()) and the tutor-only line;
 *  - the quest counts;
 *  - the real bank and pool: a plan for EVERY skill that can be finished now, for three students (new, returning with
 *    the skills under the target done, late in a visit), each checked again here with the math engine; prints how many
 *    skills get a full session, a shortened one or none, and why;
 *  - one clean session finishes a skill (step C2): for every skill that gets a full session, a student who solves every
 *    problem alone and names one step once, played through the real rules of src/progress.js (with everything under the
 *    skill done, and as a brand-new student with nothing done); prints the skills where it can't and why;
 *  - a random-event fuzz that never throws and never changes the record it is given;
 *  - privacy: the plan, the record and the summary hold ids, counts and true / false only;
 *  - the words: once src/strings.js has the ss- keys, every key the module names is there in both languages;
 *  - plain ES5; no DOM, storage, clock or network.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const PG = require('../src/progress.js');
const DG = require('../src/diagnostic.js');
const GM = require('../src/game.js');
const EX = require('../src/examples.js');
const T = require('../src/strings.js');
const CFG = require('../src/steps-config.js');
const TREE = require('../src/tree-config.js');
const NX = require('../src/steps.js');
const W = require('../src/which.js');
const TE = require('../src/tree-explorer.js');
const SKILLS = require('../data/skills.json');
const SS = require('../src/session.js');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond && fails.length < 60) fails.push(what); return !!cond; }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const R = CFG.session;
const byProblem = {};
D.problems.forEach((p) => { byProblem[p.id] = p; });
const run = (st, events) => events.reduce((acc, ev) => { const r = SS.step(acc.state, ev); return { state: r.state, effects: acc.effects.concat(r.effects), last: r.effects }; }, { state: st, effects: [], last: [] });
const types = (effects) => effects.map((e) => e.type);

// ---------------------------------------------------------------- 0. the config
// step C2, changed on purpose (interleave was 1, from done related skills only): two short problems of other skills, as many
// as the spaced solve asks for, so "One more on your own" is that solve; from open skills when none is done
ok(R && R.review === 2 && R.practice === 4 && R.interleave === 2, 'session config: review 2, practice 4, interleave 2');
ok(R.interleave >= TREE.progress.done.spaced.others && R.levels.mixed === 1 && R.related.sameBranch === true && R.related.open === true, 'session config: at least as many interleaved problems as progress.done.spaced.others, short ones, from open skills too');
ok(same(R.steps, ['review', 'learn', 'practice', 'mixed', 'exit']), 'session config: the steps order');
ok(R.line.max === 5 && same(R.confidence, ['very', 'kind', 'not-very']), 'session config: a 5-step line and three confidence picks');
ok(SS.config === R, 'the module reads the session section of src/steps-config.js');
// step Q6, changed on purpose (it was 'once'): Check with "how sure" blank is a Check
ok(R.exit.ask === 'optional', 'session config: "how sure" is asked beside Check and never holds it back');

// ---------------------------------------------------------------- 1. where to start
{
  const status = { a: 'done', b: 'open', c: 'working', d: 'locked', e: 'refresh', f: 'soon', g: 'open' };
  const statusOf = (id) => status[id];
  ok(SS.target({ startHere: ['a', 'b', 'c'], path: ['g'], statusOf }) === 'b', 'target: the first starting-point skill that is not done');
  ok(SS.target({ startHere: [{ id: 'a' }, { id: 'c', reason: 'new' }], path: ['g'], statusOf }) === 'c', 'target: starting points given as { id }');
  ok(SS.targetSource({ startHere: ['a', 'b'], path: ['g'], statusOf }) === 'start-here', 'target: says it came from the check-up');
  ok(SS.target({ startHere: ['a', 'e'], path: ['g', 'b'], statusOf }) === 'g', 'target: every starting point done -> the next skill on the path');
  ok(SS.targetSource({ startHere: ['a', 'e'], path: ['g', 'b'], statusOf }) === 'path', 'target: says it came from the path');
  ok(SS.target({ startHere: [], path: ['d', 'f', 'c'], statusOf }) === 'c', 'target: never a locked or coming-soon skill');
  // step R7: the skill last worked on this visit comes after the check-up's starting point and before the path, while it
  // is open and not done (the last one first)
  ok(SS.target({ startHere: ['b'], worked: ['g'], path: ['c'], statusOf }) === 'b' && SS.target({ startHere: ['a'], worked: ['g'], path: ['c'], statusOf }) === 'g', 'target: the check-up first, then the skill last worked on, then the path');
  ok(SS.targetSource({ startHere: ['a'], worked: ['g'], path: ['c'], statusOf }) === 'worked', 'target: says it came from the work of this visit');
  ok(SS.target({ startHere: [], worked: ['a', 'd', 'c'], path: ['b'], statusOf }) === 'c' && SS.target({ startHere: [], worked: ['a', 'd', 'e'], path: ['b'], statusOf }) === 'b', 'target: a skill worked on that is done or locked is passed over; none left -> the path');
  ok(SS.target({ startHere: ['d'], path: ['d', 'f'], statusOf }) === null, 'target: none -> null (no session is offered)');
  ok(SS.target({ startHere: ['a'], path: [], statusOf }) === null && SS.target({}) === null && SS.target() === null, 'target: nothing given -> null');
  ok(SS.target({ path: ['x', 'y'] }) === 'x', 'target: with no status function, the first on the path');
  ok(SS.target({ startHere: ['a', 'b'], path: [], statusOf }, { config: { targetStatuses: ['working'] } }) === null, 'target: the statuses are config');

  // the check-up is optional (the owner's choice, November 2026): "Today's session" is each tab's start button from the
  // first visit on (since December 20, 2026 the full page opens on the check-up first, src/app.js qcOpenInit; primary()
  // still names a tab's one start button)
  ok(SS.primary({ doneCount: 0, codeLoaded: false, checkup: { finished: false, stopped: false }, target: 'b' }) === 'session', 'primary: a new visit -> the session (the check-up is optional)');
  ok(SS.primary({ doneCount: 0, codeLoaded: false, checkup: null }) === 'session' && SS.primary({}) === 'session' && SS.primary() === 'session', 'primary: nothing known yet -> the session');
  ok(SS.primary({ doneCount: 0, codeLoaded: false, checkup: { finished: true }, target: 'b' }) === 'session', 'primary: the check-up finished -> the session');
  ok(SS.primary({ doneCount: 0, codeLoaded: false, checkup: { stopped: true }, target: 'b' }) === 'session', 'primary: the check-up stopped -> the session');
  ok(SS.primary({ doneCount: 0, codeLoaded: false, checkup: 'stopped', target: 'b' }) === 'session' && SS.primary({ checkup: 'finished' }) === 'session', 'primary: the check-up as a word');
  ok(SS.primary({ doneCount: 3, codeLoaded: false, checkup: {}, target: 'b' }) === 'session', 'primary: done skills -> the session');
  ok(SS.primary({ doneCount: 0, codeLoaded: true, checkup: {}, target: 'b' }) === 'session', 'primary: a save code -> the session');
  ok(SS.primary({ doneCount: 0, codeLoaded: false, checkup: { available: false }, target: 'b' }) === 'session', 'primary: no check-up on this page -> the session');
  ok(SS.primary({ doneCount: 5, codeLoaded: true, checkup: { finished: true }, target: null }) === null, 'primary: no target -> no session button');
  ok(SS.primary({ doneCount: 0, checkup: {}, target: null }) === null, 'primary: a new visit with no target -> no start button (the check-up is never the way in)');
  ok(['checkup', 'session', null, { doneCount: 0 }, { checkup: 'stopped', codeLoaded: true }].every((c) => SS.primary(c && typeof c === 'object' ? c : { checkup: c }) !== 'checkup'), 'primary: never the check-up, whatever it is given');

  ok(SS.reviewCard({ tab: 'practice', reviewDue: 3 }) === false, 'review card: not beside the session button');
  ok(SS.reviewCard({ tab: 'practice', reviewDue: 3, sessionDeclined: true }) === true, 'review card: after "Not today" on the session');
  ok(SS.reviewCard({ tab: 'tree', reviewDue: [1, 2], codeJustLoaded: true }) === true, 'review card: on the tree tab beside a just-loaded save code');
  ok(SS.reviewCard({ tab: 'practice', reviewDue: 2, codeJustLoaded: true }) === false, 'review card: a save code alone is not enough on the Practice tab');
  ok(SS.reviewCard({ tab: 'tree', reviewDue: 0, codeJustLoaded: true, sessionDeclined: true }) === false, 'review card: never when nothing is due');
  ok(SS.reviewCard({ tab: 'tree', reviewDue: 2, codeJustLoaded: true, sessionOn: true }) === false, 'review card: never while a session is on');

  ok(SS.hasAttempts(null) === false && SS.hasAttempts(PG.init().skills.x) === false, 'hasAttempts: no record -> no attempts');
  ok(SS.hasAttempts({ attempts: ['p1'], clean: [], helped: [], flagged: 0, help: {} }) === true, 'hasAttempts: a problem tried');
  ok(SS.hasAttempts({ attempts: [], clean: ['p1'], helped: [], flagged: 0, help: {} }) === true && SS.hasAttempts({ attempts: [], clean: [], helped: [], flagged: 0, help: { 'hint-1': 1 } }) === true, 'hasAttempts: a solve, or help');
  ok(SS.hasAttempts({ attempts: [], clean: [], helped: [], flagged: 0, help: {}, unlocked: true }) === false, 'hasAttempts: an unlocked skill with no tries is still new');
}

// ---------------------------------------------------------------- 2. the plan on hand cases
const cand = (key, level, more) => Object.assign({ key, level, main: true, guess: false, finish: level >= 2, seen: false, skills: ['t'] }, more || {});
const NINE = [cand('a1', 1, { finish: true }), cand('a2', 1), cand('a3', 1), cand('b1', 2), cand('b2', 2), cand('b3', 2), cand('c1', 3), cand('c2', 3), cand('c3', 3)];
const REL = [{ skill: 'r1', problems: [{ key: 'r1-a', level: 1, skills: ['r1'] }, { key: 'r1-b', level: 2, skills: ['r1'] }] }, { skill: 'r2', problems: [{ key: 'r2-a', level: 2, skills: ['r2'] }] }];
const FULL = { target: 't', hasAttempts: true, reviewDue: 3, example: true, practiceProblems: NINE, relatedDone: REL, seed: 1 };
const ids = (plan) => plan.steps.map((s) => s.id);
{
  const p = SS.plan(FULL);
  ok(p.ok && same(ids(p), ['review', 'learn', 'practice', 'mixed', 'exit', 'done']), 'plan: every step, in order');
  ok(same(p.line, ['review', 'learn', 'practice', 'exit', 'done']) && p.line.length <= 5, 'plan: the 5-step progress line (the mixed problem is part of practice)');
  ok(p.review.count === 2 && p.steps[0].count === 2, 'plan: the review gets session.review questions');
  ok(p.practice.length === 4 && same(p.practice.map((x) => x.level), [1, 2, 2, 3]), 'plan: 4 practice problems, easy to harder');
  ok(p.practice.every((x) => x.finish === false) && p.finish.given === false && p.finish.reason === 'has-attempts' && p.firstSeen === false, 'plan: a skill with attempts gets no Finish problem');
  ok(p.exit && p.exit.level === 2 && p.practice.every((x) => x.key !== p.exit.key), 'plan: the exit question is a typical problem and never a practice problem');
  // (step C2, changed on purpose: two short ones, it was one typical one)
  ok(p.mixed.length === 2 && p.mixed[0].skill === 'r1' && p.mixed[0].key === 'r1-a' && p.mixed[1].skill === 'r2' && p.mixed.every((x) => x.done === true), 'plan: two mixed problems, short ones, from the nearest done related skills, one of each');
  ok(p.kind === 'full' && p.skipped.length === 0, 'plan: a full session, nothing skipped');
  ok(!/minute|second|timer/i.test(JSON.stringify(p)), 'plan: no timer and no minutes');
  ok(same(SS.plan(FULL), p), 'plan: the same seed gives the same plan');
  const exits = {};
  for (let seed = 0; seed < 40; seed++) exits[SS.plan(Object.assign({}, FULL, { seed })).exit.key] = true;
  ok(same(Object.keys(exits).sort(), ['b1', 'b2', 'b3']), 'plan: the seed picks the exit question among the typical problems');

  // step Q1: plain problems before stories, and a new skill's Finish problem is a plain one
  {
    const S9 = NINE.map((c) => Object.assign({}, c, { story: ['a1', 'a2', 'a3', 'b1'].includes(c.key) })), story = (k) => S9.find((c) => c.key === k).story;
    for (let seed = 0; seed < 40; seed++) {
      const old = SS.plan(Object.assign({}, FULL, { practiceProblems: S9, seed })), fresh = SS.plan(Object.assign({}, FULL, { practiceProblems: S9, hasAttempts: false, seed }));
      const o = old.practice.map((x) => story(x.key));
      ok(o.every((x, i) => i === 0 || o[i - 1] <= x), 'plan (plainFirst, seed ' + seed + '): no story before a plain problem');
      ok(fresh.practice[0].finish && !story(fresh.practice[0].key), 'plan (plainFirst, seed ' + seed + '): a new skill starts on a plain Finish problem (a1, a story, is the one nearest in level)');
    }
    const off = SS.plan(Object.assign({}, FULL, { practiceProblems: S9 }), { config: { plainFirst: false } });
    ok(same(off.practice.map((x) => x.level), [1, 2, 2, 3]), 'plan (plainFirst off): easy to harder over all of them, as before');
    const only = SS.plan(Object.assign({}, FULL, { practiceProblems: NINE.map((c) => Object.assign({}, c, { story: true })), hasAttempts: false }));
    ok(only.practice.length === 4 && only.practice[0].finish, 'plan (plainFirst): a skill with stories only still has its session');
  }

  // (a) no review due
  [0, false, null, undefined, []].forEach((due) => {
    const q = SS.plan(Object.assign({}, FULL, { reviewDue: due }));
    ok(q.ok && ids(q)[0] === 'learn' && q.review === null && !q.line.includes('review') && q.skipped.some((x) => x.step === 'review' && x.reason === 'nothing-due'), 'plan: no review when nothing is due (' + JSON.stringify(due) + ')');
    ok(q.kind === 'full', 'plan: a session with no review is still a full one');
  });
  ok(SS.plan(Object.assign({}, FULL, { reviewDue: 1 })).review.count === 1, 'plan: one skill due -> one review question');
  ok(SS.plan(Object.assign({}, FULL, { reviewDue: true })).review.count === 2 && SS.plan(Object.assign({}, FULL, { reviewDue: ['x', 'y', 'z'] })).review.count === 2, 'plan: review due as true or a list');
  // (b) no worked example
  {
    const q = SS.plan(Object.assign({}, FULL, { example: null }));
    ok(q.ok && !ids(q).includes('learn') && !q.line.includes('learn') && q.learn === null && q.skipped.some((x) => x.step === 'learn' && x.reason === 'no-example') && q.kind === 'short', 'plan: no Learn step without a worked example');
  }
  // (b2) ideas step 8: the Learn lines. With them the Learn step happens with or without a worked example; the session
  // is "full" only with the example (the intro says "First an example")
  {
    const both = SS.plan(Object.assign({}, FULL, { learnLines: 3 }));
    ok(same(ids(both), ids(SS.plan(FULL))) && same(both.learn, { skill: 't', example: true, lines: 3 }) && same(both.steps[1], { id: 'learn', skill: 't', example: true, lines: 3 }) && both.kind === 'full', 'plan: the Learn lines and the example in one Learn step');
    const lines = SS.plan(Object.assign({}, FULL, { example: null, learnLines: 2 }));
    ok(lines.ok && same(ids(lines), ['review', 'learn', 'practice', 'mixed', 'exit', 'done']) && lines.line.includes('learn') && same(lines.learn, { skill: 't', example: false, lines: 2 }) &&
      !lines.skipped.some((x) => x.step === 'learn') && lines.kind === 'short', 'plan: the Learn lines alone are a Learn step (a short session: no worked example)');
    ok(SS.plan(Object.assign({}, FULL, { example: null, learnLines: ['a', 'b'] })).learn.lines === 2 && SS.plan(Object.assign({}, FULL, { example: null, learnLines: true })).learn.lines === 1, 'plan: the lines as a count, a list or true');
    [0, null, undefined, [], 'x', -2].forEach((n) => ok(SS.plan(Object.assign({}, FULL, { example: null, learnLines: n })).learn === null, 'plan: no lines and no example -> no Learn step (' + JSON.stringify(n) + ')'));
    ok(SS.plan(Object.assign({}, FULL, { learnLines: 0 })).learn.lines === 0 && same(SS.plan(FULL).learn, { skill: 't', example: true, lines: 0 }), 'plan: the example alone, as before');
    const g = SS.gather({ target: 't', learnLines: 3, example: false, problems: [] });
    ok(g.learnLines === 3, 'gather: hands the count of the Learn lines to the plan');
    const st = SS.step(SS.init(lines), { type: 'start' });
    const at = SS.step(SS.step(st.state, { type: 'review-done', results: [] }).state, { type: 'example-seen' });
    ok(same(SS.step(st.state, { type: 'review-done', results: [] }).effects, [{ type: 'example', skill: 't' }]) && SS.view(at.state).step === 'practice', 'flow: the Learn step with lines only shows and goes on as before');
  }
  // (c) no attempts yet -> a Finish problem first
  {
    const q = SS.plan(Object.assign({}, FULL, { hasAttempts: false }));
    ok(q.firstSeen === true && q.practice[0].finish === true && q.practice[0].key === 'a1' && q.practice.slice(1).every((x) => !x.finish), 'plan: no attempts yet -> practice problem 1 is a Finish problem, and only problem 1');
    ok(q.finish.wanted && q.finish.given && q.practice.length === 4 && q.practice.every((x) => x.key !== q.exit.key), 'plan: the Finish problem is one of the 4, never the exit problem');
    ok(same(q.practice.slice(1).map((x) => x.level), [2, 2, 3]), 'plan: after the Finish problem the rest builds up');
    const none = SS.plan(Object.assign({}, FULL, { hasAttempts: false, practiceProblems: NINE.map((c) => Object.assign({}, c, { finish: false })) }));
    ok(none.firstSeen === true && none.practice.every((x) => !x.finish) && none.finish.given === false && none.finish.reason === 'no-line-1', 'plan: no problem with a line 1 to give -> no Finish problem, still first seen');
    const st = SS.init(q), sum = SS.teacherSummary(st);
    ok(sum.firstSeenToday === true && /first seen in the app today/.test(SS.teacherWords(sum).details) && /first seen in the app today/.test(SS.teacherWords(sum).tutor[0]), 'teacher: "first seen in the app today"');
    ok(!/first seen/.test(SS.teacherWords(SS.teacherSummary(SS.init(p))).details), 'teacher: not "first seen" for a skill with attempts');
  }
  // fewer problems available -> fewer practice problems
  {
    const q = SS.plan(Object.assign({}, FULL, { practiceProblems: NINE.slice(0, 3) }));
    ok(q.ok && q.practice.length === 2 && q.exit && q.kind === 'short' && q.skipped.some((x) => x.step === 'practice' && x.reason === 'fewer-problems'), 'plan: 3 problems left -> 2 practice problems and the exit question');
  }
  // (d) no related done skill
  {
    const q = SS.plan(Object.assign({}, FULL, { relatedDone: [] }));
    ok(q.ok && !ids(q).includes('mixed') && q.mixed.length === 0 && q.skipped.some((x) => x.step === 'mixed' && x.reason === 'no-related-done'), 'plan: no mixed problem without a done related skill');
    ok(same(ids(q), ['review', 'learn', 'practice', 'exit', 'done']) && q.kind === 'full', 'plan: the other steps stay');
    const q2 = SS.plan(Object.assign({}, FULL, { relatedDone: [{ skill: 'r1', problems: [] }, { skill: 'r2', problems: [{ key: 'r2-a', level: 2, skills: ['r2'] }] }] }));
    ok(q2.mixed.length === 1 && q2.mixed[0].skill === 'r2' && q2.mixed[0].done === true, 'plan: the nearest related skill has no problem left -> the next one');
    const q3 = SS.plan(Object.assign({}, FULL, { relatedDone: [{ skill: 'r1', problems: [{ key: 'both', level: 2, skills: ['r1', 't'] }] }] }));
    ok(q3.mixed.length === 0 && q3.skipped.some((x) => x.step === 'mixed' && x.reason === 'no-related-problem'), 'plan: a problem that also lists the target skill is not a mixed problem');
    const q4 = SS.plan(Object.assign({}, FULL, { relatedDone: [{ skill: 'r1', problems: ['r1-a'] }], solved: ['r1-a'] }));
    ok(q4.mixed.length === 0, 'plan: a mixed problem is never one solved this visit');
    // step C2: a done skill gives a second problem before a skill not done yet gives its first; a problem that uses the
    // target skill in a step is passed over; a story only when there is no plain one
    const K = (key, skill, more) => Object.assign({ key, level: 1, skills: [skill] }, more || {}), openB = { skill: 'o1', done: false, problems: [K('o1-a', 'o1')] }, openC = { skill: 'o2', done: false, problems: [K('o2-a', 'o2')] };
    const m1 = SS.plan(Object.assign({}, FULL, { relatedDone: [{ skill: 'r1', done: true, problems: [K('r1-a', 'r1'), K('r1-b', 'r1')] }, openB] })).mixed;
    ok(same(m1.map((x) => [x.skill, x.done]), [['r1', true], ['r1', true]]), 'plan: a second problem of a done skill before one of a skill not done yet');
    const m2 = SS.plan(Object.assign({}, FULL, { relatedDone: [{ skill: 'r1', done: true, problems: [K('r1-a', 'r1')] }, openB, openC] })).mixed;
    ok(same(m2.map((x) => [x.key, x.done]), [['r1-a', true], ['o1-a', false]]), 'plan: then a skill open now, marked as not done');
    const m3 = SS.plan(Object.assign({}, FULL, { relatedDone: [openB, openC] })).mixed;
    ok(same(m3.map((x) => x.key), ['o1-a', 'o2-a']), 'plan: nothing done yet: two skills open now');
    const m4 = SS.plan(Object.assign({}, FULL, { relatedDone: [{ skill: 'r1', problems: [K('r1-a', 'r1'), K('r1-b', 'r1', { level: 2 })] }], usesTarget: (key) => key === 'r1-a' })).mixed;
    ok(same(m4.map((x) => x.key), ['r1-b']), 'plan: a problem that uses the target skill in a step is not mixed in');
    const m5 = SS.plan(Object.assign({}, FULL, { relatedDone: [{ skill: 'r1', problems: [K('r1-s', 'r1', { story: true }), K('r1-g', 'r1', { guess: true }), K('r1-p', 'r1', { level: 2 })] }] }), { config: { interleave: 1 } }).mixed;
    ok(same(m5.map((x) => x.key), ['r1-p']), 'plan: a plain problem that takes work before a story or one a guess can answer');
    // the Learn step's lines and picture are held back beside a problem they could give away: a problem that leaves them on
    // the page is mixed in first, of the same skill, short and plain; with none, the best one as before
    const three = (more) => ({ skill: 'r1', done: true, problems: [K('r1-a', 'r1'), K('r1-b', 'r1', { level: 2 }), K('r1-c', 'r1', more)] }), one = { config: { interleave: 1 } }, asked = [];
    const mix1 = (rel, clear) => SS.plan(Object.assign({}, FULL, { relatedDone: [rel], learnClear: clear }), one).mixed.map((x) => x.key);
    ok(same(mix1(three({ level: 3 }), () => true), ['r1-a']), 'plan, learnClear: every problem leaves the Learn step whole: the short one, as before');
    ok(same(mix1(three({ level: 3 }), (key, plan) => { asked.push(plan); return key !== 'r1-a'; }), ['r1-b']), 'plan, learnClear: a short problem that would hold the Learn picture back gives way to the next one of its skill');
    ok(asked.length > 0 && asked.every((x) => typeof x.exit === 'string' && Array.isArray(x.practice) && x.practice.length > 0 && x.practice.every((k) => typeof k === 'string')), 'plan, learnClear is told the practice problems and the last question (keys only)', asked[0]);
    ok(same(mix1(three({ level: 3 }), (key) => key === 'r1-c'), ['r1-a']) && same(mix1(three({ story: true }), (key) => key === 'r1-c'), ['r1-a']), 'plan, learnClear: never for a hard problem or a story: the short one stays');
    ok(same(mix1(three({ level: 3 }), () => false), ['r1-a']), 'plan, learnClear: none leaves it whole: the short one stays (the page then holds the picture back)');
    const both = SS.plan(Object.assign({}, FULL, { relatedDone: [three({})], learnClear: (key) => key === 'r1-b' })).mixed.map((x) => x.key);
    ok(both.length === 2 && both[0] === 'r1-b' && new Set(both).size === 2, 'plan, learnClear: a problem passed over is still there for the second place, never the same one twice', both);
    const picksOnly = { skill: 'r1', done: true, problems: [K('r1-g', 'r1', { guess: true }), K('r1-h', 'r1', { guess: true })] };
    const m6 = SS.plan(Object.assign({}, FULL, { relatedDone: [picksOnly, openB, openC] })).mixed;
    ok(same(m6.map((x) => x.key), ['o1-a', 'o2-a']), 'plan: a pick-one question (no steps to write) is not mixed in while a problem with steps is left, not even from a done skill');
    const m7 = SS.plan(Object.assign({}, FULL, { relatedDone: [picksOnly, openB] })).mixed;
    ok(m7.length === 2 && m7[0].key === 'o1-a' && m7[1].skill === 'r1', 'plan: ... and it is taken when nothing else is left');
    const q5 = SS.plan(Object.assign({}, FULL, { relatedDone: [{ skill: 't', problems: ['zz'] }] }));
    ok(q5.mixed.length === 0, 'plan: the target skill is never its own related skill');
  }
  // (e) one problem left -> it is the exit question, practice is skipped
  {
    const q = SS.plan(Object.assign({}, FULL, { practiceProblems: [cand('b2', 2)] }));
    ok(q.ok && q.exit.key === 'b2' && q.practice.length === 0 && !ids(q).includes('practice') && q.skipped.some((x) => x.step === 'practice' && x.reason === 'one-problem-left'), 'plan: one problem left -> the exit question, no practice');
    ok(same(ids(q), ['review', 'learn', 'mixed', 'exit', 'done']) && same(q.line, ['review', 'learn', 'practice', 'exit', 'done']), 'plan: the mixed problem still sits right before the exit question');
    const alone = SS.plan(Object.assign({}, FULL, { practiceProblems: [cand('b2', 2)], relatedDone: [] }));
    ok(same(ids(alone), ['review', 'learn', 'exit', 'done']) && same(alone.line, ['review', 'learn', 'exit', 'done']), 'plan: one problem left and nothing to mix in -> the line names 4 steps');
    const solvedAll = SS.plan(Object.assign({}, FULL, { solved: NINE.slice(1).map((c) => c.key) }));
    ok(solvedAll.ok && solvedAll.exit.key === 'a1' && solvedAll.practice.length === 0, 'plan: every problem but one solved this visit -> the same');
  }
  // none left
  {
    const q = SS.plan(Object.assign({}, FULL, { practiceProblems: [] }));
    ok(q.ok === false && q.reason === 'no-problems', 'plan: no problem left -> no session');
    ok(SS.plan(Object.assign({}, FULL, { solved: NINE.map((c) => c.key) })).ok === false, 'plan: every problem solved this visit -> no session');
    ok(SS.plan({}).ok === false && SS.plan({}).reason === 'no-target' && SS.plan().ok === false && SS.plan({ target: null }).ok === false, 'plan: no target -> no session');
    const st = SS.init(q), r = SS.step(st, { type: 'start' });
    ok(st.phase === 'none' && r.effects.length === 0 && same(r.state, st) && SS.view(st).ok === false && SS.teacherSummary(st) === null && SS.closing(st).sentence === null, 'flow: a plan that is not ok starts nothing');
  }
  // the exit question is new: never seen this visit; seen ones can still be practiced
  {
    const seen = ['b1', 'b2', 'b3', 'a1', 'a2', 'a3', 'c1', 'c2'];
    const q = SS.plan(Object.assign({}, FULL, { seen }));
    ok(q.exit.key === 'c3' && q.practice.length === 4 && q.practice.every((x) => x.key !== 'c3'), 'plan: the exit question is the one problem not seen this visit');
    const all = SS.plan(Object.assign({}, FULL, { seen: NINE.map((c) => c.key) }));
    ok(all.ok && all.exit === null && !ids(all).includes('exit') && all.practice.length === 4 && all.skipped.some((x) => x.step === 'exit' && x.reason === 'seen-this-visit'), 'plan: every problem seen -> practice, and no exit question');
    ok(same(all.line, ['review', 'learn', 'practice', 'done']) && same(ids(all).slice(-2), ['mixed', 'done']), 'plan: with no exit question the session ends after practice');
    const st = run(SS.init(all), [{ type: 'start' }, { type: 'review-done', results: [] }, { type: 'example-seen' }].concat(all.practice.concat(all.mixed).reduce((a, x) => a.concat([{ type: 'problem-done', key: x.key, alone: true }, { type: 'next' }]), []))).state;
    const cl = SS.closing(st);
    ok(st.phase === 'done' && cl.finished && cl.exit === null && cl.sentence === null && cl.extra === null, 'closing: with no exit question it says nothing about it');
    ok(SS.teacherSummary(st).exit === null && SS.teacherSummary(st).confidence === null, 'teacher: no exit result without an exit question');
    const flagged = SS.plan(Object.assign({}, FULL, { practiceProblems: NINE.map((c) => Object.assign({}, c, { seen: c.key !== 'b2' })) }));
    ok(flagged.exit.key === 'b2', 'plan: "seen" can also come on the candidates');
  }
  // an exit problem given by the page
  {
    const q = SS.plan(Object.assign({}, FULL, { exitProblem: 'c1' }));
    ok(q.exit.key === 'c1' && q.practice.every((x) => x.key !== 'c1') && q.practice.length === 4, 'plan: an exit problem given by the page is used, and kept out of practice');
    ok(SS.plan(Object.assign({}, FULL, { exitProblem: null })).exit === null, 'plan: exitProblem null -> no exit question');
    ok(SS.plan(Object.assign({}, FULL, { exitProblem: 'c1', seen: ['c1'] })).exit === null && SS.plan(Object.assign({}, FULL, { exitProblem: 'c1', solved: ['c1'] })).exit === null, 'plan: a given exit problem seen or solved this visit is refused');
    ok(SS.plan(Object.assign({}, FULL, { exitProblem: 'new-one' })).exit.key === 'new-one', 'plan: a given exit problem need not be a candidate');
    const seenFlag = SS.plan(Object.assign({}, FULL, { exitProblem: 'b1', practiceProblems: NINE.slice(0, 4).map((c) => Object.assign({}, c, { seen: c.key === 'b1' })) }));
    ok(seenFlag.exit === null && seenFlag.practice.length === 4 && seenFlag.practice.some((x) => x.key === 'b1'), 'plan: a given exit problem marked seen is refused and stays a practice problem');
    ok(SS.plan(Object.assign({}, FULL, { exitProblem: undefined })).exit !== null, 'plan: exitProblem left out -> the plan picks');
  }
  // a problem a guess can answer is the exit question only when there is nothing else
  {
    const mix = NINE.map((c) => Object.assign({}, c, { guess: c.level === 2 }));
    const q = SS.plan(Object.assign({}, FULL, { practiceProblems: mix }));
    ok(q.exit.guess === false && q.exit.level !== 2, 'plan: the exit question is not a pick-one problem when the skill has others');
    const allGuess = NINE.map((c) => Object.assign({}, c, { guess: true }));
    const g = SS.plan(Object.assign({}, FULL, { practiceProblems: allGuess }));
    ok(g.exit && g.exit.guess === true && SS.teacherSummary(SS.init(g)).exitGuess === true, 'plan: only pick-one problems -> the exit question is marked');
    const never = SS.plan(Object.assign({}, FULL, { practiceProblems: allGuess }), { config: { exit: { guessable: 'never' } } });
    ok(never.ok && never.exit === null && never.skipped.some((x) => x.step === 'exit' && x.reason === 'only-guessable'), 'plan: with exit.guessable "never" there is then no exit question');
  }
  // main-skill problems come first; keys given as plain strings work
  {
    const q = SS.plan(Object.assign({}, FULL, { practiceProblems: [cand('side', 2, { main: false })].concat(NINE) }));
    ok(q.exit.key !== 'side' && q.practice.every((x) => x.key !== 'side'), 'plan: a problem that only also uses the skill is taken last');
    const plain = SS.plan({ target: 't', hasAttempts: true, practiceProblems: ['p1', 'p2', 'p3', 'p3', 'p4', 'p5', 'p6'], seed: 3 });
    ok(plain.ok && plain.practice.length === 4 && plain.exit && new Set(plain.practice.map((x) => x.key).concat([plain.exit.key])).size === 5, 'plan: plain keys, a repeated key counted once');
  }
  // config overrides: every number
  {
    const q = SS.plan(FULL, { config: { review: 1, practice: 2, interleave: 2, levels: { practice: [3], exit: 3, mixed: 1 } } });
    ok(q.review.count === 1 && q.practice.length === 2 && q.practice.every((x) => x.level === 3) && q.exit.level === 3, 'config: review 1, practice 2 at level 3, exit at level 3');
    ok(q.mixed.length === 2 && q.mixed[0].key === 'r1-a' && q.mixed[1].skill === 'r2', 'config: two mixed problems, one per related skill, at level 1');
    ok(same(ids(q), ['review', 'learn', 'practice', 'mixed', 'exit', 'done']) && q.kind === 'full', 'config: still one mixed step right before the exit question');
    const off = SS.plan(FULL, { config: { review: 0, practice: 0, interleave: 0 } });
    ok(same(ids(off), ['learn', 'exit', 'done']) && off.kind === 'short', 'config: review, practice and the mixed problem can be switched off');
    const order = SS.plan(FULL, { config: { steps: ['learn', 'mixed', 'review', 'exit', 'practice'] } });
    ok(same(ids(order), ['learn', 'review', 'mixed', 'exit', 'practice', 'done']), 'config: the steps order is config; the mixed problem still sits right before the exit question');
    const line = SS.plan(FULL, { config: { line: { max: 3 } } });
    ok(line.line.length === 3, 'config: the line length');
    const hide = SS.plan(FULL, { config: { exit: { hide: ['hint'], ask: 'required', unfinishedTries: 0 } } });
    ok(same(hide.rules.hide, ['hint']) && hide.rules.ask === 'required' && hide.rules.unfinishedTries === 0, 'config: the hide list and the exit rules travel with the plan');
  }
}

// ---------------------------------------------------------------- 3. the flow: a whole session
const HIDE = ['hint', 'example', 'whats-next', 'whats-next-idle', 'explore', 'picture-cards', 'coach', 'find'];
function toExit(plan, opts) {
  // a student who does everything alone, up to the exit question on screen
  let st = SS.init(plan);
  const evs = [{ type: 'start' }];
  if (plan.review) evs.push({ type: 'review-done', results: [{ id: 'old-1', ok: true }, { id: 'old-2', ok: false }].slice(0, plan.review.count) });
  if (plan.learn) evs.push({ type: 'example-seen' });
  plan.practice.concat(plan.mixed).forEach((x) => { evs.push({ type: 'problem-done', key: x.key, alone: !(opts && opts.help), skill: x.skill }); evs.push({ type: 'next' }); });
  return run(st, evs);
}
{
  const plan = SS.plan(Object.assign({}, FULL, { hasAttempts: false }));
  let st = SS.init(plan);
  ok(st.phase === 'ready' && SS.view(st).step === null && SS.view(st).line.every((x) => x.state === 'todo') && SS.view(st).hide.length === 0, 'flow: ready, nothing started');
  ok(same(SS.step(st, { type: 'next' }).state, st) && same(SS.step(st, { type: 'stop' }).state, st) && same(SS.step(st, { type: 'problem-done', alone: true }).state, st), 'flow: before the start, other events change nothing');
  let r = SS.step(st, { type: 'start' });
  ok(same(r.effects, [{ type: 'review', count: 2 }]) && SS.view(r.state).step === 'review' && SS.view(r.state).lineAt === 1 && SS.view(r.state).lineOf === 5, 'flow: start -> the review, step 1 of 5');
  ok(same(SS.step(r.state, { type: 'example-seen' }).state, r.state) && same(SS.step(r.state, { type: 'exit-checked', ok: true }).state, r.state), 'flow: an event that does not fit the step changes nothing');
  r = SS.step(r.state, { type: 'review-done', results: [{ id: 'old-1', ok: true }, { id: 'old-2', ok: false, text: 'x = 4' }] });
  ok(same(r.effects, [{ type: 'example', skill: 't' }]) && same(r.state.review.results, [{ id: 'old-1', ok: true }, { id: 'old-2', ok: false }]), 'flow: review-done -> the worked example; only ids and true / false are kept');
  r = SS.step(r.state, { type: 'example-seen' });
  ok(r.effects.length === 1 && r.effects[0].type === 'problem' && r.effects[0].role === 'practice' && r.effects[0].finish === true && r.effects[0].n === 1 && r.effects[0].m === 6 && r.effects[0].key === plan.practice[0].key, 'flow: the Finish problem first, problem 1 of 6');
  let v = SS.view(r.state);
  ok(v.step === 'practice' && v.problem.finish === true && v.problem.finished === false && v.next === 'leave' && v.hide.length === 0 && v.lineAt === 3, 'view: practice, line 1 done, the usual help all there');
  ok(same(v.line.map((x) => x.state), ['done', 'done', 'now', 'todo', 'todo']) && v.line.every((x) => /^ss-step-/.test(x.key)), 'view: the progress line');
  // a Finish problem counts as with help, whatever the page says
  r = SS.step(r.state, { type: 'problem-done', key: plan.practice[0].key, alone: true, skill: 't' });
  ok(same(r.effects, [{ type: 'next-ready' }]) && SS.view(r.state).problem.finished === true && SS.view(r.state).next === 'go-on' && SS.view(r.state).n === 1, 'flow: problem-done marks it finished and waits for "next"');
  ok(SS.teacherSummary(r.state).practice.helped === 1 && SS.teacherSummary(r.state).practice.alone === 0 && SS.teacherSummary(r.state).practice.lineOneDone === true, 'teacher: the Finish problem counts as with help');
  ok(same(SS.step(r.state, { type: 'problem-done', key: plan.practice[0].key, alone: false }).state, r.state), 'flow: the same problem done twice counts once');
  const shown = [plan.practice[0].key];
  for (let i = 1; i < 4; i++) {
    r = SS.step(r.state, { type: 'next' });
    ok(r.effects.length === 1 && r.effects[0].type === 'problem' && r.effects[0].key === plan.practice[i].key && r.effects[0].n === i + 1 && r.effects[0].finish === false, 'flow: practice problem ' + (i + 1));
    shown.push(r.effects[0].key);
    r = SS.step(r.state, { type: 'problem-done', key: plan.practice[i].key, alone: i !== 2, skill: 't' });
  }
  r = SS.step(r.state, { type: 'next' });
  // (step C2: two mixed problems, so six in all)
  ok(r.effects[0].role === 'mixed' && r.effects[0].skill === 'r1' && r.effects[0].n === 5 && r.effects[0].m === 6 && SS.view(r.state).step === 'mixed' && SS.view(r.state).lineStep === 'practice', 'flow: the mixed problems come after the last practice problem, still under "Practice"');
  ok(SS.view(r.state).hide.length === 0 && SS.view(r.state).problem.other === false, 'view: nothing hidden on a mixed problem; it is from a finished skill');
  ok(SS.exitMixed(r.state) === false, 'exitMixed: not before the mixed problems are finished');
  r = SS.step(r.state, { type: 'problem-done', key: plan.mixed[0].key, alone: true, skill: 'r1' });
  r = SS.step(r.state, { type: 'next' });
  ok(r.effects[0].role === 'mixed' && r.effects[0].skill === 'r2' && r.effects[0].n === 6 && r.effects[0].m === 6 && SS.exitMixed(r.state) === false, 'flow: then the second one');
  const leftOne = SS.step(r.state, { type: 'next' });
  ok(leftOne.effects[0].role === 'exit' && SS.exitMixed(leftOne.state) === false, 'exitMixed: a mixed problem left unfinished: the exit question is no mixed solve');
  r = SS.step(r.state, { type: 'problem-done', key: plan.mixed[1].key, alone: false, skill: 'r2' });
  r = SS.step(r.state, { type: 'next' });
  ok(same(r.effects, [{ type: 'problem', key: plan.exit.key, skill: 't', role: 'exit', finish: false, n: 1, m: 1 }]) && SS.exitMixed(r.state) === true, 'flow: then the exit question, right after the mixed problems: a mixed solve (with help on them or not)');
  {
    const none = SS.plan(Object.assign({}, FULL, { relatedDone: [] }));
    ok(SS.exitMixed(toExit(none).state) === false && SS.exitMixed(null) === false, 'exitMixed: never without a mixed problem');
    const openOnly = SS.init(SS.plan(Object.assign({}, FULL, { hasAttempts: true, reviewDue: 0, example: false, practiceProblems: [cand('b1', 2)], relatedDone: [{ skill: 'o1', done: false, problems: ['o1-a'] }] })));
    ok(SS.view(SS.step(openOnly, { type: 'start' }).state).problem.other === true, 'view: a mixed problem of a skill not done yet says so (the page\'s note)');
  }
  ok(shown.indexOf(plan.exit.key) < 0, 'flow: the exit problem was never a practice problem');
  const atExit = r.state;
  v = SS.view(atExit);
  // the hide list is on until the first Check
  ok(v.step === 'exit' && same(v.hide, HIDE) && same(v.keep, ['glossary', 'read-aloud']), 'view: until the first Check the help is hidden; the glossary and read aloud stay');
  ok(!v.hide.includes('glossary') && !v.hide.includes('read-aloud'), 'view: reading help is never on the hide list');
  ok(v.exit && v.exit.decided === false && v.exit.ok === null && v.exit.confidence === null && v.exit.canPick && v.exit.canSkip && v.exit.checkNow === true && v.canNext === false, 'view: the exit question waits for a Check; "How sure are you?" does not hold it back (step Q6)');
  ok(same(v.exit.choices.map((c) => c.level), ['very', 'kind', 'not-very']) && same(v.exit.choices.map((c) => c.key), ['ss-sure-very', 'ss-sure-kind', 'ss-sure-not-very']), 'view: the three confidence picks');
  ok(same(SS.step(atExit, { type: 'next' }).state, atExit), 'flow: no way past the exit question before it is decided (Check, or "I\'d like hints")');
  // step Q6, changed on purpose: the first Check counts with "how sure" blank
  r = SS.step(atExit, { type: 'exit-press' });
  ok(same(r.effects, [{ type: 'check' }]) && r.state.exit.asked === false && r.state.exit.confidence === null, 'exit: Check with no pick checks at once');
  // (ask: 'once', the older setting) a press with no pick asks once and checks nothing
  const onceExit = toExit(SS.plan(FULL, { config: { exit: { ask: 'once' } } })).state;
  ok(SS.view(onceExit).exit.checkNow === false, 'config: ask "once" -> Check waits for a pick or for the question');
  r = SS.step(onceExit, { type: 'exit-press' });
  ok(same(r.effects, [{ type: 'ask-confidence', key: 'ss-sure-first' }]) && r.state.exit.decided === false && SS.view(r.state).exit.asked === true && SS.view(r.state).exit.checkNow === true && same(SS.view(r.state).hide, HIDE), 'exit: Check with no pick asks "How sure are you?" once, and nothing is checked');
  ok(same(SS.step(r.state, { type: 'exit-press' }).effects, [{ type: 'check' }]), 'exit: the next press checks anyway (she is never held)');
  r = SS.step(atExit, { type: 'confidence', level: 'kind' });
  ok(same(r.effects, [{ type: 'confidence', level: 'kind' }]) && SS.view(r.state).exit.confidence === 'kind' && SS.view(r.state).exit.checkNow === true && same(SS.view(r.state).hide, HIDE), 'exit: a pick is kept; the help stays hidden');
  ok(same(SS.step(r.state, { type: 'exit-press' }).effects, [{ type: 'check' }]), 'exit: with a pick, Check checks');
  ok(same(SS.step(atExit, { type: 'confidence', level: 'certain' }).state, atExit), 'exit: an unknown confidence is not kept');
  r = SS.step(r.state, { type: 'confidence', level: 'not-very' });
  ok(r.state.exit.confidence === 'not-very', 'exit: she can change her pick before Check');
  // a line the engine cannot read, an empty sheet and (once) unfinished work do not decide
  let g = SS.step(r.state, { type: 'exit-checked', ok: false, verdict: 'unreadable' });
  ok(same(g.effects, [{ type: 'exit-again', reason: 'unreadable', key: 'ss-exit-unread' }]) && g.state.exit.decided === false && same(SS.view(g.state).hide, HIDE), 'exit: an unreadable line never decides');
  g = SS.step(g.state, { type: 'exit-checked', ok: false, verdict: 'unreadable' });
  ok(g.state.exit.decided === false, 'exit: ... however often');
  g = SS.step(g.state, { type: 'exit-checked', ok: false, verdict: 'empty' });
  ok(g.state.exit.decided === false && g.effects[0].reason === 'empty', 'exit: an empty sheet is not a Check');
  g = SS.step(g.state, { type: 'exit-checked', ok: false, verdict: 'unfinished' });
  ok(same(g.effects, [{ type: 'exit-again', reason: 'unfinished', key: 'ss-exit-unfinished' }]) && g.state.exit.decided === false && same(SS.view(g.state).hide, HIDE), 'exit: every line right but not finished -> one more try, help still hidden');
  const twice = SS.step(g.state, { type: 'exit-checked', ok: false, verdict: 'unfinished' });
  ok(twice.state.exit.decided === true && twice.state.exit.ok === false, 'exit: unfinished a second time decides: not yet');
  // the first Check decides
  r = SS.step(g.state, { type: 'exit-checked', ok: false, verdict: 'not-yet' });
  ok(same(types(r.effects), ['exit-decided', 'unhide', 'next-ready']) && r.effects[0].ok === false && r.effects[0].skipped === false, 'exit: the first Check decides');
  v = SS.view(r.state);
  ok(v.hide.length === 0 && v.exit.decided === true && v.exit.ok === false && v.exit.canPick === false && v.exit.canSkip === false && v.canNext === true && v.problem.finished === false, 'view: after the first Check the hide list is off and the usual feedback returns');
  const decided = r.state;
  // a later Check never changes it, nor a later pick, nor "I'd like hints"
  r = SS.step(decided, { type: 'exit-checked', ok: true, verdict: 'right' });
  ok(r.state.exit.ok === false && r.state.exit.decided === true && r.state.exit.fixed === true && r.effects.length === 0, 'exit: a later Check never changes the result (she fixed it: kept apart)');
  ok(SS.teacherSummary(r.state).exit.ok === false && SS.closing(r.state).exit === 'not-yet' && SS.view(r.state).exit.ok === false && SS.view(r.state).problem.finished === true, 'exit: the result stays as first checked everywhere');
  ok(SS.step(decided, { type: 'problem-done', key: plan.exit.key, alone: false }).state.exit.ok === false, 'exit: solving it afterwards never changes the result');
  ok(SS.step(decided, { type: 'confidence', level: 'very' }).state.exit.confidence === 'not-very', 'exit: the pick is fixed once checked');
  ok(same(SS.step(decided, { type: 'exit-skip' }).state, decided) && same(SS.step(decided, { type: 'exit-press' }).state, decided), 'exit: "I\'d like hints" and the confidence ask are over once checked');
  ok(same(SS.step(decided, { type: 'exit-skip', verdict: 'right' }).state, decided), 'exit: ... whatever is on the sheet then');
  r = SS.step(r.state, { type: 'next' });
  ok(same(r.effects, [{ type: 'closing' }]) && r.state.phase === 'done' && SS.view(r.state).step === 'done' && same(SS.view(r.state).line.map((x) => x.state), ['done', 'done', 'done', 'done', 'now']), 'flow: then the closing screen');
  ok(SS.view(r.state).canStop === false && SS.view(r.state).canNext === false && SS.view(r.state).hide.length === 0, 'view: nothing to stop or hide on the closing screen');
  ok(same(SS.step(r.state, { type: 'next' }).state, r.state) && same(SS.step(r.state, { type: 'stop' }).state, r.state) && same(SS.step(r.state, { type: 'start' }).state, r.state), 'flow: the closing screen stays until "close"');
  const closed = SS.step(r.state, { type: 'close' });
  ok(same(closed.effects, [{ type: 'closed' }]) && closed.state.phase === 'closed' && SS.closing(closed.state).finished === true && same(SS.step(closed.state, { type: 'start' }).state, closed.state), 'flow: close ends the session for good');
  ok(same(SS.teacherSummary(closed.state), Object.assign({}, SS.teacherSummary(r.state))), 'teacher: the summary is the same after close');

  // right on the first Check; solved exit through problem-done alone; "I'd like hints"
  r = SS.step(atExit, { type: 'exit-checked', ok: true });
  ok(r.state.exit.decided && r.state.exit.ok === true && r.state.exit.confidence === null && SS.view(r.state).hide.length === 0 && SS.view(r.state).problem.finished === true, 'exit: right on the first Check (ok alone, with no verdict and no pick)');
  r = SS.step(atExit, { type: 'problem-done', key: plan.exit.key, alone: true });
  ok(r.state.exit.decided && r.state.exit.ok === true && types(r.effects)[0] === 'exit-decided', 'exit: the page reporting the exit problem finished is its first Check');
  r = SS.step(atExit, { type: 'exit-skip' });
  ok(same(types(r.effects), ['exit-decided', 'unhide', 'next-ready']) && r.effects[0].skipped === true && r.state.exit.ok === false && SS.view(r.state).hide.length === 0, 'exit: "I\'d like hints" on an empty sheet counts as not yet, and the help comes back');
  ok(SS.closing(r.state).sentence === 'ss-close-notyet' && SS.teacherSummary(r.state).exit.ok === false && SS.teacherSummary(r.state).exitSkipped === true, 'exit: "I\'d like hints" on the closing screen and for the teacher');
  // step Q6: with lines typed it runs the first check, and what the engine says is the result (never "skipped" over real
  // work); work that is not finished, a line that can't be read and an empty sheet have no result to keep: hints first
  [['right', true, false], ['not-yet', false, false], ['unfinished', false, true], ['unreadable', false, true], ['empty', false, true]].forEach((c) => {
    const h = SS.step(atExit, { type: 'exit-skip', verdict: c[0] });
    ok(same(h.effects, [{ type: 'exit-decided', ok: c[1], skipped: c[2] }, { type: 'unhide' }, { type: 'next-ready' }]) && h.state.exit.ok === c[1] && h.state.exit.skipped === c[2] && SS.view(h.state).hide.length === 0 && SS.view(h.state).canNext === true, 'exit: "I\'d like hints" over ' + c[0] + ' work: decided, ' + (c[2] ? 'hints asked first' : c[1] ? 'solved on the first check' : 'not yet on the first check'));
    ok(SS.closing(h.state).sentence === (c[1] ? 'ss-close-right' : 'ss-close-notyet'), 'exit: ... and the closing sentence says the same (' + c[0] + ')');
    const w = SS.teacherWords(SS.teacherSummary(h.state)).tutor.join(' ');
    ok(w.indexOf('Exit question: ' + (c[2] ? 'not yet (the student asked for hints first).' : c[1] ? 'solved on the first check.' : 'not yet on the first check.')) >= 0 && !/Not sure yet/.test(w), 'teacher: ... and so does the tutor view\'s line, with no button name that is gone (' + c[0] + '): ' + w);
    ok(SS.step(h.state, { type: 'exit-checked', ok: true, verdict: 'right' }).state.exit.ok === c[1], 'exit: ... kept after a later Check (' + c[0] + ')');
  });
  // exit rules by config
  const strict = toExit(SS.plan(FULL, { config: { exit: { ask: 'required', unfinishedTries: 0 } } })).state;
  r = SS.step(strict, { type: 'exit-press' });
  ok(r.effects[0].type === 'ask-confidence' && SS.step(r.state, { type: 'exit-press' }).effects[0].type === 'ask-confidence' && SS.view(r.state).exit.checkNow === false, 'config: ask "required" -> no Check until she picks');
  ok(SS.step(SS.step(r.state, { type: 'confidence', level: 'very' }).state, { type: 'exit-press' }).effects[0].type === 'check', 'config: ... then Check checks');
  ok(SS.step(strict, { type: 'exit-checked', ok: false, verdict: 'unfinished' }).state.exit.decided === true, 'config: unfinishedTries 0 -> the very first Check decides');
  const easy = toExit(SS.plan(FULL, { config: { exit: { ask: 'optional', hide: [] } } })).state;
  ok(SS.step(easy, { type: 'exit-press' }).effects[0].type === 'check' && SS.view(easy).hide.length === 0, 'config: ask "optional" never asks; an empty hide list hides nothing');
}

// ---------------------------------------------------------------- 4. exitVerdict: the engine's result, read for the exit question
{
  const text = 'Solve 2(x + 3) = 14';
  ok(SS.exitVerdict(S.check(text, ['2x + 6 = 14', '2x = 8', 'x = 4'])) === 'right', 'exitVerdict: finished, every line right');
  ok(SS.exitVerdict(S.check(text, ['2x + 6 = 14', '2x = 8'])) === 'unfinished', 'exitVerdict: right so far, not finished');
  ok(SS.exitVerdict(S.check(text, ['2x + 3 = 14', '2x = 11', 'x = 5.5'])) === 'not-yet', 'exitVerdict: a flagged line');
  ok(SS.exitVerdict(S.check(text, ['2x + 6 = 14', '2x = ='])) === 'unreadable', 'exitVerdict: a line the engine cannot read');
  ok(SS.exitVerdict(S.check(text, [''])) === 'empty' && SS.exitVerdict(S.check(text, [])) === 'empty' && SS.exitVerdict(null) === 'empty', 'exitVerdict: nothing written');
  ok(SS.exitVerdict(S.check(text, ['x = 4'])) === 'right', 'exitVerdict: the answer alone is finished');
  // a story with only its final answer written: the engine flags nothing and says "Write the equation first"
  // ('need-equation'). That is not finished work, never "not yet" (skeptic review, Part 2).
  const story = D.problems.find((p) => p.story && p.skills.indexOf('lin-create-equation') >= 0), last = (p) => p.solution[p.solution.length - 1];
  const alone = S.check(story.target, [last(story)], { word: true });
  ok(alone.ok && alone.state === 'need-equation' && alone.firstWrong < 0 && alone.firstUnreadable < 0, 'exitVerdict: a story\'s answer alone is "need-equation" for the engine, with no line flagged');
  ok(SS.exitVerdict(alone) === 'unfinished', 'exitVerdict: a story\'s right answer typed alone is unfinished work, not "not yet"');
  ok(SS.exitVerdict({ ok: true, state: 'no-steps', firstWrong: -1, firstUnreadable: -1 }) === 'unfinished', 'exitVerdict: a line that is not a whole step (nothing flagged) is unfinished work too');
  ok(SS.exitVerdict({ ok: true, state: 'need-equation', firstWrong: 0, firstUnreadable: -1 }) === 'not-yet' && SS.exitVerdict({ ok: true, state: 'odd', firstWrong: -1, firstUnreadable: -1 }) === 'not-yet', 'exitVerdict: a flagged line is still "not yet", and so is a state it does not know');
  let stories = 0, notYet = 0;
  D.problems.forEach((p) => {
    if (!p.story) return;
    const r = S.check(p.target, [last(p)], { word: true });
    if (r.state !== 'need-equation' || r.firstWrong >= 0) return;
    stories++;
    if (SS.exitVerdict(r) !== 'unfinished') notYet++;
  });
  ok(stories >= 100 && notYet === 0, 'exitVerdict: for every bank story whose answer alone the engine does not flag (' + stories + '), the answer alone is unfinished work');
  // the flow: that Check asks again and decides nothing; the full solution afterwards decides "right"
  const atExit = SS.step(toExit(SS.plan(FULL)).state, { type: 'confidence', level: 'very' }).state;
  let r = SS.step(atExit, { type: 'exit-checked', ok: false, verdict: SS.exitVerdict(alone) });
  ok(same(r.effects, [{ type: 'exit-again', reason: 'unfinished', key: 'ss-exit-unfinished' }]) && r.state.exit.decided === false && same(SS.view(r.state).hide, HIDE), 'exit: a story\'s answer typed alone, "Very sure", Check: one more try, nothing decided, the help still away');
  const again = SS.step(r.state, { type: 'exit-checked', ok: false, verdict: SS.exitVerdict(alone) });
  ok(again.state.exit.decided === true && again.state.exit.ok === false, 'exit: a second answer-only Check decides "not yet" (never a loop)');
  r = SS.step(r.state, { type: 'exit-checked', ok: true, verdict: SS.exitVerdict(S.check(story.target, story.solution, { word: true })) });
  ok(r.state.exit.decided === true && r.state.exit.ok === true && SS.closing(r.state).sentence === 'ss-close-right' && SS.teacherSummary(r.state).exit.ok === true && !SS.teacherSummary(r.state).tutorOnly.sureButNotYet,
    'exit: ... and the full solution after that one try decides "right": no "needs another look", no private line');
}

// ---------------------------------------------------------------- 5. Stop then Keep going at every step
{
  const plan = SS.plan(Object.assign({}, FULL, { hasAttempts: false }));
  const script = [{ type: 'start' }, { type: 'review-done', results: [{ id: 'old-1', ok: true }] }, { type: 'example-seen' }];
  plan.practice.concat(plan.mixed).forEach((x) => { script.push({ type: 'problem-done', key: x.key, alone: true, skill: x.skill }); script.push({ type: 'next' }); });
  script.push({ type: 'confidence', level: 'very' }, { type: 'exit-checked', ok: true, verdict: 'right' }, { type: 'next' });
  const straight = run(SS.init(plan), script);
  ok(straight.state.phase === 'done', 'stop: the script reaches the closing screen');
  let stops = 0;
  // stop after every prefix of the script, then keep going: the rest of the script ends the same way
  for (let cut = 1; cut < script.length; cut++) {
    const before = run(SS.init(plan), script.slice(0, cut));
    if (before.state.phase !== 'running') continue;
    stops++;
    const vb = SS.view(before.state);
    const stopped = SS.step(before.state, { type: 'stop' });
    const vs = SS.view(stopped.state);
    ok(stopped.state.phase === 'paused' && stopped.effects.length === 1 && stopped.effects[0].type === 'paused', 'stop at event ' + cut + ': paused');
    ok(vs.paused && vs.canKeepGoing && !vs.canStop && !vs.canNext && vs.hide.length === 0 && vs.step === vb.step && vs.lineAt === vb.lineAt && vs.n === vb.n, 'stop at event ' + cut + ': the place is kept, nothing is hidden while stopped');
    ok(stopped.effects[0].leaveProblem === (vb.step === 'exit' && !vb.exit.decided), 'stop at event ' + cut + ': an exit question not yet checked leaves the sheet');
    // while stopped, session events change nothing
    ['start', 'next', 'review-done', 'example-seen', 'confidence', 'exit-press', 'exit-checked', 'exit-skip', 'stop'].forEach((type) => {
      ok(same(SS.step(stopped.state, { type, level: 'very', ok: true, results: [] }).state, stopped.state), 'stop at event ' + cut + ': "' + type + '" changes nothing while stopped');
    });
    const back = SS.step(stopped.state, { type: 'keep-going' });
    const va = SS.view(back.state);
    ok(back.effects[0].type === 'resumed' && back.state.phase !== 'paused', 'keep going at event ' + cut + ': resumed');
    // the same step, unless the thing on screen was already finished: then the next thing, never the finished one again
    const finishedBefore = (vb.problem && vb.problem.finished && vb.step !== 'exit') || (vb.step === 'exit' && vb.exit.decided);
    if (finishedBefore) {
      ok(!(va.problem && vb.problem && va.problem.key === vb.problem.key), 'keep going at event ' + cut + ': a finished problem is not shown again');
    } else {
      ok(va.step === vb.step && va.lineAt === vb.lineAt && va.n === vb.n && same(va.problem, vb.problem) && same(va.hide, vb.hide), 'keep going at event ' + cut + ': the same step and the same problem');
      ok(back.effects.length === 2 && same(back.effects[1], before.effects.filter((e) => ['review', 'example', 'problem', 'closing'].includes(e.type)).pop()), 'keep going at event ' + cut + ': the same screen is shown again');
    }
    // and the session still ends the same way; no problem is served twice (a problem on screen may be shown again)
    const rest = finishedBefore && script[cut] && script[cut].type === 'next' ? script.slice(cut + 1) : script.slice(cut);
    const end = run(back.state, rest);
    ok(end.state.phase === 'done' && same(SS.closing(end.state), SS.closing(straight.state)) && same(SS.teacherSummary(end.state), SS.teacherSummary(straight.state)), 'keep going at event ' + cut + ': the session ends as it would have');
    const served = before.effects.concat(back.effects, end.effects).filter((e) => e.type === 'problem').map((e) => e.key);
    const firstDone = {};
    let again = false;
    before.effects.concat(back.effects, end.effects).forEach((e) => { if (e.type === 'problem' && firstDone[e.key]) again = true; });
    script.slice(0, cut).forEach((ev) => { if (ev.type === 'problem-done') firstDone[ev.key] = true; });
    back.effects.concat(end.effects).forEach((e) => { if (e.type === 'problem' && firstDone[e.key]) again = true; });
    ok(!again && new Set(served).size === plan.practice.length + plan.mixed.length + 1, 'keep going at event ' + cut + ': every problem served, none of the finished ones again');
  }
  ok(stops >= 12, 'stop: tried at every step (' + stops + ' places)');
  // stop twice, keep going when not stopped
  const mid = run(SS.init(plan), script.slice(0, 4)).state;
  ok(same(SS.step(mid, { type: 'keep-going' }).state, mid), 'keep going: nothing to resume when not stopped');
  // a problem solved outside the session while it was stopped is not served again
  {
    const stopped = run(SS.init(plan), script.slice(0, 3).concat([{ type: 'stop' }])).state;
    const k1 = plan.practice[0].key, k2 = plan.practice[1].key;
    let r = run(stopped, [{ type: 'problem-done', key: k1, alone: false }, { type: 'problem-done', key: k2, alone: true }, { type: 'keep-going' }]);
    ok(r.last.length === 2 && r.last[1].type === 'problem' && r.last[1].key === plan.practice[2].key, 'outside: problems solved while stopped are skipped on Keep going');
    ok(SS.teacherSummary(r.state).practice.alone === 1 && SS.teacherSummary(r.state).practice.helped === 1, 'outside: ... and still counted, alone or with help');
    // the exit question worked on outside is no longer new: it is left out, and the closing screen says nothing
    r = run(stopped, [{ type: 'outside', key: plan.exit.key }, { type: 'keep-going' }]);
    ok(r.state.exit.dropped === 'outside', 'outside: the exit question seen outside the session is left out');
    const end = run(r.state, plan.practice.concat(plan.mixed).reduce((a, x) => a.concat([{ type: 'problem-done', key: x.key, alone: true }, { type: 'next' }]), []));
    ok(end.state.phase === 'done' && SS.closing(end.state).sentence === null && SS.teacherSummary(end.state).exit === null && SS.teacherSummary(end.state).exitLeftOut === true, 'outside: then the session ends after practice, with nothing said about the exit question');
    ok(!end.effects.some((e) => e.type === 'problem' && e.role === 'exit'), 'outside: the exit question is never served');
    // stopped ON the exit question, helped outside, then Keep going: straight to the closing screen
    const atExit = toExit(plan).state;
    r = run(atExit, [{ type: 'stop' }, { type: 'outside', key: plan.exit.key }, { type: 'keep-going' }]);
    ok(r.state.phase === 'done' && same(types(r.last), ['resumed', 'closing']) && SS.closing(r.state).sentence === null, 'outside: help on the stopped exit question -> no result, the closing screen');
    ok(same(SS.step(atExit, { type: 'outside', key: plan.exit.key }).state, atExit), 'outside: has no meaning while the exit question is on screen');
  }
  // a student is never held on a problem: "next" leaves an unfinished practice problem
  {
    const st = run(SS.init(plan), script.slice(0, 3)).state;
    const r = SS.step(st, { type: 'next' });
    ok(r.effects[0].type === 'problem' && r.effects[0].key === plan.practice[1].key && SS.teacherSummary(r.state).practice.left === 1, 'flow: "next" on an unfinished practice problem leaves it (counted as left, never served again)');
    const end = run(r.state, [{ type: 'next' }, { type: 'next' }, { type: 'next' }, { type: 'next' }, { type: 'next' }]);   // (one more: two mixed problems since step C2)
    ok(SS.view(end.state).step === 'exit' && SS.teacherSummary(end.state).practice.left === 4 && SS.closing(end.state).practiced.length === 0, 'flow: leaving every problem still reaches the exit question; nothing counts as practiced');
  }
  // closing early
  {
    const st = run(SS.init(plan), script.slice(0, 5).concat([{ type: 'close' }])).state;
    ok(st.phase === 'closed' && SS.closing(st).finished === false && SS.teacherSummary(st).finished === false && SS.questCounts(st).finished === false, 'flow: closed early is not finished');
  }
}

// ---------------------------------------------------------------- 6. the closing sentence, every combination
{
  const plan = SS.plan(FULL), atExit = toExit(plan).state;
  const LEVELS = [null, 'very', 'kind', 'not-very'];
  const RESULTS = [
    { name: 'right', evs: [{ type: 'exit-checked', ok: true, verdict: 'right' }], exit: 'right' },
    { name: 'not yet', evs: [{ type: 'exit-checked', ok: false, verdict: 'not-yet' }], exit: 'not-yet' },
    { name: 'not yet, fixed after', evs: [{ type: 'exit-checked', ok: false, verdict: 'not-yet' }, { type: 'exit-checked', ok: true, verdict: 'right' }, { type: 'problem-done', key: plan.exit.key, alone: false }], exit: 'not-yet' },
    { name: 'unfinished twice', evs: [{ type: 'exit-checked', ok: false, verdict: 'unfinished' }, { type: 'exit-checked', ok: false, verdict: 'unfinished' }], exit: 'not-yet' },
    { name: 'unfinished, then right', evs: [{ type: 'exit-checked', ok: false, verdict: 'unfinished' }, { type: 'exit-checked', ok: true, verdict: 'right' }], exit: 'right' },
    { name: 'hints asked, nothing typed', evs: [{ type: 'exit-skip' }], exit: 'not-yet', skipped: true },
    { name: 'hints asked over right work', evs: [{ type: 'exit-skip', verdict: 'right' }], exit: 'right' },
    { name: 'hints asked over a slip', evs: [{ type: 'exit-skip', verdict: 'not-yet' }], exit: 'not-yet' },
    { name: 'hints asked in the middle', evs: [{ type: 'exit-skip', verdict: 'unfinished' }], exit: 'not-yet', skipped: true }
  ];
  let combos = 0;
  LEVELS.forEach((level) => RESULTS.forEach((res) => {
    combos++;
    const evs = (level ? [{ type: 'confidence', level }] : []).concat(res.evs, [{ type: 'next' }]);
    const st = run(atExit, evs).state, cl = SS.closing(st), sum = SS.teacherSummary(st), what = 'closing (' + (level || 'no pick') + ', ' + res.name + ')';
    ok(st.phase === 'done' && cl.finished === true, what + ': the closing screen');
    ok(cl.exit === res.exit && cl.sentence === (res.exit === 'right' ? 'ss-close-right' : 'ss-close-notyet'), what + ': ONE sentence about the exit question');
    ok(cl.extra === (level === 'not-very' && res.exit === 'right' ? 'ss-close-unsure' : null), what + ': the extra line only when she was not very sure and solved it');
    ok(same(cl.practiced, ['t', 'r1', 'r2']) && same(cl.reviewed, ['old-1', 'old-2']), what + ': what was practiced, the target skill first');
    ok(same(Object.keys(cl).sort(), ['exit', 'extra', 'finished', 'practiced', 'reviewed', 'sentence', 'target']) && !/\d/.test(JSON.stringify([cl.exit, cl.sentence, cl.extra])), what + ': never a count of right answers');
    ok(JSON.stringify(cl).indexOf('sure') < 0 || cl.extra === 'ss-close-unsure', what + ': the closing data never carries the confidence itself');
    ok(JSON.stringify(cl).indexOf('tutorOnly') < 0 && JSON.stringify(cl).indexOf('sureButNotYet') < 0 && JSON.stringify(SS.view(st)).indexOf('sureButNotYet') < 0, what + ': the tutor-only line never reaches the student');
    // the teacher's data
    ok(same(sum.exit, { id: 't', ok: res.exit === 'right' }) && sum.confidence === level && sum.exitSkipped === !!res.skipped, what + ': the teacher sees the result as first checked and the confidence picked');
    const mismatch = level === 'very' && res.exit === 'not-yet' && !res.skipped;
    ok((sum.tutorOnly.sureButNotYet === true) === mismatch, what + ': tutor-only "sure, but not yet" only for Very sure and not right');
    const words = SS.teacherWords(sum, (id) => 'Skill ' + id);
    ok(!/Private|very sure, but/.test(words.details) && words.tutor.some((l) => /^Private: /.test(l)) === mismatch, what + ': the private line is in the tutor view only, never in the card\'s clause');
    ok(same(sum.recheck, ['t']), what + ': the target skill is on the recheck list');
  }));
  ok(combos === 36, 'closing: every combination of confidence and result (' + combos + ')');
  // the keys the module names
  ok(same([SS.keys.right, SS.keys.notYet, SS.keys.unsure], ['ss-close-right', 'ss-close-notyet', 'ss-close-unsure']), 'closing: the three sentence keys');
}

// ---------------------------------------------------------------- 7. the teacher summary and the hand-off card's exit slot
{
  const plan = SS.plan(Object.assign({}, FULL, { hasAttempts: false }));
  const evs = [{ type: 'start' }, { type: 'review-done', results: [{ id: 'old-1', ok: true }, { id: 'old-2', ok: false }] }, { type: 'example-seen' }];
  plan.practice.forEach((x, i) => { evs.push({ type: 'problem-done', key: x.key, alone: i % 2 === 1, skill: 't' }, { type: 'next' }); });
  evs.push({ type: 'problem-done', key: plan.mixed[0].key, alone: true, skill: 'r1' }, { type: 'next' }, { type: 'problem-done', key: plan.mixed[1].key, alone: false, skill: 'r2' }, { type: 'next' }, { type: 'confidence', level: 'very' }, { type: 'exit-checked', ok: false, verdict: 'not-yet' }, { type: 'next' });
  const st = run(SS.init(plan), evs).state, sum = SS.teacherSummary(st);
  ok(sum.target === 't' && sum.firstSeenToday === true && sum.started && sum.finished && !sum.stopped, 'teacher: the target skill, first seen today');
  ok(same(sum.review, { planned: 2, done: true, results: [{ id: 'old-1', ok: true }, { id: 'old-2', ok: false }], stillGotIt: 1, needsRefresh: 1 }), 'teacher: the review results');
  ok(same(sum.practice, { planned: 4, alone: 2, helped: 2, left: 0, lineOneDone: true }), 'teacher: practice alone / with help');
  ok(same(sum.mixed, { skills: ['r1', 'r2'], planned: 2, alone: 1, helped: 1, left: 0 }) && same(sum.learn, { seen: true }), 'teacher: the mixed problems (two since step C2) and the example');
  ok(SS.teacherWords(sum, (x) => 'Skill ' + x).tutor.indexOf('Mixed in from Skill r1, Skill r2: alone 1, with help 1 (of 2).') >= 0, 'teacher: the tutor view counts the mixed problems');
  ok(same(sum.exit, { id: 't', ok: false }) && sum.confidence === 'very' && same(sum.tutorOnly, { sureButNotYet: true }) && same(sum.recheck, ['t']), 'teacher: the exit result as first checked, the confidence, the tutor-only line, the recheck list');
  ok(same(sum.steps, ['review', 'learn', 'practice', 'exit', 'done']), 'teacher: the steps that happened');
  const words = SS.teacherWords(sum, (id) => ({ t: 'Two-step equations', r1: 'One-step equations', r2: 'Distributing', 'old-1': 'Powers', 'old-2': 'Like terms' })[id]);
  ok(words.details === 'Today\'s session on Two-step equations (first seen in the app today): review: still got it 1, needs a refresh 1; practice alone 2, with help 2; before checking the exit question the student felt very sure.', 'teacher: one clause for the card\'s Details: ' + words.details);
  ok(words.tutor.length === 7 && /^Target skill: Two-step equations \(first seen in the app today\)\.$/.test(words.tutor[0]) && /still got it 1, needs a refresh 1 \(Powers: still got it; Like terms: needs a refresh\)/.test(words.tutor[1]) &&
    /^Practice: alone 2, with help 2 \(of 4\); problem 1 had line 1 done by the app\.$/.test(words.tutor[2]) && /^Mixed in from One-step equations, Distributing: alone 1, with help 1 \(of 2\)\.$/.test(words.tutor[3]) &&
    /^Exit question: not yet on the first check\.$/.test(words.tutor[4]) && /very sure\.$/.test(words.tutor[5]) && /^Private: /.test(words.tutor[6]), 'teacher: the tutor view\'s lines');
  ok(words.tutor.concat([words.details]).every((l) => !/\b(she|her|he|his)\b/i.test(l)), 'teacher: the words name no one');
  // the hand-off card's exit slot (src/progress.js): the summary's exit goes in as extra.exit and comes back on the short card
  const cat = PG.catalog(SKILLS, D.problems, D.typedSkillIds);
  const real = Object.assign({}, sum.exit, { id: 'lin-two-step' });
  const ho = PG.handoff(cat, PG.init(), { exit: real }, { today: '2026-11-12' });
  ok(same(ho.short.exit, { id: 'lin-two-step', ok: false }) && ho.short.items === 3, 'hand-off: the exit slot takes { id, ok } and the closed card shows it as one item');
  ok(PG.handoff(cat, PG.init(), { exit: SS.teacherSummary(SS.init(plan)).exit }, { today: '2026-11-12' }).short.exit === null, 'hand-off: no exit item before the exit question is decided');
  ok(!('tutorOnly' in ho.short) && JSON.stringify(ho).indexOf('sureButNotYet') < 0, 'hand-off: the tutor-only line is not on the card');
  // a session not started, and one stopped in the middle
  const fresh = SS.teacherSummary(SS.init(plan));
  ok(fresh.started === false && fresh.exit === null && fresh.confidence === null && same(fresh.recheck, []) && same(fresh.tutorOnly, {}) && fresh.practice.alone + fresh.practice.helped === 0, 'teacher: nothing to report before the start');
  ok(/not started\.$/.test(SS.teacherWords(fresh).details), 'teacher: a session not started says so');
  const half = run(SS.init(plan), evs.slice(0, 6).concat([{ type: 'stop' }])).state, hs = SS.teacherSummary(half);
  ok(hs.stopped && !hs.finished && hs.exit === null && same(hs.recheck, ['t']) && /not finished\.$/.test(SS.teacherWords(hs).details) && /Exit question: not reached\./.test(SS.teacherWords(hs).tutor.join(' ')), 'teacher: a stopped session: no exit result yet, the target already on the recheck list');
  // a confidence picked but never checked is not reported
  const picked = run(toExit(plan).state, [{ type: 'confidence', level: 'very' }, { type: 'stop' }]).state;
  ok(SS.teacherSummary(picked).confidence === null && same(SS.teacherSummary(picked).tutorOnly, {}), 'teacher: a pick with no Check is not reported');
  // quest counts
  const q = SS.questCounts(st);
  ok(q.skill === 't' && q.planned === 7 && q.problems === 6 && q.alone === 3 && q.helped === 3 && same(q.target, { problems: 4, alone: 2, helped: 2 }) && q.finished === true, 'quest: the session\'s finished problems, all and of the target skill');
  const q2 = SS.questCounts(run(toExit(SS.plan(FULL)).state, [{ type: 'exit-checked', ok: true, verdict: 'right' }]).state);
  ok(q2.problems === 7 && q2.alone === 7 && same(q2.target, { problems: 5, alone: 5, helped: 0 }) && q2.finished === false, 'quest: a solved exit question counts too');
  const q3 = SS.questCounts(run(toExit(SS.plan(FULL)).state, [{ type: 'exit-checked', ok: false, verdict: 'not-yet' }, { type: 'exit-checked', ok: true, verdict: 'right' }, { type: 'next' }]).state);
  ok(q3.problems === 7 && q3.alone === 6 && q3.helped === 1 && q3.finished === true, 'quest: an exit question fixed afterwards counts as solved with help');
  ok(same(SS.questCounts(SS.init(plan)), { skill: 't', planned: 7, problems: 0, alone: 0, helped: 0, target: { problems: 0, alone: 0, helped: 0 }, finished: false }) && SS.questCounts(null).skill === null, 'quest: nothing yet');
}

// ---------------------------------------------------------------- 8. the real bank and pool: a plan for every skill
const cat = PG.catalog(SKILLS, D.problems, D.typedSkillIds);
const CAN = cat.ids.filter((id) => cat.byId[id].canFinish);
const KNOWN = new Set(cat.ids.concat(D.problems.map((p) => p.id), ['review', 'learn', 'practice', 'mixed', 'exit', 'done', 'full', 'short', 'once', 'required', 'optional', 'very', 'kind', 'not-very',
  'ready', 'running', 'paused', 'closed', 'none', 'todo', 'now', 'left', 'outside', 'go-on', 'leave', 'glossary', 'read-aloud', 'has-attempts', 'no-line-1', 'no-practice', 'nothing-due', 'off', 'no-example', 'one-problem-left',
  'fewer-problems', 'no-related-done', 'no-related-problem', 'no-problem-left', 'seen-this-visit', 'only-guessable', 'none-given', 'no-problems', 'no-target', 'right', 'not-yet'], HIDE));
// every string anywhere in a value is an id or one of the module's own words (never problem text or work)
function onlyIds(x, where) {
  let bad = null;
  (function walk(v) {
    if (bad) return;
    if (typeof v === 'string') { if (!KNOWN.has(v) && !/^ss-/.test(v) && !/^seed-/.test(v)) bad = v; }
    else if (v instanceof Array) v.forEach(walk);
    else if (v && typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k]));
  }(x));
  return ok(bad === null, where + ': holds ids, counts and true / false only (found "' + bad + '")');
}
const under = (id) => { const seen = {}; (function down(k) { cat.byId[k].prerequisites.forEach((p) => { if (!seen[p]) { seen[p] = true; down(p); } }); }(id)); return Object.keys(seen); };
const guessable = (text) => DG.guessable(text);
const exampleMemo = {};
function hasExample(id) {
  // as the page would ask: an example of the target skill that is none of the skill's own practice problems
  if (!(id in exampleMemo)) exampleMemo[id] = !!EX.pick([id], null, { exclude: cat.byId[id].problems.map((pid) => byProblem[pid].target || byProblem[pid].text) });
  return exampleMemo[id];
}
const usesMemo = {}, mapBy = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
// the skills a problem's worked solution uses in its steps, as the page works them out (src/app.js ssUsesTarget)
function usedBy(key) {
  if (!(key in usesMemo)) { const p = byProblem[key]; let u = null; try { u = NX.skillsUsed(S.analyzeProblem(p.target || p.text), p.solution, { skills: p.skills, map: mapBy, word: !!p.story }); } catch (e) { u = null; } usesMemo[key] = u; }
  return usesMemo[key];
}
const usesSkill = (key, id) => { const u = usedBy(key); return !!u && u.ok && u.skills.some((x) => x.id === id); };
function planFor(id, student) {
  const done = student.done(id), isDone = (x) => done.has(x), openToo = (x) => (done.has(x) ? 'done' : cat.byId[x].prerequisites.every((p) => done.has(p)) ? 'open' : 'locked');
  const input = SS.gather({ target: id, cat, problems: D.problems, isDone, statusOf: openToo, usesTarget: (key) => usesSkill(key, id), solved: student.solved(id), seen: student.seen ? student.seen(id) : [], guessable, check: S.check,
    hasAttempts: student.hasAttempts, reviewDue: student.reviewDue, example: hasExample(id), seed: student.seed });
  return { input, plan: SS.plan(input), done };
}
function checkPlan(id, input, plan, done, student, label) {
  const w = label + ' ' + id;
  if (!plan.ok) return;
  const stepIds = plan.steps.map((s) => s.id), solved = new Set(student.solved(id)), seen = new Set(student.seen ? student.seen(id) : []);
  ok(stepIds[stepIds.length - 1] === 'done' && same(stepIds, ['review', 'learn', 'practice', 'mixed', 'exit', 'done'].filter((s) => stepIds.includes(s))), w + ': the steps in order, the closing screen last');
  if (stepIds.includes('mixed') && stepIds.includes('exit')) ok(stepIds.indexOf('mixed') + 1 === stepIds.indexOf('exit'), w + ': the mixed problem sits right before the exit question');
  if (stepIds.includes('mixed') && stepIds.includes('practice')) ok(stepIds.indexOf('practice') + 1 === stepIds.indexOf('mixed'), w + ': the mixed problem comes after the last practice problem');
  ok(plan.line.length <= 5 && plan.line[plan.line.length - 1] === 'done' && plan.line.every((x) => ['review', 'learn', 'practice', 'exit', 'done'].includes(x)), w + ': the progress line names at most 5 steps');
  ok(same(plan.line, ['review', 'learn', 'practice', 'exit', 'done'].filter((x) => x === 'done' || (x === 'practice' ? plan.practice.length + plan.mixed.length > 0 : stepIds.includes(x)))), w + ': the line names exactly the steps that will happen');
  const keys = plan.practice.map((x) => x.key).concat(plan.mixed.map((x) => x.key), plan.exit ? [plan.exit.key] : []);
  ok(new Set(keys).size === keys.length && keys.every((k) => byProblem[k]), w + ': every problem is a bank problem, none twice');
  ok(keys.every((k) => !solved.has(k)), w + ': never a problem solved this visit');
  ok(plan.practice.length <= R.practice && plan.practice.every((x) => byProblem[x.key].skills.includes(id) && x.skill === id), w + ': at most ' + R.practice + ' practice problems, all of the target skill');
  if (plan.exit) {
    ok(byProblem[plan.exit.key].skills.includes(id) && !seen.has(plan.exit.key) && !plan.practice.some((x) => x.key === plan.exit.key), w + ': the exit question is a new problem of the target skill, never a practice problem');
    ok(plan.exit.guess === guessable(byProblem[plan.exit.key].target || byProblem[plan.exit.key].text), w + ': the exit question says when a guess could answer it');
    if (plan.exit.guess) ok(input.practiceProblems.filter((c) => !seen.has(c.key)).every((c) => c.guess), w + ': a pick-one exit question only when the skill has nothing else');
  }
  // the Finish problem: only with no attempts, only problem 1, and the engine vouches for line 1
  plan.practice.forEach((x, i) => {
    if (!x.finish) return;
    const p = byProblem[x.key], fl = SS.finishLine(p, S.check);
    ok(i === 0 && !student.hasAttempts && plan.firstSeen, w + ': a Finish problem only as problem 1 of a skill with no attempts');
    const r = S.check(p.target || p.text, [p.solution[0]], p.story ? { word: true } : undefined);
    ok(fl.ok && fl.line === p.solution[0] && p.solution.length >= 2 && r.ok && r.state === 'incomplete' && r.firstWrong < 0, w + ': line 1 of ' + x.key + ' is right and does not finish the problem');
  });
  if (student.hasAttempts) ok(plan.practice.every((x) => !x.finish) && plan.firstSeen === false, w + ': no Finish problem once the skill has attempts');
  else if (plan.practice.length) ok(plan.practice[0].finish === plan.finish.given && (plan.finish.given || plan.finish.reason === 'no-line-1') && plan.firstSeen === true, w + ': no attempts -> a Finish problem first, or the reason there is none');
  // (changed on purpose in step Q1, session.plainFirst: the plain problems come before the stories, so the levels build up
  // inside each of the two, no longer over both)
  const after = plan.practice.slice(plan.practice[0] && plan.practice[0].finish ? 1 : 0), isStory = (x) => !!byProblem[x.key].story;
  ok(after.every((x, i) => i === 0 || isStory(after[i - 1]) <= isStory(x)), w + ': the plain practice problems come before the stories');
  ok([false, true].every((k) => { const l = after.filter((x) => isStory(x) === k).map((x) => x.level); return l.every((n, i) => i === 0 || l[i - 1] <= n); }), w + ': practice builds up, easy to harder (the plain ones, then the stories)');
  if (plan.practice[0] && plan.practice[0].finish && isStory(plan.practice[0])) ok(!input.practiceProblems.some((c) => c.finish && c.main && !c.story && c.key !== (plan.exit && plan.exit.key)), w + ': a new skill\'s Finish problem is a story only when the skill has no plain one to finish');
  // the mixed problems (step C2, changed on purpose: it was one, from a done related skill): a done prerequisite first, then
  // the other done skills, then a skill open now, which the plan marks; never one that uses the target skill in a step
  const nowOpen = (x) => !done.has(x) && cat.byId[x].prerequisites.every((p) => done.has(p));
  plan.mixed.forEach((m) => {
    const p = byProblem[m.key], pre = under(id);
    ok((m.done ? done.has(m.skill) : nowOpen(m.skill)) && m.skill !== id && p.skills.includes(m.skill) && !p.skills.includes(id), w + ': a mixed problem is from a done skill or one open now, and is not a problem of the target');
    ok(!usesSkill(m.key, id), w + ': a mixed problem does not use the target skill in a step');
    if (m.done && !pre.includes(m.skill)) ok(pre.filter((x) => input.relatedDone.some((r) => r.skill === x)).every((x) => plan.mixed.some((q) => q.skill === x)) || plan.mixed.filter((q) => pre.includes(q.skill)).length > 0 || !pre.some((x) => done.has(x) && input.relatedDone.some((r) => r.skill === x)), w + ': another done skill only after the done prerequisites');
    if (!m.done) ok(input.relatedDone.filter((r) => r.done !== false).every((r) => r.problems.filter((c) => !usesSkill(c.key, id) && !plan.mixed.some((q) => q.key === c.key) && !keys.includes(c.key) && !solved.has(c.key)).length === 0), w + ': a skill not done yet only when the done ones have no problem left to give');
  });
  ok(plan.mixed.length <= R.interleave, w + ': at most ' + R.interleave + ' mixed problems');
  ok(plan.review ? plan.review.count === Math.min(R.review, student.reviewDue) : !student.reviewDue, w + ': the review happens only when something is due');
  ok(!!plan.learn === hasExample(id), w + ': the Learn step only with a worked example');
}
const summaryOf = (plans) => {
  const out = { full: 0, short: 0, none: 0, why: {}, shape: {} };
  plans.forEach(({ plan }) => {
    if (!plan.ok) { out.none++; out.why['no session: ' + plan.reason] = (out.why['no session: ' + plan.reason] || 0) + 1; return; }
    out[plan.kind]++;
    plan.skipped.forEach((s) => { const k = s.step + ': ' + s.reason; out.why[k] = (out.why[k] || 0) + 1; });
    if (plan.finish.wanted && !plan.finish.given) out.why['finish: ' + plan.finish.reason] = (out.why['finish: ' + plan.finish.reason] || 0) + 1;
    if (plan.exit && plan.exit.guess) out.why['exit: a pick-one question'] = (out.why['exit: a pick-one question'] || 0) + 1;
    const shape = plan.line.join(' > ');
    out.shape[shape] = (out.shape[shape] || 0) + 1;
  });
  return out;
};
const STUDENTS = [
  { name: 'a new student, right after the check-up (nothing done, nothing due)', hasAttempts: false, reviewDue: 0, seed: 'seed-new', done: () => new Set(), solved: () => [] },
  { name: 'a returning student (every skill under the target done, 3 skills due for review)', hasAttempts: false, reviewDue: 3, seed: 'seed-back', done: (id) => new Set(under(id)), solved: () => [] },
  { name: 'the same student, already working on the skill (2 problems solved, 1 more seen)', hasAttempts: true, reviewDue: 3, seed: 'seed-work', done: (id) => new Set(under(id)),
    solved: (id) => cat.byId[id].problems.slice(0, 2), seen: (id) => cat.byId[id].problems.slice(2, 3) },
  { name: 'late in a visit: one problem of the skill left', hasAttempts: true, reviewDue: 0, seed: 'seed-late', done: (id) => new Set(under(id)), solved: (id) => cat.byId[id].problems.slice(1) },
  { name: 'every problem of the skill solved this visit', hasAttempts: true, reviewDue: 0, seed: 'seed-all', done: (id) => new Set(under(id)), solved: (id) => cat.byId[id].problems.slice() }
];
const REPORT = [];
let realPlans = 0, realRuns = 0;
const t0 = Date.now();
STUDENTS.forEach((student, si) => {
  const plans = CAN.map((id) => Object.assign({ id }, planFor(id, student)));
  plans.forEach(({ id, input, plan, done }) => {
    realPlans++;
    checkPlan(id, input, plan, done, student, 'student ' + (si + 1));
    onlyIds(plan, 'student ' + (si + 1) + ' ' + id + ' plan');
    if (!plan.ok) return;
    // a scripted student through the whole real session
    const evs = [{ type: 'start' }];
    if (plan.review) evs.push({ type: 'review-done', results: [] });
    if (plan.learn) evs.push({ type: 'example-seen' });
    plan.practice.concat(plan.mixed).forEach((x) => evs.push({ type: 'problem-done', key: x.key, alone: true, skill: x.skill }, { type: 'next' }));
    const before = run(SS.init(plan), evs);
    const order = before.effects.filter((e) => e.type === 'problem').map((e) => e.key);
    const want = plan.practice.map((x) => x.key).concat(plan.mixed.map((x) => x.key), plan.exit ? [plan.exit.key] : []);
    ok(same(order, want), 'student ' + (si + 1) + ' ' + id + ': the problems are served in the plan\'s order, each once');
    if (plan.exit) {
      ok(SS.view(before.state).step === 'exit' && same(SS.view(before.state).hide, HIDE), 'student ' + (si + 1) + ' ' + id + ': the exit question, the help hidden');
      const end = run(before.state, [{ type: 'confidence', level: 'kind' }, { type: 'exit-checked', ok: true, verdict: 'right' }, { type: 'next' }]);
      ok(end.state.phase === 'done' && SS.closing(end.state).sentence === 'ss-close-right' && SS.closing(end.state).practiced[0] === id, 'student ' + (si + 1) + ' ' + id + ': the closing screen');
      onlyIds([end.state, SS.teacherSummary(end.state), SS.closing(end.state), SS.view(end.state), SS.questCounts(end.state)], 'student ' + (si + 1) + ' ' + id + ' record');
    } else ok(before.state.phase === 'done' && SS.closing(before.state).sentence === null, 'student ' + (si + 1) + ' ' + id + ': no exit question -> the closing screen says nothing about it');
    realRuns++;
  });
  const sm = summaryOf(plans);
  REPORT.push({ student: student.name, sm });
  if (si === 0) {
    ok(sm.none === 0, 'real bank: every skill that can be finished now gets a session at the start of a visit');
    ok(plans.every(({ plan }) => plan.ok && plan.exit && plan.practice.length === R.practice && plan.mixed.length === R.interleave && plan.mixed.every((m) => m.done === false) && !plan.review), 'real bank, new student: 4 practice problems, two short ones from the skills open now (step C2: a new student had none) and an exit question for every skill, no review');
  }
  if (si === 1) {
    ok(plans.every(({ id, plan }) => plan.ok && plan.mixed.length === R.interleave && (under(id).length === 0 || plan.mixed[0].done === true)), 'real bank, returning student: two mixed problems, a finished skill\'s first whenever the target has a skill under it');
    ok(plans.every(({ plan }) => plan.review && plan.review.count === 2), 'real bank, returning student: the review gets 2 questions');
  }
  if (si <= 1) ok(plans.every(({ plan }) => plan.mixed.every((m) => !guessable(byProblem[m.key].target || byProblem[m.key].text))), 'real bank, student ' + (si + 1) + ': no mixed problem is a pick-one question');
  if (si === 2) ok(plans.every(({ plan }) => plan.ok && plan.practice.every((x) => !x.finish) && !plan.firstSeen), 'real bank, working student: no Finish problem');
  if (si === 3) ok(plans.every(({ id, plan }) => plan.ok && plan.practice.length === 0 && plan.exit && plan.exit.key === cat.byId[id].problems[0]), 'real bank, one problem left: it is the exit question and practice is skipped');
  if (si === 4) ok(sm.none === CAN.length && plans.every(({ plan }) => plan.reason === 'no-problems'), 'real bank, every problem solved: no session');
});
const realMs = Date.now() - t0;
// the seed changes the picks; the same seed never does
{
  let differ = 0;
  CAN.forEach((id) => {
    const a = planFor(id, STUDENTS[1]).plan, b = planFor(id, STUDENTS[1]).plan, c = planFor(id, Object.assign({}, STUDENTS[1], { seed: 'seed-other' })).plan;
    ok(same(a, b), 'real bank ' + id + ': the same seed gives the same plan');
    if (!same(a.practice.concat(a.exit), c.practice.concat(c.exit))) differ++;
  });
  ok(differ > CAN.length / 2, 'real bank: another seed gives other problems for most skills (' + differ + ' of ' + CAN.length + ')');
  REPORT.seedDiffer = differ;
}
// ---------------------------------------------------------------- 8b. one clean session finishes a skill (step C2, item 4)
// The page's own events, problem by problem: a check (attempt), the solve with its help, first move and, on the exit
// question, SS.exitMixed; the step skills held while naming is offered and sent on leaving; the naming asked for once,
// when it is the last thing left (src/app.js explainLeft), every step named as the checker saw it. Then the real rule.
{
  const DAY = '2026-11-12', PC = TREE.progress, GUESS = TREE.diagnostic.guessKinds, NO_NAMING = PC.done.explanation.noNaming || [];
  const clean = (id, rec0) => {
    let rec = rec0, asked = 0;
    const send = (ev) => { rec = PG.step(cat, rec, Object.assign({ today: DAY }, ev)); };
    const plan = SS.plan(SS.gather({ target: id, cat, problems: D.problems, statusOf: (x) => PG.status(cat, rec0, x, DAY), solved: [], seen: [], guessable, check: S.check, hasAttempts: SS.hasAttempts(rec0.skills[id]), reviewDue: 0,
      example: hasExample(id), usesTarget: (key) => usesSkill(key, id), seed: 'seed-clean|' + id }));
    if (!plan.ok) return { id, plan, rec, why: 'no session (' + plan.reason + ')' };
    let r = SS.step(SS.init(plan), { type: 'start' });
    if (plan.learn) r = SS.step(r.state, { type: 'example-seen' });
    for (let guard = 0; r.state.phase === 'running' && guard < 20; guard++) {
      const ef = r.effects.filter((e) => e.type === 'problem')[0], p = byProblem[ef.key], text = p.target || p.text, kind = S.analyzeProblem(text).kind, u = usedBy(ef.key);
      const steps = u && u.ok ? u.skills.map((x) => x.id).filter((x) => !p.skills.includes(x)) : [], nameable = !NO_NAMING.includes(kind) && !p.warmOnly;
      const ev = { type: 'solved', key: ef.key, skills: p.skills, help: ef.finish ? [{ kind: 'partial', asked: true }] : [], firstMove: W.firstMoveOf(text, p.solution, { word: !!p.story }) || undefined };
      if (ef.role === 'exit' && SS.exitMixed(r.state)) ev.mixed = true;
      if (kind === 'interpret') ev.interpret = { firstTry: true, words: true };
      if (GUESS.includes(kind)) ev.guess = { firstTry: true };
      if (!nameable && steps.length) ev.used = steps;
      send({ type: 'attempt', key: ef.key, skills: p.skills });
      const prevMove = rec.lastMove || null;
      send(ev);
      // the naming, asked for once, when it is all the skill still lacks
      const v = PG.view(cat, rec, id, DAY), left = TE.leftToDo(v);
      if (nameable && p.skills[0] === id && !asked && v.needExplanation && left.length === 1 && left[0] === 'explain') {
        asked++;
        if (u && u.ok) { u.steps.forEach((s) => { if (s.sure) s.skills.forEach((x) => send({ type: 'named', id: x.id, result: 'match', scope: 'step', key: ef.key, step: s.to })); }); send({ type: 'explained', skills: p.skills, named: true }); }
      }
      if (nameable && steps.length) send(Object.assign({}, ev, { type: 'used', used: steps, prevMove }));
      r = ef.role === 'exit' ? SS.step(r.state, { type: 'exit-checked', ok: true, verdict: 'right' }) : SS.step(r.state, { type: 'problem-done', key: ef.key, alone: !ef.finish, skill: p.skills[0] });
      r = SS.step(r.state, { type: 'next' });
    }
    const v = PG.view(cat, rec, id, DAY), st = PG.status(cat, rec, id, DAY);
    return { id, plan, rec, asked, status: st, why: PG.isDone(st) ? null : v.clean < v.need ? v.clean + ' of ' + v.need + ' solves count' : TE.leftToDo(v).join(' and ') || st };
  };
  const markDone = (rec, ids) => ids.reduce((a, x) => PG.step(cat, a, { type: 'mark-done', id: x, source: 'diagnostic', today: DAY }), rec);
  const open0 = CAN.filter((id) => PG.status(cat, PG.init(), id, DAY) === 'open');
  REPORT.clean = [];
  [['everything under the skill marked done by the check-up', (id) => markDone(PG.init(), under(id))],
    ['a brand-new student with nothing done (the skill opened by the tutor when it was locked)', (id) => PG.step(cat, PG.init(), { type: 'unlock', id, today: DAY })]].forEach(([name, start]) => {
    const all = CAN.map((id) => clean(id, start(id))), full = all.filter((x) => x.plan.ok && x.plan.kind === 'full'), not = full.filter((x) => x.why);
    REPORT.clean.push({ name, full: full.length, done: full.length - not.length, not, asked: full.filter((x) => x.asked).length });
    ok(full.length === CAN.length, name + ': every skill gets a full session (' + full.length + ' of ' + CAN.length + ')');
    ok(not.length === 0, 'one clean session, ' + name + ': the skill is done today (' + not.map((x) => x.id + ': ' + x.why).join('; ') + ')');
    full.forEach((x) => {
      ok(x.why || x.status === 'today', x.id + ': done today, one more solve on a later day to come');
      ok(x.asked <= 1, x.id + ': the naming is asked for once at most');
      // a Finish problem counts as help and a warm-up toward nothing: neither is among the solves the rule used
      ok(x.rec.skills[x.id].clean.every((k) => !byProblem[k].warmOnly && !x.plan.practice.some((q) => q.finish && q.key === k)), x.id + ': no Finish problem and no warm-up among the solves that count');
    });
  });
  // the skills a new student can really start with, from an empty page (nothing unlocked, nothing done)
  open0.forEach((id) => { const x = clean(id, PG.init()); ok(!x.why && x.status === 'today' && x.plan.mixed.every((m) => m.done === false && open0.includes(m.skill)), id + ': a new student\'s first session finishes it, with two short problems of other skills open now (' + (x.why || x.status) + ')'); });
}
// target() on the real map, with the real path
{
  const state0 = PG.init(), statusOf = (id) => PG.status(cat, state0, id, '2026-11-12');
  const pathIds = GM.path(cat.ids, GM.weights(SKILLS), statusOf, null, []);
  const t1 = SS.target({ startHere: [], path: pathIds, statusOf });
  ok(t1 && t1 === pathIds[0] && statusOf(t1) === 'open', 'real map: with no starting point the target is the next skill on the path (' + t1 + ')');
  const open = cat.ids.filter((id) => statusOf(id) === 'open');
  ok(SS.target({ startHere: [{ id: open[open.length - 1], reason: 'new' }], path: pathIds, statusOf }) === open[open.length - 1], 'real map: a starting point of the check-up comes before the path');
  let st1 = PG.step(cat, state0, { type: 'mark-done', id: open[open.length - 1], source: 'diagnostic', today: '2026-11-12' });
  const status1 = (id) => PG.status(cat, st1, id, '2026-11-12');
  ok(SS.target({ startHere: [open[open.length - 1]], path: GM.path(cat.ids, GM.weights(SKILLS), status1, null, []), statusOf: status1 }) !== open[open.length - 1], 'real map: a starting point that is done is no longer the target');
  // class pacing (ideas step 5): the page gives target() the path src/game.js pace() steered to the class's unit and only
  // the starting points that path keeps (src/app.js paceStart): for every unit and three records, the target is a skill
  // of the unit when one can be practiced now, else an open skill under the unit, else the usual target
  {
    const units = [];
    SKILLS.forEach((s) => { if (units.indexOf(s.unit) < 0) units.push(s.unit); });
    const recFor = (doneUnits) => { let st = PG.init(); cat.ids.filter((id) => doneUnits.indexOf(cat.byId[id].unit) >= 0).forEach((id) => { st = PG.step(cat, st, { type: 'mark-done', id, source: 'diagnostic', today: '2026-11-12' }); }); return st; };
    // a skill leads into the unit when a chain of skills not done runs from it up to a skill of the unit not done (a done
    // skill is in place already: what sits only under it opens nothing more in the unit), written here on its own
    const leadsInto = (id, u, sOf) => {
      const live = (x) => ['done', 'refresh'].indexOf(sOf(x)) < 0, seenUp = {}, todo = cat.ids.filter((x) => cat.byId[x].unit === u && live(x));
      while (todo.length) { const x = todo.pop(); for (const p of cat.byId[x].prerequisites || []) { if (p === id && live(p)) return true; if (!seenUp[p] && live(p)) { seenUp[p] = true; todo.push(p); } } }
      return false;
    };
    let bad = 0, seen = { unit: 0, route: 0, none: 0 };
    [recFor([]), recFor(['foundations']), recFor(['foundations', 'number', 'expressions'])].forEach((st) => {
      const sOf = (id) => PG.status(cat, st, id, '2026-11-12'), pth = GM.path(cat.ids, GM.weights(SKILLS), sOf, null, []), usual = SS.target({ startHere: [], path: pth, statusOf: sOf });
      const startHere = cat.ids.filter((id) => sOf(id) === 'open').slice(-1);   // a starting point of the check-up
      units.forEach((u) => {
        const P = GM.pace(pth, { unit: u, cat, statusOf: sOf }), keep = P.from === 'unit' || P.from === 'route';
        const tg = SS.target({ startHere: keep ? startHere.filter((id) => P.ids.indexOf(id) >= 0) : startHere, path: P.ids, statusOf: sOf });
        seen[P.from]++;
        if (P.from === 'unit' && !(tg && cat.byId[tg].unit === u)) bad++;
        if (P.from === 'route' && !(tg && P.ids.indexOf(tg) >= 0 && cat.byId[tg].unit !== u && ['open', 'working'].indexOf(sOf(tg)) >= 0 && leadsInto(tg, u, sOf))) bad++;
        if (P.from === 'none' && tg !== SS.target({ startHere, path: pth, statusOf: sOf })) bad++;
        if (P.from === 'none' && !startHere.length && tg !== usual) bad++;
      });
    });
    ok(bad === 0 && seen.unit && seen.route && seen.none, 'class pacing: the session\'s target follows the unit (' + JSON.stringify(seen) + ', ' + bad + ' off)');
    // random records, as the quick check-up's credit makes them (a skill done with skills under it not done): in 'route'
    // the target always leads into the unit (the review's probe found 240 of 17,650 route targets that did not)
    let rs = 99, routeN = 0, off = 0, offEx = '';
    const rnd = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; };
    for (let k = 0; k < 120; k++) {
      let st = PG.init();
      const share = rnd() * 0.6;
      cat.ids.forEach((id) => { if (rnd() < share) st = PG.step(cat, st, { type: 'mark-done', id, source: 'diagnostic', today: '2026-11-12' }); });
      const sOf = (id) => PG.status(cat, st, id, '2026-11-12'), pth = GM.path(cat.ids, GM.weights(SKILLS), sOf, null, []);
      units.forEach((u) => {
        const P = GM.pace(pth, { unit: u, cat, statusOf: sOf });
        if (P.from !== 'route') return;
        routeN++;
        const tg = SS.target({ startHere: [], path: P.ids, statusOf: sOf });
        const wrong = P.ids.filter((id) => cat.byId[id].unit !== u && !leadsInto(id, u, sOf));
        if (!tg || !leadsInto(tg, u, sOf) || wrong.length) { off++; offEx = offEx || u + ': ' + tg + ' / ' + wrong.slice(0, 3).join(','); }
      });
    }
    ok(routeN > 100 && off === 0, 'class pacing: on 120 random records every route skill, and the session\'s target, leads into the unit (' + routeN + ' route cases, ' + off + ' off' + (offEx ? ': ' + offEx : '') + ')');
  }
  // related(): prerequisites nearest first, then the branch
  const deep = CAN.filter((id) => under(id).length >= 4)[0], all = new Set(cat.ids);
  const rel = SS.related({ target: deep, cat, isDone: (id) => all.has(id) });
  const direct = cat.byId[deep].prerequisites;
  ok(same(rel.slice(0, direct.length), direct) && !rel.includes(deep) && new Set(rel).size === rel.length, 'related: the direct prerequisites first (' + deep + ')');
  ok(under(deep).every((p) => rel.includes(p)) && rel.slice(under(deep).length).every((x) => cat.byId[x].unit === cat.byId[deep].unit), 'related: then the deeper ones, then the rest of the branch');
  ok(SS.related({ target: deep, cat, isDone: () => false }).length === 0 && SS.related({ target: deep, cat, statusOf: (id) => (id === direct[0] ? 'refresh' : 'open') })[0] === direct[0], 'related: only done skills (ready for a refresh counts as done)');
  ok(SS.related({ target: deep, cat, isDone: (id) => all.has(id) }, { config: { related: { sameBranch: false } } }).length === under(deep).length, 'related: the branch neighbors are config');
  ok(same(SS.related({ target: 'b', ids: ['a', 'b', 'c'], prereqsOf: { b: ['a'] }, unitOf: { a: 'u', b: 'u', c: 'u' }, isDone: () => true }), ['a', 'c']), 'related: works from plain maps too');
}
// candidates(): what the page hands over
{
  const c = SS.candidates({ skill: 'lin-distribute', problems: D.problems, solved: ['lin-1'], seen: { 'lin-2': true }, guessable, check: S.check });
  ok(c.length > 0 && c.every((x) => x.key !== 'lin-1' && byProblem[x.key].skills.includes('lin-distribute')), 'candidates: the skill\'s problems, without the ones solved this visit');
  ok(c.every((x) => x.level === SS.levelOf(byProblem[x.key]) && x.lines === byProblem[x.key].solution.length && x.main === (byProblem[x.key].skills[0] === 'lin-distribute')), 'candidates: level, lines, main skill');
  ok(c.every((x) => x.finish === SS.finishLine(byProblem[x.key], S.check).ok) && c.some((x) => x.finish), 'candidates: the Finish mark is the engine\'s');
  ok(SS.candidates({ skill: 'lin-distribute', problems: D.problems }).every((x) => x.finish === false), 'candidates: with no engine given, no problem is a Finish problem');
  ok(SS.finishLine({ text: 'Solve x + 2 = 5', solution: ['x = 3'] }, S.check).ok === false && SS.finishLine({ text: 'Solve 2x + 2 = 6', solution: ['2x = 4', 'x = 2'] }, S.check).line === '2x = 4', 'finishLine: never the answer');
  ok(SS.finishLine({ text: 'Solve 2x + 2 = 6', solution: ['x = 2', 'x = 2'] }, S.check).reason === 'finishes' && SS.finishLine({ text: 'Solve 2x + 2 = 6', solution: ['2x = 5', 'x = 2'] }, S.check).reason === 'not-right', 'finishLine: a line 1 that finishes the problem, or is not right, is refused');
  ok(SS.levelOf({ level: 2, solution: ['a', 'b', 'c'] }) === 2 && SS.levelOf({ solution: ['a'] }) === 1 && SS.levelOf({ solution: ['a', 'b'] }) === 2 && SS.levelOf({ solution: ['a', 'b', 'c', 'd'] }) === 3, 'levelOf: as the page\'s graded sets read it');
}

// ---------------------------------------------------------------- 9. a random-event fuzz
{
  const rnd = (function () { let s = 987654321; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }());
  const pickOf = (list) => list[Math.floor(rnd() * list.length)];
  const TYPES = ['start', 'review-done', 'example-seen', 'problem-done', 'problem-done', 'problem-done', 'next', 'next', 'confidence', 'exit-press', 'exit-checked', 'exit-checked', 'exit-skip', 'stop', 'keep-going', 'keep-going', 'outside', 'close', 'bogus', null];
  let steps = 0, threw = 0, changed = 0, finishedRuns = 0;
  for (let round = 0; round < 400; round++) {
    const id = pickOf(CAN), student = pickOf(STUDENTS.slice(0, 4));
    const { plan } = planFor(id, Object.assign({}, student, { seed: 'seed-' + round }));
    let st = SS.init(plan);
    const all = plan.ok ? plan.practice.map((x) => x.key).concat(plan.mixed.map((x) => x.key), plan.exit ? [plan.exit.key] : []) : [];
    let decidedOk = null, doneKeys = {};
    for (let i = 0; i < 60; i++) {
      const type = pickOf(TYPES), v0 = SS.view(st);
      let ev = type === null ? pickOf([null, undefined, 7, 'start', {}]) : { type };
      if (type === 'problem-done') ev = pickOf([{ type, key: v0.problem ? v0.problem.key : pickOf(all.concat(['zz'])), alone: rnd() < 0.5 }, { type, alone: rnd() < 0.5 }, { type, key: pickOf(all.concat(['zz'])), alone: pickOf([true, false, undefined, 'yes']) }]);
      if (type === 'confidence') ev.level = pickOf(['very', 'kind', 'not-very', 'no', undefined]);
      if (type === 'exit-skip' && rnd() < 0.7) ev.verdict = pickOf(['right', 'not-yet', 'unfinished', 'unreadable', 'empty', 'odd']);
      if (type === 'exit-checked') { ev.ok = rnd() < 0.5; if (rnd() < 0.7) ev.verdict = pickOf(['right', 'not-yet', 'unfinished', 'unreadable', 'empty', 'odd']); }
      if (type === 'review-done') ev.results = pickOf([[], [{ id: 'found-powers', ok: true }], [{ id: 'found-powers', ok: 'yes', words: 'my words' }], null, 'x']);
      if (type === 'outside') ev.key = pickOf(all.concat(['zz', undefined]));
      if (type === 'close' && rnd() < 0.8) continue;   // let most runs go on
      const snap = JSON.stringify(st);
      let r = null;
      try { r = SS.step(st, ev); SS.view(r.state); SS.closing(r.state); SS.teacherSummary(r.state); SS.questCounts(r.state); SS.teacherWords(SS.teacherSummary(r.state)); } catch (e) { threw++; fails.push('fuzz: threw on ' + JSON.stringify(ev) + ': ' + e.message); break; }
      steps++;
      if (JSON.stringify(st) !== snap) changed++;
      const v = SS.view(r.state);
      // the rules that always hold
      if (r.state.exit && r.state.exit.decided) { if (decidedOk === null) decidedOk = r.state.exit.ok; ok(r.state.exit.ok === decidedOk, 'fuzz: the exit result never changes once decided'); }
      ok(v.hide.length === 0 || (v.phase === 'running' && v.step === 'exit' && v.exit && !v.exit.decided), 'fuzz: help is hidden only on a running exit question not yet decided');
      ok(!(v.phase === 'running' && v.step === 'exit' && v.exit && !v.exit.decided) || same(v.hide, HIDE), 'fuzz: ... and always hidden then');
      r.effects.forEach((e) => { if (e.type === 'problem') ok(!doneKeys[e.key] || e.role === 'exit', 'fuzz: a finished problem is never served again (' + e.key + ')'); });
      r.state.problems.forEach((p) => { if (p.status !== 'todo') doneKeys[p.key] = true; });
      ok(['none', 'ready', 'running', 'paused', 'done', 'closed'].includes(r.state.phase), 'fuzz: a known phase');
      const cl = SS.closing(r.state);
      ok((cl.extra === null || (cl.exit === 'right' && r.state.exit.confidence === 'not-very')) && (cl.sentence === null) === (cl.exit === null), 'fuzz: the closing lines fit the result');
      const sum = SS.teacherSummary(r.state);
      if (sum) ok(sum.practice.alone + sum.practice.helped + sum.practice.left <= sum.practice.planned && (!sum.tutorOnly.sureButNotYet || (sum.exit && sum.exit.ok === false && sum.confidence === 'very')), 'fuzz: the teacher counts add up');
      st = r.state;
      if (st.phase === 'done') finishedRuns++;
      if (st.phase === 'closed') break;
    }
    onlyIds([st, SS.teacherSummary(st), SS.closing(st), SS.view(st)], 'fuzz record');
  }
  ok(threw === 0, 'fuzz: never throws');
  ok(changed === 0, 'fuzz: never changes the record it is given');
  ok(steps > 10000 && finishedRuns > 0, 'fuzz: ' + steps + ' events, some sessions reach the closing screen');
  REPORT.fuzz = steps;
  // odd input never throws
  let odd = 0;
  [null, undefined, 7, 'x', {}, { plan: {} }, { phase: 'running' }, { phase: 'running', plan: { steps: [] } }].forEach((bad) => {
    try { SS.view(bad); SS.closing(bad); SS.teacherSummary(bad); SS.questCounts(bad); SS.init(bad); SS.plan(bad); SS.teacherWords(bad); SS.exitVerdict(bad); SS.candidates(bad); SS.related(bad); SS.gather(bad); SS.hasAttempts(bad); if (bad && bad.phase === undefined) SS.step(bad, { type: 'start' }); }
    catch (e) { odd++; fails.push('odd input ' + JSON.stringify(bad) + ': ' + e.message); }
  });
  ok(odd === 0, 'odd input never throws');
}

// ---------------------------------------------------------------- 10. the words
{
  const named = [].concat(Object.values(SS.keys.steps), Object.values(SS.keys.confidence), [SS.keys.askFirst, SS.keys.unfinished, SS.keys.unreadable, SS.keys.empty, SS.keys.right, SS.keys.notYet, SS.keys.unsure]);
  ok(named.length === 15 && named.every((k) => /^ss-[a-z-]+$/.test(k)) && new Set(named).size === named.length, 'words: the module names 15 ss- keys');
  const have = Object.keys(T.en).filter((k) => /^ss-/.test(k));
  if (have.length) {
    const sentences = (s) => String(s).replace(/[”"]/g, '').split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
    named.forEach((k) => ok(typeof T.en[k] === 'string' && typeof T.es[k] === 'string', 'words: ' + k + ' is in src/strings.js in English and Spanish'));
    ['en', 'es'].forEach((lang) => Object.keys(T[lang]).filter((k) => /^ss-/.test(k) && typeof T[lang][k] === 'string').forEach((k) => {
      const v = T[lang][k];
      ok(sentences(v) <= 2, 'words: ' + lang + ':' + k + ' is at most two sentences');
      ok(!/\b(wrong|incorrect|failed|test|tests|score|scores|incorrecto|incorrecta|prueba|examen|nota|calificación|puntaje)\b/i.test(v), 'words: ' + lang + ':' + k + ' has no banned word');
      ok(!/\b(minute|minutes|minuto|minutos)\b/i.test(v), 'words: ' + lang + ':' + k + ' names no minutes');
    }));
    REPORT.strings = have.length;
  } else REPORT.strings = 0;
}

// ---------------------------------------------------------------- 11. plain ES5, no DOM, storage, clock or network
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'session.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok(!/=>|\blet\b|\bconst\b|`|\.\.\.|\bclass\b|\bawait\b|\basync\b|Object\.assign|Math\.imul|\.includes\(|\.find\(|\bSet\b|\bMap\b/.test(src), 'session.js is plain ES5');
  ok(!/document\.|window\.|localStorage|sessionStorage|indexedDB|cookie|fetch\(|XMLHttpRequest|sendBeacon|Date\.now|new Date\(|\bDate\b|setTimeout|setInterval|Math\.random|performance\./.test(src), 'session.js: no DOM, storage, network, clock or randomness of its own');
  ok(/root\.StepCheckSession = factory\(root\.StepCheckStepsConfig\)/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'session.js'), 'utf8')), 'session.js is UMD: window.StepCheckSession, from window.StepCheckStepsConfig alone');
  const cfg = fs.readFileSync(path.join(__dirname, '..', 'src', 'steps-config.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  ok(!/=>|\blet\b|\bconst\b|`/.test(cfg), 'steps-config.js stays plain ES5');
  // on the page: the two files as plain scripts, no require, give window.StepCheckSession with the same answers
  const vm = require('vm'), win = {};
  const box = vm.createContext({ self: win });
  ['steps-config.js', 'session.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'), box));
  ok(win.StepCheckSession && typeof win.StepCheckSession.plan === 'function' && same(win.StepCheckSession.plan(FULL), SS.plan(FULL)), 'session.js loads as a plain script after steps-config.js (window.StepCheckSession)');
  ok(same(Object.keys(SS).sort(), ['VERSION', 'candidates', 'closing', 'config', 'exitMixed', 'exitVerdict', 'finishLine', 'gather', 'hasAttempts', 'init', 'keys', 'learnLines', 'levelOf', 'mixable', 'plan', 'primary', 'questCounts', 'related', 'reviewCard',
    'step', 'target', 'targetSource', 'teacherSummary', 'teacherWords', 'view']), 'session.js: the API');
  // every number of the rules is in the config: the module holds no session number of its own
  ok(!/\b(practice|review|interleave)\s*[:=]\s*\d/.test(src), 'session.js holds no session number of its own');
}

// ---------------------------------------------------------------- never a warm-up (step A2)
// a warm-up (`warmOnly`) counts toward nothing, so a session never plans one: not to practice, not mixed in, not last
{
  const cat2 = PG.catalog(SKILLS, D.problems, D.typedSkillIds), warm = new Set(D.problems.filter((p) => p.warmOnly).map((p) => p.id));
  const flagless = D.problems.map((p) => (p.warmOnly ? Object.assign({}, p, { warmOnly: undefined }) : p));
  const targets = [...new Set(D.problems.filter((p) => p.warmOnly).map((p) => p.skills[0]))], over = SKILLS.filter((s) => s.prerequisites.some((q) => targets.includes(q))).map((s) => s.id);
  let bad = 0, would = 0, plans = 0;
  targets.concat(over).forEach((target) => { for (let seed = 1; seed <= 6; seed++) [D.problems, flagless].forEach((problems, k) => {
    const g = SS.gather({ target, cat: cat2, problems, isDone: (id) => targets.includes(id) && id !== target, solved: [], seen: [], guessable: (t) => DG.guessable(t), hasAttempts: true, reviewDue: 0, example: true, seed });
    const p = SS.plan(g), keys = (p.practice || []).concat(p.mixed || []).map((x) => x.key).concat(p.exit ? p.exit.key : []), n = keys.filter((x) => warm.has(x)).length + g.practiceProblems.filter((x) => warm.has(x.key)).length;
    if (k) would += n; else { plans++; bad += n; ok(p.ok && p.practice.length === R.practice && !!p.exit, `${target}: a whole session without its warm-ups (${p.practice && p.practice.length} problems)`); }
  }); });
  ok(warm.size > 0 && plans > 100 && bad === 0, `no session plan holds a warm-up (${bad} in ${plans} plans)`);
  ok(would > 0, `and without the flag some would (${would}: the check can fail)`);
  ok(SS.plan({ target: targets[0], practiceProblems: [{ key: 'w', warmOnly: true }], seed: 1 }).ok === false, 'plan: a warm-up handed to it is left out');
}

// ---------------------------------------------------------------- the report
console.log('"Today\'s session": a plan for every skill that can be finished now (' + CAN.length + ' skills, the real bank and pool, ' + D.problems.length + ' problems)');
REPORT.forEach((row, i) => {
  console.log('\n  Student ' + (i + 1) + ': ' + row.student);
  console.log('    full session: ' + row.sm.full + '   shortened: ' + row.sm.short + '   none: ' + row.sm.none);
  Object.keys(row.sm.shape).sort((a, b) => row.sm.shape[b] - row.sm.shape[a]).forEach((k) => console.log('    ' + String(row.sm.shape[k]).padStart(4) + '  ' + k));
  const why = Object.keys(row.sm.why).sort((a, b) => row.sm.why[b] - row.sm.why[a]);
  if (why.length) console.log('    why (a session can have more than one):');
  why.forEach((k) => console.log('    ' + String(row.sm.why[k]).padStart(4) + '  ' + k));
});
console.log('\n  "full" = a worked example, ' + R.practice + ' practice problems and the exit question; the review and the mixed problems depend on the visit.');
REPORT.clean.forEach((x) => {
  console.log('\n  One clean session, ' + x.name + ': ' + x.done + ' of ' + x.full + ' skills that get a full session are done today after it (a step named on ' + x.asked + ' of them).');
  x.not.forEach((n) => console.log('    not done: ' + n.id + ' (' + n.why + ')'));
});
console.log('  Another seed gives other problems for ' + REPORT.seedDiffer + ' of ' + CAN.length + ' skills. ' + realPlans + ' plans made, ' + realRuns + ' sessions played through (' + realMs + ' ms).');
console.log('  Fuzz: ' + REPORT.fuzz + ' random events, no throw, no record changed.');
console.log('  Words: ' + (REPORT.strings ? REPORT.strings + ' ss- keys in src/strings.js checked.' : 'the ss- keys are not in src/strings.js yet (the integration adds them; the table is in the notes).'));
if (fails.length) {
  console.log('\n' + fails.length + ' of ' + checks + ' checks did not pass:');
  fails.forEach((f) => console.log('  ✗ ' + f));
  process.exit(1);
}
console.log('\nAll ' + checks + ' session checks pass.');
