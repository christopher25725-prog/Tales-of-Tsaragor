// Codex check: opens every codex tab (plus the "world" view and the codex home) on a fresh
// profile and on one with progress, and records what is visible: the dialog's classes and the
// HTML of everything not hidden away. Run it before and after a codex change and compare.
// Usage: node tools/codex-check.js out.json
const { chromium, launchOpts } = require('./pw.js');
const fs = require('fs'), path = require('path');
const TABS = ['home', 'cards', 'companies', 'heroes', 'trinkets', 'enemies', 'world'];
(async () => {
  const b = await chromium.launch(launchOpts());
  const out = {};
  for (const prog of [false, true]) for (const tab of TABS) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => {
      let a = 4242;
      Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      window.__tsNoPrologue = true; HTMLMediaElement.prototype.play = () => Promise.resolve();
      try { localStorage.clear(); } catch (e) {}
    });
    await require('./coverage.js').start(p);
    await p.goto('file://' + path.join(__dirname, '..', 'index.html'));
    await p.waitForTimeout(500);
    const r = await p.evaluate(([tab, prog]) => {
      O.motion = true;
      if (prog) {
        M.unlocks = [3, 3, 3, 3];
        M.history = [{ company: 2, captain: 2, win: false, act: 3 }, { company: 1, captain: 0, win: true, act: 3 }];
        M.tsHeroes = { mara_vesk: 'defeated' };
        save();
        TS_STORE.update('story', (s) => { s.seen = { ...s.seen, prologue: true, 2: true, 3: true }; s.found = { ...(s.found || {}), ch2: 1 }; s.crimsonMet = 1; });
        window.tsDevFullLibrary = true;
      }
      try { tab === 'home' ? codex() : codex(tab); } catch (e) { return { err: e.message }; }
      const d = document.querySelector('#modal .dialog');
      if (!d) return { screen, app: document.querySelector('#app')?.innerText.slice(0, 300) };
      const c = d.cloneNode(true);
      c.querySelectorAll('[hidden], .cxt-store').forEach((n) => n.remove());
      return { screen, cls: d.className, html: c.outerHTML };
    }, [tab, prog]);
    out[(prog ? 'progress/' : 'fresh/') + tab] = { ...r, errs };
    await require('./coverage.js').stop(p);await p.close();
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  await b.close();
  console.log('ok', Object.keys(out).length);
})();
