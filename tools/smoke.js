// Smoke test: loads the game, checks the shared data is consistent, and opens the main screens.
// Run: node tools/smoke.js   (exit code 1 on any failure)
const path = require('path');
const { chromium, launchOpts } = require('./pw.js');
const INDEX = 'file://' + path.join(__dirname, '..', 'index.html');
const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };

(async () => {
  const browser = await chromium.launch(launchOpts());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(INDEX);
  await page.waitForTimeout(1200);

  // 1. Shared data is consistent
  const data = await page.evaluate(() => {
    const D = window.TS_DATA, out = [];
    if (!D) return ['TS_DATA missing'];
    if (D.acts.length !== 3) out.push('expected 3 acts');
    ACTS.forEach((a, i) => { if (a.name !== D.acts[i].name) out.push(`ACTS[${i}].name "${a.name}" != "${D.acts[i].name}"`); });
    const bosses = [...(window.tsBossActOneDefinitions || []), ...Object.values(window.tsBossDefinitionsV2 || {})].map((b) => b.id);
    for (const id of new Set(bosses)) if (!D.bosses[id]) out.push('no boss lines for ' + id);
    for (const id of Object.keys(D.bosses)) if (!bosses.includes(id)) out.push('boss lines for unknown boss ' + id);
    for (const e of window.tsEliteRoster || []) {
      if (!D.elites[e.id]) out.push('no elite data for ' + e.id);
      else if (D.elites[e.id].card !== e.card) out.push(`elite card mismatch ${e.id}: ${D.elites[e.id].card} vs ${e.card}`);
      if (!window.TS_ELITE_STORY?.[e.id]) out.push('no elite story for ' + e.id);
    }
    for (const [id, x] of Object.entries(D.elites)) if (!C[x.card]) out.push('elite card missing: ' + x.card);
    D.captains.forEach((co, i) => co.forEach((c, k) => { if (!CO[i]?.caps?.[k]) out.push('captain without company slot ' + i + ':' + k); if (window.tsCaptainName(i, k) !== c.name) out.push('captain name mismatch ' + c.name); }));
    const text = document.documentElement.innerHTML + Object.values(C).map((c) => (c.text || '') + (c.lore || '')).join(' ') + JSON.stringify(window.tsEliteRoster);
    for (const bad of D.retiredNames) if (text.includes(bad)) out.push('retired name still used: ' + bad);
    return out;
  });
  data.forEach((m) => check(false, 'data: ' + m));

  // 2. Screens open without errors
  const screens = await page.evaluate(async () => {
    const out = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const t of ['cards', 'companies', 'heroes', 'trinkets', 'enemies']) {
      codex(t); await wait(150);
      if (!document.querySelector('#modal .ts-codex-dialog')) out.push('codex ' + t + ' did not open');
      if ((document.querySelector('#modal')?.innerText || '').length < 500) out.push('codex ' + t + ' looks empty');
    }
    closeModal?.();
    tsBoar(); await wait(800);
    while (document.querySelector('.tsb-talk')) { tsBoarSkip(); await wait(30); }
    if (!document.querySelector('.tsb-boar')) out.push('Horned Boar did not open');
    tsDevHub(); tsDevCompany(0); tsDevAct(0); tsDevStop('battle'); await wait(2500);
    if (!B || !document.querySelector('.battle')) out.push('battle did not start');
    return out;
  });
  screens.forEach((m) => check(false, 'screen: ' + m));
  errors.forEach((m) => check(false, 'page error: ' + m));

  await browser.close();
  if (fails.length) { console.log('SMOKE FAILED\n- ' + fails.join('\n- ')); process.exitCode = 1; }
  else console.log('smoke ok');
})();
