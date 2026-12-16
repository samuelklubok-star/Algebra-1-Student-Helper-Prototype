'use strict';
// School mode for a static host (build step 4): writes a copy of the student page with the school line in its head,
// <meta name="stepcheck-school" content="on">, so the AI coach, the photo reader and the teacher view are off in it.
// The page reads the line once as it starts; no link, setting or storage can turn it on or off.
//   node scripts/school-page.js [in] [out]      (default: dist/standalone.html -> dist/school.html, not committed)
// A page served by server/index.js gets the same line with SCHOOL_MODE=on; nothing needs to be written for that.
const fs = require('fs');
const path = require('path');
const { schoolHtml } = require('../server/index.js');

const ROOT = path.join(__dirname, '..');
const from = process.argv[2] || path.join(ROOT, 'dist', 'standalone.html');
const to = process.argv[3] || path.join(ROOT, 'dist', 'school.html');
if (!fs.existsSync(from)) { console.error(from + ' is missing. Run npm run build first.'); process.exit(1); }
fs.writeFileSync(to, schoolHtml(fs.readFileSync(from, 'utf8')));
console.log('wrote ' + path.relative(process.cwd(), to) + ' (school mode on: no AI coach, no photo reader, no teacher view)');
