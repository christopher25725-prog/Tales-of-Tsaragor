/* Tales of Tsaragor — js/game/13-records.js
   Chronicles of the Fallen, records and achievements.
   Part 13 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 20761–21160 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-records-v2 — richer Chronicles of the Fallen, a fuller profile and
   an achievements page
   ════════════════════════════════════════════════════════════════════
   Lifetime records live in localStorage "tsaragor_records_v2", apart from
   run saves. Developer Mode does not count (window.__recordsForce = true
   overrides that for testing). Each finished run also stores a detailed
   record on its Chronicles entry (M.history[i].rec). */
(function () {
  "use strict";
  const testing = () => !window.__recordsForce && (document.body.classList.contains("ts-dev-active") || !!window.tsDevActive || !!window.tsDeveloperMode);
  const blank = () => ({
    battles: 0, battlesLost: 0, bosses: {}, monsters: {}, elites: { recruit: {}, spare: {}, kill: {} }, upgrades: {}, gold: 0,
    contracts: 0, pages: 0, captains: {}, killers: {}, bestAct: 0, flawless: 0, fastest: 0, endings: {}, ach: {}, trophies: 0,
    maxGold: 0, maxTrinkets: 0, fullFormation: 0, fullHand: 0, lastBreath: 0, cardsAtWin: [],
  });
  let S = Object.assign(blank(), TS_STORE.get("records"));
  const store = () => TS_STORE.set("records", S);
  const oldStats = () => TS_STORE.get("profile");
  window.tsRecords = () => S;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const capName = (co, cap) => CO[co]?.caps?.[cap]?.[0] || "A captain";
  // achievement titles per boss; names come from the boss registry
  const BOSS_TITLES = {
    castellan: "Gatebreaker", matriarch: "The Maw Silenced", abbess: "Ash Settles", collector: "Debts Cleared", marshal: "The Standard Broken",
    pitchmaster: "Pitch Extinguished", saint: "The Bells Fall Silent", warden: "Relics Shattered", abbot: "The Vow Broken",
  };
  const BOSSES = Object.fromEntries(TS_BOSSES.ids().map((id) => [id, TS_BOSSES.name(id)]));
  const bossName = (id) => TS_BOSSES.name(id) || id;
  // the four hunt monsters of the "Monster Hunter" achievements (Skrall is a story hunt, not one of them)
  const MONSTERS = Object.fromEntries(["wyrm", "hound", "golem", "belleater"].map((id) => [id, window.tsMonsters?.[id]?.name || id]));
  const monsterName = (id) => window.tsMonsters?.[id]?.name || MONSTERS[id] || id;
  const count = (o) => Object.keys(o || {}).length;
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);

  /* ── achievements ─────────────────────────────────────────────────
     [id, category, name, text, test(S, old, ctx), symbol, progress?] */
  const ACH = [
    ["first", "Campaign", "First Contract", "Begin your first run.", (s, o) => (o.runs || 0) >= 1, "⚑"],
    ["act2", "Campaign", "Into the Ash", "Reach Act II.", (s) => s.bestAct >= 2, "◈"],
    ["act3", "Campaign", "Beneath the Bells", "Reach Act III.", (s) => s.bestAct >= 3, "◈"],
    ["victory", "Campaign", "The Road Endures", "Win a campaign.", (s, o) => (o.wins || 0) >= 1, "♛"],
    ["champion", "Campaign", "Conqueror of Tsaragor", "Win 5 campaigns.", (s, o) => (o.wins || 0) >= 5, "♜", (s, o) => [o.wins || 0, 5]],
    ["banners", "Campaign", "Every Banner", "Win a campaign with each of the four companies.", (s) => [0, 1, 2, 3].every((c) => Object.keys(s.captains).some((k) => k.startsWith(c + ":") && s.captains[k].wins)), "❖", (s) => [[0, 1, 2, 3].filter((c) => Object.keys(s.captains).some((k) => k.startsWith(c + ":") && s.captains[k].wins)).length, 4]],
    ["twelve", "Campaign", "Twelve Captains", "Win a campaign with all twelve captains.", (s) => Object.values(s.captains).filter((c) => c.wins).length >= 12, "♔", (s) => [Object.values(s.captains).filter((c) => c.wins).length, 12]],
    ["expose", "Campaign", "The Truth Told", "End a campaign by exposing the contract.", (s) => s.endings.expose > 0, "✒"],
    ["sell", "Campaign", "Silence Bought", "End a campaign by selling your silence.", (s) => s.endings.sell > 0, "⛁"],
    ["light", "Campaign", "Travel Light", "Win a campaign with 15 or fewer cards.", (s) => s.cardsAtWin.some((n) => n <= 15), "✧"],
    ["baggage", "Campaign", "The Baggage Train", "Win a campaign with 35 or more cards.", (s) => s.cardsAtWin.some((n) => n >= 35), "✥"],
    ["seasoned", "Campaign", "Seasoned Commander", "Finish 5 runs.", (s, o) => (o.completed || 0) >= 5, "⚔", (s, o) => [o.completed || 0, 5]],
    ["roadworn", "Campaign", "Road-Worn", "Finish 20 runs.", (s, o) => (o.completed || 0) >= 20, "✦", (s, o) => [o.completed || 0, 20]],
    ["battles25", "Battle", "Battle-Hardened", "Win 25 battles.", (s) => s.battles >= 25, "⚒", (s) => [s.battles, 25]],
    ["battles100", "Battle", "A Hundred Fields", "Win 100 battles.", (s) => s.battles >= 100, "⚒", (s) => [s.battles, 100]],
    ["flawless", "Battle", "Not a Scratch", "Win a battle without your captain taking damage.", (s) => s.flawless > 0, "⛨"],
    ["blitz", "Battle", "Swift Steel", "Win a battle by your third turn.", (s) => s.fastest > 0 && s.fastest <= 3, "➶"],
    ["breath", "Battle", "Last Breath", "Win a battle with 5 or less health left.", (s) => s.lastBreath > 0, "♥"],
    ["formation", "Battle", "Full Formation", "Have six units on the field at once.", (s) => s.fullFormation > 0, "▦"],
    ["hand", "Battle", "Overflowing Hand", "Hold seven cards at once.", (s) => s.fullHand > 0, "✋"],
    ["cards100", "Battle", "A Hand Well Played", "Play 100 cards.", (s, o) => (o.cardsPlayed || 0) >= 100, "✧", (s, o) => [o.cardsPlayed || 0, 100]],
    ["cards1000", "Battle", "Master Tactician", "Play 1000 cards.", (s, o) => (o.cardsPlayed || 0) >= 1000, "✥", (s, o) => [o.cardsPlayed || 0, 1000]],
    ...Object.keys(BOSSES).map((id) => [
      "boss_" + id, "Bosses", BOSS_TITLES[id] || bossName(id),
      "Defeat " + bossName(id) + ".", (s) => (s.bosses[id] || 0) > 0, "♜",
    ]),
    ["allbosses", "Bosses", "Kingslayer", "Defeat all " + Object.keys(BOSSES).length + " bosses.", (s) => Object.keys(BOSSES).every((id) => s.bosses[id]), "♚", (s) => [Object.keys(BOSSES).filter((id) => s.bosses[id]).length, Object.keys(BOSSES).length]],
    ["trophy", "Bosses", "Trophy Hunter", "Claim a boss trophy.", (s) => s.trophies > 0, "⚜"],
    ["recruit1", "Elites", "Hired Blade", "Recruit an elite.", (s) => count(s.elites.recruit) >= 1, "✠"],
    ["recruit10", "Elites", "A Company of Legends", "Recruit 10 different elites.", (s) => count(s.elites.recruit) >= 10, "✠", (s) => [count(s.elites.recruit), 10]],
    ["spare", "Elites", "Mercy on the Road", "Spare an elite.", (s) => count(s.elites.spare) >= 1, "☩"],
    ["kill", "Elites", "Heirloom Taker", "Kill an elite and claim their heirloom.", (s) => count(s.elites.kill) >= 1, "☠"],
    ["kill10", "Elites", "Collector of Heirlooms", "Claim 10 different heirlooms.", (s) => count(s.elites.kill) >= 10, "☠", (s) => [count(s.elites.kill), 10]],
    ["upgrade1", "Elites", "A New Path", "Take an elite upgrade.", (s) => count(s.upgrades) >= 1, "⇮"],
    ["upgrade15", "Elites", "Many Roads", "Take 15 different elite upgrades.", (s) => count(s.upgrades) >= 15, "⇮", (s) => [count(s.upgrades), 15]],
    ...Object.entries(MONSTERS).map(([id, nm]) => ["mon_" + id, "Monsters", "Slayer of " + nm.replace(/^The /, ""), "Slay " + nm + ".", (s) => (s.monsters[id] || 0) > 0, "🜏"]),
    ["allmonsters", "Monsters", "Monster Hunter", "Slay all four monsters.", (s) => Object.keys(MONSTERS).every((id) => s.monsters[id]), "🜏", (s) => [Object.keys(MONSTERS).filter((id) => s.monsters[id]).length, 4]],
    ["contract", "Contracts", "A Job Well Done", "Complete a contract.", (s) => s.contracts >= 1, "✎"],
    ["contract10", "Contracts", "Reliable Company", "Complete 10 contracts.", (s) => s.contracts >= 10, "✎", (s) => [s.contracts, 10]],
    ["pages", "Contracts", "The Missing Pages", "Complete the Sealed Account Book across all three acts.", (s) => s.pages > 0, "📜"],
    ["rich", "Collection", "Heavy Purse", "Carry 500 gold at once.", (s) => s.maxGold >= 500, "⛁", (s) => [Math.min(s.maxGold, 500), 500]],
    ["trinkets8", "Collection", "Magpie", "Own 8 trinkets in one run.", (s) => s.maxTrinkets >= 8, "◇", (s) => [Math.min(s.maxTrinkets, 8), 8]],
    ["codex", "Collection", "Well-Read", "Discover 100 cards in the Codex.", () => (M.seen || []).length >= 100, "❦", () => [Math.min((M.seen || []).length, 100), 100]],
    ["gold1000", "Collection", "War Chest", "Earn 1000 gold over all runs.", (s) => s.gold >= 1000, "⛁", (s) => [Math.min(s.gold, 1000), 1000]],
  ];
  window.tsAchievements = ACH;
  const queue = [];
  function checkAch() {
    if (testing()) return;
    const o = oldStats();
    for (const a of ACH) {
      if (S.ach[a[0]]) continue;
      let ok = false;
      try {
        ok = !!a[4](S, o);
      } catch (e) {}
      if (ok) {
        S.ach[a[0]] = Date.now();
        queue.push(a);
      }
    }
    store();
    showUnlock();
  }
  window.tsCheckAchievements = checkAch;
  let showing = false;
  function showUnlock() {
    if (showing || !queue.length) return;
    showing = true;
    const a = queue.shift();
    const el = document.createElement("div");
    el.className = "tsr-ach-toast";
    el.innerHTML = `<span>${a[5]}</span><div><small>ACHIEVEMENT UNLOCKED</small><b>${esc(a[2])}</b><p>${esc(a[3])}</p></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("out"), 3600);
    setTimeout(() => {
      el.remove();
      showing = false;
      showUnlock();
    }, 4200);
  }

  /* ── tracking ────────────────────────────────────────────────────── */
  const runRec = () => (R.tsRec ??= { started: Date.now(), gold: 0, played: 0, bosses: [], monsters: [], fates: {}, upgrades: [] });
  TS_EVENTS.on("battle:won", (e) => {
    if (!R) return;
    const info = { type: e.kind, boss: e.recordBoss, monster: e.recordMonster, turn: e.turn, hpStart: e.hpStart, hp: e.hp, minHp: e.minHp };
    const rec = runRec();
    if (!testing()) {
      S.battles++;
      if (R.gold > e.goldBefore) {
        S.gold += R.gold - e.goldBefore;
        rec.gold += R.gold - e.goldBefore;
      }
      if (info.minHp >= info.hpStart) S.flawless++;
      if (!S.fastest || info.turn < S.fastest) S.fastest = info.turn;
      if (info.hp <= 5) S.lastBreath++;
      if (info.type === "boss" && info.boss) {
        S.bosses[info.boss] = (S.bosses[info.boss] || 0) + 1;
        rec.bosses.push(info.boss);
      }
      if (info.monster) {
        S.monsters[info.monster] = (S.monsters[info.monster] || 0) + 1;
        rec.monsters.push(info.monster);
      }
      S.bestAct = Math.max(S.bestAct, R.act + 1);
      checkAch();
    } else {
      if (info.type === "boss" && info.boss) rec.bosses.push(info.boss);
      if (info.monster) rec.monsters.push(info.monster);
    }
  });
  const priorFate = window.tsChooseEliteFate;
  if (priorFate)
    window.tsChooseEliteFate = function (choice) {
      const before = { ...(R?.tsEliteFates || {}) };
      const r = priorFate.apply(this, arguments);
      for (const [id, f] of Object.entries(R?.tsEliteFates || {})) {
        if (before[id]) continue;
        runRec().fates[id] = f;
        if (!testing() && S.elites[f]) {
          S.elites[f][id] = (S.elites[f][id] || 0) + 1;
          checkAch();
        }
      }
      return r;
    };
  const priorPay = pay;
  pay = function (i) {
    const id = B?.hand?.[i];
    const r = priorPay.apply(this, arguments);
    if (id && R) runRec().played++;
    return r;
  };
  TS_EVENTS.on("battle:rendered", () => {
    if (!B || testing()) return;
    if (B.allies.filter((u) => u.hp > 0).length >= 6 && !S.fullFormation) {
      S.fullFormation = 1;
      checkAch();
    }
    if (B.hand.length >= 7 && !S.fullHand) {
      S.fullHand = 1;
      checkAch();
    }
  });
  const priorChooseT = chooseTrinket;
  chooseTrinket = function (id) {
    const r = priorChooseT.apply(this, arguments);
    if (id && R?.trinkets?.includes(id) && T[id]?.boss && !testing()) {
      S.trophies++;
      checkAch();
    }
    return r;
  };
  window.chooseTrinket = chooseTrinket;
  // on every map: upgrades, contracts, purse and trinkets
  TS_EVENTS.on("map:shown", () => {
    if (R && !B) {
      const rec = runRec();
      for (const id of R.deck) {
        const m = /^trained:([^:]+):([^:]+)$/.exec(id);
        if (!m || !window.tsEliteV2?.[m[1]] && m[1] !== "mara_vesk") continue;
        if (!rec.upgrades.includes(id)) {
          rec.upgrades.push(id);
          if (!testing()) S.upgrades[id] = (S.upgrades[id] || 0) + 1;
        }
      }
      const c = R.tsContract;
      if (c && c.done && !c.tsCounted) {
        c.tsCounted = true;
        rec.contracts = (rec.contracts || 0) + 1;
        if (!testing()) S.contracts++;
      }
      if (R.trinkets?.includes("ts_missing_pages") && !rec.pages) {
        rec.pages = 1;
        if (!testing()) S.pages++;
      }
      if (!testing()) {
        S.maxGold = Math.max(S.maxGold, R.gold);
        S.maxTrinkets = Math.max(S.maxTrinkets, (R.trinkets || []).length);
        S.bestAct = Math.max(S.bestAct, R.act + 1);
        checkAch();
      }
    }
  });
  // the end of a run: write a full record onto the Chronicles entry
  let pendingRec = null;
  TS_EVENTS.on("run:ending", ({ win, ending }) => {
    let rec = null;
    if (R && !R.over) {
      const t = runRec();
      const a = R.active || {};
      rec = {
        captainName: capName(R.company, R.captain),
        deck: R.deck.slice(),
        trinkets: (R.trinkets || []).slice(),
        gold: R.gold,
        hp: B ? Math.max(0, B.hp) : R.hp,
        max: R.max,
        goldEarned: t.gold,
        played: t.played,
        bosses: t.bosses.slice(),
        monsters: t.monsters.slice(),
        fates: { ...(R.tsEliteFates || t.fates || {}) },
        upgrades: R.deck.filter((id) => /^trained:/.test(id) && (window.tsEliteV2?.[id.split(":")[1]] || id.split(":")[1] === "mara_vesk")),
        contracts: t.contracts || 0,
        veterans: window.tsVeteransOfRun?.() || [],
        minutes: Math.round((Date.now() - (t.started || Date.now())) / 60000),
        where: win
          ? null
          : B
            ? { enemy: B.name, turn: B.turn, type: a.type, boss: B.encounter?.tsBossId || a.tsBossId, monster: B.tsMonster?.id, stop: (a.row ?? R.row) + 1, act: R.act + 1 }
            : { abandoned: true, act: R.act + 1, stop: (R.row ?? 0) + 1 },
      };
    }
    pendingRec = rec;
  });
  TS_EVENTS.on("run:end", ({ win, ending, wasOver }) => {
    const rec = pendingRec;
    pendingRec = null;
    if (rec && M.history?.[0] && !wasOver) {
      M.history[0].rec = rec;
      try {
        save();
      } catch (e) {}
      if (!testing()) {
        const key = M.history[0].company + ":" + M.history[0].captain;
        const c = (S.captains[key] ??= { runs: 0, wins: 0, bestAct: 0 });
        c.runs++;
        if (win) c.wins++;
        c.bestAct = Math.max(c.bestAct, M.history[0].act);
        if (win) S.cardsAtWin.push(rec.deck.length);
        if (ending) S.endings[ending] = (S.endings[ending] || 0) + 1;
        if (rec.where?.enemy) S.killers[rec.where.enemy] = (S.killers[rec.where.enemy] || 0) + 1;
        S.bestAct = Math.max(S.bestAct, M.history[0].act);
        checkAch();
      }
    }
  });
  TS_EVENTS.on("run:start", () => {
    if (R && !R.over) R.tsRec = { started: Date.now(), gold: 0, played: 0, bosses: [], monsters: [], fates: {}, upgrades: [] };
    setTimeout(checkAch, 200);
  });

  /* ── Chronicles of the Fallen ────────────────────────────────────── */
  const thumb = (id) => {
    const src = CARD_ART[id] || (typeof EMBEDDED_ASSETS !== "undefined" && C[id] && EMBEDDED_ASSETS[C[id].img]) || "";
    return src ? `<img src="${src}" alt="" loading="lazy">` : "";
  };
  function deckList(deck) {
    const counts = {};
    for (const id of deck) counts[id] = (counts[id] || 0) + 1;
    return Object.entries(counts)
      .filter(([id]) => C[id])
      .sort((a, b) => (C[b[0]].rarity === "legendary") - (C[a[0]].rarity === "legendary") || (C[a[0]].cost || 0) - (C[b[0]].cost || 0))
      .map(([id, n]) => `<span class="tsr-chip-card r-${C[id].rarity || "common"}">${thumb(id)}<em>${C[id].cost ?? ""}</em><b>${esc(C[id].name)}</b>${n > 1 ? `<i>×${n}</i>` : ""}</span>`)
      .join("");
  }
  const date = (t) => (t ? new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
  function whereText(r) {
    const w = r.rec?.where;
    if (r.win && window.tsEndingSummary?.[r.ending]) return window.tsEndingSummary[r.ending];
    if (r.win) return r.ending === "expose" ? "Completed the contract and exposed the evidence." : r.ending === "sell" ? "Completed the contract and sold their silence." : r.ending === "helion" ? "Took Helion's bargain. Serves Draghul now." : r.ending === "bells" ? "Rang the abbey's bells. Still ringing." : "Completed the contract.";
    if (!w) return "Fell in Act " + r.act + ".";
    if (w.abandoned) return "Abandoned the contract in Act " + w.act + ".";
    const what = w.boss ? "the act boss, " + bossName(w.boss) : w.monster ? "the monster hunt, " + (window.tsMonsters?.[w.monster] ? monsterName(w.monster) : w.enemy) : w.type === "elite" ? "an elite fight against " + w.enemy : w.enemy;
    return `Fell to ${esc(what)} on turn ${w.turn} · Act ${w.act}, stop ${w.stop}.`;
  }
  history = function () {
    const list = Array.isArray(M.history) ? M.history : [];
    const wins = list.filter((r) => r.win).length;
    const items = list
      .map((r, i) => {
        const rec = r.rec;
        const cap = rec?.captainName || capName(r.company, r.captain);
        const fates = rec ? Object.entries(rec.fates || {}) : [];
        const fateLine = fates.length
          ? fates.map(([id, f]) => `${esc((window.tsEliteRoster || []).find((e) => e.id === id)?.short || id)} <small>${f === "recruit" ? "recruited" : f === "spare" ? "spared" : f === "kill" ? "killed" : f}</small>`).join(" · ")
          : "";
        const details = rec
          ? `<details${i === 0 ? " open" : ""}><summary>The company's last muster · ${rec.deck.length} cards</summary><div class="tsr-deck">${deckList(rec.deck)}</div>${
              rec.trinkets.length ? `<h4>Trinkets</h4><p class="tsr-trinkets">${rec.trinkets.filter((id) => T[id]).map((id) => esc(T[id].name)).join(" · ")}</p>` : ""
            }${rec.upgrades.length ? `<h4>Elite upgrades</h4><p>${rec.upgrades.map((id) => esc(C[id]?.name || id)).join(" · ")}</p>` : ""}${fateLine ? `<h4>Elites met</h4><p>${fateLine}</p>` : ""}${
              rec.veterans?.length ? `<h4>Veterans</h4><p>${rec.veterans.map((v) => esc(v.name + ", " + v.card) + (v.vet ? " ✦" : "") + (v.scar ? " · " + esc(v.scar) : "") + (v.falls ? " · fell " + v.falls + (v.falls === 1 ? " time" : " times") : "")).join("<br>")}</p>` : ""
            }${
              rec.bosses.length || rec.monsters.length ? `<h4>Defeated</h4><p>${[...rec.bosses.map(bossName), ...rec.monsters.map(monsterName)].map(esc).join(" · ")}</p>` : ""
            }</details>`
          : `<p class="muted">Recorded before detailed chronicles were kept.</p>`;
        return `<article class="tsr-chron ${r.win ? "win" : "loss"}"><header>${CO[r.company] && window.tsCompanyHeraldry?.[r.company] ? `<img class="tsr-herald" src="${window.tsCompanyHeraldry[r.company]}" alt="">` : ""}<div><small>${r.win ? "VICTORY" : "DEFEAT"} · ACT ${r.act} · ${date(r.date)}</small><h3>${esc(cap)} <span>· ${esc(CO[r.company]?.name || "")}</span></h3><p class="tsr-where">${whereText(r)}</p></div></header><div class="tsr-stats"><span><b>${r.wins}</b> battles won</span>${rec ? `<span><b>${rec.goldEarned}</b> gold earned</span><span><b>${rec.played}</b> cards played</span><span><b>${rec.trinkets.length}</b> trinkets</span><span><b>${rec.hp}/${rec.max}</b> health at the end</span>${rec.minutes ? `<span><b>${rec.minutes}</b> min</span>` : ""}` : ""}</div>${details}</article>`;
      })
      .join("");
    modal(
      `<small>${window.tsChapterUnlocked?.(7, true) ? "THE ABBEY'S RECEIPTS" : "THE MERCENARY'S RECORD"}</small><h2>Chronicles of the Fallen</h2>${window.tsChapterUnlocked?.(7, true) ? `<p class="tsr-sub"><i>Every company here was paid for. Read the dates as delivery dates.</i></p>` : ""}<p class="tsr-sub">${list.length} expedition${list.length === 1 ? "" : "s"} recorded · ${wins} victor${wins === 1 ? "y" : "ies"} · the last 30 are kept.</p>${items || "<p>Your completed expeditions will appear here.</p>"}`,
      true,
    );
    document.querySelector("#modal .dialog")?.classList.add("tsr-chronicles");
  };

  /* ── Profile with a Record and an Achievements page ──────────────── */
  let tab = "record";
  window.tsProfileTab = (t) => {
    tab = t;
    window.tsProfile();
  };
  window.tsProfile = function () {
    screen = "profile";
    closeModal();
    header();
    const o = oldStats();
    const hist = Array.isArray(M.history) ? M.history : [];
    const runs = Math.max(o.runs || 0, hist.length);
    const wins = Math.max(o.wins || 0, hist.filter((h) => h.win).length);
    const unlocked = ACH.filter((a) => S.ach[a[0]]).length;
    const tabs = `<div class="tsr-tabs"><button class="${tab === "record" ? "on" : ""}" onclick="tsProfileTab('record')">The Record</button><button class="${tab === "ach" ? "on" : ""}" onclick="tsProfileTab('ach')">Achievements <small>${unlocked}/${ACH.length}</small></button></div>`;
    let body = "";
    if (tab === "record") {
      const tiles = [
        ["Runs started", runs], ["Campaigns won", wins], ["Battles won", Math.max(S.battles, o.battles || 0)], ["Cards played", o.cardsPlayed || 0],
        ["Bosses defeated", sum(S.bosses)], ["Monsters slain", sum(S.monsters)], ["Elites recruited", sum(S.elites.recruit)], ["Gold earned", S.gold],
        ["Contracts done", S.contracts], ["Elite upgrades", sum(S.upgrades)], ["Furthest act", S.bestAct ? "Act " + ["I", "II", "III"][Math.min(2, S.bestAct - 1)] : "—"], ["Fastest win", S.fastest ? "Turn " + S.fastest : "—"],
      ].map(([k, v]) => `<div class="ts-profile-stat"><small>${k.toUpperCase()}</small><strong>${v}</strong></div>`).join("");
      const caps = [];
      for (let co = 0; co < 4; co++)
        for (let cap = 0; cap < 3; cap++) {
          const c = S.captains[co + ":" + cap] || {};
          const started = o.captains?.[co + ":" + cap] || 0;
          caps.push(`<tr class="${started || c.runs ? "" : "muted"}"><td>${esc(capName(co, cap))}<small>${esc(CO[co].name)}</small></td><td>${Math.max(started, c.runs || 0)}</td><td>${c.wins || 0}</td><td>${c.bestAct ? "Act " + ["I", "II", "III"][Math.min(2, c.bestAct - 1)] : "—"}</td></tr>`);
        }
      const killers = Object.entries(S.killers).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const bosses = Object.keys(BOSSES).map((id) => `<li class="${S.bosses[id] ? "" : "muted"}"><span>${esc(bossName(id))}</span><b>${S.bosses[id] || 0}</b></li>`).join("");
      const fav = Object.entries(o.cards || {}).filter(([id]) => C[id]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const companyCounts = CO.map((c, i) => Math.max(o.companies?.[i] || 0, hist.filter((h) => h.company === i).length));
      const top = Math.max(1, ...companyCounts);
      const bars = CO.map((c, i) => `<div class="ts-profile-bar-row"><span>${esc(c.name)}</span><div class="ts-profile-bar"><span style="width:${Math.round((companyCounts[i] / top) * 100)}%"></span></div><b>${companyCounts[i]}</b></div>`).join("");
      body = `<div class="ts-profile-stats tsr-tiles">${tiles}</div><div class="ts-profile-grid"><div class="ts-profile-panel"><h2>Captains</h2><table class="tsr-table"><thead><tr><th>Captain</th><th>Runs</th><th>Wins</th><th>Best</th></tr></thead><tbody>${caps.join("")}</tbody></table></div><div class="ts-profile-panel"><h2>Company allegiance</h2>${bars}<h2 style="margin-top:20px">Favourite cards</h2>${
        fav.length ? `<ol class="tsr-fav">${fav.map(([id, n]) => `<li>${thumb(id)}<span>${esc(C[id].name)}</span><b>${n}</b></li>`).join("")}</ol>` : '<p class="muted">Play cards in battle to fill this in.</p>'
      }</div><div class="ts-profile-panel"><h2>Bosses</h2><ul class="tsr-list">${bosses}</ul></div><div class="ts-profile-panel"><h2>Nemeses</h2>${
        killers.length ? `<ul class="tsr-list">${killers.map(([n, c]) => `<li><span>${esc(n)}</span><b>${c} run${c > 1 ? "s" : ""}</b></li>`).join("")}</ul>` : '<p class="muted">No one has ended one of your runs yet — that is being tracked from now on.</p>'
      }<h2 style="margin-top:20px">Elites</h2><ul class="tsr-list"><li><span>Recruited</span><b>${sum(S.elites.recruit)}</b></li><li><span>Spared</span><b>${sum(S.elites.spare)}</b></li><li><span>Killed</span><b>${sum(S.elites.kill)}</b></li></ul></div></div><p class="muted">Detailed records are kept from this update on. Developer Mode does not count.</p>`;
    } else {
      const cats = [...new Set(ACH.map((a) => a[1]))];
      body = cats
        .map((cat) => {
          const list = ACH.filter((a) => a[1] === cat);
          const got = list.filter((a) => S.ach[a[0]]).length;
          return `<div class="ts-profile-panel tsr-ach-cat"><div class="ts-profile-top"><h2>${cat}</h2><small>${got} / ${list.length}</small></div><div class="ts-profile-achievements">${list
            .map((a) => {
              const on = !!S.ach[a[0]];
              let pr = "";
              if (!on && a[6]) {
                try {
                  const [n, m] = a[6](S, o);
                  pr = `<div class="tsr-prog"><span style="width:${Math.min(100, Math.round((n / m) * 100))}%"></span></div><em>${n} / ${m}</em>`;
                } catch (e) {}
              }
              return `<div class="ts-profile-achievement ${on ? "" : "locked"}"><span class="symbol">${on ? a[5] : "◇"}</span><div><b>${esc(a[2])}</b><p>${esc(a[3])}</p>${pr}<small>${on ? "UNLOCKED · " + date(S.ach[a[0]]) : "LOCKED"}</small></div></div>`;
            })
            .join("")}</div></div>`;
        })
        .join("");
    }
    $("#app").innerHTML = `<section class="ts-profile tsr-profile"><div class="ts-profile-top"><div><small>THE MERCENARY'S RECORD</small><h1>Player Profile</h1><p class="lead">Your history across the roads of Tsaragor.</p></div><button onclick="menu()">← Main Menu</button></div>${tabs}${body}</section>`;
  };
  // past achievements from the old profile count
  setTimeout(checkAch, 1500);
})();
/* ── end ts-records-v2 ── */
