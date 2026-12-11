// Render snapshots: plays fixed battle scenarios with frozen timers and seeded randomness,
// and records the page after each draw. Two builds that draw the same battles the same way
// produce identical snapshots, so this checks render refactors.
// Usage: node tools/render-snapshot.js --check      compare with tools/render-baseline.json (npm run test:render)
//        node tools/render-snapshot.js --update     accept the current screens as the new baseline
//        node tools/render-snapshot.js out.json     full snapshots (HTML included) for --diff
//        node tools/render-snapshot.js --diff a.json b.json
const path = require('path'), fs = require('fs'), crypto = require('crypto');
if (process.argv[2] === '--diff') {
  const a = JSON.parse(fs.readFileSync(process.argv[3])), b = JSON.parse(fs.readFileSync(process.argv[4]));
  const keys = [...new Set([...Object.keys(a.shots), ...Object.keys(b.shots)])];
  const diff = keys.filter((k) => a.shots[k]?.hash !== b.shots[k]?.hash);
  console.log(`${keys.length} snapshots, ${diff.length} different; errors ${a.errors.length} → ${b.errors.length}`);
  for (const k of diff.slice(0, 12)) {
    const x = a.shots[k]?.html || '', y = b.shots[k]?.html || '';
    let i = 0; while (i < x.length && x[i] === y[i]) i++;
    console.log(`- ${k}\n    before: …${x.slice(Math.max(0, i - 80), i + 120)}\n    after:  …${y.slice(Math.max(0, i - 80), i + 120)}`);
  }
  process.exitCode = diff.length ? 1 : 0;
  return;
}
const { chromium, launchOpts } = require('./pw.js');
const BASELINE = path.join(__dirname, 'render-baseline.json');
const mode = ['--check', '--update'].includes(process.argv[2]) ? process.argv[2] : null;
const out = mode ? null : process.argv[2] || 'render-snapshot.json';
const INDEX = 'file://' + path.join(__dirname, '..', 'index.html');

const SCENARIOS = [];
for (let co = 0; co < 4; co++) for (let cap = 0; cap < 3; cap++) SCENARIOS.push({ name: `battle-${co}-${cap}`, co, cap, act: (co + cap) % 3, type: 'battle' });
for (const [boss, act] of [['castellan', 0], ['matriarch', 0], ['abbess', 0], ['collector', 1], ['marshal', 1], ['pitchmaster', 1], ['saint', 2], ['warden', 2], ['abbot', 2]]) SCENARIOS.push({ name: 'boss-' + boss, co: act, cap: 1, act, type: 'boss', boss });
SCENARIOS.push({ name: 'elite-0', co: 1, cap: 0, act: 0, type: 'elite' }, { name: 'elite-2', co: 2, cap: 2, act: 2, type: 'elite' });

(async () => {
  const b = await chromium.launch(launchOpts());
  const shots = {}, errors = [];
  for (const sc of SCENARIOS) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on('pageerror', (e) => errors.push(sc.name + ': ' + e.message));
    await p.addInitScript(() => {
      let a = 1234567;
      Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      HTMLMediaElement.prototype.play = () => Promise.resolve();
      window.__tsNoPrologue = true;
    });
    await p.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
    await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
    await p.goto(INDEX);
    await p.clock.runFor(1500);
    const snap = async (step) => {
      const s = await p.evaluate(() => (document.querySelector('#app')?.innerHTML || '') + '\n<!--modal-->' + (document.querySelector('#modal')?.innerHTML || '') + '\n<!--talk-->' + (document.querySelector('body > .tsb-talk')?.outerHTML || '') + '\n<!--body-->' + document.body.className);
      shots[sc.name + '/' + step] = { hash: crypto.createHash('sha1').update(s).digest('hex').slice(0, 16), html: s };
    };
    const run = async (fn, ms = 400) => { try { await p.evaluate(fn, sc); } catch (e) { errors.push(sc.name + ': ' + e.message.split('\n')[0]); } await p.clock.runFor(ms); };
    await run((sc) => {
      O.motion = true; O.turnAnimations = false;
      tsDevHub(); tsDevCompany(sc.co); tsDevCaptain(sc.cap); tsDevAct(sc.act);
      R.active = { id: 'snap', row: 9, lane: 1, type: sc.type, from: [0, 1, 2], done: false, ...(sc.boss ? { tsBossId: sc.boss } : {}) };
      R.reward = null;
      showStop();
    }, 3000);
    await snap('start');
    await run(() => { B.energy = 9; const i = B.hand.findIndex((id) => C[id]?.type === 'unit'); if (i >= 0) { play(i); if (tsDeployChoice !== null) { const s = [0, 1, 2, 3, 4, 5].find((k) => !B.allies.some((u) => u.slot === k)); tsSelectDeployment(s ?? 0); } } renderBattle(); });
    await snap('deployed');
    await run(() => { const i = B.allies.findIndex((u) => u.ready); if (i >= 0) { allyTarget(i); } renderBattle(); });
    await snap('attacker-selected');
    await run(() => { cancelTarget?.(); attack = null; targeting = null; tsDeployChoice = null; renderBattle(); });
    await run(() => { endTurn(); }, 4000);
    await snap('after-enemy-turn');
    await run(() => { B.hp = Math.max(1, Math.floor(R.max * 0.25)); renderBattle(); }, 1500);
    await snap('low-health');
    await run(() => { const i = B.hand.findIndex((id) => C[id]?.type !== 'unit'); if (i >= 0) { B.energy = 9; play(i); } renderBattle(); });
    await snap('tactic');
    await p.close();
  }
  await b.close();
  const hashes = Object.fromEntries(Object.entries(shots).map(([k, v]) => [k, v.hash]));
  if (mode === '--update') {
    fs.writeFileSync(BASELINE, JSON.stringify(hashes, null, 1) + '\n');
    return console.log(`baseline updated: ${Object.keys(hashes).length} snapshots`);
  }
  if (mode === '--check') {
    const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
    const keys = [...new Set([...Object.keys(base), ...Object.keys(hashes)])];
    const diff = keys.filter((k) => base[k] !== hashes[k]);
    if (errors.length) console.log('page errors:\n- ' + errors.join('\n- '));
    if (diff.length) console.log(`RENDER CHANGED in ${diff.length} of ${keys.length} snapshots:\n- ${diff.slice(0, 20).join('\n- ')}\nIf the change is intended: node tools/render-snapshot.js --update`);
    else console.log(`render ok (${keys.length} snapshots match the baseline)`);
    process.exitCode = diff.length || errors.length ? 1 : 0;
    return;
  }
  fs.writeFileSync(out, JSON.stringify({ errors, shots }));
  console.log(`${Object.keys(shots).length} snapshots, ${errors.length} errors → ${out}`);
})();
