/*
 * Print pack (build step 6, src/printpack.js) in Node: every skill's pick (its own problems, printable kinds only, the
 * pool first, problems seen this visit only when nothing else is left), the seed, the caps, the answers (the engine
 * finishes each printed problem with its worked lines, the last one the key's answer), ES5. Ideas step 3: the exit
 * ticket (fresh problems that fit half a page, one skill after another) and the "Find the mistake" worksheet (offered
 * items only, fresh, fair choices whose words pass the leak guard in both languages, the skills under only to fill).
 * Usage: node test/printpack.js
 */
const fs = require('fs');
const path = require('path');
const PR = require('../src/printpack.js');
const D = require('../src/problems.js');
const S = require('../src/engine.js');
const CFG = require('../src/steps-config.js');
const SK = require('../data/skills.json');

let pass = 0, fail = 0;
function ok(cond, name, detail) {
  if (cond) pass++;
  else { fail++; console.log('FAIL printpack: ' + name + (detail !== undefined ? ' -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
}
const config = CFG.print;
const skills = Array.isArray(SK) ? SK : SK.skills;
const byId = {};
D.problems.forEach((p) => { byId[p.id] = p; });
const kindCache = {};
const kindOf = (p) => { if (!(p.id in kindCache)) { let P = null; try { P = S.analyzeProblem(p.target || p.text); } catch (e) { P = null; } kindCache[p.id] = P && P.kind; } return kindCache[p.id]; };

// ---- 1. the config
ok(config && config.perSkill >= 1 && config.skillProblems >= config.perSkill && config.maxSkills >= 1 && Array.isArray(config.skipKinds), 'the print section of src/steps-config.js', config);
['graph', 'classify', 'interpret', 'words'].forEach((k) => ok(config.skipKinds.indexOf(k) >= 0, 'the kind "' + k + '" needs the screen and is left out'));

// ---- 2. every skill
let printableSkills = 0, none = [];
skills.forEach((s) => {
  const g = PR.pick([s.id], D.problems, { n: config.skillProblems, seed: 7, kindOf }, config);
  const own = D.problems.filter((p) => p.skills[0] === s.id && !p.warmOnly && config.skipKinds.indexOf(kindOf(p)) < 0);   // (never a warm-up, step A2)
  if (!own.length) { none.push(s.id); ok(g.length === 0, s.id + ': no printable problem, no group', g); return; }
  printableSkills++;
  const ids = g[0].ids;
  ok(g.length === 1 && g[0].skill === s.id && ids.length === Math.min(config.skillProblems, own.length), s.id + ': skillProblems of its own printable problems', ids);
  ok(ids.every((id) => byId[id].skills[0] === s.id && config.skipKinds.indexOf(kindOf(byId[id])) < 0 && byId[id].solution.length), s.id + ': each its own, printable, with a worked solution', ids);
  ok(new Set(ids).size === ids.length, s.id + ': each once');
  const poolN = own.filter((p) => p.pool).length, firstHand = ids.findIndex((id) => !byId[id].pool);
  ok(firstHand < 0 || firstHand >= Math.min(poolN, ids.length), s.id + ': the generated pool before the hand-written problems', ids);
});
console.log('Skills with problems that print: ' + printableSkills + ' of ' + skills.length + (none.length ? ' (none: ' + none.join(', ') + ')' : ''));
ok(printableSkills >= 105, 'most skills can be printed (109 today; the others need the screen: graphs, meaning questions, classifying)', printableSkills);

// ---- 3. problems seen this visit: left out while others are left, used last
{
  const id = 'lin-distribute';
  const all = PR.pick([id], D.problems, { n: 100, seed: 3, kindOf }, config)[0].ids;
  const avoid = {}; all.slice(0, all.length - 2).forEach((x) => { avoid[x] = true; });
  const g = PR.pick([id], D.problems, { n: 2, seed: 3, avoid, kindOf }, config)[0];
  ok(g.ids.every((x) => !avoid[x]) && g.seen === 0, 'seen problems left out while two others are left', g);
  const g3 = PR.pick([id], D.problems, { n: 3, seed: 3, avoid, kindOf }, config)[0];
  ok(g3.ids.length === 3 && g3.ids.filter((x) => avoid[x]).length === 1 && g3.seen === 1 && avoid[g3.ids[2]], 'a seen problem only when nothing else is left, and last', g3);
  // already on a sheet this visit (opts.later, ideas step 3 review): after the fresh ones, before the seen ones
  const later = {}; all.slice(0, 3).forEach((x) => { later[x] = true; });
  const seen2 = {}; all.slice(3, all.length - 2).forEach((x) => { seen2[x] = true; });
  const g4 = PR.pick([id], D.problems, { n: 6, seed: 3, avoid: seen2, later, kindOf }, config)[0];
  ok(g4.ids.length === 6 && g4.ids.slice(0, 2).every((x) => !later[x] && !seen2[x]) && g4.ids.slice(2, 5).every((x) => later[x]) && seen2[g4.ids[5]] && g4.seen === 1,
    'the fresh problems first, then those already printed, then a seen one', g4);
  ok(JSON.stringify(PR.pick([id], D.problems, { n: 4, seed: 9, kindOf }, config)) === JSON.stringify(PR.pick([id], D.problems, { n: 4, seed: 9, later: {}, kindOf }, config)), 'an empty later list changes nothing (pick)');
}

// ---- 4. the seed, several skills, the caps
{
  const a = PR.pick(['lin-distribute', 'lin-combine-first'], D.problems, { seed: 11, kindOf }, config);
  const b = PR.pick(['lin-distribute', 'lin-combine-first'], D.problems, { seed: 11, kindOf }, config);
  ok(JSON.stringify(a) === JSON.stringify(b), 'the same seed gives the same sheet');
  let differ = false;
  for (let seed = 12; seed < 30 && !differ; seed++) differ = JSON.stringify(PR.pick(['lin-distribute'], D.problems, { seed, kindOf }, config)) !== JSON.stringify(a.slice(0, 1));
  ok(differ, 'another seed can give other problems');
  ok(a.length === 2 && a.every((g) => g.ids.length === config.perSkill), 'perSkill problems for each skill', a);
  const many = PR.pick(skills.slice(0, 20).map((s) => s.id), D.problems, { seed: 1, kindOf }, config);
  ok(many.length <= config.maxSkills, 'at most maxSkills skills', many.length);
  ok(PR.pick(['nope'], D.problems, {}, config).length === 0 && PR.pick([], D.problems, {}, config).length === 0, 'an unknown skill or none: nothing');
  const twice = PR.pick(['lin-distribute', 'lin-distribute'], D.problems, { seed: 5, kindOf }, config);
  ok(new Set([].concat(...twice.map((g) => g.ids))).size === [].concat(...twice.map((g) => g.ids)).length, 'no problem twice on one sheet');
}

// ---- 5. the answers: the engine finishes each printable problem with its worked lines, the key's answer the last
let checked = 0;
D.problems.forEach((p) => {
  if (config.skipKinds.indexOf(kindOf(p)) >= 0) return;
  const ans = PR.answer(p);
  if (!(ans && ans === p.solution[p.solution.length - 1])) { ok(false, p.id + ': the answer is the last worked line', ans); return; }
  checked++;
});
ok(checked > 900, 'every printable problem has its answer', checked);
ok(PR.answer(null) === '' && PR.answer({ solution: [] }) === '', 'no solution: no answer');

// ---- 7. the exit ticket (ideas step 3): fresh problems on the skills practiced, half a page each copy
const T = require('../src/strings.js');
const EX = config.exit;
ok(EX && EX.problems >= 1 && EX.problems <= 3 && EX.maxSkills >= 1 && EX.maxChars > 0 && EX.maxLines > 0, 'the print.exit section: 1 to 3 problems, a length that fits half a page', EX);
const esWords = (p) => (p.story ? ((T.es.problems && T.es.problems[p.id] && T.es.problems[p.id][1]) || p.storyEs || '') : (p.textEs || p.text));
const exitFits = (p) => (p.story ? p.story : p.text).length <= EX.maxChars && p.solution.length <= EX.maxLines;
let exitSkills = 0, longestEs = 0;
skills.forEach((s) => {
  const t = PR.exitPick([s.id], D.problems, { seed: 9, kindOf }, config);
  // (a warm-up, step A2, is never on paper: a ticket asks the skill's own question, so a skill whose questions are tables
  // in words has fewer that fit)
  const fit = D.problems.filter((p) => p.skills[0] === s.id && !p.warmOnly && p.solution && p.solution.length && config.skipKinds.indexOf(kindOf(p)) < 0 && exitFits(p));
  ok(t.length === Math.min(EX.problems, fit.length), s.id + ': the exit ticket has min(problems, the skill\'s problems that fit) of them', { got: t.length, fit: fit.length });
  if (t.length) exitSkills++;
  ok(t.every((x) => !byId[x.id].warmOnly) && (t.length > 0 || !D.problems.some((p) => p.warmOnly && p.skills[0] === s.id)), s.id + ': no warm-up on a ticket, and a skill that has some still gets a ticket', t);
  ok(t.every((x) => x.skill === s.id && byId[x.id] && byId[x.id].skills[0] === s.id && exitFits(byId[x.id]) && config.skipKinds.indexOf(kindOf(byId[x.id])) < 0), s.id + ': each its own, printable, short enough for half a page', t);
  ok(new Set(t.map((x) => x.id)).size === t.length, s.id + ': no problem twice on a ticket');
  t.forEach((x) => { longestEs = Math.max(longestEs, esWords(byId[x.id]).length); });
});
console.log('Skills with an exit ticket: ' + exitSkills + ' of ' + skills.length + '; the longest Spanish words on a ticket: ' + longestEs + ' characters');
ok(exitSkills >= 100, 'most skills can have an exit ticket', exitSkills);
ok(longestEs <= Math.ceil(EX.maxChars * 1.25), 'the Spanish words fit half a page too (at most a quarter longer than maxChars)', longestEs);
{
  // one skill after another: three skills, one problem each; two skills, two and one; one skill, three
  const three = PR.exitPick(['lin-distribute', 'lin-combine-first', 'lin-two-step'], D.problems, { seed: 4, kindOf }, config);
  ok(three.length === 3 && three.map((x) => x.skill).join() === 'lin-distribute,lin-combine-first,lin-two-step', 'three skills: one problem of each, in the order given', three);
  const two = PR.exitPick(['lin-distribute', 'lin-combine-first'], D.problems, { seed: 4, kindOf }, config);
  ok(two.length === 3 && two.map((x) => x.skill).join() === 'lin-distribute,lin-combine-first,lin-distribute', 'two skills: the first gets the third problem', two);
  const five = PR.exitPick(['lin-distribute', 'lin-combine-first', 'lin-two-step', 'lin-one-step', 'lin-vars-both-sides'], D.problems, { seed: 4, kindOf }, config);
  ok(five.length === 3 && five.every((x) => ['lin-distribute', 'lin-combine-first', 'lin-two-step'].indexOf(x.skill) >= 0), 'more skills than maxSkills: the first ones only', five);
  const dup = PR.exitPick(['lin-distribute', 'lin-distribute', 'nope'], D.problems, { seed: 4, kindOf }, config);
  ok(dup.length === 3 && new Set(dup.map((x) => x.id)).size === 3 && dup.every((x) => x.skill === 'lin-distribute'), 'a skill named twice or an unknown one: the problems still differ', dup);
  ok(PR.exitPick([], D.problems, { kindOf }, config).length === 0 && PR.exitPick(null, D.problems, { kindOf }, config).length === 0, 'no skill: no ticket');
  // fresh: a problem opened this visit is never on the ticket, even when nothing else is left
  const fitD = D.problems.filter((p) => p.skills[0] === 'lin-distribute' && exitFits(p) && config.skipKinds.indexOf(kindOf(p)) < 0).map((p) => p.id);
  const avoid = {}; fitD.slice(0, fitD.length - 1).forEach((x) => { avoid[x] = true; });
  const left = PR.exitPick(['lin-distribute'], D.problems, { seed: 4, avoid, kindOf }, config);
  ok(left.length === 1 && left[0].id === fitD[fitD.length - 1], 'problems seen this visit are left out, even when only one is left', left);
  const all = {}; fitD.forEach((x) => { all[x] = true; });
  ok(PR.exitPick(['lin-distribute'], D.problems, { seed: 4, avoid: all, kindOf }, config).length === 0, 'every problem seen: no ticket rather than a seen one');
  ok(JSON.stringify(PR.exitPick(['lin-distribute'], D.problems, { seed: 21, kindOf }, config)) === JSON.stringify(PR.exitPick(['lin-distribute'], D.problems, { seed: 21, kindOf }, config)), 'the same seed gives the same ticket');
  let differ = false;
  for (let seed = 22; seed < 40 && !differ; seed++) differ = JSON.stringify(PR.exitPick(['lin-distribute'], D.problems, { seed, kindOf }, config)) !== JSON.stringify(PR.exitPick(['lin-distribute'], D.problems, { seed: 21, kindOf }, config));
  ok(differ, 'another seed can give another ticket');
  ok(PR.exitPick(['lin-distribute'], D.problems, { seed: 4, kindOf }, Object.assign({}, config, { exit: { problems: 1 } })).length === 1, 'a config override of one number keeps the others (one problem)');
  // a skill with nothing to print (graphs and the like) takes no place: the next skills practiced are on the ticket
  const screenOnly = skills.map((s) => s.id).filter((id) => PR.exitPick([id], D.problems, { seed: 4, kindOf }, config).length === 0);
  ok(screenOnly.length >= 3, 'some skills have no exit ticket (they need the screen)', screenOnly.length);
  const front = PR.exitPick(screenOnly.slice(0, 3).concat(['lin-distribute']), D.problems, { seed: 4, kindOf }, config);
  ok(front.length === 3 && front.every((x) => x.skill === 'lin-distribute'), 'three screen-only skills first: the ticket is of the printable skill after them', front);
  const mixed = PR.exitPick([screenOnly[0], 'lin-distribute', 'lin-two-step', 'lin-combine-first'], D.problems, { seed: 4, kindOf }, config);
  ok(mixed.length === 3 && mixed.map((x) => x.skill).join() === 'lin-distribute,lin-two-step,lin-combine-first', 'a screen-only skill first: the next three skills practiced, one problem each', mixed);
  // already on a sheet this visit (opts.later): only when no other is left
  const t1 = PR.exitPick(['lin-distribute'], D.problems, { seed: 4, kindOf }, config);
  const printed = {}; t1.forEach((x) => { printed[x.id] = true; });
  const t2 = PR.exitPick(['lin-distribute'], D.problems, { seed: 4, later: printed, kindOf }, config);
  ok(t2.length === 3 && t2.every((x) => !printed[x.id]), 'the next ticket: none of the problems already printed while others are left', t2);
  const lastOne = {}; fitD.slice(0, fitD.length - 1).forEach((x) => { lastOne[x] = true; });
  const t3 = PR.exitPick(['lin-distribute'], D.problems, { seed: 4, later: lastOne, kindOf }, config);
  ok(t3.length === 3 && t3[0].id === fitD[fitD.length - 1] && lastOne[t3[1].id] && lastOne[t3[2].id], 'one problem left that was never printed: it first, then printed ones fill the ticket', t3);
  // (step Q2) a skill with few problems that fit: ticket after ticket, never the one just printed (it came again about
  // once in 12 rounds of three tickets, and a browser check that prints three met it)
  for (const id of ['lin-interpret-solution', 'seq-arith-find-n']) {
    let same = 0, most = 0;
    for (let n = 1; n <= 400; n++) {
      const on = {}; let before = '';
      for (let k = 1; k <= 6; k++) {
        const got = PR.exitPick([id], D.problems, { seed: n * 7919 + k, avoid: {}, later: on, kindOf }, config).map((x) => x.id), key = got.slice().sort().join();
        if (key === before) same++;
        before = key; got.forEach((x) => { on[x] = k; }); most = Math.max(most, Object.keys(on).length);
      }
    }
    ok(same === 0 && most > 3, id + ': 2,400 new tickets in rounds of six, never the same problems as on the ticket before (' + most + ' problems fit)', same);
  }
  {
    const on = {}, own = D.problems.filter((p) => p.skills && p.skills[0] === 'lin-two-step' && PR.printable(p, { kindOf }, config)).map((p) => p.id);
    own.forEach((x, i) => { on[x] = own.length - i; });
    const old = PR.pick(['lin-two-step'], D.problems, { n: 2, seed: 5, later: on, kindOf }, config)[0].ids;
    ok(old.join() === own.slice(-2).reverse().join(), 'a skill whose problems were all printed: the ones printed longest ago come first', old);
  }
  const t4 = PR.exitPick(['lin-distribute'], D.problems, { seed: 4, avoid: lastOne, later: lastOne, kindOf }, config);
  ok(t4.length === 1 && t4[0].id === fitD[fitD.length - 1], 'avoid wins over later: a problem opened or shown this visit is never on a ticket', t4);
  ok(JSON.stringify(PR.exitPick(['lin-distribute', 'lin-two-step'], D.problems, { seed: 13, kindOf }, config)) === JSON.stringify(PR.exitPick(['lin-distribute', 'lin-two-step'], D.problems, { seed: 13, later: {}, kindOf }, config)), 'an empty later list changes nothing');
}

// ---- 8. the "Find the mistake" worksheet (ideas step 3): offered items only, fresh, fair choices
const F = require('../src/find.js');
const FC = CFG.find;
const FP = config.find;
ok(FP && FP.items >= 3 && FP.items <= 4 && FP.minItems >= 1 && FP.minItems <= FP.items && FP.under >= 0, 'the print.find section: 3 to 4 items', FP);
const skillById = {}; skills.forEach((s) => { skillById[s.id] = s; });
const prereqs = (id) => (skillById[id] && skillById[id].prerequisites) || [];
const findOpts = { es: T.es.mistakes };
// an item on paper: its problem's kind needs no screen (print.skipKinds; 54 of the 474 items are graphs)
const onPaper = (it) => config.skipKinds.indexOf(kindOf(byId[it.id])) < 0;
const confusable = (a, b) => F.confusable(a, b);
const leakOf = (text, P, lo) => { try { return S.leakCheck(String(text), P, lo); } catch (e) { return true; } };
// the page's own rule for a choice on paper (src/app.js prnFindLabel): the plain words when they pass the leak guard
// next to this problem, else the catalog label (which item() already ran through the guard)
const choiceWords = (id, lang, P, lo) => {
  const plain = T[lang]['find-ch-' + id] || T.en['find-ch-' + id];
  if (plain && !leakOf(T[lang]['find-ch-' + id] || plain, P, lo)) return T[lang]['find-ch-' + id] || plain;
  return lang === 'es' && T.es.mistakes[id] ? T.es.mistakes[id][0] : D.mistakeById(id).label;
};
function checkSheet(name, sheet, tier, avoid, under) {
  ok(sheet.length <= FP.items, name + ': at most find.items items', sheet.length);
  ok(new Set(sheet.map((x) => x.id)).size === sheet.length, name + ': no problem twice');
  sheet.forEach((x) => {
    const p = byId[x.id], it = p ? F.item(p, findOpts) : null;
    if (!it || !it.ok) { ok(false, name + ': ' + x.id + ' is an item Find the mistake offers', it && it.reason); return; }
    ok(!avoid[x.id], name + ': ' + x.id + ' is fresh (not opened or shown this visit)');
    ok(onPaper(it), name + ': ' + x.id + ' needs no screen (its kind is not in print.skipKinds)', kindOf(p));
    ok(it.skill === x.skill && (tier.indexOf(x.skill) >= 0 || under.indexOf(x.skill) >= 0), name + ': ' + x.id + ' is of a skill given (or one right under it)', x.skill);
    const ch = x.choices;
    ok(ch.length === FC.choices && new Set(ch).size === ch.length && ch.indexOf(it.mistake) >= 0, name + ': ' + x.id + ': three different choices, the planted mistake among them', ch);
    const others = ch.filter((c) => c !== it.mistake), mapped = {};
    it.tags.forEach((tg) => { if (D.tagToMistake[tg]) mapped[D.tagToMistake[tg]] = true; });
    ok(others.every((c) => it.distractors.indexOf(c) >= 0 && FC.notChoices.indexOf(c) < 0 && F.unnamed.indexOf(c) < 0 && !confusable(it.mistake, c) && !mapped[c] && D.mistakeById(c).id === c),
      name + ': ' + x.id + ': the other two are fair (the item\'s own distractors, not confusable, not named by the line\'s tags, not a catch-all)', others);
    // nothing on the student's sheet shows the fix, and the choices pass the leak guard in both languages
    let P = null; try { P = S.analyzeProblem(it.text); } catch (e) { P = null; }
    const lo = it.word ? { model: it.text } : undefined;
    const sq = (l) => String(l).replace(/\s+/g, '').replace(/\*/g, '').toLowerCase();
    ok(it.lines.slice(it.slip).every((l) => sq(l) !== sq(it.corrected)), name + ': ' + x.id + ': no line on the sheet is the corrected line');
    ['en', 'es'].forEach((lang) => ch.forEach((c) => ok(P && P.ok && !leakOf(choiceWords(c, lang, P, lo), P, lo), name + ': ' + x.id + ': the choice "' + c + '" in ' + lang + ' passes the leak guard')));
    ok(S.check(it.text, it.lines, it.word ? { word: true } : undefined).firstWrong === it.slip, name + ': ' + x.id + ': the engine still flags the slip line first', it.slip);
  });
}
let findSkills = 0, fromUnder = 0, shortSheets = 0;
const t0 = Date.now();
skills.forEach((s) => {
  const sheet = PR.findPick([s.id], F, { seed: 3, prereqs, findOpts, kindOf }, config);
  const own = F.forSkill(s.id, findOpts).filter(onPaper);
  const below = prereqs(s.id);
  checkSheet(s.id, sheet, [s.id], {}, below);
  const ownN = sheet.filter((x) => x.skill === s.id).length;
  ok(ownN === Math.min(FP.items, own.length), s.id + ': its own items first, as many as it has (up to find.items)', { ownN, own: own.length });
  if (own.length >= FP.minItems) ok(sheet.every((x) => x.skill === s.id), s.id + ': enough items of its own: none from the skills under it');
  else if (sheet.length > ownN) fromUnder++;
  if (sheet.length >= FP.minItems) findSkills++;
  else if (sheet.length) shortSheets++;
});
console.log('Skills with a Find the mistake sheet (' + FP.minItems + ' items or more): ' + findSkills + ' of ' + skills.length + ' (' + fromUnder + ' filled from the skills under them; ' + shortSheets + ' with fewer than ' + FP.minItems + ': no button) in ' + (Date.now() - t0) + ' ms');
ok(findSkills >= 60, 'many skills can have a Find the mistake sheet', findSkills);
{
  // several skills: one item from each in turn
  const sh = PR.findPick(['lin-distribute', 'lin-combine-first'], F, { seed: 5, prereqs, findOpts, kindOf }, config);
  checkSheet('two skills', sh, ['lin-distribute', 'lin-combine-first'], {}, []);
  ok(sh.length === FP.items && sh.map((x) => x.skill).join() === 'lin-distribute,lin-combine-first,lin-distribute,lin-combine-first', 'two skills: one item of each in turn', sh.map((x) => x.skill));
  // fresh: avoided problems (opened this visit, or shown in Find the mistake) never come back
  const avoid = {}; sh.forEach((x) => { avoid[x.id] = true; });
  const sh2 = PR.findPick(['lin-distribute', 'lin-combine-first'], F, { seed: 5, avoid, prereqs, findOpts, kindOf }, config);
  checkSheet('two skills, the first sheet seen', sh2, ['lin-distribute', 'lin-combine-first'], avoid, []);
  ok(sh2.length >= FP.minItems && sh2.every((x) => !avoid[x.id]), 'the next sheet: other items', sh2.map((x) => x.id));
  // every item of a skill seen: the skills under it fill the sheet, or there is none
  const allOwn = {}; F.forSkill('lin-distribute', findOpts).filter(onPaper).forEach((it) => { allOwn[it.id] = true; });
  const sh3 = PR.findPick(['lin-distribute'], F, { seed: 5, avoid: allOwn, prereqs, findOpts, kindOf }, config);
  checkSheet('every item of the skill seen', sh3, ['lin-distribute'], allOwn, prereqs('lin-distribute'));
  ok(sh3.every((x) => x.skill !== 'lin-distribute'), 'every item of the skill seen: none of its own', sh3);
  ok(PR.findPick(['lin-distribute'], F, { seed: 5, avoid: allOwn, findOpts, kindOf }, config).length === 0, 'no prerequisites given: nothing from under');
  ok(PR.findPick(['lin-distribute'], F, { seed: 5, avoid: allOwn, prereqs, findOpts, kindOf }, Object.assign({}, config, { find: { under: 0 } })).length === 0, 'find.under 0: never from the skills under');
  ok(JSON.stringify(PR.findPick(['lin-distribute'], F, { seed: 8, prereqs, findOpts, kindOf }, config)) === JSON.stringify(PR.findPick(['lin-distribute'], F, { seed: 8, prereqs, findOpts, kindOf }, config)), 'the same seed gives the same sheet');
  ok(PR.findPick([], F, { seed: 1 }, config).length === 0 && PR.findPick(['lin-distribute'], null, { seed: 1 }, config).length === 0, 'no skill or no Find the mistake: nothing');
  ok(PR.findPick(['lin-distribute'], F, { seed: 5, prereqs, findOpts, kindOf }, Object.assign({}, config, { find: { items: 3 } })).length === 3, 'find.items 3: three items');
  // a skill whose items are graphs: none of them on paper (they need the grid), the skills under fill the sheet
  const graphy = skills.map((s) => s.id).filter((id) => F.forSkill(id, findOpts).some((it) => !onPaper(it)));
  ok(graphy.length > 0, 'some skills have graph items in Find the mistake', graphy.length);
  graphy.forEach((id) => {
    const sh = PR.findPick([id], F, { seed: 6, prereqs, findOpts, kindOf }, config);
    ok(sh.every((x) => onPaper(byId[x.id])), id + ': no graph item on the worksheet', sh.map((x) => x.id));
  });
  // already on a sheet this visit (opts.later): only to fill a sheet that would be too short
  const first = PR.findPick(['lin-distribute'], F, { seed: 5, prereqs, findOpts, kindOf }, config);
  const later = {}; first.forEach((x) => { later[x.id] = true; });
  const next = PR.findPick(['lin-distribute'], F, { seed: 5, later, prereqs, findOpts, kindOf }, config);
  checkSheet('the next sheet after one printed', next, ['lin-distribute'], {}, prereqs('lin-distribute'));
  ok(next.length >= FP.minItems && next.every((x) => !later[x.id]), 'the next sheet after one printed: none of the printed items while others are left', next.map((x) => x.id));
  const allLater = {}; F.forSkill('lin-distribute', findOpts).filter(onPaper).forEach((it) => { allLater[it.id] = true; });
  const filled = PR.findPick(['lin-distribute'], F, { seed: 5, later: allLater, findOpts, kindOf }, config);
  ok(filled.length >= FP.minItems && filled.every((x) => allLater[x.id]), 'every item of the skill printed and no skill under: the printed ones fill the sheet rather than no sheet', filled.map((x) => x.id));
  const both = PR.findPick(['lin-distribute'], F, { seed: 5, avoid: allLater, later: allLater, findOpts, kindOf }, config);
  ok(both.length === 0, 'avoid wins over later: a problem opened or shown this visit is never on a worksheet', both);
}

// ---- 10. a sheet printed again (Step Q15): the key is for the sheet just printed, "New problems" is the page's own button
{
  const last = { ids: ['a1', 'a2', 'b1'], asked: ['A', 'B'], on: ['A', 'B'], seen: {} };
  const a = (now) => PR.again(last, Object.assign({ skills: ['A', 'B'], avoid: {}, key: false }, now));
  ok(PR.again(null, { skills: ['A'] }) === false && PR.again(undefined, { skills: ['A'], key: true }) === false, 'nothing printed yet: a new sheet');
  ok(a({ key: true }) === true && a({}) === true && a({ skills: ['B', 'A'] }) === true, 'the same skills: the same sheet, with the key and without it');
  // the student works on one of its problems after it was printed: the paper is still the one in the class's hands
  ok(a({ key: true, avoid: { a2: true } }) === true && a({ avoid: { a2: true } }) === false, 'a problem of the sheet opened since: the key still fits the paper, a plain sheet is drawn anew');
  ok(PR.again(Object.assign({}, last, { seen: { a2: true } }), { skills: ['A', 'B'], avoid: { a2: true }, key: false }) === true, 'a problem already seen when the sheet was drawn does not make it old');
  // the skills move on
  ok(a({ key: true, skills: ['C', 'A', 'B'] }) === true && a({ skills: ['C', 'A', 'B'] }) === false, 'one more skill practiced: the key is still for the printed sheet, a plain press gives a sheet with the new skill');
  ok(a({ key: true, skills: ['A'] }) === false && a({ key: true, skills: [] }) === false && a({ key: true, skills: ['C'] }) === false, 'a skill of the sheet no longer asked for: a new sheet with its own key');
  // a "Find the mistake" item can be of a skill under the ones asked for
  ok(PR.again({ ids: ['u1', 'u2', 'u3'], asked: ['A'], on: ['under', 'under2'], seen: {} }, { skills: ['A'], avoid: {}, key: true }) === true, 'items of the skills under the one asked for: the sheet is still that skill\'s');
  ok(PR.again({ ids: ['a1'], asked: ['A', 'B', 'C'], on: ['A'], seen: {} }, { skills: ['A', 'D'], avoid: {}, key: true }) === true, 'a sheet of one of three skills: the key needs that one only');
  const frozen = JSON.stringify(last); a({ key: true }); a({ avoid: { a1: true } });
  ok(JSON.stringify(last) === frozen, 'again() changes nothing it is given');
}

// ---- 9. the new words: every pr- key in both languages
['pr-exit-title', 'pr-name', 'pr-date', 'pr-find-note', 'pr-line', 'pr-find-which', 'pr-find-what', 'pr-find-write'].forEach((k) => {
  ok(typeof T.en[k] === 'string' && T.en[k].length > 0 && typeof T.es[k] === 'string' && T.es[k].length > 0 && T.en[k] !== T.es[k], 'the words "' + k + '" in English and Spanish');
});
ok(T.en['pr-line'].indexOf('{n}') >= 0 && T.es['pr-line'].indexOf('{n}') >= 0, 'a line on paper is named by its number');

// ---- 6. plain ES5, no DOM, storage, clock or network
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'printpack.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`|\.\.\.[A-Za-z_\[]|\bclass\b|\basync\b/.test(code.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/\/(?:[^\/\\\n]|\\.)+\/[gimuy]*/g, '0')), 'printpack.js is plain ES5');
ok(!/document|window|localStorage|sessionStorage|fetch|XMLHttpRequest|Date\b|setTimeout|Math\.random/.test(code), 'printpack.js has no DOM, storage, clock, network or randomness of its own');

console.log(`Print pack: ${pass}/${pass + fail}`);
process.exitCode = fail ? 1 : 0;
