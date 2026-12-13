/*
 * Teacher links (build step 5, src/links.js) in Node: reading the address, the standard codes, every skill and every
 * standard of the real map giving a set, a set kept in its order, unknown values, the numbers from the config, the
 * teacher's list (docs/teacher-links.md) up to date, ES5. Ideas step 2: the teacher's typed problems (?p=: a plus kept,
 * the cap, a broken piece, each read by the engine, the ones it can't read skipped and counted, the same problem once),
 * the link maker's pieces (write() read back by parse() and resolve() for every kind and hard words, idsFrom(),
 * worksheet() line by line, classCode()) and its data (scripts/link-maker-data.js against the rule). Ideas step 5, class
 * pacing: ?unit= (unit(), unitKey(): every region, the aliases, capitals and spaces, one the map does not have, beside a
 * set and a class code) and write() with a unit, read back.
 * Usage: node test/links.js
 */
const fs = require('fs');
const path = require('path');
const L = require('../src/links.js');
const D = require('../src/problems.js');
const CFG = require('../src/steps-config.js');
const SK = require('../data/skills.json');
const NYS = require('../data/nys-algebra1-standards.json');

let pass = 0, fail = 0;
function ok(cond, name, detail) {
  if (cond) pass++;
  else { fail++; console.log('FAIL links: ' + name + (detail !== undefined ? ' -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); }
}
const skills = Array.isArray(SK) ? SK : SK.skills;
const config = CFG.links;
const data = { problems: D.problems, skills, config };
const byId = {};
D.problems.forEach((p) => { byId[p.id] = p; });

// ---- 1. the config
ok(config && config.maxProblems >= 3 && config.maxSet >= config.maxProblems && config.maxSkills >= 1 && config.maxChars >= 100, 'the links section of src/steps-config.js', config);

// ---- 2. parse()
const P = (s) => L.parse(s, config);
ok(P('') === null && P('?lang=es&teacher=1') === null && P('?class=K7QM-2P') === null, 'parse: no link in an address without one');
ok(JSON.stringify(P('?skill=lin-distribute')) === JSON.stringify({ kind: 'skill', values: ['lin-distribute'] }), 'parse: one skill', P('?skill=lin-distribute'));
ok(JSON.stringify(P('?lang=es&skill=a,b,%20c&class=X')) === JSON.stringify({ kind: 'skill', values: ['a', 'b', 'c'] }), 'parse: skills joined by commas, spaces and other settings around it', P('?lang=es&skill=a,b,%20c&class=X'));
ok(P('?skill=a,b,c,d,e').values.length === config.maxSkills, 'parse: at most maxSkills skills');
ok(P('?skill=a,a,b').values.join() === 'a,b', 'parse: the same value once');
ok(P('?standard=A.REI.3').kind === 'standard' && P('?standard=A.REI.3').values[0] === 'A.REI.3', 'parse: a standard');
ok(P('?set=lin-1,lin-2').kind === 'set' && P('?set=' + Array(30).fill(0).map((_, i) => 'p' + i).join(',')).values.length === config.maxSet, 'parse: a set, at most maxSet');
ok(P('?standard=A.REI.3&skill=x&set=y').kind === 'set' && P('?standard=A.REI.3&skill=x').kind === 'skill', 'parse: set, then skill, then standard');
ok(P('?skill=%E0%A4%A') === null || P('?skill=%E0%A4%A').kind === 'skill', 'parse: a broken escape is no link, never a throw');
ok(P('?skill=' + 'x'.repeat(5000)).values[0].length <= config.maxChars, 'parse: a very long value is cut');
ok(P('?myskill=lin-distribute') === null && P('?skills=x') === null, 'parse: only the exact names');

// ---- 3. standardKey()
const SKEY = { 'A.REI.3': 'AI-A.REI.3', 'AI-A.REI.3': 'AI-A.REI.3', 'ai-a.rei.3': 'AI-A.REI.3', 'a-rei.3': 'AI-A.REI.3', 'AI A.REI.3': 'AI-A.REI.3',
  'A.SSE.1a': 'AI-A.SSE.1a', 'A.SSE.1A': 'AI-A.SSE.1a', 'N.RN.3b': 'AI-N.RN.3b', 'F.IF.7a': 'AI-F.IF.7a', '': '', 'lin-distribute': '', 'A.REI': '', 'AI-A.REI.3x4': '', '<b>': '' };
Object.keys(SKEY).forEach((k) => ok(L.standardKey(k) === SKEY[k], 'standardKey("' + k + '")', L.standardKey(k)));

// ---- 4. every skill gives a set of its own problems
let skillsWith = 0;
skills.forEach((s) => {
  const r = L.resolve({ kind: 'skill', values: [s.id] }, data, config);
  if (r.ids.length) skillsWith++;
  ok(r.ids.length >= 1 && r.ids.length <= config.maxProblems && r.ids.every((id) => byId[id] && byId[id].skills[0] === s.id) && new Set(r.ids).size === r.ids.length,
    'skill ' + s.id + ': 1 to maxProblems of its own problems, each once', r.ids);
  const hand = r.ids.filter((id) => !byId[id].pool), firstPool = r.ids.findIndex((id) => byId[id].pool);
  ok(firstPool < 0 || hand.every((id) => r.ids.indexOf(id) < firstPool), 'skill ' + s.id + ': hand-written problems before the pool', r.ids);
});
console.log('Skills with a link: ' + skillsWith + ' of ' + skills.length);
const two = L.resolve({ kind: 'skill', values: ['lin-distribute', 'lin-combine-first'] }, data, config);
ok(two.ids.length === config.maxProblems && byId[two.ids[0]].skills[0] === 'lin-distribute' && byId[two.ids[1]].skills[0] === 'lin-combine-first', 'two skills: taken in turn', two.ids);
const mixed = L.resolve({ kind: 'skill', values: ['nope', 'lin-distribute'] }, data, config);
ok(mixed.unknown.join() === 'nope' && mixed.skills.join() === 'lin-distribute' && mixed.ids.length > 0, 'an unknown skill is listed and left out', mixed);
const none = L.resolve({ kind: 'skill', values: ['nope'] }, data, config);
ok(none.ids.length === 0 && none.unknown.join() === 'nope', 'only unknown skills: no problems', none);

// ---- 5. every standard of the NYS list that a skill carries gives a set; the others give none
const tagged = {};
skills.forEach((s) => (s.standards || []).forEach((c) => { tagged[c] = true; }));
let stdWith = 0;
NYS.standards.forEach((st) => {
  const key = L.standardKey(st.code);
  ok(!!key, 'the NYS code ' + st.code + ' reads as a standard');
  const r = L.resolve({ kind: 'standard', values: [st.code] }, data, config);
  if (tagged[key]) {
    stdWith++;
    ok(r.ids.length >= 1 && r.ids.length <= config.maxProblems && r.standards.join() === key &&
      r.ids.every((id) => r.skills.indexOf(byId[id].skills[0]) >= 0) && r.skills.every((id) => skills.find((s) => s.id === id).standards.indexOf(key) >= 0),
    'standard ' + key + ': problems of its own skills', r);
    const firsts = r.ids.slice(0, Math.min(r.skills.length, config.maxProblems)).map((id) => byId[id].skills[0]);
    ok(new Set(firsts).size === firsts.length, 'standard ' + key + ': the skills taken in turn', firsts);
  } else ok(r.ids.length === 0 && r.unknown.length === 1, 'standard ' + key + ': no skill carries it, no set', r);
});
console.log('Standards with a link: ' + stdWith + ' of ' + NYS.standards.length);
ok(stdWith >= 45, 'most NYS standards have a link', stdWith);
ok(JSON.stringify(L.resolve({ kind: 'standard', values: ['a-rei.3'] }, data, config)) === JSON.stringify(L.resolve({ kind: 'standard', values: ['AI-A.REI.3'] }, data, config)), 'a standard written two ways gives the same set');

// ---- 6. a set: its order, unknown ids, the cap
const ids = D.problems.slice(0, 40).map((p) => p.id);
const set = L.resolve({ kind: 'set', values: [ids[5], 'nope', ids[2], ids[5], ids[9]] }, data, config);
ok(set.ids.join() === [ids[5], ids[2], ids[9]].join() && set.unknown.join() === 'nope', 'set: in its order, each once, an unknown id left out', set);
ok(L.resolve({ kind: 'set', values: ids }, data, config).ids.length === config.maxSet, 'set: at most maxSet');
ok(L.resolve(null, data, config).ids.length === 0, 'no link: no problems');
// a parsed address all the way through
const full = L.resolve(L.parse('?lang=es&set=' + ids[1] + ',' + ids[0], config), data, config);
ok(full.kind === 'set' && full.ids.join() === ids[1] + ',' + ids[0], 'parse then resolve', full);

// ---- 7. the config is followed
const small = L.resolve({ kind: 'skill', values: ['lin-distribute'] }, data, { maxProblems: 2 });
ok(small.ids.length === 2, 'maxProblems from the config', small.ids);
ok(L.parse('?skill=a,b,c', { maxSkills: 1 }).values.length === 1, 'maxSkills from the config');

// ---- 7b. the teacher's typed problems (?p=, ideas step 2)
const S = require('../src/engine.js');
const analyze = (t) => S.analyzeProblem(t);
const dataP = { problems: D.problems, skills, config, analyze };
ok(config.maxTyped === 12 && config.maxTypedChars >= 120, 'the config: at most 12 typed problems, each of a fair length', config);
const enc = encodeURIComponent;
const pq = '?p=' + enc('Solve 3x + 5 = 20') + '&lang=es&p=' + enc('Factor x^2 - 9');
ok(JSON.stringify(P(pq)) === JSON.stringify({ kind: 'p', values: ['Solve 3x + 5 = 20', 'Factor x^2 - 9'], dropped: 0 }), 'parse: p= repeated, in order, other settings between', P(pq));
ok(P('?p=Solve 3x+5=20').values[0] === 'Solve 3x+5=20', 'parse: a "+" typed by hand stays a plus (never a space)', P('?p=Solve 3x+5=20'));
ok(P('?p=Solve%203x%2B5%3D20').values[0] === 'Solve 3x+5=20', 'parse: %2B is a plus too');
ok(P('?p=' + enc('Simplify  2(x + 3)\n − 4 ')).values[0] === 'Simplify 2(x + 3) − 4', 'parse: spaces and line breaks tidied, the minus sign kept', P('?p=' + enc('Simplify  2(x + 3)\n − 4 ')));
ok(JSON.stringify(P('?p=x%2B1%3D2&p=%E0%A4%A&p=&p=%20')) === JSON.stringify({ kind: 'p', values: ['x+1=2'], dropped: 1 }), 'parse: a piece that does not decode is counted, an empty one is not', P('?p=x%2B1%3D2&p=%E0%A4%A&p=&p=%20'));
const many = '?' + Array.from({ length: 15 }, (_, i) => 'p=' + enc('Solve x + ' + (i + 1) + ' = 20')).join('&');
ok(P(many).values.length === config.maxTyped && P(many).dropped === 15 - config.maxTyped, 'parse: at most maxTyped, the rest counted', P(many));
ok(P('?set=lin-1&p=x%3D1').kind === 'set' && P('?skill=lin-distribute&p=x%3D1').kind === 'p' && P('?p=x%3D1&standard=A.REI.3').kind === 'p', 'parse: set, then p, then skill, then standard');
ok(P('?pp=x') === null && P('?ap=x') === null && P('?map=1') === null, 'parse: only the exact name p');
// an address a form or URLSearchParams wrote again (a space is "+", a plus %2B) still reads; so does a hand-typed plus
const reenc = (q) => { const u = new URL('https://x.test/' + q); u.searchParams.append('teacher', '1'); return u.search; };
const formQ = reenc('?p=' + enc('Solve 3x + 5 = 20') + '&p=' + enc('Factor x^2 - 9'));
ok(/\+/.test(formQ) && JSON.stringify(P(formQ).values) === JSON.stringify(['Solve 3x + 5 = 20', 'Factor x^2 - 9']), 'parse: a link written again by URLSearchParams reads the same', [formQ, P(formQ)]);
ok(P('?p=Solve%203x+5=20').values[0] === 'Solve 3x+5=20' && !P('?p=Solve%203x+5=20').alt, 'parse: with %20 in it, a "+" is a plus');
ok(JSON.stringify(P('?p=x+1%3D2')) === JSON.stringify({ kind: 'p', values: ['x+1=2'], dropped: 0, alt: ['x 1=2'] }) && P('?p=Solve+x%3D5').values[0] === 'Solve x=5', 'parse: with neither, read both ways (a "+" after a word a space first)', [P('?p=x+1%3D2'), P('?p=Solve+x%3D5')]);
const rAlt = L.resolve(P('?p=Simplify+x%5E2+x&p=x+1%3D2'), { analyze: (t) => S.analyzeProblem(t) }, config);
ok(rAlt.typed['link:1'] === 'Simplify x^2 x' || rAlt.typed['link:1'] === 'Simplify x^2+x', 'resolve: the reading the engine reads is kept', rAlt);
ok(rAlt.typed['link:2'] === 'Solve x+1=2', 'resolve: "x+1=2" with a hand-typed plus (and "Solve " in front)', rAlt);
// what a form or URLSearchParams writes (a space is "+") reads back as typed, also with no %20 and no %2B in it: a sign
// between two "+" ("4+-+x") or an escape between two "+" ("2x+%3D+10") is a space (review: the page's own address used to
// be written again this way, and "4x - 2 (x - 1)" came back as 4x+-+2+(x+-+1), another problem)
['Simplify: 2 (x - 4) - x', '4x - 2 (x - 1)', 'Factor: x^2 - 9', '4 - x', '2x = 10', 'Solve 3x + 5 = 20', 'Evaluate 3x + 2 for x = 4'].forEach((v) => {
  const q = '?' + new URLSearchParams({ class: 'K7M2QX', p: v }).toString();
  ok(P(q).values[0] === v, 'parse: written again by URLSearchParams, "' + v + '" reads back as typed', [q, P(q)]);
});
ok(P('?p=x^2+1').values[0] === 'x^2+1' && P('?p=3x+5=20').values[0] === '3x+5=20', 'parse: a hand-typed plus beside "^" or "=" stays a plus');

const TC = (t) => L.typedCheck(t, analyze, config);
ok(TC('Solve 3x + 5 = 20').ok && TC('Factor x^2 - 9').ok && TC('Find the mean of 3, 5, 7').ok && TC('Solve x + y = 5, x - y = 1').ok && TC('Evaluate 3x + 2 for x = 4').ok,
  'typedCheck: equations, factoring, data, a system and Evaluate open');
ok(TC('Sovle 2x = 4').why === 'unreadable' && TC('hello there').why === 'unreadable' && TC('').why === 'empty' && TC('   ').why === 'empty', 'typedCheck: what the engine can\'t read, and nothing, are skipped');
ok(TC('Solve x = ' + '1 + '.repeat(80) + '1').why === 'too-long', 'typedCheck: a problem longer than maxTypedChars is skipped, never cut');
ok(TC('Solve 3x + 5 = 20 https://example.com').why === 'address' && TC('Solve 3x + 5 = 20 www.example.com').why === 'address' && TC('Solve x@y = 2').why === 'address', 'typedCheck: a web or mail address never rides in a link');
ok(TC('Solve 3x + 5 = 20\u0007').why === 'characters', 'typedCheck: a control character is refused');
const inText = D.problems.find((p) => { try { return S.analyzeProblem(p.text).kind === 'interpret'; } catch (e) { return false; } });
const TCL = (t) => L.typedCheck(t, analyze, Object.assign({}, config, { maxTypedChars: 5000 }));
ok(!!inText && TCL(inText.text).why === 'by-id', 'typedCheck: a meaning question (its key is in its words) goes by its id only, whatever its length', inText && TCL(inText.text));
ok(!L.typedCheck('Solve 3x + 5 = 20', null, config).ok, 'typedCheck: with no engine nothing opens');
// a problem with no verb opens as a student sees every problem: "Solve " or "Simplify " in front, only when the engine
// reads it with the verb as the very same problem
ok(TC('3x + 5 = 20').text === 'Solve 3x + 5 = 20' && TC('2x + 1 > 5').text === 'Solve 2x + 1 > 5' && TC('x + y = 10, x - y = 2').text === 'Solve x + y = 10, x - y = 2' &&
  TC('4x - 2 (x - 1)').text === 'Simplify 4x - 2 (x - 1)', 'typedCheck: "Solve " in front of an equation, an inequality or a system, "Simplify " in front of an expression',
  ['3x + 5 = 20', '2x + 1 > 5', 'x + y = 10, x - y = 2', '4x - 2 (x - 1)'].map((t) => TC(t).text));
ok(TC('Solve: 3x+5=20').text === 'Solve: 3x+5=20' && TC('Factor x^2 - 9').text === 'Factor x^2 - 9' && TC('y = 2x + 3').text === 'y = 2x + 3' && TC('Graph y = 2x + 1').text === 'Graph y = 2x + 1',
  'typedCheck: a problem with its verb, and one whose verb is not sure (y = 2x + 3), as typed');
['3x + 5 = 20', '4x - 2 (x - 1)', 'x + y = 10, x - y = 2', '12/3*2'].forEach((t) => {
  const a = S.analyzeProblem(t), b = S.analyzeProblem(TC(t).text);
  ok(b.ok && a.kind === b.kind && a.verb === b.verb && a.normalized === b.normalized && a.answerText === b.answerText, 'typedCheck: "' + TC(t).text + '" is the same problem as "' + t + '"');
});

const R = (q) => L.resolve(P(q), dataP, config);
const r1 = R('?p=' + enc('Solve 3x + 5 = 20') + '&p=' + enc('Sovle 2x = 4') + '&p=' + enc('Factor x^2 - 9') + '&p=' + enc('solve 3x+5 = 20') + '&p=' + enc('Graph y = 2x + 1'));
ok(JSON.stringify(r1.ids) === JSON.stringify(['link:1', 'link:2', 'link:3']) && r1.typed['link:1'] === 'Solve 3x + 5 = 20' && r1.typed['link:2'] === 'Factor x^2 - 9' && r1.typed['link:3'] === 'Graph y = 2x + 1',
  'resolve: the typed problems in order, each an id of its own, the same problem (spaces and capitals aside) once', r1);
ok(JSON.stringify(r1.skipped) === JSON.stringify([{ n: 2, why: 'unreadable' }]) && r1.skills.length === 0 && r1.unknown.length === 0, 'resolve: the one the engine can\'t read is skipped, with its place; no skill guessed', r1);
ok(r1.ids.every((id) => id.indexOf(L.typedPrefix) === 0) && D.problems.every((p) => p.id.indexOf(':') < 0), 'a typed problem\'s id can never be a bank id');
const r2 = R(many);
ok(r2.ids.length === config.maxTyped && r2.skipped.length === 15 - config.maxTyped && r2.skipped.every((x) => x.why === 'left-out' && x.n === null), 'resolve: past the cap, counted as left out', r2.skipped);
const r3 = R('?p=' + enc('hello') + '&p=' + enc('Sovle 2x = 4'));
ok(r3.ids.length === 0 && r3.skipped.length === 2, 'resolve: none readable, no problems (the page opens as usual)', r3);
ok(L.resolve(P('?p=' + enc('Solve 3x + 5 = 20')), { problems: D.problems, skills }, config).ids.length === 0, 'resolve: no engine given, nothing opens');
const rSame = R('?p=' + enc('Solve: 3x+5=20') + '&p=' + enc('3x + 5 = 20') + '&p=' + enc('Evaluate 2x + 3 for x = 4') + '&p=' + enc('Simplify 2(4) + 3'));
ok(JSON.stringify(rSame.ids) === JSON.stringify(['link:1', 'link:2', 'link:3']) && rSame.typed['link:1'] === 'Solve: 3x+5=20', 'resolve: the same problem as the engine reads it opens once ("Solve: 3x+5=20" and "3x + 5 = 20"); Evaluate and Simplify of the same numbers stay two', rSame.typed);
ok(JSON.stringify(Object.keys(L.resolve(P('?skill=lin-distribute'), data, config)).sort()) === JSON.stringify(Object.keys(r1).sort()), 'resolve: every kind gives the same fields');

// ---- 7c. the link maker's pieces: write() read back, idsFrom(), worksheet(), classCode()
const W = (o) => L.write(o, config);
ok(W({ kind: 'skill', values: ['lin-distribute'] }) === 'skill=lin-distribute' && W({ kind: 'standard', values: ['A.REI.3'] }) === 'standard=A.REI.3', 'write: a skill, a standard');
ok(W({ kind: 'set', values: ['lin-3', 'lin-4', 'lin-3'], cls: 'k7m2qx' }) === 'class=K7M2QX&set=lin-3,lin-4', 'write: a set, each once, the class code first and in capitals');
ok(W({ kind: 'set', values: ['lin-3'], cls: 'nope' }) === 'set=lin-3' && W({ kind: 'skill', values: [] }) === '' && W({ kind: 'zzz', values: ['x'] }) === '' && W(null) === '', 'write: no class code that is not one, nothing to open is ""');
const hard = ['Solve 3x + 5 = 20', 'Simplify 2(x + 3) − 4', 'Factor x^2 − 9', 'Solve 2x + 3 ≤ 7', 'Evaluate 3x² + 2 for x = −1', 'Solve x + y = 5, x − y = 1', 'Find the mean of 3, 5, 7',
  'Solve 2,5x = 10', 'Simplify 12/3·2', 'Solve |x − 2| = 5 & more', 'Solve 50% of x = 20 #1', 'Solve x/2 = 3; then x', 'Resuelve 3x + 5 = 20'];
const back = P('?' + W({ kind: 'p', values: hard, cls: 'K7M2QX' }));
ok(JSON.stringify(back.values) === JSON.stringify(hard.slice(0, config.maxTyped)) && back.dropped === 0, 'write then parse: every typed problem comes back letter for letter (+, &, #, %, ;, =, ², −, ≤, a comma), up to the cap', back);
ok(L.classCode('k7m-2qx') === 'K7M2QX' && L.classCode('K7M2Q') === '' && L.classCode('K7M2Q0') === '' && L.classCode('') === '', 'classCode: as the server writes it, or ""');
[['skill', ['lin-distribute']], ['standard', ['A.REI.3']], ['set', ['lin-3', 'lin-1']]].forEach(([kind, values]) => {
  const q = '?' + W({ kind, values, cls: 'K7M2QX' });
  const viaLink = L.resolve(P(q), data, config).ids, direct = L.resolve({ kind, values }, data, config).ids;
  ok(viaLink.length > 0 && JSON.stringify(viaLink) === JSON.stringify(direct), 'write then parse then resolve: ' + kind + ' opens the same problems', { q, viaLink, direct });
});
ok(JSON.stringify(L.idsFrom('https://x.test/?set=lin-3\nlin-4, expr-2;lin-1  https://x.test/?class=K7M2QX&set=lin-5,lin-6 lin-4 https://x.test/?skill=lin-distribute')) ===
  JSON.stringify(['lin-3', 'lin-4', 'expr-2', 'lin-1', 'lin-5', 'lin-6', 'https://x.test/?skill=lin-distribute']), 'idsFrom: ids and set= links, in order, each once; another link stays as it is',
  L.idsFrom('https://x.test/?set=lin-3\nlin-4, expr-2;lin-1  https://x.test/?class=K7M2QX&set=lin-5,lin-6 lin-4 https://x.test/?skill=lin-distribute'));
ok(L.idsFrom('').length === 0 && L.idsFrom(null).length === 0, 'idsFrom: nothing pasted, no ids');
const ws = L.worksheet('1. Solve 3x + 5 = 20\n\nb) Sovle 2x = 4\r\n(3) Factor x^2 - 9\nSolve 3x+5 = 20\n  \n12) Solve 2.5x = 10\nSolve x = ' + '1 + '.repeat(80) + '1', analyze, config);
ok(JSON.stringify(ws.problems) === JSON.stringify(['Solve 3x + 5 = 20', 'Factor x^2 - 9', 'Solve 2.5x = 10']), 'worksheet: the problems that open, the numbering ("1.", "b)", "(3)", "12)") left out, a decimal kept', ws.problems);
ok(JSON.stringify(ws.lines.map((r) => [r.n, r.ok, r.why, r.same])) === JSON.stringify([[1, true, null, 0], [3, false, 'unreadable', 0], [4, true, null, 0], [5, false, 'same', 1], [7, true, null, 0], [8, false, 'too-long', 0]]),
  'worksheet: each line by its number in the box (empty lines counted, not listed): unreadable, the same as line 1, too long', ws.lines.map((r) => [r.n, r.ok, r.why, r.same]));
ok(ws.lines[1].P && ws.lines[1].P.ok === false && /read/.test(ws.lines[1].P.message || ''), 'worksheet: a line it can\'t read carries the engine\'s own words', ws.lines[1].P);
const ws2 = L.worksheet(Array.from({ length: 14 }, (_, i) => 'Solve x + ' + (i + 1) + ' = 20').join('\n'), analyze, config);
ok(ws2.problems.length === config.maxTyped && ws2.lines.filter((r) => r.why === 'over').map((r) => r.n).join() === '13,14', 'worksheet: past maxTyped, the lines are named', ws2.lines.slice(-2));
// a real worksheet: a heading, numbering, no verbs, the same problem written two ways, and wordings the engine can't read
const ws3 = L.worksheet(['Solve each equation.', '1. 3x + 5 = 20', 'a) Solve: 3x+5=20', '2) 2(x + 3) - 4', 'Find the value of x: 4x - 1 = 11', 'Solve and check: 2x+1=9',
  '5x = 10 (show your work)', 'Find the slope of the line through (1,2) and (3,6)', 'y = 2x + 3'].join('\n'), analyze, config);
ok(JSON.stringify(ws3.problems) === JSON.stringify(['Solve 3x + 5 = 20', 'Simplify 2(x + 3) - 4', 'y = 2x + 3']), 'worksheet: a problem with no verb opens with "Solve " or "Simplify " in front', ws3.problems);
ok(JSON.stringify(ws3.lines.map((r) => [r.n, r.why, r.same])) === JSON.stringify([[1, 'heading', 0], [2, null, 0], [3, 'same', 2], [4, null, 0], [5, 'unreadable', 0], [6, 'unreadable', 0], [7, 'unreadable', 0], [8, 'unreadable', 0], [9, null, 0]]),
  'worksheet: a line with no math is a heading; "Solve: 3x+5=20" is the same problem as "3x + 5 = 20"', ws3.lines.map((r) => [r.n, r.why, r.same]));
ok(JSON.stringify(ws3.lines.map((r) => r.suggest)) === JSON.stringify([null, null, null, null, 'Solve 4x - 1 = 11', 'Solve 2x+1=9', 'Solve 5x = 10', null, null]),
  'worksheet: a line in a common wording the engine can\'t read gets words it can read, as a suggestion only (a heading and the slope line none)', ws3.lines.map((r) => r.suggest));
// every bank problem a teacher could type (no story, not a meaning question) opens from a link as itself
let typedBank = 0, typedOff = [];
D.problems.filter((p) => !p.pool && !p.story).forEach((p) => {
  const r = L.resolve(P('?' + W({ kind: 'p', values: [p.text] })), dataP, config);
  const k = S.analyzeProblem(p.text).kind;
  if (k === 'interpret') { ok(r.ids.length === 0 && r.skipped[0].why === 'by-id', 'a meaning question by id only: ' + p.id); return; }
  if (r.ids.length === 1 && r.typed['link:1'] === p.text.replace(/\s+/g, ' ').trim()) typedBank++; else typedOff.push(p.id);   // every bank problem has its verb
});
ok(typedOff.length === 0, 'every hand-written bank problem (no story) typed into a link opens as itself', typedOff);
console.log('Hand-written bank problems typed into a link: ' + typedBank + ' open');

// ---- 7d. the link maker's data (scripts/link-maker-data.js, inlined in dist/teacher.html)
const LMD = require('../scripts/link-maker-data.js').build();
ok(LMD.skills.length === skillsWith && LMD.skills.every((s) => s.n === L.resolve({ kind: 'skill', values: [s.id] }, data, config).ids.length && s.name && LMD.units.some((u) => u.id === s.unit)),
  'maker data: every skill with a link, its count by the rule, its branch named', LMD.skills.length);
ok(LMD.standards.length === stdWith && LMD.standards.every((s) => s.n === L.resolve({ kind: 'standard', values: [s.code] }, data, config).ids.length && s.n > 0), 'maker data: every standard with a link, its count by the rule', LMD.standards.length);
ok(LMD.ids.length === D.problems.length && LMD.ids.every((id, i) => id === D.problems[i].id), 'maker data: every problem id a set can name');
ok(!/"(?:text|story|solution|sample|target)"/.test(JSON.stringify(LMD)), 'maker data: names, codes and ids only (no problem text, story, solution or work)');

// ---- 7e. class pacing (ideas step 5): ?unit=, unitKey(), write() with a unit, the maker's units
{
  const units = [];
  skills.forEach((s) => { if (units.indexOf(s.unit) < 0) units.push(s.unit); });
  const U = (q) => L.unit(q, units, config);
  ok(U('') === null && U('?skill=lin-1&class=K7M2QX') === null && U('?unit=') === null && U('?unit=%20') === null, 'unit: none in an address without one (or an empty one)');
  units.forEach((u) => ok(JSON.stringify(U('?unit=' + u)) === JSON.stringify({ raw: u, id: u }), 'unit: every region id reads as itself: ' + u, U('?unit=' + u)));
  ok(U('?unit=Linear%20Equations').id === 'linear-equations' && U('?unit=linear_equations').id === 'linear-equations' && U('?unit=QUADRATICS').id === 'quadratics' && U('?unit=Linear+Equations').id === 'linear-equations',
    'unit: capitals, spaces ("%20" or "+") and "_" do not matter');
  ok(U('?unit=Lines%20and%20graphs').id === 'linear-functions' && U('?unit=stats').id === 'statistics' && U('?unit=Growth%20and%20Decay').id === 'exponential', 'unit: the aliases, and a region\'s English name');
  ok(Object.keys(config.unitAliases).every((a) => units.indexOf(config.unitAliases[a]) >= 0 && units.indexOf(a) < 0 && L.unitKey(a, units, config) === config.unitAliases[a]),
    'unit: every alias names a real region and is not itself a region id');
  ok(['linear', 'exponents', 'roots', 'graphs'].every((a) => !Object.prototype.hasOwnProperty.call(config.unitAliases, a)), 'unit: no alias two units could mean (linear, exponents, roots, graphs)');
  ok(JSON.stringify(U('?unit=bogus')) === JSON.stringify({ raw: 'bogus', id: '' }) && U('?unit=%3Cb%3Equadratics').id === '' && U('?unit=linear').id === '', 'unit: one the map does not have: id \'\', the words as typed', U('?unit=bogus'));
  // a unit= that does not decode is a unit the page does not know (the page says so), never "no unit"
  ok(['?unit=quad%ratics', '?unit=%E0%A4%A', '?class=K7M2QX&unit=%&set=lin-1'].every((q) => JSON.stringify(U(q)) === JSON.stringify({ raw: '', id: '' })) && U('?unit=') === null && U('?units=quadratics') === null,
    'unit: a value that does not decode is an unknown unit ({ raw: \'\', id: \'\' }); an empty one and another key are none', [U('?unit=quad%ratics'), U('?unit=%E0%A4%A')]);
  // every region's English name (the skill tree, the "By unit" table and the link maker's picker) reads as its unit
  const STRL = require('../src/strings.js');
  units.forEach((u) => {
    const nm = STRL.en['branch-' + u];
    ok(nm && U('?unit=' + encodeURIComponent(nm)).id === u && L.unitKey(nm, units, config) === u, 'unit: the English name "' + nm + '" reads as ' + u, U('?unit=' + encodeURIComponent(nm)));
  });
  ok(U('?unit=quadratics&unit=systems').id === 'quadratics', 'unit: the first unit= of the address');
  ok(U('?class=K7M2QX&set=lin-1,lin-2&unit=systems&lang=es').id === 'systems' && P('?class=K7M2QX&set=lin-1,lin-2&unit=systems').kind === 'set' &&
    JSON.stringify(P('?class=K7M2QX&set=lin-1,lin-2&unit=systems').values) === '["lin-1","lin-2"]', 'unit: beside class= and a set, both read; the set is still the set');
  ok(P('?unit=quadratics') === null, 'unit: a unit alone is no problem set (the Practice list stays the page\'s own)');
  ok(U('?unit=' + 'a'.repeat(5000)).raw.length === config.maxChars, 'unit: at most maxChars read');
  // write() with a unit, read back
  ok(W({ kind: 'skill', values: ['lin-distribute'], unit: 'quadratics' }) === 'skill=lin-distribute&unit=quadratics', 'write: the unit last');
  ok(W({ kind: 'skill', values: [], unit: 'quadratics', cls: 'k7m2qx' }) === 'class=K7M2QX&unit=quadratics', 'write: a unit alone (with the class code) is a link');
  ok(W({ kind: 'skill', values: ['lin-1'], unit: 'Bad Unit' }) === 'skill=lin-1' && W({ kind: 'skill', values: [], unit: '' }) === '', 'write: a unit that is not an id is left out');
  ok(W({ kind: 'p', values: ['Solve 3x + 5 = 20'], unit: 'linear-equations' }) === 'p=Solve%203x%20%2B%205%20%3D%2020&unit=linear-equations' &&
    L.resolve(P('?' + W({ kind: 'p', values: ['Solve 3x + 5 = 20'], unit: 'linear-equations' })), { problems: D.problems, skills, analyze: (t) => ({ ok: true, kind: 'statement', verb: 'solve', body: t, raw: t, normalized: t }) }, config).ids.length === 1,
    'write: typed problems and a unit, read back as one problem and the unit');
  units.forEach((u) => { const q = W({ kind: 'set', values: ['lin-1'], unit: u, cls: 'K7M2QX' }); ok(U('?' + q).id === u && P('?' + q).values[0] === 'lin-1', 'write -> unit/parse round trip: ' + u); });
  // the maker's list of units: the map's regions in its order, each named
  ok(JSON.stringify(LMD.units.map((u) => u.id)) === JSON.stringify(units) && LMD.units.every((u) => u.name && u.name !== u.id), 'maker data: every unit for the "Unit" picker, named');
  ok(LMD.units.every((u) => L.unitKey(u.name, units, config) === u.id), 'maker data: each name in the "Unit" picker reads back as its unit');
}

// ---- 8. the teacher's list is up to date
const TL = require('../scripts/teacher-links.js');
const md = TL.build();
ok(fs.existsSync(TL.file) && fs.readFileSync(TL.file, 'utf8') === md, 'docs/teacher-links.md is up to date (run node scripts/teacher-links.js)');
ok(md.includes('`?standard=A.REI.3`') && md.includes('`?skill=lin-distribute`') && md.includes('`?unit=quadratics`'), 'the list names the links (and the units)');

// ---- 9. plain ES5, no DOM, storage, clock or network
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'links.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok(!/=>|\blet\b|\bconst\b|`|\.\.\.[A-Za-z_\[]|\bclass\b|\basync\b/.test(code.replace(/'(?:[^'\\\n]|\\.)*'/g, "''").replace(/\/(?:[^\/\\\n]|\\.)+\/[gimuy]*/g, '0')), 'links.js is plain ES5');
ok(!/document|window|localStorage|sessionStorage|fetch|XMLHttpRequest|Date\b|setTimeout/.test(code), 'links.js has no DOM, storage, clock or network');

console.log(`Teacher links: ${pass}/${pass + fail}`);
process.exitCode = fail ? 1 : 0;
