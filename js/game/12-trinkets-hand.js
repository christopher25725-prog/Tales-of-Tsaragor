/* Tales of Tsaragor — js/game/12-trinkets-hand.js
   Trinkets v2, the hand rules (draw 3, keep 2), hand trinkets, trinket pictures.
   Part 12 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 19953–20760 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-trinkets-v2 — every trinket reworked and handled in one place
   ════════════════════════════════════════════════════════════════════
   Pools: road (common / rare), company, shop (merchant only), boss
   (trophies, strong with a drawback), heirloom (killed elites), event,
   contract and monster. (The old per-trinket checks are gone.)
   everything below reads R.trinkets directly. */
(function () {
  const own = (id) => !!R?.trinkets?.includes(id);
  const alive = () => (B?.allies || []).filter((u) => u.hp > 0);
  const foesA = () => (B?.foes || []).filter((u) => u.hp > 0);
  const K = (u) => u?.cardId || u?.id;
  const card = (u) => C[K(u)] || C[u?.id] || {};
  const isBeast = (u) => !!(C[u.id]?.beast || card(u).beast);
  const isWolf = (u) => !!(C[u.id]?.wolf || card(u).wolf);
  const isRecruit = (u) => u && (u.id === "free_recruit" || baseCardId(K(u)) === "recruit");
  const log = (t) => typeof addLog === "function" && addLog(t);
  const addHand = (id) => B.hand.length < HAND_MAX && B.hand.push(id);
  const armor = (u, n) => u && n > 0 && (u.armor = Math.min(20, (u.armor || 0) + n));
  const temp = (u, n) => {
    u.atk += n;
    u.rwTemp = (u.rwTemp || 0) + n;
  };
  const strongest = () => foesA().sort((a, b) => enemyAttack(b) - enemyAttack(a) || b.hp - a.hp)[0];
  const S = () => (B.tsTr ??= { deployedTurn: 0, turn: 0 });

  /* ── the catalogue ────────────────────────────────────────────────
     [id, name, text, pool, extra]   pool: common | rare | company:N | shop | boss:<bossId> | heirloom | event */
  const LIST = [
    // road · common
    ["paybook", "Quartermaster’s Paybook", "Every victory pays 8 extra gold.", "common"],
    ["bedroll", "Dry Bedroll", "Resting at an Inn heals 8 more health.", "common"],
    ["signet", "Traveller’s Signet", "Draw 2 extra cards at the start of your second turn in each battle.", "common"],
    ["boots", "Boots of the Vanguard", "The first unit you deploy each battle has Charge.", "common"],
    ["emberlantern", "Lantern of Borrowed Embers", "The first enemy unit you defeat each turn draws you a card.", "common"],
    ["purse", "Merchant’s Scale", "Merchants charge 15% less.", "common"],
    ["tr_flask", "Field Surgeon’s Flask", "Win a battle without losing a unit: heal 6 health.", "common"],
    ["tr_warhorn", "Cracked War Horn", "At the start of turn 3, all allies gain +2 Attack this turn.", "common"],
    // road · rare
    ["charm", "Cracked Gate Charm", "Once per battle, survive a killing blow at 1 health.", "rare"],
    ["mapseal", "Compass of the First Step", "Gain 1 extra energy on the first turn of each battle.", "rare"],
    ["hourglass", "The Stolen Moment", "At the start of turn 4, gain 2 energy and draw 2 cards.", "rare"],
    ["blackcoin", "The Employer’s Black Coin", "Every victory pays 15 extra gold, but costs 3 health (never below 1).", "rare"],
    ["tr_chest", "Iron-Bound Field Chest", "At the end of your turn you may keep up to 3 cards instead of 2.", "rare"],
    ["tr_whiteflag", "Torn White Flag", "The first time each battle your captain falls below half health, heal 10.", "rare"],
    // Murrow's Wings
    ["pennant", "Tattered Wing Pennant", "The first unit you deploy each turn gains +1 Health.", "company:0"],
    ["musterdrum", "Drum of the Third Rank", "The third unit you deploy in a turn refunds 1 energy.", "company:0"],
    ["formation", "Clasps of the Three Arms", "At the start of your turn, if three different unit roles stand, draw a card.", "company:0", { rare: true }],
    ["casualty", "Roll of the Missing", "The first unit that falls each battle is replaced by a Recruit in its slot.", "company:0", { rare: true }],
    // Ash Choir
    ["bowl", "Copper Offering Bowl", "Every sacrifice gives 2 Armor to each other ally.", "company:1"],
    ["candle", "Red Tallow Candle", "The first tactic costing 2 or more each turn draws you a card.", "company:1"],
    ["censer", "Censer of Hungry Prayers", "Your first sacrifice each turn draws 2 cards.", "company:1", { rare: true }],
    ["ashglass", "Hourglass of Red Ash", "Your third tactic each turn deals 3 damage to every enemy unit and their captain.", "company:1", { rare: true }],
    ["redmirror", "Mirror of the Next Vessel", "Each sacrifice stores +1/+1 for the next unit you deploy (up to +3/+3).", "company:1", { rare: true }],
    // Unbroken Oath
    ["whetstone", "Whetstone of the Exile", "The first unit you deploy each battle gains +2/+2.", "company:2"],
    ["badge", "Broken Service Badge", "At the start of your turn, if you have one or two units, the weakest gains 3 Armor.", "company:2"],
    ["duelmedal", "Medal of the Last Duel", "Last Stand: your only unit gains +3 Attack.", "company:2", { rare: true }],
    ["gravebell", "The Bell That Waits", "Once per battle, the first ally that would die survives at 1 Health.", "company:2", { rare: true }],
    // Beastmasters
    ["tag", "Carved Antler Token", "The first beast you deploy each battle gains +2/+2.", "company:3"],
    ["collar", "Pack Collar", "At the start of your turn, if two or more beasts stand, draw a card.", "company:3"],
    ["twinfang", "Fangs of the Running Pack", "Wolves you deploy while another Wolf stands can attack immediately.", "company:3", { rare: true }],
    ["oakheart", "Heartwood of the Old Den", "At the start of your turn, if exactly one beast stands, it heals 3 and gains +1 Attack.", "company:3", { rare: true }],
    // merchants only
    ["tr_lens", "Appraiser’s Lens", "Card rewards offer 4 cards instead of 3.", "shop"],
    ["tr_ledger", "Moneylender’s Ledger", "After each victory, gain 10% of the gold you carry (up to 20).", "shop"],
    ["tr_pack", "Peddler’s Pack", "Merchants stock 2 more cards and 1 more trinket.", "shop"],
    ["tr_rotgut", "Cheap Rotgut", "Gain 1 extra energy on your first two turns, but your captain starts each battle 5 health lower.", "shop"],
    ["tr_bribe", "Sealed Bribe", "Elite battles start with every enemy unit Snared.", "shop"],
    ["tr_sack", "The Hoarder’s Sack", "Keep every card at the end of your turn, but draw 1 fewer card each turn.", "shop"],
    // boss trophies — strong, with a cost
    ["tr_crown", "The Castellan’s Iron Crown", "Gain 1 extra energy every turn. Draw 1 fewer card each turn.", "boss:castellan"],
    ["tr_maw", "Black-Maw Fang Necklace", "Your units deal +1 damage. Resting at an Inn heals half as much.", "boss:matriarch"],
    ["tr_veil", "The Ashen Abbess’s Veil", "The first tactic you play each turn costs 0. Your maximum health is 10 lower.", "boss:abbess", { onGain: () => ((R.max -= 10), (R.hp = Math.min(R.hp, R.max))) }],
    ["tr_collector", "The Collector’s Ledger", "Every victory pays 25 extra gold. Merchants charge 25% more.", "boss:collector"],
    ["tr_marshal", "The Marshal’s Banner", "All your units have +2 Attack. Enemy units have +1 Attack.", "boss:marshal"],
    ["tr_kettle", "The Pitchmaster’s Kettle", "At the start of your turn, deal 1 damage to every unit, enemy and allied.", "boss:pitchmaster"],
    // event prizes
    ["ts_crowsign", "Crow-Signed Contract", "Elite battles pay 20 extra gold.", "event"],
    ["ts_bonewhistle", "Bone Whistle", "The first beast you deploy each battle gains +2 Attack and Charge.", "event"],
    ["ts_votive", "Votive of the Nameless", "Your first sacrifice each battle draws 2 cards and gains 1 energy.", "event"],
    ["ts_ironseal", "Seal of the Unbroken", "The first unit you deploy each battle gains 5 Armor.", "event"],
    ["ts_roadtithe", "Tollkeeper’s Purse", "Every merchant you visit pays you 15 gold.", "event"],
    ["ts_wolfglass", "Wolfglass Charm", "At the start of your turn, your Wolves heal 2.", "event"],
  ];
  // heirlooms: claimed by killing an elite; they carry the elite's style, some with a price
  const HEIR = {
    garran: ["garran_chain", "Broken Toll Chain", "All your units have Toll (1)."],
    maela: ["ts_token_maela", "Snare Kit", "At the start of each battle, Snare the strongest enemy unit."],
    orric: ["ts_token_orric", "Gatekeeper’s Iron Seal", "The first unit you deploy each battle gains Guard and 4 Armor."],
    rusk: ["ts_token_rusk", "Rusk’s Unpaid Ledger", "Recruits you deploy gain +1/+1. Each time a Recruit dies, lose 1 gold."],
    hessa: ["ts_token_hessa", "Scout’s Compass", "Fog never hides your road. Enemy units in the first wave of each battle have −1 Attack."],
    bram: ["ts_token_bram", "The Red Knife", "Last Stand: your only unit attacks twice each turn."],
    ysolda: ["ts_token_ysolda", "Supply Satchel", "Each battle, shuffle a Ration into your draw pile. Resting at an Inn heals 5 more."],
    corven: ["ts_token_corven", "Marshal’s Baton", "Rally: a unit you deploy next to another ally gains +1 Attack."],
    sereth: ["sereth_censer", "Cinder Confessor’s Censer", "Whenever you sacrifice an ally, deal 2 damage to every enemy unit."],
    dorran: ["ts_token_dorran", "Ashen Bulwark", "At the start of your turn, your Guard units gain 1 Armor."],
    kestrel: ["ts_token_kestrel", "Sapper’s Last Fuse", "At the start of each battle, plant Fuse (2) on the strongest enemy unit: 5 damage, 2 to its neighbours."],
    mirelle: ["ts_token_mirelle", "Torn Standard", "All your units have +1 Attack. Whenever an ally dies, your captain loses 2 health."],
    varric: ["ts_token_varric", "Rimefang’s Fang", "Wolves you deploy gain +1 Attack and Hunt."],
    tamsin: ["ts_token_tamsin", "Blood Ledger", "At the start of each battle: with 100 or more gold, gain 1 energy; otherwise lose 3 health."],
    halvek: ["ts_token_halvek", "Grond’s Claw", "Beasts you deploy gain +1/+2."],
    edris: ["ts_token_edris", "Pikewarden’s Pin", "Your Guard units have Toll (2)."],
    veska: ["veska_bell", "Cracked Hunter’s Bell", "Bounty (3): every enemy unit you defeat pays 3 gold."],
    motherwax: ["ts_token_motherwax", "Waxen Reliquary", "The first ally that dies each battle returns as a 1/1 wax copy."],
    othren: ["ts_token_othren", "Stitching Needle", "Once per turn, when an ally dies, your weakest other ally gains its Attack."],
    sistervale: ["ts_token_sistervale", "Choir Mask", "On your first turn and every third turn, Hymn the strongest enemy unit."],
    pale: ["ts_token_pale", "Confessor’s Seal", "At the start of your turn, destroy an enemy unit with 1 Health or less... or 2 if it is alone."],
    rhett: ["ts_token_rhett", "Grave Iron", "The first ally that dies each battle Rises."],
    alwen: ["ts_token_alwen", "Reliquary Key", "Merchant trinkets cost 30% less, and elites offer an extra trinket."],
    penitent: ["ts_token_penitent", "Penitent’s Cord", "At the start of your turn, your captain loses 1 health and all allies gain +1 Attack this turn."],
  };
  HEIR.pale[2] = "At the start of your turn, destroy an enemy unit with 2 Health or less.";
  const DEF = {};
  for (const [id, name, text, pool, extra] of LIST) DEF[id] = { name, text, pool, ...(extra || {}) };
  for (const [eid, [id, name, text]] of Object.entries(HEIR)) DEF[id] = { name, text, pool: "heirloom", elite: eid, rare: true };
  // write them into T (keeping existing art keys), retire anything not listed
  const KEEP = new Set(["ts_missing_pages", ...Object.keys(T).filter((id) => /^ts_t_/.test(id))]);
  for (const id of Object.keys(T)) if (!DEF[id] && !KEEP.has(id)) T[id].retired = true;
  for (const [id, d] of Object.entries(DEF)) {
    const company = /^company:/.test(d.pool) ? +d.pool.split(":")[1] : undefined;
    T[id] = Object.assign(T[id] || {}, {
      name: d.name,
      text: d.text,
      rare: !!(d.rare || ["rare", "boss", "heirloom", "shop"].includes(d.pool.split(":")[0])),
      company,
      eventOnly: d.pool !== "common" && d.pool !== "rare" && !/^company:/.test(d.pool),
      pool: d.pool,
      v2: true,
    });
    if (company === undefined) delete T[id].company;
    if (d.pool.startsWith("boss")) T[id].boss = d.pool.split(":")[1];
  }
  const FALLBACK = { tr_flask: "bedroll", tr_chest: "purse", tr_sack: "purse", tr_warhorn: "musterdrum", tr_whiteflag: "charm", tr_lens: "hourglass", tr_ledger: "paybook", tr_pack: "purse", tr_rotgut: "candle", tr_bribe: "blackcoin", tr_crown: "heirloom", tr_maw: "twinfang", tr_veil: "censer", tr_collector: "paybook", tr_marshal: "pennant", tr_kettle: "ashglass" };
  if (typeof PORTRAIT_ART !== "undefined") {
    const fb = { tr_flask: "t_bedroll", tr_warhorn: "t_musterdrum", tr_whiteflag: "t_charm", tr_lens: "t_hourglass", tr_ledger: "t_paybook", tr_pack: "t_purse", tr_rotgut: "t_candle", tr_bribe: "t_blackcoin", tr_crown: "t_heirloom", tr_maw: "t_twinfang", tr_veil: "t_censer", tr_collector: "t_paybook", tr_marshal: "t_pennant", tr_kettle: "t_ashglass" };
    for (const [id, k] of Object.entries(fb)) if (!PORTRAIT_ART["t_" + id]) PORTRAIT_ART["t_" + id] = PORTRAIT_ART[k];
  }
  // elite roster: heirloom names and texts for the fate screen and codex
  for (const e of window.tsEliteRoster || []) {
    const h = HEIR[e.id];
    if (!h) continue;
    e.relic = h[0];
    e.heirloom = h[1];
    e.heirloomEffect = h[2];
  }
  window.tsTrinketsV2 = DEF;

  /* ── pools ───────────────────────────────────────────────────────── */
  const poolOf = (id) => T[id]?.pool || "";
  trinketPool = function () {
    return Object.keys(T).filter((id) => {
      const t = T[id];
      if (!t.v2 || t.retired || own(id)) return false;
      if (t.pool === "common" || t.pool === "rare") return true;
      return t.pool === "company:" + R.company;
    });
  };
  window.trinketPool = trinketPool;
  const shopPool = () => Object.keys(DEF).filter((id) => poolOf(id) === "shop" && !own(id));
  // merchants: one merchant-only trinket plus road trinkets
  const priorShop = shop;
  shop = function () {
    if (R?.active?.type === "shop" && !R.active.stock) {
      R.active.tsTrStocked = true;
      const r = priorShop.apply(this, arguments);
      const extra = own("tr_pack") ? 1 : 0;
      const sp = shuffle(shopPool()).slice(0, 1);
      R.active.relicStock = [...new Set([...sp, ...shuffle(trinketPool()).slice(0, 1 + extra)])];
      if (own("tr_pack")) R.active.stock = [...R.active.stock, ...cardChoices(false).slice(0, 2)];
      if (own("ts_roadtithe")) {
        R.gold += 15;
        R.journal.push("The Tollkeeper’s Purse: 15 gold from the merchant.");
      }
      save();
      return priorShop.apply(this, arguments);
    }
    return priorShop.apply(this, arguments);
  };
  window.shop = shop;
  const trinketPrice = (id) => {
    let p = poolOf(id) === "shop" ? 60 : T[id]?.rare ? 55 : 40;
    if (own("ts_token_alwen")) p = Math.round(p * 0.7);
    return shopCost(p);
  };
  window.tsTrinketPrice = trinketPrice;
  buyTrinket = function (id) {
    if (!R.active || R.active.type !== "shop" || !R.active.relicStock?.includes(id) || own(id)) return;
    const c = trinketPrice(id);
    if (R.gold < c) return;
    R.gold -= c;
    window.tsSpentAtShop?.(c);
    gain(id);
    save();
    shop();
  };
  window.buyTrinket = buyTrinket;
  // prices on the merchant page follow trinketPrice
  const priorShop2 = shop;
  shop = function () {
    const r = priorShop2.apply(this, arguments);
    document.querySelectorAll("#app .road-stop-merchant .trinket-grid > div").forEach((d) => {
      const b = d.querySelector("button[onclick^=buyTrinket]");
      const id = b?.getAttribute("onclick").match(/'([^']+)'/)?.[1];
      if (!id) return;
      const c = trinketPrice(id);
      b.textContent = "Buy · " + c + " gold";
      b.disabled = R.gold < c;
      if (poolOf(id) === "shop") d.classList.add("tsr-shop-only");
    });
    return r;
  };
  window.shop = shop;
  const priorShopCost = shopCost;
  shopCost = function (n) {
    let c = priorShopCost.apply(this, arguments);
    if (own("purse")) c = Math.ceil(c * 0.85);
    if (own("tr_collector")) c = Math.ceil(c * 1.25);
    return c;
  };
  window.shopCost = shopCost;
  function gain(id) {
    if (!T[id] || own(id)) return;
    R.trinkets.push(id);
    M.seenTrinkets = M.seenTrinkets || [];
    if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
    DEF[id]?.onGain?.();
  }
  window.tsGainTrinket = gain;
  const priorChooseT = chooseTrinket;
  chooseTrinket = function (id) {
    const had = id && own(id);
    const r = priorChooseT.apply(this, arguments);
    if (id && !had && own(id)) DEF[id]?.onGain?.();
    return r;
  };
  window.chooseTrinket = chooseTrinket;

  /* ── battle hooks ────────────────────────────────────────────────── */
  // "at the start of each battle" against the enemy line: most battles open with no enemy on the field yet,
  // so these wait for the first wave (like the Scout's Compass)
  function openers(s) {
    if (s.opened || !foesA().length) return;
    s.opened = true;
    if (own("ts_token_maela")) {
      const f = strongest();
      if (f) {
        f.tsSnared = true;
        log("Snare Kit: " + (C[f.id]?.name || "an enemy") + " is snared.");
      }
    }
    if (own("tr_bribe") && R.active?.type === "elite") foesA().forEach((f) => (f.tsSnared = true));
    if (own("ts_token_kestrel")) {
      const f = strongest();
      if (f) (B.tsFuses ??= []).push({ uid: f.uid, slot: f.slot, at: B.turn + 2, dmg: 5, splash: 2, cap: 0 }), (f.tsFuse = B.turn + 2);
    }
    if (own("ts_token_sistervale")) {
      const f = strongest();
      if (f) f.tsHymn = true;
    }
  }
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const r = priorBegin.apply(this, arguments);
    if (!B || B.tsTrInit) return r;
    B.tsTrInit = true;
    const s = S();
    try {
      if (own("ts_token_hessa")) {
        foesA().forEach((f) => (f.atk = Math.max(0, f.atk - 1)));
        s.compass = foesA().map((f) => f.uid);
      }
      if (own("mapseal")) B.energy++;
      if (own("tr_rotgut")) {
        B.energy++;
        B.hp = Math.max(1, B.hp - 5);
      }
      if (own("ts_token_tamsin")) {
        if (R.gold >= 100) B.energy++;
        else {
          B.hp = Math.max(1, B.hp - 3);
          log("The Blood Ledger takes 3 health: your purse is light.");
        }
      }
      if (own("ts_token_ysolda")) B.pile.splice(Math.floor(Math.random() * (B.pile.length + 1)), 0, "ts_tok_ration");
      openers(s);
      s.hpStart = B.hp;
      renderBattle();
    } catch (e) {
      console.warn("ts-trinkets-v2 start", e);
    }
    return r;
  };
  // deploy
  const priorSummon = summon;
  summon = function () {
    if (!B) return priorSummon.apply(this, arguments);
    const before = new Set(B.allies);
    const r = priorSummon.apply(this, arguments);
    const u = B.allies.find((x) => !before.has(x));
    if (!u || B.tsSilent) return r;
    const s = S();
    try {
      const firstBattle = !s.firstDone;
      s.firstDone = true;
      if (s.turn !== B.turn) (s.turn = B.turn), (s.deployedTurn = 0);
      s.deployedTurn++;
      if (firstBattle) {
        if (own("boots")) u.ready = true;
        if (own("whetstone")) (u.atk += 2), (u.hp += 2), (u.max += 2);
        if (own("ts_ironseal")) armor(u, 5);
        if (own("ts_token_orric")) (u.guard = true), armor(u, 4);
      }
      if (s.deployedTurn === 1 && own("pennant")) (u.hp += 1), (u.max += 1);
      if (s.deployedTurn === 3 && own("musterdrum")) {
        B.energy++;
        log("Drum of the Third Rank: +1 energy.");
      }
      if (isBeast(u)) {
        if (!s.beastDone) {
          s.beastDone = true;
          if (own("tag")) (u.atk += 2), (u.hp += 2), (u.max += 2);
          if (own("ts_bonewhistle")) (u.atk += 2), (u.ready = true);
        }
        if (own("ts_token_halvek")) (u.atk += 1), (u.hp += 2), (u.max += 2);
      }
      if (isWolf(u)) {
        if (own("twinfang") && alive().some((a) => a !== u && isWolf(a))) u.ready = true;
        if (own("ts_token_varric")) (u.atk += 1), (u.hunt = true);
      }
      if (isRecruit(u) && own("ts_token_rusk")) (u.atk += 1), (u.hp += 1), (u.max += 1);
      if (own("ts_token_corven") && alive().some((a) => a !== u && Math.abs(a.slot - u.slot) === 1)) u.atk += 1;
      if (own("redmirror") && s.mirror) {
        u.atk += s.mirror;
        u.hp += s.mirror;
        u.max += s.mirror;
        log("Mirror of the Next Vessel: +" + s.mirror + "/+" + s.mirror + ".");
        s.mirror = 0;
      }
    } catch (e) {
      console.warn("ts-trinkets-v2 deploy", e);
    }
    return r;
  };
  // tactics
  const priorPay = pay;
  pay = function (i) {
    const id = B?.hand?.[i];
    const cost = id ? battleCardCost(id) : 0;
    const r = priorPay.apply(this, arguments);
    if (!B || !id || C[id]?.type === "unit") return r;
    const s = S();
    if (s.tacTurn !== B.turn) (s.tacTurn = B.turn), (s.tactics = 0), (s.candle = false), (s.veil = false);
    s.tactics++;
    if (own("tr_veil") && !s.veil) s.veil = true;
    if (own("candle") && !s.candle && cost >= 2) {
      s.candle = true;
      draw(1);
    }
    if (own("ashglass") && s.tactics === 3) {
      foesA().forEach((f) => tsDamageUnit(f, 3));
      B.enemy -= 3;
      log("Hourglass of Red Ash: 3 damage to every enemy.");
      cleanup();
    }
    return r;
  };
  const priorCost = battleCardCost;
  battleCardCost = function (id) {
    const c = priorCost.apply(this, arguments);
    if (B && own("tr_veil") && C[id] && C[id].type !== "unit") {
      const s = S();
      if (!(s.tacTurn === B.turn && s.veil)) return 0;
    }
    return c;
  };
  // sacrifice
  const priorSac = sacrifice;
  sacrifice = function (u) {
    const r = priorSac.apply(this, arguments);
    if (!B || !u) return r;
    const s = S();
    if (own("bowl")) alive().forEach((a) => a !== u && armor(a, 2));
    if (own("censer") && s.censer !== B.turn) {
      s.censer = B.turn;
      draw(2);
    }
    if (own("ts_votive") && !s.votive) {
      s.votive = true;
      draw(2);
      B.energy++;
    }
    if (own("redmirror")) s.mirror = Math.min(3, (s.mirror || 0) + 1);
    if (own("sereth_censer")) {
      foesA().forEach((f) => tsDamageUnit(f, 2));
      log("Cinder Confessor’s Censer: 2 damage to every enemy unit.");
    }
    return r;
  };
  // attack values
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let a = priorAtk.apply(this, arguments);
    if (!B || !u || foe || !B.allies.includes(u)) return a;
    if (own("tr_maw")) a += 1;
    if (own("tr_marshal")) a += 2;
    if (own("ts_token_mirelle")) a += 1;
    if (alive().length === 1 && alive()[0] === u && own("duelmedal")) a += 3;
    return a;
  };
  window.effectiveAttack = effectiveAttack;
  const priorEnemyAtk = enemyAttack;
  enemyAttack = function (f) {
    let a = priorEnemyAtk.apply(this, arguments);
    if (B && own("tr_marshal")) a += 1;
    return a;
  };
  window.tsExtraToll = (t) => Math.max(own("garran_chain") ? 1 : 0, own("ts_token_edris") && unitGuard(t) ? 2 : 0);
  // Last Stand from the Red Knife: the lone unit attacks twice
  const priorTarget = enemyTarget;
  enemyTarget = function (i) {
    const a = !targeting && attack !== null ? B?.allies?.[attack] : null;
    const was = a?.ready;
    const r = priorTarget.apply(this, arguments);
    if (a && was && !a.ready && a.hp > 0 && own("ts_token_bram") && alive().length === 1 && !C[K(a)]?.tsLS) {
      const s = S();
      if (s.knife !== B.turn) {
        s.knife = B.turn;
        a.ready = true;
        log("The Red Knife: " + (C[a.cardId || a.id]?.name || "your unit") + " attacks again.");
        renderBattle();
      }
    }
    return r;
  };
  window.enemyTarget = enemyTarget;
  // deaths
  let depth = 0;
  const priorCleanup = cleanup;
  cleanup = function () {
    if (!B || depth > 2) return priorCleanup.apply(this, arguments);
    depth++;
    try {
      const s = S();
      // the Bell That Waits / Gate Charm style saves happen before anyone is removed
      if (own("gravebell") && !s.bell) {
        const d = B.allies.find((a) => a.hp <= 0 && !a.tsSacrificed && !a.sacrificed);
        if (d) {
          s.bell = true;
          d.hp = 1;
          log("The Bell That Waits holds " + (C[d.id]?.name || "an ally") + " at 1 Health.");
        }
      }
      const bA = [...B.allies],
        bF = [...B.foes];
      const r = priorCleanup.apply(this, arguments);
      if (!B) return r;
      const goneA = bA.filter((u) => !B.allies.includes(u) && u.hp <= 0);
      const goneF = bF.filter((u) => !B.foes.includes(u) && u.hp <= 0);
      for (const d of goneA) {
        if (!d.tsToken) s.lost = (s.lost || 0) + 1;
        if (own("ts_token_mirelle")) B.hp = Math.max(1, B.hp - 2);
        if (isRecruit(d) && own("ts_token_rusk")) R.gold = Math.max(0, R.gold - 1);
        if (own("ts_token_othren") && s.needle !== B.turn) {
          const w = alive().sort((a, b) => effectiveAttack(a) - effectiveAttack(b))[0];
          if (w) {
            s.needle = B.turn;
            w.atk += Math.max(0, d.atk);
            log("Stitching Needle: " + (C[w.id]?.name || "an ally") + " takes +" + Math.max(0, d.atk) + " Attack.");
          }
        }
        if (!s.firstDeath && !d.tsToken) {
          s.firstDeath = true;
          if (own("casualty") && B.allies.length < 6) {
            B.tsSilent = (B.tsSilent || 0) + 1;
            tsRequestedSlot = d.slot;
            try {
              summon("free_recruit");
            } finally {
              B.tsSilent--;
            }
            log("Roll of the Missing: a Recruit steps into the gap.");
          }
          if (own("ts_token_rhett") && !(B.tsRising || []).some((x) => x.origin === (d.tsOrigin || d.uid))) {
            window.tsHoldRise(d);
            log("Grave Iron: " + (C[d.id]?.name || "the fallen") + " will rise.");
          }
          if (own("ts_token_motherwax") && B.allies.length < 6) {
            B.tsSilent = (B.tsSilent || 0) + 1;
            const before = new Set(B.allies);
            if (!B.allies.some((x) => x.slot === d.slot)) tsRequestedSlot = d.slot;
            try {
              summon(K(d));
            } finally {
              B.tsSilent--;
            }
            const w = B.allies.find((x) => !before.has(x));
            if (w) Object.assign(w, { atk: 1, hp: 1, max: 1, tsToken: true });
            log("Waxen Reliquary: a wax copy takes the fallen one's place.");
          }
        }
      }
      for (const f of goneF) {
        if (own("veska_bell")) R.gold += 3;
        if (own("emberlantern") && s.ember !== B.turn) {
          s.ember = B.turn;
          draw(1);
        }
      }
      // white flag
      if (own("tr_whiteflag") && !s.flag && B.hp > 0 && B.hp < R.max / 2) {
        s.flag = true;
        B.hp = Math.min(R.max, B.hp + 10);
        log("Torn White Flag: your captain recovers 10 health.");
      }
      return r;
    } finally {
      depth--;
    }
  };
  // a killing blow on the captain
  const priorCheck = checkEnd;
  checkEnd = window.checkEnd = function () {
    if (B && B.hp <= 0 && own("charm") && !S().charm && B.enemy > 0) {
      S().charm = true;
      B.hp = 1;
      log("The Cracked Gate Charm holds: your captain survives at 1 health.");
    }
    return priorCheck.apply(this, arguments);
  };
  // turn start
  const priorTurn = newTurn;
  newTurn = function () {
    const handBefore = B ? B.hand.length : 0;
    const r = priorTurn.apply(this, arguments);
    if (!B) return r;
    try {
      const s = S();
      const al = alive();
      openers(s);
      if (own("tr_crown")) {
        B.energy++;
        if (B.turn > 1 && B.hand.length > handBefore) B.pile.unshift(B.hand.pop());
      }
      if (own("tr_rotgut") && B.turn === 2) B.energy++;
      if (own("signet") && B.turn === 2) draw(2);
      if (own("ts_token_hessa") && B.turn === 2 && s.compass) {
        foesA().filter((f) => !s.compass.includes(f.uid)).forEach((f) => (f.atk = Math.max(0, f.atk - 1)));
        s.compass = null;
      }
      if (own("tr_warhorn") && B.turn === 3) {
        al.forEach((u) => temp(u, 2));
        log("Cracked War Horn: all allies +2 Attack this turn.");
      }
      if (own("hourglass") && B.turn === 4) {
        B.energy += 2;
        draw(2);
      }
      if (own("formation") && new Set(al.map((u) => card(u).role || C[u.id]?.role)).size >= 3) draw(1);
      if (own("badge") && (al.length === 1 || al.length === 2)) armor(al.sort((a, b) => a.hp - b.hp)[0], 3);
      const beasts = al.filter(isBeast);
      if (own("collar") && beasts.length >= 2) draw(1);
      if (own("oakheart") && beasts.length === 1) {
        beasts[0].hp = Math.min(beasts[0].max, beasts[0].hp + 3);
        beasts[0].atk++;
      }
      if (own("ts_wolfglass")) al.filter(isWolf).forEach((w) => (w.hp = Math.min(w.max, w.hp + 2)));
      if (own("ts_token_dorran")) al.filter(unitGuard).forEach((u) => armor(u, 1));
      if (own("ts_token_penitent")) {
        B.hp = Math.max(1, B.hp - 1);
        al.forEach((u) => temp(u, 1));
      }
      if (own("ts_token_sistervale") && B.turn > 1 && B.turn % 3 === 0) {
        const f = strongest();
        if (f) f.tsHymn = true;
      }
      if (own("ts_token_pale")) {
        const t = foesA().filter((f) => f.hp <= 2 && !/_unit$/.test(f.id))[0];
        if (t) {
          t.hp = 0;
          log("Confessor’s Seal: " + (C[t.id]?.name || "an enemy") + " is absolved.");
        }
      }
      if (own("tr_kettle")) {
        foesA().forEach((f) => tsDamageUnit(f, 1));
        al.forEach((u) => tsDamageUnit(u, 1));
        log("The Pitchmaster’s Kettle boils over.");
      }
      cleanup();
      checkEnd() || renderBattle();
    } catch (e) {
      console.warn("ts-trinkets-v2 turn", e);
    }
    return r;
  };

  /* ── between battles ─────────────────────────────────────────────── */
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const info = B ? { type: R.active?.type, boss: B.encounter?.tsBossId || R.active?.tsBossId, lost: S().lost || 0, elite: R.active?.type === "elite" } : null;
    const r = priorVictory.apply(this, arguments);
    if (!info || !R) return r;
    let g = 0;
    if (own("paybook")) g += 8;
    if (own("blackcoin")) {
      g += 15;
      R.hp = Math.max(1, R.hp - 3);
    }
    if (own("tr_collector")) g += 25;
    if (own("ts_crowsign") && info.elite) g += 20;
    if (own("tr_ledger")) g += Math.min(20, Math.floor(R.gold / 10));
    if (own("tr_flask") && !info.lost) R.hp = Math.min(R.max, R.hp + 6);
    if (g) {
      R.gold += g;
      R.journal.push("Trinkets paid " + g + " extra gold.");
    }
    if (R.reward) {
      if (own("tr_lens") && R.reward.ids && R.reward.ids.length < 4) {
        const more = cardChoices(info.elite || info.type === "boss").filter((id) => !R.reward.ids.includes(id));
        if (more[0]) R.reward.ids.push(more[0]);
      }
      if (info.type === "boss" && info.boss) {
        const trophy = Object.keys(DEF).find((id) => DEF[id].pool === "boss:" + info.boss && !own(id));
        const rest = (R.reward.trinkets || []).filter((id) => id !== trophy).slice(0, 2);
        if (trophy) R.reward.trinkets = [trophy, ...rest];
      }
      if (info.elite && own("ts_token_alwen") && R.reward.trinkets) {
        const more = trinketPool().filter((id) => !R.reward.trinkets.includes(id));
        if (more.length) R.reward.trinkets.push(more[Math.floor(Math.random() * more.length)]);
      }
    }
    save();
    return r;
  };
  const priorCamp = camp;
  camp = function (kind) {
    const hp = R?.hp;
    const r = priorCamp.apply(this, arguments);
    if (kind === "rest" && R && R.hp > hp) {
      let healed = R.hp - hp;
      let extra = (own("bedroll") ? 8 : 0) + (own("ts_token_ysolda") ? 5 : 0);
      if (own("tr_maw")) {
        const lose = Math.floor((healed + extra) / 2);
        R.hp -= Math.min(healed, lose);
        extra = Math.max(0, extra - Math.max(0, lose - healed));
      }
      R.hp = Math.min(R.max, R.hp + extra);
    }
    return r;
  };
  const priorMap = window.map;
  window.map = map = function () {
    if (R && (own("ts_token_hessa") || own("ts_t_compass"))) R.route?.flat().forEach((n) => (n.fog = false));
    // old saves: drop retired trinkets, keep the rest
    if (R?.trinkets?.some((id) => T[id]?.retired)) R.trinkets = R.trinkets.filter((id) => !T[id]?.retired);
    return priorMap.apply(this, arguments);
  };
  // trinket cards show where they come from
  const priorTC = trinketCard;
  trinketCard = function (id) {
    let h = priorTC.apply(this, arguments);
    const fbk = FALLBACK[id];
    if (fbk && h.indexOf("<b>◇</b>") >= 0) {
      const src = priorTC(fbk).match(/class="ts-trinket-art" src="([^"]+)"/)?.[1];
      if (src) h = h.replace("<b>◇</b>", '<img class="ts-trinket-art" src="' + src + '" alt="" loading="lazy">');
    }
    const p = poolOf(id);
    const tag = p.startsWith("boss") ? "Boss trophy" : p === "shop" ? "Merchant only" : p === "heirloom" ? "Heirloom" : p === "event" ? "Encounter" : "";
    if (tag && h.indexOf("tsr-tr-tag") < 0) h = h.replace(/(<\/[a-z0-9]+>\s*)$/, `<span class="tsr-tr-tag">${tag}</span>$1`);
    return h;
  };
  window.trinketCard = trinketCard;
})();
/* ── end ts-trinkets-v2 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-hand-v2 — draw 3, open with 5, hand limit 7, keep up to 2 cards
   at the end of your turn (the rest go to the discard pile)
   ════════════════════════════════════════════════════════════════════ */
(function () {
  window.tsKeepLimit = () => HAND_KEEP;
  const blocked = () =>
    !B ||
    targeting ||
    (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) ||
    B.archerShots > 0 ||
    B.fieldVolley ||
    B.tsPicks?.length;
  const retained = (id) => !!C[id]?.retain;
  window.tsRetained = retained;
  function settle(keepIdx) {
    const keep = B.hand.filter((id, i) => keepIdx.includes(i) || retained(id));
    const gone = B.hand.filter((id, i) => !keepIdx.includes(i) && !retained(id));
    B.discard.push(...gone);
    B.hand = keep;
    if (gone.length) addLog("End of turn: kept " + keep.length + ", discarded " + gone.length + ".");
  }
  const priorEnd = window.endTurn;
  window.endTurn = endTurn = function () {
    if (blocked() || B.tsKeepDone === B.turn) return priorEnd.apply(this, arguments);
    const lim = window.tsKeepLimit();
    if (B.hand.filter((id) => !retained(id)).length <= lim) {
      B.tsKeepDone = B.turn;
      return priorEnd.apply(this, arguments);
    }
    if (window.__autoKeep) {
      const order = B.hand.map((id, i) => [battleCardCost(id), i]).filter(([, i]) => !retained(B.hand[i])).sort((a, b) => a[0] - b[0]);
      settle(order.slice(0, lim).map((x) => x[1]));
      B.tsKeepDone = B.turn;
      return priorEnd.apply(this, arguments);
    }
    if (!B.tsKeepMode) {
      B.tsKeepMode = true;
      B.tsKeepSel = [];
      return renderBattle();
    }
    settle(B.tsKeepSel || []);
    // the enemy's turn plays out before the next redraw: don't leave the question over the board
    document.querySelectorAll(".tsr-keep-bar").forEach((x) => x.remove());
    B.tsKeepMode = false;
    B.tsKeepSel = [];
    B.tsKeepDone = B.turn;
    return priorEnd.apply(this, arguments);
  };
  window.tsKeepCancel = function () {
    if (!B) return;
    B.tsKeepMode = false;
    B.tsKeepSel = [];
    renderBattle();
  };
  // clicking anywhere but the hand or the End Turn button (or pressing Escape) leaves keep mode
  document.addEventListener("click", (e) => {
    if (!B?.tsKeepMode) return;
    if (e.target.closest?.(".hand-card, .battle-actions .primary, .tsr-keep-bar, #modal")) return;
    window.tsKeepCancel();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && B?.tsKeepMode) window.tsKeepCancel();
  });
  const priorPlay = play;
  play = function (i) {
    if (B?.tsKeepMode) {
      if (retained(B.hand[i])) return toast("Retain: this card stays in your hand anyway.");
      const sel = (B.tsKeepSel ||= []);
      const at = sel.indexOf(i);
      if (at >= 0) sel.splice(at, 1);
      else if (sel.length < window.tsKeepLimit()) sel.push(i);
      else toast("You can keep " + window.tsKeepLimit() + " cards. Tap a kept card to let it go.");
      return renderBattle();
    }
    return priorPlay.apply(this, arguments);
  };
  const priorCycle = cycleCard;
  cycleCard = function () {
    if (B?.tsKeepMode) return;
    return priorCycle.apply(this, arguments);
  };
  TS_RENDER.battle.step("hand-v2", {
    after() {
    const r = undefined;
    if (!B) return r;
    document.querySelector("#app .tsr-keep-bar")?.remove();
    document.querySelector("#app .hand")?.classList.toggle("ts-seven-card-hand", B.hand.length >= 7);
    if (!B.tsKeepMode) return r;
    const lim = window.tsKeepLimit();
    const sel = B.tsKeepSel || [];
    document.querySelectorAll("#app .hand .hand-card").forEach((el, i) => {
      el.classList.add(retained(B.hand[i]) ? "tsr-retained" : sel.includes(i) ? "tsr-kept" : "tsr-letgo");
    });
    const bar = document.createElement("div");
    bar.className = "tsr-keep-bar";
    bar.innerHTML = `<b>End of turn · keep up to ${lim} card${lim === 1 ? "" : "s"}</b><span>${lim >= 99 ? "The Hoarder's Sack keeps every card." : "Tap cards to keep them. The rest go to your discard pile. Kept: " + sel.length + "/" + lim + "."}${B.hand.some(retained) ? " Retain cards stay on their own." : ""}</span><i>Click anywhere else to go back.</i>`;
    (document.querySelector(".battle") || document.querySelector("#app")).appendChild(bar);
    const endBtn = document.querySelector(".battle-actions .primary");
    if (endBtn) endBtn.textContent = "Keep " + sel.length + " · End Turn →";
    return r;
  }
  });
})();
(function () {
  // Retain: big or situational tactics worth holding for the right turn
  for (const id of ["volley", "laststand", "nova", "blight", "duel", "bastion", "beastcall", "feralchant"]) {
    if (!C[id]) continue;
    C[id].retain = true;
    if (!/^Retain\./.test(C[id].text || "")) C[id].text = "Retain. " + C[id].text;
  }
})();
/* ── end ts-hand-v2 ── */

/* ── ts-hand-trinkets: the keep limit and the trinkets that change it ── */
(function () {
  const own = (id) => !!R?.trinkets?.includes(id);
  window.tsKeepLimit = () => (own("tr_sack") ? 99 : HAND_KEEP + (own("tr_chest") ? 1 : 0));
  const prior = newTurn;
  newTurn = function () {
    const before = B ? B.hand.length : 0;
    const r = prior.apply(this, arguments);
    if (B && B.turn > 1 && own("tr_sack") && B.hand.length - before > 2) B.pile.push(B.hand.pop());
    return r;
  };
})();
/* ── end ts-hand-trinkets ── */

/* ── every trinket has a picture (borrowed until its own art arrives) ── */
(function () {
  if (typeof PORTRAIT_ART === "undefined") return;
  const ART = window.TSARAGOR_TRINKET_ART || {};
  const FB = { tr_flask: "bedroll", tr_chest: "purse", tr_sack: "purse", tr_warhorn: "musterdrum", tr_whiteflag: "charm", tr_lens: "hourglass", tr_ledger: "paybook", tr_pack: "purse", tr_rotgut: "candle", tr_bribe: "blackcoin", tr_crown: "heirloom", tr_maw: "twinfang", tr_veil: "censer", tr_collector: "paybook", tr_marshal: "pennant", tr_kettle: "ashglass", ts_missing_pages: "paybook" };
  const src = (id) => PORTRAIT_ART["t_" + id] || ART[id];
  for (const id of Object.keys(T)) {
    if (src(id)) continue;
    const f = FB[id] && src(FB[id]);
    PORTRAIT_ART["t_" + id] = f || src("paybook") || src("charm");
  }
})();
