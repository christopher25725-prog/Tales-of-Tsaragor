/* Tales of Tsaragor — js/game/11-elites.js
   Elites v2 (abilities, keywords, rites, upgrades), elite upgrade art, keyword seals.
   Part 11 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 17681–19952 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-elites-v2 — elite rework: new base abilities, keywords, rites and
   three unique upgrades per elite (plus Isel, Torren and Nara).
   ════════════════════════════════════════════════════════════════════
   Card behaviour lives in FX, keyed by card id ("ts_elite_x" or
   "trained:ts_elite_x:path"). Rites (how each upgrade is earned) live in
   RITE, keyed by the base card. Upgrades use the existing trained-card
   system (cardUpgradePaths + registerTrainedCard), like Mara Vesk. */
(function () {
  const tk = (b, p) => (p ? "trained:" + b + ":" + p : b);
  const K = (u) => u?.cardId || u?.id;
  const BS = (u) => baseCardId(K(u));
  const alive = () => (B?.allies || []).filter((u) => u.hp > 0);
  const foesA = () => (B?.foes || []).filter((u) => u.hp > 0);
  const adj = (u) => alive().filter((x) => x !== u && Math.abs(x.slot - u.slot) === 1);
  const isKey = (u, b, p) => K(u) === tk(b, p);
  const keyAlive = (b, p) => alive().some((u) => isKey(u, b, p));
  const baseAlive = (b) => alive().some((u) => BS(u) === b);
  const nm = (u) => C[K(u)]?.name || C[u?.id]?.name || "a unit";
  const isRecruit = (u) => u && (u.id === "free_recruit" || baseCardId(K(u)) === "recruit");
  const isBeast = (u) => !!(C[u.id]?.beast || C[K(u)]?.beast);
  const isWolf = (u) => !!(C[u.id]?.wolf || C[K(u)]?.wolf);
  const grow = (u, a = 0, h = 0) => {
    if (!u) return;
    u.atk += a;
    u.hp += h;
    u.max += h;
  };
  const temp = (u, n) => {
    if (!u || !n) return;
    u.atk += n;
    u.rwTemp = (u.rwTemp || 0) + n;
  };
  const armor = (u, n) => {
    if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n));
  };
  const addHand = (id) => {
    if (B.hand.length < HAND_MAX) B.hand.push(id);
  };
  const shuffleIn = (id, n) => {
    for (let i = 0; i < n; i++) B.pile.splice(Math.floor(Math.random() * (B.pile.length + 1)), 0, id);
  };
  const log = (t) => typeof addLog === "function" && addLog(t);
  function pop(u, ally, text) {
    setTimeout(() => {
      const list = document.querySelectorAll(".battle " + (ally ? ".allied-formation" : ".enemy-formation") + " .formation-slot");
      const el = u ? list[u.slot] : document.querySelector(".battle .enemy-formation");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const n = document.createElement("div");
      n.className = "tsb-pop tsr-pop";
      n.textContent = text;
      n.style.left = r.left + r.width / 2 + "px";
      n.style.top = r.top + r.height * 0.35 + "px";
      document.body.appendChild(n);
      setTimeout(() => n.remove(), 1700);
    }, 40);
  }
  const C_ = (B) => (B.tsC ??= {});
  const bump = (k, n = 1) => {
    if (B) C_(B)[k] = (C_(B)[k] || 0) + n;
  };

  /* ── tokens ───────────────────────────────────────────────────────── */
  const sp = (id, name, cost, text, ops, target, img) => {
    spell(id, name, cost, text, "rwSpell", img || "supplies", { rw: { ops }, target, eventOnly: true, token: true });
    Object.assign(C[id], { rarity: "common", rare: false });
  };
  sp("ts_tok_ration", "Ration", 0, "Heal an allied unit for 3.", [["healTarget", 3]], "ally", "rations");
  sp("ts_tok_ration_f", "Faraday Ration", 0, "Heal an allied unit for 3. Draw a card.", [["healTarget", 3], ["draw", 1]], "ally", "rations");
  sp("ts_tok_ration_k", "Camp Ration", 0, "Heal an allied unit for 5. It gains +1 Attack.", [["healTarget", 5], ["growTarget", 1]], "ally", "rations");
  sp("ts_tok_provisions", "Stolen Provisions", 0, "Gain 1 energy. Draw a card.", [["energy", 1], ["draw", 1]], "none", "supplies");
  for (const id of ["ts_tok_ration", "ts_tok_ration_f", "ts_tok_ration_k", "ts_tok_provisions"]) CARD_ART[id] = CARD_ART.rations || CARD_ART.supplies || CARD_ART[id];
  troop("ts_tok_pup", "Wolf Pup", 0, 2, 1, "wolf", "beast", { beast: true, wolf: true, eventOnly: true, token: true, text: "" });
  troop("ts_tok_gravebound", "Gravebound", 0, 2, 2, "soldier", "infantry", { eventOnly: true, token: true, text: "" });
  CARD_ART.ts_tok_pup = CARD_ART.wolf;
  CARD_ART.ts_tok_gravebound = CARD_ART.veteran || CARD_ART.ts_elite_rhett;

  /* ── keyword glossary (codex + card tooltips) ─────────────────────── */
  window.tsEliteKeywords = {
    Toll: "An enemy unit that attacks this unit takes X damage first.",
    Snare: "The snared enemy unit skips its next attack.",
    Fuse: "Plants a charge on an enemy unit that explodes after X turns.",
    Rise: "The first time this unit dies each battle, it returns at the start of your next turn with 1 Health.",
    Bounty: "While this unit lives, every enemy unit you defeat pays X gold.",
    Kinship: "A bonus while the named character is also on the field.",
    Wages: "Costs X gold each time you deploy it. Without the gold, it stays in your hand.",
    "Last Stand": "Active only while this is your only unit on the field.",
    Desertion: "This unit leaves the battle if your captain falls below half health.",
    Stitch: "Deploy: you may sacrifice an adjacent ally; this unit gains its Attack and Health.",
    Penance: "At the start of your turn, this unit loses 1 Health to power its effect.",
    Rally: "Triggers when you deploy a unit next to this one.",
    Hymn: "Silences an enemy unit: it cannot attack this round.",
  };

  /* ════════════════════════════════════════════════════════════════
     1. CARDS — base reworks and upgrade paths
     ════════════════════════════════════════════════════════════════ */
  const E = {}; // base -> { name, rite:{path:text}, line:{path:text} }
  const DEFAULTS = { guard: false, entry: null, rw: null, death: undefined, tsToll: 0, tsSneak: false, tsRise: null, tsWages: 0, tsLS: 0, tsDesert: false, tsHunt: false, maraArmor: false };
  function base(id, short, stats, text, flags = {}) {
    const c = C[id];
    if (!c) return;
    Object.assign(c, stats, { text, tsV2Base: true, named: true, entry: null }, flags);
    E[id] = { short, paths: {}, rite: {}, line: {} };
    const e = window.tsEliteRoster?.find((x) => x.card === id);
    if (e) {
      e.effect = text;
      e.ability = short;
    }
  }
  function path(b, p, name, cost, atk, hp, text, flags, how, line) {
    if (!C[b]) return;
    cardUpgradePaths[b] = cardUpgradePaths[b] || {};
    cardUpgradePaths[b][p] = { name, cost, atk, hp, text, ...DEFAULTS, ...flags, tsV2Base: true, art: CARD_ART[b], lore: CARD_LORE[b] };
    E[b] = E[b] || { short: C[b].name, paths: {}, rite: {}, line: {} };
    E[b].paths[p] = name;
    E[b].rite[p] = how;
    E[b].line[p] = line;
  }

  // ── Act I ──
  base("garran_vale", "Garran", { cost: 4, atk: 1, hp: 7, guard: true }, "Guard. Toll (2). Kinship (Mara Vesk): +2 Attack.", { tsToll: 2 });
  path("garran_vale", "oath", "Garran, Oath Renewed", 4, 2, 8, "Guard. Toll (3). Allies next to Garran have Guard.", { guard: true, tsToll: 3 },
    "Rite · The Old Oath: Mara Vesk is also in your deck. At the next Inn they face each other and you keep one; the other leaves.", "“She walked away from the oath. I never did. Let me prove what it's worth.”");
  path("garran_vale", "paid", "Garran, Paid in Full", 4, 3, 8, "Guard. Toll (2). Whenever an allied Guard is hit, Garran gains +1 Attack for the battle.", { guard: true, tsToll: 2 },
    "Unpaid wages: pay him 50 gold at three different Inns.", "“Three years unpaid, and you settled it in three nights. I'm yours.”");
  path("garran_vale", "living", "Garran, the Living Toll", 4, 2, 8, "Guard. Toll (4). Enemies killed by his Toll pay 5 gold.", { guard: true, tsToll: 4 },
    "The toll unbroken: his Toll deals 40 damage in one act.", "“Every road has a price. Mine is paid in blood.”");

  base("ts_elite_maela", "Maela", { cost: 2, atk: 3, hp: 3 }, "Deploy: Snare the strongest enemy unit.");
  path("ts_elite_maela", "queen", "Maela, Queen of the Black Road", 2, 3, 4, "Deploy: Snare the two strongest enemy units. Add Stolen Provisions to your hand.", {},
    "Rite · The Black Road Run: next act she offers her own contract — reach and beat the act boss without stopping at an Inn.", "“No beds, no fires, no witnesses. That's how the Black Road is run.”");
  path("ts_elite_maela", "snare", "Maela, the Snare Queen", 3, 3, 4, "Deploy: Snare the strongest enemy unit. Snared enemy units take double damage.", {},
    "The snare tally: Snare 12 enemy units in one act.", "“Twelve in the wire. They never learn to look down.”");
  path("ts_elite_maela", "turncoat", "Maela, the Turncoat", 2, 3, 3, "Sneak. Deploy: Snare the strongest enemy unit and steal 8 gold.", { tsSneak: true },
    "Sell out the smugglers: at a merchant, sell her old contacts. Prices there drop by a quarter.", "“They'd have sold me first. I just got to the merchant sooner.”");

  // Orric keeps his base (Guard-granting deploy and kill growth from the earlier module).
  E.ts_elite_orric = { short: "Orric", paths: {}, rite: {}, line: {} };
  C.ts_elite_orric.text = "Deploy: another ally gains Guard and 2 Armor. Each kill gives Orric +1 Health for the run (up to +5).";
  C.ts_elite_orric.entry = null;
  path("ts_elite_orric", "gate", "Orric, the Unbroken Gate", 1, 1, 2, "Guard. Toll (1). Deploy: another ally gains Guard and 2 Armor. Each kill gives Orric +1/+1 for the run, with no cap.", { guard: true, tsToll: 1 },
    "Rite · Grows on his own: his kills push him to +5 Health.", "“The gate held. It will keep holding.”");
  path("ts_elite_orric", "keeper", "Orric, Garran's Gatekeeper", 2, 2, 5, "Guard. Deploy: another ally gains Guard and 2 Armor. Takes the hits aimed at the allies next to him.", { guard: true },
    "The disputed tolls: win a battle with Orric and Garran Vale on the field.", "“Garran and I argued over tolls for ten years. Today we stand the gate together.”");
  path("ts_elite_orric", "revenant", "Orric, Iron Revenant", 1, 1, 2, "Rise. Deploy: another ally gains Guard and 2 Armor. Each time he rises, he and the allies next to him gain 3 Armor.", { tsRise: "once" },
    "The iron revenant: Orric dies in 3 battles you win.", "“Third time I've woken in the mud. Iron doesn't stay down.”");

  base("ts_elite_rusk", "Rusk", { cost: 2, atk: 1, hp: 3 }, "Wages (2). Deploy: add 2 Recruits to your hand.", { tsWages: 2 });
  path("ts_elite_rusk", "paid", "Rusk, Paid at Last", 2, 2, 3, "Deploy: add 2 Recruits to your hand. Recruits cost 0 and gain +1 Attack while Rusk lives.", {},
    "Rite · The ledger: pay him 30 gold in wages. Fail to pay him twice in one act and he walks out for good.", "“Thirty gold. Every coin in the ledger. Now I fight for free.”");
  path("ts_elite_rusk", "sergeant", "Rusk, Levy Sergeant", 2, 2, 4, "Wages (1). Start of your turn: add a Recruit to your hand. Your Recruits have +1/+1.", { tsWages: 1 },
    "The old levy: beat an act boss as the Recruiter.", "“You raised the levy right, Captain. Let me drill them.”");
  path("ts_elite_rusk", "last", "Rusk, the Last Levy", 2, 1, 3, "Deploy: add 2 Recruits to your hand. Whenever an allied Recruit dies, Rusk gains +1/+1 and deals 1 damage to the enemy captain.", {},
    "Never paid: 6 of your Recruits fall in one battle you win.", "“Nobody paid them either. I'll carry them now.”");

  base("ts_elite_hessa", "Hessa", { cost: 2, atk: 3, hp: 3 }, "Charge. Sneak. Deploy: the enemy's next wave arrives with −1 Attack.", { tsSneak: true });
  path("ts_elite_hessa", "crows", "Hessa, Mistress of Crows", 2, 3, 3, "Charge. Sneak. Deploy: summon two Ravens and reveal every fog stop on the map.", { tsSneak: true },
    "Rite · Choose the hunt: at the start of the next act you pick its boss. Beat it with Hessa on the field.", "“My crows found it for you. My crows will feast on it.”");
  path("ts_elite_hessa", "trail", "Hessa, Trail-Sister", 2, 3, 3, "Charge. Sneak. Deploy: your beasts gain Sneak and +1 Attack this turn.", { tsSneak: true },
    "Hunting trails: win a battle with Hessa and Nara Fen on the field.", "“Nara showed me the old trails. The pack follows them now.”");
  path("ts_elite_hessa", "fog", "Hessa, the Fogwalker", 2, 3, 4, "Charge. Sneak. Whenever she attacks, draw a card.", { tsSneak: true },
    "Into the fog: visit 4 fog stops in one act.", "“Fog is just a map no one else can read.”");

  base("ts_elite_bram", "Bram", { cost: 3, atk: 4, hp: 4 }, "Last Stand: attacks twice. Desertion.", { tsLS: 1, tsDesert: true });
  path("ts_elite_bram", "sworn", "Bram, Sworn Blade", 3, 4, 5, "Charge. +2 Attack while another ally is on the field.", { entry: "ready" },
    "Rite · The wager: at the next Inn he bets you'll win your next elite fight within 5 turns. Lose and he deserts with 30 gold.", "“You won the bet. Fine. I'm not running anymore.”");
  path("ts_elite_bram", "bitter", "Bram, the Bitter", 3, 5, 4, "Last Stand: attacks three times. Desertion.", { tsLS: 2, tsDesert: true },
    "Bought back: after he deserts, pay 60 gold at an Inn to bring him back.", "“You paid to drag me back. Don't expect me to like it.”");
  path("ts_elite_bram", "lone", "Bram, the Lone Knife", 3, 4, 5, "Last Stand: attacks twice and gains +3 Attack.", { tsLS: 1 },
    "The lone knife: win an Ambush battle with Bram as your only survivor.", "“Everyone else fell. I didn't. That's what I'm for.”");

  base("ts_elite_ysolda", "Ysolda", { cost: 3, atk: 1, hp: 6 }, "Deploy: shuffle 2 Rations into your draw pile (0 cost: heal an ally for 3).");
  path("ts_elite_ysolda", "factor", "Ysolda, Faraday's Factor", 3, 2, 6, "Deploy: +1 maximum energy this battle. Shuffle 2 Faraday Rations into your draw pile (they also draw a card).", {},
    "Rite · Supply the Garrison: next act Faraday offers his contract — spend 150 gold at merchants.", "“Faraday's books are balanced. Now let me balance yours.”");
  path("ts_elite_ysolda", "hoard", "Ysolda, the Hoard-Keeper", 3, 1, 7, "Deploy: shuffle 2 Rations into your draw pile. All allies gain 1 Armor for every 50 gold you carry (up to 5).", {},
    "The hoard: carry 250 gold at once.", "“A full chest is the best armour there is.”");
  path("ts_elite_ysolda", "kitchen", "Ysolda, Father of the Camp", 3, 1, 6, "Deploy: shuffle 2 Camp Rations into your draw pile (heal 5, +1 Attack). Resting at an Inn heals 10 more.", {},
    "The field kitchen: play 10 Rations in one act.", "“Ten pots a night. Nobody in this company goes hungry again.”");

  base("ts_elite_corven", "Corven", { cost: 2, atk: 3, hp: 6 }, "Rally: the deployed unit gains +1/+1.");
  path("ts_elite_corven", "lord", "Lord Marshal Corven", 3, 3, 6, "Rally: the deployed unit gains +1/+1 and can attack immediately.", {},
    "Rite · The drill: after each battle you win with Corven on the field, he trains a unit card of your choice. After three, he is promoted.", "“Three companies drilled. Call me Marshal.”");
  path("ts_elite_corven", "breaker", "Corven, Gate-Breaker", 2, 3, 6, "Rally: +1/+1. Deploy: every enemy unit loses Guard and all its Armor.", {},
    "His old commander: beat the Castellan with Corven on the field.", "“I served behind that gate. I know where it breaks.”");
  path("ts_elite_corven", "iron", "Corven, the Iron Marshal", 2, 3, 7, "Rally: +1/+1. Whenever an adjacent ally dies, Corven gains its Attack for the battle.", {},
    "The iron marshal: win 2 battles in which 3 or more of your units fall.", "“I carry the ones who fall. Their strength stays in the line.”");

  // ── Act II ──
  base("sereth_cinder", "Sereth", { cost: 2, atk: 1, hp: 4 }, "Once per turn, when you sacrifice an ally, all allies gain 1 Armor and +1 Attack this turn.");
  path("sereth_cinder", "sole", "Sereth, Sole Confessor", 2, 2, 5, "Once per turn, when you sacrifice an ally, all allies gain 1 Armor and +1 Attack this turn. Whenever you sacrifice an ally, draw a card.", {},
    "Rite · Contested Rites: Isel is also in your deck. At the next Inn the rites are settled: Sereth burns her, and Isel leaves.", "“There is one choir now, and one voice in it.”");
  path("sereth_cinder", "reconciled", "Sereth, the Reconciled", 2, 1, 5, "Once per turn, when you sacrifice an ally, all allies gain 1 Armor and +1 Attack this turn. Kinship (Isel): start of your turn, all allies gain 2 Armor.", {},
    "Reconciled: the same Inn reckoning, but Sereth and Isel make peace.", "“We sang different hymns to the same fire. No longer.”");
  path("sereth_cinder", "pyre", "Sereth, the Pyre", 2, 1, 4, "Death or sacrifice: 4 damage to every enemy unit.", {},
    "The pyre: sacrifice 6 units in one act.", "“Six went into the fire. Let me be the seventh.”");

  base("ts_elite_dorran", "Dorran", { cost: 2, atk: 2, hp: 5, guard: true }, "Guard. Start of your turn: gain 2 Armor. Deals extra damage equal to half his Armor.");
  path("ts_elite_dorran", "unmoving", "Dorran, the Unmoving", 3, 2, 6, "Guard. Start of your turn: gain 2 Armor. Damage his Armor absorbs is dealt back to the attacker.", { guard: true },
    "Rite · A shield against a shield: he drags the Reliquary Warden into Act III as its boss. Beat it with Dorran alive.", "“The Warden's ward broke on my shield. Nothing moves me now.”");
  path("ts_elite_dorran", "wall", "Dorran, the Pike-Square Wall", 3, 2, 6, "Guard. Start of your turn: gain 2 Armor, then allies next to him gain Armor equal to half of his.", { guard: true },
    "The shield wall: win a battle with 3 Guards on the field.", "“Shields locked. That's how Ashen Pike Square held.”");
  path("ts_elite_dorran", "bastion", "Dorran, the Ashen Bastion", 4, 2, 10, "Guard. Start of your turn: his Armor doubles (at least 2, up to 20). Deals extra damage equal to half his Armor.", { guard: true },
    "The ashen bastion: his Armor absorbs 30 damage in one act.", "“Hit me again. Every blow makes the wall thicker.”");

  base("ts_elite_kestrel", "Kestrel", { cost: 2, atk: 3, hp: 3 }, "Deploy: Fuse (2) on an enemy unit: 5 damage to it and 2 to its neighbours.");
  path("ts_elite_kestrel", "powder", "Kestrel, Black Powder", 2, 3, 3, "Deploy: Fuse (1) on an enemy unit: 6 damage to it and 3 to its neighbours.", {},
    "Rite · The lost workshop: her old workshop appears on the next map. Reach it.", "“The old powder was still dry. Stand back.”");
  path("ts_elite_kestrel", "tunnel", "Kestrel, Sapper's Tunnel", 2, 3, 3, "Sneak. Deploy: Fuse (2) on an enemy unit: 5 damage to it, 2 to its neighbours and 5 to the enemy captain.", { tsSneak: true },
    "The siege-master's lesson: beat the Pitchmaster with Kestrel on the field.", "“The Pitchmaster dug under walls. I dig under armies.”");
  path("ts_elite_kestrel", "fuse", "Kestrel, the Burning Fuse", 2, 4, 2, "Deploy: Fuse (2) on an enemy unit. Death: 6 damage to the enemy captain and 3 to every enemy unit.", {},
    "The burning fuse: Kestrel dies in 3 battles you win.", "“I've been blown up three times. Next time, I'm the bomb.”");

  base("ts_elite_mirelle", "Mirelle", { cost: 3, atk: 1, hp: 6 }, "Banner: all allies have +1 Attack while she lives. When she falls, every ally loses 1 Health.");
  path("ts_elite_mirelle", "standard", "Mirelle, Standard Reclaimed", 3, 2, 6, "Banner: all allies have +1 Attack. Once per battle, an ally that would die survives at 1 Health with 3 Armor.", {},
    "Rite · Raise the Last Banner: next act she offers her contract — win 4 battles in which none of your units fall.", "“Four fields and no one left behind. The banner flies again.”");
  path("ts_elite_mirelle", "twin", "Mirelle, Twin Standard", 3, 1, 6, "Banner: all allies have +1/+1. Enemies Mara Vesk marks lose 1 Attack.", {},
    "Two banners: win a battle with Mirelle and Mara Vesk on the field.", "“Two standards, Mara. Like the old days.”");
  path("ts_elite_mirelle", "black", "Mirelle, the Black Banner", 3, 2, 6, "Banner: all allies have +2 Attack, but each loses 1 Health at the start of your turn (not below 1).", {},
    "The black banner: win a battle after losing 20 or more health in it.", "“We bled for it. Now the banner is black, and so is our mercy.”");

  base("ts_elite_varric", "Rimefang", { cost: 2, atk: 3, hp: 4, beast: true, wolf: true }, "Hunt. +1 Attack for each other Wolf on the field.", { tsHunt: true });
  path("ts_elite_varric", "alpha", "Rimefang, Alpha of the Red-Maw", 3, 3, 5, "Hunt. Your other Wolves have +1/+1 and can attack immediately.", { tsHunt: true },
    "Rite · Alpha against alpha: the Gallows Hound's lair appears on the next map. Slay it with Rimefang alive.", "(Rimefang drops the Hound's collar at your feet and howls.)");
  path("ts_elite_varric", "father", "Rimefang, Pack-Father", 3, 3, 5, "Hunt. Deploy: summon two Wolves.", { tsHunt: true },
    "The pack: win a battle with 3 Wolves on the field.", "(The pack circles Rimefang and lowers their heads.)");
  path("ts_elite_varric", "maw", "Rimefang, the Maw-Breaker", 3, 3, 4, "Hunt, Devour (3). Every kill gives him +1 Attack for the battle.", { tsHunt: true },
    "The maw: Rimefang kills 10 enemy units.", "(Rimefang's muzzle is red to the eyes. He wants more.)");

  base("ts_elite_tamsin", "Tamsin", { cost: 2, atk: 1, hp: 3 }, "Deploy: spend 10 gold to give all allies +1 Attack this battle.");
  path("ts_elite_tamsin", "general", "Tamsin, Paymaster General", 2, 1, 4, "While you carry 100 or more gold, every unit you deploy gains +1/+1.", {},
    "Rite · The loan: when he joins he lends you 100 gold. Repay 150 at an Inn before the next act's boss, or he leaves and his debt collector joins that fight.", "“Paid back with interest. I knew you were good for it.”");
  path("ts_elite_tamsin", "levy", "Tamsin, Keeper of the Levy", 2, 2, 4, "Your Recruits have +1 Attack. Whenever one dies, gain 3 gold.", {},
    "The levy rolls: win a battle with 4 Recruits on the field.", "“Every name on the roll is worth something. Even the dead ones.”");
  path("ts_elite_tamsin", "ledger", "Tamsin, the Blood Ledger", 2, 1, 3, "Deploy: spend up to 30 gold; 1 damage to the enemy captain for every 3 gold spent.", {},
    "The blood ledger: spend 300 gold in one act.", "“Gold buys swords. Enough gold buys the enemy's death outright.”");

  base("ts_elite_halvek", "Grond", { cost: 4, atk: 4, hp: 9, guard: true, beast: true }, "Guard. Each time he is hit, +1 Attack this battle (up to +4).");
  path("ts_elite_halvek", "awake", "Grond, Awakened", 5, 7, 14, "Guard. Start of your turn: heal 3. Each time he is hit, +1 Attack this battle, with no cap.", { guard: true },
    "Rite · Hibernation: at an Inn in the first half of an act, let him sleep. He leaves your deck and wakes at the start of the next act.", "(Grond wakes, enormous and starving.)");
  path("ts_elite_halvek", "den", "Grond, Den Guardian", 4, 4, 10, "Guard. Beasts next to him take half damage. Each time he is hit, +1 Attack (up to +4).", { guard: true },
    "The old den: win a battle with Grond and a Handler on the field.", "(Grond settles beside the handler, guarding the young.)");
  path("ts_elite_halvek", "berserk", "Grond, Berserk", 4, 4, 9, "Charge. +1 Attack for every 2 Health he is missing.", { entry: "ready" },
    "Berserk: Grond survives a battle with 3 Health or less.", "(Grond's scars have opened. He no longer feels them.)");

  base("ts_elite_edris", "Edris", { cost: 2, atk: 3, hp: 6 }, "Pike Wall: allies next to Edris have Toll (2).");
  path("ts_elite_edris", "pass", "Edris, Warden of the Pass", 2, 3, 6, "Guard. Pike Wall: allies next to Edris have Toll (3). The first hit on each of them each turn is halved.", { guard: true },
    "Rite · Hold the Pass: a mountain pass appears on the next map — survive 6 turns there.", "“Six turns in the pass and not a step back. The pikes remember.”");
  path("ts_elite_edris", "doctrine", "Edris, Doctrine of the Pike", 2, 3, 6, "Pike Wall: allies next to Edris have Toll (2). Rally: the deployed unit gains Pike Wall.", {},
    "Disputed doctrine: beat an act boss as the Drillmaster.", "“Your drills were right, Drillmaster. Let me teach the pike your way.”");
  path("ts_elite_edris", "line", "Edris, the Bristling Line", 2, 3, 6, "All your units have Toll (2).", {},
    "The bristling line: Pike Wall kills 6 enemy units.", "“Every soldier a pike. Every pike a wall.”");

  // ── Act III ──
  base("veska_thorn", "Veska", { cost: 2, atk: 2, hp: 4 }, "Handler. Bounty (4) for kills by your beasts while Veska lives.");
  path("veska_thorn", "hunt", "Veska, the Old Hunt", 2, 2, 5, "Handler. Bounty (4) for beast kills. While Nara Fen is on the field, your beasts gain +1/+1 when deployed.", {},
    "Rite · The old hunt: Nara Fen is also in your deck. At the next Inn they reconcile.", "“Nara and I hunted these hills for six winters. Let's make it seven.”");
  path("veska_thorn", "coin", "Veska, the Coin-Hunter", 2, 3, 4, "Hunt. Bounty (8).", { tsHunt: true },
    "Sold to the abbey: the same reckoning, but Veska sells Nara to the abbey's collectors. Nara leaves; you gain 150 gold.", "“The abbey pays well for wolf-sisters. Business is business.”");
  path("veska_thorn", "bell", "Veska, the Bell-Hunter", 2, 3, 4, "Handler. Bounty (4) for beast kills. Every third turn the bell tolls: 3 damage to every enemy unit.", {},
    "The bell's sound: the Bell-Eater's lair appears on this map. Slay it with Veska alive.", "“I followed that bell for years. Now I ring it.”");

  base("ts_elite_motherwax", "Mother Wax", { cost: 2, atk: 3, hp: 5 }, "Lights a candle each turn (up to 3). Each unit you deploy snuffs one and gains +2 Health.");
  path("ts_elite_motherwax", "effigy", "Mother Wax, the Effigy-Maker", 2, 2, 5, "Candles (up to 3, +2 Health). Once per turn, when an ally dies, a 1/1 wax copy of it takes its place.", {},
    "Rite · Poured in wax: at an Inn she pours one unit card from your deck into wax. It is gone for good.", "“Hold still. The wax remembers what the flesh forgets.”");
  path("ts_elite_motherwax", "choir", "Mother of the Choir", 3, 3, 5, "Lights a candle each turn (up to 5). Each unit you deploy snuffs one and gains +2/+2.", {},
    "The Waxen Choir: win a battle with Mother Wax and Alwen on the field.", "“Five candles for five voices. Sing.”");
  path("ts_elite_motherwax", "wick", "Mother Wax, the Wick", 2, 3, 5, "Candles (up to 3, +2 Health). Death: all allies gain +2/+2 for each lit candle.", {},
    "The wick: win 3 battles with all 3 candles lit at the end.", "“When I burn out, I burn for all of you.”");

  base("ts_elite_othren", "Othren", { cost: 5, atk: 8, hp: 9, guard: false }, "Stitch: on Deploy you may sacrifice an adjacent ally; Othren gains its Attack and Health.");
  path("ts_elite_othren", "colossus", "Othren, the Stitched Colossus", 5, 8, 9, "Guard. Stitch.", { guard: true },
    "Rite · The great stitching: at an Inn he stitches two unit cards from your deck into himself. Both are gone; he keeps their stats.", "“Two lives, one body. The procession grows.”");
  path("ts_elite_othren", "procession", "Othren, Master of the Procession", 5, 8, 10, "Stitch. Whenever another ally dies, Othren gains +1/+2.", {},
    "The procession: stitch 5 units in one act.", "“Every death adds a thread.”");
  path("ts_elite_othren", "surgeon", "Othren, the Penitent Surgeon", 5, 6, 9, "Deploy: fully heal all allies.", {},
    "Mercy for the stitched: his victims' procession appears on this map. Reach it and free them.", "“I sewed them together. Let me spend my life sewing people back up.”");

  base("ts_elite_sistervale", "Sister Vale", { cost: 3, atk: 2, hp: 6 }, "Start of your turn: Hymn on the enemy unit opposite her.");
  path("ts_elite_sistervale", "hymn", "Sister Vale, the Hollow Hymn", 3, 2, 6, "Start of your turn: Hymn on the strongest enemy unit. Enemy units have −1 Attack.", {},
    "Rite · The vow of silence: win 3 battles in a row without playing a tactic.", "“…” (She has not spoken since. The enemy hears her anyway.)");
  path("ts_elite_sistervale", "cantor", "Sister Vale, Cantor of the Procession", 3, 2, 7, "Start of your turn: Hymn on the enemy unit opposite her, and all allies gain 1 Armor.", {},
    "The Bellbound Procession: win a battle with Sister Vale and the Last Penitent on the field.", "“The procession walks again. I'll lead the hymn.”");
  path("ts_elite_sistervale", "unsung", "Sister Vale, the Unsung", 3, 2, 6, "Your units cannot be silenced. Start of your turn: Hymn on the two strongest enemy units.", {},
    "Silence against silence: beat the Ashen Abbot with Sister Vale on the field.", "“His silence broke. Mine never will.”");

  base("ts_elite_pale", "The Pale Confessor", { cost: 2, atk: 3, hp: 5 }, "Deploy: destroy an enemy unit with 2 Health or less, and heal your captain by its Attack.");
  path("ts_elite_pale", "absolver", "The Pale Absolver", 3, 3, 5, "Deploy: destroy an enemy unit with 5 Health or less, and heal your captain by its Attack.", {},
    "Rite · The heresy trial: he drags the Saint Beneath the Bells in as this act's boss. Beat it with him on the field.", "“The Saint confessed at the end. They always do.”");
  path("ts_elite_pale", "due", "The Confessor, Heretic's Due", 3, 3, 5, "Deploy: destroy an enemy unit with 2 Health or less. Whenever an enemy unit dies, 2 damage to the enemy captain.", {},
    "Isel's heresy: win a battle with the Confessor and Isel on the field.", "“Isel taught me every sin has a price. I collect.”");
  path("ts_elite_pale", "inquisitor", "The Pale Inquisitor", 3, 3, 5, "Deploy: destroy an enemy unit with 2 Health or less. Start of your turn: destroy an enemy unit with 2 Health or less.", {},
    "The confessions: his Deploy destroys 6 enemy units.", "“Six confessions. The seventh is already kneeling.”");

  base("ts_elite_rhett", "Rhett", { cost: 2, atk: 4, hp: 6 }, "Rise.", { tsRise: "once" });
  path("ts_elite_rhett", "peace", "Rhett, at Peace", 3, 4, 7, "Guard. Rise. Your other allies have Rise.", { guard: true, tsRise: "once" },
    "Rite · The fallen comrades: his old company's grave appears on this map. Reach it and lay them to rest.", "“They're at rest now. I'll stand watch for the living.”");
  path("ts_elite_rhett", "lord", "Rhett, the Grave-Lord", 3, 4, 6, "Rise. Whenever he rises, two 2/2 Gravebound rise with him.", { tsRise: "once" },
    "Raise them: at the same grave, raise his comrades instead.", "“Up, brothers. The watch isn't over.”");
  path("ts_elite_rhett", "risen", "Rhett, the Grave-Risen", 3, 4, 6, "Rise every time he dies, not just once, with +2 Attack each time.", { tsRise: "always" },
    "Again and again: Rhett rises 4 times in one act.", "“The grave keeps sending me back. I've stopped arguing.”");

  base("ts_elite_alwen", "Alwen", { cost: 2, atk: 3, hp: 5, guard: false }, "Deploy: choose a relic — +1 energy, heal your captain 4, or 2 Armor to all allies.");
  path("ts_elite_alwen", "saint", "Alwen, Relic-Saint", 3, 3, 5, "Deploy: choose two relics. While she lives, the first tactic you play each turn costs 0.", {},
    "Rite · The offering: at an Inn, give her one of your trinkets. It is gone for good.", "“A true relic is given, never kept.”");
  path("ts_elite_alwen", "keeper", "Alwen, Keeper of Relics", 3, 3, 6, "Choose a relic on Deploy and again at the start of each of your turns.", {},
    "The Waxen Choir: win a battle with Alwen and Mother Wax on the field.", "“Mother Wax lit the reliquary for me. It never goes dark now.”");
  path("ts_elite_alwen", "thief", "Alwen, the Relic-Thief", 3, 3, 5, "Deploy: choose a relic, and gain a random trinket you don't own for this battle.", {},
    "The hoard of relics: carry 6 trinkets.", "“Six relics? You have a collector's eye. So do I.”");

  base("ts_elite_penitent", "The Last Penitent", { cost: 2, atk: 2, hp: 3 }, "Penance: all allies gain +1 Attack this turn.");
  path("ts_elite_penitent", "aldric", "The Penitent, Ser Aldric", 2, 3, 7, "Guard. Penance: all allies gain +1 Attack this turn and +1 Health.", { guard: true },
    "Rite · The lost name: each encounter you finish with him gives a fragment of his name. On the third, he remembers — a knight.", "“Ser Aldric of the Bellward. I remember the oath now.”");
  path("ts_elite_penitent", "hask", "The Penitent, Brother Hask", 2, 2, 4, "Penance: 2 damage to every enemy unit.", {},
    "A different name: on the third fragment, he remembers he was a monk.", "“Brother Hask. I rang the bells. I'll ring them for you.”");
  path("ts_elite_penitent", "nameless", "The Nameless", 2, 3, 4, "Penance (costs 2 Health): all allies gain +2 Attack this turn.", {},
    "Forget it: on the third fragment, tell him to forget.", "“Then I am no one. No one has nothing to lose.”");

  // ── Named mercenaries ──
  E.isel_ash = { short: "Isel", paths: {}, rite: {}, line: {} };
  C.isel_ash.text = "Deploy: draw 1. Death or sacrifice: draw 2.";
  path("isel_ash", "voice", "Isel, Voice of the Choir", 2, 1, 3, "Deploy: draw 1. When sacrificed: draw 2, gain 1 energy and return to your hand.", { death: undefined, tsRole: "named" },
    "Rite · The choir's voice: sacrifice her in 3 battles.", "“Every time I burn, the choir sings louder.”");
  path("isel_ash", "reconciled", "Isel, the Reconciled", 2, 1, 3, "Deploy: draw 2. Kinship (Sereth): when sacrificed, gain 1 energy and ready an ally.", { death: undefined },
    "Reconciled: Sereth's Contested Rites end in peace.", "“Sereth and I share the fire now.”");
  path("isel_ash", "heretic", "Isel, the Ash Heretic", 2, 1, 4, "Deploy: draw 1. You may sacrifice another ally to draw 3.", { death: undefined },
    "The heresy: win a battle with Isel and the Pale Confessor on the field.", "“The Confessor showed me the heresy. It burns beautifully.”");
  E.torren_grey = { short: "Torren", paths: {}, rite: {}, line: {} };
  C.torren_grey.text = "Guard. Deploy: gain 2 Armor. While he lives, your captain takes 2 less damage per hit.";
  C.torren_grey.entry = null; // the old "maraGuard" entry only drew a stray Deploy label; his armor comes from summon (02)
  path("torren_grey", "shield", "Torren, the Captain's Shield", 3, 2, 7, "Guard. Toll (2). While Torren lives, your captain takes 3 less damage from every hit.", { guard: true, tsToll: 2 },
    "Rite · Guard the captain: beat an act boss without your captain dropping below half health, Torren in your deck.", "“Not a scratch on you, Captain. That's my job.”");
  path("torren_grey", "last", "Torren, the Last Standing", 3, 2, 6, "Guard. Captain takes 2 less damage. Whenever another ally dies, Torren gains 2 Armor and +1 Attack.", { guard: true },
    "The last standing: Torren is your last unit standing in 2 battles you win.", "“Last one standing. Again. It's getting to be a habit.”");
  path("torren_grey", "sold", "Torren, the Sold Shield", 3, 4, 9, "Guard. Toll (2). Captain takes 2 less damage.", { guard: true, tsToll: 2 },
    "A sold oath: a rich patron at an Inn buys his oath for you — 150 gold.", "“Bought and paid for. I keep my bargains.”");
  E.nara_fen = { short: "Nara", paths: {}, rite: {}, line: {} };
  path("nara_fen", "mother", "Nara, the Wolf-Mother", 2, 1, 5, "Handler. Deploy: your beasts gain +1 Attack. Once per turn, when an allied beast dies, a 2/1 Wolf pup takes its place.", {},
    "Rite · Grows on her own: lose 5 beasts in one act.", "“Five gone. I'll raise five more.”");
  path("nara_fen", "hunt", "Nara, the Old Hunt", 3, 2, 5, "Handler. Deploy: your beasts gain +1 Attack. Your Hunt units strike twice as hard.", {},
    "The old hunt: Veska's reckoning ends in reconciliation.", "“Veska and I hunt together again. Pity the prey.”");
  path("nara_fen", "pack", "Nara, Pack-Speaker", 2, 1, 4, "Handler. Deploy: your beasts gain +1 Attack. Wolves you deploy gain +1/+1 and Hunt.", {},
    "The pack-speaker: win a battle with Nara and Rimefang on the field.", "“Rimefang accepted me. The whole pack listens now.”");
  // Mara Vesk stays as designed; the Old Oath can still end with her keeping the field.

  // register every path as a trained card
  for (const b of Object.keys(E)) for (const p of Object.keys(E[b].paths)) {
    const key = registerTrainedCard(b, p);
    if (key && C[key]) {
      Object.assign(C[key], { rarity: "legendary", rare: true, uncommon: false });
      if (!CARD_ART[key]) CARD_ART[key] = CARD_ART[b];
    }
  }
  for (const id of R?.deck || []) if (id !== baseCardId(id)) registerTrainedCard(baseCardId(id), id.split(":")[2]);
  window.tsEliteV2 = E;
  const ELITE_BASES = new Set(Object.keys(E));

  // elites and named mercenaries only upgrade through their rites
  const priorCanTrain = canTrainCard;
  canTrainCard = function (id) {
    if (ELITE_BASES.has(baseCardId(id)) || NAMED.includes(baseCardId(id))) return false;
    return priorCanTrain.apply(this, arguments);
  };
  window.canTrainCard = canTrainCard;

  /* ════════════════════════════════════════════════════════════════
     2. FX — what each card does in battle
     ════════════════════════════════════════════════════════════════ */
  const FX = {};
  const fx = (b, p, o) => (FX[tk(b, p)] = o);
  const all = (b, o) => {
    fx(b, null, { ...(FX[b] || {}), ...o });
    for (const p of Object.keys(E[b]?.paths || {})) FX[tk(b, p)] = { ...o, ...(FX[tk(b, p)] || {}) };
  };
  const fxOf = (u) => FX[K(u)] || {};
  const strongest = (n, skip) =>
    foesA()
      .filter((f) => !skip || !skip(f))
      .sort((a, b) => enemyAttack(b) - enemyAttack(a) || b.hp - a.hp)
      .slice(0, n);
  function snare(f) {
    if (!f) return;
    f.tsSnared = true;
    bump("snares");
    log("SNARE: " + nm(f) + " skips its next attack.");
    pop(f, false, "Snared");
  }
  function hymn(f) {
    if (!f) return;
    f.tsHymn = true;
    pop(f, false, "Hymn");
  }
  function opposite(u) {
    const list = foesA();
    return list.find((f) => f.slot === u.slot) || list.sort((a, b) => Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot))[0];
  }
  function fuse(f, turns, dmg, splash, cap) {
    if (!f) return;
    (B.tsFuses ??= []).push({ uid: f.uid, slot: f.slot, at: B.turn + turns, dmg, splash, cap });
    f.tsFuse = B.turn + turns;
    log("FUSE: a charge is planted on " + nm(f) + " (" + turns + " turn" + (turns > 1 ? "s" : "") + ").");
    pop(f, false, "Fuse " + turns);
  }
  function destroyWeak(u, limit) {
    const t = foesA()
      .filter((f) => f.hp <= limit && !f.unbreakable && !/_unit$/.test(f.id))
      .sort((a, b) => enemyAttack(b) - enemyAttack(a))[0];
    if (!t) return false;
    const heal = Math.max(0, enemyAttack(t));
    t.hp = 0;
    B.hp = Math.min(R.max, B.hp + heal);
    log(nm(u) + " absolves " + nm(t) + "; your captain heals " + heal + ".");
    pop(t, false, "Absolved");
    return true;
  }
  const relicOpts = [
    ["energy", "+1 energy"],
    ["heal", "Heal captain 4"],
    ["armor", "2 Armor to all allies"],
  ];
  function relic(kind) {
    if (kind === "energy") B.energy++;
    if (kind === "heal") B.hp = Math.min(R.max, B.hp + 4);
    if (kind === "armor") alive().forEach((a) => armor(a, 2));
    log("Alwen's relic: " + (relicOpts.find((o) => o[0] === kind)?.[1] || kind) + ".");
  }

  // Garran
  fx("garran_vale", null, { atk: () => (baseAlive("mara_vesk") ? 2 : 0) });
  // Maela
  fx("ts_elite_maela", null, { deploy: () => strongest(1).forEach(snare) });
  fx("ts_elite_maela", "queen", { deploy: () => (strongest(2).forEach(snare), addHand("ts_tok_provisions")) });
  fx("ts_elite_maela", "snare", { deploy: () => strongest(1).forEach(snare) });
  fx("ts_elite_maela", "turncoat", { deploy: () => (strongest(1).forEach(snare), (R.gold += 8), log("Maela steals 8 gold.")) });
  // Orric
  fx("ts_elite_orric", "gate", {
    deploy: (u) => (u.atk += R.tsOrricAtk || 0),
    kill: (u, f, before) => {
      R.tsOrricAtk = (R.tsOrricAtk || 0) + 1;
      u.atk++;
      if (before >= 5) {
        R.orricHealthBonus = (R.orricHealthBonus || 0) + 1;
        u.max++;
        u.hp++;
      }
    },
  });
  fx("ts_elite_orric", "revenant", { rise: (u) => [u, ...adj(u)].forEach((a) => armor(a, 3)) });
  // Rusk
  const ruskDeploy = () => (addHand("recruit"), addHand("recruit"));
  fx("ts_elite_rusk", null, { deploy: ruskDeploy });
  fx("ts_elite_rusk", "paid", { deploy: (u) => (ruskDeploy(), alive().filter(isRecruit).forEach((r) => r.atk++)), allyDeploy: (u, n) => isRecruit(n) && n.atk++ });
  fx("ts_elite_rusk", "sergeant", { turn: () => addHand("recruit"), deploy: () => alive().filter(isRecruit).forEach((r) => grow(r, 1, 1)), allyDeploy: (u, n) => isRecruit(n) && grow(n, 1, 1) });
  fx("ts_elite_rusk", "last", { deploy: ruskDeploy, allyDeath: (u, d) => isRecruit(d) && (grow(u, 1, 1), (B.enemy -= 1)) });
  // Hessa
  fx("ts_elite_hessa", null, { deploy: () => (B.tsHessa = foesA().map((f) => f.uid)) });
  fx("ts_elite_hessa", "crows", { deploy: () => { for (let i = 0; i < 2; i++) if (B.allies.length < 6) summon("raven"); R.route?.flat().forEach((n) => (n.fog = false)); } });
  fx("ts_elite_hessa", "trail", { deploy: () => alive().filter(isBeast).forEach((b) => ((b.sneakTurn = B.turn), temp(b, 1))) });
  fx("ts_elite_hessa", "fog", { attacked: () => draw(1) });
  // Bram
  fx("ts_elite_bram", "sworn", { atk: (u) => (alive().some((a) => a !== u) ? 2 : 0) });
  // Ysolda
  fx("ts_elite_ysolda", null, { deploy: () => shuffleIn("ts_tok_ration", 2) });
  fx("ts_elite_ysolda", "factor", { deploy: () => (shuffleIn("ts_tok_ration_f", 2), (B.warPreparations = (B.warPreparations || 0) + 1), B.energy++) });
  fx("ts_elite_ysolda", "hoard", { deploy: () => { shuffleIn("ts_tok_ration", 2); const n = Math.min(5, Math.floor(R.gold / 50)); alive().forEach((a) => armor(a, n)); log("The hoard: all allies gain " + n + " Armor."); } });
  fx("ts_elite_ysolda", "kitchen", { deploy: () => shuffleIn("ts_tok_ration_k", 2) });
  // Corven
  const rally = (extra) => (u, n) => {
    if (Math.abs(n.slot - u.slot) !== 1) return;
    grow(n, 1, 1);
    if (extra) extra(n);
    pop(n, true, "Rally +1/+1");
  };
  fx("ts_elite_corven", null, { allyDeploy: rally() });
  fx("ts_elite_corven", "lord", { allyDeploy: rally((n) => (n.ready = true)) });
  fx("ts_elite_corven", "breaker", { allyDeploy: rally(), deploy: () => foesA().forEach((f) => ((f.tsNoGuard = true), (f.armor = 0))) });
  fx("ts_elite_corven", "iron", { allyDeploy: rally(), allyDeath: (u, d) => Math.abs(d.slot - u.slot) === 1 && (u.atk += Math.max(0, d.atk)) });
  // Sereth
  all("sereth_cinder", { sacrifice: (u) => { if (u.tsSerethTurn === B.turn) return; u.tsSerethTurn = B.turn; alive().forEach((a) => (armor(a, 1), temp(a, 1))); log("Sereth's confession: all allies gain 1 Armor and +1 Attack."); } });
  fx("sereth_cinder", "sole", { ...FX[tk("sereth_cinder", "sole")], sacrificeAny: () => draw(1) });
  fx("sereth_cinder", "reconciled", { ...FX[tk("sereth_cinder", "reconciled")], turn: () => baseAlive("isel_ash") && alive().forEach((a) => armor(a, 2)) });
  fx("sereth_cinder", "pyre", { death: () => { foesA().forEach((f) => tsDamageUnit(f, 4)); log("THE PYRE: 4 damage to every enemy unit."); } });
  delete FX[tk("sereth_cinder", "pyre")].sacrifice;
  // Dorran
  all("ts_elite_dorran", { atk: (u) => Math.floor((u.armor || 0) / 2), turn: (u) => armor(u, 2) });
  fx("ts_elite_dorran", "wall", { atk: (u) => Math.floor((u.armor || 0) / 2), turn: (u) => { armor(u, 2); adj(u).forEach((a) => armor(a, Math.floor((u.armor || 0) / 2))); } });
  fx("ts_elite_dorran", "bastion", { atk: (u) => Math.floor((u.armor || 0) / 2), turn: (u) => (u.armor = Math.min(20, Math.max(2, (u.armor || 0) * 2))) });
  fx("ts_elite_dorran", "unmoving", { turn: (u) => armor(u, 2) });
  // Kestrel
  const fusePick = (turns, dmg, splash, cap) => (u) => foesA().length && pick("fuse", u, { turns, dmg, splash, cap });
  fx("ts_elite_kestrel", null, { deploy: fusePick(2, 5, 2, 0) });
  fx("ts_elite_kestrel", "powder", { deploy: fusePick(1, 6, 3, 0) });
  fx("ts_elite_kestrel", "tunnel", { deploy: fusePick(2, 5, 2, 5) });
  fx("ts_elite_kestrel", "fuse", { deploy: fusePick(2, 5, 2, 0), death: () => { B.enemy -= 6; foesA().forEach((f) => tsDamageUnit(f, 3)); log("THE BURNING FUSE: 6 to the enemy captain and 3 to every enemy unit."); } });
  // Mirelle
  fx("ts_elite_mirelle", null, { aura: () => 1, death: () => { alive().forEach((a) => (a.hp -= 1)); log("Mirelle's banner falls: every ally loses 1 Health."); } });
  fx("ts_elite_mirelle", "standard", { aura: () => 1 });
  fx("ts_elite_mirelle", "twin", { aura: () => 1, deploy: (u) => alive().forEach((a) => a !== u && grow(a, 0, 1)), allyDeploy: (u, n) => grow(n, 0, 1) });
  fx("ts_elite_mirelle", "black", { aura: () => 2, turn: () => alive().forEach((a) => (a.hp = Math.max(1, a.hp - 1))) });
  // Rimefang
  all("ts_elite_varric", { deploy: (u) => (u.hunt = true) });
  fx("ts_elite_varric", null, { deploy: (u) => (u.hunt = true), atk: (u) => alive().filter((a) => a !== u && isWolf(a)).length });
  fx("ts_elite_varric", "alpha", { deploy: (u) => { u.hunt = true; alive().filter((a) => a !== u && isWolf(a)).forEach((w) => grow(w, 1, 1)); }, allyDeploy: (u, n) => isWolf(n) && (grow(n, 1, 1), (n.ready = true)) });
  fx("ts_elite_varric", "father", { deploy: (u) => { u.hunt = true; for (let i = 0; i < 2; i++) if (B.allies.length < 6) summon("wolf"); } });
  fx("ts_elite_varric", "maw", { deploy: (u) => ((u.hunt = true), (u.devour = 3)), kill: (u) => u.atk++ });
  // Tamsin
  fx("ts_elite_tamsin", null, { deploy: () => { if (R.gold < 10) return log("Tamsin finds your purse too light."); R.gold -= 10; spent(10); alive().forEach((a) => a.atk++); log("Tamsin pays 10 gold: all allies +1 Attack."); } });
  fx("ts_elite_tamsin", "general", { allyDeploy: (u, n) => R.gold >= 100 && grow(n, 1, 1) });
  fx("ts_elite_tamsin", "levy", { deploy: () => alive().filter(isRecruit).forEach((r) => r.atk++), allyDeploy: (u, n) => isRecruit(n) && n.atk++, allyDeath: (u, d) => isRecruit(d) && (R.gold += 3) });
  fx("ts_elite_tamsin", "ledger", { deploy: () => { const n = Math.floor(Math.min(30, R.gold) / 3); if (!n) return; R.gold -= n * 3; spent(n * 3); B.enemy -= n; log("The blood ledger: " + n * 3 + " gold becomes " + n + " damage."); } });
  // Grond
  fx("ts_elite_halvek", null, { hit: (u) => (u.tsHits || 0) < 4 && (u.tsHits = (u.tsHits || 0) + 1) && u.atk++ });
  fx("ts_elite_halvek", "den", { hit: (u) => (u.tsHits || 0) < 4 && (u.tsHits = (u.tsHits || 0) + 1) && u.atk++ });
  fx("ts_elite_halvek", "awake", { hit: (u) => u.atk++, turn: (u) => (u.hp = Math.min(u.max, u.hp + 3)) });
  fx("ts_elite_halvek", "berserk", { atk: (u) => Math.floor((u.max - u.hp) / 2) });
  // Edris
  fx("ts_elite_edris", "doctrine", { allyDeploy: (u, n) => Math.abs(n.slot - u.slot) === 1 && (n.tsPikeWall = 2) });
  // Veska
  fx("veska_thorn", "hunt", { deploy: () => baseAlive("nara_fen") && alive().filter(isBeast).forEach((b) => grow(b, 1, 1)), allyDeploy: (u, n) => isBeast(n) && baseAlive("nara_fen") && grow(n, 1, 1) });
  fx("veska_thorn", "coin", { deploy: (u) => (u.hunt = true) });
  fx("veska_thorn", "bell", { turn: () => { if (B.turn % 3) return; foesA().forEach((f) => tsDamageUnit(f, 3)); log("THE BELL TOLLS: 3 damage to every enemy unit."); pop(null, false, "Bell −3"); } });
  // Mother Wax
  const candleCap = (u) => (isKey(u, "ts_elite_motherwax", "choir") ? 5 : 3);
  all("ts_elite_motherwax", {
    turn: (u) => (B.tsCandles = Math.min(candleCap(u), (B.tsCandles || 0) + 1)),
    allyDeploy: (u, n) => { if (!(B.tsCandles > 0) || B.tsCandleUid === n.uid) return; B.tsCandleUid = n.uid; B.tsCandles--; isKey(u, "ts_elite_motherwax", "choir") ? grow(n, 2, 2) : grow(n, 0, 2); pop(n, true, "Candle"); },
    chip: () => "Candles " + (B.tsCandles || 0),
  });
  fx("ts_elite_motherwax", "effigy", { ...FX[tk("ts_elite_motherwax", "effigy")], allyDeath: (u, d) => {
    if (B.tsEffigyTurn === B.turn || d.tsToken || B.allies.length >= 6) return;
    B.tsEffigyTurn = B.turn;
    (B.tsWaxQueue ??= []).push({ card: K(d), slot: d.slot });
  } });
  fx("ts_elite_motherwax", "wick", { ...FX[tk("ts_elite_motherwax", "wick")], death: () => { const n = B.tsCandles || 0; if (n) alive().forEach((a) => grow(a, 2 * n, 2 * n)); log("The wick burns out: all allies +" + 2 * n + "/+" + 2 * n + "."); } });
  // Othren
  const stitchPick = (u) => adj(u).length && pick("stitch", u, {});
  fx("ts_elite_othren", null, { deploy: stitchPick });
  fx("ts_elite_othren", "colossus", { deploy: stitchPick });
  fx("ts_elite_othren", "procession", { deploy: stitchPick, allyDeath: (u) => grow(u, 1, 2) });
  fx("ts_elite_othren", "surgeon", { deploy: () => alive().forEach((a) => (a.hp = a.max)) });
  // Sister Vale
  fx("ts_elite_sistervale", null, { turn: (u) => hymn(opposite(u)) });
  fx("ts_elite_sistervale", "hymn", { turn: () => strongest(1).forEach(hymn), foeAtk: () => -1 });
  fx("ts_elite_sistervale", "cantor", { turn: (u) => (hymn(opposite(u)), alive().forEach((a) => armor(a, 1))) });
  fx("ts_elite_sistervale", "unsung", { turn: () => strongest(2).forEach(hymn) });
  // Pale Confessor
  const confess = (limit) => (u) => destroyWeak(u, limit) && bump("paleKills");
  fx("ts_elite_pale", null, { deploy: confess(2) });
  fx("ts_elite_pale", "absolver", { deploy: confess(5) });
  fx("ts_elite_pale", "due", { deploy: confess(2), foeDeath: () => (B.enemy -= 2) });
  fx("ts_elite_pale", "inquisitor", { deploy: confess(2), turn: (u) => destroyWeak(u, 2) });
  // Rhett
  fx("ts_elite_rhett", "lord", { rise: () => { for (let i = 0; i < 2; i++) if (B.allies.length < 6) silentSummon("ts_tok_gravebound"); log("Two Gravebound rise with Rhett."); } });
  fx("ts_elite_rhett", "risen", { rise: (u, n) => (u.atk += 2 * n) });
  // Alwen
  fx("ts_elite_alwen", null, { deploy: (u) => pick("relic", u, { n: 1 }) });
  fx("ts_elite_alwen", "saint", { deploy: (u) => pick("relic", u, { n: 2 }) });
  fx("ts_elite_alwen", "keeper", { deploy: (u) => pick("relic", u, { n: 1 }), turn: (u) => pick("relic", u, { n: 1 }) });
  fx("ts_elite_alwen", "thief", {
    deploy: (u) => {
      pick("relic", u, { n: 1 });
      const pool = Object.keys(T).filter((id) => !R.trinkets.includes(id) && T[id].v2 && !T[id].retired && !T[id].boss && !T[id].company && !T[id].contract && !/^ts_token_|_chain$|_censer$|_bell$/.test(id));
      const id = pool[Math.floor(Math.random() * pool.length)];
      if (id) {
        R.trinkets.push(id);
        (B.tsBorrowed ??= []).push(id);
        log("Alwen lifts " + T[id].name + " for this battle.");
      }
    },
  });
  // Penitent
  fx("ts_elite_penitent", null, { turn: (u) => { u.hp -= 1; alive().forEach((a) => temp(a, 1)); pop(u, true, "Penance"); } });
  fx("ts_elite_penitent", "aldric", { turn: (u) => { u.hp -= 1; alive().forEach((a) => (temp(a, 1), grow(a, 0, 1))); pop(u, true, "Penance"); } });
  fx("ts_elite_penitent", "hask", { turn: (u) => { u.hp -= 1; foesA().forEach((f) => tsDamageUnit(f, 2)); pop(u, true, "Penance"); } });
  fx("ts_elite_penitent", "nameless", { turn: (u) => { u.hp -= 2; alive().forEach((a) => temp(a, 2)); pop(u, true, "Penance"); } });
  // Isel (her old deploy draw of 1 and base death draw still run)
  fx("isel_ash", null, { death: () => draw(1) });
  fx("isel_ash", "voice", { sacrificed: (u) => { draw(2); B.energy++; (B.tsReturnHand ??= []).push(K(u)); } });
  fx("isel_ash", "reconciled", { deploy: () => draw(1), sacrificed: () => { if (!baseAlive("sereth_cinder")) return; B.energy++; const r = alive().find((a) => !a.ready); if (r) r.ready = true; } });
  fx("isel_ash", "heretic", { deploy: (u) => alive().some((a) => a !== u) && pick("heresy", u, {}) });
  // Torren
  fx("torren_grey", "last", { allyDeath: (u) => (armor(u, 2), u.atk++) });
  // Nara
  fx("nara_fen", "mother", { allyDeath: (u, d) => { if (!isBeast(d) || B.tsPupTurn === B.turn || d.tsToken) return; B.tsPupTurn = B.turn; (B.tsPupQueue ??= []).push(d.slot); } });
  fx("nara_fen", "pack", { allyDeploy: (u, n) => isWolf(n) && (grow(n, 1, 1), (n.hunt = true)) });
  window.tsEliteFX = FX;

  /* ── helpers that depend on FX ── */
  const captainShield = () => Math.max(0, ...alive().map((u) => (isKey(u, "torren_grey", "shield") ? 3 : BS(u) === "torren_grey" ? 2 : 0)));
  function pikeFrom(a) {
    if (a.tsPikeWall) return a.tsPikeWall;
    const k = K(a);
    if (k === "ts_elite_edris" || k === tk("ts_elite_edris", "doctrine")) return 2;
    if (k === tk("ts_elite_edris", "pass")) return 3;
    return 0;
  }
  function tollFor(t) {
    let amt = C[K(t)]?.tsToll || 0,
      src = amt ? t : null,
      pike = false;
    for (const a of adj(t)) {
      const p = pikeFrom(a);
      if (p > amt) (amt = p), (src = a), (pike = true);
    }
    const extra = window.tsExtraToll?.(t) || 0;
    if (extra > amt) (amt = extra), (src = null), (pike = false);
    if (keyAlive("ts_elite_edris", "line") && amt < 2) {
      amt = 2;
      src = alive().find((a) => isKey(a, "ts_elite_edris", "line"));
      pike = true;
    }
    return { amt, src, pike };
  }
  function silentSummon(id, slot) {
    B.tsSilent = (B.tsSilent || 0) + 1;
    const before = new Set(B.allies);
    if (Number.isInteger(slot) && !B.allies.some((x) => x.slot === slot && x.hp > 0)) tsRequestedSlot = slot;
    try {
      summon(id);
    } finally {
      B.tsSilent--;
    }
    return B.allies.find((x) => !before.has(x));
  }

  // shared with ts-keywords-for-all (end of this file), which gives these keywords to ordinary units and enemies
  window.tsKw = { fx, fxOf, K, alive, foesA, adj, grow, temp, armor, pop, log, snare, hymn, fuse, strongest, opposite, tollFor };

  /* ── pickers (Fuse target, Stitch, Isel's heresy, Alwen's relics) ── */
  function pick(kind, src, data) {
    (B.tsPicks ??= []).push({ kind, src: src.uid, ...data });
  }
  const PICK = {
    fuse: { side: "enemy", prompt: "Kestrel: choose an enemy unit for the charge." },
    stitch: { side: "ally", optional: true, prompt: "Othren: choose an adjacent ally to stitch, or skip.", ok: (s, t) => Math.abs(t.slot - s.slot) === 1 },
    heresy: { side: "ally", optional: true, prompt: "Isel: sacrifice another ally to draw 3, or skip.", ok: (s, t) => t !== s },
    relic: { side: "option", prompt: "Alwen: choose a relic." },
  };
  function curPick() {
    while (B?.tsPicks?.length) {
      const p = B.tsPicks[0];
      const s = B.allies.find((u) => u.uid === p.src);
      const valid = s && s.hp > 0 && (PICK[p.kind].side !== "enemy" || foesA().length) && (PICK[p.kind].side !== "ally" || alive().some((t) => t !== s && PICK[p.kind].ok(s, t)));
      if (valid) return { p, s };
      B.tsPicks.shift();
    }
    return null;
  }
  function resolvePick(target, option) {
    const c = curPick();
    if (!c) return;
    const { p, s } = c;
    if (p.kind === "fuse") fuse(target, p.turns, p.dmg, p.splash, p.cap);
    if (p.kind === "stitch") {
      const gain = [Math.max(0, target.atk), target.hp];
      sacrifice(target);
      target.hp = 0;
      grow(s, gain[0], gain[1]);
      bump("stitches");
      log("STITCH: Othren takes " + nm(target) + " into himself (+" + gain[0] + "/+" + gain[1] + ").");
      // the Colossus may take the ally on his other side as well
      if (C[K(s)]?.tsStitchTwice && !p.again) {
        p.again = true;
        cleanup();
        if (!checkEnd()) renderBattle();
        return;
      }
    }
    if (p.kind === "heresy") {
      sacrifice(target);
      target.hp = 0;
      draw(3);
      log("Isel's heresy: " + nm(target) + " burns; draw 3.");
    }
    if (p.kind === "relic") {
      relic(option);
      if (--p.n > 0) return renderBattle();
    }
    B.tsPicks.shift();
    cleanup();
    if (!checkEnd()) renderBattle();
  }
  window.tsRitePick = function (opt) {
    const c = curPick();
    if (!c) return;
    if (opt === "skip") {
      if (!PICK[c.p.kind].optional) return;
      B.tsPicks.shift();
      return renderBattle();
    }
    resolvePick(null, opt);
  };
  const block = (fn) =>
    function () {
      const c = curPick();
      if (c) return toast(PICK[c.p.kind].prompt);
      return fn.apply(this, arguments);
    };

  /* ════════════════════════════════════════════════════════════════
     3. ENGINE — hooks into the battle
     ════════════════════════════════════════════════════════════════ */
  // deploy
  const priorSummon = summon;
  summon = function (id) {
    if (!B) return priorSummon.apply(this, arguments);
    const before = new Set(B.allies);
    const ok = priorSummon.apply(this, arguments);
    const u = B.allies.find((x) => !before.has(x));
    if (!u) return ok;
    if (B.tsSilent) return ok;
    const c = C[K(u)] || {};
    if (c.tsWages) {
      R.gold = Math.max(0, R.gold - c.tsWages);
      spent(c.tsWages);
      if (BS(u) === "ts_elite_rusk") rs("ts_elite_rusk").wagesPaid = (rs("ts_elite_rusk").wagesPaid || 0) + c.tsWages;
      log(nm(u) + " takes " + c.tsWages + " gold in wages.");
    }
    if (c.tsHunt) u.hunt = true;
    try {
      fxOf(u).deploy?.(u);
      for (const a of alive()) if (a !== u) fxOf(a).allyDeploy?.(a, u);
    } catch (e) {
      console.warn("ts-elites-v2 deploy", e);
    }
    return ok;
  };
  // wages: no gold, no deploy
  const priorPlay = play;
  play = function (i) {
    const id = B?.hand?.[i];
    const w = id && C[id]?.tsWages;
    if (w && R.gold < w) {
      if (baseCardId(id) === "ts_elite_rusk") {
        const s = rs("ts_elite_rusk"),
          a = actC(s);
        if (B.tsRuskFail !== B.turn) {
          B.tsRuskFail = B.turn;
          a.fails = (a.fails || 0) + 1;
        }
        if (a.fails >= 2) {
          const di = R.deck.indexOf(id);
          if (di >= 0) R.deck.splice(di, 1);
          B.hand.splice(i, 1);
          R.journal.push("Rusk the Unpaid walked out. Twice unpaid is once too many.");
          toast("Rusk walks out: twice unpaid in one act.");
          return renderBattle();
        }
      }
      return toast(C[id].name + " wants " + w + " gold in wages.");
    }
    return priorPlay.apply(this, arguments);
  };
  play = block(play);
  // costs: Rusk makes Recruits free, Alwen makes the first tactic free
  const priorCost = battleCardCost;
  battleCardCost = function (id) {
    const c = priorCost.apply(this, arguments);
    if (!B || !C[id]) return c;
    if (baseCardId(id) === "recruit" && keyAlive("ts_elite_rusk", "paid")) return 0;
    if (C[id].type !== "unit" && keyAlive("ts_elite_alwen", "saint") && B.tsAlwenFree !== B.turn) return 0;
    return c;
  };
  const priorPay = pay;
  pay = function (i) {
    const id = B?.hand?.[i];
    const freeAlwen = id && C[id]?.type !== "unit" && battleCardCost(id) === 0 && keyAlive("ts_elite_alwen", "saint") && B.tsAlwenFree !== B.turn && C[id].cost > 0;
    const r = priorPay.apply(this, arguments);
    if (id && C[id]?.type !== "unit") {
      bump("tactics");
      if (freeAlwen) B.tsAlwenFree = B.turn;
      if (/^ts_tok_ration/.test(id)) bump("rations");
    }
    return r;
  };
  // sneak, guard
  const priorSneak = unitSneaks;
  unitSneaks = function (u) {
    return priorSneak.apply(this, arguments) || (!!u && B?.allies?.includes(u) && !!C[K(u)]?.tsSneak);
  };
  const priorGuard = unitGuard;
  unitGuard = function (u) {
    if (u?.tsNoGuard) return false;
    if (priorGuard.apply(this, arguments)) return true;
    return !!(u && B?.allies?.includes(u) && adj(u).some((a) => isKey(a, "garran_vale", "oath")));
  };
  window.unitGuard = unitGuard;
  // attack values
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let a = priorAtk.apply(this, arguments);
    if (!u || foe || !B || !B.allies.includes(u)) return a;
    a += fxOf(u).atk?.(u) || 0;
    for (const s of alive()) a += fxOf(s).aura?.(s, u) || 0;
    a += window.tsBondAtk?.(u) || 0; // bonds and rivalries between elites (18-elite-stories.js)
    if (unitHunts(u) && keyAlive("nara_fen", "hunt")) a *= 2;
    return a;
  };
  window.effectiveAttack = effectiveAttack;
  const priorEnemyAtk = enemyAttack;
  enemyAttack = function (f) {
    let a = priorEnemyAtk.apply(this, arguments);
    if (!B || !f) return a;
    for (const s of alive()) a += fxOf(s).foeAtk?.(s, f) || 0;
    if (f.maraVulnerable && keyAlive("ts_elite_mirelle", "twin")) a -= 1;
    return Math.max(0, a);
  };
  // snare and hymn: the enemy waits. Also used to know which enemy is acting.
  const priorWait = abbessWaiting;
  abbessWaiting = function (f) {
    if (B && B.tsEnemyPhase && B.allies) {
      // settle the captain's shield for the hit before this one
      if (Number.isFinite(B.tsHpMark) && B.hp < B.tsHpMark) {
        const back = Math.min(B.tsHpMark - B.hp, B.tsShieldNow || 0);
        if (back) {
          B.hp += back;
          log("Torren shields your captain (" + back + ").");
        }
      }
      B.tsHpMark = B.hp;
      B.tsShieldNow = captainShield();
      B.tsActing = f;
    }
    if (f && (f.tsSnared || f.tsHymn)) return true;
    return priorWait.apply(this, arguments);
  };
  // enemy hits: Toll, Orric's interception, Grond, Garran
  const priorHit = hitAllyFromEnemy;
  hitAllyFromEnemy = function (attacker, target, damage) {
    const enemyTurn = B?.tsEnemyPhase && attacker && B.tsActing === attacker;
    if (enemyTurn && target && B.allies.includes(target)) {
      const keeper = adj(target).find((a) => isKey(a, "ts_elite_orric", "keeper"));
      if (keeper && !isKey(target, "ts_elite_orric", "keeper")) {
        log("Orric steps in front of " + nm(target) + ".");
        target = keeper;
      }
      const toll = tollFor(target);
      if (toll.amt > 0 && attacker.hp > 0) {
        const before = attacker.hp;
        tsDamageUnit(attacker, toll.amt);
        const dealt = before - Math.max(0, attacker.hp);
        pop(attacker, false, "Toll −" + toll.amt);
        if (toll.src && BS(toll.src) === "garran_vale" && toll.src === target) bump("garranToll", dealt);
        if (attacker.hp <= 0) {
          if (toll.pike) bump("pikeKills");
          if (toll.src && isKey(toll.src, "garran_vale", "living")) {
            R.gold += 5;
            log("The Living Toll collects 5 gold.");
          }
          log(nm(attacker) + " dies paying the toll.");
          return;
        }
      }
    }
    B && (B.tsCurAttacker = attacker);
    const oldHp = target?.hp;
    const r = priorHit.call(this, attacker, target, damage);
    if (B) B.tsCurAttacker = null;
    if (target && B?.allies?.includes(target) && target.hp < oldHp) {
      fxOf(target).hit?.(target);
      if (unitGuard(target)) alive().filter((a) => isKey(a, "garran_vale", "paid")).forEach((g) => g.atk++);
    }
    return r;
  };
  // damage taken: snared double, Grond's den, Edris' pass, Dorran's reflection
  const priorDmg = tsDamageUnit;
  const dmgWrap = function (u, n) {
    if (!B || !u || !(n > 0)) return priorDmg.apply(this, arguments);
    if (B.foes.includes(u)) {
      if (u.tsSnared && keyAlive("ts_elite_maela", "snare")) n *= 2;
      return priorDmg.call(this, u, n);
    }
    if (B.allies.includes(u)) {
      if (isBeast(u) && adj(u).some((a) => isKey(a, "ts_elite_halvek", "den"))) n = Math.ceil(n / 2);
      if (u.tsEdris !== B.turn && adj(u).some((a) => isKey(a, "ts_elite_edris", "pass"))) {
        u.tsEdris = B.turn;
        n = Math.ceil(n / 2);
      }
      const absorbed = Math.min(u.armor || 0, n);
      const r = priorDmg.call(this, u, n);
      if (absorbed && BS(u) === "ts_elite_dorran") {
        bump("dorranAbsorb", absorbed);
        const atk = B.tsCurAttacker;
        if (isKey(u, "ts_elite_dorran", "unmoving") && atk && atk.hp > 0 && B.foes.includes(atk)) {
          B.tsCurAttacker = null;
          priorDmg.call(this, atk, absorbed);
          pop(atk, false, "Reflect −" + absorbed);
        }
      }
      return r;
    }
    return priorDmg.apply(this, arguments);
  };
  tsDamageUnit = dmgWrap;
  window.tsDamageUnit = dmgWrap;
  // kills: who struck the blow
  const priorDevour = hitEnemyWithDevour;
  hitEnemyWithDevour = function (attacker, enemy, amount) {
    const old = enemy?.hp;
    const orricBefore = R?.orricHealthBonus || 0;
    const r = priorDevour.apply(this, arguments);
    if (B && enemy && old > 0 && enemy.hp <= 0 && attacker && B.allies.includes(attacker)) {
      enemy.tsKiller = attacker;
      fxOf(attacker).kill?.(attacker, enemy, orricBefore);
      if (BS(attacker) === "ts_elite_varric") bump("rimeKills");
    }
    return r;
  };
  // sacrifices
  const priorSac = sacrifice;
  sacrifice = function (u) {
    const r = priorSac.apply(this, arguments);
    if (!B || !u) return r;
    u.tsSacrificed = true;
    bump("sacs");
    if (BS(u) === "isel_ash") (B.tsC ??= {}).iselSac = 1;
    for (const s of alive()) if (s !== u) {
      fxOf(s).sacrifice?.(s, u);
      fxOf(s).sacrificeAny?.(s, u);
    }
    fxOf(u).sacrificed?.(u);
    return r;
  };
  // deaths, rises, banners, wax and pups
  let cleaning = 0;
  const priorCleanup = cleanup;
  cleanup = function () {
    if (!B || cleaning > 3) return priorCleanup.apply(this, arguments);
    cleaning++;
    try {
      // Mirelle's reclaimed standard
      const std = alive().find((a) => isKey(a, "ts_elite_mirelle", "standard"));
      if (!B.tsStandardUsed) {
        const dying = B.allies.find((a) => a.hp <= 0 && !a.tsSacrificed && a !== std && (std || false));
        if (dying && std) {
          B.tsStandardUsed = true;
          dying.hp = 1;
          armor(dying, 3);
          log("The reclaimed standard holds " + nm(dying) + " on their feet.");
        }
      }
      const beforeA = [...B.allies],
        beforeF = [...B.foes];
      const r = priorCleanup.apply(this, arguments);
      if (!B) return r;
      const goneA = beforeA.filter((u) => !B.allies.includes(u) && u.hp <= 0);
      const goneF = beforeF.filter((u) => !B.foes.includes(u) && u.hp <= 0);
      let again = false;
      for (const d of goneA) {
        const base = BS(d);
        (B.tsDead ??= []).push(base);
        if (isRecruit(d)) bump("recruitDeaths");
        if (isBeast(d)) bump("beastDeaths");
        if (d.tsToken || d.tsRisenCopy) {
          const at = B.discard.lastIndexOf(K(d));
          if (at >= 0 && d.tsToken) B.discard.splice(at, 1);
        }
        const f = fxOf(d);
        try {
          f.death?.(d);
        } catch (e) {
          console.warn(e);
        }
        for (const a of alive()) fxOf(a).allyDeath?.(a, d);
        // Rise
        const c = C[K(d)] || {};
        const peace = alive().some((a) => isKey(a, "ts_elite_rhett", "peace"));
        const uses = (B.tsRiseUses ??= {});
        const tag = K(d) + "@" + (d.tsOrigin || d.uid);
        const can = c.tsRise === "always" || ((c.tsRise === "once" || peace) && !uses[tag]);
        if (can && !d.tsToken) {
          uses[tag] = (uses[tag] || 0) + 1;
          window.tsHoldRise(d);
          log(nm(d) + " will rise again.");
        }
        if (base === "ts_elite_mirelle" || f.death) again = true;
      }
      for (const f of goneF) {
        for (const a of alive()) fxOf(a).foeDeath?.(a, f);
        const killer = f.tsKiller;
        if (killer) {
          if (isBeast(killer) && alive().some((a) => BS(a) === "veska_thorn" && !isKey(a, "veska_thorn", "coin"))) R.gold += 4;
        }
        if (keyAlive("veska_thorn", "coin")) R.gold += 8;
      }
      if (B.tsReturnHand?.length) {
        for (const k of B.tsReturnHand.splice(0)) {
          const at = B.discard.lastIndexOf(k);
          if (at >= 0) B.discard.splice(at, 1);
          addHand(k);
        }
      }
      if (B.tsWaxQueue?.length) {
        for (const w of B.tsWaxQueue.splice(0)) {
          const u = silentSummon(w.card, w.slot);
          if (u) {
            u.atk = 1;
            u.hp = 1;
            u.max = 1;
            u.tsToken = true;
            log("A wax copy of " + nm(u) + " takes its place.");
          }
        }
      }
      if (B.tsPupQueue?.length) {
        for (const s of B.tsPupQueue.splice(0)) {
          const u = silentSummon("ts_tok_pup", s);
          if (u) u.tsToken = true;
        }
      }
      // Desertion
      if (B.hp < R.max / 2) {
        for (const u of alive()) if (C[K(u)]?.tsDesert) {
          B.allies.splice(B.allies.indexOf(u), 1);
          B.discard.push(K(u));
          log(nm(u) + " deserts the battle.");
        }
      }
      if ((again || goneA.length) && B.allies.some((u) => u.hp <= 0)) priorCleanup.apply(this, arguments);
      B.tsMinHp = Math.min(B.tsMinHp ?? B.hp, B.hp);
      return r;
    } finally {
      cleaning--;
    }
  };
  // player attacks: Last Stand extra attacks, Hessa draws
  const priorEnemyTarget = enemyTarget;
  enemyTarget = function (i) {
    if (B) B.tsEnemyPhase = false;
    const a = !targeting && attack !== null ? B?.allies?.[attack] : null;
    const wasReady = a?.ready;
    const r = priorEnemyTarget.apply(this, arguments);
    // with the strike animation on (03's player-attack cinematic) the attack lands later,
    // and the cinematic calls tsAfterAllyAttack itself
    if (a && wasReady && !a.ready) afterAttack(a);
    return r;
  };
  function afterAttack(a) {
    if (!B || !a || a.hp <= 0 || a.ready || !B.allies.includes(a)) return;
    fxOf(a).attacked?.(a);
    const ls = C[K(a)]?.tsLS || 0;
    if (ls && alive().length === 1) {
      B.tsLS = B.tsLS || {};
      const used = B.tsLS[a.uid + ":" + B.turn] || 0;
      if (used < ls) {
        B.tsLS[a.uid + ":" + B.turn] = used + 1;
        a.ready = true;
        log("LAST STAND: " + nm(a) + " attacks again.");
      }
    }
    if (a.ready) renderBattle();
  }
  window.tsAfterAllyAttack = afterAttack;
  enemyTarget = block(enemyTarget);
  window.enemyTarget = enemyTarget;
  const priorAllyTarget = allyTarget;
  allyTarget = function (i) {
    const c = curPick();
    if (c && PICK[c.p.kind].side === "ally") {
      const t = B.allies[i];
      if (!t || t.hp <= 0 || t === c.s || !PICK[c.p.kind].ok(c.s, t)) return toast(PICK[c.p.kind].prompt);
      return resolvePick(t);
    }
    if (c) return toast(PICK[c.p.kind].prompt);
    return priorAllyTarget.apply(this, arguments);
  };
  const enemyTargetWithPick = enemyTarget;
  enemyTarget = function (i) {
    const c = curPick();
    if (c && PICK[c.p.kind].side === "enemy") {
      const t = B.foes[i];
      if (!t || t.hp <= 0) return toast(PICK[c.p.kind].prompt);
      return resolvePick(t);
    }
    return enemyTargetWithPick.apply(this, arguments);
  };
  window.enemyTarget = enemyTarget;
  if (typeof withdraw === "function") withdraw = block(withdraw);
  if (typeof cycleCard === "function") cycleCard = block(cycleCard);
  // battle start / turn flow
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const node = R?.active;
    if (node?.tsRite?.kind === "pass" && !node.encounter) {
      node.encounter = null;
    }
    const r = priorBegin.apply(this, arguments);
    if (B && !B.tsInit) {
      B.tsInit = true;
      B.tsHpStart = B.hp;
      B.tsMinHp = B.hp;
      B.tsC = B.tsC || {};
      if (node?.tsRite?.kind === "pass") {
        B.tsPass = true;
        log("HOLD THE PASS: survive 6 turns.");
      }
      // Tamsin's debt collector
      if (node?.type === "boss" && R.tsCollector && B.foes.length < 6 && C.ts_col_enforcer) {
        const u = unit("ts_col_enforcer");
        u.slot = [0, 1, 3, 4, 5, 2].find((s) => !B.foes.some((f) => f.slot === s));
        u.atk += 2;
        u.hp += 6;
        u.max += 6;
        B.foes.push(u);
        delete R.tsCollector;
        log("Tamsin's debt collector has come for what you owe.");
      }
      renderBattle();
    }
    return r;
  };
  const priorEnd = window.endTurn;
  window.endTurn = endTurn = block(function () {
    if (B && !targeting && (typeof tsDeployChoice === "undefined" || tsDeployChoice === null) && !(B.archerShots > 0)) {
      B.tsEnemyPhase = true;
      B.tsHpMark = B.hp;
      B.tsShieldNow = captainShield();
    }
    return priorEnd.apply(this, arguments);
  });
  const priorTurn = newTurn;
  newTurn = function () {
    if (B && B.tsEnemyPhase) {
      if (Number.isFinite(B.tsHpMark) && B.hp < B.tsHpMark) B.hp += Math.min(B.tsHpMark - B.hp, B.tsShieldNow || 0);
      B.tsEnemyPhase = false;
      B.tsHpMark = null;
      B.tsActing = null;
    }
    const r = priorTurn.apply(this, arguments);
    if (!B) return r;
    try {
      B.foes.forEach((f) => {
        delete f.tsSnared;
        delete f.tsHymn;
      });
      // Hessa's scouting
      if (B.tsHessa) {
        for (const f of foesA()) if (!B.tsHessa.includes(f.uid)) f.atk = Math.max(0, f.atk - 1);
        delete B.tsHessa;
      }
      // Fuses
      if (B.tsFuses?.length) {
        const keep = [];
        for (const fz of B.tsFuses) {
          if (fz.at > B.turn) {
            keep.push(fz);
            continue;
          }
          const t = B.foes.find((f) => f.uid === fz.uid && f.hp > 0);
          const slot = t ? t.slot : fz.slot;
          if (t) tsDamageUnit(t, fz.dmg);
          foesA().filter((f) => f !== t && Math.abs(f.slot - slot) === 1).forEach((f) => tsDamageUnit(f, fz.splash));
          if (fz.cap) B.enemy -= fz.cap;
          log("BOOM: Kestrel's charge explodes.");
          pop(t || null, false, "BOOM −" + fz.dmg);
        }
        B.tsFuses = keep;
      }
      // Rise
      if (B.tsRising?.length) {
        for (const r0 of B.tsRising.splice(0)) {
          if (alive().length >= 6) { B.tsRising.push(r0); continue; } // no field free: it waits for the next turn
          if (!r0.held) { const at = B.discard.lastIndexOf(r0.card); if (at >= 0) B.discard.splice(at, 1); }
          const u = silentSummon(r0.card, r0.slot);
          if (!u) continue;
          u.hp = 1;
          u.tsOrigin = r0.origin;
          u.tsRiseN = r0.n;
          bump("rises");
          if (BS(u) === "ts_elite_rhett") bump("rhettRises");
          fxOf(u).rise?.(u, r0.n);
          log(nm(u) + " RISES.");
          pop(u, true, "Rise");
        }
      }
      // Vale the Unsung: no silence
      if (keyAlive("ts_elite_sistervale", "unsung"))
        alive().forEach((u) => {
          if (u.tsSilencedNow) u.ready = true;
          u.tsSilencedNow = false;
          u.tsSilenced = 0;
        });
      for (const u of alive()) fxOf(u).turn?.(u);
      cleanup();
      // Hold the Pass
      if (B.tsPass && B.turn > 6) {
        log("The pass is held.");
        B.enemy = 0;
      }
      checkEnd() || renderBattle();
    } catch (e) {
      console.warn("ts-elites-v2 turn", e);
    }
    return r;
  };
  // render: picker banner, candle chips, rite badges
  TS_RENDER.battle.step("elites-v2", {
    after() {
    const r = undefined;
    if (!B) return r;
    B.tsMinHp = Math.min(B.tsMinHp ?? B.hp, B.hp);
    document.querySelector("#app .tsr-pick")?.remove();
    const c = curPick();
    if (c) {
      const d = PICK[c.p.kind];
      const box = document.createElement("div");
      box.className = "tsr-pick";
      box.innerHTML =
        "<b>" + d.prompt + "</b>" +
        (d.side === "option" ? relicOpts.map(([k, t]) => `<button onclick="tsRitePick('${k}')">${t}</button>`).join("") : "") +
        (d.optional ? `<button onclick="tsRitePick('skip')">Skip</button>` : "");
      (document.querySelector(".battle") || document.querySelector("#app")).appendChild(box);
    }
    const slots = document.querySelectorAll(".battle .allied-formation .formation-slot");
    for (const u of alive()) {
      const chips = [];
      const ch = fxOf(u).chip?.(u);
      if (ch) chips.push(ch);
      const t = tollFor(u).amt;
      if (t) chips.push("Toll " + t);
      if (C[K(u)]?.tsRise && !(B.tsRiseUses || {})[K(u) + "@" + (u.tsOrigin || u.uid)]) chips.push("Rise");
      chips.push(...(window.tsKwChips?.(u, true) || []));
      if (!chips.length) continue;
      const el = slots[u.slot];
      if (el && !el.querySelector(".tsr-chip")) el.insertAdjacentHTML("beforeend", `<span class="tsr-chip">${chips.join(" · ")}</span>`);
    }
    const fslots = document.querySelectorAll(".battle .enemy-formation .formation-slot");
    for (const f of foesA()) {
      const tags = [f.tsSnared && "Snared", f.tsHymn && "Hymn", f.tsFuse && "Fuse", ...(window.tsKwChips?.(f, false) || [])].filter(Boolean);
      const el = fslots[f.slot];
      if (tags.length && el && !el.querySelector(".tsr-chip")) el.insertAdjacentHTML("beforeend", `<span class="tsr-chip tsr-foe">${tags.join(" · ")}</span>`);
    }
    if (B.tsPass) {
      const head = document.querySelector(".battle-head") || document.querySelector("section.battle");
      let box = document.querySelector("#app .ts-boss-phase");
      if (!box && head) {
        box = document.createElement("div");
        box.className = "ts-boss-phase";
        head.appendChild(box);
      }
      if (box) box.innerHTML = "<b>HOLD THE PASS</b><span>Survive " + Math.max(0, 7 - B.turn) + " more enemy turn" + (7 - B.turn === 1 ? "" : "s") + ". Edris is watching.</span>";
    }
    return r;
  }
  });

  /* ════════════════════════════════════════════════════════════════
     4. RITES — earning upgrades
     ════════════════════════════════════════════════════════════════ */
  function rs(b) {
    R.tsR = R.tsR || {};
    return (R.tsR[b] = R.tsR[b] || { joined: R.act, declined: {} });
  }
  function actC(s) {
    if (!s.ac || s.ac.act !== R.act) s.ac = { act: R.act };
    return s.ac;
  }
  function spent(n) {
    if (!R) return;
    R.tsSpend = R.tsSpend?.act === R.act ? R.tsSpend : { act: R.act, all: 0, shop: 0 };
    R.tsSpend.all += n;
  }
  // gold paid at a merchant for anything but a card (buy() counts itself): trinkets, services
  window.tsSpentAtShop = function (n) {
    spent(n);
    R.tsSpend.shop += n;
    riteEvent("buy");
  };
  // a unit that will rise is in the ground, not in the discard pile: otherwise it could be drawn before it rises
  window.tsHoldRise = function (d) {
    const at = B.discard.lastIndexOf(K(d));
    if (at >= 0) B.discard.splice(at, 1);
    (B.tsRising ??= []).push({ card: K(d), slot: d.slot, origin: d.tsOrigin || d.uid, n: (d.tsRiseN || 0) + 1, held: true });
  };
  const inDeck = (b) => R.deck.includes(b);
  const anyForm = (b) => R.deck.some((id) => baseCardId(id) === b);
  const capName = () => CO[R.company]?.caps?.[R.captain]?.[0] || "";
  // pay: what the new path costs ({ gold, wages, cards: [ids], trinket }). It is taken only when the path is.
  function offer(b, p, note, pay) {
    if (!inDeck(b)) return;
    const s = rs(b);
    if (s.done || s.declined[p]) return;
    R.tsRiteQueue = R.tsRiteQueue || [];
    if (R.tsRiteQueue.some((q) => q.b === b)) return;
    R.tsRiteQueue.push({ b, p, note, ...(pay ? { pay } : {}) });
    save();
  }
  const priceText = (pay) =>
    [pay.gold && pay.gold + " gold", ...(pay.cards || []).map((id) => C[id]?.name || id), pay.trinket && (T[pay.trinket]?.name || "a trinket")].filter(Boolean).join(" and ");
  function takePrice(q) {
    const pay = q.pay;
    if (!pay) return true;
    if (pay.gold && R.gold < pay.gold) return false;
    if (pay.trinket && !R.trinkets.includes(pay.trinket)) return false;
    const deck = R.deck.slice();
    for (const id of pay.cards || []) { const i = deck.indexOf(id); if (i < 0) return false; deck.splice(i, 1); }
    if (pay.gold) { R.gold -= pay.gold; spent(pay.gold); }
    if (pay.wages) rs(q.b).paid.push(R.active?.id);
    if (pay.trinket) { R.trinkets.splice(R.trinkets.indexOf(pay.trinket), 1); R.journal.push("Offered " + (T[pay.trinket]?.name || pay.trinket) + " to Alwen's reliquary."); }
    if (pay.cards) { R.deck = deck; if (q.b === "ts_elite_motherwax") R.journal.push("Mother Wax poured " + C[pay.cards[0]].name + " into wax."); }
    return true;
  }
  function showOffer() {
    const q = R?.tsRiteQueue?.[0];
    if (!q) return false;
    if (!inDeck(q.b) || rs(q.b).done) {
      R.tsRiteQueue.shift();
      return showOffer();
    }
    const key = tk(q.b, q.p);
    // before → after, the way the training screen shows a path (CSS: ts-elite-offer)
    const pathName = String(C[key].name || "").split(/,\s*/).slice(-1)[0];
    modal(
      `<div class="tsro2"><div class="tsro2-head"><small>AN ELITE STEPS FORWARD</small><h2>${C[key].name}</h2><p class="tsr-line">${E[q.b].line[q.p]}</p></div>` +
        `<div class="tsro2-row"><div class="tsro2-col">${card(q.b)}<span>As they are</span></div><div class="tsro2-arrow" aria-hidden="true">→</div>` +
        `<div class="tsro2-col tsro2-new">${card(key)}<span>${pathName}</span></div>` +
        `<div class="tsro2-info">${q.note ? `<small>What happened</small><p class="tsr-note">${q.note}</p>` : ""}<small>The new path</small><p class="tsr-note">${E[q.b].rite[q.p]}</p>${q.pay ? `<small>The price</small><p class="tsr-note">${priceText(q.pay)}. Paid only if you take the path.</p>` : ""}` +
        `<div class="actions"><button class="primary" onclick="tsRiteAnswer(true)">Take the new path</button><button onclick="tsRiteAnswer(false)">Keep ${E[q.b].short} as they are</button></div></div></div></div>`,
      true,
    );
    document.querySelector("#modal .dialog")?.classList.add("tsro2-wide");
    document.querySelector("#modal .close")?.setAttribute("onclick", "tsRiteAnswer(false)");
    return true;
  }
  window.tsRiteAnswer = function (yes) {
    const q = R?.tsRiteQueue?.shift();
    if (!q) return closeModal();
    const s = rs(q.b);
    if (yes) {
      if (takePrice(q)) upgrade(q.b, q.p);
      else toast("You can't pay that any more.");
    } else {
      if (!q.pay) s.declined[q.p] = true; // a path with a price stays on offer: nothing was paid
      if (q.b === "ts_elite_othren" && q.p === "colossus") unsyncColossus();
    }
    save();
    closeModal();
    if (!showOffer() && screen === "map") map();
  };
  function upgrade(b, p) {
    const i = R.deck.indexOf(b);
    if (i < 0) return false;
    const key = tk(b, p);
    registerTrainedCard(b, p);
    R.deck[i] = key;
    rs(b).done = p;
    discover?.(key);
    R.journal.push(C[key].name + ": " + E[b].short + " took a new path.");
    if (b === "ts_elite_othren" && p === "colossus") syncColossus();
    return true;
  }
  function leave(b, why) {
    const i = R.deck.findIndex((id) => baseCardId(id) === b);
    if (i >= 0) R.deck.splice(i, 1);
    rs(b).gone = true;
    R.journal.push(why);
  }
  function unsyncColossus() {
    const key = tk("ts_elite_othren", "colossus"), plain = cardUpgradePaths.ts_elite_othren?.colossus;
    delete rs("ts_elite_othren").stitched;
    if (C[key] && plain) Object.assign(C[key], { atk: plain.atk, hp: plain.hp, text: plain.text });
  }
  function syncColossus() {
    const key = tk("ts_elite_othren", "colossus");
    const s = R?.tsR?.ts_elite_othren;
    if (!C[key] || !s?.stitched) return;
    C[key].atk = 8 + s.stitched.atk;
    C[key].hp = 9 + s.stitched.hp;
    C[key].text = "Guard. Stitch, twice. Carries " + s.stitched.names.join(" and ") + " (+" + s.stitched.atk + "/+" + s.stitched.hp + ").";
  }

  window.tsSyncColossus = syncColossus; // 98e: again after a reload, before a saved battle comes back

  // which next-act/this-act setups each elite needs when they join or when an act starts
  function onJoin(b) {
    const s = rs(b);
    if (b === "ts_elite_tamsin" && !s.loan) {
      s.loan = { due: R.act + 1, open: true };
      R.gold += 100;
      R.journal.push("Tamsin Bloodledger lends you 100 gold. Repay 150 at an Inn before the next act's boss.");
    }
    if (b === "veska_thorn" && !anyForm("nara_fen")) s.wantLair = R.act;
    if (b === "ts_elite_othren") s.wantStop = { kind: "victims", act: R.act };
    if (b === "ts_elite_rhett") s.wantStop = { kind: "grave", act: R.act };
    // two of them want a boss of their own at the end of an act: whoever joined first keeps theirs
    const wantBoss = (id, act) => {
      const first = window.tsBossClaim(b, id, act);
      if (first) {
        s.bossLost = first;
        R.journal.push(E[b].short + " wanted " + bossName(id) + " at the end of Act " + ["I", "II", "III"][act] + ". " + E[first].short + " was here first, and the road is already set.");
      } else s.forceBoss = { id, act };
    };
    if (b === "ts_elite_pale") wantBoss("saint", R.act);
    if (["ts_elite_kestrel"].includes(b)) s.wantStop = { kind: "workshop", act: R.act + 1 };
    if (["ts_elite_edris"].includes(b)) s.wantStop = { kind: "pass", act: R.act + 1 };
    if (b === "ts_elite_varric") s.wantLair = R.act + 1;
    if (b === "ts_elite_dorran") wantBoss("warden", R.act + 1);
    if (b === "ts_elite_hessa") s.chooseBoss = R.act + 1;
    if (["ts_elite_maela", "ts_elite_ysolda", "ts_elite_mirelle"].includes(b)) s.contract = { act: R.act + 1 };
  }
  const bossName = (id) => [0, 1, 2].flatMap((a) => bossPool(a)).find((d) => d.id === id)?.name || "a boss";
  // who already decided a different boss for that act, if anyone
  window.tsBossClaim = (b, id, act) =>
    Object.keys(R?.tsR || {}).find((o) => {
      const x = R.tsR[o];
      return o !== b && x?.forceBoss?.act === act && x.forceBoss.id !== id && !x.done && !x.gone && E[o] && anyForm(o);
    }) || null;
  function bossNode() {
    const rows = R.route || [];
    return rows[rows.length - 1]?.[0];
  }
  function bossPool(act) {
    return TS_BOSSES.forAct(act);
  }
  function placeStop(kind, b, extra = {}) {
    const rows = R.route || [];
    const from = Math.max(R.row + 2, 1),
      to = rows.length - 2;
    const cand = [];
    for (let r = from; r <= to; r++)
      for (const n of rows[r] || []) if (!n.done && !n.tsRite && !n.monster && ["battle", "event"].includes(n.type)) cand.push(n);
    const pref = cand.filter((n) => n.row >= from + 1);
    const n = (pref.length ? pref : cand)[Math.floor(Math.random() * (pref.length ? pref : cand).length)];
    if (!n) return null;
    Object.assign(n, { tsRite: { kind, b }, mod: null, fog: false, mercenary: false, ...extra });
    if (kind === "pass") n.type = "battle";
    else if (kind !== "lair") n.type = "event";
    return n;
  }
  function placeLair(id, b) {
    const n = placeStop("lair", b, { type: "battle", monster: id });
    if (n) R.journal.push("The lair of " + (window.tsMonsters?.[id]?.name || "a monster") + " is marked on your map.");
    return n;
  }
  function setupAct() {
    // called on the first map of every act and right after someone joins
    for (const b of Object.keys(R.tsR || {})) {
      const s = R.tsR[b];
      if (s.done || s.gone || !anyForm(b)) continue;
      if (s.wantStop && s.wantStop.act === R.act && !s.wantStop.placed) {
        const n = placeStop(s.wantStop.kind, b);
        s.wantStop.placed = !!n || "none";
        if (n) R.journal.push({ workshop: "Kestrel's old workshop", pass: "A mountain pass for Edris", grave: "Rhett's old company's grave", victims: "Othren's stitched procession" }[s.wantStop.kind] + " is marked on your map.");
      }
      if (Number.isInteger(s.wantLair) && s.wantLair === R.act && !s.lairPlaced) {
        s.lairPlaced = true;
        placeLair(b === "veska_thorn" ? "belleater" : "hound", b);
      }
      if (s.forceBoss && s.forceBoss.act === R.act && !s.forceBoss.set) {
        const bn = bossNode();
        if (bn && !bn.done && bossPool(R.act).some((d) => d.id === s.forceBoss.id)) {
          bn.tsBossId = s.forceBoss.id;
          s.forceBoss.set = true;
          R.journal.push(E[b].short + " has drawn " + (bossPool(R.act).find((d) => d.id === s.forceBoss.id)?.name || "a boss") + " onto your road.");
        }
      }
    }
  }

  // ── victory: the battle summary every rite reads ──
  function summary() {
    const al = alive();
    return {
      type: R.active?.type,
      mod: R.active?.mod,
      boss: B.encounter?.tsBossId,
      monster: B.tsMonster?.id,
      turn: B.turn,
      alive: al.map(BS),
      aliveUnits: al,
      dead: B.tsDead || [],
      c: B.tsC || {},
      hpLost: (B.tsHpStart || B.hp) - B.hp,
      minHp: B.tsMinHp ?? B.hp,
      candles: B.tsCandles || 0,
      guards: al.filter(unitGuard).length,
      wolves: al.filter(isWolf).length,
      recruits: al.filter(isRecruit).length,
      handler: al.some((u) => C[u.id]?.handler || C[u.id]?.role === "handler"),
    };
  }
  const has = (S, b) => S.alive.includes(b);
  const RITE = {
    garran_vale: {
      victory: (s, S) => { const a = actC(s); a.toll = (a.toll || 0) + (S.c.garranToll || 0); if (a.toll >= 40) offer("garran_vale", "living"); },
      prog: (s) => ({ oath: anyForm("mara_vesk") ? "Mara is with you — next Inn" : "Needs Mara Vesk in your deck", paid: (s.paid || []).length + "/3 Inns", living: (actC(s).toll || 0) + "/40 Toll damage this act" }),
    },
    ts_elite_maela: {
      victory: (s, S) => {
        const a = actC(s);
        a.snares = (a.snares || 0) + (S.c.snares || 0);
        if (a.snares >= 12) offer("ts_elite_maela", "snare");
        if (S.type === "boss" && s.contract?.act === R.act && !s.contract.failed) offer("ts_elite_maela", "queen", "The Black Road Run is done.");
      },
      camp: (s) => s.contract?.act === R.act && (s.contract.failed = true),
      prog: (s) => ({ queen: s.contract ? (s.contract.act > R.act ? "Contract offered next act" : s.contract.act === R.act ? (s.contract.failed ? "Failed: you stopped at an Inn" : "No Inns so far — beat the boss") : "Expired") : "—", snare: (actC(s).snares || 0) + "/12 snares this act", turncoat: "At any merchant" }),
    },
    ts_elite_orric: {
      victory: (s, S) => {
        if ((R.orricHealthBonus || 0) >= 5) offer("ts_elite_orric", "gate");
        if (has(S, "ts_elite_orric") && has(S, "garran_vale")) offer("ts_elite_orric", "keeper");
        if (S.dead.includes("ts_elite_orric")) s.died = (s.died || 0) + 1;
        if (s.died >= 3) offer("ts_elite_orric", "revenant");
      },
      prog: (s) => ({ gate: (R.orricHealthBonus || 0) + "/5 Health from kills", keeper: "Win with Garran Vale on the field", revenant: (s.died || 0) + "/3 won battles where he fell" }),
    },
    ts_elite_rusk: {
      victory: (s, S) => {
        if ((s.wagesPaid || 0) >= 30) offer("ts_elite_rusk", "paid");
        if (S.type === "boss" && R.company === 0 && R.captain === 1) offer("ts_elite_rusk", "sergeant");
        if ((S.c.recruitDeaths || 0) >= 6) offer("ts_elite_rusk", "last");
      },
      prog: (s) => ({ paid: (s.wagesPaid || 0) + "/30 gold paid · " + (actC(s).fails || 0) + "/2 missed this act", sergeant: capName() === "The Recruiter" ? "Beat an act boss" : "Only as the Recruiter", last: "6 Recruits fall in one battle you win" }),
    },
    ts_elite_hessa: {
      victory: (s, S) => {
        if (S.type === "boss" && s.chosen && s.chosen.act === R.act && has(S, "ts_elite_hessa")) offer("ts_elite_hessa", "crows");
        if (has(S, "ts_elite_hessa") && has(S, "nara_fen")) offer("ts_elite_hessa", "trail");
      },
      stop: (s, n) => { if (n.fog) { const a = actC(s); a.fog = (a.fog || 0) + 1; if (a.fog >= 4) offer("ts_elite_hessa", "fog"); } },
      prog: (s) => ({ crows: s.chosen ? "Beat " + (s.chosen.name || "the boss you chose") + " with Hessa on the field" : s.chooseBoss > R.act ? "You pick next act's boss" : "—", trail: "Win with Nara Fen on the field", fog: (actC(s).fog || 0) + "/4 fog stops this act" }),
    },
    ts_elite_bram: {
      victory: (s, S) => {
        if (s.wager === "on" && S.type === "elite") {
          if (S.turn <= 5) {
            s.wager = "won";
            offer("ts_elite_bram", "sworn", "He won his bet — or rather, you did.");
          } else {
            s.wager = "lost";
            leave("ts_elite_bram", "Bram Redknife lost his wager and deserted with 30 of your gold.");
            R.gold = Math.max(0, R.gold - 30);
            s.buyback = true;
          }
        }
        if (S.mod === "ambush" && S.alive.length === 1 && S.alive[0] === "ts_elite_bram") offer("ts_elite_bram", "lone");
      },
      prog: (s) => ({ sworn: s.wager === "on" ? "Win your next elite fight by turn 5" : s.wager === "lost" ? "Lost" : s.wager === "declined" ? "Declined" : "He'll bet you at the next Inn", bitter: s.buyback ? "Pay 60 gold at an Inn" : "Only after he deserts", lone: "Win an Ambush battle as the only survivor" }),
    },
    ts_elite_ysolda: {
      victory: (s, S) => { const a = actC(s); a.rations = (a.rations || 0) + (S.c.rations || 0); if (a.rations >= 10) offer("ts_elite_ysolda", "kitchen"); },
      buy: (s) => s.contract?.act === R.act && (R.tsSpend?.shop || 0) >= 150 && offer("ts_elite_ysolda", "factor", "The garrison is supplied."),
      tick: () => R.gold >= 250 && offer("ts_elite_ysolda", "hoard"),
      prog: (s) => ({ factor: s.contract ? (s.contract.act > R.act ? "Contract offered next act" : s.contract.act === R.act ? (R.tsSpend?.act === R.act ? R.tsSpend.shop || 0 : 0) + "/150 gold at merchants" : "Expired") : "—", hoard: R.gold + "/250 gold carried", kitchen: (actC(s).rations || 0) + "/10 Rations this act" }),
    },
    ts_elite_corven: {
      victory: (s, S) => {
        if (has(S, "ts_elite_corven") && (s.drilled || 0) < 3) s.drillNow = true;
        if (S.boss === "castellan" && has(S, "ts_elite_corven")) offer("ts_elite_corven", "breaker");
        if (S.dead.length >= 3) s.iron = (s.iron || 0) + 1;
        if (s.iron >= 2) offer("ts_elite_corven", "iron");
      },
      prog: (s) => ({ lord: (s.drilled || 0) + "/3 cards trained", breaker: "Beat the Castellan with Corven on the field", iron: (s.iron || 0) + "/2 battles with 3+ fallen" }),
    },
    sereth_cinder: {
      victory: (s, S) => { const a = actC(s); a.sacs = (a.sacs || 0) + (S.c.sacs || 0); if (a.sacs >= 6) offer("sereth_cinder", "pyre"); },
      prog: (s) => ({ sole: anyForm("isel_ash") ? "Isel is with you — next Inn" : "Needs Isel in your deck", reconciled: anyForm("isel_ash") ? "Isel is with you — next Inn" : "Needs Isel in your deck", pyre: (actC(s).sacs || 0) + "/6 sacrifices this act" }),
    },
    ts_elite_dorran: {
      victory: (s, S) => {
        if (S.boss === "warden" && has(S, "ts_elite_dorran")) offer("ts_elite_dorran", "unmoving");
        if (S.guards >= 3) offer("ts_elite_dorran", "wall");
        const a = actC(s);
        a.abs = (a.abs || 0) + (S.c.dorranAbsorb || 0);
        if (a.abs >= 30) offer("ts_elite_dorran", "bastion");
      },
      prog: (s) => ({ unmoving: s.bossLost ? E[s.bossLost].short + " was here first: another boss waits" : s.forceBoss?.set ? "The Warden waits at the finale" : "The Warden comes in Act III", wall: "Win with 3 Guards on the field", bastion: (actC(s).abs || 0) + "/30 damage absorbed this act" }),
    },
    ts_elite_kestrel: {
      victory: (s, S) => {
        if (S.boss === "pitchmaster" && has(S, "ts_elite_kestrel")) offer("ts_elite_kestrel", "tunnel");
        if (S.dead.includes("ts_elite_kestrel")) s.died = (s.died || 0) + 1;
        if (s.died >= 3) offer("ts_elite_kestrel", "fuse");
      },
      prog: (s) => ({ powder: s.wantStop?.placed === true ? "Reach the workshop on your map" : "Her workshop appears next act", tunnel: "Beat the Pitchmaster with her on the field", fuse: (s.died || 0) + "/3 won battles where she fell" }),
    },
    ts_elite_mirelle: {
      victory: (s, S) => {
        if (s.contract?.act === R.act && !S.dead.length) {
          s.contract.n = (s.contract.n || 0) + 1;
          if (s.contract.n >= 4) offer("ts_elite_mirelle", "standard", "Four fields, and no one left behind.");
        }
        if (has(S, "ts_elite_mirelle") && has(S, "mara_vesk")) offer("ts_elite_mirelle", "twin");
        if (S.hpLost >= 20) offer("ts_elite_mirelle", "black");
      },
      prog: (s) => ({ standard: s.contract ? (s.contract.act > R.act ? "Contract offered next act" : s.contract.act === R.act ? (s.contract.n || 0) + "/4 flawless wins" : "Expired") : "—", twin: "Win with Mara Vesk on the field", black: "Win after losing 20+ health in one battle" }),
    },
    ts_elite_varric: {
      victory: (s, S) => {
        if (S.monster === "hound" && has(S, "ts_elite_varric")) offer("ts_elite_varric", "alpha");
        if (S.wolves >= 3) offer("ts_elite_varric", "father");
        s.kills = (s.kills || 0) + (S.c.rimeKills || 0);
        if (s.kills >= 10) offer("ts_elite_varric", "maw");
      },
      prog: (s) => ({ alpha: s.lairPlaced ? "Slay the Gallows Hound in its lair" : "The Hound's lair appears next act", father: "Win with 3 Wolves on the field", maw: (s.kills || 0) + "/10 kills" }),
    },
    ts_elite_tamsin: {
      victory: (s, S) => {
        if (S.recruits >= 4) offer("ts_elite_tamsin", "levy");
      },
      tick: () => (R.tsSpend?.act === R.act ? R.tsSpend.all : 0) >= 300 && offer("ts_elite_tamsin", "ledger"),
      prog: (s) => ({ general: s.loan?.open ? "Repay 150 at an Inn before Act " + (s.loan.due + 1) + "'s boss" : s.loan?.repaid ? "Repaid" : "—", levy: "Win with 4 Recruits on the field", ledger: (R.tsSpend?.act === R.act ? R.tsSpend.all : 0) + "/300 gold spent this act" }),
    },
    ts_elite_halvek: {
      victory: (s, S) => {
        if (has(S, "ts_elite_halvek") && S.handler) offer("ts_elite_halvek", "den");
        const g = S.aliveUnits.find((u) => BS(u) === "ts_elite_halvek");
        if (g && g.hp <= 3) offer("ts_elite_halvek", "berserk");
      },
      prog: (s) => ({ awake: s.sleep ? "Sleeping until Act " + (s.sleep + 1) : R.row <= 5 ? "Let him sleep at an Inn" : "Only in the first half of an act", den: "Win with a Handler on the field", berserk: "Survive a battle with 3 Health or less" }),
    },
    ts_elite_edris: {
      victory: (s, S) => {
        if (S.type === "boss" && R.company === 0 && R.captain === 2) offer("ts_elite_edris", "doctrine");
        s.pike = (s.pike || 0) + (S.c.pikeKills || 0);
        if (s.pike >= 6) offer("ts_elite_edris", "line");
        if (R.active?.tsRite?.kind === "pass") offer("ts_elite_edris", "pass", "The pass held.");
      },
      prog: (s) => ({ pass: s.wantStop?.placed === true ? "Hold the pass on your map" : "The pass appears next act", doctrine: capName() === "The Drillmaster" ? "Beat an act boss" : "Only as the Drillmaster", line: (s.pike || 0) + "/6 Pike Wall kills" }),
    },
    veska_thorn: {
      victory: (s, S) => S.monster === "belleater" && has(S, "veska_thorn") && offer("veska_thorn", "bell"),
      prog: (s) => ({ hunt: anyForm("nara_fen") ? "Nara is with you — next Inn" : "Needs Nara Fen in your deck", coin: anyForm("nara_fen") ? "Nara is with you — next Inn" : "Needs Nara Fen in your deck", bell: s.lairPlaced ? "Slay the Bell-Eater in its lair" : "Without Nara, she hunts the Bell-Eater" }),
    },
    ts_elite_motherwax: {
      victory: (s, S) => {
        if (has(S, "ts_elite_motherwax") && has(S, "ts_elite_alwen")) offer("ts_elite_motherwax", "choir");
        if (S.candles >= 3) s.wick = (s.wick || 0) + 1;
        if (s.wick >= 3) offer("ts_elite_motherwax", "wick");
      },
      prog: (s) => ({ effigy: "Pour a unit card into wax at an Inn", choir: "Win with Alwen on the field", wick: (s.wick || 0) + "/3 wins with 3 candles lit" }),
    },
    ts_elite_othren: {
      victory: (s, S) => { const a = actC(s); a.st = (a.st || 0) + (S.c.stitches || 0); if (a.st >= 5) offer("ts_elite_othren", "procession"); },
      prog: (s) => ({ colossus: "Stitch two unit cards into him at an Inn", procession: (actC(s).st || 0) + "/5 stitches this act", surgeon: s.wantStop?.placed === true ? "Reach the procession on your map" : "No room left on this map" }),
    },
    ts_elite_sistervale: {
      victory: (s, S) => {
        s.vow = (S.c.tactics || 0) ? 0 : (s.vow || 0) + 1;
        if (s.vow >= 3) offer("ts_elite_sistervale", "hymn");
        if (has(S, "ts_elite_sistervale") && has(S, "ts_elite_penitent")) offer("ts_elite_sistervale", "cantor");
        if (S.boss === "abbot" && has(S, "ts_elite_sistervale")) offer("ts_elite_sistervale", "unsung");
      },
      prog: (s) => ({ hymn: (s.vow || 0) + "/3 wins in a row without tactics", cantor: "Win with the Last Penitent on the field", unsung: "Beat the Ashen Abbot with her on the field" }),
    },
    ts_elite_pale: {
      victory: (s, S) => {
        if (S.boss === "saint" && has(S, "ts_elite_pale")) offer("ts_elite_pale", "absolver");
        if (has(S, "ts_elite_pale") && has(S, "isel_ash")) offer("ts_elite_pale", "due");
        s.kills = (s.kills || 0) + (S.c.paleKills || 0);
        if (s.kills >= 6) offer("ts_elite_pale", "inquisitor");
      },
      prog: (s) => ({ absolver: s.bossLost ? E[s.bossLost].short + " was here first: another boss waits" : s.forceBoss?.set ? "The Saint waits at the finale" : "The Saint comes as this act's boss", due: "Win with Isel on the field", inquisitor: (s.kills || 0) + "/6 confessions" }),
    },
    ts_elite_rhett: {
      victory: (s, S) => { const a = actC(s); a.rises = (a.rises || 0) + (S.c.rhettRises || 0); if (a.rises >= 4) offer("ts_elite_rhett", "risen"); },
      prog: (s) => ({ peace: s.wantStop?.placed === true ? "Reach the grave on your map" : "No room left on this map", lord: s.wantStop?.placed === true ? "Reach the grave on your map" : "No room left on this map", risen: (actC(s).rises || 0) + "/4 rises this act" }),
    },
    ts_elite_alwen: {
      victory: (s, S) => has(S, "ts_elite_alwen") && has(S, "ts_elite_motherwax") && offer("ts_elite_alwen", "keeper"),
      tick: () => R.trinkets.length >= 6 && offer("ts_elite_alwen", "thief"),
      prog: () => ({ saint: "Offer her a trinket at an Inn", keeper: "Win with Mother Wax on the field", thief: R.trinkets.length + "/6 trinkets" }),
    },
    ts_elite_penitent: {
      stop: (s, n) => { if (n.type === "event" && !n.tsRite) s.frag = (s.frag || 0) + 1; },
      prog: (s) => ({ aldric: Math.min(3, s.frag || 0) + "/3 fragments of his name", hask: Math.min(3, s.frag || 0) + "/3 fragments", nameless: Math.min(3, s.frag || 0) + "/3 fragments" }),
    },
    isel_ash: {
      victory: (s, S) => {
        if (S.c.iselSac) s.sac = (s.sac || 0) + 1;
        if (s.sac >= 3) offer("isel_ash", "voice");
        if (has(S, "isel_ash") && has(S, "ts_elite_pale")) offer("isel_ash", "heretic");
      },
      prog: (s) => ({ voice: (s.sac || 0) + "/3 battles sacrificed", reconciled: anyForm("sereth_cinder") ? "Sereth is with you — next Inn" : "Needs Sereth in your deck", heretic: "Win with the Pale Confessor on the field" }),
    },
    torren_grey: {
      victory: (s, S) => {
        if (S.type === "boss" && S.minHp >= R.max / 2) offer("torren_grey", "shield");
        if (S.alive.length === 1 && S.alive[0] === "torren_grey") s.last = (s.last || 0) + 1;
        if (s.last >= 2) offer("torren_grey", "last");
      },
      prog: (s) => ({ shield: "Beat an act boss above half health", last: (s.last || 0) + "/2 wins as the last unit standing", sold: "150 gold at an Inn" }),
    },
    nara_fen: {
      victory: (s, S) => {
        const a = actC(s);
        a.beasts = (a.beasts || 0) + (S.c.beastDeaths || 0);
        if (a.beasts >= 5) offer("nara_fen", "mother");
        if (has(S, "nara_fen") && has(S, "ts_elite_varric")) offer("nara_fen", "pack");
      },
      prog: (s) => ({ mother: (actC(s).beasts || 0) + "/5 beasts lost this act", hunt: anyForm("veska_thorn") ? "Veska is with you — next Inn" : "Needs Veska Thorn", pack: "Win with Rimefang on the field" }),
    },
  };
  window.tsEliteRites = RITE;
  const activeRites = () => Object.keys(RITE).filter((b) => inDeck(b) && !rs(b).done);
  function riteEvent(type, ...args) {
    for (const b of activeRites()) {
      try {
        RITE[b][type]?.(rs(b), ...args);
      } catch (e) {
        console.warn("rite", b, type, e);
      }
    }
  }

  // ── joins and act changes ──
  function scanJoins() {
    R.tsR = R.tsR || {};
    for (const b of Object.keys(E)) {
      if (!inDeck(b) || R.tsR[b]) continue;
      rs(b);
      onJoin(b);
    }
  }
  function actChange() {
    if (R.tsRAct === R.act) return;
    const prev = R.tsRAct;
    R.tsRAct = R.act;
    if (!Number.isInteger(prev)) return;
    // Grond wakes
    const g = R.tsR?.ts_elite_halvek;
    if (g?.sleep && R.act >= g.sleep) {
      g.sleep = null;
      g.done = "awake";
      registerTrainedCard("ts_elite_halvek", "awake");
      R.deck.push(tk("ts_elite_halvek", "awake"));
      R.tsRiteWake = true;
      R.journal.push("Grond wakes from his long sleep — Grond, Awakened, rejoins the company.");
    }
  }
  // Tamsin's loan comes due at the next act's boss
  const priorShowStop = showStop;
  showStop = function () {
    const n = R?.active;
    if (n && n.type === "boss") {
      const t = R.tsR?.ts_elite_tamsin;
      if (t?.loan?.open && R.act >= t.loan.due) {
        t.loan.open = false;
        leave("ts_elite_tamsin", "Tamsin Bloodledger left over the unpaid loan — and sold the debt to a collector.");
        R.tsCollector = true;
      }
    }
    if (n && n.tsRite && n.type === "event" && !n.done) return riteScene(n);
    if (n && n.type === "camp") {
      const r = priorShowStop.apply(this, arguments);
      innExtras();
      return r;
    }
    if (n && n.type === "shop") {
      const r = priorShowStop.apply(this, arguments);
      shopExtras();
      return r;
    }
    return priorShowStop.apply(this, arguments);
  };
  window.showStop = showStop;
  const priorShop = shop;
  shop = function () {
    const r = priorShop.apply(this, arguments);
    shopExtras();
    return r;
  };
  window.shop = shop;

  // ── special map stops ──
  const SCENES = {
    workshop: { title: "Kestrel's Lost Workshop", label: "Workshop", mark: "⚒", text: "Under the ash, the workshop is just as she left it: barrels, fuses, a bench black with powder. Kestrel runs a hand over it and grins." },
    grave: { title: "The Grave of the Watch", label: "Grave", mark: "✝", text: "Rhett's old company lies under a row of rusted helmets. The ground is restless. Rhett kneels. “I can let them sleep, Captain. Or I can wake them.”" },
    victims: { title: "The Stitched Procession", label: "Procession", mark: "☩", text: "They shamble out of the fog: the people Othren sewed together, still walking. Othren goes pale. “I could unpick them. It would cost me everything I made of myself.”" },
  };
  function riteScene(n) {
    screen = "stop";
    header();
    const sc = SCENES[n.tsRite.kind];
    const b = n.tsRite.b;
    const ok = inDeck(b) && !rs(b).done;
    let choices = "";
    if (ok && n.tsRite.kind === "workshop") choices = `<button class="primary" onclick="tsRiteStop('powder')">Let her rebuild</button>`;
    if (ok && n.tsRite.kind === "grave") choices = `<button class="primary" onclick="tsRiteStop('peace')">Lay them to rest</button><button onclick="tsRiteStop('lord')">Raise them</button>`;
    if (ok && n.tsRite.kind === "victims") choices = `<button class="primary" onclick="tsRiteStop('surgeon')">Free them</button>`;
    $("#app").innerHTML = stopHTML("A PLACE FROM THE PAST", sc.title, ok ? sc.text : "The place is quiet. Whoever it mattered to is no longer with you.", choices + `<button onclick="tsRiteStop(null)">Move on</button>`, "road-stop-scene act-" + (R.act + 1) + " tsr-scene");
  }
  window.tsRiteStop = function (p) {
    const n = R?.active;
    if (!n?.tsRite) return;
    const b = n.tsRite.b;
    if (p) offer(b, p);
    n.tsRite.used = true;
    completeStop();
  };
  // Inn: reckonings, wagers and services
  function innExtras() {
    const box = document.querySelector("#app .journey-stop .actions");
    if (!box) return;
    const btn = [];
    const s = (b) => rs(b);
    const nid = R.active?.id;
    if (inDeck("garran_vale") && !s("garran_vale").done && !(s("garran_vale").paid || []).includes(nid) && (s("garran_vale").paid || []).length < 3)
      btn.push(`<button onclick="tsInn('garran')" ${R.gold < 50 ? "disabled" : ""}>Pay Garran's wages · 50 gold (${(s("garran_vale").paid || []).length}/3)</button>`);
    const t = R.tsR?.ts_elite_tamsin;
    if (t?.loan?.open) btn.push(`<button onclick="tsInn('tamsin')" ${R.gold < 150 ? "disabled" : ""}>Repay Tamsin · 150 gold</button>`);
    if (R.tsR?.ts_elite_bram?.buyback && !anyForm("ts_elite_bram")) btn.push(`<button onclick="tsInn('bram')" ${R.gold < 60 ? "disabled" : ""}>Buy Bram back · 60 gold</button>`);
    if (inDeck("torren_grey") && !s("torren_grey").done && !s("torren_grey").declined.sold) btn.push(`<button onclick="tsInn('torren')" ${R.gold < 150 ? "disabled" : ""}>Buy Torren's oath · 150 gold</button>`);
    if (inDeck("ts_elite_halvek") && !s("ts_elite_halvek").done && R.row <= 5 && R.act < 2) btn.push(`<button onclick="tsInn('grond')">Let Grond hibernate until next act</button>`);
    if (inDeck("ts_elite_motherwax") && !s("ts_elite_motherwax").done && !s("ts_elite_motherwax").declined.effigy) btn.push(`<button onclick="tsInn('wax')">Mother Wax: pour a unit into wax</button>`);
    if (inDeck("ts_elite_othren") && !s("ts_elite_othren").done && !s("ts_elite_othren").declined.colossus) btn.push(`<button onclick="tsInn('othren')">Othren: the great stitching</button>`);
    if (inDeck("ts_elite_alwen") && !s("ts_elite_alwen").done && R.trinkets.length && !s("ts_elite_alwen").declined.saint) btn.push(`<button onclick="tsInn('alwen')">Alwen: offer a trinket</button>`);
    if (btn.length) box.insertAdjacentHTML("afterbegin", `<div class="tsr-inn"><small>YOUR ELITES</small>${btn.join("")}</div>`);
    // Maela's run fails at any Inn
    riteEvent("camp");
    // remembered paths first (an elite who remembers, or the free upgrade), then reckonings, one per visit
    setTimeout(() => innMemory() || innScene(), 60);
  }
  /* ── remembered paths (time loop, 2026-12-12) ──
     An elite in your deck who took an upgrade path in an earlier run remembers it:
     at the first inn of this run they say so; at a later inn the path is offered,
     free, without its rite. Lines: TS_DATA.eliteEchoes (data.js). */
  const NAMED_EID = { mara_vesk: "mara", isel_ash: "isel", torren_grey: "torren", nara_fen: "nara", ts_brakkus: "brakkus" };
  function eliteEid(b) {
    const hit = Object.entries(TS_DATA.elites || {}).find(([, x]) => x.card === b);
    return hit ? hit[0] : NAMED_EID[b] || null;
  }
  function rememberedPath(b) {
    const eid = eliteEid(b);
    const p = eid && TS_STORE.get("story")?.el?.[eid]?.path;
    return p && cardUpgradePaths[b]?.[p] && C[tk(b, p)] ? { eid, p } : null;
  }
  const pathTitle = (b, p) => {
    const n = C[tk(b, p)]?.name || p;
    return n.includes(", ") ? n.slice(n.indexOf(", ") + 2) : n;
  };
  function memoryLines(b, m) {
    const key = "elite:" + m.eid;
    const SPK = (window.tsStorySpeakers ??= {});
    SPK[key] ??= { name: window.TS_ELITE_STORY?.[m.eid]?.short || E[b]?.short || C[b].name, img: CARD_ART[b] };
    const q = (TS_DATA.eliteEchoes?.[m.eid] || TS_DATA.eliteEchoDefault).memory;
    return q.map(([w, t]) => [w === "me" ? key : w, t.replace("{path}", pathTitle(b, m.p))]);
  }
  function innMemory() {
    if (R?.active?.type !== "camp" || R.active.tsMemoryDone) return false;
    R.active.tsMemoryDone = true;
    const nid = R.active.id;
    const lines = [];
    let offered = false;
    for (const b of new Set(R.deck)) {
      if (!E[b] || rs(b).done || rs(b).gone) continue;
      const m = rememberedPath(b);
      if (!m) continue;
      const s = rs(b);
      if (!s.memo) {
        s.memo = nid;
        lines.push(...memoryLines(b, m));
      } else if (s.memo !== nid && !s.memoOffered) {
        s.memoOffered = true;
        offer(b, m.p, (E[b]?.short || C[b].name) + " remembers who they were. No rite is needed tonight.");
        offered = R.tsRiteQueue?.some((q) => q.b === b);
      }
    }
    save();
    if (!lines.length && !offered) return false;
    const next = () => showOffer() || innScene();
    if (lines.length && window.tsStorySay) window.tsStorySay(lines, next);
    else next();
    return true;
  }
  window.tsEliteRemembers = (b) => rememberedPath(b);
  function innScene() {
    if (R.active?.type !== "camp" || R.active.tsSceneShown) return;
    const reck = [
      ["garran_vale", "mara_vesk", "The Old Oath", "Garran and Mara meet across the inn's long table. Old comrades, older grudges. One of them leaves tonight."],
      ["sereth_cinder", "isel_ash", "Contested Rites", "Sereth and Isel argue over the rites until the candles gutter. The choir can't hold both of them."],
      ["veska_thorn", "nara_fen", "The Old Hunt", "Veska and Nara sit at opposite ends of the fire. Six winters of hunting, and one sold wolf between them."],
    ].find(([a, b]) => inDeck(a) && !rs(a).done && anyForm(b));
    const bram = inDeck("ts_elite_bram") && !rs("ts_elite_bram").done && !rs("ts_elite_bram").wager;
    if (!reck && !bram) return;
    R.active.tsSceneShown = true;
    if (reck) {
      const [a, b, title, text] = reck;
      const opts =
        a === "garran_vale"
          ? `<button class="primary" onclick="tsReckon('garran')">Keep Garran — Mara leaves</button><button onclick="tsReckon('mara')">Keep Mara — Garran leaves</button>`
          : a === "sereth_cinder"
            ? `<button class="primary" onclick="tsReckon('burn')">Let Sereth burn Isel — she leaves</button><button onclick="tsReckon('reconcile')">Make them reconcile</button>`
            : `<button class="primary" onclick="tsReckon('reconcile2')">Make them reconcile</button><button onclick="tsReckon('sell')">Let Veska sell Nara · +150 gold</button>`;
      modal(`<small>A RECKONING AT THE INN</small><h2>${title}</h2><p>${text}</p><div class="actions">${opts}<button onclick="closeModal()">Not tonight</button></div>`, true);
      return;
    }
    modal(`<small>A WAGER AT THE INN</small><h2>Bram's Bet</h2><p class="tsr-line">“Here's a wager, Captain. Your next elite fight — win it by your fifth turn and I'm yours for good. Take longer and I walk, with thirty of your gold.”</p><div class="actions"><button class="primary" onclick="tsReckon('wager')">Take the bet</button><button onclick="tsReckon('nowager')">Refuse</button></div>`, true);
  }
  window.tsReckon = function (c) {
    closeModal();
    if (c === "garran") {
      leave("mara_vesk", "Mara Vesk walked out of the inn and out of the company. Garran stayed.");
      offer("garran_vale", "oath");
    }
    if (c === "mara") {
      leave("garran_vale", "Garran Vale left the company. Mara stayed.");
      rs("garran_vale").gone = true;
      const i = R.deck.indexOf("mara_vesk");
      if (i >= 0) {
        R.deck[i] = "trained:mara_vesk:standard";
        R.journal.push("Mara Vesk raised her old standard: Mara Vesk, the Standard Bearer.");
      }
    }
    if (c === "burn") {
      leave("isel_ash", "Sereth burned Isel's rites. Isel left the company.");
      offer("sereth_cinder", "sole");
    }
    if (c === "reconcile") {
      offer("sereth_cinder", "reconciled");
      if (inDeck("isel_ash")) {
        rs("isel_ash").declined = rs("isel_ash").declined || {};
        upgradeLater("isel_ash", "reconciled");
      }
    }
    if (c === "reconcile2") {
      offer("veska_thorn", "hunt");
      if (inDeck("nara_fen")) upgradeLater("nara_fen", "hunt");
    }
    if (c === "sell") {
      leave("nara_fen", "Veska sold Nara Fen to the abbey's collectors.");
      R.gold += 150;
      offer("veska_thorn", "coin");
    }
    if (c === "wager") rs("ts_elite_bram").wager = "on";
    if (c === "nowager") rs("ts_elite_bram").wager = "declined";
    save();
    showOffer() || showStop();
  };
  function upgradeLater(b, p) {
    R.tsRiteQueue = R.tsRiteQueue || [];
    R.tsRiteQueue.push({ b, p });
  }
  window.tsInn = function (what) {
    if (R?.active?.type !== "camp") return;
    if (what === "garran" && R.gold >= 50) {
      const s = rs("garran_vale");
      s.paid = s.paid || [];
      if (s.paid.length >= 2) offer("garran_vale", "paid", "", { gold: 50, wages: true }); // the last of the three: paid with the choice
      else {
        R.gold -= 50;
        spent(50);
        s.paid.push(R.active.id);
        R.journal.push("Paid Garran 50 gold of his old wages (" + s.paid.length + "/3).");
      }
    }
    if (what === "tamsin" && R.gold >= 150) {
      R.gold -= 150;
      spent(150);
      const t = rs("ts_elite_tamsin");
      t.loan.open = false;
      t.loan.repaid = true;
      offer("ts_elite_tamsin", "general");
    }
    if (what === "bram" && R.gold >= 60) {
      R.gold -= 60;
      spent(60);
      const s = rs("ts_elite_bram");
      s.buyback = false;
      s.gone = false;
      s.done = "bitter";
      registerTrainedCard("ts_elite_bram", "bitter");
      R.deck.push(tk("ts_elite_bram", "bitter"));
      R.journal.push("You bought Bram back. He's bitter about it: Bram, the Bitter.");
    }
    if (what === "torren" && R.gold >= 150) offer("torren_grey", "sold", "", { gold: 150 });
    if (what === "grond") {
      const s = rs("ts_elite_halvek");
      leave("ts_elite_halvek", "Grond settled into a cave to hibernate. He'll wake when the next act begins.");
      s.gone = false;
      s.sleep = R.act + 1;
    }
    if (what === "wax") return chooseCards(1, "Mother Wax: choose a unit card to pour into wax. It is gone for good if you take the path.", (ids) => {
      offer("ts_elite_motherwax", "effigy", "", { cards: ids });
    });
    if (what === "othren") return chooseCards(2, "Othren: choose two unit cards to stitch into him. Both are gone for good if you take the path.", (ids) => {
      const s = rs("ts_elite_othren");
      s.stitched = { atk: ids.reduce((n, id) => n + (C[id].atk || 0), 0), hp: ids.reduce((n, id) => n + (C[id].hp || 0), 0), names: ids.map((id) => C[id].name) };
      syncColossus();
      offer("ts_elite_othren", "colossus", "", { cards: ids });
    });
    if (what === "alwen") {
      modal(`<h2>Offer Alwen a trinket</h2><p>It is gone for good if you take the path.</p><div class="trinket-grid">${R.trinkets.map((id) => `<div>${typeof trinketCard === "function" ? trinketCard(id) : T[id].name}<button onclick="tsAlwenTake('${id}')">Offer</button></div>`).join("")}</div><button onclick="closeModal()">Not now</button>`, true);
      return;
    }
    save();
    showOffer() || showStop();
  };
  window.tsAlwenTake = function (id) {
    if (!R.trinkets.includes(id)) return;
    closeModal();
    offer("ts_elite_alwen", "saint", "", { trinket: id });
    save();
    showOffer() || showStop();
  };
  let chooseCb = null,
    chooseN = 0,
    chosen = [];
  function chooseCards(n, text, cb) {
    chooseCb = cb;
    chooseN = n;
    chosen = [];
    const opts = R.deck
      .map((id, i) => (C[id]?.type === "unit" && !ELITE_BASES.has(baseCardId(id)) && !NAMED.includes(baseCardId(id)) && !C[id].tsCap ? `<button type="button" class="unit-button" data-i="${i}" onclick="tsChooseCard(${i},this)">${card(id)}</button>` : ""))
      .join("");
    modal(`<h2>${text}</h2><div class="grid">${opts || "<p>No unit cards to choose.</p>"}</div><button onclick="closeModal()">Not now</button>`, true);
  }
  window.tsChooseCard = function (i, el) {
    if (chosen.includes(i)) return;
    chosen.push(i);
    el?.classList.add("chosen");
    if (chosen.length < chooseN) return;
    const ids = chosen.map((j) => R.deck[j]);
    closeModal();
    chooseCb?.(ids); // the cards leave the deck when the path is taken (takePrice)
    save();
    showOffer() || showStop();
  };
  function shopExtras() {
    if (R?.active?.type !== "shop") return;
    const box = document.querySelector("#app .road-stop-merchant .actions");
    if (!box || box.querySelector(".tsr-inn")) return;
    if (inDeck("ts_elite_maela") && !rs("ts_elite_maela").done && !rs("ts_elite_maela").declined.turncoat && !R.active.tsSold)
      box.insertAdjacentHTML("afterbegin", `<div class="tsr-inn"><small>YOUR ELITES</small><button onclick="tsSellOut()">Maela: sell out the smugglers</button></div>`);
  }
  window.tsSellOut = function () {
    if (R?.active?.type !== "shop") return;
    R.active.tsSold = true;
    R.active.tsDiscount = true;
    offer("ts_elite_maela", "turncoat", "The merchant's prices drop by a quarter.");
    save();
    showOffer();
    shop();
  };
  const priorShopCost = shopCost;
  shopCost = function (n) {
    const c = priorShopCost.apply(this, arguments);
    return R?.active?.tsDiscount ? Math.ceil(c * 0.75) : c;
  };
  const priorBuy = buy;
  buy = function () {
    const g = R?.gold;
    const r = priorBuy.apply(this, arguments);
    if (R && g > R.gold) {
      spent(g - R.gold);
      R.tsSpend.shop += g - R.gold;
      riteEvent("buy");
    }
    return r;
  };
  const priorCamp = camp;
  camp = function (kind) {
    const r = priorCamp.apply(this, arguments);
    if (kind === "rest" && R && anyForm("ts_elite_ysolda") && R.deck.includes(tk("ts_elite_ysolda", "kitchen"))) R.hp = Math.min(R.max, R.hp + 10);
    return r;
  };

  // ── victory / stops / map ──
  const priorVictory = window.victory;
  window.victory = victory = function () {
    let S = null;
    try {
      if (B && R) S = summary();
    } catch (e) {
      console.warn(e);
    }
    if (B?.tsBorrowed?.length) R.trinkets = R.trinkets.filter((id) => !B.tsBorrowed.includes(id));
    const r = priorVictory.apply(this, arguments);
    if (S && R) {
      riteEvent("victory", S);
      const cv = R.tsR?.ts_elite_corven;
      if (cv?.drillNow) {
        cv.drillNow = false;
        R.tsDrill = true;
      }
      save();
    }
    return r;
  };
  const priorComplete = completeStop;
  completeStop = function () {
    const n = R?.active;
    if (n) {
      riteEvent("stop", n);
      const pen = R.tsR?.ts_elite_penitent;
      if (pen && inDeck("ts_elite_penitent") && !pen.done && (pen.frag || 0) >= 3 && !pen.named) {
        pen.named = true;
        R.tsPenitent = true;
      }
    }
    return priorComplete.apply(this, arguments);
  };
  function drillModal() {
    R.tsDrill = false;
    const opts = R.deck
      .map((id, i) => (priorCanTrain(id) && C[id]?.type === "unit" && !ELITE_BASES.has(baseCardId(id)) ? `<button type="button" class="unit-button" onclick="tsDrill(${i})">${card(id)}<span>+1 Attack · +1 Health</span></button>` : ""))
      .join("");
    if (!opts) return false;
    modal(`<small>CORVEN'S DRILL</small><h2>Corven drills the company</h2><p class="tsr-line">“Give me one of them for the evening. They'll come back sharper.”</p><div class="grid">${opts}</div><button onclick="closeModal()">Skip tonight</button>`, true);
    return true;
  }
  window.tsDrill = function (i) {
    const id = R.deck[i];
    if (!priorCanTrain(id)) return;
    const key = registerTrainedCard(id);
    if (!key) return;
    R.deck[i] = key;
    const s = rs("ts_elite_corven");
    s.drilled = (s.drilled || 0) + 1;
    R.journal.push("Corven drilled " + C[id].name + " (" + s.drilled + "/3).");
    if (s.drilled >= 3) offer("ts_elite_corven", "lord");
    closeModal();
    save();
    showOffer() || map();
  };
  function penitentModal() {
    R.tsPenitent = false;
    modal(`<small>THE LOST NAME</small><h2>The Last Penitent remembers</h2><p class="tsr-line">Three fragments, three nights. Tonight he sits up with the whole name on his lips. Who was he?</p><div class="ts-codex-upgrade-paths">${["aldric", "hask", "nameless"].map((p) => `<div>${card(tk("ts_elite_penitent", p))}<button onclick="tsPenitent('${p}')">${p === "nameless" ? "Tell him to forget" : "This is who he was"}</button></div>`).join("")}</div><button onclick="tsPenitent(null)">Leave him nameless and unchanged</button>`, true);
  }
  window.tsPenitent = function (p) {
    if (p) upgrade("ts_elite_penitent", p);
    else rs("ts_elite_penitent").declined = { aldric: 1, hask: 1, nameless: 1 };
    closeModal();
    save();
    showOffer() || map();
  };
  function hessaModal() {
    const s = rs("ts_elite_hessa");
    s.chooseBoss = null;
    const pool = bossPool(R.act);
    if (!pool.length) return false;
    modal(`<small>HESSA'S CROWS</small><h2>Choose the hunt</h2><p class="tsr-line">“My crows have seen all three. Pick the one you want to kill.”</p><div class="tsr-bosses">${pool.map((d) => `<button onclick="tsHessaBoss('${d.id}')"><b>${d.name}</b><span>${d.rule || ""}</span></button>`).join("")}</div>`, true);
    return true;
  }
  window.tsHessaBoss = function (id) {
    const bn = bossNode();
    if (bn && !bn.done) bn.tsBossId = id;
    const d = bossPool(R.act).find((x) => x.id === id);
    rs("ts_elite_hessa").chosen = { act: R.act, id, name: d?.name };
    R.journal.push("Hessa's crows mark " + (d?.name || "the boss") + " as your prey.");
    closeModal();
    save();
    map();
  };
  const priorMap = window.map;
  window.map = map = function () {
    if (R && !B) {
      try {
        scanJoins();
        actChange();
        setupAct();
        riteEvent("tick");
        if (R.tsR?.ts_elite_othren?.stitched) syncColossus();
      } catch (e) {
        console.warn("ts-elites-v2 map", e);
      }
    }
    const r = priorMap.apply(this, arguments);
    if (!R || B || screen !== "map") return r;
    decorateMap();
    const modalOpen = () => !document.querySelector("#modal")?.classList.contains("hidden");
    if (modalOpen()) return r;
    setTimeout(() => {
      if (screen !== "map" || modalOpen()) return;
      const h = R.tsR?.ts_elite_hessa;
      if (h && Number.isInteger(h.chooseBoss) && h.chooseBoss === R.act && inDeck("ts_elite_hessa") && !h.done && hessaModal()) return;
      if (R.tsDrill && drillModal()) return;
      if (R.tsPenitent) return penitentModal();
      showOffer();
    }, 80);
    return r;
  };
  function decorateMap() {
    for (const n of (R.route || []).flat()) {
      if (!n.tsRite || n.done) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      const sc = SCENES[n.tsRite.kind];
      const mark = btn.querySelector(".campaign-marker"),
        name = btn.querySelector(".campaign-node-name");
      if (n.tsRite.kind === "pass") {
        if (mark) mark.textContent = "⛰";
        if (name) name.textContent = "The Pass";
      } else if (sc) {
        if (mark) mark.textContent = sc.mark;
        if (name) name.textContent = sc.label;
      }
      btn.classList.add("tsr-node");
    }
    // the rites panel in the sidebar
    const side = document.querySelector(".campaign-sidebar");
    const list = activeRites();
    if (!side || !list.length || side.querySelector(".tsr-panel")) return;
    const html = list
      .map((b) => {
        const pr = RITE[b].prog?.(rs(b)) || {};
        return `<div class="tsr-elite"><b>${C[b].name}</b>${Object.keys(E[b].paths)
          .map((p, i) => `<p class="${rs(b).declined[p] ? "tsr-declined" : ""}"><span>${i === 0 ? "Rite" : "Road"} · ${E[b].paths[p]}</span><em>${pr[p] || ""}</em></p>`)
          .join("")}</div>`;
      })
      .join("");
    const deckBtn = side.querySelector("button");
    (deckBtn || side.lastElementChild)?.insertAdjacentHTML("afterend", `<div class="rule"></div><div class="tsr-panel"><small>ELITE RITES</small>${html}</div>`);
  }
  // codex: show how each upgrade is earned
  const priorPaths = openCardUpgradePaths;
  openCardUpgradePaths = function (id) {
    if (!E[id]) return priorPaths.apply(this, arguments);
    upgradeCodexCard = id;
    upgradeCodexScroll = document.querySelector("#modal .dialog")?.scrollTop || 0;
    modal(
      '<button type="button" onclick="returnToUpgradeCodex()">Back to Cards</button><h2>' + C[id].name + ' upgrade paths</h2><p>Each elite upgrades only through their own rite and roads. One upgrade per run.</p><div class="ts-codex-upgrade-paths">' +
        Object.keys(E[id].paths).map((p) => "<div>" + card(tk(id, p)) + "<p>" + E[id].rite[p] + "</p></div>").join("") + "</div>",
      true,
    );
  };
  window.openCardUpgradePaths = openCardUpgradePaths;
})();
/* ── end ts-elites-v2 ── */

/* ── ts-elite-upgrade-art: images for the elite upgrade paths ── */
(function () {
  const ART = {
    "garran_vale:living": "assets/5916cf523168.webp",
    "garran_vale:oath": "assets/10f616f626e1.webp",
    "garran_vale:paid": "assets/20bc163be737.webp",
    "ts_elite_maela:queen": "assets/24f7e9fb1cef.webp",
    "ts_elite_maela:snare": "assets/f47cd2e0170c.webp",
    "ts_elite_maela:turncoat": "assets/3b0265bf2e58.webp",
    "ts_elite_orric:gate": "assets/915b88c6f1fd.webp",
    "ts_elite_orric:keeper": "assets/73f9ef2c1b44.webp",
    "ts_elite_orric:revenant": "assets/2780e71ba9c6.webp",
    "ts_elite_bram:bitter": "assets/65721485bfd9.webp",
    "ts_elite_bram:lone": "assets/fdd5c526d5b6.webp",
    "ts_elite_bram:sworn": "assets/8dc31b978b24.webp",
    "ts_elite_hessa:crows": "assets/6a137da752a2.webp",
    "ts_elite_hessa:fog": "assets/97d0df269ce1.webp",
    "ts_elite_hessa:trail": "assets/eb7d237615c0.webp",
    "ts_elite_rusk:last": "assets/91fac4ae3c2d.webp",
    "ts_elite_rusk:paid": "assets/90c07e43333c.webp",
    "ts_elite_rusk:sergeant": "assets/fa4b7d268d3a.webp",
    "sereth_cinder:pyre": "assets/bea2d26d7db2.webp",
    "sereth_cinder:reconciled": "assets/cf499c5695e2.webp",
    "sereth_cinder:sole": "assets/d1ce12d6ce78.webp",
    "ts_elite_corven:breaker": "assets/8f86c457511a.webp",
    "ts_elite_corven:iron": "assets/c1a687cd7b53.webp",
    "ts_elite_corven:lord": "assets/0a720571b294.webp",
    "ts_elite_ysolda:factor": "assets/1eca589c079d.webp",
    "ts_elite_ysolda:hoard": "assets/288cb92d1346.webp",
    "ts_elite_ysolda:kitchen": "assets/33b16fc1db7e.webp",
    "ts_elite_dorran:bastion": "assets/98ffc0f63d56.webp",
    "ts_elite_dorran:unmoving": "assets/13432c85f967.webp",
    "ts_elite_dorran:wall": "assets/97d4e10d466d.webp",
    "ts_elite_kestrel:fuse": "assets/c2efb0b52759.webp",
    "ts_elite_kestrel:powder": "assets/7e85f2b220cf.webp",
    "ts_elite_kestrel:tunnel": "assets/34619b255e02.webp",
    "ts_elite_mirelle:black": "assets/72af1d65f8aa.webp",
    "ts_elite_mirelle:standard": "assets/faaf28b7ddf1.webp",
    "ts_elite_mirelle:twin": "assets/c8d0005a8cf0.webp",
    "ts_elite_halvek:awake": "assets/d57f2b68fa46.webp",
    "ts_elite_halvek:berserk": "assets/154d8f2ad769.webp",
    "ts_elite_halvek:den": "assets/982118a838ce.webp",
    "ts_elite_tamsin:general": "assets/3c412cbc6878.webp",
    "ts_elite_tamsin:ledger": "assets/a5198e800881.webp",
    "ts_elite_tamsin:levy": "assets/083f89771e01.webp",
    "ts_elite_varric:alpha": "assets/6e20bde8f51e.webp",
    "ts_elite_varric:father": "assets/a0594af7d304.webp",
    "ts_elite_varric:maw": "assets/782768afac04.webp",
    "ts_elite_edris:doctrine": "assets/57f469543eef.webp",
    "ts_elite_edris:line": "assets/2805032e86c6.webp",
    "ts_elite_edris:pass": "assets/8ec03cc2b5bb.webp",
    "ts_elite_motherwax:choir": "assets/2acc7e455bb5.webp",
    "ts_elite_motherwax:effigy": "assets/3653d274d1cf.webp",
    "ts_elite_motherwax:wick": "assets/e6dd75e3823c.webp",
    "veska_thorn:bell": "assets/3d98a570e8bf.webp",
    "veska_thorn:coin": "assets/e966c051bffc.webp",
    "veska_thorn:hunt": "assets/bc32e945289b.webp",
    "ts_elite_othren:colossus": "assets/7ab43f3e11c2.webp",
    "ts_elite_othren:procession": "assets/ebe84cdb55f7.webp",
    "ts_elite_othren:surgeon": "assets/35f5873a0b70.webp",
    "ts_elite_pale:absolver": "assets/52deb208e484.webp",
    "ts_elite_pale:due": "assets/2ea9cd01a746.webp",
    "ts_elite_pale:inquisitor": "assets/62c77e8998df.webp",
    "ts_elite_sistervale:cantor": "assets/b4ec88a3391b.webp",
    "ts_elite_sistervale:hymn": "assets/ee9f4f646cd8.webp",
    "ts_elite_sistervale:unsung": "assets/3aae775017df.webp",
    "ts_elite_alwen:keeper": "assets/ce7d2d2c5d7f.webp",
    "ts_elite_alwen:saint": "assets/fe750ae9fded.webp",
    "ts_elite_alwen:thief": "assets/bb2ed1afe84b.webp",
    "ts_elite_penitent:aldric": "assets/e00f684a5ccd.webp",
    "ts_elite_penitent:hask": "assets/4f27bb577c32.webp",
    "ts_elite_penitent:nameless": "assets/05ec7ef75a39.webp",
    "ts_elite_rhett:lord": "assets/abc244f0d02b.webp",
    "ts_elite_rhett:peace": "assets/af86dabc6b10.webp",
    "ts_elite_rhett:risen": "assets/b48865b760ee.webp"
,
    "isel_ash:heretic": "assets/35f9573284d1.webp",
    "isel_ash:reconciled": "assets/b847798a7504.webp",
    "isel_ash:voice": "assets/150f49b345ec.webp",
    "nara_fen:hunt": "assets/3fa260099542.webp",
    "nara_fen:mother": "assets/03fd88109951.webp",
    "nara_fen:pack": "assets/185bdac0a3a4.webp",
    "torren_grey:last": "assets/280227be13af.webp",
    "torren_grey:shield": "assets/d3db932a97ac.webp",
    "torren_grey:sold": "assets/1a9600c975f4.webp"
  };
  for (const [k, src] of Object.entries(ART)) {
    const [base, key] = k.split(":");
    const p = cardUpgradePaths[base]?.[key];
    if (!p) continue;
    p.art = src;
    CARD_ART["trained:" + base + ":" + key] = src;
  }
})();
/* ── end ts-elite-upgrade-art ── */


/* ════════════════════════════════════════════════════════════════════
   ts-keyword-seals — every keyword is a coloured wax seal of its own colour
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const slug = (k) => String(k).toLowerCase().replace(/\(.*$/, "").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "").replace(/^snared$/, "snare");
  const WORD = /\b(Guard|Toll \(\d+\)|Toll|Pike Wall|Sneak|Charge|Hunt|Devour \(\d+\)|Devour|Snared?|Hymn|Fuse \(\d+\)|Fuse|Rise|Rally|Kinship(?: \([^)]*\))?|Bounty \(\d+\)|Bounty|Wages \(\d+\)|Wages|Last Stand|Last Charge|Unbreakable|Reap|Bone Ward(?: \(\d+\))?|Desertion|Stitch|Penance|Banner|Deploy|Retain)(?![A-Za-z])/g;
  const LEAD = /^\s*(Guard|Charge|Hunt|Sneak|Pike Wall|Rise|Unbreakable|Retain|Banner|Last Stand|Desertion|Stitch|Penance|Rally|Toll \(\d+\)|Devour \(\d+\)|Fuse \(\d+\)|Bounty \(\d+\)|Wages \(\d+\))\s*[.,]\s*/;
  function seal(html) {
    if (!html || html.indexOf("ts-card-info") < 0) return html;
    // keywords that open the rules text on their own ("Charge. Hunt.") live in the badge row only
    html = html.replace(/(<div class="ts-card-info">)((?:<div class="ts-keywords">[\s\S]*?<\/div>)?)<p class="ts-card-rules">([\s\S]*?)<\/p>/, (m, info, row, text) => {
      const have = [...row.matchAll(/class="ts-keyword ts-keyword-[^"]*">([^<]+)</g)].map((x) => x[1].replace(/:$/, "").trim());
      const add = [];
      let t = text, k;
      while ((k = t.match(LEAD))) {
        if (!have.includes(k[1]) && !add.includes(k[1])) add.push(k[1]);
        t = t.slice(k[0].length);
      }
      if (t === text) return m;
      const extra = add.map((w) => `<span class="ts-keyword ts-keyword-${slug(w)}">${w}</span>`).join(" ");
      if (extra) row = row ? row.replace(/<\/div>$/, " " + extra + "</div>") : '<div class="ts-keywords">' + extra + "</div>";
      return info + row + (t.trim() ? '<p class="ts-card-rules">' + t + "</p>" : "");
    });
    // badges: add the keyword's own colour class
    html = html.replace(/class="ts-keyword ts-keyword-([a-z-]+)/g, (m, k) => m + " ts-kw-" + slug(k));
    // a Deploy badge sits at the start of the rules text instead of on its own row
    html = html.replace(/(<div class="ts-keywords">)([\s\S]*?)(<\/div>)(<p class="ts-card-rules">)/, (m, open, inner, close, p) => {
      const dep = inner.match(/<span class="ts-keyword ts-keyword-deploy[^"]*">Deploy:?<\/span>/);
      if (!dep) return m;
      const rest = inner.replace(dep[0], "").trim();
      return (rest ? open + rest + close : "") + p + '<span class="ts-kwref ts-kw-deploy">Deploy</span> ';
    });
    // keywords named inside the rules text
    const parts = html.split(/(<[^>]+>)/);
    let inInfo = false, depth = 0, skip = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!p) continue;
      if (p[0] === "<") {
        if (!inInfo && /class="ts-card-info"/.test(p)) {
          inInfo = true;
          depth = 1;
          continue;
        }
        if (!inInfo) continue;
        if (/^<div\b/.test(p)) depth++;
        else if (/^<\/div>/.test(p) && --depth === 0) inInfo = false;
        if (/^<span\b[^>]*\bts-(keyword|kwref)\b/.test(p)) skip++;
        else if (skip && /^<\/span>/.test(p)) skip--;
        continue;
      }
      if (!inInfo || skip) continue;
      parts[i] = p.replace(WORD, (w) => `<span class="ts-kwref ts-kw-${slug(w)}">${w}</span>`);
    }
    return parts.join("");
  }
  const prior = window.card;
  window.card = card = function () {
    return seal(prior.apply(this, arguments));
  };
})();
/* ── end ts-keyword-seals ── */

/* ════════════════════════════════════════════════════════════════════
   ts-keywords-for-all — the elite keywords on ordinary units and enemies
   ════════════════════════════════════════════════════════════════════
   Your units use the elite engine above (card flags tsToll, tsSneak, tsRise,
   tsHunt, tsLS and FX hooks for Penance, Rally and Snare). Enemy units get
   their own small engine below: Toll and Pike Wall when you attack them,
   Hunt (06 targetFor), Snare, Hymn and Fuse on arrival, Penance, Rise,
   Bounty, Last Stand and Desertion. */
(function () {
  const W = window.tsKw;
  if (!W) return;
  const { fx, alive, foesA, adj, grow, armor, pop, log, snare, opposite } = W;
  const name = (u) => C[u?.cardId || u?.id]?.name || "a unit";
  const set = (id, o) => C[id] && Object.assign(C[id], o);

  /* ── 1. your units ─────────────────────────────────────────────── */
  set("guard", { text: "Guard. Toll (1).", tsToll: 1 });
  set("rider", { text: "Sneak. Attacks past enemy Guards.", tsSneak: true });
  set("pike", { text: "Guard. Pike Wall: allies next to it have Toll (1).", tsPikeCard: 1 });
  set("warder", { text: "Guard. Toll (1).", tsToll: 1 });
  set("bear", { text: "Guard. Toll (1).", tsToll: 1 });
  set("raven", { text: "Charge. Hunt.", tsHunt: true });
  set("duelist", { text: "Last Stand: attacks twice while it is your only unit.", tsLS: 1 });
  set("veteran", { atk: 3, hp: 4, text: "Last Stand: attacks twice while it is your only unit.", tsLS: 1 });
  set("avenger", { atk: 4, hp: 5, text: "Charge. Rise.", tsRise: "once" });
  set("ts_plague_zealot", { text: "Penance: at the start of your turn it loses 1 Health and gains +1 Attack." });
  set("ts_plague_revenant", { text: "Rise.", tsRise: "once" });
  set("ts_wing_vanguard", { text: "Rally: gains +1 Attack whenever you deploy a unit next to it." });
  set("ts_wing_banner", { text: "Guard. Rally: a unit deployed next to it gains 2 Armor." });
  set("ts_forsaken_oathguard", { text: "Guard. Toll (2).", tsToll: 2 });
  set("ts_forsaken_blade", { text: "Last Stand: attacks twice while it is your only unit.", tsLS: 1 });
  set("ts_beast_alpha", { text: "Rally: a Beast deployed next to it gains +1 Attack." });
  set("ts_beast_tamer", { text: "Handler. Deploy: Snare the enemy unit opposite." });
  const nextTo = (u, n) => n && u !== n && Math.abs(n.slot - u.slot) === 1;
  fx("ts_plague_zealot", null, { turn: (u) => { u.hp -= 1; grow(u, 1); pop(u, true, "Penance"); } });
  fx("ts_wing_vanguard", null, { allyDeploy: (u, n) => nextTo(u, n) && (grow(u, 1), pop(u, true, "Rally +1")) });
  fx("ts_wing_banner", null, { allyDeploy: (u, n) => nextTo(u, n) && (armor(n, 2), pop(n, true, "Rally")) });
  fx("ts_beast_alpha", null, { allyDeploy: (u, n) => nextTo(u, n) && C[n.cardId || n.id]?.beast && (grow(n, 1), pop(n, true, "Rally +1")) });
  fx("ts_beast_tamer", null, { deploy: (u) => snare(opposite(u)) });
  // Pike Wall on a card: the unit carries it (pikeFrom reads u.tsPikeWall)
  const priorSummon = summon;
  summon = function (id) {
    const before = B ? new Set(B.allies) : null;
    const r = priorSummon.apply(this, arguments);
    if (B && before) for (const u of B.allies) if (!before.has(u) && C[u.cardId || u.id]?.tsPikeCard) u.tsPikeWall = C[u.cardId || u.id].tsPikeCard;
    return r;
  };

  /* ── 2. enemy units ────────────────────────────────────────────── */
  const foe = (id, o) => set(id, o);
  foe("tollguard", { text: "Guard. Toll (1).", tsToll: 1 });
  foe("ashpike", { text: "Guard. Pike Wall: enemies next to it have Toll (1).", tsPikeCard: 1 });
  foe("cutpurse", { text: "Bounty (3). Desertion.", tsBounty: 3, tsDesert: true });
  foe("asharcher", { text: "Desertion.", tsDesert: true });
  foe("warhound", { text: "Hunt: ignores Guard and attacks your weakest unit.", tsHunt: true });
  foe("poacher", { text: "Hunt: ignores Guard and attacks your weakest unit.", tsHunt: true });
  foe("marauder", { text: "Last Stand: +2 Attack while it is the only enemy unit.", tsLS: 2 });
  foe("cutthroat_captain", { text: "Bounty (4). Formation: adjacent enemy raiders gain +1 attack.", tsBounty: 4 });
  foe("road_trapper", { text: "Deploy: Snare the unit opposite and deal 1 damage to it.", tsArrive: "snare" });
  foe("sapper", { text: "Deploy: strips up to 2 Armor from your units. Fuse (2) on your strongest unit: 4 damage.", tsArrive: "fuse" });
  foe("shade", { text: "Deploy: Hymn on your strongest unit: it cannot attack next turn.", tsArrive: "hymn" });
  foe("penitent", { text: "Guard. Penance: each enemy turn it loses 1 Health, and the other enemy units deal +1 damage that turn.", tsPenance: true });
  foe("abomination", { hp: 4, text: "Rise.", tsRise: "once" });
  // act III enemies are tougher (06 adds +1 Attack); the plan entries above stay the same ids

  const isFoe = (u) => !!(B && u && B.foes.includes(u));
  const fc = (u) => C[u?.id] || {};
  const allyStrongest = () => alive().slice().sort((a, b) => effectiveAttack(b) - effectiveAttack(a) || b.hp - a.hp)[0];
  const allyOpposite = (u) => {
    const l = alive();
    return l.find((a) => a.slot === u.slot) || l.sort((a, b) => Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot))[0];
  };
  const hold = (a, kind) => {
    if (!a) return;
    a.tsHold = kind;
    log((kind === "Hymn" ? "HYMN: " : "SNARE: ") + name(a) + " cannot attack next turn.");
    pop(a, true, kind);
  };
  window.tsEnemyArrives = function (u) {
    const k = fc(u).tsArrive;
    if (!k || !alive().length) return;
    if (k === "snare") {
      const v = allyOpposite(u);
      hold(v, "Snared");
      tsDamageUnit(v, 1);
      cleanup();
    } else if (k === "hymn") hold(allyStrongest(), "Hymn");
    else if (k === "fuse") {
      const v = allyStrongest();
      (B.tsEFuses ??= []).push({ uid: v.uid, left: 2, dmg: 4 });
      log("FUSE: a charge is planted on " + name(v) + " (2 turns).");
      pop(v, true, "Fuse 2");
    }
  };
  // enemy Toll and Pike Wall: your attacker pays first
  function foeToll(f) {
    let t = fc(f).tsToll || 0;
    for (const o of foesA()) if (o !== f && Math.abs(o.slot - f.slot) === 1 && fc(o).tsPikeCard) t = Math.max(t, fc(o).tsPikeCard);
    return t;
  }
  const priorTarget = enemyTarget;
  enemyTarget = function (i) {
    if (B && !targeting && attack !== null && i >= 0) {
      const u = B.allies[attack],
        f = B.foes[i];
      if (u?.tsHoldNow) return toast(name(u) + " is " + (u.tsHoldNow === "Hymn" ? "silenced by a Hymn" : "Snared") + " this turn.");
      const legal = u && u.ready && f && f.hp > 0 && (unitSneaks(u) || !B.foes.some(unitGuard) || unitGuard(f));
      const t = legal ? foeToll(f) : 0;
      if (t > 0) {
        tsDamageUnit(u, t);
        pop(u, true, "Toll −" + t);
        if (u.hp <= 0) {
          log(name(u) + " dies paying " + name(f) + "'s toll.");
          u.ready = false;
          attack = null;
          cleanup();
          if (!checkEnd()) renderBattle();
          return;
        }
      }
    }
    return priorTarget.apply(this, arguments);
  };
  window.enemyTarget = enemyTarget;
  // Last Stand and Penance on enemy attacks
  const priorEA = enemyAttack;
  enemyAttack = function (f) {
    let a = priorEA.apply(this, arguments);
    if (!B || !f || !isFoe(f)) return a;
    const live = foesA();
    if (fc(f).tsLS && live.length === 1 && live[0] === f) a += fc(f).tsLS;
    if (B.tsEPenance && !fc(f).tsPenance) a += B.tsEPenance;
    return Math.max(0, a);
  };
  window.enemyAttack = enemyAttack;
  // start of the enemy turn: Penance, enemy Fuses, enemies rising
  // called once per real enemy turn from 06 (endTurn), before the enemies act; true = battle over
  window.tsEnemyTurnStart = function () {
    {
      try {
        B.tsEPenance = 0;
        for (const a of B.allies) delete a.tsHoldNow;
        for (const f of foesA())
          if (fc(f).tsPenance) {
            f.hp -= 1;
            B.tsEPenance++;
            pop(f, false, "Penance");
          }
        if (B.tsEPenance) log("PENANCE: the other enemy units deal +" + B.tsEPenance + " damage this turn.");
        if (B.tsEFuses?.length) {
          const keep = [];
          for (const z of B.tsEFuses) {
            if (--z.left > 0) {
              keep.push(z);
              continue;
            }
            const v = B.allies.find((a) => a.uid === z.uid && a.hp > 0);
            if (v) {
              tsDamageUnit(v, z.dmg);
              log("BOOM: the sapper's charge hits " + name(v) + " for " + z.dmg + ".");
              pop(v, true, "BOOM −" + z.dmg);
            }
          }
          B.tsEFuses = keep;
        }
        if (B.tsERise?.length) {
          for (const r0 of B.tsERise.splice(0)) {
            if (B.foes.length >= 6) continue;
            const u = unit(r0.id);
            u.hp = 1;
            u.atk = r0.atk;
            u.tsRisen = true;
            const used = new Set(B.foes.map((x) => x.slot));
            u.slot = used.has(r0.slot) ? [0, 1, 2, 3, 4, 5].find((s) => !used.has(s)) : r0.slot;
            B.foes.push(u);
            log(name(u) + " RISES.");
            pop(u, false, "Rise");
          }
        }
        cleanup();
        return !!checkEnd();
      } catch (e) {
        console.warn("ts-keywords-for-all", e);
      }
    }
    return false;
  };
  // your turn begins: Snared / Hymned units stay put
  const priorTurn = newTurn;
  newTurn = function () {
    const r = priorTurn.apply(this, arguments);
    if (!B) return r;
    B.tsEPenance = 0;
    for (const a of B.allies)
      if (a.tsHold) {
        a.tsHoldNow = a.tsHold;
        a.ready = false;
        delete a.tsHold;
      }
    return r;
  };
  // deaths: Rise, Bounty; Desertion when the enemy commander is below half
  const priorClean = cleanup;
  cleanup = function () {
    if (!B) return priorClean.apply(this, arguments);
    const beforeA = [...B.allies],
      beforeF = [...B.foes];
    const r = priorClean.apply(this, arguments);
    if (!B) return r;
    try {
      const goneF = beforeF.filter((f) => !B.foes.includes(f) && f.hp <= 0);
      for (const f of goneF)
        if (fc(f).tsRise && !f.tsRisen) {
          f.tsRisen = true;
          (B.tsERise ??= []).push({ id: f.id, slot: f.slot, atk: f.atk });
          log(name(f) + " will rise again.");
        }
      const goneA = beforeA.filter((a) => !B.allies.includes(a) && a.hp <= 0 && !a.tsSacrificed).length;
      const bounty = foesA().reduce((n, f) => n + (fc(f).tsBounty || 0), 0);
      if (goneA && bounty && R) {
        const take = Math.min(R.gold, goneA * bounty);
        if (take) {
          R.gold -= take;
          log("BOUNTY: the enemy takes " + take + " gold for your fallen.");
        }
      }
      if (B.enemy > 0 && B.enemy < B.enemyMax / 2) {
        const run = foesA().filter((f) => fc(f).tsDesert);
        for (const f of run) {
          B.foes.splice(B.foes.indexOf(f), 1);
          log(name(f) + " deserts the enemy line.");
        }
      }
    } catch (e) {
      console.warn("ts-keywords-for-all", e);
    }
    return r;
  };
  // badges on the board
  window.tsKwChips = function (u, mine) {
    const out = [];
    if (mine) {
      if (u.tsHoldNow) out.push(u.tsHoldNow === "Hymn" ? "Hymn" : "Snared");
      else if (u.tsHold) out.push(u.tsHold === "Hymn" ? "Hymn next turn" : "Snared next turn");
      const z = (B.tsEFuses || []).find((x) => x.uid === u.uid);
      if (z) out.push("Fuse " + z.left);
    } else {
      const t = foeToll(u);
      if (t) out.push("Toll " + t);
      if (fc(u).tsRise && !u.tsRisen) out.push("Rise");
      if (fc(u).tsBounty) out.push("Bounty " + fc(u).tsBounty);
    }
    return out;
  };
  // the glossary now speaks for both sides
  Object.assign(window.tsEliteKeywords || {}, {
    Toll: "A unit that attacks this one takes X damage first.",
    Snare: "The snared unit skips its next attack.",
    Fuse: "Plants a charge on a unit that explodes after X turns.",
    Rise: "The first time this unit dies each battle, it comes back at the start of its side's next turn with 1 Health.",
    Bounty: "While this unit lives, every unit its side defeats is worth X gold: you earn it, or the enemy takes it from you.",
    "Last Stand": "Active only while this is the last unit on its side of the field.",
    Desertion: "This unit leaves the battle once its commander falls below half health.",
    Penance: "At the start of its side's turn, this unit loses 1 Health to power its effect.",
    Rally: "Triggers when a unit is deployed next to this one.",
    Hymn: "Silences a unit: it cannot attack this round.",
    "Pike Wall": "Units next to this one have Toll.",
    Unbreakable: "The first time this unit would die each battle, it stays standing with 1 Health and gains Armor.",
    Reap: "When this unit kills a unit, it may attack again (once per turn).",
    "Last Charge": "This unit attacks twice each turn.",
    "Bone Ward": "This unit takes less damage from every hit.",
  });
})();
/* ── end ts-keywords-for-all ── */

/* ════════════════════════════════════════════════════════════════════
   ts-boss-cards-v2 — boss reward cards worth a boss
   ════════════════════════════════════════════════════════════════════
   The four cards you claim after a boss used to be ordinary units at a
   legendary label. Each now carries a piece of its boss (the Castellan's
   Unbreakable, the Marshal's Last Charge, the Abbot's silence …) and both
   of its trained paths are rewritten to match (they replace the paths in
   09's ts-boss-card-paths).
   The bosses still field these cards in their waves. Enemy copies keep
   their old numbers and text (OLD, applied to each enemy as it arrives),
   and everything new runs from your side only: the tsx flags below are read
   through the elite FX hooks and the rw ops, which never fire for enemies.
   Base cards keep their old Guard and Charge, because enemies read those
   from the same card; trained paths are free to change them. */
(function () {
  const W = window.tsKw;
  if (!W || typeof cardUpgradePaths === "undefined") return;
  const { K, alive, foesA, adj, grow, temp, armor, pop, log, hymn, strongest } = W;
  const FX = window.tsEliteFX;
  const name = (u) => C[K(u)]?.name || "a unit";
  const healCap = (n) => (B.hp = Math.min(R.max, B.hp + n));
  const isFollower = (u) => C[K(u)]?.role === "follower" || u.id === "follower";
  const isBeast = (u) => !!C[K(u)]?.beast;
  const isWolf = (u) => !!C[K(u)]?.wolf;
  const FILTER = { all: () => true, follower: isFollower, beast: isBeast, wolf: isWolf };
  const spec = (u) => C[K(u)]?.tsx || {};
  const mine = (u) => !!(B && u && B.allies.includes(u));

  /* ── 1. the effects (tsx flags), as elite FX hooks ─────────────────── */
  const GENERIC = {
    deploy(u) {
      const s = spec(u);
      if (s.hunt) u.hunt = true;
      if (s.devour) u.devour = s.devour;
    },
    allyDeploy(u, n) {
      const s = spec(u);
      if (s.enterArmor) armor(n, s.enterArmor);
      if (s.adjCharge && Math.abs(n.slot - u.slot) === 1) {
        if (s.adjArmor) armor(n, s.adjArmor);
        if (!n.ready) (n.ready = true), pop(n, true, "Charge");
      }
    },
    turn(u) {
      const s = spec(u);
      if (s.penance && u.hp > 0) {
        u.hp -= 1;
        alive().forEach((a) => a !== u && temp(a, 1));
        pop(u, true, "Penance");
      }
      if (s.turnArmor) [u, ...adj(u)].forEach((a) => armor(a, s.turnArmor));
      if (s.hymnStrong) {
        const f = strongest(1)[0];
        if (f) hymn(f);
      }
      if (s.turnFollower && B.allies.length < 6) summon("follower");
    },
    kill(u) {
      const s = spec(u);
      if (s.reapGrow) grow(u, s.reapGrow, s.reapGrow);
      if (s.killHeal) healCap(s.killHeal);
      if (s.reap && u.tsxReap !== B.turn) {
        u.tsxReap = B.turn;
        u.rwReadyPending = true; // 07's cleanup readies it
        log(name(u) + " reaps, and may attack again.");
      }
    },
    attacked(a) {
      if (spec(a).twice && a.tsxTwice !== B.turn) {
        a.tsxTwice = B.turn;
        a.ready = true;
        log("LAST CHARGE: " + name(a) + " attacks again.");
      }
    },
    aura(s, u) {
      const x = spec(s).aura;
      return x && u !== s && (FILTER[x.f || "all"] || FILTER.all)(u) ? x.n : 0;
    },
    foeAtk(s) {
      return -(spec(s).foeAtk || 0);
    },
    foeDeath(s) {
      const x = spec(s);
      if (x.foeDeathHeal) healCap(x.foeDeathHeal);
      if (x.foeDeathGold) R.gold += x.foeDeathGold;
    },
    death(u) {
      if (spec(u).pups) for (let i = 0; i < spec(u).pups; i++) (B.tsPupQueue ??= []).push(u.slot);
    },
    chip(u) {
      return spec(u).unbreak && !u.tsxUnbroken ? "Unbreakable" : "";
    },
  };

  // Unbreakable: the first time it would die each battle, it stays at 1 Health
  const priorCleanup = cleanup;
  cleanup = function () {
    if (B) {
      for (const u of B.allies)
        if (u.hp <= 0 && !u.sacrificed && !u.tsSacrificed && spec(u).unbreak && !u.tsxUnbroken) {
          u.tsxUnbroken = true;
          u.hp = 1;
          armor(u, spec(u).unbreak);
          log("UNBREAKABLE: " + name(u) + " will not fall.");
          pop(u, true, "Unbreakable");
        }
      enemyCopies();
    }
    return priorCleanup.apply(this, arguments);
  };
  window.cleanup = cleanup;
  // Ward: takes less damage from every hit
  const priorDmg = tsDamageUnit;
  tsDamageUnit = function (u, n) {
    if (B && n > 0 && mine(u) && spec(u).ward) n = Math.max(0, n - spec(u).ward);
    return priorDmg.call(this, u, n);
  };
  window.tsDamageUnit = tsDamageUnit;

  // tactics that read the result: "if it dies, draw 2"
  const custom = (window.TS_RW_CUSTOM ??= {});
  const killed = (ctx) => ctx.target && ctx.target !== "commander" && ctx.target.hp <= 0;
  custom.ifKilledDraw = (ctx, n) => killed(ctx) && draw(n);
  custom.ifKilledEnergy = (ctx, n) => killed(ctx) && (B.energy += n);
  custom.hymnTarget = (ctx) => ctx.target && ctx.target !== "commander" && hymn(ctx.target);

  /* ── 2. enemy copies keep the old card ─────────────────────────────── */
  const OLD = {};
  function enemyCopies() {
    for (const f of B?.foes || []) {
      const o = OLD[f.id];
      if (!o || f.tsxOld) continue;
      f.tsxOld = true;
      f.atk += o.atk - C[f.id].atk;
      f.max += o.hp - C[f.id].hp;
      f.hp += o.hp - C[f.id].hp;
    }
  }
  TS_RENDER.battle.step("boss-cards-v2", { before: () => B && enemyCopies() });
  const priorEA = enemyAttack;
  enemyAttack = function (f) {
    if (B && f && OLD[f.id] && !f.tsxOld) enemyCopies();
    return priorEA.apply(this, arguments);
  };
  window.enemyAttack = enemyAttack;
  // an enemy copy's card shows the old text
  const priorCard = window.card;
  window.card = card = function (id, extra = "", u = null) {
    const o = OLD[id];
    if (!o || !String(extra).includes("enemy-card")) return priorCard.apply(this, arguments);
    const now = C[id].text;
    C[id].text = o.text;
    try {
      return priorCard.apply(this, arguments);
    } finally {
      C[id].text = now;
    }
  };

  /* ── 3. the cards ──────────────────────────────────────────────────── */
  // base: changes to the card (its new text says everything it does).
  // paths: two trained versions, written out in full.
  const U = (name, cost, atk, hp, text, more = {}) => ({ name, cost, atk, hp, text, ...more });
  const S = (name, cost, text, ops, more = {}) => ({ name, cost, text, effect: "rwSpell", target: "none", rw: { ops }, ...more });
  const T = (text, cost, ops, more = {}) => ({ text, cost, effect: "rwSpell", target: "none", rw: { ops }, ...more });
  const DEF = {
    // ── Act I · the Iron Castellan: Unbreakable, armour, the gate holds
    ts_cast_bulwark: {
      base: { atk: 3, hp: 8, entry: null, text: "Guard. Unbreakable. Deploy: gain 5 Armor.", rw: { deploy: [["armorSelf", 5]] }, tsx: { unbreak: 3 } },
      paths: {
        gatehouse: U("Gatehouse Bulwark", 3, 3, 9, "Guard. Unbreakable. Deploy: it gains 5 Armor and adjacent allies gain 3 Armor.", { rw: { deploy: [["armorSelf", 5], ["armorAdj", 3]] } }),
        doorward: U("Iron Doorward", 2, 3, 7, "Guard. Unbreakable. Deploy: gain 5 Armor."),
      },
    },
    ts_cast_standard: {
      base: { atk: 2, hp: 6, entry: null, text: "Your other units have +1 Attack and enter the field with 2 Armor.", tsx: { aura: { n: 1 }, enterArmor: 2 } },
      paths: {
        banner: U("Castellan's Banner", 3, 2, 7, "Your other units have +1 Attack and enter the field with 3 Armor. Unbreakable.", { tsx: { aura: { n: 1 }, enterArmor: 3, unbreak: 2 } }),
        rallying: U("Rallying Standard", 2, 1, 5, "Your other units have +1 Attack and enter the field with 2 Armor."),
      },
    },
    ts_cast_halberd: {
      base: { atk: 5, hp: 5, text: "Charge. Reap: when it kills a unit it may attack again (once per turn) and gains +1/+1.", tsx: { reap: true, reapGrow: 1 } },
      paths: {
        gate: U("Gate Halberdier", 3, 5, 7, "Guard. Reap: when it kills a unit it may attack again (once per turn) and gains +1/+1.", { entry: null, guard: true }),
        captain: U("Halberd Captain", 3, 6, 5, "Charge. Reap. Deploy: adjacent allies gain +1 Attack.", { rw: { deploy: [["atkAdj", 1]] } }),
      },
    },
    ts_cast_hold: {
      base: T("Give your units +1 Attack and 3 Armor this battle. Draw a card.", 2, [["growAllies", 1], ["armorAllies", 3], ["draw", 1]]),
      paths: {
        line: S("Hold the Line", 2, "Give your units +2 Attack and 3 Armor this battle. Draw a card.", [["growAllies", 2], ["armorAllies", 3], ["draw", 1]]),
        bar: S("Bar the Gate", 1, "Give your units 4 Armor and heal your captain for 5. Draw a card.", [["armorAllies", 4], ["healCaptain", 5], ["draw", 1]]),
      },
    },
    // ── Act I · the Black-Maw Matriarch: Hunt, Devour, the pack
    ts_maw_stalker: {
      base: { text: "Hunt. Devour (3). Gains +1 Attack for each other allied Wolf.", tsx: { hunt: true, devour: 3 } },
      paths: {
        pack: U("Stalker of the Pack", 3, 4, 5, "Hunt. Devour (3). Gains +1 Attack for each other allied Wolf. Your other Wolves have +1 Attack.", { tsx: { hunt: true, devour: 3, aura: { n: 1, f: "wolf" } } }),
        alpha: U("Black-Maw Alpha", 4, 5, 6, "Charge. Hunt. Devour (4). Gains +1 Attack for each other allied Wolf.", { entry: "ready", tsx: { hunt: true, devour: 4 } }),
      },
    },
    ts_maw_cub: {
      base: { text: "Death: draw a card and summon two Pups.", tsx: { pups: 2 } },
      paths: {
        yearling: U("Moonfang Yearling", 1, 2, 3, "Grows +1/+1 at the start of your turn. Death: draw a card and summon two Pups.", { rw: { turn: [["growSelf"]] } }),
        runt: U("Moonfang Runt", 0, 1, 2, "Death: draw a card and summon two Pups."),
      },
    },
    ts_maw_hunter: {
      base: { text: "Charge. Deals +3 damage to wounded enemy units. Reap: when it kills a unit it may attack again (once per turn).", rw: { vsWounded: 3 }, tsx: { reap: true } },
      paths: {
        tracker: U("Bloodtrail Tracker", 3, 5, 3, "Charge. Hunt. Deals +3 damage to wounded enemy units. Reap.", { rw: { vsWounded: 3 }, tsx: { reap: true, hunt: true } }),
        ravager: U("Bloodtrail Ravager", 3, 6, 4, "Charge. Devour (3). Reap: when it kills a unit it may attack again (once per turn).", { rw: { vsWounded: 0 }, tsx: { reap: true, devour: 3 } }),
      },
    },
    ts_maw_howl: {
      base: T("Give your units +1 Attack this battle. Your Beasts gain +1 more and can attack now.", 2, [["growAllies", 1], ["growAllies", 1, { f: "beast" }], ["readyAllies", "beast"]]),
      paths: {
        moon: S("Moon Howl", 2, "Give your Beasts +2 Attack and +2 Health this battle. They can attack now.", [["growAllies", 2, { f: "beast", h: 2 }], ["readyAllies", "beast"]]),
        hunting: S("Hunting Howl", 1, "Give your units +2 Attack this turn. Your Beasts can attack now.", [["tempAllies", 2], ["readyAllies", "beast"]]),
      },
    },
    // ── Act I · the Ashen Abbess: followers, ash, what the dead give back
    ts_abb_devotee: {
      base: { text: "Death: draw a card and deal 2 damage to all enemy units.", rw: { death: [["hitFoes", 2]] } },
      paths: {
        zealot: U("Ashbound Zealot", 2, 3, 4, "Death: draw a card and deal 2 damage to all enemy units."),
        penitent: U("Ashbound Penitent", 2, 2, 3, "Death: draw a card, deal 2 damage to all enemy units and heal your captain for 3.", { rw: { death: [["hitFoes", 2], ["healCaptain", 3]] } }),
      },
    },
    ts_abb_censer: {
      base: { text: "Deploy: summon two Plague Followers. Your Followers have +2 Attack.", tsx: { aura: { n: 2, f: "follower" } } },
      paths: {
        thurible: U("Thurible Bearer", 3, 2, 7, "Deploy: summon two Plague Followers. Your Followers have +2 Attack. At the start of your turn, heal your captain for 2.", { rw: { turn: [["healCaptain", 2]] } }),
        priest: U("Censer Priest", 3, 3, 6, "Deploy: summon two Plague Followers. Your Followers have +1 Attack. At the start of your turn, summon a Plague Follower.", { tsx: { aura: { n: 1, f: "follower" }, turnFollower: true } }),
      },
    },
    ts_abb_martyr: {
      base: { text: "Death: gain 2 energy and deal 2 damage to every enemy, including their captain.", rw: { death: [["energy", 1], ["hitAll", 2]] } },
      paths: {
        saint: U("Cinder Saint", 3, 3, 5, "Death: gain 2 energy and deal 3 damage to every enemy, including their captain.", { rw: { death: [["energy", 1], ["hitAll", 3]] } }),
        kindled: U("Kindled Martyr", 2, 3, 4, "Death: gain 2 energy and deal 2 damage to every enemy, including their captain."),
      },
    },
    ts_abb_offering: {
      base: T("Deal 6 damage to an enemy. If it dies, draw 2 cards.", 2, [["hitTarget", 6], ["custom", "ifKilledDraw", 2]], { target: "enemy", damaging: true }),
      paths: {
        searing: S("Searing Offering", 2, "Deal 8 damage to an enemy. If it dies, draw 2 cards.", [["hitTarget", 8], ["custom", "ifKilledDraw", 2]], { target: "enemy", damaging: true }),
        tithe: S("Ash Tithe", 2, "Deal 6 damage to an enemy. Heal your captain for the damage dealt.", [["hitTarget", 6], ["healDealt"]], { target: "enemy", damaging: true }),
      },
    },
    // ── Act II · the Oath Collector: debts paid in cards, health and gold
    ts_col_scribe: {
      base: { text: "Deploy: draw a card. Death or sacrifice: draw 2 cards and gain 1 energy.", rw: { deploy: [["draw", 1]], death: [["draw", 2], ["energy", 1]] } },
      paths: {
        keeper: U("Ledger Keeper", 2, 2, 6, "Deploy: draw a card. Death or sacrifice: draw 2 cards and gain 1 energy."),
        auditor: U("Debt Auditor", 1, 1, 4, "Deploy: draw a card. Death or sacrifice: draw 2 cards and gain 1 energy."),
      },
    },
    ts_col_enforcer: {
      base: { text: "Guard. Deploy: gain 4 Armor. Whenever an enemy unit dies, your captain heals 2.", rw: { deploy: [["armorSelf", 4]] }, tsx: { foeDeathHeal: 2 } },
      paths: {
        warden: U("Debt Warden", 3, 4, 7, "Guard. Unbreakable. Deploy: gain 4 Armor. Whenever an enemy unit dies, your captain heals 2.", { tsx: { foeDeathHeal: 2, unbreak: 2 } }),
        bailiff: U("Bailiff", 3, 5, 5, "Guard. Deploy: gain 4 Armor. Whenever an enemy unit dies, your captain heals 2 and you gain 3 gold.", { tsx: { foeDeathHeal: 2, foeDeathGold: 3 } }),
      },
    },
    ts_col_hound: {
      base: { hp: 4, text: "Charge. Hunt. When it kills a unit, your captain heals 3.", tsx: { hunt: true, killHeal: 3 } },
      paths: {
        blood: U("Bloodhound", 2, 3, 4, "Charge. Hunt. Deals +2 damage to wounded enemy units. When it kills a unit, your captain heals 3.", { rw: { vsWounded: 2 } }),
        collar: U("Collared Hound", 2, 4, 5, "Charge. Hunt. When it kills a unit, your captain heals 3."),
      },
    },
    ts_col_call: {
      base: T("Deal 6 damage to an enemy. Heal your captain for the damage dealt. If it dies, gain 1 energy.", 2, [["hitTarget", 6], ["healDealt"], ["custom", "ifKilledEnergy", 1]], { target: "enemy", damaging: true }),
      paths: {
        foreclose: S("Foreclose", 3, "Deal 9 damage to an enemy. Heal your captain for the damage dealt. If it dies, gain 2 energy.", [["hitTarget", 9], ["healDealt"], ["custom", "ifKilledEnergy", 2]], { target: "enemy", damaging: true }),
        interest: S("Collect the Interest", 1, "Deal 4 damage to an enemy. Heal your captain for the damage dealt. Draw a card.", [["hitTarget", 4], ["healDealt"], ["draw", 1]], { target: "enemy", damaging: true }),
      },
    },
    // ── Act II · the Ash Marshal: the charge, twice
    ts_mar_bearer: {
      base: { text: "Your other units have +1 Attack. Units deployed next to it can attack at once.", rw: {}, tsx: { aura: { n: 1 }, adjCharge: true } },
      paths: {
        reclaimed: U("Reclaimed Standard", 3, 1, 7, "Your other units have +1 Attack. Units deployed next to it can attack at once and gain 2 Armor.", { tsx: { aura: { n: 1 }, adjCharge: true, adjArmor: 2 } }),
        ragged: U("Ragged Bannerman", 2, 1, 5, "Your other units have +1 Attack. Units deployed next to it can attack at once."),
      },
    },
    ts_mar_lancer: {
      base: { text: "Charge. Last Charge: attacks twice each turn.", tsx: { twice: true } },
      paths: {
        outrider: U("Ashen Outrider", 3, 5, 3, "Charge. Last Charge: attacks twice each turn."),
        captain: U("Lance Captain", 3, 4, 4, "Charge. Last Charge: attacks twice each turn. Deploy: adjacent allies gain +1 Attack.", { rw: { deploy: [["atkAdj", 1]] } }),
      },
    },
    ts_mar_marksman: {
      base: { text: "Deploy and at the start of your turn: deal 1 damage to all enemy units.", rw: { deploy: [["hitFoes", 1]], turn: [["hitFoes", 1]] } },
      paths: {
        volley: U("Volley Marksman", 2, 3, 4, "Deploy and at the start of your turn: deal 1 damage to all enemy units."),
        sharpshooter: U("Oathless Sharpshooter", 3, 3, 3, "Deploy: deal 2 damage to all enemy units. At the start of your turn: deal 1 damage to all enemy units.", { rw: { deploy: [["hitFoes", 2]], turn: [["hitFoes", 1]] } }),
      },
    },
    ts_mar_raise: {
      base: T("Give your units +1 Attack and 2 Armor this battle. They can attack now.", 2, [["growAllies", 1], ["armorAllies", 2], ["readyAllies"]]),
      paths: {
        rises: S("The Standard Rises", 2, "Give your units +1 Attack and 3 Armor this battle. They can attack now.", [["growAllies", 1], ["armorAllies", 3], ["readyAllies"]]),
        rally: S("Rally to the Rag", 1, "Give your units +1 Attack this battle. They can attack now.", [["growAllies", 1], ["readyAllies"]]),
      },
    },
    // ── Act II · the Pitchmaster: fire on everything, the captain included
    ts_pit_sapper: {
      base: { text: "Deploy: deal 3 damage to the enemy captain. Death: deal 2 damage to all enemy units.", rw: { deploy: [["hitCommander", 3]], death: [["hitFoes", 2]] } },
      paths: {
        mine: U("Mine Sapper", 2, 2, 3, "Deploy: deal 5 damage to the enemy captain. Death: deal 2 damage to all enemy units.", { rw: { deploy: [["hitCommander", 5]] } }),
        trench: U("Trench Sapper", 2, 2, 5, "Deploy: deal 3 damage to the enemy captain. Death: deal 3 damage to every enemy, including their captain.", { rw: { death: [["hitAll", 3]] } }),
      },
    },
    ts_pit_arbalist: {
      base: { text: "Deploy and at the start of your turn: deal 1 damage to every enemy, including their captain.", rw: { deploy: [["hitAll", 1]], turn: [["hitAll", 1]] } },
      paths: {
        heavy: U("Heavy Arbalist", 3, 3, 6, "Deploy and at the start of your turn: deal 1 damage to every enemy, including their captain."),
        rampart: U("Rampart Arbalist", 3, 3, 4, "At the start of your turn: deal 2 damage to every enemy, including their captain.", { rw: { turn: [["hitAll", 2]] } }),
      },
    },
    ts_pit_mantlet: {
      base: { text: "Guard. Deploy: adjacent allies gain 3 Armor. At the start of your turn, it and adjacent allies gain 1 Armor.", rw: { deploy: [["armorAdj", 3]] }, tsx: { turnArmor: 1 } },
      paths: {
        iron: U("Iron Mantlet", 2, 1, 8, "Guard. Deploy: adjacent allies gain 3 Armor. At the start of your turn, it and adjacent allies gain 2 Armor.", { tsx: { turnArmor: 2 } }),
        rolling: U("Rolling Mantlet", 2, 3, 6, "Guard. Deploy: it and adjacent allies gain 3 Armor. At the start of your turn, it and adjacent allies gain 1 Armor.", { rw: { deploy: [["armorAdj", 3], ["armorSelf", 3]] } }),
      },
    },
    ts_pit_barrage: {
      base: T("Deal 3 damage to every enemy, including their captain.", 2, [["hitAll", 3]], { damaging: true }),
      paths: {
        burning: S("Burning Barrage", 3, "Deal 4 damage to every enemy, including their captain.", [["hitAll", 4]], { damaging: true }),
        volley: S("Pitch Volley", 1, "Deal 2 damage to every enemy, including their captain. Draw a card.", [["hitAll", 2], ["draw", 1]], { damaging: true }),
      },
    },
    // ── Act III · the Saint Beneath the Bells: the bells, the hymn, penance
    ts_sai_ringer: {
      base: { text: "At the start of your turn: deal 1 damage to all enemy units, and a Hymn silences the strongest one (it cannot attack next turn).", tsx: { hymnStrong: true } },
      paths: {
        great: U("Great-Bell Ringer", 3, 2, 6, "At the start of your turn: deal 1 damage to all enemy units, and a Hymn silences the strongest one."),
        toll: U("Toll-Keeper", 3, 2, 4, "At the start of your turn: deal 1 damage to every enemy, including their captain, and a Hymn silences the strongest enemy unit.", { rw: { turn: [["hitAll", 1]] } }),
      },
    },
    ts_sai_choir: {
      base: { text: "At the start of your turn, heal your captain for 2 and your units for 1.", rw: { turn: [["healCaptain", 2], ["healAllies", 1]] } },
      paths: {
        cantor: U("Ash Cantor", 2, 1, 5, "At the start of your turn, heal your captain for 3 and your units for 2.", { rw: { turn: [["healCaptain", 3], ["healAllies", 2]] } }),
        embers: U("Choir of Embers", 1, 1, 3, "At the start of your turn, heal your captain for 2 and your units for 1."),
      },
    },
    ts_sai_penitent: {
      base: { text: "Guard. Unbreakable. Penance: at the start of your turn it loses 1 Health and your other units gain +1 Attack this turn.", tsx: { unbreak: 3, penance: true } },
      paths: {
        martyr: U("Bellbound Martyr", 3, 3, 8, "Guard. Unbreakable. Penance. Death: heal your captain for 5.", { rw: { death: [["healCaptain", 5]] } }),
        chained: U("Chained Penitent", 3, 5, 7, "Guard. Unbreakable. Penance: at the start of your turn it loses 1 Health and your other units gain +1 Attack this turn."),
      },
    },
    ts_sai_toll: {
      base: T("All enemy units lose 2 Attack. Deal 2 damage to every enemy, including their captain.", 2, [["weakenFoes", 2], ["hitAll", 2]], { damaging: true }),
      paths: {
        final: S("The Final Toll", 3, "All enemy units lose 2 Attack. Deal 3 damage to every enemy, including their captain.", [["weakenFoes", 2], ["hitAll", 3]], { damaging: true }),
        silent: S("The Silent Toll", 1, "All enemy units lose 2 Attack. Draw a card.", [["weakenFoes", 2], ["draw", 1]]),
      },
    },
    // ── Act III · the Reliquary Warden: bone ward, relics
    ts_rel_acolyte: {
      base: { text: "Death or sacrifice: draw a card and your units gain 2 Armor.", rw: { death: [["draw", 1], ["armorAllies", 2]] } },
      paths: {
        reliquarist: U("Bone Reliquarist", 1, 1, 4, "Death or sacrifice: draw a card and your units gain 2 Armor."),
        ossuary: U("Ossuary Acolyte", 1, 2, 3, "Death or sacrifice: draw 2 cards and your units gain 2 Armor.", { rw: { death: [["draw", 2], ["armorAllies", 2]] } }),
      },
    },
    ts_rel_guard: {
      base: { text: "Guard. Bone Ward: takes 1 less damage from every hit. Deploy: gain 4 Armor.", rw: { deploy: [["armorSelf", 4]] }, tsx: { ward: 1 } },
      paths: {
        ossuary: U("Ossuary Guard", 3, 2, 8, "Guard. Bone Ward (2): takes 2 less damage from every hit. Deploy: gain 4 Armor.", { tsx: { ward: 2 } }),
        shield: U("Relic Shield", 3, 3, 7, "Guard. Bone Ward. Deploy: it gains 4 Armor and adjacent allies gain 2 Armor.", { rw: { deploy: [["armorSelf", 4], ["armorAdj", 2]] } }),
      },
    },
    ts_rel_knight: {
      base: { text: "Deals +3 damage to wounded enemy units. Reap: when it kills a unit it may attack again (once per turn) and gains +1/+1.", rw: { vsWounded: 3 }, tsx: { reap: true, reapGrow: 1 } },
      paths: {
        champion: U("Hollow Champion", 4, 6, 7, "Bone Ward. Deals +3 damage to wounded enemy units. Reap: it may attack again (once per turn) and gains +1/+1.", { tsx: { reap: true, reapGrow: 1, ward: 1 } }),
        reaper: U("Hollow Reaper", 4, 5, 6, "Charge. Deals +3 damage to wounded enemy units. Reap: it may attack again (once per turn) and gains +1/+1.", { entry: "ready" }),
      },
    },
    ts_rel_claim: {
      base: T("Give an ally +3 Attack, +3 Health and 2 Armor.", 1, [["growTarget", 3, 3], ["armorTarget", 2]], { target: "ally" }),
      paths: {
        saint: S("The Saint's Relic", 1, "Give an ally +4 Attack and +4 Health.", [["growTarget", 4, 4]], { target: "ally" }),
        armour: S("Reliquary Armour", 1, "Give an ally +2 Attack, 4 Armor and Bone Ward (it takes 1 less damage from every hit).", [["growTarget", 2], ["armorTarget", 4], ["custom", "wardTarget", 1]], { target: "ally" }),
      },
    },
    // ── Act III · the Silent Abbot: silence
    ts_abt_brother: {
      base: { text: "While it stands, enemy units have −1 Attack. Deploy: all enemy units lose 1 Attack.", tsx: { foeAtk: 1 } },
      paths: {
        elder: U("Silent Elder", 2, 2, 7, "While it stands, enemy units have −1 Attack. Deploy: all enemy units lose 1 Attack."),
        hush: U("Hush-Brother", 3, 2, 5, "While it stands, enemy units have −2 Attack. Deploy: all enemy units lose 1 Attack.", { tsx: { foeAtk: 2 } }),
      },
    },
    ts_abt_vowkeeper: {
      base: { text: "Guard. Unbreakable. At the start of your turn, it and adjacent allies gain 2 Armor.", tsx: { unbreak: 3, turnArmor: 2 } },
      paths: {
        sworn: U("Sworn Vowkeeper", 3, 3, 8, "Guard. Unbreakable. At the start of your turn, it and adjacent allies gain 2 Armor."),
        breaker: U("Vow-Breaker", 3, 5, 6, "Guard. Unbreakable. At the start of your turn, it and adjacent allies gain 1 Armor.", { tsx: { unbreak: 3, turnArmor: 1 } }),
      },
    },
    ts_abt_herald: {
      base: { text: "Death or sacrifice: all enemy units lose 2 Attack.", rw: { death: [["weakenFoes", 2]] } },
      paths: {
        crier: U("Tongueless Crier", 1, 2, 3, "Death or sacrifice: all enemy units lose 2 Attack and you draw a card.", { rw: { death: [["weakenFoes", 2], ["draw", 1]] } }),
        silent: U("Silent Herald", 2, 3, 3, "Death or sacrifice: all enemy units lose 3 Attack.", { rw: { death: [["weakenFoes", 3]] } }),
      },
    },
    ts_abt_vow: {
      base: T("An enemy unit loses 3 Attack, and a Hymn silences it (it cannot attack next turn). Draw a card.", 1, [["weakenTarget", 3], ["custom", "hymnTarget"], ["draw", 1]], { target: "foeUnit" }),
      paths: {
        eternal: S("Eternal Vow", 1, "An enemy unit loses 5 Attack, and a Hymn silences it. Draw a card.", [["weakenTarget", 5], ["custom", "hymnTarget"], ["draw", 1]], { target: "foeUnit" }),
        stillness: S("Vow of Stillness", 0, "An enemy unit loses 2 Attack, and a Hymn silences it.", [["weakenTarget", 2], ["custom", "hymnTarget"]], { target: "foeUnit" }),
      },
    },
  };
  custom.wardTarget = (ctx) => {
    if (ctx.target && ctx.target !== "commander") ctx.target.tsxWard = (ctx.target.tsxWard || 0) + 1;
  };
  // a ward from Reliquary Armour lives on the unit, not the card
  const priorDmg2 = tsDamageUnit;
  tsDamageUnit = function (u, n) {
    if (B && n > 0 && mine(u) && u.tsxWard) n = Math.max(0, n - u.tsxWard);
    return priorDmg2.call(this, u, n);
  };
  window.tsDamageUnit = tsDamageUnit;

  /* ── 4. apply: base cards, paths, hooks ────────────────────────────── */
  const DROP_OLD = ["damage", "rally"]; // old spell effects replaced by rwSpell
  // the Torn Standard-Bearer's +1 is now an aura, not a deploy buff (its enemy side, enemyAura, stays)
  if (C.ts_mar_bearer?.rw) delete C.ts_mar_bearer.rw.deploy;
  for (const [id, d] of Object.entries(DEF)) {
    const c = C[id];
    if (!c) continue;
    if (c.type === "unit") OLD[id] = { atk: c.atk, hp: c.hp, text: c.text };
    const { cost, ...rest } = d.base;
    if (c.type === "unit") {
      // a unit's rw hooks add to what it had; its new text says what it does
      Object.assign(c, { ...rest, rw: { ...(c.rw || {}), ...(rest.rw || {}) } });
    } else {
      if (DROP_OLD.includes(c.effect) || rest.effect) Object.assign(c, rest);
      if (cost != null) c.cost = cost;
    }
    if (cost != null && c.type === "unit") c.cost = cost;
    FX[id] = { ...(FX[id] || {}), ...GENERIC };
    for (const [key, p] of Object.entries(d.paths)) {
      if (c.type === "unit") p.rw = { ...(c.rw || {}), ...(p.rw || {}) };
      p.art = CARD_ART[id] || EMBEDDED_ASSETS[c.img];
      p.lore = CARD_LORE[id] || "";
      (cardUpgradePaths[id] ??= {})[key] = p;
      const tk = "trained:" + id + ":" + key;
      delete C[tk]; // registered from 09's older paths; register again from the new card
      const t = C[registerTrainedCard(id, key)];
      if (t) Object.assign(t, { rarity: c.rarity, rare: c.rare, uncommon: c.uncommon });
      FX[tk] = { ...(FX[tk] || {}), ...GENERIC };
    }
    // paths that don't mention Guard or Charge in their text lose the base card's
    for (const key of Object.keys(d.paths)) {
      const t = C["trained:" + id + ":" + key];
      if (!t || t.type !== "unit") continue;
      if (!/\bGuard\b/.test(t.text)) t.guard = false;
      if (!/\bCharge\b/.test(t.text) && t.entry === "ready") t.entry = null;
    }
  }
  window.TS_BOSS_CARDS_V2 = { DEF, OLD };
})();
/* ── end ts-boss-cards-v2 ── */

/* ── ts-faction-card-paths: trained paths for the company cards found on the road ──
   Each company has two faction cards (02's factionByCompany). Murrow's Wings had
   paths (07); the Plague, the Forsaken and the Beastmasters' six had none. */
(function () {
  if (typeof cardUpgradePaths === "undefined") return;
  const U = (name, cost, atk, hp, text, more = {}) => ({ name, cost, atk, hp, text, ...more });
  const S = (name, cost, text, ops, more = {}) => ({ name, cost, text, effect: "rwSpell", target: "none", rw: { ops }, ...more });
  const PATHS = {
    // The Scarlet Plague
    ts_cinder_witness: {
      ashen: U("Ashen Witness", 2, 3, 4, "Death or sacrifice: draw a card."),
      confessor: U("Cinder Confessor", 2, 2, 3, "Death or sacrifice: draw a card and deal 2 damage to all enemy units.", { rw: { death: [["hitFoes", 2]] } }),
    },
    ts_blood_ledger: {
      red: S("The Red Ledger", 1, "Lose 2 health; draw 2 cards and gain 1 energy.", [["loseHp", 2], ["draw", 2], ["energy", 1]]),
      debts: S("Ledger of Debts", 0, "Lose 3 health; draw 2 cards.", [["loseHp", 3], ["draw", 2]]),
    },
    // The Forsaken
    ts_iron_remnant: {
      veteran: U("Iron Veteran", 3, 3, 8, "Guard. Deploy: gain 3 Armor.", { rw: { deploy: [["armorSelf", 3]] } }),
      captain: U("Remnant Captain", 3, 4, 7, "Guard. Deploy: adjacent allies gain 2 Armor.", { rw: { deploy: [["armorAdj", 2]] } }),
    },
    ts_final_resolve: {
      blood: S("Blood Oath", 1, "Give an ally +2 Attack and +2 Health for this battle.", [["growTarget", 2, 2]], { target: "ally" }),
      iron: S("Sworn on Iron", 1, "Give an ally +2 Attack and 3 Armor.", [["growTarget", 2], ["armorTarget", 3]], { target: "ally" }),
    },
    // The Beastmasters
    ts_moon_hound: {
      alpha: U("Moon-Scarred Alpha", 2, 3, 5, "Hunt: ignores Guard and attacks the weakest enemy unit. Gains +1 Attack for each other deployed Wolf.", { hunt: true }),
      silver: U("Silver-Scarred Hound", 2, 4, 4, "Charge. Gains +1 Attack for each other deployed Wolf.", { entry: "ready" }),
    },
    ts_wild_covenant: {
      deep: S("Deep Covenant", 1, "Give a beast +2 Attack and +3 Health. Requires a living handler.", [["growTarget", 2, 3]], { target: "beast", needs: "handler" }),
      open: S("Open Covenant", 1, "Give a beast +1 Attack and +3 Health. No handler needed.", [["growTarget", 1, 3]], { target: "beast" }),
    },
  };
  for (const [base, paths] of Object.entries(PATHS)) {
    const b = C[base];
    if (!b) continue;
    for (const [key, p] of Object.entries(paths)) {
      if (b.type === "unit") p.rw = { ...(b.rw || {}), ...(p.rw || {}) };
      p.art = CARD_ART[base] || EMBEDDED_ASSETS[b.img];
      p.lore = CARD_LORE[base] || "";
      (cardUpgradePaths[base] ??= {})[key] = p;
      const t = C[registerTrainedCard(base, key)];
      if (t) Object.assign(t, { rarity: b.rarity, rare: b.rare, uncommon: b.uncommon });
    }
  }
})();
/* ── end ts-faction-card-paths ── */


/* ════════════════════════════════════════════════════════════════════
   ts-boss-card-upgrade-art — own art for the 72 boss-card upgrades and the
   12 company-card upgrades (made with ChatGPT, 2026-12-12). Must come after
   ts-boss-cards-v2 and ts-faction-card-paths, which create these paths.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const ART = {
    "ts_cast_bulwark:gatehouse": "assets/bed588502435.webp",
    "ts_cast_bulwark:doorward": "assets/3865737c7615.webp",
    "ts_cast_standard:banner": "assets/9b22d29e8833.webp",
    "ts_cast_standard:rallying": "assets/3411f6313a75.webp",
    "ts_cast_halberd:gate": "assets/c671b4fa06c9.webp",
    "ts_cast_halberd:captain": "assets/201f6349ab47.webp",
    "ts_cast_hold:line": "assets/5c64153581bf.webp",
    "ts_cast_hold:bar": "assets/47b5afc8d909.webp",
    "ts_maw_stalker:pack": "assets/9b866e32a3cc.webp",
    "ts_maw_stalker:alpha": "assets/bcdb9904c657.webp",
    "ts_maw_cub:yearling": "assets/24d340fd4774.webp",
    "ts_maw_cub:runt": "assets/e88809c209fd.webp",
    "ts_maw_hunter:tracker": "assets/e35625dcc09b.webp",
    "ts_maw_hunter:ravager": "assets/cb11c692490d.webp",
    "ts_abb_devotee:zealot": "assets/22be6c1f5914.webp",
    "ts_abb_devotee:penitent": "assets/96958194fb56.webp",
    "ts_abb_censer:thurible": "assets/7d39739d3983.webp",
    "ts_abb_censer:priest": "assets/441af7f066ee.webp",
    "ts_abb_martyr:saint": "assets/a554ea06e156.webp",
    "ts_abb_martyr:kindled": "assets/02be288e064c.webp",
    "ts_abb_offering:searing": "assets/028c855f1ca0.webp",
    "ts_abb_offering:tithe": "assets/1be50dfbb06e.webp",
    "ts_col_scribe:keeper": "assets/95d0481137ec.webp",
    "ts_col_scribe:auditor": "assets/cc741c4d3a1a.webp",
    "ts_col_enforcer:warden": "assets/f114f109b36d.webp",
    "ts_col_enforcer:bailiff": "assets/abb80aa1f21b.webp",
    "ts_col_hound:blood": "assets/18237e36e83a.webp",
    "ts_col_hound:collar": "assets/e7d437ec4133.webp",
    "ts_col_call:foreclose": "assets/af605875bd72.webp",
    "ts_col_call:interest": "assets/5f597d74f6d0.webp",
    "ts_mar_bearer:reclaimed": "assets/5fd0ed31ecd6.webp",
    "ts_mar_bearer:ragged": "assets/89bf32545e53.webp",
    "ts_mar_lancer:outrider": "assets/3850457eb778.webp",
    "ts_mar_lancer:captain": "assets/707394761bbe.webp",
    "ts_mar_marksman:volley": "assets/4bb83b1a53e8.webp",
    "ts_mar_marksman:sharpshooter": "assets/6fc3cf519f92.webp",
    "ts_mar_raise:rises": "assets/e7f252f702cc.webp",
    "ts_mar_raise:rally": "assets/f805be093f97.webp",
    "ts_sai_choir:cantor": "assets/6147a229c0e3.webp",
    "ts_sai_choir:embers": "assets/1850d97d260d.webp",
    "ts_rel_claim:saint": "assets/0f2db356b68f.webp",
    "ts_rel_claim:armour": "assets/4bd179008c65.webp",
    "ts_abt_brother:elder": "assets/e1d0ffdf2c38.webp",
    "ts_abt_brother:hush": "assets/98fe5c585375.webp",
    "ts_abt_vowkeeper:sworn": "assets/ff8187efb0f1.webp",
    "ts_abt_vowkeeper:breaker": "assets/0e038513cca6.webp",
    "ts_abt_herald:crier": "assets/3fb3be99bf1d.webp",
    "ts_abt_herald:silent": "assets/55b3146b16a9.webp",
    "ts_abt_vow:eternal": "assets/63789d937552.webp",
    "ts_abt_vow:stillness": "assets/3f03cfa26386.webp",
    "ts_cinder_witness:ashen": "assets/a91f50d89283.webp",
    "ts_cinder_witness:confessor": "assets/b5d900d68dde.webp",
    "ts_blood_ledger:red": "assets/eac7b2aca49f.webp",
    "ts_blood_ledger:debts": "assets/f980f840fa8f.webp",
    "ts_iron_remnant:veteran": "assets/7f6e2b645fc0.webp",
    "ts_iron_remnant:captain": "assets/07e69525285b.webp",
    "ts_final_resolve:blood": "assets/c8830741beba.webp",
    "ts_final_resolve:iron": "assets/8f6e823774a8.webp",
    "ts_wild_covenant:deep": "assets/df86531653e1.webp",
    "ts_wild_covenant:open": "assets/151bcce15fbe.webp",
    "ts_pit_sapper:mine": "assets/b82cca181724.webp",
    "ts_pit_sapper:trench": "assets/6e4c5376b9ae.webp",
    "ts_maw_howl:moon": "assets/22555bfddde6.webp",
    "ts_maw_howl:hunting": "assets/8d4c364d2224.webp",
    "ts_pit_arbalist:heavy": "assets/4d3e2d37a4d8.webp",
    "ts_pit_arbalist:rampart": "assets/47dedac92655.webp",
    "ts_pit_mantlet:iron": "assets/8d79bf5e3a09.webp",
    "ts_pit_mantlet:rolling": "assets/b58ac88cdaa7.webp",
    "ts_pit_barrage:burning": "assets/d3fdd31f688f.webp",
    "ts_pit_barrage:volley": "assets/c00edf08128f.webp",
    "ts_sai_ringer:great": "assets/55cfecc29880.webp",
    "ts_sai_ringer:toll": "assets/941e0c7ff850.webp",
    "ts_sai_penitent:martyr": "assets/d5448981ab31.webp",
    "ts_sai_penitent:chained": "assets/6284c42487dc.webp",
    "ts_sai_toll:final": "assets/c26b509720a9.webp",
    "ts_sai_toll:silent": "assets/1744d080b5cf.webp",
    "ts_rel_acolyte:reliquarist": "assets/632ad52d71f8.webp",
    "ts_rel_acolyte:ossuary": "assets/925f9c4d91f7.webp",
    "ts_rel_guard:ossuary": "assets/3b6edcde6d61.webp",
    "ts_rel_guard:shield": "assets/0cc4f130db51.webp",
    "ts_rel_knight:champion": "assets/2d686bf1cfe5.webp",
    "ts_rel_knight:reaper": "assets/70632f3201e3.webp",
    "ts_moon_hound:alpha": "assets/7c3f1d4b9408.webp",
    "ts_moon_hound:silver": "assets/6114b10acc46.webp"
  };
  for (const [k, src] of Object.entries(ART)) {
    const [base, key] = k.split(":");
    const p = cardUpgradePaths[base]?.[key];
    if (!p) continue;
    p.art = src;
    CARD_ART["trained:" + base + ":" + key] = src;
  }
})();
/* ── end ts-boss-card-upgrade-art ── */


/* ════════════════════════════════════════════════════════════════════
   ts-elite-decks-v3 — every elite fights with a deck that fits who they are
   (2026-12-12). Three waves of enemy and company cards per elite; the paced
   plan in 06 (ts-elite-route-and-deck-correction-v2) still decides when each
   wave arrives. The elite's own card joins the fight once, on the fifth enemy
   turn. Replaces the four generic company templates from ts-elite-company-decks-v1.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const roster = window.tsEliteRoster;
  if (!Array.isArray(roster)) return;
  const DECKS = {
    garran: { waves: [["tollguard", "cutpurse"], ["guard", "slinger"], ["ts_forsaken_oathguard", "tollguard"]], rule: "Garran's tollmen hold the road: Guards and Tolls. Garran joins the line on the fifth turn." },
    maela: { waves: [["road_trapper", "cutpurse"], ["poacher", "knife_runner"], ["cutthroat_captain", "marauder"]], rule: "Maela's smugglers snare and run. Maela springs her own trap on the fifth turn." },
    orric: { waves: [["tollguard", "guard"], ["pike", "surgeon"], ["warder", "ts_wing_banner"]], rule: "Orric keeps the gate shut with shields and pikes. He steps into the gateway on the fifth turn." },
    rusk: { waves: [["recruit", "free_recruit"], ["recruit", "cutpurse"], ["ts_cap_3", "marauder"]], rule: "Rusk's unpaid levy comes in numbers. Rusk himself shows up on the fifth turn, still owed." },
    hessa: { waves: [["raven", "slinger"], ["raven", "poacher"], ["falconer", "warhound"]], rule: "Crows and hunters strike your weakest first. Hessa slips in on the fifth turn." },
    bram: { waves: [["knife_runner", "cutpurse"], ["asharcher", "rider"], ["ts_forsaken_blade", "duelist"]], rule: "Deserters fight hard and leave early. Bram rides in on the fifth turn." },
    ysolda: { waves: [["guard", "surgeon"], ["field_medic", "archer"], ["sentinel", "ts_cap_0"]], rule: "Ysolda's supply line patches its wounded. He takes the field on the fifth turn." },
    corven: { waves: [["guard", "archer"], ["sergeant", "tollguard"], ["ts_wing_vanguard", "standard"]], rule: "Corven's road wardens march in good order. Corven takes command on the fifth turn." },
    sereth: { waves: [["follower", "ts_abb_wither_devotee"], ["ts_cap_13", "acolyte"], ["ts_abb_wither_martyr", "ts_plague_revenant"]], rule: "Sereth's faithful burn as they fall. Sereth walks into the smoke on the fifth turn." },
    dorran: { waves: [["guard", "asharcher"], ["shieldwall", "warder"], ["ts_cap_18", "shieldwall"]], rule: "A wall of shields that barely moves. Dorran locks it shut on the fifth turn." },
    kestrel: { waves: [["sapper", "knife_runner"], ["sapper", "asharcher"], ["arbalest", "duelist"]], rule: "Sappers strip your armour and light fuses. Kestrel brings the big charge on the fifth turn." },
    mirelle: { waves: [["bannerman", "recruit"], ["ts_mar_bearer", "veteran"], ["ts_mar_lancer", "ashen_sergeant"]], rule: "They rally to a banner with no flag. Mirelle raises the empty pole on the fifth turn." },
    varric: { waves: [["wolf", "pup"], ["warhound", "wolf"], ["ts_maw_stalker", "ts_beast_alpha"]], rule: "The Red-Maw pack hunts your weakest. Rimefang leads the charge on the fifth turn." },
    tamsin: { waves: [["cutpurse", "ts_col_scribe"], ["ts_col_hound", "cutthroat_captain"], ["ts_col_enforcer", "asharcher"]], rule: "Paid men, collecting on every fallen ally. Tamsin comes to settle the account on the fifth turn." },
    halvek: { waves: [["handler", "warhound"], ["bear", "raven"], ["ts_cap_31", "wolf"]], rule: "Handlers and their beasts. Grond himself wakes on the fifth turn." },
    edris: { waves: [["pike", "archer"], ["ashpike", "pike"], ["ts_cast_halberd", "ashpike"]], rule: "Pikes at the pass: every flank bites back. Edris holds the centre from the fifth turn." },
    veska: { waves: [["warhound", "raven"], ["ts_col_hound", "handler"], ["bear", "ts_maw_hunter"]], rule: "Hounds and hunters run you down. Veska comes to collect on the fifth turn." },
    motherwax: { waves: [["wax_martyr", "follower"], ["choir", "wax_martyr"], ["penitent", "ts_sai_penitent"]], rule: "Candle-bearers who burn your captain as they gutter out. Mother Wax lights her own on the fifth turn." },
    othren: { waves: [["flesh_stitcher", "abomination"], ["horror", "flesh_stitcher"], ["horror", "abomination"]], rule: "Stitched horrors, kept whole by their surgeons. Othren comes to work on the fifth turn." },
    sistervale: { waves: [["choir", "hollow_novice"], ["shade", "ts_abt_brother"], ["confessor", "ts_sai_ringer"]], rule: "A silent choir that stills your strongest. Sister Vale begins her hymn on the fifth turn." },
    pale: { waves: [["confessor", "shade"], ["silent_executioner", "ts_abt_herald"], ["silent_executioner", "ts_rel_knight"]], rule: "Confessors weaken, executioners finish. The Pale Confessor takes your confession on the fifth turn." },
    rhett: { waves: [["ts_tok_gravebound", "ts_tok_gravebound"], ["ts_plague_revenant", "reliquary_keeper"], ["abomination", "avenger"]], rule: "The dead here don't stay down. Rhett gets up to join them on the fifth turn." },
    alwen: { waves: [["ts_rel_acolyte", "reliquary_keeper"], ["ts_rel_guard", "shieldwall"], ["ts_rel_knight", "reliquary_keeper"]], rule: "Relic-guards in bone and gold. Alwen opens her reliquary on the fifth turn." },
    penitent: { waves: [["penitent", "hollow_novice"], ["ts_sai_penitent", "wax_martyr"], ["penitent", "ts_abb_wither_martyr"]], rule: "Penitents who bleed to make the others stronger. The Last Penitent kneels on the fifth turn." }
  };
  const KEEP = { warcry: true, procession: true }; // these kinds have their own mechanic rule
  for (const e of roster) {
    const d = DECKS[e.id];
    if (!d) continue;
    const waves = d.waves.map((w) => w.filter((id) => C[id]));
    if (waves.some((w) => !w.length)) continue;
    e.deck = waves;
    e.plan = waves;
    e.tsSig = C[e.card] ? e.card : null;
    e.rule = KEEP[e.kind] ? e.rule + " " + d.rule : d.rule;
  }
  window.tsEliteDecks = DECKS;
  // the elite's own unit arrives once, on the fifth enemy turn
  const SIG_TURN = 4;
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const r = priorBegin.apply(this, arguments);
    if (B && R?.active?.type === "elite" && !B.tsSigPlaced) {
      const e = roster.find((x) => x.id === B.encounter?.champion);
      const plan = B.encounter?.plan;
      if (e?.tsSig && Array.isArray(plan) && plan.length > SIG_TURN) {
        B.encounter.plan = plan.map((w) => w.slice());
        B.encounter.plan[SIG_TURN] = [e.tsSig, ...B.encounter.plan[SIG_TURN]].slice(0, 2);
        B.encounter.rule = e.rule;
        B.tsSigPlaced = true;
      }
    }
    return r;
  };
})();
/* ── end ts-elite-decks-v3 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-elite-traits — elite fights are meant to be harder than road fights
   (2026-12-12). Three parts, all only while R.active.type === "elite":
   1. a front-loaded schedule: two arrivals on most of the first turns, then
      singles (replaces 06's plan(); about the same number of units overall);
   2. the elite's own unit arrives on the fifth enemy turn with +1 Attack,
      +2/+4/+6 Health and 1/2/3 Armor by act;
   3. one trait per elite, shown in the fight's rule line.
   Hooks: window.tsEnemyArrives, window.tsEnemyTurnStart, enemyAttack and the
   unit:died event (all from ts-keywords-for-all / the emitters).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const roster = window.tsEliteRoster;
  const W = window.tsKw;
  if (!Array.isArray(roster) || !W) return;
  const { alive, foesA, grow, armor, pop, log } = W;
  const fc = (u) => C[u?.id] || {};
  const name = (u) => fc(u).name || "a unit";
  const champ = () => (B && R?.active?.type === "elite" && B.encounter?.champion) || null;
  const isGuard = (u) => !!(u && (u.guard || fc(u).guard));
  const isBeast = (u) => !!(fc(u).beast || fc(u).wolf);
  const strongestAlly = () => alive().slice().sort((a, b) => effectiveAttack(b) - effectiveAttack(a) || b.hp - a.hp)[0];
  const weakestAlly = () => alive().slice().sort((a, b) => a.hp - b.hp)[0];
  const healFoe = (u, n) => { if (u && n > 0 && u.hp < u.max) { u.hp = Math.min(u.max, u.hp + n); pop(u, false, "+" + n); } };
  const healCmd = (n) => { if (B) B.enemy = Math.min(B.enemyMax, B.enemy + n); };
  const hurtCaptain = (n, why) => { if (B && n > 0) { B.hp -= n; log(why + ": your captain takes " + n + "."); } };
  const hold = (a, kind) => { if (!a) return; a.tsHold = kind; pop(a, true, kind); log((kind === "Hymn" ? "HYMN: " : "SNARE: ") + name(a) + " cannot attack next turn."); };
  const capArmor = (u, n, cap) => { if (u && (u.armor || 0) < cap) armor(u, Math.min(n, cap - (u.armor || 0))); };
  const nextToFoe = (u) => foesA().some((o) => o !== u && Math.abs(o.slot - u.slot) === 1);

  /* ── 3. the traits ── */
  // arrive(u): a unit of theirs arrives · turn(): start of each enemy turn · atk(f, a): attack bonus
  // died(d): any unit died (d.side "ally" | "foe")
  const T = {
    garran: { name: "Tollbreaker's Road", text: "Enemy Guards arrive with 3 Armor.", arrive: (u) => isGuard(u) && armor(u, 3) },
    maela: { name: "Snare Queen", text: "Every second enemy turn, your strongest unit is Snared.", turn: () => B.turn % 2 === 0 && hold(strongestAlly(), "Snared") },
    orric: { name: "Keeper of Gates", text: "Enemy Guards arrive with +3 Health.", arrive: (u) => isGuard(u) && grow(u, 0, 3) },
    rusk: { name: "Strength in Numbers", text: "Enemy units with 3 Health or less arrive with +1/+1.", arrive: (u) => u.hp <= 3 && grow(u, 1, 1) },
    hessa: { name: "Crowmark", text: "At the start of each enemy turn, the crows peck your weakest unit for 1.", turn: () => { const a = weakestAlly(); if (a) { tsDamageUnit(a, 1); pop(a, true, "Crows −1"); } } },
    bram: { name: "Deserters' Fury", text: "Enemy deserters (Desertion) and knife runners arrive with +2 Attack.", arrive: (u) => (fc(u).tsDesert || u.id === "knife_runner") && grow(u, 2, 0) },
    ysolda: { name: "Quartermaster's Stores", text: "At the start of each enemy turn, wounded enemies heal 1 and the commander heals 2.", turn: () => { foesA().forEach((f) => healFoe(f, 1)); healCmd(2); } },
    corven: { name: "Road Discipline", text: "At the start of each enemy turn, every enemy standing next to another gains 1 Armor (up to 3).", turn: () => foesA().filter(nextToFoe).forEach((f) => capArmor(f, 1, 3)) },
    sereth: { name: "Cinder Rite", text: "Whenever an enemy unit dies, your captain takes 1 damage.", died: (d) => d.side === "foe" && hurtCaptain(1, "CINDER RITE") },
    dorran: { name: "Ashshield", text: "At the start of each enemy turn, enemy Guards gain 1 Armor (up to 3).", turn: () => foesA().filter(isGuard).forEach((f) => capArmor(f, 1, 3)) },
    kestrel: { name: "Short Fuses", text: "Enemy fuses deal 5 damage instead of 4.", arrive: () => (B.tsEFuses || []).forEach((z) => { if (!z.tsKestrel) { z.dmg += 1; z.tsKestrel = true; } }) },
    mirelle: { name: "The Last Banner", text: "While the commander is above half health, enemies deal +1 damage.", atk: (f, a) => (B.enemy > B.enemyMax / 2 ? a + 1 : a) },
    varric: { name: "Red-Maw Pack", text: "Enemy Beasts deal +1 damage for each other enemy Beast (up to +2).", atk: (f, a) => (isBeast(f) ? a + Math.min(2, foesA().filter((o) => o !== f && isBeast(o)).length) : a) },
    tamsin: { name: "Paymaster's Ledger", text: "Each of your units that falls costs you 5 gold.", died: (d) => { if (d.side === "ally" && !d.sacrificed && R) { R.gold = Math.max(0, R.gold - 5); log("LEDGER: −5 gold."); } } },
    halvek: { name: "Scarred Hide", text: "Enemy Beasts arrive with 2 Armor.", arrive: (u) => isBeast(u) && armor(u, 2) },
    edris: { name: "Hold the Pass", text: "At the start of each enemy turn, enemies next to a pike gain 1 Armor (up to 4).", turn: () => { const pikes = foesA().filter((f) => fc(f).tsPikeCard || f.id === "pike"); foesA().forEach((f) => pikes.some((p) => p !== f && Math.abs(p.slot - f.slot) === 1) && capArmor(f, 1, 4)); } },
    veska: { name: "Bell-Hunter", text: "Enemy hunters (Hunt) arrive with +1 Attack.", arrive: (u) => fc(u).tsHunt && grow(u, 1, 0) },
    motherwax: { name: "Candlelight", text: "At the start of each enemy turn, your captain takes 1 damage (2 from the seventh turn).", turn: () => hurtCaptain(B.turn >= 7 ? 2 : 1, "CANDLELIGHT") },
    othren: { name: "Stitchwork", text: "At the start of each enemy turn, every wounded enemy heals 1.", turn: () => foesA().forEach((f) => healFoe(f, 1)) },
    sistervale: { name: "Hollow Hymn", text: "Every second enemy turn, a Hymn silences your strongest unit.", turn: () => B.turn % 2 === 1 && hold(strongestAlly(), "Hymn") },
    pale: { name: "Confession", text: "Each of your units that falls heals the commander for 2.", died: (d) => { if (d.side === "ally") { healCmd(2); log("CONFESSION: the commander heals 2."); } } },
    rhett: { name: "Gravebound", text: "Enemies that Rise come back with 2 Health instead of 1.", turn: () => foesA().forEach((f) => { if (f.tsRisen && !f.tsRhett) { f.tsRhett = true; f.hp = Math.max(f.hp, 2); f.max = Math.max(f.max || 0, 2); } }) },
    alwen: { name: "Reliquary Plate", text: "Enemy units arrive with 2 Armor.", arrive: (u) => armor(u, 2) },
    penitent: { name: "Shared Penance", text: "Enemy Penance counts double.", turn: () => { if (B.tsEPenance) B.tsEPenance *= 2; } },
  };
  window.tsEliteTraits = T;
  for (const e of roster) {
    const t = T[e.id];
    if (t && !e.tsTraitShown) { e.rule = e.rule + " " + t.name + ": " + t.text; e.tsTraitShown = true; }
  }

  /* ── 1. denser waves ── */
  function densePlan(e) {
    const w = (e.deck || []).map((x) => x.filter((id) => C[id]));
    const a = w[0] || [], b = w[1] || a, c = w[2] || b;
    const at = (x, i) => x[i % x.length];
    // front-loaded: about as many units as the old schedule (17 in 12 turns), but two at once early on
    return [
      [at(a, 0), at(a, 1)], [at(a, 0), at(b, 0)], [at(b, 0)], [at(b, 0), at(b, 1)],
      [at(b, 1)], [at(c, 0)], [at(a, 0)], [at(c, 0), at(c, 1)],
      [at(b, 0)], [at(a, 1)], [at(c, 0)], [at(b, 1)],
    ].map((x) => x.filter(Boolean));
  }
  const SIG_TURN = 4;
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const r = priorBegin.apply(this, arguments);
    const id = champ();
    if (id && !B.tsDense) {
      const e = roster.find((x) => x.id === id);
      if (e) {
        const plan = densePlan(e);
        if (e.tsSig) plan[SIG_TURN] = [e.tsSig, ...plan[SIG_TURN]].slice(0, 2);
        B.encounter.plan = plan;
        B.encounter.rule = e.rule;
        B.tsDense = true;
        const t = T[id];
        if (t) log("ELITE TRAIT · " + t.name + ": " + t.text);
      }
    }
    return r;
  };

  /* ── 2 + 3. arrivals ── */
  const priorArrive = window.tsEnemyArrives;
  window.tsEnemyArrives = function (u) {
    const r = priorArrive?.apply(this, arguments);
    const id = champ();
    if (!id || !u) return r;
    const e = roster.find((x) => x.id === id);
    if (e?.tsSig && u.id === e.tsSig && !u.tsEliteBoost) {
      const act = R.act || 0;
      u.tsEliteBoost = true;
      grow(u, 1, 2 + act * 2);
      armor(u, 1 + act);
      pop(u, false, "Elite");
      log(name(u) + " takes the field in person.");
    }
    try { T[id]?.arrive?.(u); } catch (err) { console.warn("ts-elite-traits", err); }
    return r;
  };

  /* ── 3. start of each enemy turn ── */
  const priorTurn = window.tsEnemyTurnStart;
  window.tsEnemyTurnStart = function () {
    const over = priorTurn?.apply(this, arguments);
    if (over || !B) return over;
    const id = champ();
    if (!id || !T[id]?.turn) return over;
    try { T[id].turn(); } catch (err) { console.warn("ts-elite-traits", err); }
    cleanup();
    return !!checkEnd();
  };

  /* ── 3. enemy attacks ── */
  const priorEA = enemyAttack;
  enemyAttack = function (f) {
    const a = priorEA.apply(this, arguments);
    const id = champ();
    if (!id || !T[id]?.atk || !f || !B.foes.includes(f)) return a;
    return Math.max(0, T[id].atk(f, a));
  };
  window.enemyAttack = enemyAttack;

  /* ── 3. deaths ── */
  TS_EVENTS.on("unit:died", (d) => {
    const id = champ();
    if (id && T[id]?.died) T[id].died(d);
  });
})();
/* ── end ts-elite-traits ── */

/* ════════════════════════════════════════════════════════════════════
   ts-plague-sacrifice-v2 (2026-12-12) — the Scarlet Plague stops making
   energy out of its dead. Sacrifices now destroy, deal damage, power up
   the next ritual or the allies beside the fallen, and feed the Horror.
   Only one card still turns a sacrifice into energy: the Abbess's
   Final Offering (a boss reward). Must come after ts-boss-cards-v2,
   ts-faction-card-paths and ts-boss-card-upgrade-art.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof cardUpgradePaths === "undefined" || !C.offering) return;
  const custom = (window.TS_RW_CUSTOM ??= {});
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const nm = (u) => C[u.cardId || u.id]?.name || "ally";

  /* ── effects ── */
  // sacrifice the chosen ally, no energy; remember what it was and where it stood
  custom.sac = (ctx) => {
    const t = ctx.target;
    if (!t || t === "commander") return;
    ctx.sacSlot = t.slot;
    ctx.sacAtk = Math.max(0, typeof effectiveAttack === "function" ? effectiveAttack(t) : t.atk);
    ctx.sacCost = C[t.cardId || t.id]?.cost || 0;
    sacrifice(t);
  };
  // "your next damaging ritual this turn deals +n" (n = "atk" uses the sacrificed unit's Attack)
  const ritualPlus = (n) => {
    if (!B || !(n > 0)) return;
    B.ritualBonus = (Number(B.ritualBonus) || 0) + n;
    B.tsSacBonus = (B.tsSacBonus || 0) + n;
    addLog("Your next damaging ritual this turn deals +" + B.ritualBonus + " damage.");
  };
  custom.ritualPlus = (ctx, n) => ritualPlus(n);
  custom.ritualFromSac = (ctx, plus) => ritualPlus((ctx.sacAtk || 0) + (plus || 0));
  // allies that stood next to the sacrificed unit
  const besideSac = (ctx) => live().filter((u) => ctx.sacSlot != null && Math.abs(u.slot - ctx.sacSlot) === 1);
  custom.besideAtk = (ctx, n) => besideSac(ctx).forEach((u) => (u.atk += n === "atk" ? ctx.sacAtk || 0 : n));
  custom.besideArmor = (ctx, n) => besideSac(ctx).forEach((u) => (typeof tsGrantArmor === "function" ? tsGrantArmor(n, u) : (u.armor = (u.armor || 0) + n)));
  // destroy the strongest enemy unit with at most n Health
  custom.destroyFoe = (ctx, n) => {
    const f = (B?.foes || [])
      .filter((x) => x.hp > 0 && x.hp <= n)
      .sort((a, b) => b.atk - a.atk || b.hp - a.hp)[0];
    if (!f) return;
    f.hp = 0;
    addLog((ctx.self ? nm(ctx.self) : "The offering") + " destroys " + nm(f) + ".");
  };
  // Horror: sacrifice up to n other allies, weakest first, and grow for each
  custom.feedHorror = (ctx, d) => {
    const self = ctx.self;
    if (!self) return;
    let fed = 0;
    for (let k = 0; k < d.n; k++) {
      const u = live().filter((x) => x !== self).sort((a, b) => a.hp - b.hp || a.atk - b.atk)[0];
      if (!u) break;
      sacrifice(u);
      fed++;
    }
    if (!fed) return;
    self.atk += d.atk * fed;
    self.hp += d.hp * fed;
    self.max += d.hp * fed;
    addLog(nm(self) + " devours " + fed + (fed === 1 ? " ally" : " allies") + " (+" + d.atk * fed + "/+" + d.hp * fed + ").");
  };
  custom.energyFromSac = (ctx, plus) => B && (B.energy += (ctx.sacCost || 0) + (plus || 0));

  // the ritual bonus from sacrifices lasts until the end of your turn
  const priorNewTurn = newTurn;
  newTurn = window.newTurn = function () {
    if (B?.tsSacBonus) {
      B.ritualBonus = Math.max(0, (Number(B.ritualBonus) || 0) - B.tsSacBonus);
      B.tsSacBonus = 0;
    }
    return priorNewTurn.apply(this, arguments);
  };

  /* ── cards ── */
  const SAC = ["custom", "sac"];
  const spell = (text, ops, more = {}) => ({ text, effect: "rwSpell", target: "ally", damaging: false, rw: { ops }, ...more });
  const CARDS = {
    // 0-cost starter: power up the next ritual
    offering: {
      base: spell("Sacrifice an ally. Your next damaging ritual this turn deals +3 damage.", [SAC, ["custom", "ritualPlus", 3]], { cost: 0 }),
      paths: {
        willing: spell("Sacrifice an ally. Draw a card. Your next damaging ritual this turn deals +3 damage.", [SAC, ["draw", 1], ["custom", "ritualPlus", 3]], { cost: 0 }),
        tithe: spell("Sacrifice an ally. Your next damaging ritual this turn deals extra damage equal to its Attack, plus 2.", [SAC, ["custom", "ritualFromSac", 2]], { cost: 0 }),
      },
    },
    // power up the allies who stood beside the fallen
    ts_cap_14: {
      base: spell("Sacrifice an ally. Allies next to it gain +2 Attack for this battle. Draw a card.", [SAC, ["custom", "besideAtk", 2], ["draw", 1]], { cost: 1 }),
      paths: {
        gift: spell("Sacrifice an ally. Allies next to it gain its Attack for this battle. Draw a card.", [SAC, ["custom", "besideAtk", "atk"], ["draw", 1]], { cost: 1 }),
        price: spell("Sacrifice an ally. Allies next to it gain +2 Attack for this battle and 2 Armor. Draw a card.", [SAC, ["custom", "besideAtk", 2], ["custom", "besideArmor", 2], ["draw", 1]], { cost: 1 }),
      },
    },
    // sacrifice to deal damage (the base card already gives no energy)
    nova: {
      paths: {
        cataclysm: { text: "Sacrifice an ally. Deal 6 damage to all enemies.", rw: { ops: [SAC, ["hitAll", 6]] } },
        controlled: { text: "Sacrifice an ally. Deal 3 damage to all enemies.", rw: { ops: [SAC, ["hitAll", 3]] } },
      },
    },
    // sacrifice to destroy
    heretic: {
      base: { text: "Death or sacrifice: destroy the strongest enemy unit with 4 or less Health.", death: null, rw: { death: [["custom", "destroyFoe", 4]] } },
      paths: {
        burning: { text: "Death or sacrifice: destroy the strongest enemy unit with 5 or less Health, then deal 1 damage to all enemy units.", death: null, rw: { death: [["custom", "destroyFoe", 5], ["hitFoes", 1]] } },
        unrepentant: { text: "Death or sacrifice: destroy the strongest enemy unit with 3 or less Health.", death: null, rw: { death: [["custom", "destroyFoe", 3]] } },
      },
    },
    follower: {
      paths: {
        devout: { text: "Death or sacrifice: your next damaging ritual this turn deals +2 damage.", death: null, rw: { death: [["custom", "ritualPlus", 2]] } },
      },
    },
    // sacrifice several to make one terrible thing
    horror: {
      base: { cost: 4, atk: 4, hp: 5, guard: true, text: "Guard. Deploy: sacrifice up to two other allies, weakest first. Gain +3 Attack and +3 Health for each.", rw: { deploy: [["custom", "feedHorror", { n: 2, atk: 3, hp: 3 }]] } },
      paths: {
        hungering: { cost: 4, atk: 4, hp: 5, text: "Guard. Deploy: sacrifice up to three other allies, weakest first. Gain +3 Attack and +3 Health for each.", rw: { deploy: [["custom", "feedHorror", { n: 3, atk: 3, hp: 3 }]] } },
        endless: { rw: { turn: [["healSelf", 3]] } },
      },
    },
    // ── boss rewards. The Abbess's Final Offering is now the one card that turns a sacrifice into energy.
    ts_abb_offering: {
      base: spell("Sacrifice an ally. Gain 2 energy and draw 2 cards.", [SAC, ["energy", 2], ["draw", 2]], { cost: 0 }),
      paths: {
        searing: spell("Sacrifice an ally. Gain 3 energy and draw a card.", [SAC, ["energy", 3], ["draw", 1]], { cost: 0 }),
        tithe: spell("Sacrifice an ally. Gain energy equal to its cost, plus 1. Draw 2 cards.", [SAC, ["custom", "energyFromSac", 1], ["draw", 2]], { cost: 0 }),
      },
    },
    ts_abb_martyr: {
      base: { text: "Death: deal 3 damage to every enemy, including their captain.", death: null, rw: { death: [["hitAll", 3]] } },
      paths: {
        saint: { text: "Death: deal 4 damage to every enemy, including their captain.", death: null, rw: { death: [["hitAll", 4]] } },
        kindled: { text: "Death: deal 3 damage to every enemy, including their captain.", death: null, rw: { death: [["hitAll", 3]] } },
      },
    },
    ts_col_scribe: {
      base: { text: "Deploy: draw a card. Death or sacrifice: draw 2 cards.", rw: { deploy: [["draw", 1]], death: [["draw", 2]] } },
      paths: {
        keeper: { text: "Deploy: draw a card. Death or sacrifice: draw 2 cards.", rw: { deploy: [["draw", 1]], death: [["draw", 2]] } },
        auditor: { text: "Deploy: draw a card. Death or sacrifice: draw 2 cards.", rw: { deploy: [["draw", 1]], death: [["draw", 2]] } },
      },
    },
  };

  // enemy Horrors in the elite decks keep their old body
  const OLD = window.TS_BOSS_CARDS_V2?.OLD;
  if (OLD && !OLD.horror) OLD.horror = { atk: C.horror.atk, hp: C.horror.hp, text: C.horror.text };

  for (const [id, d] of Object.entries(CARDS)) {
    const c = C[id];
    if (!c) continue;
    if (d.base) {
      const { rw, ...rest } = d.base;
      Object.assign(c, rest);
      if (rw) c.rw = c.type === "unit" ? { ...rw } : rw;
    }
    for (const [key, change] of Object.entries(d.paths || {})) {
      const p = cardUpgradePaths[id]?.[key];
      if (!p) continue;
      const { rw, ...rest } = change;
      Object.assign(p, rest);
      if (rw) p.rw = rw;
      if (c.type === "unit" && !rw) p.rw = { ...(c.rw || {}) };
      const tk = "trained:" + id + ":" + key;
      const keep = C[tk] ? { rarity: C[tk].rarity, rare: C[tk].rare, uncommon: C[tk].uncommon } : null;
      delete C[tk];
      const t = C[registerTrainedCard(id, key)];
      if (t && keep) Object.assign(t, keep);
      if (t && p.art) CARD_ART[tk] = p.art;
    }
    if (C["trained:" + id]) {
      delete C["trained:" + id];
      registerTrainedCard(id);
    }
  }
})();
/* ── end ts-plague-sacrifice-v2 ── */
