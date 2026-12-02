// Syntax-check every script index.html loads, in order.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
let bad = 0;
for (const s of srcs) {
  try { execFileSync(process.execPath, ['--check', path.join(root, s)], { stdio: 'pipe' }); }
  catch (e) { bad++; console.log('SYNTAX ERROR in ' + s + '\n' + String(e.stderr)); }
}
console.log(bad ? bad + ' file(s) failed' : 'syntax ok (' + srcs.length + ' files)');
process.exitCode = bad ? 1 : 0;
