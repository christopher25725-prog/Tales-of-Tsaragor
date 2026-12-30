/* Tales of Tsaragor — js/game/59-enemy-variety.js
   ════════════════════════════════════════════════════════════════════
   ts-enemy-variety — 27 new enemy units, 6 new road fights and commander orders.

   Why: hitting the enemy captain cost nothing and enemies had no answer to one
   big buffed unit. These enemies give reasons to fight the board:
     · answers to a big unit (Rope Crew, Gear Looter, Giant-Killer, Deserter Pack,
       Venom Acolyte, Mirror Penitent, Hushing Cantor, Oathbreaker Herald)
     · fields matter (Highway Lancer, Powder Crew, Grave Hook)
     · threats to your captain (Hired Knife, Ridge Lookout, Ember Thrower, Bell of Penance)
     · must-kill support (Sworn Shield, Reliquary Bearer, Blood-Fed Zealot, Funeral
       Bell-Ringer, Quartermaster, Drillmaster, Censer Bearer, Jeering Rabble,
       Spiteful Retainer)
     · loot carriers that flee (Strongbox Mule, Deserter Paymaster, Gilded Reliquary)
   Commander orders: in road and elite fights the enemy captain gives one order every
   second enemy turn, announced the turn before under "versus".

   Hooks used (added to 06 and 08 for this file):
     window.tsTargetHook(f)    → a unit, null (= the captain) or undefined (= default)
     window.tsEnemySkips(f)    → true: this enemy doesn't attack (it acts at turn start)
     window.tsSlotHook(u,open) → a preferred free slot on arrival
     window.tsIntentHook(f)    → { cls, text } for the warning label
     window.tsOrderDanger()    → the order line under "versus"
   Art: each enemy has its own picture (ART), made in ChatGPT. */
(function () {
  if (typeof C === "undefined" || typeof enemy !== "function") return;
  const name = (u) => C[u?.cardId || u?.id]?.name || "a unit";
  const log = (t) => typeof addLog === "function" && addLog(t);
  const W = window.tsKw || {};
  const pop = W.pop || (() => {});
  const allies = () => (B?.allies || []).filter((u) => u.hp > 0);
  const foes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const isFoe = (u) => !!(B && u && B.foes.includes(u));
  const has = (id) => foes().some((f) => f.id === id);
  const count = (id) => foes().filter((f) => f.id === id).length;
  const strongest = () => allies().slice().sort((a, b) => effectiveAttack(b) - effectiveAttack(a) || b.hp - a.hp)[0] || null;
  const allyAt = (slot) => allies().find((a) => a.slot === slot) || null;
  const printed = (u) => Number(C[u.cardId || u.id]?.atk) || 0;
  const hold = (a, kind) => {
    if (!a) return;
    a.tsHold = kind;
    pop(a, true, kind);
  };

  /* ════════ 1. the units ════════ */
  const U = {
    // Act I · outlaws
    highway_lancer: ["Highway Lancer", 3, 3, "soldier", "Lane: attacks the field straight across. If that field is empty, it hits your captain for 2 more.", "rider"],
    hired_knife: ["Hired Knife", 1, 3, "soldier", "Contract: every second enemy turn it strikes your captain for 4. Guards can't stop it.", "ts_pat_knife", "duelist"],
    rope_crew: ["Rope Crew", 1, 4, "soldier", "Every second enemy turn: Snares your strongest unit (it can't attack next turn).", "scout", "archer"],
    sworn_shield: ["Sworn Shield", 2, 6, "soldier", "While it lives, the enemy commander takes half damage.", "guard"],
    gear_looter: ["Gear Looter", 2, 4, "soldier", "Strip: a unit it hits loses its bonus Attack and all Armor.", "recruit"],
    bandit_quartermaster: ["Bandit Quartermaster", 1, 5, "soldier", "While it lives, enemies arrive with +1 Attack and 1 Armor.", "sergeant", "standard"],
    jeering_rabble: ["Jeering Rabble", 1, 4, "soldier", "While it lives, your units have −1 Attack (never below 1).", "ts_boar_brawler", "recruit"],
    ridge_lookout: ["Ridge Lookout", 1, 3, "soldier", "While it lives, your captain takes 1 damage each enemy turn.", "falconer", "raven"],
    strongbox_mule: ["Strongbox Mule", 0, 8, "soldier", "Loot: kill it for 25 gold. Never attacks. Flees after 2 enemy turns.", "ts_sealed_wagon", "bear"],
    // Act II · deserters
    powder_crew: ["Powder Crew", 1, 4, "soldier", "Shell: marks one of your fields; next enemy turn 5 damage there and 2 to its neighbours. Doesn't attack.", "pike", "archer"],
    giant_killer: ["Giant-Killer", 3, 5, "soldier", "Always attacks your strongest unit, ignoring Guard and Armor. Double damage to units with 6+ Attack.", "veteran"],
    deserter_pack: ["Deserter Pack", 1, 2, "hound", "Pack: every dog of the pack bites the same unit, +1 Attack for each other living packmate.", "wolf"],
    blood_zealot: ["Blood-Fed Zealot", 2, 5, "rites", "Gains +2 Attack every enemy turn.", "ts_plague_zealot", "acolyte"],
    spiteful_retainer: ["Spiteful Retainer", 1, 5, "soldier", "Whenever one of your units hits the enemy commander, it deals 3 damage to that unit.", "sentinel"],
    turncoat_drillmaster: ["Turncoat Drillmaster", 1, 6, "soldier", "Each enemy turn, the other enemies gain +1 Attack (up to +3). The bonus is lost when he dies.", "bannerknight", "standard"],
    oathbreaker_herald: ["Oathbreaker Herald", 1, 5, "vow", "Each enemy turn, your strongest unit loses 1 Attack for the rest of the battle.", "standard"],
    ember_thrower: ["Ember Thrower", 1, 4, "soldier", "While it lives, your captain takes 2 damage each enemy turn.", "archer"],
    deserter_paymaster: ["Deserter Paymaster", 1, 16, "soldier", "Loot: kill him for a trinket. Flees after 3 enemy turns.", "ts_pat_deserters", "veteran"],
    // Act III · the abbey
    venom_acolyte: ["Venom Acolyte", 1, 4, "rites", "Venom: any unit it damages dies. Only Armor saves it.", "acolyte"],
    bell_ringer: ["Funeral Bell-Ringer", 0, 6, "vow", "Every third enemy turn the bell tolls: 3 damage to every unit of yours. Doesn't attack.", "ts_pat_ringer", "follower"],
    reliquary_bearer: ["Reliquary Bearer", 0, 8, "rites", "While it lives, the enemy commander heals 4 each enemy turn and can't fall below 1 Health. Doesn't attack.", "vessel", "horror"],
    grave_hook: ["Grave Hook", 2, 5, "flesh", "Hook: on arrival and every second enemy turn, drags your strongest unit into the field across from it, then attacks it.", "avenger"],
    mirror_penitent: ["Mirror Penitent", 1, 6, "vow", "Its Attack copies your strongest unit's Attack.", "apostle", "follower"],
    censer_bearer: ["Censer Bearer", 1, 5, "rites", "Each enemy turn, the other enemies gain 1 Armor (up to 3).", "prophet", "acolyte"],
    hushing_cantor: ["Hushing Cantor", 1, 5, "rites", "While it lives, your units fight with their printed Attack: bonus Attack doesn't count.", "ts_abt_brother", "follower"],
    bell_of_penance: ["Bell of Penance", 0, 7, "vow", "While it lives, your captain loses 1 health for every enemy on the field (up to 3), each enemy turn. Doesn't attack.", "heretic", "follower"],
    gilded_reliquary: ["Gilded Reliquary", 1, 20, "rites", "Loot: kill it for a trinket and 40 gold. Flees after 3 enemy turns.", "ts_rel_guard", "horror"],
  };
  const ACT_OF = {};
  const ACT_IDS = [
    ["highway_lancer", "hired_knife", "rope_crew", "sworn_shield", "gear_looter", "bandit_quartermaster", "jeering_rabble", "ridge_lookout", "strongbox_mule"],
    ["powder_crew", "giant_killer", "deserter_pack", "blood_zealot", "spiteful_retainer", "turncoat_drillmaster", "oathbreaker_herald", "ember_thrower", "deserter_paymaster"],
    ["venom_acolyte", "bell_ringer", "reliquary_bearer", "grave_hook", "mirror_penitent", "censer_bearer", "hushing_cantor", "bell_of_penance", "gilded_reliquary"],
  ];
  ACT_IDS.forEach((ids, a) => ids.forEach((id) => (ACT_OF[id] = a)));
  // their own art (ChatGPT, 2026-12-13); the company card keys after each row's text are the old placeholders
  const ART = {
    highway_lancer: "assets/9304dbdc3eab.jpg",
    hired_knife: "assets/8f9af27a6b3b.jpg",
    rope_crew: "assets/b730c7c8305f.jpg",
    sworn_shield: "assets/a408a14857bb.jpg",
    gear_looter: "assets/c9a399d83848.jpg",
    bandit_quartermaster: "assets/c30879732122.jpg",
    jeering_rabble: "assets/f41ca793c328.jpg",
    ridge_lookout: "assets/8daeb0abfcbe.jpg",
    strongbox_mule: "assets/ceb2990afb9c.jpg",
    powder_crew: "assets/3f538fd73311.jpg",
    giant_killer: "assets/19f49d022114.jpg",
    deserter_pack: "assets/558c02063469.jpg",
    blood_zealot: "assets/0e667c7ecadc.jpg",
    spiteful_retainer: "assets/3042763e56d5.jpg",
    turncoat_drillmaster: "assets/e3b7b29842c9.jpg",
    oathbreaker_herald: "assets/2df8475df735.jpg",
    ember_thrower: "assets/ef04709110b6.jpg",
    deserter_paymaster: "assets/002893826b8e.jpg",
    venom_acolyte: "assets/c992c463a630.jpg",
    bell_ringer: "assets/4fe748d87f79.jpg",
    reliquary_bearer: "assets/8f48ae169818.jpg",
    grave_hook: "assets/e9e56ac77cc1.jpg",
    mirror_penitent: "assets/ff5143686fae.jpg",
    censer_bearer: "assets/aea6ba74393f.jpg",
    hushing_cantor: "assets/955c1324ce6b.jpg",
    bell_of_penance: "assets/f7c4b66dbc0b.jpg",
    gilded_reliquary: "assets/ea6da3a8fa50.jpg",
  };
  for (const [id, [nm, atk, hp, img, text, ...art]] of Object.entries(U)) {
    if (C[id]) continue;
    enemy(id, nm, atk, hp, img, { text, tsVariety: true });
    const pic = ART[id] || art.map((k) => CARD_ART[k]).find(Boolean);
    if (pic) CARD_ART[id] = pic;
  }
  C.venom_acolyte.erase = true;
  // playtest 2026-12-17: loot stayed too long and came too often; one per battle, gone after 2–3 enemy turns
  const LOOT = { strongbox_mule: { gold: 25, flee: 2 }, deserter_paymaster: { trinket: true, flee: 3 }, gilded_reliquary: { trinket: true, gold: 40, flee: 3 } };
  const NO_ATTACK = new Set(["hired_knife", "strongbox_mule", "powder_crew", "bell_ringer", "reliquary_bearer", "bell_of_penance"]);
  // the codex lists them with their act
  try { ACT_IDS.forEach((ids, a) => { const list = TS_DATA.acts[a]?.units; if (list) for (const id of ids) if (!list.includes(id)) list.push(id); }); } catch (e) {}

  /* ════════ 2. the new road fights, and one new unit in each old one ════════ */
  const FIGHTS = [
    [
      { name: "The Lancers of the Old Road", hp: 21, kind: "lancers", portrait: "highway_lancer",
        plan: [["highway_lancer", "rope_crew"], ["gear_looter", "ridge_lookout"], ["highway_lancer", "sworn_shield"]],
        rule: "Lancers ride down the field across from them. Leave it empty and they hit your captain harder." },
      { name: "The Hired Knives", hp: 22, kind: "knives", portrait: "hired_knife",
        plan: [["hired_knife", "tollguard"], ["jeering_rabble", "strongbox_mule"], ["hired_knife", "bandit_quartermaster"]],
        rule: "Someone paid for your captain. Every second turn the knives strike; get past the guard and kill them first." },
    ],
    [
      { name: "The Powder Crew", hp: 28, kind: "powder", portrait: "powder_crew",
        plan: [["powder_crew", "ashpike"], ["deserter_pack", "deserter_pack", "deserter_pack"], ["ember_thrower", "deserter_paymaster"]],
        rule: "Shells land where the chalk marks are. Move out of a marked field, or silence the crew." },
      { name: "The Turncoat Company", hp: 30, kind: "turncoats", portrait: "turncoat_drillmaster",
        plan: [["turncoat_drillmaster", "giant_killer"], ["oathbreaker_herald", "spiteful_retainer"], ["blood_zealot", "shieldwall"]],
        rule: "Old drill, broken oaths. Their officers make every soldier stronger the longer they live." },
    ],
    [
      { name: "The Venom Choir", hp: 34, kind: "venomchoir", portrait: "venom_acolyte",
        plan: [["venom_acolyte", "censer_bearer"], ["mirror_penitent", "hushing_cantor"], ["venom_acolyte", "penitent"]],
        rule: "One scratch from an acolyte's knife is enough. Armor is the only answer to the venom." },
      { name: "The Funeral Bell", hp: 36, kind: "funeral", portrait: "bell_ringer",
        plan: [["bell_ringer", "reliquary_bearer"], ["grave_hook", "bell_of_penance"], ["gilded_reliquary", "silent_executioner"]],
        rule: "The bell tolls for your whole company. While the reliquary stands, their commander will not fall." },
    ],
  ];
  try {
    FIGHTS.forEach((list, a) => list.forEach((f) => {
      if (!ENCOUNTERS[a].some((e) => e.kind === f.kind)) ENCOUNTERS[a].push({ name: f.name, hp: f.hp, plan: f.plan, rule: f.rule, kind: f.kind });
      ENEMY_PORTRAIT_CARDS[f.kind] = f.portrait;
    }));
    const swap = (a, kind, wave, list) => { const e = ENCOUNTERS[a].find((x) => x.kind === kind); if (e?.plan?.[wave]) e.plan[wave] = list; };
    swap(0, "raiders", 2, ["road_trapper", "gear_looter"]);
    // (balance 2026-12-15: the Sworn Shield stays out of the first toll fight; the Lancers still bring one)
    swap(0, "looters", 1, ["cutthroat_captain", "strongbox_mule"]);
    swap(1, "deserters", 1, ["asharcher", "giant_killer"]);
    swap(1, "standard", 1, ["field_medic", "turncoat_drillmaster"]);
    swap(1, "embers", 2, ["field_medic", "blood_zealot"]);
    swap(2, "choir", 1, ["confessor", "hushing_cantor"]);
    swap(2, "wax", 1, ["flesh_stitcher", "venom_acolyte"]);
    swap(2, "reliquary", 1, ["choir", "grave_hook"]);
    // balance 2026-12-15: the very first road fight of a run is one of the classic three
    if (typeof chooseEncounter === "function") {
      const priorChoose = chooseEncounter;
      window.chooseEncounter = chooseEncounter = function () {
        if (R?.active && !R.active.encounter && R.active.type === "battle" && (R.act || 0) === 0 && (R.active.row ?? 0) === 0) {
          const pool = ENCOUNTERS[0].filter((e) => ["raiders", "toll", "looters"].includes(e.kind));
          if (pool.length) {
            R.active.encounter = JSON.parse(JSON.stringify(pool[Math.floor(Math.random() * pool.length)]));
            save();
            return R.active.encounter;
          }
        }
        return priorChoose.apply(this, arguments);
      };
    }
  } catch (e) {
    console.warn("ts-enemy-variety fights", e);
  }

  /* ════════ 3. where they stand, whom they hit ════════ */
  const BACK = [5, 2, 3, 0, 4, 1];
  window.tsSlotHook = function (u, open) {
    if (!u || !U[u.id] || !open?.length) return null;
    if (u.id === "highway_lancer") {
      const empty = open.find((s) => !allyAt(s));
      if (empty !== undefined) return empty;
    }
    if (NO_ATTACK.has(u.id) || LOOT[u.id] || ["censer_bearer", "turncoat_drillmaster", "bandit_quartermaster", "reliquary_bearer"].includes(u.id))
      return BACK.find((s) => open.includes(s)) ?? null;
    return null;
  };
  const packPrey = () => {
    const p = B.tsPackPrey && allies().find((a) => a.uid === B.tsPackPrey);
    if (p) return p;
    const t = allies().slice().sort((a, b) => a.hp - b.hp || a.slot - b.slot)[0] || null;
    B.tsPackPrey = t ? t.uid : null;
    return t;
  };
  window.tsTargetHook = function (f) {
    if (!B || !f || !U[f.id]) return undefined;
    if (NO_ATTACK.has(f.id)) return null;
    if (f.id === "highway_lancer") return allyAt(f.slot);
    if (f.id === "giant_killer") return strongest();
    if (f.id === "deserter_pack") return packPrey();
    if (f.id === "grave_hook") return allyAt(f.slot) || undefined;
    return undefined;
  };
  window.tsEnemySkips = (f) => !!(f && NO_ATTACK.has(f.id));

  // attack values: Lancer +2 into an empty field, Giant-Killer, Pack, Mirror, Drillmaster
  const priorEA = enemyAttack;
  enemyAttack = function (f) {
    let a = priorEA.apply(this, arguments);
    if (!B || !f || !isFoe(f)) return a;
    if (NO_ATTACK.has(f.id)) return 0;
    if (f.id === "highway_lancer" && !allyAt(f.slot)) a += 2; // balance 2026-12-15: was double
    if (f.id === "giant_killer") { const t = strongest(); if (t && effectiveAttack(t) >= 6) a *= 2; }
    if (f.id === "deserter_pack") a += Math.max(0, count("deserter_pack") - 1);
    if (f.id === "mirror_penitent") { const t = strongest(); if (t) a = Math.max(a, effectiveAttack(t)); }
    if (B.tsDrill && f.id !== "turncoat_drillmaster" && has("turncoat_drillmaster")) a += B.tsDrill;
    return Math.max(0, a);
  };
  window.enemyAttack = enemyAttack;

  // your units: the Rabble's jeers and the Cantor's hush
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let a = priorAtk.apply(this, arguments);
    if (!B || !u || foe || !B.allies.includes(u)) return a;
    if (has("hushing_cantor")) a = Math.min(a, Math.max(printed(u), 0));
    if (has("jeering_rabble") && a > 1) a = Math.max(1, a - 1);
    return a;
  };
  window.effectiveAttack = effectiveAttack;

  // hits on your units: the Giant-Killer ignores Armor; the Looter strips; a marked field doubles
  const priorHit = hitAllyFromEnemy;
  // extra damage that depends on whom it hits (the intent label asks too)
  window.tsHitBonus = (f, t) => (B && f?.id === "silent_executioner" && B.foes.includes(f) && t && t.hp < t.max ? 2 : 0);
  hitAllyFromEnemy = function (attacker, target, damage) {
    if (!B || !attacker || !target) return priorHit.apply(this, arguments);
    const more = damage > 0 ? window.tsHitBonus(attacker, target) : 0;
    if (more) arguments[2] = damage = damage + more;
    const pierce = attacker.id === "giant_killer";
    const arm = target.armor;
    if (pierce) target.armor = 0;
    const r = priorHit.apply(this, arguments);
    if (pierce) target.armor = arm;
    if (attacker.id === "gear_looter" && target.hp > 0 && damage > 0) {
      const p = printed(target);
      if (target.atk > p || target.armor) {
        target.atk = Math.min(target.atk, p);
        target.armor = 0;
        log("STRIP: the Gear Looter takes " + name(target) + "'s gear.");
        pop(target, true, "Stripped");
      }
    }
    return r;
  };
  window.hitAllyFromEnemy = hitAllyFromEnemy;
  const priorDmg = window.tsDamageUnit;
  window.tsDamageUnit = tsDamageUnit = function (u, n) {
    if (B && B.tsMarkSlot != null && u && B.allies.includes(u) && u.slot === B.tsMarkSlot && n > 0) n *= 2;
    return priorDmg.call(this, u, n);
  };

  /* ════════ 4. the enemy commander: Sworn Shield, Reliquary Bearer ════════ */
  function guardCommander() {
    if (!B || typeof B !== "object") return;
    const d = Object.getOwnPropertyDescriptor(B, "enemy");
    if (!d || d.get) return;
    let v = d.value;
    Object.defineProperty(B, "enemy", {
      configurable: true,
      enumerable: true,
      get() { return v; },
      set(n) {
        n = Number(n);
        if (Number.isFinite(n) && Number.isFinite(v) && n < v && B) {
          let dmg = v - n;
          if (has("sworn_shield")) dmg = Math.floor(dmg / 2);
          n = v - dmg;
          if (n < 1 && has("reliquary_bearer")) n = 1;
        }
        v = n;
      },
    });
  }
  TS_RENDER.battle.step("ts-enemy-variety", { before() { guardCommander(); orderMake(); } });

  // the Spiteful Retainer answers a blow to the commander
  const priorTarget = enemyTarget;
  window.enemyTarget = enemyTarget = function (i) {
    guardCommander();
    const spite = B && !targeting && attack !== null && i < 0 && has("spiteful_retainer");
    const u = spite ? B.allies[attack] : null;
    const before = B ? B.enemy : 0;
    const r = priorTarget.apply(this, arguments);
    if (spite && B && u && u.hp > 0 && B.enemy < before) {
      const n = 3 * count("spiteful_retainer");
      tsDamageUnit(u, n);
      log("SPITE: the Spiteful Retainer cuts " + name(u) + " for " + n + ".");
      pop(u, true, "Spite −" + n);
      cleanup();
      if (B && !checkEnd()) renderBattle();
    }
    return r;
  };

  /* ════════ 5. arrivals ════════ */
  const priorArrive = window.tsEnemyArrives;
  window.tsEnemyArrives = function (u) {
    const r = priorArrive?.apply(this, arguments);
    if (!B || !u) return r;
    try {
      if (u.id !== "bandit_quartermaster" && has("bandit_quartermaster")) {
        u.atk += 1;
        u.armor = (u.armor || 0) + 1;
        log("The Quartermaster kits out " + name(u) + ": +1 Attack, 1 Armor.");
      }
      if (NO_ATTACK.has(u.id)) u.atk = 0; // Act III's +1 Attack on arrival means nothing to them
      if (u.id === "hired_knife") u.tsCount = 2;
      if (u.id === "bell_ringer") u.tsCount = 3;
      if (LOOT[u.id]) {
        // only one loot carrier per battle: a second one never shows up
        if (B.tsLootSeen) { const i = B.foes.indexOf(u); if (i >= 0) B.foes.splice(i, 1); return r; }
        B.tsLootSeen = true;
        u.tsFlee = LOOT[u.id].flee;
      }
      if (u.id === "powder_crew") markPowder(u);
      if (u.id === "grave_hook") hook(u);
      if (u.id === "deserter_pack") delete B.tsPackPrey;
    } catch (e) {
      console.warn("ts-enemy-variety arrive", e);
    }
    return r;
  };
  function markPowder(u) {
    const t = strongest();
    u.tsShell = t ? t.slot : [2, 3, 1, 4, 0, 5][Math.floor(Math.random() * 6)];
    log("POWDER: the crew chalks field " + (u.tsShell + 1) + ".");
  }
  function hook(u) {
    const t = strongest();
    if (!t || t.slot === u.slot) return;
    const other = allyAt(u.slot);
    if (other) other.slot = t.slot;
    t.slot = u.slot;
    log("HOOK: " + name(t) + " is dragged into field " + (u.slot + 1) + ".");
    pop(t, true, "Hooked");
  }

  /* ════════ 6. the start of each enemy turn ════════ */
  const priorStart = window.tsEnemyTurnStart;
  window.tsEnemyTurnStart = function () {
    guardCommander();
    if (priorStart?.apply(this, arguments)) return true;
    if (!B) return true;
    try {
      delete B.tsPackPrey;
      // the commander's order
      if (orderResolve()) return true;
      for (const f of foes()) {
        switch (f.id) {
          case "hired_knife":
            f.tsCount = (f.tsCount ?? 2) - 1;
            if (f.tsCount <= 0) {
              f.tsCount = 2;
              B.hp -= 4;
              log("CONTRACT: the Hired Knife strikes your captain for 4.");
              pop(null, false, "Knife −4");
            }
            break;
          case "bell_ringer":
            f.tsCount = (f.tsCount ?? 3) - 1;
            if (f.tsCount <= 0) {
              f.tsCount = 3;
              allies().forEach((a) => tsDamageUnit(a, 3));
              log("THE BELL TOLLS: 3 damage to every unit of yours.");
            }
            break;
          case "powder_crew":
            if (Number.isInteger(f.tsShell)) {
              const s = f.tsShell;
              const hit = allyAt(s);
              if (hit) tsDamageUnit(hit, 5);
              allies().filter((a) => Math.abs(a.slot - s) === 1).forEach((a) => tsDamageUnit(a, 2));
              log("SHELL lands on field " + (s + 1) + (hit ? ": " + name(hit) + " takes 5." : " (empty)."));
            }
            cleanup();
            if (!B) return true;
            markPowder(f);
            break;
          case "rope_crew": {
            f.tsCount = (f.tsCount ?? 1) - 1;
            if (f.tsCount > 0) break;
            f.tsCount = 2;
            const t = strongest();
            if (t) { hold(t, "Snared"); log("ROPES: " + name(t) + " is tied down and can't attack next turn."); }
            break;
          }
          case "sworn_shield":
            break;
          case "gear_looter":
            break;
          case "ridge_lookout":
            B.hp -= 1;
            log("The Ridge Lookout's arrows find your captain: 1 damage.");
            break;
          case "ember_thrower":
            B.hp -= 2;
            log("EMBERS rain on your captain: 2 damage.");
            break;
          case "bell_of_penance": {
            const n = Math.min(3, foes().length);
            B.hp -= n;
            log("BELL OF PENANCE: your captain loses " + n + " health, one for every enemy.");
            break;
          }
          case "blood_zealot":
            f.atk += 2;
            pop(f, false, "+2 Attack");
            break;
          case "oathbreaker_herald": {
            const t = strongest();
            if (t && t.atk > 0) { t.atk -= 1; log("BROKEN OATH: " + name(t) + " loses 1 Attack."); pop(t, true, "−1 Attack"); }
            break;
          }
          case "censer_bearer":
            foes().filter((o) => o !== f).forEach((o) => (o.armor = Math.min(3, (o.armor || 0) + 1)));
            log("Censer smoke: the other enemies gain 1 Armor.");
            break;
          case "reliquary_bearer":
            B.enemy = Math.min(B.enemyMax, B.enemy + 4);
            log("The Reliquary Bearer's relic heals the enemy commander for 4.");
            break;
          // older enemies whose cards promise this
          case "surgeon":
          case "field_medic":
          case "flesh_stitcher": {
            const near = f.id === "field_medic";
            const t = foes().filter((o) => o !== f && o.hp < o.max && (!near || Math.abs(o.slot - f.slot) === 1)).sort((a, b) => (b.max - b.hp) - (a.max - a.hp))[0];
            if (t) { t.hp = Math.min(t.max, t.hp + 2); log(name(f) + " heals " + name(t) + " for 2."); pop(t, false, "+2 Health"); }
            break;
          }
          case "hollow_novice": {
            f.tsRite = (f.tsRite || 0) + 1;
            if (f.tsRite < 3) break;
            const t = foes().filter((o) => o !== f && !NO_ATTACK.has(o.id)).sort((a, b) => enemyAttack(b) - enemyAttack(a))[0];
            if (!t) break;
            t.atk += 2;
            f.hp = 0;
            log(name(f) + " gives itself up: " + name(t) + " gains 2 Attack.");
            pop(t, false, "+2 Attack");
            break;
          }
          case "grave_hook":
            f.tsHookTurn = (f.tsHookTurn || 0) + 1;
            if (f.tsHookTurn % 2 === 0) hook(f);
            break;
        }
        if (LOOT[f.id]) {
          f.tsFlee = (f.tsFlee ?? LOOT[f.id].flee) - 1;
          if (f.tsFlee <= 0) {
            f.tsFled = true;
            B.foes.splice(B.foes.indexOf(f), 1);
            log(name(f) + " escapes with the loot.");
          }
        }
      }
      // the Drillmaster's bonus grows while he lives
      B.tsDrill = has("turncoat_drillmaster") ? Math.min(3, (B.tsDrill || 0) + 1) : 0;
      cleanup();
      return !!checkEnd();
    } catch (e) {
      console.warn("ts-enemy-variety turn", e);
    }
    return false;
  };

  /* ════════ 7. loot, and the Last Rites order ════════ */
  const priorClean = cleanup;
  cleanup = function () {
    if (!B) return priorClean.apply(this, arguments);
    const before = [...B.foes];
    const r = priorClean.apply(this, arguments);
    if (!B) return r;
    try {
      const dead = before.filter((f) => !B.foes.includes(f) && f.hp <= 0 && !f.tsFled);
      for (const f of dead) {
        const L = LOOT[f.id];
        if (L && R) {
          const got = [];
          if (L.gold) { R.gold += L.gold; got.push(L.gold + " gold"); }
          if (L.trinket && typeof trinketPool === "function") {
            const pool = trinketPool();
            const id = pool[Math.floor(Math.random() * pool.length)];
            if (id && T[id]) {
              R.trinkets.push(id);
              if (M.seenTrinkets && !M.seenTrinkets.includes(id)) M.seenTrinkets.push(id);
              got.push(T[id].name);
            }
          }
          if (got.length) { log("LOOT: " + name(f) + " carried " + got.join(" and ") + "."); pop(null, false, "Loot!"); }
        }
        if (B.tsLastRites) {
          const n = Math.max(1, Number(f.atk) || 0);
          B.tsLastRites = false;
          B.hp -= n;
          log("LAST RITES: " + name(f) + "'s death costs your captain " + n + " health.");
        }
      }
    } catch (e) {
      console.warn("ts-enemy-variety cleanup", e);
    }
    return r;
  };
  window.cleanup = cleanup;

  /* ════════ 8. commander orders ════════ */
  const ORDERS = [
    { ambush: "Ambush", mark: "Mark" }, // Toll (−1 of 3 energy) was too much this early
    { volley: "Volley", shieldwall: "Shield Wall", pin: "Pin Down" },
    { hymn: "Hymn", consecrate: "Consecrate", rites: "Last Rites" },
  ];
  const eligible = () => {
    if (!B || !R || B.tsBoss || B.tsMonster || R.tsPrologue || !R.active) return false;
    // balance 2026-12-15: Act I gives you three stages to learn the road before the commanders start giving orders
    if ((R.act || 0) === 0 && (R.active.row ?? 0) < 3 && !((R.toll || 0) >= 1)) return false; // Toll 1 (69): no grace
    return ["battle", "elite"].includes(R.active.type);
  };
  function orderMake() {
    // Toll 6 (69-tolls): an order every turn
    if (!eligible() || B.tsOrder || (B.turn % 2 !== 1 && !((R.toll || 0) >= 6)) || B.tsOrderMade === B.turn) return;
    if ((R.act || 0) === 0 && B.turn < 3 && !((R.toll || 0) >= 1)) return; // in Act I the first order comes on turn 3
    B.tsOrderMade = B.turn;
    const act = Math.max(0, Math.min(2, R.act || 0));
    const ids = Object.keys(ORDERS[act]);
    const prev = B.tsOrderLast;
    const pool = ids.filter((k) => k !== prev);
    const id = pool[Math.floor(Math.random() * pool.length)];
    const t = strongest();
    const slot = t ? t.slot : 2;
    // at Toll 6 it is carried out this very turn, or there could never be one every turn
    B.tsOrder = { id, act, slot, due: B.turn + ((R.toll || 0) >= 6 ? 0 : 1) };
  }
  const fieldsOf = (o) => (o.id === "pin" ? [o.slot, o.slot < 5 ? o.slot + 1 : o.slot - 1] : o.id === "volley" ? [o.slot - 1, o.slot, o.slot + 1].filter((x) => x >= 0 && x < 6) : o.id === "mark" ? [o.slot] : []);
  function orderText(o) {
    const f = (o.slot ?? 0) + 1;
    const span = [Math.max(1, f - 1), Math.min(6, f + 1)];
    return {
      ambush: "Ambush: a Knife Runner drops in",
      toll: "Toll: 1 less energy next turn",
      mark: "Mark: field " + f + " takes double damage",
      volley: "Volley: 3 damage to fields " + span[0] + "–" + span[1],
      shieldwall: "Shield Wall: enemies gain 2 Armor",
      pin: "Pin Down: fields " + fieldsOf(o).map((x) => x + 1).sort().join(" & ") + " can't attack",
      hymn: "Hymn: your strongest unit is silenced",
      consecrate: "Consecrate: enemies heal 3",
      rites: "Last Rites: the next enemy death hurts you",
    }[o.id] || "";
  }
  window.tsOrderDanger = function () {
    if (!eligible() || !B.tsOrder) return "";
    const o = B.tsOrder;
    return (o.due <= B.turn ? "Order now · " : "Next order · ") + orderText(o);
  };
  window.tsOrderFields = () => (eligible() && B.tsOrder ? fieldsOf(B.tsOrder) : []);
  function orderResolve() {
    if (!eligible()) return false;
    // a Mark lasts only the enemy turn it was given in
    B.tsMarkSlot = null;
    if (B.tsLastRitesTurn != null && B.turn > B.tsLastRitesTurn) B.tsLastRites = false;
    const o = B.tsOrder;
    if (!o || o.due > B.turn) return false;
    B.tsOrder = null;
    B.tsOrderLast = o.id;
    const fields = fieldsOf(o);
    switch (o.id) {
      case "ambush": {
        if (B.foes.length >= 6) break;
        const used = new Set(B.foes.map((x) => x.slot));
        const slot = [0, 1, 2, 3, 4, 5].filter((s) => !used.has(s)).sort((a, b) => Number(!!allyAt(a)) - Number(!!allyAt(b)))[0];
        if (slot === undefined) break;
        const u = unit("knife_runner");
        u.slot = slot;
        B.foes.push(u);
        log("AMBUSH: a Knife Runner drops into field " + (slot + 1) + ".");
        pop(u, false, "Ambush!");
        break;
      }
      case "toll":
        B.tsOrderTax = 1;
        log("TOLL: the enemy commander takes his cut. 1 less energy next turn.");
        break;
      case "mark":
        B.tsMarkSlot = o.slot;
        log("MARK: field " + (o.slot + 1) + " takes double damage this enemy turn.");
        break;
      case "volley":
        for (const a of allies()) if (Math.abs(a.slot - o.slot) <= 1) tsDamageUnit(a, 3);
        log("VOLLEY on field " + (o.slot + 1) + " and its neighbours.");
        break;
      case "shieldwall":
        foes().forEach((f) => (f.armor = (f.armor || 0) + 2));
        log("SHIELD WALL: every enemy gains 2 Armor.");
        break;
      case "pin":
        for (const s of fields) { const a = allyAt(s); if (a) hold(a, "Snared"); }
        log("PIN DOWN: fields " + fields.map((x) => x + 1).join(" & ") + " can't attack next turn.");
        break;
      case "hymn": {
        const t = strongest();
        if (t) hold(t, "Hymn");
        log("HYMN: " + (t ? name(t) : "nobody") + " falls silent.");
        break;
      }
      case "consecrate":
        foes().forEach((f) => (f.hp = Math.min(f.max ?? f.hp + 3, f.hp + 3)));
        log("CONSECRATE: every enemy heals 3.");
        break;
      case "rites":
        B.tsLastRites = true;
        B.tsLastRitesTurn = B.turn + 1;
        log("LAST RITES: the next enemy to die will cost your captain.");
        break;
    }
    cleanup();
    return !!checkEnd();
  }
  // Toll: 1 less energy at the start of your next turn
  const priorNew = newTurn;
  newTurn = function () {
    const r = priorNew.apply(this, arguments);
    if (B) B.tsMarkSlot = null;
    if (B && B.tsOrderTax) {
      B.energy = Math.max(0, (B.energy || 0) - B.tsOrderTax);
      B.tsOrderTax = 0;
    }
    return r;
  };
  window.newTurn = newTurn;

  /* ════════ 9. warning labels and badges ════════ */
  window.tsIntentHook = function (f) {
    if (!B || !f || !U[f.id]) return null;
    const n = (k) => (k === 1 ? "this enemy turn" : "in " + k + " enemy turns");
    switch (f.id) {
      case "hired_knife": return { cls: "captain", text: (f.tsCount ?? 2) <= 1 ? "Strikes your captain for 4" : "Strikes your captain " + n(f.tsCount ?? 2) };
      case "bell_ringer": return { cls: "load", text: (f.tsCount ?? 3) <= 1 ? "Tolls: 3 to all your units" : "Tolls " + n(f.tsCount ?? 3) };
      case "powder_crew": return { cls: "load", text: "Shell on field " + ((f.tsShell ?? 0) + 1) + " · 5 damage" };
      case "reliquary_bearer": return { cls: "wait", text: "Heals the commander 4" };
      case "bell_of_penance": return { cls: "captain", text: "Your captain loses " + Math.min(3, foes().length) };
      case "strongbox_mule":
      case "deserter_paymaster":
      case "gilded_reliquary": {
        const left = f.tsFlee ?? LOOT[f.id].flee;
        if (f.id === "strongbox_mule") return { cls: "wait", text: "Flees " + n(left) + " · " + LOOT[f.id].gold + " gold" };
        return null;
      }
      case "rope_crew": { const t = strongest(); return t && (f.tsCount ?? 1) <= 1 ? { cls: "load", text: "Ropes " + name(t) + " · then hits" } : null; }
    }
    return null;
  };
  const priorChips = window.tsKwChips;
  window.tsKwChips = function (u, mine) {
    const out = priorChips ? priorChips.apply(this, arguments) : [];
    try {
      if (!mine && U[u.id]) {
        if (LOOT[u.id]) out.push("Loot", "Flees in " + (u.tsFlee ?? LOOT[u.id].flee));
        if (u.id === "hired_knife") out.push("Knife " + (u.tsCount ?? 2));
        if (u.id === "bell_ringer") out.push("Bell " + (u.tsCount ?? 3));
        if (u.id === "venom_acolyte") out.push("Venom");
      }
    } catch (e) {}
    return out;
  };
  // marked fields on your side: the Powder Crew's chalk and the order's fields
  TS_RENDER.battle.step("ts-enemy-variety-marks", {
    after() {
      if (!B) return;
      const marks = new Map();
      for (const f of foes()) if (f.id === "powder_crew" && Number.isInteger(f.tsShell)) marks.set(f.tsShell, "Shell");
      const o = eligible() ? B.tsOrder : null;
      if (o) for (const s of fieldsOf(o)) { const t = ({ mark: "Marked", volley: "Volley", pin: "Pinned" })[o.id] || "Order"; marks.set(s, marks.has(s) ? marks.get(s) + " · " + t : t); }
      document.querySelectorAll(".battle .allied-formation .formation-slot").forEach((el, i) => {
        el.classList.toggle("tsn-marked", marks.has(i));
        if (marks.has(i)) el.dataset.tsnMark = marks.get(i);
        else delete el.dataset.tsnMark;
      });
    },
  });
})();
/* ── end ts-enemy-variety ── */
