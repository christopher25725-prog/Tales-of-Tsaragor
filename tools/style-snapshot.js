// Style snapshots: opens the game's screens at desktop and phone size with frozen timers,
// seeded randomness and paused animations, and records for each one
//   - a screenshot, and
//   - the final computed style and position of every element on the page.
// Same page structure + same computed styles = the same look, so this checks CSS refactors
// far more strictly than comparing pictures alone.
// Usage: node tools/style-snapshot.js --check    compare with tools/style-baseline.json (npm run test:style)
//        node tools/style-snapshot.js --update   accept the current look as the baseline
//        node tools/style-snapshot.js out-dir    full data (styles + PNGs) for --diff
//        node tools/style-snapshot.js --diff dirA dirB
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium, launchOpts } = require('./pw.js');
const INDEX = 'file://' + path.join(__dirname, '..', 'index.html');
const BASELINE = path.join(__dirname, 'style-baseline.json');
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);

// Each scenario is code run in the page after load. It may return a number of ms to let pass.
const SETUP = `O.motion = true; O.turnAnimations = false;`;
const DEV = (co, cap, act) => `tsDevHub(); tsDevCompany(${co}); tsDevCaptain(${cap}); tsDevAct(${act});`;
const STOP = (type, extra = '') => `R.active = { id: 'snap', row: 9, lane: 1, type: '${type}', from: [0, 1, 2], done: false ${extra} }; R.reward = null; showStop();`;
const SCENARIOS = {
  'menu': `menu();`,
  'boar': `tsBoar(); while (document.querySelector('.tsb-talk')) tsBoarSkip();`,
  'boar-talk': `tsBoar(); while (document.querySelector('.tsb-talk')) tsBoarSkip(); tsBoarTalk('reiner');`,
  'company-select': `window.__tsBoarPass = true; newGame();`,
  'captain-select': `window.__tsBoarPass = true; newGame(); pickCompany(2);`,
  'contract-board': `window.__tsBoarPass = true; newGame(); pickCompany(0); pickCaptain(0); beginRun(); closeModal();`,
  'act-intro': `window.__tsBoarPass = true; newGame(); pickCompany(1); pickCaptain(1); beginRun(); closeModal(); const a = document.querySelector("[onclick*='tsAcceptContract']"); a && a.click(); document.querySelector("#modal [onclick*='tsAcceptContract']")?.click(); actIntro();`,
  'map': `window.__tsBoarPass = true; newGame(); pickCompany(1); pickCaptain(1); beginRun(); closeModal(); const a = document.querySelector("[onclick*='tsAcceptContract']"); a && a.click(); document.querySelector("#modal [onclick*='tsAcceptContract']")?.click(); closeModal(); map();`,
  'dev-hub': `${DEV(0, 0, 0)}`,
  'inn': `${DEV(3, 1, 1)} ${STOP('camp')}`,
  'shop': `${DEV(0, 2, 0)} ${STOP('shop')}`,
  'event': `${DEV(2, 0, 0)} ${STOP('event')}`,
  'battle-start': `${DEV(0, 0, 0)} ${STOP('battle')} return 3000;`,
  'battle-deployed': `${DEV(1, 0, 1)} ${STOP('battle')} return [3000, "B.energy = 9; const i = B.hand.findIndex((id) => C[id]?.type === 'unit'); if (i >= 0) { play(i); if (tsDeployChoice !== null) tsSelectDeployment(0); } const k = B.allies.findIndex((u) => u.ready); if (k >= 0) allyTarget(k); renderBattle();"];`,
  'battle-boss-act1': `${DEV(2, 1, 0)} ${STOP('boss', ", tsBossId: 'castellan'")} return 3000;`,
  'battle-boss-act3': `${DEV(3, 2, 2)} ${STOP('boss', ", tsBossId: 'saint'")} return 3000;`,
  'battle-elite': `${DEV(1, 2, 1)} ${STOP('elite')} return 3000;`,
  'battle-low-health': `${DEV(0, 1, 1)} ${STOP('battle')} return [3000, "B.hp = 4; B.turn = 1; renderBattle();"];`,
  'reward': `${DEV(2, 2, 0)} ${STOP('battle')} return [3000, "victory();"];`,
  'deck': `${DEV(1, 1, 0)} showDeck();`,
  'trinkets': `${DEV(0, 0, 1)} R.trinkets.push(...Object.keys(T).slice(0, 4)); showTrinkets();`,
  'codex-cards': `codex('cards');`,
  'codex-companies': `codex('companies');`,
  'codex-heroes': `codex('heroes');`,
  'codex-trinkets': `codex('trinkets');`,
  'codex-enemies': `codex('enemies');`,
  'profile': `tsProfile();`,
  'chronicles': `history();`,
  'options': `options();`,
  'run-end': `window.__tsBoarPass = true; newGame(); pickCompany(3); pickCaptain(0); beginRun(); closeModal(); finishRun(false);`,
  'pact': `${DEV(1, 1, 2)} ${STOP('battle')} return [3000, "B.turn = 3; B.hp = 3; tsOfferPact();"];`,
  'journal': `${DEV(1, 1, 0)} journal();`,
  'elite-fate': `${DEV(1, 2, 1)} ${STOP('elite')} return [3000, "victory();"];`,
  'boss-reward': `${DEV(2, 1, 0)} ${STOP('boss', ", tsBossId: 'castellan'")} return [3000, "victory();"];`,
  'lair-spoils': `${DEV(0, 0, 1)} ${STOP('battle', ", monster: Object.keys(window.tsMonsters || {})[0]")} return [3000, "victory();"];`,
  'ending-choice': `${DEV(0, 0, 2)} finalChoice();`,
  'keepers-tab': `tsBoar(); while (document.querySelector('.tsb-talk')) tsBoarSkip(); tsKeeperTab();`,
  'trophy-wall': `tsBoar(); while (document.querySelector('.tsb-talk')) tsBoarSkip(); tsTrophyWall();`,
  'inn-train': `${DEV(3, 1, 1)} ${STOP('camp')} showInnTraining();`,
  'plague-cart': `${DEV(1, 0, 0)} ${STOP('event', ', tsCrimsonCart: true')}`,
  'between-acts': `${DEV(0, 0, 1)} tsBetweenActs();`,
};
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };

// hook(page): optional; when given, it runs on the settled page instead of the style and
// screenshot capture, and its result is returned as `extra` (used by tools/css-cascade.js)
async function capture(browser, name, code, vp, probe, hook) {
  const p = await browser.newPage({ viewport: VIEWPORTS[vp], deviceScaleFactor: 1 });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    let a = 987654;
    Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    try { localStorage.clear(); } catch (e) {}
    window.__tsNoPrologue = true;
  });
  await p.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
  await require('./coverage.js').start(p);
  await p.goto(INDEX);
  await p.clock.runFor(1500);
  let wait = 600;
  try {
    const r = await p.evaluate(`(() => { ${SETUP} ${code} })()`);
    if (Array.isArray(r)) { await p.clock.runFor(r[0]); await p.evaluate(r[1]); }
    else if (typeof r === 'number') wait = r;
  } catch (e) { errors.push('setup: ' + e.message.split('\n')[0]); }
  await p.clock.runFor(wait);
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
    // CSS animations run on real time, not the frozen clock: settle each one so the result
    // doesn't depend on timing. Finite ones jump to their end (where a finished one already is),
    // looping ones freeze at their start.
    for (const a of document.getAnimations()) {
      try {
        const t = a.effect?.getComputedTiming?.();
        if (t && Number.isFinite(t.endTime)) a.finish();
        else { a.pause(); a.currentTime = 0; }
      } catch (e) { try { a.pause(); a.currentTime = 0; } catch (e2) {} }
    }
  });
  await p.clock.runFor(50); // let style and layout settle (the frozen clock also drives animation frames)
  if (hook) { const extra = await hook(p); await p.close(); return { errors, extra }; }
  const styles = await p.evaluate(() => {
    const out = [];
    const all = document.querySelectorAll('body *');
    const pathOf = (el) => { let s = ''; for (let e = el; e && e !== document.body; e = e.parentElement) s = e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '') + '>' + s; return s; };
    for (const el of all) {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      // properties sorted: the browser lists custom properties in no fixed order
      const list = (st) => { const ks = []; for (let i = 0; i < st.length; i++) ks.push(st[i]); return ks.sort().map((k) => k + ':' + st.getPropertyValue(k)).join('\n'); };
      let props = list(cs);
      for (const pe of ['::before', '::after']) {
        const ps = getComputedStyle(el, pe);
        if (ps.content && ps.content !== 'none' && ps.content !== 'normal') props += '\n' + pe + '{\n' + list(ps) + '\n}';
      }
      out.push([pathOf(el), [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(','), props]);
    }
    return out;
  });
  // absolute file paths differ per checkout: record them relative to the game folder
  const root = 'file://' + path.join(__dirname, '..') + '/';
  for (const st of styles) st[2] = st[2].split(root).join('<game>/');
  const png = await p.screenshot();
  const extra = probe ? await p.evaluate(probe) : null;
  await require("./coverage.js").stop(p);
  await p.close();
  return { errors, styles, png, extra };
}

module.exports = { SCENARIOS, VIEWPORTS, capture };
if (require.main === module) (async () => {
  const args = process.argv.slice(2);
  if (args[0] === '--diff') {
    const [a, b] = [args[1], args[2]].map((d) => JSON.parse(fs.readFileSync(path.join(d, 'styles.json'))));
    let n = 0;
    for (const k of Object.keys(a)) {
      if (JSON.stringify(a[k]) === JSON.stringify(b[k])) continue;
      n++;
      const x = a[k], y = b[k] || [];
      console.log(`- ${k}: ${x.length} vs ${y.length} elements`);
      for (let i = 0, shown = 0; i < Math.max(x.length, y.length) && shown < 3; i++) {
        if (JSON.stringify(x[i]) === JSON.stringify(y[i])) continue;
        shown++;
        const parse = (t) => Object.fromEntries((t || '').split('\n').map((s) => [s.slice(0, s.indexOf(':')), s.slice(s.indexOf(':') + 1)]));
        const pa = parse(x[i]?.[2]), pb = parse(y[i]?.[2]);
        const changed = Object.keys({ ...pa, ...pb }).filter((p) => pa[p] !== pb[p]).slice(0, 6).map((p) => `${p}: ${pa[p]} → ${pb[p]}`);
        console.log(`    ${(x[i] || y[i])[0].slice(-90)}\n      rect ${x[i]?.[1]} → ${y[i]?.[1]}\n      ${changed.join('\n      ')}`);
      }
    }
    console.log(n ? n + ' screens differ' : 'no differences');
    process.exitCode = n ? 1 : 0;
    return;
  }
  const mode = ['--check', '--update'].includes(args[0]) ? args[0] : null;
  const outDir = mode ? null : args[0] || 'style-snapshot';
  if (outDir) fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch(launchOpts());
  const result = {}, full = {}, errors = [];
  for (const [name, code] of Object.entries(SCENARIOS)) for (const vp of Object.keys(VIEWPORTS)) {
    const key = name + '@' + vp;
    const c = await capture(browser, name, code, vp);
    c.errors.forEach((e) => errors.push(key + ': ' + e));
    result[key] = { styles: sha(JSON.stringify(c.styles)), png: sha(c.png.toString('base64')), elements: c.styles.length };
    if (outDir) { full[key] = c.styles; fs.writeFileSync(path.join(outDir, key + '.png'), c.png); }
  }
  await browser.close();
  if (outDir) { fs.writeFileSync(path.join(outDir, 'styles.json'), JSON.stringify(full)); fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(result, null, 1)); }
  const n = Object.keys(result).length;
  if (mode === '--update') { fs.writeFileSync(BASELINE, JSON.stringify(result, null, 1) + '\n'); return console.log(`style baseline updated: ${n} screens`); }
  if (mode === '--check') {
    const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
    const same = (k) => base[k]?.styles === result[k]?.styles && base[k]?.png === result[k]?.png;
    let bad = Object.keys({ ...base, ...result }).filter((k) => !same(k));
    // a late image or font can occasionally disturb one capture; a real change shows up every time
    if (bad.length && bad.length <= 6) {
      const b2 = await chromium.launch(launchOpts());
      for (const k of bad) for (let t = 0; t < 2 && !same(k); t++) {
        const [name, vp] = k.split('@');
        const c = await capture(b2, name, SCENARIOS[name], vp);
        result[k] = { styles: sha(JSON.stringify(c.styles)), png: sha(c.png.toString('base64')), elements: c.styles.length };
      }
      await b2.close();
      bad = bad.filter((k) => !same(k));
    }
    if (errors.length) console.log('page errors:\n- ' + errors.join('\n- '));
    if (bad.length) console.log(`STYLE CHANGED on ${bad.length} of ${n} screens:\n- ${bad.join('\n- ')}\nIf intended: node tools/style-snapshot.js --update`);
    else console.log(`style ok (${n} screens match the baseline)`);
    process.exitCode = bad.length || errors.length ? 1 : 0;
    return;
  }
  console.log(`${n} screens, ${errors.length} errors → ${outDir}`);
  if (errors.length) console.log(errors.join('\n'));
})();
