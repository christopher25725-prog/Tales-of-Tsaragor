// Fingerprint the game's wiring after load: every global name and top-level declaration,
// its type, and a hash of its source if it is a function. Two builds with the same
// fingerprint have the same functions wired in the same order.
// Usage: node tools/fingerprint.js [index.html] > out.json
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium, launchOpts } = require('./pw.js');
const index = process.argv[2] || path.join(__dirname, '..', 'index.html');
(async () => {
  const dir = path.dirname(index);
  const html = fs.readFileSync(index, 'utf8');
  const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  const text = srcs.map((s) => fs.readFileSync(path.join(dir, s), 'utf8')).join('\n');
  // names declared at the top level of the scripts (column 0)
  const names = [...new Set([...text.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1] || m[2]))];
  const b = await chromium.launch(launchOpts());
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => { Math.random = () => 0.42; });
  await p.goto('file://' + path.resolve(index));
  await p.waitForTimeout(1500);
  const raw = await p.evaluate((names) => {
    const out = {};
    const desc = (v) => (typeof v === 'function' ? 'function:' + v.toString() : v === null ? 'null' : typeof v === 'object' ? 'object:' + Object.keys(v).length : typeof v + ':' + String(v).slice(0, 80));
    for (const n of names) { try { out['top:' + n] = desc((0, eval)(n)); } catch (e) { out['top:' + n] = 'missing'; } }
    for (const k of Object.getOwnPropertyNames(window)) { try { const v = window[k]; if (typeof v === 'function' && !/\[native code\]/.test(Function.prototype.toString.call(v))) out['win:' + k] = desc(v); } catch (e) {} }
    return out;
  }, names);
  await b.close();
  const fp = {};
  for (const [k, v] of Object.entries(raw)) fp[k] = v.startsWith('function:') ? 'fn#' + crypto.createHash('sha1').update(v).digest('hex').slice(0, 12) : v;
  process.stdout.write(JSON.stringify({ errors, names: names.length, fp }, null, 1));
})();
