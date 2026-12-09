/*
 * The quick check-up's tables (step N): every setting of the step N report (A to E, test/quick-sim.js) and the config in
 * src/tree-config.js, for each kind of student, quick start alone and quick start plus every region check, with the full
 * check-up (17 questions) for comparison. The bars are checked by test/diagnostic.js on the config.
 * Usage: node scripts/quick-checkup-sim.js [setting ...]     (no argument: every setting and the config)
 *        N=200 node scripts/quick-checkup-sim.js E            (fewer students, faster)
 *        START=low node scripts/quick-checkup-sim.js config   (the older starting point rule, diagnostic.quick.start.rule)
 * missBranch: of the students with a miss, the share whose starting point (the first Start here) is in the branch of
 * their first miss / whose Start here from that miss's region is; plotFromIneq: a first miss on an inequality and a start
 * on plotting points (the case behind the owner's decision 7, December 2026).
 * The students are our model, not real students (test/quick-sim.js says how); the pilot's paper comparison is the real test.
 */
'use strict';
const SIM = require('../test/quick-sim.js');

const N = Number(process.env.N) || 600;
const which = process.argv.slice(2);
const names = which.length ? which : Object.keys(SIM.SETTINGS).concat(['config']);
const KINDS = [['honest', {}], ['over', {}], ['under', {}], ['honest', { noise: true }], ['over', { noise: true }], ['under', { noise: true }], ['honest', { nothing: true }]];
names.forEach((name) => {
  const start = process.env.START ? { start: { rule: process.env.START } } : null;
  const S = SIM.setup(name === 'config' ? start : Object.assign({}, SIM.SETTINGS[name], start || {}));
  const chains = S.Q.order.map((b) => b + ': ' + S.Q.chains[b].join(' → ') + ' (entry ' + S.Q.entry[b] + ')').join('\n  ');
  console.log('\nSetting ' + name + (process.env.START ? ' (start.rule ' + process.env.START + ')' : '') + '\n  ' + chains);
  const rows = [];
  KINDS.forEach(([kind, o]) => {
    const r = SIM.row(S, kind, Object.assign({ n: o.nothing ? Math.min(N, 200) : N }, o));
    const label = (o.nothing ? 'knows almost nothing' : kind) + (o.noise ? ', noisy + patchy' : '');
    SIM.tableRows(label, r).forEach((x) => rows.push(x));
  });
  const full = SIM.fullRow(S, N);
  rows.push({ setting: 'honest', run: 'full check-up', questions: full.questions.toFixed(2), cards: '0', credited: full.credited.toFixed(2) });
  console.table(rows);
});
