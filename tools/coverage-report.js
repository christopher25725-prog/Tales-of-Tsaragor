// Reads the coverage files written with COV=<dir> (see tools/coverage.js) and lists
//   - stretches of JavaScript that never ran in any of the recorded pages, and
//   - CSS rules that never matched anything in any of them.
// Never-ran is a hint, not proof: rare paths may simply not have come up. Check each one.
// Usage: node tools/coverage-report.js <dir> [min-lines=8] > report.txt
const fs = require('fs'), path = require('path');
const [dir, minArg] = process.argv.slice(2);
const MIN = +(minArg || 8);
const ROOT = path.join(__dirname, '..');
const ran = {}, used = {};
for (const f of fs.readdirSync(dir)) {
  const { js, css } = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const e of js) {
    const len = fs.readFileSync(path.join(ROOT, e.url), 'utf8').length;
    const paint = new Uint8Array(len);
    const all = [];
    for (const fn of e.fns) for (const r of fn.r) all.push(r);
    // outer ranges first; inner ranges (later, narrower) overwrite them
    all.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    for (const [s, t, c] of all) paint.fill(c > 0 ? 1 : 0, s, t);
    const acc = (ran[e.url] = ran[e.url] || new Uint8Array(len));
    for (let i = 0; i < len; i++) acc[i] |= paint[i];
  }
  for (const e of css) {
    const len = fs.readFileSync(path.join(ROOT, e.url), 'utf8').length;
    const acc = (used[e.url] = used[e.url] || new Uint8Array(len));
    for (const [s, t] of e.used) acc.fill(1, s, t);
  }
}
const lineOf = (text) => { const starts = [0]; for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1); return (o) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= o) lo = m; else hi = m - 1; } return lo + 1; }; };
let jsTotal = 0;
console.log('## JavaScript that never ran (stretches of ' + MIN + '+ lines)\n');
for (const url of Object.keys(ran).sort()) {
  const text = fs.readFileSync(path.join(ROOT, url), 'utf8'), L = lineOf(text), acc = ran[url];
  let i = 0;
  while (i < acc.length) {
    if (acc[i]) { i++; continue; }
    let j = i; while (j < acc.length && !acc[j]) j++;
    const a = L(i), b = L(j - 1);
    if (b - a + 1 >= MIN && text.slice(i, j).trim()) {
      jsTotal += b - a + 1;
      const head = text.slice(i, j).trim().split('\n')[0].slice(0, 110);
      console.log(`${url}:${a}-${b} (${b - a + 1})  ${head}`);
    }
    i = j;
  }
}
console.log(`\n${jsTotal} lines in long never-ran stretches\n\n## CSS rules that never matched\n`);
let cssRules = 0, cssLines = 0;
for (const url of Object.keys(used).sort()) {
  const text = fs.readFileSync(path.join(ROOT, url), 'utf8'), L = lineOf(text), acc = used[url];
  // walk top-level rules: selector { ... } ; @media blocks are walked inside
  const re = /\/\*[\s\S]*?\*\/|[^{}]+\{(?:[^{}]|\{[^{}]*\})*\}/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[0].startsWith('/*')) continue;
    const sel = m[0].slice(0, m[0].indexOf('{')).trim();
    if (/^@(font-face|keyframes|-webkit-keyframes|property|import|charset)/.test(sel)) continue;
    const s = m.index + m[0].indexOf(sel);
    let any = false; for (let k = s; k < m.index + m[0].length; k++) if (acc[k]) { any = true; break; }
    if (!any) { cssRules++; const a = L(s), b = L(m.index + m[0].length - 1); cssLines += b - a + 1; console.log(`${url}:${a}  ${sel.replace(/\s+/g, ' ').slice(0, 140)}`); }
  }
}
console.log(`\n${cssRules} CSS rules (${cssLines} lines) never matched`);
