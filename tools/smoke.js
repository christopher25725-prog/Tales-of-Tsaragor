const fs = require('fs');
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
    // captain threads: one per captain, three steps, a valid trigger and two choices
    D.captainThreads.forEach((co, i) => co.forEach((t, k) => {
      const who = D.captains[i]?.[k]?.name || i + ':' + k;
      if (!t.why?.length || !t.reckoning?.length || !t.end?.intro?.length) out.push('captain thread incomplete: ' + who);
      if (!(t.end?.choices?.length === 2)) out.push('captain thread needs two choices: ' + who);
      const at = t.end?.at || '';
      if (!(at === 'act3' || (at.startsWith('boss:') && TS_BOSSES.get(at.slice(5))))) out.push('captain thread has a bad trigger: ' + who + ' ' + at);
    }));
    if (D.captainThreads.flat().length !== 12) out.push('expected 12 captain threads');
    // elite arcs: known elites, real paths, known speakers, a default ending last
    const SPEAK = new Set(['keeper', 'narrator', 'reiner', 'wren', 'stravos', 'brakkus']);
    const cardOfE = (eid) => D.elites[eid]?.card;
    for (const A of D.eliteArcs || []) {
      const tag = A.a + '+' + A.b;
      for (const e of [A.a, A.b]) if (!D.elites[e] || !window.TS_ELITE_STORY?.[e]) out.push('arc with unknown elite: ' + tag);
      if (!A.title || !A.meet?.length || !A.rift?.length || !A.ends?.length) out.push('arc incomplete: ' + tag);
      if (A.ends.at(-1)?.if) out.push('arc has no default ending: ' + tag);
      for (const e of A.ends) {
        if (!['bond', 'rival', 'peace'].includes(e.is)) out.push('arc ending without a bond/rival/peace: ' + tag);
        for (const c of e.if || []) {
          const [k, x, y] = c.split(':');
          if (k === 'path' && !C['trained:' + cardOfE(x) + ':' + y]) out.push('arc condition names no real path: ' + tag + ' ' + c);
          if ((k === 'killed' || k === 'spared') && !D.elites[x]) out.push('arc condition names no elite: ' + tag + ' ' + c);
          if (!['path', 'killed', 'spared', 'found'].includes(k)) out.push('arc condition unknown: ' + tag + ' ' + c);
        }
      }
      for (const [who] of [...A.meet, ...A.rift, ...A.ends.flatMap((e) => e.lines)])
        if (!(SPEAK.has(who) || (who.startsWith('elite:') && D.elites[who.slice(6)]))) out.push('arc speaker unknown: ' + tag + ' ' + who);
    }
    // elites in the main story: every elite has all four epilogues; every key is a real elite
    const IS = D.eliteInStory || {};
    for (const id of Object.keys(D.elites)) for (const e of ['expose', 'sell', 'helion', 'bells']) if (!IS.epilogue?.[id]?.[e]) out.push('no ' + e + ' epilogue for ' + id);
    for (const part of ['pact', 'final', 'ring', 'epilogue']) for (const id of Object.keys(IS[part] || {})) if (!D.elites[id]) out.push(part + ' line for unknown elite ' + id);
    for (const [n, list] of Object.entries(IS.chapters || {})) for (const [id] of list) if (!D.elites[id]) out.push('chapter ' + n + ' line for unknown elite ' + id);
    if (typeof window.tsBondAtk !== 'function' || typeof window.tsEliteArcs !== 'function' || typeof window.tsAroundTheFire !== 'function') out.push('elite arcs, fire or bonds are not wired');
    // the true ending: chapter 8, a ghost card for every captain, and what it needs
    if (window.tsStoryChapter === undefined || typeof window.tsBells !== 'function' || typeof window.tsRingTheBells !== 'function') out.push('Ring the Bells is not wired');
    CO.forEach((c, i) => c.caps.forEach((_, k) => { if (!C['ts_ghost_' + i + '_' + k]?.tsGhost || !CARD_ART['ts_ghost_' + i + '_' + k]) out.push('no ghost card for captain ' + i + ':' + k); }));
    if (typeof window.tsElitePathEver !== 'function' || !window.TS_ELITE_STORY?.veska || !window.TS_ELITE_STORY?.isel) out.push('the bells need Veska and Isel');
    const text = document.documentElement.innerHTML + Object.values(C).map((c) => (c.text || '') + (c.lore || '')).join(' ') + JSON.stringify(window.tsEliteRoster);
    for (const bad of D.retiredNames) if (text.includes(bad)) out.push('retired name still used: ' + bad);
    return out;
  });
  data.forEach((m) => check(false, 'data: ' + m));

  // every op in the boss-card and mercenary paths is one the op executor (07) knows
  const known = [...fs.readFileSync(path.join(__dirname, '..', 'js/game/07-inn-training-balance.js'), 'utf8').matchAll(/case "(\w+)"/g)].map((m) => m[1]);
  const pathOps = await page.evaluate(() => Object.entries(window.TS_BOSS_CARD_PATHS || {}).flatMap(([b, ps]) => Object.entries(ps).flatMap(([k, p]) => Object.values(p.rw || {}).filter(Array.isArray).flat().map((op) => b + ':' + k + ':' + op[0]))));
  for (const o of pathOps) check(known.includes(o.split(':').pop()), 'path uses an op the game does not know: ' + o);
  check(pathOps.length > 40, 'boss-card paths are loaded');

  // 2. Saves: no feature overwrites another's progress; damaged saves and old versions are handled
  const saves = await page.evaluate(async () => {
    const out = [], w = (ms) => new Promise((r) => setTimeout(r, ms));
    const backup = TS_STORE.exportAll();
    try {
      // the Horned Boar must not wipe an elite scene seen during the same visit
      localStorage.setItem('tsaragor_story_v1', JSON.stringify({ seen: { prologue: true }, found: {}, el: { garran: { runs: 1, seen: [] } } }));
      tsBoar(); await w(1500);
      for (let i = 0; i < 15 && document.querySelector('.tsb-talk'); i++) { document.querySelector('.tsb-talk').click(); await w(30); }
      tsBoarTalk('reiner'); await w(30); while (document.querySelector('.tsb-talk')) { tsBoarSkip(); await w(10); }
      const seen = TS_STORE.get('story').el?.garran?.seen || [];
      if (!seen.includes(1)) out.push('Boar visit overwrote elite story progress');
      // an old unversioned story save is upgraded with every part present
      localStorage.setItem('tsaragor_story_v1', JSON.stringify({ seen: { prologue: true } }));
      const up = TS_STORE.get('story');
      if (up._v !== 2 || !up.el || !up.links || !up.found || !up.talked) out.push('story save not upgraded to v2');
      // a damaged save is kept aside and the game carries on
      localStorage.setItem('tsaragor_story_v1', '{broken');
      const fresh = TS_STORE.get('story');
      if (!fresh || fresh._v !== 2) out.push('damaged save not replaced by a fresh one');
      if (localStorage.getItem('tsaragor_story_v1.damaged') !== '{broken') out.push('damaged save not kept aside');
      localStorage.removeItem('tsaragor_story_v1.damaged');
      // chapter 7 is told at the Horned Boar with the player's own fallen companies
      const keepHist = M.history;
      M.history = [{ company: 1, captain: 0, win: false, act: 2 }, { company: 0, captain: 0, win: true, act: 3 }, { company: 2, captain: 1, win: true, act: 3 }];
      TS_STORE.set('story', { _v: 2, seen: { prologue: true, 2: true, 3: true, 4: true, 5: true, 6: true }, visits: 3, talked: {}, found: {}, el: {}, links: {} });
      tsBoar(); await w(600);
      const said = [];
      for (let i = 0; i < 30 && document.querySelector('.tsb-say'); i++) { said.push(document.querySelector('.tsb-say').innerText); document.querySelector('.tsb-talk').click(); await w(20); }
      if (!said[0]?.includes('Chapter 7')) out.push('chapter 7 not told at the Boar');
      if (!said.some((t) => t.includes(tsCaptainName(1, 0)) && t.includes('Received'))) out.push('chapter 7 does not name the fallen company');
      M.history = keepHist;
      // backup round trip
      TS_STORE.set('story', { _v: 2, seen: { x: true }, visits: 3, talked: {}, found: {}, el: {}, links: {} });
      const b = TS_STORE.exportAll();
      TS_STORE.set('story', null);
      TS_STORE.importAll(b);
      if (TS_STORE.get('story').visits !== 3) out.push('backup did not restore');
    } finally {
      for (const n of TS_STORE.names()) TS_STORE.set(n, null);
      TS_STORE.importAll(backup);
    }
    return out;
  });
  saves.forEach((m) => check(false, 'saves: ' + m));

  // 3. Screens open without errors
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

  // 4. The prologue plays through on a fresh profile and leaves no run or history behind
  const pro = await browser.newPage({ viewport: { width: 390, height: 844 } });
  pro.on('pageerror', (e) => errors.push('prologue: ' + e.message));
  await pro.goto(INDEX);
  await pro.waitForTimeout(1000);
  const prologue = await pro.evaluate(async () => {
    const out = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const skip = async () => { while (document.querySelector('.tsb-talk')) { tsBoarSkip(); await wait(30); } };
    if (!document.querySelector('.tspro-scene')) return ['prologue did not start on a fresh profile'];
    tsPrologueAnswer('who', 'cult');
    if (!/Wax in your ears/.test(document.querySelector('.tspro-scene h1')?.textContent || '')) out.push('no backstory after who you were');
    tsPrologueCamp(); tsPrologueEvening(); tsPrologueEvening2();
    tsPrologueGate(); tsPrologueGateChoice('away'); tsPrologueRaid();
    tsPrologueFight('raid'); await wait(1500); await skip();
    if (!B || R?.tsPrologue !== 'raid') out.push('raid battle did not start');
    B.enemy = 0; checkEnd(); await wait(100);
    tsPrologueFight('helion'); await wait(1500); await skip();
    if (!B || R?.tsPrologue !== 'helion') out.push('Golden Guard battle did not start');
    B.enemy = Math.floor(B.enemyMax / 2); renderBattle(); await wait(1200);
    for (let i = 0; i < 20 && !document.querySelector('.tspro-scene'); i++) { await skip(); await wait(150); }
    if (!/carry out of the camp/.test(document.querySelector('.tspro-scene h1')?.textContent || '')) out.push('Helion did not end the night');
    tsPrologueAnswer('carried', 'nail');
    if (!/Faraday/.test(document.querySelector('.tspro-scene h1')?.textContent || '')) out.push('Faraday did not follow the carried question');
    tsPrologueDone(); await wait(800);
    if (!/fall down/.test(document.querySelector('.tsb-talk')?.textContent || '')) out.push('Boar did not greet the stumbling stranger');
    await skip();
    const s = TS_STORE.get('story');
    if (s.origin?.who !== 'cult' || s.origin?.carried !== 'nail' || s.origin?.gate !== 'away') out.push('origin not saved: ' + JSON.stringify(s.origin));
    if (!s.seen.prologueDone || !s.seen.stumble) out.push('prologue not marked done');
    if (TS_STORE.get('run')) out.push('the prologue left a run behind');
    if ((M.history || []).length) out.push('the prologue wrote run history');
    return out;
  });
  prologue.forEach((m) => check(false, 'prologue: ' + m));
  errors.forEach((m) => check(false, 'page error: ' + m));

  await browser.close();
  if (fails.length) { console.log('SMOKE FAILED\n- ' + fails.join('\n- ')); process.exitCode = 1; }
  else console.log('smoke ok');
})();
