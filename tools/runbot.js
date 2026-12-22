// Full-run bot: plays whole runs (all acts) with a heuristic battle bot and simple road policy.
// usage: JOBS='[[co,cap,seed],...]' node runbot.js page.html out.json
//        TOLL=n plays at that Toll; GUIDED=1 rescues lost battles; ELITES=card,card starts with those elite cards; BELLS=1 starts from a profile ready for the true ending and rings the bells
const { chromium, launchOpts } = require('./pw.js');
const fs = require('fs');
const [file = require('path').join(__dirname, '..', 'index.html'), out] = process.argv.slice(2);
const jobs = JSON.parse(process.env.JOBS || '[[0,0,1],[1,0,2],[2,0,3],[3,0,4]]');
const BOT = require('./_botcore.js');

const NAV = () => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const btns = (root) => [...(root || document).querySelectorAll('button,[onclick]')].filter((el) => vis(el) && !el.disabled && !el.closest('header, .ts-dev-toolbar, #ts-dev-toolbar'));
  const oc = (el) => el.getAttribute('onclick') || '';
  const txt = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const NAVJUNK = /requestMenu|menu\(\)|toggleMusic|toggleSound|showDeck|journal|help|codex|options|history|tsProfile|showTrinkets|abandon|tsShowBattlePile|inspect|Elite Rites|tsDev/i;
  window.__nav = {
    log: [],
    note(s) { this.log.push(s); },
    deckWorst() {
      // index of the weakest card: cheapest basic, never a named/elite card
      let best = -1, bs = 1e9;
      R.deck.forEach((id, i) => { const c = C[id]; if (!c) return; const s = (c.rare ? 50 : c.uncommon ? 20 : 0) + (id.startsWith('trained:') ? 40 : 0) + (c.cost || 0) * 3 + (/elite|vale|vesk|thorn|cinder|isel|torren|nara/.test(id) ? 100 : 0); if (s < bs) { bs = s; best = i; } });
      return best;
    },
    modal() {
      const m = document.getElementById('modal');
      if (!m || m.classList.contains('hidden')) return null;
      const bs = btns(m).filter((b) => !b.classList.contains('close'));
      const pick = (re) => bs.filter((b) => re.test(oc(b)));
      let t;
      if (window.__climb && (t = pick(/tsClimbBellRoad/)).length) { t[0].click(); return 'm:climb'; }
      if ((t = pick(/^trainInnCard\(\d+\)/)).length) { rnd(t).click(); return 'm:train'; }
      if ((t = pick(/trainInnCard\(\d+,|resolve\w*Upgrade|choose\w*Path/)).length) { rnd(t).click(); return 'm:path'; }
      if ((t = pick(/tsRoadPick/)).length) { rnd(t).click(); return 'm:pick'; }
      if ((t = pick(/tsRoadRemove|trimCard|tsShopRemove/)).length) { const w = this.deckWorst(); const b = t.find((b) => new RegExp('\\(' + w + '\\)').test(oc(b))) || t[0]; b.click(); return 'm:remove'; }
      const good = bs.filter((b) => !NAVJUNK.test(oc(b)));
      if (good.length) { rnd(good).click(); return 'm:' + txt(good[0]).slice(0, 20); }
      closeModal(); return 'm:close';
    },
    map() {
      const acc = btns(document.getElementById('app')).filter((b) => /Accept commission/i.test(txt(b)));
      if (acc.length) { const b = rnd(acc); this.note('contract:' + txt(b.closest('article,div') || b).slice(0, 40)); b.click(); return 'contract'; }
      const nodes = R.route.flat().filter((n) => reachable(n));
      if (!nodes.length) {
        const any = btns(document.getElementById('app')).filter((b) => !NAVJUNK.test(oc(b)) && !/travel\(/.test(oc(b)));
        if (any.length) { rnd(any).click(); return 'map-btn'; }
        return 'stuck-map';
      }
      const r = R.hp / R.max;
      const sc = (n) => {
        let s = Math.random() * 1.5;
        if (n.type === 'camp') s += r < 0.55 ? 4 : 0.5;
        if (n.type === 'shop') s += R.gold >= 60 ? 2 : 0;
        if (n.type === 'elite') s += r > 0.7 ? 2.5 : -2;
        if (n.type === 'battle') s += 1 + (n.mod === 'ambush' ? (r > 0.7 ? 0.5 : -1.5) : 0) + (n.mod === 'mend' ? 0.8 : 0);
        if (n.type === 'event') s += n.dstop ? 1.6 : 1.4;
        if (n.monster) s += r > 0.75 ? 1 : -3;
        // HAP=id: head for that happening's stops
        if (window.__hapSeek && Object.keys(n).some((k) => /^ts(Anders|Cellar|GreyCloaks|Crimson|Red|Tigress|Beast|TigLair|Gold|Shep|Msg|Grave)/.test(k) && n[k])) s += 8;
        return s;
      };
      const n = nodes.sort((a, b) => sc(b) - sc(a))[0];
      this.note('A' + (R.act + 1) + 'r' + n.row + ':' + (n.monster ? 'lair' : n.dstop || n.type) + (n.trait ? '/' + n.trait : '') + ' hp' + R.hp + ' g' + R.gold);
      travel(n.id); return 'travel';
    },
    reward() {
      const app = document.getElementById('app');
      const sp = app.querySelector('.tssp');
      if (sp) {
        // the spoils screen (44-spoils.js): choose, then take
        const sc = [...sp.querySelectorAll('[data-sp-card]')], st = [...sp.querySelectorAll('[data-sp-trinket]')];
        if (sc.length && (R.deck.length > 22 && Math.random() < 0.5 || Math.random() < 0.12)) { sp.querySelector('.tssp-skip').click(); return 'skip'; }
        if (sc.length) sc[Math.floor(Math.random() * sc.length)].click();
        const st2 = [...app.querySelectorAll('.tssp [data-sp-trinket]')];
        if (st2.length) { const b = st2[Math.floor(Math.random() * st2.length)]; this.note('trinket:' + b.dataset.spTrinket); b.click(); }
        const take = app.querySelector('.tssp .tssp-take:not(:disabled)');
        if (take) { take.click(); return st.length ? 'trinket' : 'card'; }
        sp.querySelector('.tssp-skip')?.click(); return 'skip';
      }
      const cards = btns(app).filter((b) => /chooseReward\('/.test(oc(b)) || /tsRewardClick/.test(oc(b)));
      const tr = btns(app).filter((b) => /chooseTrinket\('/.test(oc(b)));
      if (tr.length) { const b = rnd(tr); this.note('trinket:' + oc(b).match(/'([^']+)'/)?.[1]); b.click(); return 'trinket'; }
      if (cards.length) {
        if (R.deck.length > 22 && Math.random() < 0.5 || Math.random() < 0.12) { const skip = btns(app).find((b) => /chooseReward\(\)|chooseReward\(null\)|skip|march on/i.test(oc(b) + txt(b))); if (skip) { skip.click(); return 'skip'; } }
        const b = rnd(cards); b.click(); return 'card';
      }
      const any = btns(app).filter((b) => !NAVJUNK.test(oc(b)));
      if (any.length) { rnd(any).click(); return 'reward-btn'; }
      return 'stuck-reward';
    },
    stop() {
      const a = R.active, app = document.getElementById('app');
      const all = btns(app).filter((b) => !NAVJUNK.test(oc(b)));
      const by = (re) => all.filter((b) => re.test(oc(b) + ' ' + txt(b)));
      let t;
      if ((t = by(/tsRoadDone/)).length) { t[0].click(); return 'dstop-done'; }
      if (a && a.dstop && (t = by(/tsRoad\(/)).length) {
        const b = rnd(t); this.note('  ' + a.dstop + '>' + oc(b).match(/,'(\w+)'/)?.[1] + ' hp' + R.hp + ' g' + R.gold); b.click(); return 'dstop';
      }
      // around the fire first (free, once per inn): sit the first pair offered
      if (a && a.type === 'camp' && document.querySelector('#app .tsf-fire')) {
        tsAroundTheFire(); const pr = document.querySelector('#modal .tsf-pair'); if (pr) pr.click(); else closeModal();
        (window.__fires ||= []).push(pr ? pr.innerText.replace(/\n/g, ' | ') : 'none');
        return 'camp:fire';
      }
      if (a && a.type === 'camp' && (t = by(/camp\('/)).length) {
        const want = R.hp / R.max < 0.65 ? 'rest' : R.deck.some(canTrainCard) && Math.random() < 0.7 ? 'train' : R.deck.length > 16 && Math.random() < 0.4 ? 'trim' : 'rest';
        const b = t.find((b) => oc(b).includes("'" + want + "'")) || t.find((b) => oc(b).includes("'rest'")) || t[0];
        b.click(); return 'camp:' + want;
      }
      if (a && a.type === 'shop') {
        const sv = (k) => all.find((b) => oc(b).includes("tsShopService('" + k + "')"));
        let b2;
        if (R.hp / R.max < 0.6 && (b2 = sv('tonic'))) { b2.click(); this.note('  svc tonic'); return 'svc'; }
        if (R.deck.length > 15 && R.gold > 90 && (b2 = sv('remove'))) { b2.click(); this.note('  svc remove'); return 'svc'; }
        if (R.gold > 140 && (b2 = sv('train'))) { b2.click(); this.note('  svc train'); return 'svc'; }
        const buy = by(/^buy\('|^buyTrinket\('/).filter((b) => !b.disabled);
        if (buy.length && !a.__bought && Math.random() < 0.85) { a.__bought = true; const b = rnd(buy); this.note('  buy ' + oc(b).match(/'([^']+)'/)?.[1]); b.click(); return 'buy'; }
        const leave = all.find((b) => /completeStop|leave|march|depart|continue|road/i.test(oc(b) + txt(b)) && !/^buy/.test(oc(b)));
        if (leave) { leave.click(); return 'leave-shop'; }
      }
      if (all.length) { const b = rnd(all); b.click(); return 'stop:' + txt(b).slice(0, 24); }
      return 'stuck-stop';
    },
    other() {
      // BELLS=1: ring the bells at the final choice (the true ending's last fight)
      if (window.__bells && document.querySelector('.tsb-talk')) { tsBoarSkip(); return 'other:skip dialogue'; }
      const bell = window.__bells && document.querySelector('#app .tsb-bells');
      if (bell) { bell.click(); return 'other:ring the bells'; }
      const all = btns(document.getElementById('app')).filter((b) => !NAVJUNK.test(oc(b)));
      const pref = all.filter((b) => /continue|march|begin|onward|next|accept|recruit|spare|claim|take|enter|road|→/i.test(txt(b)));
      const pool = pref.length ? pref : all;
      if (pool.length) { const b = rnd(pool); b.click(); return 'other:' + txt(b).slice(0, 24); }
      return 'stuck-other';
    },
  };
};

(async () => {
  const b = await chromium.launch(launchOpts());
  const results = [];
  for (const [co, cap, seed] of jobs) {
    const p = await b.newPage({ viewport: { width: +(process.env.VW || 1440), height: +(process.env.VH || 900) } });
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
    p.on('dialog', (d) => d.accept());
    await p.addInitScript(`(()=>{let a=${seed};Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};HTMLMediaElement.prototype.play=function(){return Promise.resolve()};window.__tsNoPrologue=true})()`);
    // PROFILE=1: count listeners, timers, observers, long tasks and draw times while the run plays
    if (process.env.PROFILE) await p.addInitScript(() => {
      const P = (window.__prof = { lis: {}, iv: 0, ivNow: 0, to: 0, raf: 0, mo: 0, long: [], samples: [], draws: [], anim: 0 });
      const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
      EventTarget.prototype.addEventListener = function (t, f, o) { P.lis[t] = (P.lis[t] || 0) + 1; return add.call(this, t, f, o); };
      EventTarget.prototype.removeEventListener = function (t, f, o) { P.lis[t] = (P.lis[t] || 0) - 1; return rem.call(this, t, f, o); };
      const si = window.setInterval, ci = window.clearInterval, live = new Set();
      window.setInterval = function (f, ms, ...a) { P.iv++; const id = si(f, ms, ...a); live.add(id); P.ivNow = live.size; (P.ivAt ||= []).push(String(new Error().stack).split("\n")[2]?.trim()); return id; };
      window.clearInterval = function (id) { live.delete(id); P.ivNow = live.size; return ci(id); };
      const st = window.setTimeout; window.setTimeout = function (...a) { P.to++; return st(...a); };
      const ra = window.requestAnimationFrame; window.requestAnimationFrame = function (f) { P.raf++; return ra(f); };
      const MO = window.MutationObserver; window.MutationObserver = class extends MO { constructor(cb) { P.mo++; (P.moAt ||= []).push(String(new Error().stack).split("\n")[2]?.trim()); super(cb); } };
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) P.long.push([Math.round(e.startTime), Math.round(e.duration), typeof screen !== "undefined" ? screen : ""]); }).observe({ type: "longtask", buffered: true }); } catch (e) {}
      st(function tick() {
        try {
          P.samples.push({ t: Math.round(performance.now() / 1000), nodes: document.getElementsByTagName("*").length, heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6), iv: P.ivNow, to: P.to, raf: P.raf, anim: document.getAnimations ? document.getAnimations().length : 0, wins: window.R?.wins, act: window.R?.act, screen: typeof screen !== "undefined" ? screen : "" });
        } catch (e) {}
        st(tick, 5000);
      }, 5000);
    });
    await p.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
    await p.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));
    await require('./coverage.js').start(p);
    await p.goto('file://' + require('path').resolve(file));
    await p.clock.runFor(1500);
    await p.evaluate(BOT); await p.evaluate(NAV);
    if (process.env.PROFILE) await p.evaluate(() => { const rb = window.renderBattle; window.renderBattle = renderBattle = function () { const t = performance.now(); try { return rb.apply(this, arguments); } finally { window.__prof.draws.push([Math.round(performance.now() - t), window.R?.wins || 0, document.getElementsByTagName('*').length]); } }; });
    await p.evaluate(() => { window.__tsEvCount = {}; for (const n of ['battle:start', 'battle:won', 'unit:deployed', 'unit:died', 'run:end', 'dialogue:closed']) TS_EVENTS.on(n, () => (window.__tsEvCount[n] = (window.__tsEvCount[n] || 0) + 1)); });
    await p.evaluate(([co, cap, guided, bells, elites, capstep, hap, toll, freedAll, morning, trinkets]) => {
      window.__guided = !!guided; O.turnAnimations = false; O.motion = true; window.__autoKeep = true;
      if (hap) { window.__tsHapForce = hap.split(','); window.__hapSeek = true; }
      M.unlocks = [3, 3, 3, 3];
      window.__end = null;
      const pf = finishRun; window.finishRun = finishRun = function () { window.__end = window.__end || { act: R.act, row: R.active?.row, at: R.active ? (R.active.monster ? 'lair' : R.active.dstop || R.active.type) + (R.active.encounter?.name ? ' ' + R.active.encounter.name : '') : '', hp: R.hp, won: !!arguments[0], args: [...arguments].map(String).slice(0, 2) }; return pf.apply(this, arguments); };
      window.__battles = []; window.__rescue = 0;
      const pv = victory; window.victory = victory = function () {
        try { window.__battles.push({ act: R.act + 1, row: R.active?.row, type: R.active?.monster ? 'lair' : R.active?.type, mod: R.active?.mod || '', trait: R.active?.trait || '', name: B?.name, turns: B?.turn, hpLoss: (__bot.__hp0 || 0) - B.hp, hpEnd: B.hp, rescues: B.__rescues || 0 }); } catch (e) {}
        return pv.apply(this, arguments);
      };
      const pce = checkEnd; window.checkEnd = checkEnd = function () {
        if (window.__guided && B && B.hp <= 0) { B.hp = Math.round(R.max * 0.6); B.__rescues = (B.__rescues || 0) + 1; window.__rescue++; __nav.note('  RESCUE in ' + B.name + ' (A' + (R.act + 1) + ' t' + B.turn + ')'); }
        return pce.apply(this, arguments);
      };
      if (bells) {
        // a profile that has everything the true ending needs (chapter 7 told, Isel reconciled,
        // Veska's Bell path, Sef's thread done) and three fallen captains to come back as ghosts
        window.__bells = true;
        M.unlocks = [3, 3, 3, 3];
        M.history = [{ company: 2, captain: 2, win: false, act: 3 }, { company: 1, captain: 0, win: false, act: 2 }, { company: 0, captain: 2, win: false, act: 1 }, { company: 0, captain: 0, win: true, act: 3, ending: 'sell' }, { company: 0, captain: 1, win: true, act: 3, ending: 'expose' }];
        save();
        TS_STORE.set('story', { _v: 2, seen: { prologue: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true }, visits: 9, talked: {}, found: { ch2: 1, ch3: 1, ch4: 1, ch5: 1, ch6: 1 }, el: { isel: { runs: 2, seen: [1, 2, 3], path: 'reconciled' }, veska: { runs: 2, seen: [1, 2, 3], path: 'bell' } }, cap: { '3:2': { step: 3, ending: 0 } }, links: {} });
      }
      // CAPSTEP=n: start with this captain's story at step n, and stop the run once it moves on
      if (capstep !== '') { window.__capStep = +capstep; TS_STORE.update('story', (s) => { s.seen = { ...(s.seen || {}), prologue: true }; s.cap ||= {}; s.cap[co + ':' + cap] = { step: +capstep }; }); }
      TS_EVENTS.on('act:intro', ({ act }) => __nav.note('ACT-INTRO ' + act + ' story ' + JSON.stringify(TS_STORE.get('story').cap || {})));
      // TOLL=n: play at that Toll (69-tolls)
      if (toll) TS_STORE.update('story', (s) => { s.tolls = { ...(s.tolls || { won: {}, heard: {} }), max: Math.max(+toll, s.tolls?.max || 0), pick: +toll }; });
      // FREED=all: every elite already freed (Act IV, the true ending); MORNING=1: after the Morning too
      window.__climb = freedAll;
      if (freedAll) TS_STORE.update('story', (s) => { s.seen = { ...(s.seen || {}), prologue: true }; s.freed = Object.fromEntries(Object.keys(window.tsKeepsakes || {}).map((c) => [c, 1])); if (morning) { s.morning = 1; s.loopBroken = 1; } });
      window.__tsBoarPass = true; newGame(); pickCompany(co); pickCaptain(cap); beginRun();
      // ELITES=id,id: start with these elite cards in the deck (to exercise the elite features)
      if (elites) R.deck.push(...elites.split(','));
      // TRINKETS=id,id: start with these trinkets
      if (trinkets) R.trinkets.push(...trinkets.split(','));
    }, [co, cap, !!process.env.GUIDED, !!process.env.BELLS, process.env.ELITES || '', process.env.CAPSTEP ?? '', process.env.HAP || '', process.env.TOLL || '', !!process.env.FREED, !!process.env.MORNING, process.env.TRINKETS || '']);
    await p.clock.runFor(2000);
    let steps = 0, battleStarted = false, battles = [], cur = null, last = '', same = 0;
    const t0 = Date.now();
    while (steps++ < 6000) {
      let r;
      try {
        r = await p.evaluate(() => {
          if (window.__end || R?.over) return 'END';
          if (window.__capStep != null && (TS_STORE.get('story').cap?.[R.company + ':' + R.captain]?.step || 0) > window.__capStep && !document.querySelector('.tsb-talk') && document.getElementById('modal')?.classList.contains('hidden')) return 'END';
          // dialogue: click through it like a player would (stories wait for it to close)
          const talk = document.querySelector('.tsb-talk'); if (talk) { talk.click(); return 'talk'; }
          const m = __nav.modal(); if (m) return m;
          if (typeof screen !== 'undefined' && screen === 'battle' && B && document.querySelector('section.battle')) {
            if (!__bot.stats || __bot.__bid !== B.name + R.active?.id) { __bot.reset(); __bot.__bid = B.name + R.active?.id; __bot.__hp0 = B.hp; }
            if (B.orricDeployQueue?.length) { const o = B.orricDeployQueue[0]; const i = B.allies.findIndex((u) => u.hp > 0 && u !== o && u.uid !== o?.uid && u.uid !== o); if (i >= 0) allyTarget(i); if (B?.orricDeployQueue?.length) B.orricDeployQueue.shift(); return 'B:orric'; }
            if (B.tsPicks?.length) {
              const opt = [...document.querySelectorAll('[onclick^="tsRitePick("]')].filter((b) => !/skip/.test(b.getAttribute('onclick')));
              const p = B.tsPicks[0];
              if (p.kind === 'fuse') enemyTarget(__bot.pickFoe(4));
              else if (p.kind === 'relic' && opt.length) opt[0].click();
              else tsRitePick('skip');
              if (B?.tsPicks?.[0] === p) B.tsPicks.shift();
              return 'B:pick';
            }
            if (B.turn > 40) { __nav.note('STALL ' + B.name + ' t' + B.turn + ' cmd' + B.enemy); (window.__stalls ||= []).push({ name: B.name, act: R.act + 1, trace: (__bot.stats.trace || []).slice(-4) }); if (window.__guided) { B.enemy = 0; B.foes.forEach((f) => (f.hp = 0)); } else B.hp = 0; checkEnd(); return 'B:stall'; }
            return 'B:' + __bot.step();
          }
          if (screen === 'map') return __nav.map();
          if (screen === 'reward') return __nav.reward();
          if (screen === 'stop') return __nav.stop();
          return __nav.other();
        });
      } catch (e) { errs.push('step ' + e.message.slice(0, 150)); r = 'err'; }
      // SHOTS=dir: a screenshot the first time each kind of screen shows up, named by what's on it
      if (process.env.SHOTS) {
        const sig = await p.evaluate(() => {
          const m = document.getElementById('modal'), mo = m && !m.classList.contains('hidden');
          const roots = ['tsbr-stage', 'tsba', 'tsmd', 'tscs', 'tsre', 'tssp', 'tsm-sign', 'tsdk', 'tsj', 'tsen', 'tstr', 'tsbn', 'tsef', 'tsrp', 'tsbw-cards', 'tspf', 'tsc-board', 'tsr-chronicles'];
          const has = roots.filter((c) => document.querySelector('.' + c));
          const kind = (typeof screen !== 'undefined' ? screen : '?') + (R?.active?.type ? '-' + R.active.type : '') + (mo ? '+modal:' + ((m.querySelector('small')?.textContent || m.querySelector('h2')?.textContent || '').trim().slice(0, 24)) : '');
          return { kind, has, talk: !!document.querySelector('.tsb-talk') };
        });
        const key = sig.kind.replace(/[^a-z0-9+:-]+/gi, '_') + '__' + (sig.has.join('.') || 'OLD');
        global.__shots ||= new Set();
        if (!sig.talk && !global.__shots.has(key) && global.__shots.size < 80) { global.__shots.add(key); await p.screenshot({ path: require('path').join(process.env.SHOTS, String(global.__shots.size).padStart(2, '0') + '_' + key.slice(0, 90) + '.jpg'), type: 'jpeg', quality: 55 }); }
      }
      // TRACE=file: the game state after every step, to compare two versions step by step
      if (process.env.TRACE) {
        const st = await p.evaluate((withLog) => {
          const u = (x) => [x.id, x.hp, x.maxHp ?? x.max, x.armor || 0, x.atk ?? x.attack, x.slot].join(':');
          return JSON.stringify([typeof screen !== 'undefined' ? screen : '', R && [R.act, R.row, R.hp, R.max, R.gold, R.deck.length, (R.trinkets || []).join(','), R.active?.id || ''],
            B && [B.turn, B.hp, B.energy, B.armor || 0, (B.hand || []).join(','), (B.allies || []).map(u).join('|'), (B.foes || []).map(u).join('|'), B.foe?.hp ?? B.enemy?.hp ?? '', withLog ? (B.log || []).slice(0, 14) : 0]]);
        }, !!process.env.TRACELOG);
        (global.__trace ||= []).push(r + ' ' + st);
      }
      if (r === 'END') break;
      if (r === last && /stuck|other|m:close/.test(r)) { if (++same > 30) { errs.push('stuck at ' + r); break; } } else same = 0;
      last = r; (global.__recent ||= []).push(r); if (global.__recent.length > 25) global.__recent.shift();
      await p.clock.runFor(r === 'B:end' ? 9000 : r.startsWith('B:') ? 700 : 1200);
      if (Date.now() - t0 > 14 * 60 * 1000) { errs.push('wallclock'); break; }
    }
    // the run got stuck: keep the screen it was stuck on
    if (steps >= 6000 && process.env.SHOTDIR) { await p.screenshot({ path: require('path').join(process.env.SHOTDIR, `stuck_${co}_${cap}_${seed}.png`) }); fs.writeFileSync(require('path').join(process.env.SHOTDIR, `stuck_${co}_${cap}_${seed}.html`), await p.evaluate(() => JSON.stringify([screen, R?.reward, R?.active, window.tsRewardStage]) + '\n' + document.getElementById('app').innerHTML)); }
    const ev = await p.evaluate(() => ({ errors: window.__tsEventErrors || [], counts: window.__tsEvCount || {}, prof: window.__prof && Object.assign({}, window.__prof, { timings: window.TS_RENDER?.battle?.timings?.().slice(0, 25), draws: window.__prof.draws }) }));
    for (const e of ev.errors) errs.push('event ' + e.event + ': ' + e.message);
    const fin = await p.evaluate(() => ({ hap: R && { list: R.tsHap, state: Object.fromEntries(Object.entries(R).filter(([k, v]) => /^ts(Anders|Crimson|Tigress|Helion|Shep|Msg|Grave|Gold)/.test(k) && v)) }, story: (({ crimsonMet, fever, tigress, gravedigger, shepherd, messenger, anders, helion }) => ({ crimsonMet, fever, tigress, gravedigger, shepherd, messenger, anders, helion }))(TS_STORE.get('story')), cap: TS_STORE.get('story').cap, fires: window.__fires || [], stalls: window.__stalls || [], battles: window.__battles, rescues: window.__rescue, end: window.__end, deckIds: R && R.deck.slice(), trinketIds: R && (R.trinkets || []).slice(), quests: TS_STORE.get('story').quests || {}, rites: Object.keys(TS_STORE.get('story').riteKnown || {}).length, toll: R && R.toll, act4: R && !!R.tsAct4, R: R && { act: R.act, hp: R.hp, max: R.max, gold: R.gold, deck: R.deck.length, wins: R.wins, trinkets: (R.trinkets || []).length, over: R.over }, log: __nav.log, dbg: { screen: typeof screen !== 'undefined' ? screen : null, B: B && { turn: B.turn, hp: B.hp, enemy: B.enemy, foes: B.foes.map((f) => f.id + ':' + f.hp), allies: B.allies.map((u) => u.id + ':' + u.hp + (u.ready ? 'R' : '')), hand: B.hand, energy: B.energy, name: B.name, keep: B.tsKeepMode }, modal: !document.getElementById('modal').classList.contains('hidden') && document.getElementById('modal').innerText.slice(0, 200), app: document.getElementById('app').innerText.slice(0, 300) }, hist: M.history?.[0] && { result: M.history[0].result, act: M.history[0].act, rec: M.history[0].rec && { where: M.history[0].rec.where, deck: M.history[0].rec.deck?.length, bosses: M.history[0].rec.bosses, minutes: M.history[0].rec.minutes } } }));
    results.push({ co, cap, seed, steps, fin, errs, prof: ev.prof, recent: global.__recent }); global.__recent = [];
    await require('./coverage.js').stop(p);
    process.stdout.write(`${co}/${cap} s${seed} cap ${JSON.stringify(fin.cap?.[co + ":" + cap] || null)}: ${JSON.stringify(fin.end)} wins ${fin.R?.wins} deck ${fin.R?.deck} steps ${steps} errs ${errs.length} events ${JSON.stringify(ev.counts)}\n`);
    await p.close();
    if (out) fs.writeFileSync(out, JSON.stringify(results, null, 1));
  }
  if (out) fs.writeFileSync(out, JSON.stringify(results, null, 1));
  if (process.env.TRACE) fs.writeFileSync(process.env.TRACE, (global.__trace || []).join('\n'));
  process.exitCode = results.some((r) => r.errs && r.errs.length) ? 1 : 0;
  await b.close();
})();
