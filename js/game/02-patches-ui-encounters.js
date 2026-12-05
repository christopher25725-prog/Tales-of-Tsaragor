/* Tales of Tsaragor — js/game/02-patches-ui-encounters.js
   Early extensions: named mercenaries, card piles, battle render post-processing, reward selection, expanded road encounters, codex navigation, the player profile tracker.
   Part 2 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 3747–4861 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-named-mercenaries-v1
   ════════════════════════════════════════════════════════════════════ */
/* Named recruits: separate from the protagonists of the Tsaragor stories. */
(function () {
  const named = [
    [
      "mara_vesk",
      "Mara Vesk, the Standardless",
      0,
      3,
      2,
      4,
      "vow",
      "support",
      "maraExpose",
      "Mark enemies opposite Mara and in the neighboring fields. They take double damage until your turn ends.",
      "Once a banner bearer, Mara now sells her loyalty one battle at a time.",
    ],
    [
      "isel_ash",
      "Isel of the Ash Choir",
      1,
      2,
      1,
      3,
      "rites",
      "follower",
      "maraDraw",
      "Deployment: draw a card. Death or sacrifice: draw a card.",
      "Isel records the names of those the plague has taken, then sings them into the smoke.",
    ],
    [
      "torren_grey",
      "Torren Grey, the Last Shield",
      2,
      3,
      2,
      6,
      "sentinel",
      "infantry",
      "maraGuard",
      "Guard. Deployment: gain 2 armor on this unit.",
      "Torren survived three sieges by refusing to leave the last man behind.",
    ],
    [
      "nara_fen",
      "Nara Fen, Wolf-Sister",
      3,
      2,
      1,
      4,
      "handler",
      "handler",
      "maraPack",
      "Handler. Deployment: strengthen each allied beast by +1 attack.",
      "Nara trusts the wolves that follow her more than any contract written by men.",
    ],
  ];
  for (const [id, name, company, cost, atk, hp, img, role, entry, description, lore] of named) {
    troop(id, name, cost, atk, hp, img, role, {
      company,
      rare: true,
      named: true,
      entry,
      text: description,
      guard: entry === "maraGuard",
      handler: role === "handler",
      death: id === "isel_ash" ? "draw" : undefined,
    });
    CARD_LORE[id] = lore;
    CARD_ART[id] = EMBEDDED_ASSETS[img];
    REWARDS[company].push(id);
  }
  const TS_NAMED_IDS = new Set(named.map((row) => row[0]));
  function tsNamedOwned(id) {
    return TS_NAMED_IDS.has(id) && !!R && (R.namedAcquired?.includes(id) || R.deck.includes(id));
  }
  function tsNamedMark(id) {
    if (!R || !TS_NAMED_IDS.has(id)) return;
    R.namedAcquired = R.namedAcquired || [];
    if (!R.namedAcquired.includes(id)) R.namedAcquired.push(id);
  }
  function tsNamedAvailable(ids) {
    return ids.filter((id) => !tsNamedOwned(id));
  }
  /* Reward/shop code runs in the global script; expose the named-unit guards there. */
  window.tsNamedOwned = tsNamedOwned;
  window.tsNamedMark = tsNamedMark;
  window.tsNamedAvailable = tsNamedAvailable;
  const baseSummon = summon;
  summon = function (id) {
    const success = baseSummon(id);
    if (!success || !B) return success;
    if (id === "isel_ash") draw(1);
    if (id === "torren_grey") tsGrantArmor(2);
    if (id === "nara_fen") B.allies.filter((u) => u.id !== id && C[u.id].beast).forEach((u) => u.atk++);
    return success;
  };
  const baseSummonForBeasts = summon;
  summon = function (id) {
    const success = baseSummonForBeasts(id);
    if (success && B && C[id].beast && B.allies.some((u) => u.id === "nara_fen"))
      B.allies[B.allies.length - 1].atk++;
    return success;
  };
  /* Existing event structure remains intact; a recruit is an alternative to the deserter reward. */

  window.resolveNamedRecruit = function () {
    if (
      !R ||
      !R.active ||
      R.active.type !== "event" ||
      (R.act + R.active.lane) % 3 !== 2 ||
      tsNamedOwned("mara_vesk")
    )
      return;
    R.deck.push("mara_vesk");
    tsNamedMark("mara_vesk");
    discover("mara_vesk");
    R.journal.push("Mara Vesk joined the company on the road.");
    completeStop();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-double-click-piles-behavior
   ════════════════════════════════════════════════════════════════════ */
(function () {
  let lastUnit = null,
    lastTime = 0;
  const originalAllyTarget = allyTarget;
  allyTarget = function (i) {
    if (!B || !B.allies || !B.allies[i]) return originalAllyTarget(i);
    const unit = B.allies[i],
      now = Date.now();
    // First click selects; second quick click on the SAME unit attacks the commander.
    // Do not hijack clicks while targeting a card effect.
    if (!targeting && unit.ready && lastUnit === unit.uid && now - lastTime < 430) {
      lastUnit = null;
      lastTime = 0;
      attack = i;
      return enemyTarget(-1); // Uses existing Guard restrictions and attack resolution.
    }
    lastUnit = unit.uid;
    lastTime = now;
    return originalAllyTarget(i);
  };
  window.tsShowBattlePile = function (which) {
    if (!B) return;
    const discard = which === "discard";
    const ids = discard ? B.discard : B.pile;
    const counts = new Map();
    for (const id of ids) if (C[id]) counts.set(id, (counts.get(id) || 0) + 1);
    const sorted = [...counts].sort(([a], [b]) => C[a].name.localeCompare(C[b].name) || a.localeCompare(b));
    const gallery = sorted
      .map(
        ([id, count]) =>
          `<div class="ts-pile-gallery-item">${card(id)}${count > 1 ? `<span class="ts-pile-copies" aria-label="${count} copies">×${count}</span>` : ""}</div>`,
      )
      .join("");
    modal(
      `<h2>${discard ? "Discard pile" : "Draw pile"} · ${ids.length} ${ids.length === 1 ? "card" : "cards"}</h2><p class="hint">${discard ? "Cards return to your draw pile when it is empty." : "Cards are shown alphabetically. Draw order is hidden."}</p>${gallery ? `<div class="ts-pile-gallery">${gallery}</div>` : "<p>No cards here.</p>"}`,
      true,
    );
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-battle-render-postprocessing-v14
   ════════════════════════════════════════════════════════════════════ */
/* Single ordered post-render pipeline. Battle logic and rendering remain in the
   original game; this layer handles only secondary UI placement and persistence. */
(function () {
  function updateRelicPosition(battle) {
    const relics = battle.querySelector(":scope > .owned-relics");
    const bar = battle.querySelector(":scope > .battlebar");
    if (!relics || !bar) return;
    const vitals = bar.querySelector(".player-vitals");
    if (vitals) vitals.appendChild(relics);
  }
  function updateCaptainControls(battle) {
    const bar = battle.querySelector(":scope > .battlebar");
    if (!bar) return;
    const hp = bar.querySelector("strong");
    if (hp && !bar.querySelector(".ts-captain-gold")) {
      const gold = document.createElement("div");
      gold.className = "ts-captain-gold";
      gold.textContent = "◈ " + R.gold + " gold · Act " + (R.act + 1) + "/3";
      hp.insertAdjacentElement("afterend", gold);
    }
    if (!bar.querySelector(".ts-battle-navigation")) {
      const brand = document.createElement("div");
      brand.className = "ts-battle-brand";
      brand.textContent = "✣ TALES OF TSARAGOR";
      const nav = document.querySelector("body > header nav");
      const buttons = document.createElement("div");
      buttons.className = "ts-battle-navigation";
      if (nav) {
        for (const btn of nav.querySelectorAll("button")) {
          const copy = btn.cloneNode(true);
          if (copy.id) copy.removeAttribute("id");
          copy.onclick = btn.onclick;
          buttons.appendChild(copy);
        }
      }
      bar.appendChild(brand);
      bar.appendChild(buttons);
    }
  }
  function updatePiles(battle) {
    if (!B) return;
    battle.querySelectorAll(".ts-attack-commander").forEach((el) => el.remove());
    const rail = document.createElement("div");
    rail.className = "ts-pile-rail";
    battle.appendChild(rail);
    for (const [which, label, symbol] of [
      ["discard", "DISCARD", "↶"],
      ["draw", "DECK", "▤"],
    ]) {
      const el = document.createElement("div");
      el.className = "ts-pile-dock ts-" + which;
      const count = which === "discard" ? B.discard.length : B.pile.length;
      el.innerHTML =
        '<button type="button" onclick="tsShowBattlePile(\'' +
        which +
        '\')" aria-label="Inspect ' +
        label.toLowerCase() +
        " pile, " +
        count +
        ' cards"><span class="ts-pile-symbol">' +
        symbol +
        "</span><small>" +
        label +
        '</small><span class="ts-pile-count">' +
        count +
        " cards</span></button>";
      rail.appendChild(el);
    }
  }
  TS_RENDER.battle.step("battle-render-postprocessing-v14", {
    after() {
    const battle = document.querySelector(".battle.act-battle");
    if (!battle) {
      document.body.classList.remove("ts-battle-screen");
      return;
    }
    updateRelicPosition(battle);
    document.body.classList.add("ts-battle-screen");
    updateCaptainControls(battle);
    updatePiles(battle);
    if (B && screen === "battle") save();
  }
  });
  const app = document.getElementById("app");
  if (app) {
    const observer = new MutationObserver(function () {
      if (!document.querySelector(".battle.act-battle")) document.body.classList.remove("ts-battle-screen");
    });
    observer.observe(app, { childList: true });
  }
})();

/* ════════════════════════════════════════════════════════════════════
   ts-reward-direct-selection-v4
   ════════════════════════════════════════════════════════════════════ */
// Direct pointer handling runs before click/hover preview interception.
// Click is retained for keyboard and accessibility, but the pointer guard prevents duplicates.
var tsRewardPointerHandled = new WeakSet();
function tsRewardCommit(kind, id, btn) {
  if (!R || !R.reward || !btn || !btn.isConnected) return;
  if (kind === "card") {
    if (R.reward.stage === "trinket" || R.reward.stage === "champion" || !R.reward.ids.includes(id)) return;
    if (tsNamedOwned(id)) {
      toast("This mercenary is already recruited. Choose another reward.");
      return;
    }
    chooseReward(id);
  } else if (kind === "trinket") {
    if (R.reward.stage !== "trinket" || !R.reward.trinkets.includes(id)) return;
    chooseTrinket(id);
  }
}
function tsRewardPointer(event, kind, id) {
  if (event.button !== 0 && event.pointerType === "mouse") return;
  const btn = event.currentTarget;
  tsRewardPointerHandled.add(btn);
  tsRewardCommit(kind, id, btn);
}
function tsRewardClick(event, kind, id) {
  const btn = event.currentTarget;
  if (tsRewardPointerHandled.has(btn)) {
    event.preventDefault();
    return;
  }
  tsRewardCommit(kind, id, btn);
}

/* ════════════════════════════════════════════════════════════════════
   ts-expanded-road-encounters-v1
   ════════════════════════════════════════════════════════════════════ */
/* Tsaragor: encounter-exclusive rewards and meaningful road decisions. */
(function () {
  const specialCards = [];
  function unitCard(id, name, company, cost, atk, hp, img, role, text, extra = {}) {
    troop(id, name, cost, atk, hp, img, role, { company, rare: true, eventOnly: true, text, ...extra });
    CARD_LORE[id] = text + " Only found through a road encounter.";
    CARD_ART[id] = EMBEDDED_ASSETS[img];
    specialCards.push(id);
  }
  function tactic(id, name, company, cost, text, effect, img) {
    spell(id, name, cost, text, effect, img, { company, rare: true, eventOnly: true });
    CARD_LORE[id] = text + " A tactic learned on the road, never sold by quartermasters.";
    CARD_ART[id] = EMBEDDED_ASSETS[img];
    specialCards.push(id);
  }
  unitCard(
    "ts_oath_standard",
    "Oathbound Standard",
    0,
    2,
    1,
    6,
    "vow",
    "support",
    "Guard. Deployment: summon a Recruit immediately left and right, only if those positions are empty.",
    { guard: true, entry: "recruits" },
  );
  tactic(
    "ts_last_volley",
    "Last Light Volley",
    0,
    2,
    "Deal 3 damage to all enemy units.",
    "volley",
    "soldier",
  );
  unitCard(
    "ts_cinder_witness",
    "Cinder Witness",
    1,
    2,
    2,
    3,
    "rites",
    "follower",
    "Death or sacrifice: draw a card.",
    { death: "draw" },
  );
  tactic(
    "ts_blood_ledger",
    "The Blood Ledger",
    1,
    1,
    "Lose 3 health; draw 2 cards and gain 1 energy.",
    "bloodprice",
    "flesh",
  );
  unitCard(
    "ts_iron_remnant",
    "Iron Remnant",
    2,
    3,
    3,
    7,
    "vow",
    "veteran",
    "Guard. An old soldier whose shield bears no heraldry.",
    { guard: true },
  );
  tactic("ts_final_resolve", "The Last Oath", 2, 1, "Give an ally +2 attack for this battle.", "buff", "vow");
  unitCard(
    "ts_moon_hound",
    "Moon-Scarred Hound",
    3,
    2,
    3,
    4,
    "hound",
    "beast",
    "Gains +1 attack for each other deployed Wolf.",
    { beast: true, wolf: true, subtype: "Wolf" },
  );
  tactic(
    "ts_wild_covenant",
    "Wild Covenant",
    3,
    1,
    "Give a beast +1 attack and +3 health. Requires a living handler.",
    "bond",
    "hound",
  );
  tactic(
    "ts_crossroads",
    "Crossroads Stratagem",
    null,
    1,
    "Choose an enemy field. It and its neighbors are Vulnerable this turn (double damage).",
    "crossroads",
    "soldier",
  );
  tactic(
    "ts_ashen_salve",
    "Ashen Salve",
    null,
    2,
    "Give an allied unit Hunt and Devour (2) for the battle. Exhaust.",
    "ashenSalve",
    "flesh",
  );
  C.ts_ashen_salve.exhaust = true;
  tactic(
    "ts_broken_shield",
    "Broken Shield Drill",
    null,
    1,
    "Give an allied unit Guard for the battle and 2 Armor.",
    "armor",
    "vow",
  );
  Object.assign(C.ts_broken_shield, { amount: 2, giveGuard: true });
  tactic("ts_ration_book", "Ration Book", null, 1, "Heal an allied unit for 2.", "fielddressing", "soldier");
  C.ts_ration_book.amount = 2;

  // Illustrated event-only cards and illustrated encounter backdrops.
  EMBEDDED_ASSETS["ts_oath_standard"] = "assets/a01da78fd42a.jpg";
  EMBEDDED_ASSETS["ts_last_volley"] = "assets/202ef9966ef7.jpg";
  EMBEDDED_ASSETS["ts_cinder_witness"] = "assets/d0948dd5de86.jpg";
  EMBEDDED_ASSETS["ts_blood_ledger"] = "assets/0ee8c851b247.jpg";
  EMBEDDED_ASSETS["ts_iron_remnant"] = "assets/18431f6d546b.jpg";
  EMBEDDED_ASSETS["ts_final_resolve"] = "assets/43312fc447c2.jpg";
  EMBEDDED_ASSETS["ts_moon_hound"] = "assets/13d68992de39.jpg";
  EMBEDDED_ASSETS["ts_wild_covenant"] = "assets/7e7a386fbc09.jpg";
  EMBEDDED_ASSETS["ts_crossroads"] = "assets/ed2853a796a9.jpg";
  EMBEDDED_ASSETS["ts_ashen_salve"] = "assets/a65d92da1f85.jpg";
  EMBEDDED_ASSETS["ts_broken_shield"] = "assets/c05c43a7fa78.jpg";
  EMBEDDED_ASSETS["ts_ration_book"] = "assets/06b028def0c5.jpg";
  EMBEDDED_ASSETS["ts_scene_0_0"] = "assets/714e65609ff6.jpg";
  EMBEDDED_ASSETS["ts_scene_0_1"] = "assets/bdbbdcb5d75a.jpg";
  EMBEDDED_ASSETS["ts_scene_0_2"] = "assets/88799dc7c9e5.jpg";
  EMBEDDED_ASSETS["ts_scene_0_3"] = "assets/fdc52836f635.jpg";
  EMBEDDED_ASSETS["ts_scene_0_4"] = "assets/ade80bebb9a8.jpg";
  EMBEDDED_ASSETS["ts_scene_1_0"] = "assets/a05590e67431.jpg";
  EMBEDDED_ASSETS["ts_scene_1_1"] = "assets/663b6a06738e.jpg";
  EMBEDDED_ASSETS["ts_scene_1_2"] = "assets/4e97e7e94bcb.jpg";
  EMBEDDED_ASSETS["ts_scene_1_3"] = "assets/93f941e640df.jpg";
  EMBEDDED_ASSETS["ts_scene_1_4"] = "assets/19e22fdd978e.jpg";
  EMBEDDED_ASSETS["ts_scene_2_0"] = "assets/183bb3fc80dc.jpg";
  EMBEDDED_ASSETS["ts_scene_2_1"] = "assets/8f928e966a09.jpg";
  EMBEDDED_ASSETS["ts_scene_2_2"] = "assets/6b6f2bf47219.jpg";
  EMBEDDED_ASSETS["ts_scene_2_3"] = "assets/2c78bd0dfcaf.jpg";
  EMBEDDED_ASSETS["ts_scene_2_4"] = "assets/82477193ee2b.jpg";
  C["ts_oath_standard"].img = "ts_oath_standard";
  CARD_ART["ts_oath_standard"] = EMBEDDED_ASSETS["ts_oath_standard"];
  C["ts_last_volley"].img = "ts_last_volley";
  CARD_ART["ts_last_volley"] = EMBEDDED_ASSETS["ts_last_volley"];
  C["ts_cinder_witness"].img = "ts_cinder_witness";
  CARD_ART["ts_cinder_witness"] = EMBEDDED_ASSETS["ts_cinder_witness"];
  C["ts_blood_ledger"].img = "ts_blood_ledger";
  CARD_ART["ts_blood_ledger"] = EMBEDDED_ASSETS["ts_blood_ledger"];
  C["ts_iron_remnant"].img = "ts_iron_remnant";
  CARD_ART["ts_iron_remnant"] = EMBEDDED_ASSETS["ts_iron_remnant"];
  C["ts_final_resolve"].img = "ts_final_resolve";
  CARD_ART["ts_final_resolve"] = EMBEDDED_ASSETS["ts_final_resolve"];
  C["ts_moon_hound"].img = "ts_moon_hound";
  CARD_ART["ts_moon_hound"] = EMBEDDED_ASSETS["ts_moon_hound"];
  C["ts_wild_covenant"].img = "ts_wild_covenant";
  CARD_ART["ts_wild_covenant"] = EMBEDDED_ASSETS["ts_wild_covenant"];
  C["ts_crossroads"].img = "ts_crossroads";
  CARD_ART["ts_crossroads"] = EMBEDDED_ASSETS["ts_crossroads"];
  C["ts_ashen_salve"].img = "ts_ashen_salve";
  CARD_ART["ts_ashen_salve"] = EMBEDDED_ASSETS["ts_ashen_salve"];
  C["ts_broken_shield"].img = "ts_broken_shield";
  CARD_ART["ts_broken_shield"] = EMBEDDED_ASSETS["ts_broken_shield"];
  C["ts_ration_book"].img = "ts_ration_book";
  CARD_ART["ts_ration_book"] = EMBEDDED_ASSETS["ts_ration_book"];
  const specialRelics = {
    ts_crowsign: {
      name: "Crow-Signed Contract",
      text: "At the start of each battle, gain 1 extra energy on the first turn.",
      eventOnly: true,
    },
    ts_bonewhistle: {
      name: "Bone Whistle",
      text: "The first beast deployed each battle gains +2 attack.",
      eventOnly: true,
    },
    ts_votive: {
      name: "Votive of the Nameless",
      text: "Your first sacrifice each battle draws 2 cards.",
      eventOnly: true,
    },
    ts_ironseal: {
      name: "Seal of the Unbroken",
      text: "At the start of each battle, grant 5 armor to your first deployed unit.",
      eventOnly: true,
    },
    ts_roadtithe: {
      name: "Tollkeeper’s Purse",
      text: "Each battle victory awards 6 additional gold.",
      eventOnly: true,
    },
    ts_wolfglass: {
      name: "Wolfglass Charm",
      text: "Draw 2 extra cards on the first turn of each battle.",
      eventOnly: true,
    },
  };
  Object.assign(T, specialRelics);
  PORTRAIT_ART["t_ts_crowsign"] = "assets/8a1e2429b671.webp";
  PORTRAIT_ART["t_ts_bonewhistle"] = "assets/7314d32526bc.webp";
  PORTRAIT_ART["t_ts_votive"] = "assets/f63469eeb4af.webp";
  PORTRAIT_ART["t_ts_ironseal"] = "assets/e7bdea63f578.webp";
  PORTRAIT_ART["t_ts_roadtithe"] = "assets/1c6333ed9ef8.webp";
  PORTRAIT_ART["t_ts_wolfglass"] = "assets/0202ce5de5b6.webp";

  // Never offer encounter-exclusive prizes through ordinary victory, elite, or shop pools.
  for (let i = 0; i < REWARDS.length; i++)
    REWARDS[i] = REWARDS[i].filter((id) => !NAMED.includes(id) && !C[id]?.eventOnly);
  const baseTrinketPool = trinketPool;
  trinketPool = function () {
    return baseTrinketPool().filter((id) => !T[id].eventOnly);
  };
  const baseChoices = cardChoices;
  cardChoices = function (rare = false) {
    return baseChoices(rare).filter((id) => !NAMED.includes(id) && !C[id]?.eventOnly);
  };
  const oldShop = shop;
  shop = function () {
    if (R?.active?.type === "shop" && R.active.stock)
      R.active.stock = R.active.stock.filter((id) => !NAMED.includes(id) && !C[id]?.eventOnly);
    oldShop();
  };
  const oldBuy = buy;
  buy = function (id) {
    if (NAMED.includes(id) || C[id]?.eventOnly)
      return toast("This card can only be found during a road encounter.");
    oldBuy(id);
  };
  const oldChoose = chooseReward;
  chooseReward = function (id) {
    if (id && (NAMED.includes(id) || C[id]?.eventOnly))
      return toast("This card can only be found during a road encounter.");
    oldChoose(id);
  };
  // Older runs may have legacy stock; remove it safely.
  const TS_ENCOUNTER_SCENES = {
    "The Tollkeeper’s Ledger": "assets/5594692be94c.jpg",
    "A Company at the Ford": "assets/5ffb4ba335d3.jpg",
    "The Gallows Orchard": "assets/ac20c7d252a4.jpg",
    "The Crow-Marked Caravan": "assets/bd7dbef4783e.jpg",
    "The Border Shrine": "assets/542df4626539.jpg",
    "The Field of Unburied Names": "assets/813342b59a04.jpg",
    "The Burning Apothecary": "assets/7535a362201e.jpg",
    "The Broken Standard": "assets/15f6d98f254d.jpg",
    "The Bone Whistle": "assets/1d47ae172292.jpg",
    "The Last Quartermaster": "assets/adcfc615c36a.jpg",
    "The Procession Without Bells": "assets/5bb012a5e797.jpg",
    "The Abbey’s Last Watch": "assets/448f6bc6c41e.jpg",
    "The Choir Beneath the Marsh": "assets/336bbd468a73.jpg",
    "The Unlit Chapel": "assets/6282b220a605.jpg",
    "The Grave of the Nameless": "assets/f58f119d5372.jpg",
    "Mara Vesk — The Standardless": "assets/1d3a1a1ddec4.jpg",
    "Isel — The Ash Choir": "assets/8cf3300d3eab.jpg",
    "Torren Grey — The Last Shield": "assets/a77029a98aa3.jpg",
    "Nara Fen — Wolf-Sister": "assets/5d8c1d31a6cf.jpg",
  };
  window.TS_ENCOUNTER_SCENES = TS_ENCOUNTER_SCENES;
  const actNames = TS_DATA.acts.map((a) => a.short);
  const encounterBook = [
    [
      [
        "The Tollkeeper’s Ledger",
        "A ruined tollhouse holds a register of extorted villages. Its last keeper offers a bargain.",
        [
          ["Burn the ledger · gain 20 gold, lose 4 health", { gold: 20, hp: -4 }],
          ["Keep the evidence · gain a neutral tactic", { card: "ts_crossroads" }],
          [
            "Seize the hidden strongbox · gain a rare trinket, lose 8 health",
            { trinket: "ts_roadtithe", hp: -8 },
          ],
        ],
      ],
      [
        "A Company at the Ford",
        "Stranded sellswords ask you to choose who gets across before nightfall.",
        [
          ["Escort the wounded · heal 10", { hp: 10 }],
          ["Take their abandoned standard · exclusive company card", { faction: true }],
          ["Demand a crossing toll · gain 30 gold, lose 5 health", { gold: 30, hp: -5 }],
        ],
      ],
      [
        "The Gallows Orchard",
        "A deserter hangs above a chest of army pay. A watchman begs you not to disturb the dead.",
        [
          ["Cut the deserter down · gain 5 maximum health", { max: 5 }],
          ["Claim the army pay · gain 26 gold", { gold: 26 }],
          ["Search his effects · gain a neutral defensive card", { card: "ts_broken_shield" }],
        ],
      ],
      [
        "The Crow-Marked Caravan",
        "A trader sells a contract signed in black wax. The seal is warm to the touch.",
        [
          ["Buy the contract · 16 gold, unique trinket", { cost: 16, trinket: "ts_crowsign" }],
          ["Steal the wagon’s supplies · lose 6 health, gain 22 gold", { hp: -6, gold: 22 }],
          ["Treat the wounded teamsters · gain a neutral healing card", { card: "ts_ashen_salve" }],
        ],
      ],
      [
        "The Border Shrine",
        "An abandoned roadside shrine has one candle still burning.",
        [
          ["Leave an offering · 10 gold, gain 8 maximum health", { cost: 10, max: 8 }],
          ["Take the votive · unique trinket, lose 7 health", { hp: -7, trinket: "ts_votive" }],
          ["Make camp beneath its arch · heal 12", { hp: 12 }],
        ],
      ],
    ],
    [
      [
        "The Field of Unburied Names",
        "A regiment lies unburied. The paymaster survived with the wages of the dead.",
        [
          ["Bury the fallen · heal 12", { hp: 12 }],
          ["Claim the pay chest · 34 gold, lose 7 health", { gold: 34, hp: -7 }],
          ["Recover their last drill · exclusive company card", { faction: true }],
        ],
      ],
      [
        "The Burning Apothecary",
        "A surgeon offers her last bottles to the highest bidder.",
        [
          ["Purchase the salve · 12 gold, gain a neutral healing card", { cost: 12, card: "ts_ashen_salve" }],
          ["Carry the injured · heal 10 and lose 8 gold", { cost: 8, hp: 10 }],
          [
            "Raid the medicine wagon · gain a unique trinket, lose 6 health",
            { hp: -6, trinket: "ts_ironseal" },
          ],
        ],
      ],
      [
        "The Broken Standard",
        "Two rival captains demand that you pledge to one side of a hopeless war.",
        [
          ["Defend the retreat · lose 8 health, gain 35 gold", { hp: -8, gold: 35 }],
          ["Refuse both banners · gain 5 maximum health", { max: 5 }],
          ["Learn the enemy formation · gain a neutral tactic", { card: "ts_crossroads" }],
        ],
      ],
      [
        "The Bone Whistle",
        "A wolf circles a battlefield scavenger carrying a carved whistle.",
        [
          ["Buy the whistle · 20 gold, unique trinket", { cost: 20, trinket: "ts_bonewhistle" }],
          ["Feed the wolf · lose 5 health, gain exclusive company card", { hp: -5, faction: true }],
          ["Drive the scavenger away · gain 22 gold", { gold: 22 }],
        ],
      ],
      [
        "The Last Quartermaster",
        "A deserted supply depot still has one locked cellar.",
        [
          ["Break the lock · lose 6 health, gain 28 gold", { hp: -6, gold: 28 }],
          ["Preserve the stores · gain neutral rations card", { card: "ts_ration_book" }],
          ["Reforge the equipment · gain a company-exclusive card", { faction: true }],
        ],
      ],
    ],
    [
      [
        "The Procession Without Bells",
        "Silent penitents carry an empty reliquary through the mist.",
        [
          ["Walk with them · heal 10", { hp: 10 }],
          ["Open the reliquary · lose 8 health, gain a unique trinket", { hp: -8, trinket: "ts_wolfglass" }],
          ["Copy the forbidden litany · gain exclusive company card", { faction: true }],
        ],
      ],
      [
        "The Abbey’s Last Watch",
        "A lone sentinel guards the passage to a monastery no one remembers.",
        [
          ["Stand beside the sentinel · gain 6 maximum health", { max: 6 }],
          ["Take his iron seal · gain a unique trinket", { trinket: "ts_ironseal" }],
          ["Study his defense · gain a neutral armour card", { card: "ts_broken_shield" }],
        ],
      ],
      [
        "The Choir Beneath the Marsh",
        "You hear voices beneath the black water. Something offers a gift for a name.",
        [
          ["Give your own name · lose 9 health, gain exclusive company card", { hp: -9, faction: true }],
          ["Offer coin instead · pay 15 gold, gain a neutral tactic", { cost: 15, card: "ts_crossroads" }],
          ["Silence the choir · heal 8", { hp: 8 }],
        ],
      ],
      [
        "The Unlit Chapel",
        "An empty chapel contains a brazier, a purse, and a blood-stained book.",
        [
          ["Read the book · gain a company-exclusive card", { faction: true }],
          ["Take the purse · gain 30 gold, lose 6 health", { gold: 30, hp: -6 }],
          ["Light the brazier · heal 14", { hp: 14 }],
        ],
      ],
      [
        "The Grave of the Nameless",
        "A final grave lies at the end of a road that has no footprints.",
        [
          ["Leave a vow · gain 5 maximum health", { max: 5 }],
          ["Take the votive · unique trinket", { trinket: "ts_votive" }],
          ["Study the old war record · gain a neutral healing card", { card: "ts_ashen_salve" }],
        ],
      ],
    ],
  ];
  const factionByCompany = [
    ["ts_oath_standard", "ts_last_volley"],
    ["ts_cinder_witness", "ts_blood_ledger"],
    ["ts_iron_remnant", "ts_final_resolve"],
    ["ts_moon_hound", "ts_wild_covenant"],
  ];
  const namedStory = [
    [
      "Mara Vesk — The Standardless",
      "A disgraced banner bearer waits beside a pile of discarded colours. Garran Vale’s men are searching for her. She will not join a company that sells its wounded.",
    ],
    [
      "Isel — The Ash Choir",
      "An ash-stained singer tends plague victims in a burnt chapel. Sereth’s confessors have demanded her surrender.",
    ],
    [
      "Torren Grey — The Last Shield",
      "A veteran holds a ruined bridge alone. He asks you to rescue the last survivors of his company before he will march again.",
    ],
    [
      "Nara Fen — Wolf-Sister",
      "A handler shields her wolves from trappers. She offers her loyalty to whoever proves that beasts are more than tools.",
    ],
  ];
  function eventIndex() {
    const pool = encounterBook[R.act];
    const visits = R.route
      .flat()
      .filter((n) => n.done && Number.isInteger(n.eventIndex))
      .sort((a, b) => b.row - a.row)
      .slice(0, pool.length - 1);
    const recent = new Set(visits.map((n) => n.eventIndex));
    const options = pool.map((_, i) => i).filter((i) => !recent.has(i));
    return options[Math.floor(Math.random() * options.length)];
  }
  function rewardCard(id) {
    if (!id || !C[id]) return;
    R.deck.push(id);
    discover(id);
    R.journal.push("Found " + C[id].name + " in a road encounter.");
  }
  function rewardRelic(id) {
    if (!id || hasT(id)) return false;
    R.trinkets = R.trinkets || [];
    R.trinkets.push(id);
    M.seenTrinkets = M.seenTrinkets || [];
    if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
    R.journal.push("Found " + T[id].name + " in a road encounter.");
    return true;
  }
  function storyHtml(title, description, choices, tag = "ROADSIDE ENCOUNTER") {
    screen = "stop";
    header();
    const scene =
      window.TS_ENCOUNTER_SCENES?.[title] || EMBEDDED_ASSETS["ts_scene_" + R.act + "_" + eventIndex()];
    $("#app").innerHTML = stopHTML(
      tag,
      title,
      description,
      choices
        .map((c, i) => `<button type="button" onclick="tsChooseEncounter(${i})">${c[0]}</button>`)
        .join(""),
    );
    const el = $(".journey-stop");
    if (el && scene) {
      el.classList.add("ts-illustrated-encounter");
      if (title.includes(" — ")) el.classList.add("ts-named-portrait-scene");
      // Resolve against the page: a relative url() inside a CSS variable would otherwise
      // be resolved against the stylesheet in css/, where the art folder is not.
      el.style.setProperty("--ts-encounter-scene", `url("${new URL(scene, document.baseURI).href}")`);
    }
  }
  window.tsChooseEncounter = function (i) {
    if (!R?.active || R.active.type !== "event") return;
    const n = R.active,
      entry = n.tsEvent,
      choice = entry?.choices?.[i];
    if (!choice) return;
    const eff = choice[1];
    if (eff.cost && R.gold < eff.cost) return toast("You need " + eff.cost + " gold for this choice.");
    if (eff.named) {
      const id = NAMED[R.company];
      if (tsNamedOwned(id)) return toast("This mercenary has already joined you.");
      rewardCard(id);
      tsNamedMark(id);
      R.namedEncounterDone = true;
      R.journal.push("Recruited " + C[id].name + " through an encounter.");
    } else {
      if (eff.cost) R.gold -= eff.cost;
      if (eff.gold) R.gold += eff.gold;
      if (eff.max) {
        R.max += eff.max;
        R.hp += eff.max;
      }
      if (eff.hp) R.hp = Math.max(1, Math.min(R.max, R.hp + eff.hp));
      if (eff.card) rewardCard(eff.card);
      if (eff.faction) rewardCard(factionByCompany[R.company][(n.row + n.lane) % 2]);
      if (eff.trinket) {
        if (!rewardRelic(eff.trinket)) {
          R.gold += 16;
          R.journal.push("Already owned the offered trinket; recovered 16 gold instead.");
        }
      }
      if (eff.skipNamed) R.namedEncounterDone = true;
    }
    R.journal.push("Encounter: " + entry.title + " — " + choice[0].split(" · ")[0]);
    completeStop();
  };
  eventStop = function () {
    if (!R?.active || R.active.type !== "event") return;
    const n = R.active;
    if (!n.tsEvent) {
      const namedId = NAMED[R.company];
      if (canMeetMercenary() && (n.mercenary || !R.route[0][0].randomizedRoute)) {
        const story = namedStory[R.company];
        n.tsEvent = {
          title: story[0],
          description: story[1],
          choices: [
            ["Help them and recruit " + C[namedId].name + " · unique named mercenary", { named: true }],
            ["Accept their payment and leave · 28 gold, forgo recruitment", { gold: 28, skipNamed: true }],
            ["Tend the survivors instead · heal 12, forgo recruitment", { hp: 12, skipNamed: true }],
          ],
          tag: "A FATEFUL MEETING",
        };
      } else {
        n.eventIndex = eventIndex();
        const e = encounterBook[R.act][n.eventIndex];
        n.tsEvent = {
          title: e[0],
          description: e[1],
          choices: e[2],
          tag: actNames[R.act].toUpperCase() + " · ROAD ENCOUNTER",
        };
      }
      save();
    }
    storyHtml(n.tsEvent.title, n.tsEvent.description, n.tsEvent.choices, n.tsEvent.tag);
  };
  // Ensure new event relics actually do what their descriptions promise.
  window.TS_DEV_ENCOUNTER_BOOK = encounterBook;
  window.TS_DEV_NAMED_STORY = namedStory;
  const oldNewTurn = newTurn;
  newTurn = function () {
    oldNewTurn();
    if (!B) return;
    if (B.turn === 1) {
      if (tsOldT("ts_crowsign")) B.energy++;
      if (tsOldT("ts_ironseal")) tsGrantArmor(5);
      if (tsOldT("ts_wolfglass")) draw(2);
    }
  };
  const oldSummon = summon;
  summon = function (id) {
    const before = B?.allies?.length || 0;
    const ok = oldSummon(id);
    if (ok && B && B.allies.length > before && C[id]?.beast && tsOldT("ts_bonewhistle") && !B.tsWhistleUsed) {
      B.allies[B.allies.length - 1].atk += 2;
      B.tsWhistleUsed = true;
    }
    return ok;
  };
  const oldBeginBattle = beginBattle;
  beginBattle = function () {
    oldBeginBattle();
    if (B) B.tsWhistleUsed = false;
  };
  const oldSacrifice = sacrifice;
  sacrifice = function (u) {
    const count = B?.sacrifices || 0;
    oldSacrifice(u);
    if (B && tsOldT("ts_votive") && B.sacrifices > count && !B.tsVotiveUsed) {
      draw(2);
      B.tsVotiveUsed = true;
    }
  };
  const oldVictory = victory;
  victory = function () {
    if (R && tsOldT("ts_roadtithe")) R.gold += 6;
    oldVictory();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-codex-navigation-v2
   ════════════════════════════════════════════════════════════════════ */
(function () {
  window.tsCompanyHeraldry = [
    "assets/a067e6b805eb.jpg",
    "assets/b0d628f1c918.jpg",
    "assets/42648a34f851.jpg",
    "assets/ed112219a565.jpg",
  ];
  const previousCodex = codex;
  const tabs = [
    ["cards", "Cards"],
    ["companies", "Companies & Captains"],
    ["heroes", "Heroes & Villains"],
    ["trinkets", "Trinkets"],
    ["enemies", "Enemies"],
  ];
  const factionLabels = ["Murrow's Wings", "The Scarlet Plague", "The Forsaken", "Beastmasters"];
  let currentFaction = "all";
  function nav(tab) {
    return `<div class="ts-codex-main"><div class="codex-tabs">${tabs.map(([id, label]) => `<button class="${tab === id ? "active" : ""}" onclick="codex('${id}')">${label}</button>`).join("")}</div></div>`;
  }
  function factionOf(id) {
    const c = C[id];
    if (!c) return -1;
    if (typeof c.company === "number") return c.company;
    if (typeof c.faction === "number") return c.faction;
    for (let i = 0; i < 4; i++)
      if (
        (REWARDS[i] || []).includes(id) ||
        ((DECKS[i] || []).includes(id) && !(DECKS.filter((d) => d.includes(id)).length > 1))
      )
        return i;
    return -1;
  }
  function cards(faction) {
    if (faction !== undefined) currentFaction = faction;
    const ids = Object.keys(C).filter((id) => id !== "free_recruit" && !C[id].enemy && !C[id].tsGhost); // the bells' ghosts are a surprise, not a card to collect
    const counts = ["all", "0", "1", "2", "3", "neutral"].map(
      (k) =>
        ids.filter((id) => k === "all" || (k === "neutral" ? factionOf(id) < 0 : factionOf(id) === Number(k)))
          .length,
    );
    const keys = ["all", "0", "1", "2", "3", "neutral"];
    const labels = ["All Cards", ...factionLabels, "Neutral"];
    const selected = keys.includes(String(currentFaction)) ? String(currentFaction) : "all";
    const shown = ids.filter(
      (id) =>
        selected === "all" ||
        (selected === "neutral" ? factionOf(id) < 0 : factionOf(id) === Number(selected)),
    );
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex · Cards</h2>${nav("cards")}<div class="ts-codex-factions">${keys.map((k, i) => `<button class="${selected === k ? "active" : ""}" onclick="codexCardsFaction('${k}')">${labels[i]} · ${counts[i]}</button>`).join("")}</div><div class="ts-codex-content"><p>${shown.length} cards · ${labels[keys.indexOf(selected)]}. Discoveries persist between runs.</p><div class="grid">${shown.map((id) => ((window.tsCodexSeenCard ? window.tsCodexSeenCard(id) : window.tsDevFullLibrary === true || M.seen.includes(id)) ? (hasUpgradePaths(id) ? codexUpgradeCard(id) : card(id)) : `<div class="card ts-undiscovered-card"><div class="ts-unknown-mark">?</div><h3>Undiscovered</h3><div class="ts-unknown-art">✦</div><div class="type">UNKNOWN CARD</div><div class="ts-unknown-copy">Discover this card during a run.</div></div>`)).join("")}</div></div>`,
      true,
    );
  }
  window.codexCardsFaction = function (f) {
    cards(f);
  };
  codex = function (tab = "cards") {
    if (tab === "cards") {
      cards();
      return;
    }
    previousCodex(tab);
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog) return;
    const existing = dialog.querySelector(".codex-tabs");
    if (existing) {
      existing.outerHTML = nav(tab);
    } else {
      const back = [...dialog.querySelectorAll("button")].find(
        (b) => b.textContent.trim() === "Back to cards",
      );
      if (back) back.remove();
      const title = dialog.querySelector("h2");
      if (title) title.insertAdjacentHTML("afterend", nav(tab));
    }
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-profile-tracker
   ════════════════════════════════════════════════════════════════════ */
/* Persistent player statistics; entirely separate from run saves and Codex discoveries. */
(function () {
  "use strict";
  const empty = () => ({
    runs: 0,
    completed: 0,
    wins: 0,
    battles: 0,
    cardsPlayed: 0,
    companies: [0, 0, 0, 0],
    cards: {},
    captains: {},
    firstRunAt: 0,
  });
  function load() {
    return Object.assign(empty(), TS_STORE.get("profile"));
  }
  let stats = load();
  function store() {
    TS_STORE.set("profile", stats);
  }
  function testing() {
    return (
      document.body.classList.contains("ts-dev-active") || !!window.tsDevActive || !!window.tsDeveloperMode
    );
  }
  const oldMenu = menu;
  menu = function () {
    const result = oldMenu.apply(this, arguments);
    const buttons = document.querySelector(".menu-buttons");
    if (buttons && !buttons.querySelector(".ts-profile-menu-button")) {
      const b = document.createElement("button");
      b.className = "ts-profile-menu-button";
      b.innerHTML = "Profile <span>IV →</span>";
      b.onclick = () => window.tsProfile();
      const historyButton = [...buttons.querySelectorAll("button")].find((el) =>
        el.textContent.includes("Run History"),
      );
      if (historyButton) buttons.insertBefore(b, historyButton);
      else buttons.appendChild(b);
    }
    return result;
  };
  TS_EVENTS.on("run:start", ({ company, captain }) => {
    if (testing()) return;
    stats.runs++;
    stats.companies[company] = (stats.companies[company] || 0) + 1;
    const key = company + ":" + captain;
    stats.captains[key] = (stats.captains[key] || 0) + 1;
    if (!stats.firstRunAt) stats.firstRunAt = Date.now();
    store();
  });
  const oldPay = pay;
  pay = function (i) {
    const id = B && B.hand && B.hand[i];
    const result = oldPay.apply(this, arguments);
    if (id && result === id && !testing()) {
      stats.cardsPlayed++;
      stats.cards[id] = (stats.cards[id] || 0) + 1;
      store();
    }
    return result;
  };
  TS_EVENTS.on("battle:won", () => {
    if (testing()) return;
    stats.battles++;
    store();
  });
  TS_EVENTS.on("run:ending", ({ win, wasOver, company }) => {
    if (wasOver || typeof company !== "number" || testing()) return;
    stats.completed++;
    if (win) stats.wins++;
    store();
  });
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  function profile() {
    screen = "profile";
    closeModal();
    header();
    const historic = Array.isArray(M.history) ? M.history : [];
    const runs = Math.max(stats.runs, historic.length),
      finished = Math.max(stats.completed, historic.length);
    const wins = Math.max(stats.wins, historic.filter((h) => h.win).length);
    const companyCounts = CO.map((c, i) =>
      Math.max(stats.companies[i] || 0, historic.filter((h) => h.company === i).length),
    );
    const totalCompany = companyCounts.reduce((a, b) => a + b, 0);
    const favIndex = companyCounts.indexOf(Math.max(...companyCounts));
    const mostPlayed = Object.entries(stats.cards)
      .filter(([id, n]) => C[id] && n > 0)
      .sort((a, b) => b[1] - a[1])[0];
    const awards = [
      ["first", "First Contract", "Begin your first mercenary run.", runs >= 1, "⚑"],
      ["veteran", "Seasoned Commander", "Complete 5 expeditions.", finished >= 5, "⚔"],
      ["road", "Road-Worn", "Complete 20 expeditions.", finished >= 20, "✦"],
      ["victory", "The Road Endures", "Win a complete campaign.", wins >= 1, "♛"],
      ["champion", "Conqueror of Tsaragor", "Win 5 complete campaigns.", wins >= 5, "♜"],
      [
        "variety",
        "Four Standards",
        "Lead all four mercenary companies.",
        companyCounts.every((n) => n > 0),
        "❖",
      ],
      ["cards", "A Hand Well Played", "Play 100 cards across battles.", stats.cardsPlayed >= 100, "✧"],
      ["cards500", "Master Tactician", "Play 500 cards across battles.", stats.cardsPlayed >= 500, "✥"],
      ["battles", "Battle-Hardened", "Win 25 battles.", stats.battles >= 25, "⚒"],
    ];
    const achieved = awards.filter((a) => a[3]).length;
    const bars = CO.map(
      (c, i) =>
        `<div class="ts-profile-bar-row"><span>${esc(c.name)}</span><div class="ts-profile-bar"><span style="width:${totalCompany ? Math.round((companyCounts[i] / Math.max(...companyCounts)) * 100) : 0}%"></span></div><b>${companyCounts[i]}</b></div>`,
    ).join("");
    const favorite = totalCompany
      ? `<div class="ts-profile-feature">${window.tsCompanyHeraldry && window.tsCompanyHeraldry[favIndex] ? `<img src="${window.tsCompanyHeraldry[favIndex]}" alt="">` : ""}<div><small>MOST PLAYED COMPANY</small><br><strong>${esc(CO[favIndex].name)}</strong><p class="muted">${companyCounts[favIndex]} runs started</p></div></div>`
      : '<p class="muted">Begin a run to establish your favourite company.</p>';
    const cardFav = mostPlayed
      ? `<div class="ts-profile-feature"><img src="${CARD_ART[mostPlayed[0]] || EMBEDDED_ASSETS[C[mostPlayed[0]].img]}" alt=""><div><small>MOST PLAYED CARD</small><br><strong>${esc(C[mostPlayed[0]].name)}</strong><p class="muted">Played ${mostPlayed[1]} times</p></div></div>`
      : '<p class="muted">Play cards in battle to start tracking your favourites. Older plays were not recorded.</p>';
    $("#app").innerHTML =
      `<section class="ts-profile"><div class="ts-profile-top"><div><small>THE MERCENARY'S RECORD</small><h1>Player Profile</h1><p class="lead">Your history across the roads of Tsaragor.</p></div><button onclick="menu()">← Main Menu</button></div><div class="ts-profile-stats"><div class="ts-profile-stat"><small>RUNS STARTED</small><strong>${runs}</strong></div><div class="ts-profile-stat"><small>CAMPAIGNS WON</small><strong>${wins}</strong></div><div class="ts-profile-stat"><small>BATTLES WON</small><strong>${stats.battles}</strong></div><div class="ts-profile-stat"><small>CARDS PLAYED</small><strong>${stats.cardsPlayed}</strong></div></div><div class="ts-profile-grid"><div class="ts-profile-panel"><h2>Company Allegiance</h2>${favorite}${bars}</div><div class="ts-profile-panel"><h2>Favourite Card</h2>${cardFav}<p class="muted">Card usage counts successful plays, including deployed units. Tracking begins with this version.</p></div></div><div class="ts-profile-panel" style="margin-top:18px"><div class="ts-profile-top"><h2>Achievements</h2><small>${achieved} / ${awards.length} UNLOCKED</small></div><div class="ts-profile-achievements">${awards.map((a) => `<div class="ts-profile-achievement ${a[3] ? "" : "locked"}"><span class="symbol">${a[3] ? a[4] : "◇"}</span><div><b>${esc(a[1])}</b><p>${esc(a[2])}</p><small>${a[3] ? "UNLOCKED" : "LOCKED"}</small></div></div>`).join("")}</div></div><p class="muted">Past runs in the Chronicles of the Fallen contribute to historical run and victory totals where available. Detailed card plays, battles won, and new achievements are tracked from this update onward. Developer Mode does not contribute to your profile.</p></section>`;
  }
  window.tsProfile = profile;
})();
