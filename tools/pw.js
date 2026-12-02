// Shared Playwright setup for the test tools.
// Uses the project's own playwright install if there is one (npm install), otherwise a global one.
// CHROME_PATH points at a specific Chrome; without it Playwright's bundled Chromium is used.
let pw;
try { pw = require('playwright'); } catch (e) { pw = require('/opt/npm-tools/node_modules/playwright'); }
const fs = require('fs');
function launchOpts() {
  const exe = process.env.CHROME_PATH || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
  return { ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox', '--allow-file-access-from-files'] };
}
module.exports = { chromium: pw.chromium, launchOpts };
