/*
 * Builds three files from src/:
 *  - dist/algebra-step-checker.html  page content for a Claude Artifact (the host adds <html>, <head>, <body>)
 *  - dist/standalone.html            a complete page for any web host or for opening locally (AI coach off)
 *  - dist/teacher.html               the teacher page that server/index.js serves at /teacher (class totals)
 */
const fs = require('fs');
const path = require('path');
const src = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');

let html = src('shell.html');
// Skill names for the teacher view ({ id: name }), generated from data/skills.json so the map stays the one source.
const skills = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'skills.json'), 'utf8'));
const skillNames = '(function (root) { root.StepCheckSkills = ' + JSON.stringify(Object.fromEntries(skills.map((s) => [s.id, s.name])), null, 0) +
  '; }(typeof self !== \'undefined\' ? self : this));';
const parts = { '/*@@CSS@@*/': src('style.css'), '/*@@ENGINE@@*/': src('engine.js'), '/*@@PROBLEMS@@*/': src('problems.js'), '/*@@STRINGS@@*/': src('strings.js'), '/*@@SKILLS@@*/': skillNames, '/*@@APP@@*/': src('app.js') };
for (const [k, v] of Object.entries(parts)) {
  if (/<\/script/i.test(v) || /<\/style/i.test(v)) throw new Error('closing tag inside ' + k);
  html = html.replace(k, () => v);
}
html = fill(html, { '/*@@CSS@@*/': src('style.css'), '/*@@ENGINE@@*/': src('engine.js'), '/*@@PROBLEMS@@*/': src('problems.js'), '/*@@STRINGS@@*/': src('strings.js'), '/*@@APP@@*/': src('app.js') });
const teacher = fill(src('teacher.html'), { '/*@@CSS@@*/': src('style.css'), '/*@@TEACHER_CSS@@*/': src('teacher.css'), '/*@@PROBLEMS@@*/': src('problems.js'), '/*@@TEACHER@@*/': src('teacher.js') });

const split = html.indexOf('<div class="page">');
if (split < 0) throw new Error('page wrapper not found in shell.html');
const standalone = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
  html.slice(0, split) + '</head>\n<body>\n' + html.slice(split) + '</body>\n</html>\n';

fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'algebra-step-checker.html'), html);
fs.writeFileSync(path.join(__dirname, 'dist', 'standalone.html'), standalone);
fs.writeFileSync(path.join(__dirname, 'dist', 'teacher.html'), teacher);
console.log('built dist/algebra-step-checker.html (' + (html.length / 1024).toFixed(1) + ' KB), dist/standalone.html and dist/teacher.html (' + (teacher.length / 1024).toFixed(1) + ' KB)');
