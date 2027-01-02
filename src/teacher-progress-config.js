/*
 * Algebra Step Checker: the one config file for the class plan and each student's progress on the Teacher app
 * (src/teacher-progress.js). Every number a teacher might argue with is here, never in the rules or on the page.
 * The hand-off flags' own thresholds (stuck, the same mistake, answers with no steps) stay in src/tree-config.js and are
 * passed in as `rules`, so the student's card and this plan never disagree.
 * UMD like src/engine.js: Node require / window.StepCheckTeacherProgressConfig. Plain ES5.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StepCheckTeacherProgressConfig = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return {
    // What one student's box on the skills table says, from that student's rows on that skill:
    //  - minSeen: fewer problems and check-in questions than this, and the box says "Not enough yet";
    //  - got: this many different problems solved alone, on at least `days` different days; or `checkins` check-in days in
    //    a row passed. A check-in day is passed when at least `pass` of its questions on the skill are right, and
    //    not passed when fewer than `miss` are; one right of two says neither, and is left out;
    //  - clearAlone: after a check-in day that was not passed, this many newer problems solved alone bring "Got it" back;
    //  - checkinMisses: this many check-in days in a row not passed, and the student needs help with the skill.
    state: { minSeen: 2, got: { alone: 3, days: 2, checkins: 2, pass: 0.6 }, miss: 0.5, clearAlone: 2, checkinMisses: 2 },
    // Which skill the class works on next: the first skill of the unit, in the map's order, that at least `ready` of the
    // students with any work are ready for and at least `open` of them have not finished. `missed`: when this share of the
    // class already has an earlier skill of the unit, a student with no work on it counts as missing it. `lately`: trouble with an
    // earlier skill counts against a student who has the skills above it only when it came up in the last so many days.
    pick: { ready: 0.5, open: 0.5, missed: 0.6, lately: 28, ahead: 3 },
    // the unit the class is on, when the teacher has not said: the one with the most work in the last `recentDays` days
    recentDays: 14,
    // The week, Monday to Friday: what each day is for. warm: 'earlier' (the skill the first group needs), 'mistake' (the
    // class's top mistakes, in turn), 'older' (a skill most of the class has and has not met for `older.days` days, when
    // at least `older.share` has it), null (none). do: 'introduce', 'practice', 'groups', 'mixed', 'checkin'.
    week: [
      { day: 'mon', warm: 'earlier', main: 'introduce' },
      { day: 'tue', warm: 'mistake', main: 'practice' },
      { day: 'wed', warm: 'mistake', main: 'groups' },
      { day: 'thu', warm: 'older', main: 'mixed' },
      { day: 'fri', warm: null, main: 'checkin' }
    ],
    older: { days: 10, share: 0.5 },
    // the Friday check-in: questions on the week's skill, then on the older skill; `warm`: the questions of a printed
    // warm-up on a skill (never the check-in's own; scripts/checkin-data.js)
    // (paperOnly, step T5: every question of these skills is one a guess can answer, so their check-in is on paper, never
    // from a link; test/study.js keeps the list right)
    checkin: { current: 3, older: 2, warm: 3, paperOnly: ['found-classify-rational', 'num-classify-sum-product', 'exp-linear-or-exp-table', 'exp-linear-or-exp-context', 'stat-shape-center', 'stat-scatter-association'] },
    // the links of a group: how many problems, and the level the "Ready for more" group gets (1 easy to 3 harder)
    links: { problems: 5, harder: 3 },
    // One student over time: the check-in line to aim for; how many weeks a trend needs; how many points a week is "going
    // up" or "going down"; how many check-ins in a row under the aim say "change the plan"; how many next skills and
    // repeated mistakes are listed, and how often a mistake must come up to be listed.
    student: { aim: 0.8, trendWeeks: 4, trendStep: 0.02, underAim: 3, next: 3, mistakes: 3, mistakeTimes: 2 },
    // "Did it work?": check-in days before and after that are compared, how many are needed after, how many points apart
    // is more than "about the same", and how many questions each side needs before the two are compared at all
    compare: { before: 3, after: 3, apart: 0.1, questions: 6 }
  };
}));
