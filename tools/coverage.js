// Code coverage for clean-ups: with COV=<dir>, the bot and the style snapshots record which
// JavaScript ran and which CSS rules were used, one file per page. tools/coverage-report.js
// then lists code that never ran and CSS rules that never matched across all of them.
const fs = require('fs'), path = require('path');
const DIR = process.env.COV;
let n = 0;
module.exports = {
  async start(p) {
    if (!DIR) return;
    await p.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousScripts: false });
    await p.coverage.startCSSCoverage({ resetOnNavigation: false });
  },
  async stop(p) {
    if (!DIR) return;
    fs.mkdirSync(DIR, { recursive: true });
    const keep = (u) => /\/(js|css)\//.test(u || '');
    const js = (await p.coverage.stopJSCoverage()).filter((e) => keep(e.url))
      .map((e) => ({ url: e.url.replace(/^.*?\/(js|css)\//, '$1/'), fns: e.functions.map((f) => ({ n: f.functionName, r: f.ranges.map((r) => [r.startOffset, r.endOffset, r.count]) })) }));
    const css = (await p.coverage.stopCSSCoverage()).filter((e) => keep(e.url))
      .map((e) => ({ url: e.url.replace(/^.*?\/(js|css)\//, '$1/'), used: e.ranges.map((r) => [r.start, r.end]) }));
    fs.writeFileSync(path.join(DIR, `${process.pid}-${n++}.json`), JSON.stringify({ js, css }));
  },
};
