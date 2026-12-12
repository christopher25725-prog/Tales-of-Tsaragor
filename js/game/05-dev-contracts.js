/* Tales of Tsaragor — js/game/05-dev-contracts.js
   Developer mode, the contract system, codex repairs, deathrattle and the company gallery.
   Part 5 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 9306–10538 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-developer-mode-v1
   ════════════════════════════════════════════════════════════════════ */
/* Isolated developer sandbox: ordinary saves are never overwritten by previews. */
(function () {
  "use strict";
  let dev = false,
    savedRun = null,
    savedBattle = null,
    savedScreen = null;
  const originalSave = save,
    originalMenu = menu;
  function safe(v) {
    return v == null ? v : JSON.parse(JSON.stringify(v));
  }
  function esc(v) {
    return String(v).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  }
  function updateBar() {
    let bar = document.getElementById("ts-dev-toolbar");
    if (!dev) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ts-dev-toolbar";
      document.body.appendChild(bar);
    }
    bar.innerHTML =
      '<span>⚙ DEV SANDBOX · Not saved</span><button onclick="tsDevHub()">Dev Hub</button><button onclick="tsDevAct(0)">Act I</button><button onclick="tsDevAct(1)">Act II</button><button onclick="tsDevAct(2)">Act III</button><button onclick="tsDevExit()">Exit Dev</button>';
  }
  menu = function () {
    originalMenu();
    let b = document.querySelector(".main-menu .menu-buttons");
    updateBar();
  };
  save = function () {
    if (dev) return;
    return originalSave();
  };
  function ensure() {
    if (dev) return;
    dev = true;
    savedRun = safe(R);
    savedBattle = safe(B);
    savedScreen = screen;
    choice.company = R?.company ?? choice.company;
    choice.captain = R?.captain ?? 0;
    initRun(choice.company, choice.captain, 0);
  }
  function initRun(company, captain, act) {
    company = Math.max(0, Math.min(3, Number(company) || 0));
    captain = Math.max(0, Math.min(2, Number(captain) || 0));
    choice.company = company;
    choice.captain = captain;
    R = {
      v: 2,
      company,
      captain,
      hp: 100,
      max: 100,
      gold: 500,
      deck: startingDeck(company, captain),
      act,
      row: -1,
      lane: 1,
      route: makeRoute(act),
      active: null,
      reward: null,
      over: false,
      wins: 0,
      journal: ["Developer sandbox — no progress is saved."],
      started: Date.now(),
      trinkets: [],
    };
    B = null;
    attack = null;
    targeting = null;
    closeModal();
    updateBar();
  }
  window.tsDevOpenLibrary = function () {
    ensure();
    document.body.classList.add("ts-dev-active");
    window.tsDevFullLibrary = true;
    codex("cards");
  };
  window.tsDevHub = function () {
    ensure();
    document.body.classList.add("ts-dev-active");
    screen = "dev";
    B = null;
    R.active = null;
    R.reward = null;
    header();
    document.body.classList.remove("menu-open");
    updateBar();
    const act = R.act;
    const entries = window.TS_DEV_ENCOUNTER_BOOK?.[act] || [];
    const named = window.TS_DEV_NAMED_STORY?.[R.company] || null;
    document.querySelector("#app").innerHTML =
      `<section class="ts-dev-hub"><small>TESTING ONLY · DOES NOT CHANGE YOUR REAL SAVE</small><h1>Developer Mode</h1><button class="primary" onclick="tsDevOpenLibrary()">Open Full Card Library</button><p>Jump to an act, open any story encounter, or test a battle, elite, boss, Inn or Traveling Merchant. Choices and rewards affect only this temporary sandbox.</p>
 <div class="ts-dev-grid"><div class="ts-dev-panel"><h2>Company & captain</h2><div class="ts-dev-buttons">${CO.map((c, i) => `<button class="${R.company === i ? "active" : ""}" onclick="tsDevCompany(${i})">${esc(c.name)}</button>`).join("")}</div><div class="ts-dev-buttons">${CO[R.company].caps.map((c, i) => `<button class="${R.captain === i ? "active" : ""}" onclick="tsDevCaptain(${i})">${esc(c[0])}</button>`).join("")}</div><h2>Jump to an act</h2><div class="ts-dev-buttons">${ACTS.map((a, i) => `<button class="${act === i ? "active" : ""}" onclick="tsDevAct(${i})">Act ${i + 1} · ${esc(a.name)}</button>`).join("")}</div><button class="primary" onclick="tsDevMap()">Open Act ${act + 1} Campaign Map</button></div>
 <div class="ts-dev-panel"><h2>Test encounter types</h2><div class="ts-dev-buttons">${["battle", "elite", "boss", "camp", "shop"].map((t) => `<button onclick="tsDevStop('${t}')">${t === "boss" ? "Act Boss" : TYPES[t][1]}</button>`).join("")}</div><h2>Named mercenary</h2><button onclick="tsDevNamed()">${esc(named ? named[0] : "Recruitment encounter")}</button><h2>Story encounters · Act ${act + 1}</h2><div class="ts-dev-event-list">${entries.map((e, i) => `<button onclick="tsDevStory(${i})"><span>${esc(e[0])}</span><small>${esc(e[1]).slice(0, 105)}…</small></button>`).join("")}</div></div></div><p class="ts-dev-warning">Developer Mode uses a separate temporary run. Exit Dev to restore your normal run. Refreshing the page also restores the normal saved run.</p></section>`;
  };
  window.tsDevCompany = function (i) {
    ensure();
    initRun(i, 0, R.act);
    tsDevHub();
  };
  window.tsDevCaptain = function (i) {
    ensure();
    initRun(R.company, i, R.act);
    tsDevHub();
  };
  window.tsDevAct = function (i) {
    ensure();
    initRun(R.company, R.captain, Math.max(0, Math.min(2, i)));
    tsDevHub();
  };
  window.tsDevMap = function () {
    ensure();
    R.active = null;
    R.reward = null;
    R.row = -1;
    R.lane = 1;
    map();
    updateBar();
  };
  function makeEventNode() {
    const row = 1,
      lane = 1;
    return { id: "ts-dev-event", row, lane, type: "event", from: [0, 1, 2], done: false };
  }
  window.tsDevNamed = function () {
    ensure();
    R.active = makeEventNode();
    R.namedEncounterDone = false;
    delete R.active.tsEvent;
    eventStop();
    updateBar();
  };
  window.tsDevStory = function (i) {
    ensure();
    const e = window.TS_DEV_ENCOUNTER_BOOK?.[R.act]?.[i];
    if (!e) return;
    R.active = makeEventNode();
    R.active.tsEvent = {
      title: e[0],
      description: e[1],
      choices: e[2],
      tag: ACTS[R.act].name.toUpperCase() + " · DEV PREVIEW",
    };
    eventStop();
    updateBar();
  };
  window.tsDevStop = function (type) {
    ensure();
    R.active = { id: "ts-dev-" + type, row: 1, lane: 1, type, from: [0, 1, 2], done: false };
    R.reward = null;
    showStop();
    updateBar();
  };
  window.tsDevExit = function () {
    if (!dev) return menu();
    dev = false;
    R = savedRun;
    B = savedBattle;
    screen = savedScreen || "menu";
    savedRun = null;
    savedBattle = null;
    savedScreen = null;
    closeModal();
    updateBar();
    menu();
  };
  if (screen === "menu") menu();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-contract-system-v1
   ════════════════════════════════════════════════════════════════════ */
/* Contracts are self-contained and persist in the existing run save. */
(function () {
  const CONTRACTS = [
    [
      "blood",
      "The Price of Blood",
      "Defeat two elite enemies during this act.",
      "High risk",
      "elite",
      2,
      "goldrare",
    ],
    [
      "noman",
      "No Man Left Behind",
      "Win three battles without losing a friendly unit.",
      "Precision",
      "flawless",
      3,
      "defrelic",
    ],
    [
      "tithe",
      "The King’s Tithe",
      "Reach the act finale holding at least 120 gold.",
      "Economy",
      "goldAtEnd",
      120,
      "tithe",
    ],
    ["corpses", "A Trail of Corpses", "Win five normal battles.", "Warfare", "normal", 5, "goldrare"],
    [
      "ledger",
      "The Black Ledger",
      "Visit two merchants and spend at least 100 gold.",
      "Economy",
      "merchantSpend",
      100,
      "ecrelic",
    ],
    [
      "march",
      "The Wounded March",
      "Defeat the act boss without resting at an inn.",
      "Endurance",
      "bossNoRest",
      1,
      "goldrare",
    ],
    ["vendetta", "A Noble’s Vendetta", "Defeat an elite warband.", "High risk", "elite", 1, "vendetta"],
    [
      "scavenger",
      "The Scavenger’s Due",
      "Acquire three cards during this act.",
      "Collection",
      "cards",
      3,
      "scavenger",
    ],
    [
      "silent",
      "The Silent Company",
      "Win two battles without taking commander damage.",
      "Precision",
      "unhurt",
      2,
      "defrelic",
    ],
    [
      "butcher",
      "The Butcher’s Wager",
      "Defeat twelve enemy units in battle.",
      "Warfare",
      "kills",
      12,
      "butcher",
    ],
    [
      "ration",
      "The Last Ration",
      "Defeat the act boss without purchasing healing.",
      "Endurance",
      "bossNoHeal",
      1,
      "goldrare",
    ],
    [
      "collector",
      "The Collector’s Commission",
      "Acquire two trinkets this act.",
      "Collection",
      "relics",
      2,
      "ecrelic",
    ],
    [
      "road",
      "The Road Less Travelled",
      "Complete two story encounters.",
      "Exploration",
      "events",
      2,
      "neutral",
    ],
    [
      "iron",
      "The Oath of Iron",
      "Win three battles with at least two friendly units surviving.",
      "Precision",
      "survivors",
      3,
      "upgrades",
    ],
    [
      "red",
      "The Red Standard",
      "Defeat an elite and hold at least 60 gold.",
      "High risk",
      "eliteGold",
      1,
      "red",
    ],
    [
      "grave",
      "The Grave Robber’s Pact",
      "Remove two cards from your deck.",
      "Collection",
      "removed",
      2,
      "grave",
    ],
    [
      "escort",
      "The Merchant’s Escort",
      "Win three battles ending above half commander health.",
      "Endurance",
      "healthy",
      3,
      "escort",
    ],
    [
      "blade",
      "The Unbroken Blade",
      "Defeat the act boss without losing a friendly unit.",
      "High risk",
      "bossFlawless",
      1,
      "offrelic",
    ],
    [
      "coin",
      "Blood for Coin",
      "Win four battles and finish the act below half health.",
      "High risk",
      "lowHpBoss",
      4,
      "coin",
    ],
    [
      "shrine",
      "The Forgotten Shrine",
      "Complete two encounters and choose a sacrifice or costly bargain.",
      "Exploration",
      "sacrificeEvents",
      2,
      "occrelic",
    ],
  ];
  // Monster hunts, challenges and the special mercenaries' own contracts
  CONTRACTS.push(
    ["hunt_wyrm", "The Bog Wyrm", "Slay the Bog Wyrm in its lair. Its lair appears on the wild road.", "Monster hunt", "monster", 1, "trinket:ts_t_scale"],
    ["hunt_hound", "The Gallows Hound", "Slay the Gallows Hound in its lair. Its lair appears on the wild road.", "Monster hunt", "monster", 1, "trinket:ts_t_tooth"],
    ["hunt_golem", "The Ash Golem", "Slay the Ash Golem in its kiln. Its lair appears on the wild road.", "Monster hunt", "monster", 1, "trinket:ts_t_heart"],
    ["hunt_belleater", "The Bell-Eater", "Slay the Bell-Eater in the drowned belfry. Its lair appears on the wild road.", "Monster hunt", "monster", 1, "trinket:ts_t_clapper"],
    ["lean", "The Lean March", "Finish the act with ten or fewer cards in your deck.", "Challenge", "leanEnd", 1, "trinket:ts_t_satchel"],
    ["swift", "Swift Steel", "Win three battles by your fourth turn.", "Challenge", "fast", 3, "trinket:ts_t_ring"],
    ["fogwalk", "Into the Fog", "Visit three stops hidden in fog.", "Challenge", "fogStops", 3, "trinket:ts_t_compass"],
    ["bloodsport", "Blood Sport", "Defeat twenty enemy units.", "Challenge", "kills", 20, "trinket:ts_t_hook"],
    ["hardroad", "The Hard Road", "Clear four stops on the hard road.", "Challenge", "hardStops", 4, "goldrare"],
    ["merra", "Merra's Survey", "Complete three encounters.", "Ally", "events", 3, "ally"],
    ["hale", "Sister Hale's Ward", "Win three battles ending above half health.", "Ally", "healthy", 3, "ally"],
    ["gorm", "Gorm's Wager", "Defeat fifteen enemy units.", "Ally", "kills", 15, "ally"],
  );
  // The Sealed Account Book: one contract for the whole road, one stage per act
  CONTRACTS.push(
    ["account1", "The Sealed Account Book · I", "Follow the missing escort's trail: complete two encounters.", "Campaign", "events", 2, "stage1"],
    ["account2", "The Sealed Account Book · II", "Take the account book from the deserters: defeat two elites.", "Campaign", "elite", 2, "stage2"],
    ["account3", "The Sealed Account Book · III", "Carry the book to the abbey: win four battles.", "Campaign", "battles", 4, "stage3"],
  );
  // Patron jobs (js/game/27-contracts.js) register in window.tsJobs and read like contract rows:
  // [id, name, text, label, "job", goal, "job"]. The old counter contracts above stay defined so
  // saved runs keep working, but the board no longer offers them (2026-12-12 rework).
  const JOBS = () => window.tsJobs || {};
  const jobRow = (id) => { const j = JOBS()[id]; return j ? [id, j.name, j.text, j.label || "A commission", "job", j.goal || 1, "job"] : undefined; };
  const BYID = new Proxy(Object.fromEntries(CONTRACTS.map((c) => [c[0], c])), { get: (t, k) => (k in t ? t[k] : jobRow(k)) });
  // Who asks, and what kind of reward: ally (a named sword joins), map (next act's map changes), coin (paid now)
  const META = {
    noman: ["ally", "Captain Ilsa Moor of the Faraday Watch", "“Bring my people home alive and I'll lend you my best blade.”"],
    iron: ["ally", "Old Brannoc, a retired drillmaster", "“Show me a company that holds together. I know someone who'd follow it.”"],
    vendetta: ["ally", "Lady Cressida Vane", "“Break the warband that shamed my house. Its rival will ride with you.”"],
    blade: ["ally", "The Widow of Harrowgate", "“My husband died alone on this road. Let no one else.”"],
    silent: ["ally", "Brother Aldric of the roadside shrine", "“Walk the road without bleeding for it, and a pilgrim-sword will join you.”"],
    road: ["map", "Merra the Pathfinder", "“Walk the old paths for me and I'll tell you what waits at the end of the next road.”", "informant"],
    shrine: ["map", "The Hermit of the Hollow Shrine", "“Pay the shrine its due. It sees further than any map.”", "informant"],
    escort: ["map", "The Wayhouse Guild", "“Keep our caravans whole and our doors will open for you on every road.”", "safehouse"],
    march: ["map", "The Wayhouse Guild", "“Prove you can march without our beds, and you'll have them when it matters.”", "safehouse"],
    ledger: ["map", "Stravos the caravan factor", "“Spend in my markets and I'll leave supplies along your road.”", "cache"],
    scavenger: ["map", "The Rag-Pickers of Faraday", "“Bring us salvage. We'll stash the best of it where you'll need it.”", "cache"],
    corpses: ["map", "The Faraday Watch", "“Clear the road of bandits and our scouts will clear the next one.”", "informant"],
    tithe: ["coin", "The King's Tax-Reeve", "“The crown is owed. Arrive with your purse full.”"],
    butcher: ["coin", "A Greyford bookmaker", "“A wager: twelve of theirs before the act is out.”"],
    coin: ["coin", "A Nameless Moneylender", "“Bleed for me. I pay well for blood.”"],
    collector: ["coin", "The Curio Dealer", "“Find me curiosities. I collect them.”"],
    grave: ["coin", "The Grave Robbers' Pact", "“Lighten your load. The dead don't mind.”"],
    ration: ["coin", "The Quartermaster's Bet", "“No bought bandages. Let's see how hard you are.”"],
    red: ["coin", "The Red Standard", "“Kill a champion and keep your coin. The Standard pays the bold.”"],
    blood: ["coin", "The Price of Blood", "“Two champions. Then we talk payment.”"],
    flawless: ["coin", "", ""],
    hunt_wyrm: ["hunt", TS_DATA.monsters.wyrm.poster, "“" + TS_DATA.monsters.wyrm.quote + "”"],
    hunt_hound: ["hunt", TS_DATA.monsters.hound.poster, "“" + TS_DATA.monsters.hound.quote + "”"],
    hunt_golem: ["hunt", TS_DATA.monsters.golem.poster, "“" + TS_DATA.monsters.golem.quote + "”"],
    hunt_belleater: ["hunt", TS_DATA.monsters.belleater.poster, "“" + TS_DATA.monsters.belleater.quote + "”"],
    lean: ["challenge", "The Quartermaster of Faraday", "“Travel light. I'll give you a satchel worth the weight.”"],
    swift: ["challenge", "Captain Orsa of the Swift Blades", "“Win fast or don't bother winning. Prove it, and wear our signet.”"],
    fogwalk: ["challenge", "The Mapmakers' Guild", "“Walk where our maps go blank. Bring back what you saw.”"],
    bloodsport: ["challenge", "The Pit-Master of Greyford", "“Twenty kills and the hook is yours. The crowd wants blood.”"],
    hardroad: ["challenge", "The Iron Brotherhood", "“Only the hard road makes hard men. Take it.”"],
    merra: ["ally", "Merra the Pathfinder", "“Walk the strange roads with me for a while. Then I'll walk with you.”"],
    hale: ["ally", "Sister Hale, field surgeon", "“Keep your people standing and I'll keep them standing longer.”"],
    gorm: ["ally", "Gorm the Butcher", "“Fifteen of theirs. Win my wager and I'll carry a cleaver for you.”"],
    account1: ["stage", "Stravos the caravan factor", "“My escort vanished with a sealed account book. Find it, whatever it takes, however long it takes.”"],
    account2: ["stage", "Stravos the caravan factor", "“The deserters have my book. Take it back.”"],
    account3: ["stage", "Stravos the caravan factor", "“The pages lead to the abbey. Bring the book there and read what was hidden.”"],
  };
  for (const [id, m] of Object.entries(META)) if (m[3] && BYID[id]) BYID[id][6] = m[3];
  // these patrons join you themselves
  const FIXED_ALLY = { merra: "ts_merc_merra", iron: "ts_merc_brannoc", hale: "ts_merc_hale", gorm: "ts_merc_gorm" };
  // hunts and challenges that only fit some acts
  const ACT_ONLY = { hunt_wyrm: [0], hunt_hound: [1], hunt_golem: [1, 2], hunt_belleater: [2], fogwalk: [0, 1, 2] };
  const MONSTER_OF = { hunt_wyrm: "wyrm", hunt_hound: "hound", hunt_golem: "golem", hunt_belleater: "belleater" };
  for (const id of Object.keys(META)) if (META[id][0] === "ally" && BYID[id]) BYID[id][6] = "ally";
  const kindOf = (c) => (c?.[4] === "job" ? "job" : (META[c[0]] || ["coin"])[0]);
  // the legendary payoff of the whole-road contract
  T.ts_missing_pages = { name: "The Missing Pages", rare: true, text: "Gain 1 extra energy on your first turn of each battle, and draw 2 extra cards at the start of your second turn." };
  if (typeof PORTRAIT_ART !== "undefined") PORTRAIT_ART.t_ts_missing_pages = PORTRAIT_ART.t_paybook || PORTRAIT_ART.t_heirloom;
  // allies: your company's named mercenary first, then elite commanders not yet in your deck
  function pickAlly(taken) {
    const named = typeof NAMED !== "undefined" ? NAMED[R.company] : null;
    if (named && C[named] && !(typeof tsNamedOwned === "function" && tsNamedOwned(named)) && !R.deck.includes(named) && !taken.includes(named)) return named;
    const word = (CO[R.company]?.name || "").split(" ").pop().toLowerCase().replace(/s$/, "");
    const roster = (window.tsEliteRoster || []).filter((e) => C[e.card] && !R.deck.includes(e.card) && !taken.includes(e.card));
    const mine = roster.filter((e) => String(e.faction || "").toLowerCase().includes(word));
    const near = (list) => list.filter((e) => e.act === Math.min(2, R.act + 1)).concat(list.filter((e) => e.act !== Math.min(2, R.act + 1)));
    const pool = near(mine.length ? mine : roster);
    return pool[Math.floor(Math.random() * Math.min(3, pool.length))]?.card || null;
  }
  const METRICS = [
    "elite",
    "flawless",
    "normal",
    "merchantSpend",
    "cards",
    "unhurt",
    "kills",
    "relics",
    "events",
    "survivors",
    "removed",
    "healthy",
    "battles",
    "sacrifice",
  ];
  const rewardLabels = {
    goldrare: "100 gold + a rare card",
    defrelic: "Defensive trinket (or 60 gold)",
    tithe: "180 gold + a card improvement",
    ecrelic: "Economic trinket (or 60 gold)",
    vendetta: "130 gold",
    scavenger: "70 gold + remove a card",
    butcher: "110 gold",
    neutral: "70 gold + neutral card",
    upgrades: "Two card improvements",
    red: "150 gold",
    grave: "Rare card + trinket",
    escort: "120 gold",
    offrelic: "Offensive trinket (or 60 gold)",
    coin: "180 gold + heal 15",
    occrelic: "Occult trinket (or 60 gold)",
  };
  const BOON_TEXT = {
    safehouse: "Next act: a Safe House on every road (rest heals fully)",
    informant: "Next act: no fog, and you learn which boss waits",
    cache: "Next act: the first stop on every road also pays a trinket",
  };
  function payLabel(c) {
    if (!c) return "";
    const k = c[6];
    if (k === "ally") {
      const id = R?.tsContract?.allies?.[c[0]];
      return id && C[id] ? C[id].name + " joins your company" : "A named sword joins your company";
    }
    if (k === "job") { const j = JOBS()[c[0]]; return (typeof j?.pay === "function" ? j.pay() : j?.pay) || ""; }
    if (BOON_TEXT[k]) return BOON_TEXT[k];
    if (/^trinket:/.test(k)) {
      const t = T[k.slice(8)];
      return t ? t.name + " (trinket): " + t.text : "A rare trinket";
    }
    if (k === "stage1") return "80 gold · the trail continues in Act II";
    if (k === "stage2") return "A rare card · the trail continues in Act III";
    if (k === "stage3") return "The Missing Pages (legendary trinket) + 100 gold";
    return rewardLabels[k] || "";
  }
  function metrics() {
    return Object.fromEntries(METRICS.map((k) => [k, 0]));
  }
  function state() {
    if (!R) return null;
    if (!R.tsContract || R.tsContract.act !== R.act)
      R.tsContract = {
        act: R.act,
        offers: [],
        id: null,
        done: false,
        failed: false,
        m: metrics(),
        startHp: R.hp,
        allies: {},
      };
    const s = R.tsContract;
    if (!s.id && R.tsCampaign?.alive && R.act > 0 && BYID["account" + (R.act + 1)] && R.tsCampaign.stage === R.act) {
      s.id = "account" + (R.act + 1);
      s.offers = [s.id];
      R.journal.push("The Sealed Account Book: the trail continues (stage " + (R.act + 1) + " of 3).");
    }
    return s;
  }
  function cdef() {
    return R?.tsContract?.id ? BYID[R.tsContract.id] : null;
  }
  function value(c) {
    const m = state().m;
    switch (c[4]) {
      case "goldAtEnd":
        return R.gold;
      case "bossNoRest":
        return m.rest ? 0 : m.boss || 0;
      case "bossNoHeal":
        return m.healBuy ? 0 : m.boss || 0;
      case "eliteGold":
        return m.elite > 0 && R.gold >= 60 ? 1 : 0;
      case "bossFlawless":
        return m.bossFlawless || 0;
      case "lowHpBoss":
        return m.boss && m.battles >= 4 && R.hp < R.max / 2 ? 4 : Math.min(4, m.battles);
      case "sacrificeEvents":
        return m.events >= 2 && m.sacrifice ? 2 : Math.min(1, m.events);
      case "leanEnd":
        return R.deck.length <= 10 ? 1 : 0;
      case "job":
        return +(JOBS()[c[0]]?.progress?.() || 0);
      default:
        return m[c[4]] || 0;
    }
  }
  function eligible(c) {
    const count = (type) => {
      let best = [];
      for (const row of R.route) {
        best = row.map(
          (n) =>
            (n.type === type ? 1 : 0) +
            (n.row ? Math.max(...best.filter((_, lane) => routeConnected(lane, n))) : 0),
        );
      }
      return Math.max(...best);
    };
    if (ACT_ONLY[c[0]] && !ACT_ONLY[c[0]].includes(R.act)) return false;
    if (c[0] === "fogwalk") return R.route.flat().filter((n) => n.fog).length >= 3;
    if (c[0] === "hardroad") return R.route.flat().some((n) => n.road === "hard");
    if (c[0] === "lean") return R.deck.length <= 13;
    switch (c[4]) {
      case "elite":
        return count("elite") >= c[5];
      case "normal":
        return count("battle") >= c[5];
      case "events":
      case "sacrificeEvents":
        return count("event") >= 2;
      case "merchantSpend":
        return count("shop") >= 2;
      case "relics":
        return count("shop") >= 1;
      case "removed":
        return count("camp") >= 1;
      default:
        return true;
    }
  }
  function offers() {
    const s = state();
    if (s.offers.length) return s.offers;
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const hunts = CONTRACTS.filter((c) => kindOf(c) === "hunt").filter(eligible).map((c) => c[0]);
    const jobs = typeof window.tsJobOffers === "function" ? window.tsJobOffers() : [];
    s.offers = [];
    // a patron whose chain you are following always offers the next stage
    const cont = jobs.filter((j) => j.cont);
    if (cont.length) s.offers.push(cont[0].id);
    const others = jobs.filter((j) => !j.cont && !s.offers.includes(j.id));
    if (hunts.length && Math.random() < 0.45) s.offers.push(pick(hunts));
    while (s.offers.length < 3 && others.length) s.offers.push(others.splice(Math.floor(Math.random() * others.length), 1)[0].id);
    for (const h of hunts) if (s.offers.length < 3 && !s.offers.includes(h)) s.offers.push(h);
    save();
    return s.offers;
  }
  window.tsContractBoard = function () {
    if (!R || R.over) return;
    const s = state();
    if (s.id) return map();
    screen = "contract";
    header();
    const cs = offers().map((id) => BYID[id]);
    document.querySelector("#app").innerHTML =
      `<section class="ts-contract-board"><small>ACT ${R.act + 1} · COMMISSIONS FROM THE ROAD</small><h1>Choose your contract.</h1><p>Patrons on the road offer work. Accept one before your company marches. Each patron's work runs across the acts, and they remember how you treated them.</p><div class="ts-contract-offers">${cs.map((c) => offerHTML(c)).join("")}</div><p>Contracts expire at the end of this act. Your choice cannot be changed.</p></section>`;
  };
  function offerHTML(c) {
    const kind = kindOf(c);
    if (kind === "job") {
      const j = JOBS()[c[0]];
      const q = typeof j.quote === "function" ? j.quote() : j.quote;
      return `<article class="ts-contract-offer tsc-job tsc-${j.patron}"><small>${j.label}</small><h2>${c[1]}</h2><p class="tsc-patron">${j.patronName}</p>${q ? `<p class="tsc-quote">${q}</p>` : ""}${j.art ? `<img class="tsc-ally tsc-patron-art" src="${j.art}" alt="${j.patronName}">` : ""}<p>${c[2]}</p>${j.chain ? `<p class="tsc-chain">${j.chain}</p>` : ""}<p><strong>PAY:</strong> ${payLabel(c)}</p><button onclick="tsAcceptContract('${c[0]}')">Accept commission →</button></article>`;
    }
    const meta = META[c[0]] || [];
    const label = { ally: "AN ALLY", map: "SCOUTING · NEXT ACT", hunt: "MONSTER HUNT", challenge: "A CHALLENGE", coin: c[3].toUpperCase(), stage: "A CONTRACT FOR THE WHOLE ROAD" }[kind] || c[3].toUpperCase();
    const mon = kind === "hunt" && window.tsMonsters?.[MONSTER_OF[c[0]]];
    const monArt = mon && CARD_ART[mon.unit] ? `<img class="tsc-ally tsc-monster" src="${CARD_ART[mon.unit]}" alt="${mon.name}">` : "";
    const ally = kind === "ally" ? s0().allies?.[c[0]] : null;
    const art = ally && CARD_ART[ally] ? `<img class="tsc-ally" src="${CARD_ART[ally]}" alt="${C[ally].name}">` : "";
    const chain =
      kind === "stage"
        ? `<p class="tsc-chain">Three stages, one per act. It takes your contract slot each act. Finish all three for <b>The Missing Pages</b>: +1 energy and +1 card at the start of every battle.</p>`
        : "";
    return `<article class="ts-contract-offer tsc-${kind}"><small>${label}</small><h2>${c[1]}</h2>${meta[1] ? `<p class="tsc-patron">${meta[1]}</p>` : ""}${meta[2] ? `<p class="tsc-quote">${meta[2]}</p>` : ""}${art}${monArt}<p>${c[2]}</p>${chain}<p><strong>PAY:</strong> ${payLabel(c)}</p><button onclick="tsAcceptContract('${c[0]}')">Accept commission →</button></article>`;
  }
  const s0 = () => state();
  window.tsAcceptContract = function (id) {
    const s = state();
    if (s.id || !s.offers.includes(id)) return;
    s.id = id;
    if (id === "account1") R.tsCampaign = { alive: true, stage: 0 };
    try { JOBS()[id]?.accept?.(); } catch (e) { console.error("contract accept", e); }
    if (MONSTER_OF[id] && typeof window.tsPlaceMonster === "function") {
      const node = window.tsPlaceMonster(MONSTER_OF[id]);
      if (node) R.journal.push("The lair of " + window.tsMonsters[MONSTER_OF[id]].name + " is marked on your map.");
    }
    R.journal.push("Accepted " + BYID[id][1] + " in Act " + (R.act + 1) + ".");
    save();
    map();
  };
  function grantCard(kind) {
    const options = (
      kind === "neutral" ? ["mend", "brace", "strike", "supplies"] : REWARDS[R.company]
    ).filter((id) => C[id] && !(typeof tsNamedOwned === "function" && tsNamedOwned(id)));
    if (!options.length) {
      R.gold += 40;
      return;
    }
    const id = options[Math.floor(Math.random() * options.length)];
    R.deck.push(id);
    discover(id);
  }
  function grantRelic(kind) {
    let pool = Object.keys(T).filter(
      (id) => !hasT(id) && (!Number.isInteger(T[id].company) || T[id].company === R.company),
    );
    if (kind === "defrelic")
      pool = pool.filter((id) =>
        /guard|shield|armor|armour|ward|stone|chain|pennant|bowl|protect|cloak/i.test(id + " " + T[id].name),
      );
    if (kind === "ecrelic")
      pool = pool.filter((id) =>
        /gold|coin|book|pay|purse|merchant|ledger|scav|trade/i.test(id + " " + T[id].name),
      );
    if (kind === "offrelic")
      pool = pool.filter((id) => /blade|fang|whet|blood|candle|hunt|attack|war/i.test(id + " " + T[id].name));
    if (kind === "occrelic")
      pool = pool.filter((id) =>
        /bone|eye|shrine|ritual|candle|choir|ash|charm/i.test(id + " " + T[id].name),
      );
    if (!pool.length) {
      R.gold += 60;
      return;
    }
    const id = pool[Math.floor(Math.random() * pool.length)];
    R.trinkets = R.trinkets || [];
    R.trinkets.push(id);
    M.seenTrinkets = M.seenTrinkets || [];
    if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
  }
  function upgradeCards(n) {
    R.max += n * 2;
    R.hp = Math.min(R.max, R.hp + n * 2);
    R.journal.push("Contract training: " + n * 2 + " maximum health.");
  }
  function reward(kind) {
    const c = cdef();
    if (/^trinket:/.test(kind)) {
      const id = kind.slice(8);
      R.trinkets = R.trinkets || [];
      if (T[id] && !R.trinkets.includes(id)) {
        R.trinkets.push(id);
        M.seenTrinkets = M.seenTrinkets || [];
        if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
      } else R.gold += 80;
      return;
    }
    switch (kind) {
      case "job":
        try { JOBS()[c?.[0]]?.reward?.(); } catch (e) { console.error("contract reward", e); }
        break;
      case "ally": {
        const id = R.tsContract?.allies?.[c?.[0]] || pickAlly([]);
        if (id && C[id]) {
          R.deck.push(id);
          discover(id);
          if (typeof tsNamedMark === "function" && typeof NAMED !== "undefined" && NAMED.includes(id)) tsNamedMark(id);
          R.journal.push(C[id].name + " joins your company.");
        } else R.gold += 100;
        break;
      }
      case "trinket":
        break;
      case "safehouse":
      case "informant":
      case "cache":
        R.tsBoons = R.tsBoons || {};
        (R.tsBoons[R.act + 1] = R.tsBoons[R.act + 1] || []).push(kind);
        break;
      case "stage1":
        R.gold += 80;
        R.tsCampaign = { alive: true, stage: 1 };
        break;
      case "stage2":
        grantCard("rare");
        R.tsCampaign = { alive: true, stage: 2 };
        break;
      case "stage3":
        R.gold += 100;
        R.trinkets = R.trinkets || [];
        if (!R.trinkets.includes("ts_missing_pages")) R.trinkets.push("ts_missing_pages");
        M.seenTrinkets = M.seenTrinkets || [];
        if (!M.seenTrinkets.includes("ts_missing_pages")) M.seenTrinkets.push("ts_missing_pages");
        R.tsCampaign = { alive: false, stage: 3, done: true };
        R.journal.push("The Sealed Account Book is delivered. The Missing Pages are yours.");
        break;
      case "goldrare":
        R.gold += 100;
        grantCard("rare");
        break;
      case "defrelic":
      case "ecrelic":
      case "offrelic":
      case "occrelic":
        grantRelic(kind);
        break;
      case "tithe":
        R.gold += 180;
        upgradeCards(1);
        break;
      case "vendetta":
        R.gold += 130;
        break;
      case "scavenger":
        R.gold += 70;
        if (R.deck.length > 8) {
          const id = R.deck.findIndex((x) => !C[x]?.unique);
          if (id >= 0) R.deck.splice(id, 1);
        }
        break;
      case "butcher":
        R.gold += 110;
        break;
      case "neutral":
        R.gold += 70;
        grantCard("neutral");
        break;
      case "upgrades":
        upgradeCards(2);
        break;
      case "red":
        R.gold += 150;
        break;
      case "grave":
        grantCard("rare");
        grantRelic("occrelic");
        break;
      case "escort":
        R.gold += 120;
        break;
      case "coin":
        R.gold += 180;
        R.hp = Math.min(R.max, R.hp + 15);
        break;
    }
  }
  function update() {
    const s = state(),
      c = cdef();
    if (!c || s.done || s.failed) return;
    const progress = value(c);
    if (
      progress >= c[5] &&
      (!["goldAtEnd", "bossNoRest", "bossNoHeal", "bossFlawless", "lowHpBoss", "leanEnd"].includes(c[4]) || s.m.boss)
    ) {
      s.done = true;
      reward(c[6]);
      R.journal.push("Contract completed: " + c[1] + " — " + payLabel(c) + ".");
      save();
      if (typeof toast === "function") toast("Commission fulfilled: " + c[1] + "!");
    }
  }
  window.tsContractCheck = () => { try { update(); } catch (e) {} };
  window.tsContractState = () => (R?.tsContract?.id ? R.tsContract : null);
  function finishAct() {
    const s = state();
    if (!s.id || s.done) return;
    update();
    if (!s.done) {
      s.failed = true;
      if (/^account/.test(s.id) && R.tsCampaign) {
        R.tsCampaign.alive = false;
        R.journal.push("The Sealed Account Book: the trail goes cold.");
      }
      try { JOBS()[s.id]?.fail?.(); } catch (e) { console.error("contract fail", e); }
      R.journal.push("Contract expired: " + BYID[s.id][1] + ".");
      save();
    }
  }
  function inc(k, n = 1) {
    if (!R || !R.tsContract?.id || R.tsContract.done || R.tsContract.failed) return;
    const m = state().m;
    m[k] = (m[k] || 0) + n;
    update();
    save();
  }
  const oldIntro = actIntro;
  actIntro = function () {
    if (!R) return oldIntro();
    state();
    if (!R.tsContract.id) {
      tsContractBoard();
      return;
    }
    oldIntro();
  };
  function applyBoons() {
    const list = R?.tsBoons?.[R.act];
    if (!list || !list.length || !R.route) return;
    R.tsBoonsApplied = R.tsBoonsApplied || {};
    if (R.tsBoonsApplied[R.act]) return;
    R.tsBoonsApplied[R.act] = true;
    const rows = R.route;
    if (list.includes("safehouse")) {
      const row = rows[5] && rows[5].length === 3 ? rows[5] : rows[Math.floor(rows.length / 2)];
      for (const n of row || []) if (n.type !== "boss" && !n.done) Object.assign(n, { type: "camp", safehouse: true, mod: null, fog: false, mercenary: false });
    }
    if (list.includes("cache")) for (const n of rows[1] || []) if (!n.done) n.cache = true;
    if (list.includes("informant")) {
      rows.flat().forEach((n) => (n.fog = false));
      const boss = rows[rows.length - 1]?.[0];
      if (boss && !boss.tsBossId) boss.tsBossId = TS_BOSSES.pick(R.act);
    }
    R.journal.push("Your patrons' help shapes the road: " + list.map((k) => ({ safehouse: "Safe Houses", informant: "an informant's report", cache: "supply caches" })[k]).join(", ") + ".");
    save();
  }
  window.tsApplyContractBoons = applyBoons;
  const oldMap = map;
  map = function () {
    if (R && !R.over) {
      state();
      applyBoons();
      if (!R.tsContract.id) {
        tsContractBoard();
        return;
      }
    }
    oldMap();
    if (!R || !R.tsContract?.id) return;
    const c = cdef(),
      s = state(),
      progress = Math.min(c[5], value(c));
    const host = document.querySelector(".campaign-map-heading");
    if (host) {
      const el = document.createElement("div");
      el.className = "ts-contract-strip";
      el.innerHTML = `<span>⚑ <b>${c[1]}</b> · ${s.done ? (s.tsEnded ? "ENDED" : "FULFILLED") : s.failed ? "EXPIRED" : `${progress}/${c[5]}`} · ${payLabel(c)}</span><button onclick="tsContractInfo()">Contract details</button>`;
      host.after(el);
    }
  };
  // for the journal (47-journal.js): the active commission in plain values
  window.tsContractSummary = function () {
    const c = R?.tsContract?.id && cdef();
    if (!c) return null;
    const s = state();
    return { name: c[1], text: c[2], progress: Math.min(c[5], value(c)), need: c[5], pay: payLabel(c), status: s.done ? (s.tsEnded ? "ended" : "fulfilled") : s.failed ? "expired" : "open" };
  };
  window.tsContractInfo = function () {
    const c = cdef();
    if (!c) return;
    const s = state();
    modal(
      `<small>ACT ${R.act + 1} · ACTIVE COMMISSION</small><h2>${c[1]}</h2><p>${c[2]}</p><p>Progress: ${Math.min(c[5], value(c))}/${c[5]}</p><p>Reward: ${payLabel(c)}</p><p>${s.done ? (s.tsEnded ? "You ended this commission your own way." : "Commission fulfilled.") : s.failed ? "Commission expired." : "Complete the objective before the act ends."}</p>`,
    );
  };
  const oldVictory = victory;
  victory = function () {
    const b = B && { hp: B.hp, allies: B.allies.length, foes: B.foes.length, turn: B.turn, enemy: B.enemy };
    const type = R?.active?.type;
    const oldhp = R?.hp;
    const oldAct = R?.act;
    const m = R?.tsContract?.m;
    const isBoss = type === "boss";
    if (m && R.tsContract.id) {
      m.battles++;
      if (type === "elite") m.elite++;
      if (type === "battle") m.normal++;
      if (R.active?.monster) m.monster = (m.monster || 0) + 1;
      if (b && b.turn <= 4) m.fast = (m.fast || 0) + 1;
      if (b?.allies >= 2) m.survivors++;
      if (b?.hp > R.max / 2) m.healthy++;
      if (b?.hp >= oldhp) m.unhurt++;
      if ((m.deathsThisBattle || 0) === 0) m.flawless++;
      if (isBoss) {
        m.boss = 1;
        if ((m.deathsThisBattle || 0) === 0) m.bossFlawless = 1;
      }
      m.deathsThisBattle = 0;
    }
    if (isBoss) finishAct();
    oldVictory();
    if (R && R.act === oldAct && R.tsContract?.id && !R.tsContract.done) update();
  };
  const oldBeginBattle = beginBattle;
  beginBattle = function () {
    if (R?.tsContract?.m) R.tsContract.m.deathsThisBattle = 0;
    return oldBeginBattle();
  };
  const oldCleanup = cleanup;
  cleanup = function () {
    const before = B?.allies?.filter((u) => u.hp <= 0).length || 0;
    const kills = B?.foes?.filter((u) => u.hp <= 0).length || 0;
    if (before && R?.tsContract?.m)
      R.tsContract.m.deathsThisBattle = (R.tsContract.m.deathsThisBattle || 0) + before;
    if (kills && R?.tsContract?.m) {
      R.tsContract.m.kills += kills;
      update();
    }
    return oldCleanup();
  };
  const oldComplete = completeStop;
  completeStop = function () {
    const type = R?.active?.type;
    if (R?.active?.cache) {
      const node = R.route?.flat().find((n) => n.id === R.active.id);
      if (node && !node.cacheTaken) {
        node.cacheTaken = true;
        const before = (R.trinkets || []).length;
        grantRelic("any");
        const got = (R.trinkets || []).slice(before)[0];
        R.journal.push(got ? "A supply cache held " + T[got].name + "." : "The supply cache held 60 gold.");
        if (typeof toast === "function") toast(got ? "Supply cache: " + T[got].name : "Supply cache: 60 gold");
      }
    }
    if (R?.active?.fog) inc("fogStops");
    if (R?.active?.road === "hard") inc("hardStops");
    if (type === "event") inc("events");
    return oldComplete();
  };
  const oldBuy = buy;
  buy = function (id) {
    const before = R.gold,
      sz = R.deck.length;
    const ret = oldBuy(id);
    if (R.deck.length > sz) {
      inc("cards");
      inc("merchantSpend", Math.max(0, before - R.gold));
    }
    return ret;
  };
  const oldTrim = trimCard;
  trimCard = function (i) {
    const before = R.deck.length;
    const ret = oldTrim(i);
    if (R.deck.length < before) inc("removed");
    return ret;
  };
  const oldCamp = camp;
  camp = function (k) {
    if (k === "rest" && R?.tsContract?.m) R.tsContract.m.rest = 1;
    if (k === "rest" && R?.active?.safehouse) {
      R.hp = R.max;
      R.journal.push("The Safe House: a real bed, a hot meal. Fully healed.");
    }
    return oldCamp(k);
  };
  const oldShowStop = showStop;
  showStop = function () {
    const r = oldShowStop.apply(this, arguments);
    if (R?.active?.safehouse) {
      const h = document.querySelector("#app .journey-stop h1");
      if (h) h.textContent = "A Safe House of the Wayhouse Guild.";
      const b = document.querySelector('#app .journey-stop button[onclick*="camp(\'rest\')"]');
      if (b) b.textContent = "Rest · heal fully";
    }
    return r;
  };
  const oldNewTurn = newTurn;
  newTurn = function () {
    const r = oldNewTurn.apply(this, arguments);
    if (B && B.turn === 1 && hasT("ts_missing_pages")) {
      B.energy++;
      addLog("The Missing Pages: +1 energy.");
    }
    if (B && B.turn === 2 && hasT("ts_missing_pages")) {
      draw(2);
      addLog("The Missing Pages: draw 2.");
    }
    return r;
  };
  const oldChooseReward = chooseReward;
  chooseReward = function (id) {
    const before = R?.deck?.length || 0;
    const ret = oldChooseReward(id);
    if (R && R.deck.length > before) inc("cards");
    return ret;
  };
  if (typeof chooseTrinket === "function") {
    const oldChooseTrinket = chooseTrinket;
    chooseTrinket = function (id) {
      const before = R?.trinkets?.length || 0;
      const ret = oldChooseTrinket(id);
      if (R && (R.trinkets?.length || 0) > before) inc("relics");
      return ret;
    };
  }
  if (typeof window.tsChooseEncounter === "function") {
    const oldEncounter = window.tsChooseEncounter;
    window.tsChooseEncounter = function (i) {
      const entry = R?.active?.tsEvent;
      const choice = entry?.choices?.[i];
      const beforeCards = R?.deck?.length || 0,
        beforeRelics = R?.trinkets?.length || 0;
      const eff = choice?.[1];
      const accepted = !!(eff && (!eff.cost || R.gold >= eff.cost));
      const ret = oldEncounter(i);
      if (accepted && R) {
        if (R.deck.length > beforeCards) inc("cards", R.deck.length - beforeCards);
        if ((R.trinkets?.length || 0) > beforeRelics) inc("relics", R.trinkets.length - beforeRelics);
        if (
          eff.hp < 0 ||
          eff.max < 0 ||
          eff.cost ||
          /sacrif|offer|blood|surrend|burn|abandon|bargain/i.test(choice[0])
        )
          inc("sacrifice");
      }
      return ret;
    };
  }
  const oldFinish = finishRun;
  finishRun = function (win, ending) {
    if (R?.tsContract?.id && !R.tsContract.done) finishAct();
    return oldFinish(win, ending);
  };
  /* Existing saves remain valid: if a run is already in progress, the contract board appears on its next map visit. */
})();

/* ════════════════════════════════════════════════════════════════════
   ts-veska-portrait-visible-face
   ════════════════════════════════════════════════════════════════════ */
/* Use a landscape crop composed around Veska’s face; no CSS positioning can reveal content cropped out of an image. */
CARD_ART["veska_thorn"] = "assets/a1948a43475c.jpg";

/* ════════════════════════════════════════════════════════════════════
   ts-codex-final-navigation-repair
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const prior = codex;
  const tabs = [
    ["cards", "Cards"],
    ["companies", "Companies & Captains"],
    ["heroes", "Heroes & Villains"],
    ["trinkets", "Trinkets"],
    ["enemies", "Enemies"],
  ];
  codex = function (tab = "cards") {
    prior(tab);
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog) return;
    dialog.classList.add("ts-codex-dialog");
    const navigation = `<div class="ts-codex-main"><div class="codex-tabs">${tabs.map(([key, name]) => `<button class="${tab === key ? "active" : ""}" onclick="codex('${key}')">${name}</button>`).join("")}</div></div>`;
    const old = dialog.querySelector(".ts-codex-main") || dialog.querySelector(".codex-tabs");
    if (old) old.outerHTML = navigation;
    else {
      const heading = dialog.querySelector("h2");
      if (heading) heading.insertAdjacentHTML("afterend", navigation);
    }
    // Older Codex screens include a redundant return button; navigation replaces it.
    for (const b of dialog.querySelectorAll("button"))
      if (b.textContent.trim() === "Back to cards") b.remove();
  };
  const priorFaction = window.codexCardsFaction;
  if (typeof priorFaction === "function")
    window.codexCardsFaction = function (f) {
      priorFaction(f);
      const d = document.querySelector("#modal .dialog");
      if (d) d.classList.add("ts-codex-dialog");
    };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-deathrattle-and-company-gallery
   ════════════════════════════════════════════════════════════════════ */
(function () {
  // Text changes only: existing death/sacrifice event handlers remain untouched.
  const oldDescription = tsCardDescription;
  tsCardDescription = function (c, id) {
    let t = oldDescription(c, id);
    if (c.type === "unit" && c.death) {
      t = t.replace(/^\s*(?:Death or sacrifice|On death or sacrifice|Deathrattle)\s*:\s*/i, "");
    }
    return t;
  };

  tsKeywordBadges = function (c) {
    // Build text-only badges, with no glyphs or duplicate unit-type labels.
    if (c.type !== "unit") return "";
    const badges = [];
    if (c.guard) badges.push('<span class="ts-keyword ts-keyword-guard">Guard</span>');
    if (c.entry === "ready" || /^\s*Charge\.?\s*$/i.test(c.text || ""))
      badges.push('<span class="ts-keyword ts-keyword-charge">Charge</span>');
    return badges.length ? '<div class="ts-keywords">' + badges.join(" ") + "</div>" : "";
  };
  tsCardInfo = function (c, badges, description) {
    description = description?.replace(
      /\bSneak\b/,
      '<span class="ts-keyword ts-keyword-sneak" title="Ignores enemy Guard when attacking">Sneak</span>',
    );
    const deploy = c.type === "unit" && c.entry && c.entry !== "ready";
    const death = c.type === "unit" && !!c.death;
    let html = '<div class="ts-card-info">' + badges;
    if (deploy) {
      html +=
        '<div class="ts-deploy-line"><span class="ts-keyword ts-keyword-deploy">Deploy:</span><span class="ts-deploy-copy">' +
        description +
        "</span></div>";
    } else if (death) {
      html +=
        '<div class="ts-deathrattle-line"><span class="ts-keyword ts-keyword-deathrattle">Deathrattle:</span><span class="ts-deathrattle-copy">' +
        description +
        "</span></div>";
    } else if (description) {
      html += '<p class="ts-card-rules">' + description + "</p>";
    }
    return html + "</div>";
  };
  const previousCodex = codex;
  codex = function (tab = "cards") {
    if (tab !== "companies") {
      previousCodex(tab);
      return;
    }
    const nav =
      '<div class="ts-codex-main"><div class="codex-tabs">' +
      [
        ["cards", "Cards"],
        ["companies", "Companies & Captains"],
        ["heroes", "Heroes & Villains"],
        ["trinkets", "Trinkets"],
        ["enemies", "Enemies"],
      ]
        .map(
          ([id, label]) =>
            '<button class="' +
            (id === tab ? "active" : "") +
            '" onclick="codex(\'' +
            id +
            "')\">" +
            label +
            "</button>",
        )
        .join("") +
      "</div></div>";
    const gallery = CO.map((co, i) => {
      const hero =
        '<img class="ts-company-portrait" alt="' +
        co.name +
        ' heraldry" src="' +
        window.tsCompanyHeraldry[i] +
        '">';
      const caps = co.caps
        .map(
          (cap, k) =>
            '<div class="ts-company-captain">' +
            captainPortrait(i, k, "") +
            "<div><b>" +
            cap[0] +
            "</b><small>" +
            cap[1] +
            "</small></div></div>",
        )
        .join("");
      return (
        '<article class="ts-company-profile">' +
        hero +
        '<div class="ts-company-body"><small style="letter-spacing:.1em;color:' +
        co.color +
        '">MERCENARY COMPANY</small><h3>' +
        co.name +
        '</h3><p class="ts-company-motto">' +
        co.pitch +
        "</p><p>" +
        co.desc +
        '</p><div class="ts-company-captains">' +
        caps +
        "</div></div></article>"
      );
    }).join("");
    modal(
      "<small>TALES OF TSARAGOR</small><h2>Codex · Companies & Captains</h2>" +
        nav +
        '<p>Four mercenary companies, each led by three captains with distinct battlefield doctrines.</p><div class="ts-company-gallery">' +
        gallery +
        "</div>",
      true,
    );
    const dialog = document.querySelector("#modal .dialog");
    if (dialog) dialog.classList.add("ts-codex-dialog");
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-dev-library-cleanup
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const exit = window.tsDevExit;
  if (typeof exit === "function")
    window.tsDevExit = function () {
      window.tsDevFullLibrary = false;
      document.body.classList.remove("ts-dev-active");
      return exit.apply(this, arguments);
    };
  const menuFn = window.menu;
  if (typeof menuFn === "function")
    window.menu = function () {
      if (!document.body.classList.contains("ts-dev-active")) window.tsDevFullLibrary = false;
      return menuFn.apply(this, arguments);
    };
})();
