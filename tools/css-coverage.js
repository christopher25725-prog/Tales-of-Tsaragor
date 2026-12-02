// CSS coverage: which style rules match anything on the 62 screens of the style snapshot test.
// Hover, focus and pseudo-element parts are ignored, so a rule counts as used when its element exists.
// Rules that never match are candidates to check by hand, not to delete blindly: the screens can't
// cover every state of the game.
// Usage: node tools/css-coverage.js [report.md]
const fs = require('fs'), path = require('path');
const { chromium, launchOpts } = require('./pw.js');
const { SCENARIOS, VIEWPORTS, capture } = require('./style-snapshot.js');
const probe = () => {
  const strip = (sel) => sel.replace(/::?(before|after|placeholder|marker|selection|first-line|first-letter|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/g, '')
    .replace(/:(hover|focus|focus-visible|focus-within|active|visited|link|target|checked|disabled|enabled)\b/g, '').trim() || '*';
  const out = {};
  for (const sh of document.styleSheets) {
    const file = (sh.href || '').split('/').pop();
    const walk = (rules, ctx) => {
      for (const r of rules) {
        if (r.cssRules && !r.selectorText) { walk(r.cssRules, ctx + (r.conditionText ? '@' + r.conditionText : '')); continue; }
        if (!r.selectorText) continue;
        const key = file + '|' + ctx + '|' + r.selectorText;
        let hit = false;
        for (const part of r.selectorText.split(/,(?![^(]*\))/)) { try { if (document.querySelector(strip(part))) { hit = true; break; } } catch (e) { hit = true; break; } }
        out[key] = hit;
      }
    };
    try { walk(sh.cssRules, ''); } catch (e) {}
  }
  return out;
};
(async () => {
  const outFile = process.argv[2] || 'css-coverage.md';
  const b = await chromium.launch(launchOpts());
  const used = {};
  for (const [name, code] of Object.entries(SCENARIOS)) for (const vp of Object.keys(VIEWPORTS)) {
    const c = await capture(b, name, code, vp, probe);
    for (const [k, hit] of Object.entries(c.extra || {})) used[k] = used[k] || hit;
  }
  await b.close();
  const byFile = {};
  for (const [k, hit] of Object.entries(used)) { const f = k.split('|')[0]; (byFile[f] ||= { total: 0, unused: [] }).total++; if (!hit) byFile[f].unused.push(k.split('|').slice(1).join(' ')); }
  let md = '# CSS coverage on the 62 snapshot screens\n\nRules that matched nothing on any screen (hover, focus and pseudo-elements ignored). Candidates to check by hand: some belong to states the screens don\'t reach.\n\n| File | Rules | Never matched |\n|---|---:|---:|\n';
  for (const [f, v] of Object.entries(byFile).sort()) md += `| ${f} | ${v.total} | ${v.unused.length} (${Math.round((100 * v.unused.length) / v.total)}%) |\n`;
  for (const [f, v] of Object.entries(byFile).sort()) if (v.unused.length) md += `\n## ${f}\n` + v.unused.map((u) => '- `' + u.replace(/`/g, "'").slice(0, 200) + '`').join('\n') + '\n';
  fs.writeFileSync(outFile, md);
  const tot = Object.values(byFile).reduce((a, v) => a + v.total, 0), un = Object.values(byFile).reduce((a, v) => a + v.unused.length, 0);
  console.log(`${tot} rules, ${un} never matched on these screens → ${outFile}`);
})();
