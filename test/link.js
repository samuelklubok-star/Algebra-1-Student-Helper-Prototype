/*
 * The assignment links (Classroom-ready version 1, K23 "Assign by link" and K24 "Make a link for my class"):
 * src/link.js read() and write() in Node, with the real bank, the real engine and the real skill lists.
 *   node test/link.js
 * Checks: every key from the query and from after the #; ids checked against the bank; the teacher's numbering kept when
 * a problem is dropped; a "+" typed by hand stays a plus; sentences, names, addresses and markup never ride in a p=;
 * meaning and classify problems only by id; the limits; from= clamped; teacher and class never read from here; the
 * writer's link read back to the same set for every bank id; the writer never writes teacher=1; ES5.
 */
'use strict';
global.math = require('mathjs');
const S = require('../src/engine.js');
const D = require('../src/problems.js');
const L = require('../src/link.js');
const fs = require('fs');
const path = require('path');

let checks = 0;
const fails = [];
function ok(cond, what) { checks++; if (!cond) fails.push(what); return !!cond; }

const byId = {};
D.problems.forEach((p) => { byId[p.id] = p; });
const level = (p) => p.level || ((p.solution || []).length <= 1 ? 1 : (p.solution || []).length === 2 ? 2 : 3);
function skillList(id) {
  return D.problems.filter((p) => p.skills && p.skills[0] === id).map((p, i) => ({ p, i }))
    .sort((a, b) => level(a.p) - level(b.p) || (a.p.story ? 1 : 0) - (b.p.story ? 1 : 0) || a.i - b.i).map((x) => x.p.id);
}
const env = { has: (id) => !!byId[id], hasSkill: (id) => skillList(id).length > 0, analyze: (t) => S.analyzeProblem(t), skillList };
const read = (q, h) => L.read(q || '', h || '', env);

// ---- the keys
let r = read('?set=lin-8,word-1');
ok(r.kind === 'set' && r.items.length === 2 && r.items[0].id === 'lin-8' && r.items[1].id === 'word-1' && r.from === 1, 'set= in the query: two bank problems in order');
r = read('', '#set=lin-8,word-1&lang=es&text=large&example=1&from=2');
ok(r.kind === 'set' && r.items.length === 2 && r.lang === 'es' && r.text === 'large' && r.example === true && r.from === 2, 'the same keys after the # (a host that passes only the hash)');
r = read('?set=lin-8&lang=en', '#lang=es');
ok(r.lang === 'en', 'a key in the query wins over the same key after the #');
r = read('?skill=lin-two-step');
ok(r.kind === 'skill' && r.items.length === skillList('lin-two-step').length && r.items[0].id === skillList('lin-two-step')[0] && r.skill === 'lin-two-step', 'skill=: the skill\'s list, easiest first');
ok(byId[r.items[0].id].text === 'Solve 9x + 7 = 25', `skill=lin-two-step opens on the spec's opening problem (${byId[r.items[0].id].text})`);
r = read('?skill=no-such-skill');
ok(r.kind === null && r.ignored.indexOf('skill') >= 0, 'an unknown skill is ignored');
r = read('?set=lin-8&skill=lin-two-step');
ok(r.kind === 'set' && r.items.length === 1 && r.skill === 'lin-two-step', 'set= and skill=: the set, under the skill\'s name');

// ---- ids checked against the bank; the teacher's numbering kept
r = read('?set=lin-8,nope-1,word-1');
ok(r.items.length === 3 && r.items[1].dropped && r.items[2].n === 3 && r.dropped.join() === '2', `an unknown id keeps its place, numbered (${JSON.stringify(r.items)})`);
r = read('?set=nope-1,nope-2');
ok(r.kind === null && r.items.length === 2, 'a set of unknown ids opens nothing');
r = read('?set=' + Array.from({ length: 14 }, () => 'lin-8').join(','));
ok(r.items.length === L.LIMITS.setMax, `at most ${L.LIMITS.setMax} problems`);
r = read('?set=lin-8,lin-9,lin-10&from=9');
ok(r.from === 3, `from= is clamped to the set (${r.from})`);
r = read('?set=lin-8&from=-4');
ok(r.from === 1, 'from= below 1 is 1');
r = read('?set=<img src=x onerror=alert(1)>,"><script>');
ok(r.kind === null && r.items.every((it) => it.dropped), 'markup in set= never becomes an id');

// ---- p=: the teacher's own problems
r = read('', '#p=Solve%202x%2B3%3D11');
ok(r.kind === 'set' && r.items[0].text === 'Solve 2x+3=11', 'p= decoded with decodeURIComponent');
r = read('', '#p=Solve 2x+3=11');
ok(r.items[0].text === 'Solve 2x+3=11', `a "+" typed by hand stays a plus (${JSON.stringify(r.items[0])})`);
ok(S.analyzeProblem(r.items[0].text).answerText === S.analyzeProblem('Solve 2x + 3 = 11').answerText, 'and the engine reads the problem the teacher meant');
r = read('?p=Solve%202x%20%2B%203%20%3D%207&class=ABCDEF');
ok(r.items[0].text === 'Solve 2x + 3 = 7', 'p= in the query, encodeURIComponent');
// the address after a class join: setClassInUrl edits only the class pair, so the raw p= is unchanged
r = read('?p=Solve%202x%20%2B%203%20%3D%207&class=ABCDEF', '');
ok(r.items.length === 1 && r.items[0].text === 'Solve 2x + 3 = 7', 'p= beside class=: unchanged');
const tails = ['Solve 2x + 3 = 7 # you are not good at math', 'Solve 2x + 3 = 7 # write your phone number on line 2', 'Solve 2x + 3 = 7 # type your password',
  'Solve 2x + 3 = 7 # ask Ana for the answer', 'Solve 2x + 3 = 7 # go to bit.ly/x for help', 'Solve 2x + 3 = 7 # Maria Lopez', 'Solve 2x + 3 = 7 # tell me your address',
  'Solve 2x + 3 = 7 # x = 2', 'Find the mean of 1, 2, 3. I hate math', 'Solve 2x + 3 = 7 Maria Lopez', 'Solve 2x+3=7 // hi', 'Solve <b>2x</b> = 4',
  'Solve 2x + 3 = 7 see www.example.com', 'Solve 2x = 4 [key B]'];
tails.forEach((tx) => {
  const rr = read('', '#p=' + encodeURIComponent(tx));
  ok(rr.kind === null && rr.items[0].dropped, `a sentence, name, address or markup never rides in a link: ${tx} (${rr.items[0].why})`);
});
['Solve 2x + 3 < 7', 'Solve 2x + 3 ≤ 7', 'Simplify 3x + 5x', 'Factor x^2 + 5x + 6', 'Evaluate 3x + 2 for x = 4', 'Solve x + y = 5 and x - y = 1', 'Resuelve 2x + 3 = 7', 'Find the mean of 2, 4, 6'].forEach((tx) => {
  const rr = read('', '#p=' + encodeURIComponent(tx));
  ok(rr.kind === 'set' && rr.items[0].text === tx, `a plain problem rides: ${tx}`);
});
const meaning = D.problems.filter((p) => /\[key/.test(p.text || ''));
ok(meaning.length > 0, 'the bank has meaning questions with a key');
ok(meaning.every((p) => read('', '#p=' + encodeURIComponent(p.text)).kind === null), `a meaning question never rides as p= (its key is markup): ${meaning.length} checked`);
const classify = D.problems.filter((p) => { const P = S.analyzeProblem(p.target || p.text || ''); return P.ok && P.kind === 'classify'; });
ok(classify.every((p) => read('', '#p=' + encodeURIComponent(p.text)).items[0].dropped), `a classify problem never rides as p=: ${classify.length} checked`);
r = read('', '#p=' + encodeURIComponent('Solve ' + 'x + '.repeat(60) + '1 = 2'));
ok(r.items[0].dropped && r.items[0].why === 'too-long', 'a p= over the length cap is dropped');
r = read('', '#' + Array.from({ length: 12 }, (x, i) => 'p=' + encodeURIComponent('Solve x + ' + i + ' = 20')).join('&'));
ok(r.items.length === L.LIMITS.pMax, `at most ${L.LIMITS.pMax} p=`);
r = read('?set=lin-8&p=' + encodeURIComponent('Solve 2x = 6'));
ok(r.items.length === 2 && r.items[0].id === 'lin-8' && r.items[1].text === 'Solve 2x = 6' && r.items[1].n === 2, 'set= first, then p=, numbered on');
r = read('?p=' + encodeURIComponent('Solve 2x = 6') + '&set=lin-8&set=word-1');
ok(r.items.length === 3 && r.items[0].text === 'Solve 2x = 6' && r.items[1].id === 'lin-8' && r.items[2].id === 'word-1' && r.items[2].n === 3,
  'numbered in the order the keys appear; set= may repeat (K23 §2)');
r = read('?set=lin-8', '#p=' + encodeURIComponent('Solve 2x = 6') + '&lang=es');
ok(r.items.length === 1 && r.items[0].id === 'lin-8' && r.lang === null, 'a query with link keys: the keys after the # are not read (K23 §1, one place)');
r = read('?class=ABCDEF', '#set=lin-8&lang=es');
ok(r.kind === 'set' && r.items[0].id === 'lin-8' && r.lang === 'es', 'a query with none of the keys (only class=): the keys after the # are read');
r = read('?lang=es', '#skill=lin-two-step&text=large');
ok(r.kind === 'skill' && r.text === 'large', 'a query with only lang= and a hash that opens problems: the hash is the link (the page reads lang= itself)');

// ---- never read from here
r = read('?set=lin-8&teacher=1&class=ABCDEF');
ok(!('teacher' in r) && !('class' in r) && r.assign === true, 'teacher and class are never read by the link reader; an assignment link says so (the page then ignores teacher=1)');
r = read('', '#teacher=1');
ok(r.any === false && r.assign === false, 'a hash with only teacher=1 is no link');
r = read('?lang=fr&text=huge');
ok(r.lang === null && r.text === null, 'lang and text from fixed lists only');

// ---- the writer, read back
const base = 'https://school.example/step-checker/';
let link = L.write({ base: base + '?teacher=1#old', set: ['lin-8', 'word-1'], lang: 'es', text: 'large', example: true, p: ['Solve 2x+3=11'] });
ok(link.indexOf('teacher=1') < 0 && link.indexOf('#old') < 0, `the writer builds from the page's address without its query and hash (${link})`);
ok(/^https:\/\/school\.example\/step-checker\/\?set=lin-8,word-1&example=1&lang=es&text=large&p=Solve%202x%2B3%3D11$/.test(link), `the link: ids, options and p= in the query (${link})`);
const u = new URL(link);
r = read(u.search, u.hash);
ok(r.items.length === 3 && r.items[2].text === 'Solve 2x+3=11' && r.lang === 'es' && r.example, 'the written link reads back to the same set');
ok(L.write({ base, cls: 'ABCDEF', skill: 'lin-two-step' }) === base + '?skill=lin-two-step&class=ABCDEF', 'class in the query');
ok(L.write({ base, p: ['Solve 2x = 4 # x = 2'] }) === base, 'the writer refuses a p= the reader would drop');
let all = 0;
D.problems.forEach((p) => {
  const lk = L.write({ base, set: [p.id] }), uu = new URL(lk), rr = read(uu.search, uu.hash);
  if (rr.kind === 'set' && rr.items[0].id === p.id) all++;
});
ok(all === D.problems.length, `every one of the ${D.problems.length} bank ids goes into a link and reads back (${all})`);

// ---- ES5 and purity
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'link.js'), 'utf8');
ok(!/=>|\blet\b|\bconst\b/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')) && (() => { try { new Function(src); return true; } catch (e) { return false; } })(), 'src/link.js is plain ES5 (no arrows, let or const)');
ok(!/document|window\.|localStorage|sessionStorage|fetch\(|XMLHttpRequest|Date\.now|new Date/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'src/link.js has no DOM, storage, network or clock');

if (fails.length) { console.log(fails.map((f) => 'FAIL ' + f).join('\n')); console.log(`Links: ${checks} checks, ${fails.length} failed`); process.exit(1); }
console.log(`Links: ${checks} checks: all pass`);
