/* Tales of Tsaragor — js/game/03-patches-combat.js
   Combat extensions: act enemy effects, armor, captain specialisations, captain card art, combat clarity and cinematics, Breakthrough, Drillmaster highlights, enemy health recovery.
   Part 3 of 20. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 4862–7103 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-act-enemy-effects
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const neighbor = (a, b) => Math.abs(a.slot - b.slot) === 1;
  const alive = () => (B && B.foes ? B.foes : []);
  const oldEnemyAttack = enemyAttack;
  enemyAttack = function (u) {
    let n = oldEnemyAttack(u);
    if (!B) return n;
    if (u.id === "cutthroat_captain" || u.id === "ashen_sergeant") return n;
    n += alive().filter(
      (x) => x !== u && neighbor(x, u) && ["cutthroat_captain", "ashen_sergeant"].includes(x.id),
    ).length;
    return Math.max(0, n);
  };
  const oldEffectiveAttack = effectiveAttack;
  effectiveAttack = function (u, enemy = false) {
    let a = oldEffectiveAttack.apply(this, arguments);
    if (B && u && B.allies.includes(u) && B.foes.some((f) => f.id === "confessor" && f.slot === u.slot))
      a = Math.max(0, a - 1);
    return a;
  };
  const oldCleanup = cleanup;
  cleanup = function () {
    if (B && B.foes) {
      const dead = B.foes.filter((u) => u.hp <= 0 && !u.tsDeathDone);
      dead.forEach((u) => {
        u.tsDeathDone = true;
        if (u.id === "wax_martyr") {
          B.hp -= 2;
          addLog("Waxbound Martyr: Deathrattle deals 2 damage to your captain.");
        }
        B.foes
          .filter((f) => f !== u && f.hp > 0 && f.id === "reliquary_keeper")
          .forEach((f) => {
            f.atk++;
            addLog("Reliquary Keeper grows stronger from the death.");
          });
      });
    }
    return oldCleanup.apply(this, arguments);
  };

  // The formation AI calls enemyAttack and targetFor; rest turns deal zero.
  const attackBeforeRest = enemyAttack;
  enemyAttack = function (u) {
    if (u.tsResting) return 0;
    return attackBeforeRest(u);
  };
  // Apply Deploy and Charge abilities after the existing reinforcement routine.
})();

/* ════════════════════════════════════════════════════════════════════
   ts-unit-armor-rework
   ════════════════════════════════════════════════════════════════════ */
(function () {
  window.tsDamageUnit = function (u, n) {
    if (!u || !Number.isFinite(n) || n <= 0) return;
    if (
      u.striderVulnerable ||
      u.maraVulnerable ||
      (B?.crossroadsFields?.includes(u.slot) && B.foes.includes(u))
    )
      n *= 2;
    const armor = Math.max(0, Number(u.armor) || 0);
    const blocked = Math.min(armor, n);
    u.armor = armor - blocked;
    u.hp -= n - blocked;
  };
  window.tsGrantArmor = function (n, target) {
    if (!B || !Number.isFinite(n) || n <= 0) return;
    const units = B.allies || [];
    if (!units.length) {
      B.pendingUnitArmor = (B.pendingUnitArmor || 0) + n;
      return;
    }
    const u = target || units.slice().sort((a, b) => (a.armor || 0) - (b.armor || 0))[0];
    u.armor = Math.min(20, (u.armor || 0) + n);
  };
  window.tsStripArmor = function (n) {
    if (!B) return;
    const units = (B.allies || []).filter((u) => u.armor > 0).sort((a, b) => b.armor - a.armor);
    let left = n;
    for (const u of units) {
      const k = Math.min(left, u.armor);
      u.armor -= k;
      left -= k;
      if (!left) break;
    }
    B.hp -= n;
  };
  const oldUnit = unit;
  unit = function (id) {
    const u = oldUnit(id);
    u.armor = 0;
    return u;
  };
  const oldSummon = summon;
  summon = function (id) {
    const before = B?.allies?.length || 0;
    const ok = oldSummon(id);
    if (ok && B && B.allies.length > before) {
      const u = B.allies[B.allies.length - 1];
      if (B.pendingUnitArmor) {
        u.armor = Math.min(20, (u.armor || 0) + B.pendingUnitArmor);
        B.pendingUnitArmor = 0;
      }
      if (["champion", "torren_grey", "garran_vale", "sereth_cinder", "veska_thorn"].includes(id) && !C[id]?.tsV2Base) {
        const n = {
          champion: 5,
          torren_grey: 2,
          garran_vale: 2,
          sereth_cinder: B.allies.length,
          veska_thorn: 2,
        }[id];
        u.armor = Math.min(20, (u.armor || 0) + n);
      }
    }
    return ok;
  };
  const oldBegin = beginBattle;
  beginBattle = function () {
    oldBegin();
    if (B) {
      B.armor = 0;
      B.allies.forEach((u) => (u.armor ??= 0));
      B.foes.forEach((u) => (u.armor ??= 0));
    }
  };
  const oldBuff = buffUnit;
  buffUnit = function (u, c) {
    oldBuff(u, c);
    if (c.effect === "armor") tsGrantArmor(6, u);
  };
  // The two armor tactics now target units rather than granting commander armor.
  const oldPlay = play;
  play = function (i) {
    if (!B || !B.hand[i]) return oldPlay(i);
    const c = C[B.hand[i]];
    if (c?.effect === "armor" && B.allies.length === 0) return toast("Deploy a unit before granting armor.");
    return oldPlay(i);
  };
  const oldRender = renderBattle;
  renderBattle = function () {
    if (B) {
      B.armor = 0;
      B.allies.forEach((u) => (u.armor ??= 0));
      B.foes.forEach((u) => (u.armor ??= 0));
    }
    return oldRender();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-captain-specializations
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const CARDS = [
    {
      id: "ts_cap_0",
      name: "Shieldwall Sergeant",
      cost: 3,
      atk: 2,
      hp: 5,
      img: "soldier",
      role: "support",
      text: "Adjacent allies gain 1 armor at the start of your turn.",
      cap: 0,
      slot: 0,
      ability: "armor_adj",
      armor: 2,
      kind: "unit",
    },
    {
      id: "ts_cap_1",
      name: "Banner Adjutant",
      cost: 2,
      atk: 1,
      hp: 4,
      img: "vow",
      role: "support",
      text: "Deploy: Give adjacent allies +1 attack.",
      cap: 0,
      slot: 1,
      ability: "atk_adj",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_2",
      name: "Hold the Line",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give all allied units 2 armor. If three are adjacent, give 3 instead.",
      cap: 0,
      slot: 2,
      ability: "armor_all",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_3",
      name: "Levy Captain",
      cost: 2,
      atk: 2,
      hp: 4,
      img: "soldier",
      role: "archer",
      text: "Deploy: Summon a Recruit into an empty slot.",
      cap: 1,
      slot: 0,
      ability: "recruit",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_4",
      name: "Camp Follower",
      cost: 1,
      atk: 1,
      hp: 2,
      img: "soldier",
      role: "support",
      text: "Deathrattle: Draw a card.",
      cap: 1,
      slot: 1,
      ability: "draw_death",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_5",
      name: "Press the Levy",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give your Recruits on the field +1 attack and +1 health for this battle.",
      cap: 1,
      slot: 2,
      ability: "buff_recruits",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_6",
      name: "Veteran Instructor",
      cost: 3,
      atk: 2,
      hp: 5,
      img: "vow",
      role: "support",
      text: "At the start of your turn, give an adjacent ally +1 attack.",
      cap: 2,
      slot: 0,
      ability: "train",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_7",
      name: "Hardened Spearman",
      cost: 2,
      atk: 2,
      hp: 4,
      img: "soldier",
      role: "infantry",
      text: "Deploy: Gain +1 attack for every other allied troop role, up to +2.",
      cap: 2,
      slot: 1,
      ability: "roles",
      armor: 1,
      kind: "unit",
    },
    {
      id: "ts_cap_8",
      name: "Drill Formation",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give all allied soldiers +1 attack.",
      cap: 2,
      slot: 2,
      ability: "train_all",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_9",
      name: "Blood Channeler",
      cost: 2,
      atk: 2,
      hp: 3,
      img: "rites",
      role: "follower",
      text: "Deploy: Lose 2 commander health; gain +2 attack.",
      cap: 3,
      slot: 0,
      ability: "blood",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_10",
      name: "Crimson Vessel",
      cost: 2,
      atk: 1,
      hp: 4,
      img: "rites",
      role: "follower",
      text: "Deathrattle: Give adjacent allies +2 attack.",
      cap: 3,
      slot: 1,
      ability: "death_adj",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_11",
      name: "Sanguine Torrent",
      cost: 3,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Lose 3 commander health; deal 5 damage to enemy commander.",
      cap: 3,
      slot: 2,
      ability: "blood_blast",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_12",
      name: "Doomed Acolyte",
      cost: 1,
      atk: 1,
      hp: 3,
      img: "rites",
      role: "follower",
      text: "Deathrattle: Give your weakest ally 2 armor.",
      cap: 4,
      slot: 0,
      ability: "death_armor",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_13",
      name: "Ash Martyr",
      cost: 2,
      atk: 2,
      hp: 3,
      img: "rites",
      role: "follower",
      text: "Deathrattle: All other allies gain +1 attack.",
      cap: 4,
      slot: 1,
      ability: "death_all",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_14",
      name: "Martyrs Bargain",
      cost: 1,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Sacrifice your weakest ally; draw 3 cards and gain 2 energy.",
      cap: 4,
      slot: 2,
      ability: "martyr_bargain",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_15",
      name: "Plague Whisperer",
      cost: 2,
      atk: 1,
      hp: 4,
      img: "rites",
      role: "support",
      text: "Deploy: Weaken the strongest enemy unit by 2 attack.",
      cap: 5,
      slot: 0,
      ability: "weaken",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_16",
      name: "Rotbound Wretch",
      cost: 3,
      atk: 3,
      hp: 4,
      img: "flesh",
      role: "horror",
      text: "Deal +2 damage to wounded enemies.",
      cap: 5,
      slot: 1,
      ability: "wound_bonus",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_17",
      name: "Black Benediction",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "All enemies lose 1 attack this battle.",
      cap: 5,
      slot: 2,
      ability: "weaken_all",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_18",
      name: "Ironbound Oathkeeper",
      cost: 4,
      atk: 3,
      hp: 6,
      img: "vow",
      role: "veteran",
      text: "Deploy: Gain 4 armor. Retaliate: Deal 2 damage when surviving a hit.",
      cap: 6,
      slot: 0,
      ability: "retaliate",
      armor: 4,
      kind: "unit",
    },
    {
      id: "ts_cap_19",
      name: "Wall of the Lost",
      cost: 2,
      atk: 1,
      hp: 5,
      img: "vow",
      role: "veteran",
      text: "Guard. Deploy: Gain 3 armor.",
      cap: 6,
      slot: 1,
      ability: "guard_armor",
      armor: 3,
      kind: "unit",
    },
    {
      id: "ts_cap_20",
      name: "Oath of Iron",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give the allied unit with the most armor +2 attack and 3 armor.",
      cap: 6,
      slot: 2,
      ability: "iron_oath",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_21",
      name: "Lone Duelist",
      cost: 3,
      atk: 4,
      hp: 4,
      img: "vow",
      role: "duelist",
      text: "Gain +2 attack while neither adjacent slot holds an ally.",
      cap: 7,
      slot: 0,
      ability: "isolate",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_22",
      name: "Outcast Blade",
      cost: 2,
      atk: 3,
      hp: 3,
      img: "vow",
      role: "duelist",
      text: "Charge. Gain 1 armor when attacking alone.",
      cap: 7,
      slot: 1,
      ability: "solo_charge",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_23",
      name: "Single Combat",
      cost: 1,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give an isolated allied unit +3 attack this turn.",
      cap: 7,
      slot: 2,
      ability: "single_combat",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_24",
      name: "Last Survivor",
      cost: 3,
      atk: 2,
      hp: 6,
      img: "vow",
      role: "veteran",
      text: "Gain +2 attack while wounded.",
      cap: 8,
      slot: 0,
      ability: "wounded",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_25",
      name: "Grave Sentinel",
      cost: 2,
      atk: 2,
      hp: 4,
      img: "vow",
      role: "veteran",
      text: "Deathrattle: Give other allied units 2 armor.",
      cap: 8,
      slot: 1,
      ability: "death_shield",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_26",
      name: "Refuse the Grave",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Heal all wounded allied units by 3; give them +1 attack.",
      cap: 8,
      slot: 2,
      ability: "refuse_grave",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_27",
      name: "Alpha of the March",
      cost: 4,
      atk: 4,
      hp: 5,
      img: "wolf",
      role: "beast",
      text: "Other allied Wolves gain +1 attack.",
      cap: 9,
      slot: 0,
      ability: "wolf_alpha",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_28",
      name: "Pack Stalker",
      cost: 2,
      atk: 2,
      hp: 3,
      img: "wolf",
      role: "beast",
      text: "Charge. Gain +1 attack for each other Wolf.",
      cap: 9,
      slot: 1,
      ability: "wolf_stalker",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_29",
      name: "Call the Pack",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Summon two Wolves into empty slots.",
      cap: 9,
      slot: 2,
      ability: "call_wolves",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_30",
      name: "Bearwarden",
      cost: 3,
      atk: 2,
      hp: 5,
      img: "beast",
      role: "handler",
      text: "At the start of your turn, give a Bear 2 armor.",
      cap: 10,
      slot: 0,
      ability: "bear_guard",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_31",
      name: "Ancient Grove Bear",
      cost: 4,
      atk: 3,
      hp: 7,
      img: "bear",
      role: "beast",
      text: "Guard. Deploy: Gain 4 armor.",
      cap: 10,
      slot: 1,
      ability: "bear_armor",
      armor: 4,
      kind: "unit",
    },
    {
      id: "ts_cap_32",
      name: "Shelter the Den",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give all Beasts 2 armor; heal each Bear by 2.",
      cap: 10,
      slot: 2,
      ability: "shelter",
      armor: 0,
      kind: "ritual",
    },
    {
      id: "ts_cap_33",
      name: "Feral Harrier",
      cost: 2,
      atk: 3,
      hp: 2,
      img: "feralHarrier",
      role: "beast",
      text: "Charge. Gain 1 armor when it defeats an enemy.",
      cap: 11,
      slot: 0,
      ability: "harrier",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_34",
      name: "Wildhorn Stag",
      cost: 3,
      atk: 4,
      hp: 3,
      img: "beast",
      role: "beast",
      text: "Charge. Gain +1 attack if another Beast is present.",
      cap: 11,
      slot: 1,
      ability: "wildhorn",
      armor: 0,
      kind: "unit",
    },
    {
      id: "ts_cap_35",
      name: "Unleash the Wild",
      cost: 2,
      atk: 0,
      hp: 0,
      img: "rites",
      role: "support",
      text: "Give all Beasts +2 attack until the end of your turn.",
      cap: 11,
      slot: 2,
      ability: "unleash",
      armor: 0,
      kind: "ritual",
    },
  ];
  const PASSIVES = [
    "Combined Arms: Once per turn, draw a card after playing a unit if you have at least three distinct allied unit roles on the battlefield.",
    "Fresh Blood: The first Civilian you play each turn costs 0 energy. The first allied death each turn adds a Recruit to your hand (maximum 6 cards).",
    "At turn start, give +1 attack to the unit in positions 1 through 6 in order, then repeat. Empty positions receive no bonus.",
    "Blood Rites: Your damaging rituals deal +1 damage. The first one each turn deals +2 instead.",
    "Martyrdom: The first time an ally dies or is sacrificed each turn, your other allies gain +1 Attack.",
    "Rot: The first time an enemy unit takes damage each turn, it loses 1 Attack (to a minimum of 1).",
    "Iron Discipline: At the start of your turn, each Veteran gains 1 Armor.",
    "Lone Blades: Allies with no adjacent ally have +1 Attack and gain 1 Armor at the start of your turn.",
    "Refuse to Die: Wounded allies have +1 Attack. Once per turn, the first ally that would die survives with 1 health instead (not when sacrificed).",
    "Pack Tactics: Your Wolves have +1 Attack while you control another Wolf.",
    "Den Keeper: At the start of your turn, heal each Beast for 2.",
    "Call of the Wild: The first Beast you deploy each turn gains Charge and +1 Attack this turn.",
  ];
  const ABILITIES = [
    "Redeploy: Move an allied unit to an empty field and repeat its Deploy effect. Costs 1 energy, once per battle.",
    "Rally the Desperate: Choose up to 3 empty positions to summon Recruits (2 energy, once per battle).",
    "Breakthrough: Mark a formation position. Its unit ignores Guard when attacking, but takes double damage from all sources.",
    "Blood Rite: Lose 3 health. Deal 3 damage to all enemies, boosted by Blood Rites.",
    "Last Offering: Sacrifice a chosen ally. Gain 2 energy and draw 2 cards.",
    "Withering Word: Choose an enemy unit. It loses 2 Attack and takes 2 damage.",
    "Brace: Choose an ally. It gains 4 Armor and Guard.",
    "Challenge: Choose an ally with no adjacent ally. Ready it and give it +2 Attack this turn.",
    "Endure: Heal every ally for 3.",
    "Howl: Summon a Young March Wolf, then give all Wolves +1 Attack this turn.",
    "Tend: Choose a Beast. Fully heal it and give it 3 Armor.",
    "Stampede: Ready all Beasts and give them +1 Attack this turn.",
  ];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const capIndex = () => (R ? R.company * 3 + R.captain : -1);
  const allies = () => B?.allies || [];
  const bySlot = (slot) => allies().find((u) => u.slot === slot);
  const giveArmor = (u, n) => {
    if (u) u.armor = clamp((u.armor || 0) + n, 0, 20);
  };
  const boost = (u, n) => {
    if (u) u.atk += n;
  };
  const heal = (u, n) => {
    if (u) u.hp = Math.min(u.max, u.hp + n);
  };
  const adjacent = (u) => allies().filter((x) => x !== u && Math.abs((x.slot ?? -20) - (u.slot ?? 20)) === 1);
  const weakest = () => [...allies()].sort((a, b) => a.hp - b.hp)[0];
  const strongestFoe = () => (B?.foes?.length ? [...B.foes].sort((a, b) => b.atk - a.atk)[0] : null);
  const summonSafe = (id) => B && allies().length < 6 && summon(id);
  const addCard = (row) => {
    if (row.kind === "ritual")
      spell(row.id, row.name, row.cost, row.text, "ts_captain_tactic", row.img, {
        tsCap: row.cap * 3 + row.slot,
      });
    else
      troop(row.id, row.name, row.cost, row.atk, row.hp, row.img, row.role, {
        text: row.text,
        tsCap: row.cap * 3 + row.slot,
        tsAbility: row.ability,
        tsInitialArmor: row.armor,
        guard: /\bGuard\b/.test(row.text),
        entry: /\bCharge\b/.test(row.text) ? "ready" : null,
        beast: Math.floor(row.cap / 3) === 3,
        wolf: /Wolf|Stalker|Harrier|Alpha/.test(row.name),
        subtype:
          Math.floor(row.cap / 3) === 3
            ? /Bear/.test(row.name)
              ? "Bear"
              : /Wolf|Stalker|Harrier|Alpha/.test(row.name)
                ? "Wolf"
                : undefined
            : undefined,
      });
  };
  CARDS.forEach(addCard);
  // Company rewards: captain-specific cards are added as weighted picks, while all
  // 9 cards of a company remain available for experimentation across its captains.
  CARDS.forEach((row) => {
    const pool = REWARDS[Math.floor(row.cap / 3)];
    if (pool && !pool.includes(row.id)) pool.push(row.id);
  });
  const oldUnit = unit;
  unit = function (id) {
    const u = oldUnit(id);
    if (C[id]?.tsInitialArmor) u.armor = C[id].tsInitialArmor;
    return u;
  };
  const oldSummon = summon;
  summon = function (id) {
    const before = allies().length;
    const ok = oldSummon(id);
    if (!ok || allies().length <= before) return ok;
    const u = allies()[allies().length - 1],
      c = C[id];
    if (!c) return ok;
    switch (c.tsAbility) {
      case "atk_adj":
        adjacent(u).forEach((x) => boost(x, 1));
        break;
      case "recruit":
        summonSafe("recruit");
        break;
      case "roles":
        boost(
          u,
          Math.min(
            2,
            new Set(
              allies()
                .filter((x) => x !== u)
                .map((x) => C[x.id]?.role),
            ).size,
          ),
        );
        break;
      case "blood":
        B.hp = Math.max(1, B.hp - 2);
        boost(u, 2);
        break;
      case "weaken":
        if (strongestFoe()) strongestFoe().atk = Math.max(0, strongestFoe().atk - 2);
        break;
      case "guard_armor":
        giveArmor(u, 3);
        break;
      case "bear_armor":
        giveArmor(u, 4);
        break;
      case "wildhorn":
        if (allies().some((x) => x !== u && C[x.id]?.beast)) boost(u, 1);
        break;
    }
    return ok;
  };
  const oldAttack = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let n = oldAttack(u, foe);
    if (foe || !u) return n;
    const c = C[u.id] || {};
    if (c.tsAbility === "isolate" && adjacent(u).length === 0) n += 2;
    if (c.tsAbility === "wounded" && u.hp < u.max) n += 2;
    if (c.tsAbility === "wolf_stalker") n += allies().filter((x) => x !== u && C[x.id]?.wolf).length;
    if (c.tsAbility === "wound_bonus" && B.foes.some((f) => f.hp < f.max)) n += 2;
    if (c.tsAbility === "wildhorn" && allies().some((x) => x !== u && C[x.id]?.beast)) n++;
    if (c.wolf) n += allies().filter((x) => x !== u && C[x.id]?.tsAbility === "wolf_alpha").length;
    return n;
  };
  const oldNewTurn = newTurn;
  newTurn = function () {
    oldNewTurn();
    if (!B) return;
    B.tsWildCharge = false;
    const k = capIndex();
    if (k === 2) {
      const drillSlot = (B.turn - 1) % 6;
      const u = bySlot(drillSlot);
      if (u) {
        boost(u, 1);
        addLog("Drillmaster trains " + C[u.cardId || u.id].name + " in position " + (drillSlot + 1) + " (+1 attack).");
      }
      B.tsDrillSlot = drillSlot;
    }
    for (const u of [...allies()]) {
      const c = C[u.cardId || u.id] || {};
      if (c.tsAbility === "armor_adj") adjacent(u).forEach((x) => giveArmor(x, 1));
      if (c.tsAbility === "train") boost(adjacent(u)[0], 1);
      if (c.tsAbility === "bear_guard")
        giveArmor(
          allies().find((x) => C[x.id]?.subtype === "Bear"),
          2,
        );
    }
    renderBattle();
  };
  const oldCleanup = cleanup;
  cleanup = function () {
    if (B) {
      for (const u of allies().filter((x) => x.hp <= 0 && !x.tsDeathProcessed)) {
        u.tsDeathProcessed = true;
        const a = C[u.id]?.tsAbility;
        if (a === "draw_death") draw(1);
        if (a === "death_adj") adjacent(u).forEach((x) => boost(x, 2));
        if (a === "death_all")
          allies()
            .filter((x) => x !== u)
            .forEach((x) => boost(x, 1));
        if (a === "death_shield")
          allies()
            .filter((x) => x !== u)
            .forEach((x) => giveArmor(x, 2));
        if (a === "death_armor")
          giveArmor(
            allies().find((x) => x !== u),
            2,
          );
      }
    }
    oldCleanup();
  };
  function applyTactic(row) {
    const a = row.ability,
      all = allies(),
      enemy = B.foes || [];
    switch (a) {
      case "armor_all":
        all.forEach((u) => giveArmor(u, all.length >= 3 ? 3 : 2));
        break;
      case "two_recruits":
        summonSafe("recruit");
        summonSafe("recruit");
        break;
      case "buff_recruits":
        all
          .filter((u) => u.hp > 0 && ["recruit", "free_recruit"].includes(u.id))
          .forEach((u) => {
            const bonus = 1 + (C[u.id].role === "civilian" ? civilianBuffBoost() : 0);
            u.atk += bonus;
            u.max += bonus;
            u.hp += bonus;
          });
        break;
      case "train_all":
        all
          .filter((u) => ["infantry", "archer", "cavalry", "support"].includes(C[u.id]?.role))
          .forEach((u) => boost(u, 1));
        break;
      case "blood_blast":
        B.hp = Math.max(1, B.hp - 3);
        B.enemy -= 5;
        break;
      case "martyr_bargain": {
        const u = weakest();
        if (u) {
          u.hp = 0;
          cleanup();
          draw(3);
          B.energy += 2;
        }
        break;
      }
      case "weaken_all":
        enemy.forEach((u) => (u.atk = Math.max(0, u.atk - 1)));
        break;
      case "iron_oath": {
        const u = [...all].sort((a, b) => (b.armor || 0) - (a.armor || 0))[0];
        boost(u, 2);
        giveArmor(u, 3);
        break;
      }
      case "single_combat":
        boost(
          all.find((u) => !adjacent(u).length),
          3,
        );
        break;
      case "refuse_grave":
        all
          .filter((u) => u.hp < u.max)
          .forEach((u) => {
            heal(u, 3);
            boost(u, 1);
          });
        break;
      case "call_wolves":
        summonSafe("wolf");
        summonSafe("wolf");
        break;
      case "shelter":
        all
          .filter((u) => C[u.id]?.beast)
          .forEach((u) => {
            giveArmor(u, 2);
            if (C[u.id]?.subtype === "Bear") heal(u, 2);
          });
        break;
      case "unleash":
        all
          .filter((u) => C[u.id]?.beast)
          .forEach((u) => {
            boost(u, 2);
            u.tsTempAttack = (u.tsTempAttack || 0) + 2;
          });
        break;
    }
  }
  const oldPlay = play;
  play = function (i) {
    const id = B?.hand?.[i],
      c = C[id];
    if (!c || c.effect !== "ts_captain_tactic") return oldPlay(i);
    if (B.energy < c.cost) return toast("Not enough energy.");
    if (
      ["martyr_bargain", "single_combat", "iron_oath", "refuse_grave"].includes(
        CARDS.find((x) => x.id === baseCardId(id))?.ability,
      ) &&
      !allies().length
    )
      return toast("Deploy an ally first.");
    const row = CARDS.find((x) => x.id === baseCardId(id));
    pay(i);
    applyTactic(row);
    addLog("Played " + c.name);
    cleanup();
    if (!checkEnd()) renderBattle();
  };

  function captainPower() {
    if (!B || B.tsCaptainUsed || B.energy < 2) return;
    const k = capIndex();
    if (k < 0) return;
    B.energy -= 2;
    B.tsCaptainUsed = true;
    const a = allies(),
      target = a[0];
    switch (k) {
      case 0:
        break;
      case 1:
        summonSafe("recruit");
        break;
      case 2:
        boost(target, 1);
        giveArmor(target, 1);
        break;
      case 3:
        B.hp = Math.max(1, B.hp - 2);
        B.enemy -= 4;
        break;
      case 4:
        if (target) {
          target.hp = 0;
          cleanup();
          draw(2);
        }
        break;
      case 5:
        if (strongestFoe()) strongestFoe().atk = Math.max(0, strongestFoe().atk - 2);
        break;
      case 6:
        giveArmor(target, 3);
        break;
      case 7:
        boost(
          a.find((u) => !adjacent(u).length),
          2,
        );
        break;
      case 8:
        heal([...a].sort((x, y) => x.hp / x.max - y.hp / y.max)[0], 3);
        break;
      case 9:
        a.filter((u) => C[u.id]?.wolf).forEach((u) => {
          boost(u, 1);
          u.tsTempAttack = (u.tsTempAttack || 0) + 1;
        });
        break;
      case 10:
        heal(
          a.find((u) => C[u.id]?.beast),
          3,
        );
        giveArmor(
          a.find((u) => C[u.id]?.beast),
          1,
        );
        break;
      case 11:
        if (target) {
          target.ready = true;
          boost(target, 1);
          target.tsTempAttack = (target.tsTempAttack || 0) + 1;
        }
        break;
    }
    addLog("Captain ability: " + ABILITIES[k]);
    cleanup();
    if (!checkEnd()) renderBattle();
  }
  window.tsCaptainPower = captainPower;
  const oldRender = renderBattle;
  renderBattle = function () {
    oldRender();
    if (!B) return;
    const k = capIndex();
    if (k < 0) return;
    const anchor = document.querySelector(".battle-head");
    if (!anchor) return;
    const box = document.createElement("div");
    box.className = "ts-cap-panel";
    box.innerHTML =
      "<strong>" +
      CO[R.company].caps[R.captain][0] +
      " · Captain specialization</strong><p>" +
      PASSIVES[k] +
      "</p><p>" +
      ABILITIES[k] +
      '</p><button type="button" onclick="tsCaptainPower()" ' +
      (B.tsCaptainUsed || B.energy < 2 ? "disabled" : "") +
      ">" +
      (B.tsCaptainUsed ? "Ability used" : "Activate · 2 energy") +
      "</button>";
    anchor.insertAdjacentElement("afterend", box);
  };
  // Show specialization support cards in the companies gallery, even before discovery.
  const oldCodex = codex;
  codex = function (tab = "cards") {
    if (tab !== "companies") return oldCodex.apply(this, arguments);
    oldCodex.apply(this, arguments);
    const d = document.querySelector("#modal .dialog, .dialog");
    if (!d) return;
    const area = document.createElement("section");
    area.className = "ts-cap-panel";
    area.innerHTML =
      "<h3>Captain-specific card packages · 36 new cards</h3><p>Each captain has two specialized units and one tactical ritual. All nine cards in a company can appear as rewards, allowing cross-captain combinations.</p>" +
      Array.from(
        { length: 12 },
        (_, k) =>
          "<details><summary>" +
          CO[Math.floor(k / 3)].caps[k % 3][0] +
          " — " +
          PASSIVES[k] +
          "</summary><p><strong>Captain ability:</strong> " +
          ABILITIES[k] +
          "</p>" +
          CARDS.filter((x) => x.cap * 3 + x.slot === k)
            .map((x) => "<p><b>" + C[x.id].name + "</b> · " + C[x.id].cost + " energy · " + C[x.id].text + "</p>")
            .join("") +
          "</details>",
      ).join("");
    d.append(area);
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-captain-card-art
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const portraits = {
    ts_cap_0: "assets/90b466f65037.jpg",
    ts_cap_1: "assets/e860d7d59ea7.jpg",
    ts_cap_2: "assets/76cadc752f2a.jpg",
    ts_cap_3: "assets/0334f2f64cfc.jpg",
    ts_cap_4: "assets/7481a14bee10.jpg",
    ts_cap_5: "assets/1532a7273171.jpg",
    ts_cap_6: "assets/c684c56f8ae7.jpg",
    ts_cap_7: "assets/70e16afa8c95.jpg",
    ts_cap_8: "assets/eb2090cb6e7b.jpg",
    ts_cap_9: "assets/c3e75803bbe9.jpg",
    ts_cap_10: "assets/88c6d9037d08.jpg",
    ts_cap_11: "assets/bf290a55ac11.jpg",
    ts_cap_12: "assets/baab09206324.jpg",
    ts_cap_13: "assets/c8d695d9864d.jpg",
    ts_cap_14: "assets/35248cb2f729.jpg",
    ts_cap_15: "assets/b6b40d161f3c.jpg",
    ts_cap_16: "assets/6057bc187dea.jpg",
    ts_cap_17: "assets/1197dbf7680c.jpg",
    ts_cap_18: "assets/ac530d36ee56.jpg",
    ts_cap_19: "assets/5638f0bfb7c4.jpg",
    ts_cap_20: "assets/eaff23884960.jpg",
    ts_cap_21: "assets/b77357b7f50e.jpg",
    ts_cap_22: "assets/160506461eaf.jpg",
    ts_cap_23: "assets/abb7f34a21ba.jpg",
    ts_cap_24: "assets/8f0c43a07494.jpg",
    ts_cap_25: "assets/c47babd1dbbb.jpg",
    ts_cap_26: "assets/bea195e5b6cd.jpg",
    ts_cap_27: "assets/cd28bf88519f.jpg",
    ts_cap_28: "assets/a5cef04b24ca.jpg",
    ts_cap_29: "assets/78aa54cab281.jpg",
    ts_cap_30: "assets/8bcee31dd367.webp",
    ts_cap_31: "assets/ceb5c4b9b599.jpg",
    ts_cap_32: "assets/f165400b0365.jpg",
    ts_cap_33: "assets/530b71164d6e.webp",
    ts_cap_34: "assets/136491984805.jpg",
    ts_cap_35: "assets/26c513dab6a2.jpg",
  };
  for (const [id, src] of Object.entries(portraits)) CARD_ART[id] = src;
})();

/* ════════════════════════════════════════════════════════════════════
   ts-new-card-keyword-render-fix
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const oldDescription = tsCardDescription;
  tsCardDescription = function (c, id) {
    let t = oldDescription(c, id);
    if (!c || c.type !== "unit") return t;
    // Avoid showing a keyword twice: once as a coloured badge and again as plain text.
    return t.replace(/^\s*(?:Deploy|Deathrattle|Formation|Ritual|Sacrifice|Charge|Guard)\s*:\s*/i, "").trim();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-cycle-pile-layout-fix-script
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const oldRender = renderBattle;
  renderBattle = function () {
    const result = oldRender.apply(this, arguments);
    const battle = document.querySelector(".battle.act-battle");
    if (!battle || !B) return result;
    const hand = battle.querySelector(".hand");
    if (!hand) return result;
    const oldPanel = battle.querySelector(".ts-cycle-panel");
    if (oldPanel) oldPanel.remove();
    const cycleButtons = Array.from(hand.querySelectorAll(".hand-card .cycle"));
    if (B.turn === 1 && cycleButtons.length) {
      hand.classList.add("ts-inline-cycle");
      cycleButtons.forEach((button, i) => {
        button.textContent = "↻ Cycle";
        button.setAttribute("aria-label", "Cycle " + C[B.hand[i]].name);
        button.title = "Turn one only · draw a replacement";
      });
      return result;
    }
    cycleButtons.forEach((button) => button.remove());
    return result;
  };
  const oldCycle = cycleCard;
  cycleCard = function (i) {
    if (!B || B.turn !== 1) return toast("Cycle is available only on the first turn.");
    return oldCycle.apply(this, arguments);
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-combat-clarity
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const baseCard = card;
  const escapeHtml = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "&#39;": "&#39;" })[c],
    );
  window.card = function (id, extra = "", u = null) {
    let html = baseCard.apply(this, arguments);
    if (!u || !C[id] || !B) return html;
    const c = C[id],
      badges = [];
    const actualAtk =
      typeof effectiveAttack === "function" ? effectiveAttack(u, extra.includes("enemy-card")) : u.atk;
    const delta = actualAtk - (c.atk || 0);
    if (delta) badges.push(["ATK " + (delta > 0 ? "+" : "") + delta, delta < 0 ? "debuff" : ""]);
    if (u.max > c.hp) badges.push(["Max HP +" + (u.max - c.hp), ""]);
    if (u.armor > 0) badges.push(["Armor " + u.armor, "armor"]);
    if (u.charge && !c.charge) badges.push(["Charge · granted", "charge"]);
    if (u.guard && !c.guard) badges.push(["Guard · granted", "armor"]);
    if (u.tsBuffLabel) badges.push([u.tsBuffLabel, ""]);
    if (!badges.length) return html;
    const tags =
      '<div class="ts-unit-effects" aria-label="Current unit effects">' +
      badges
        .map(([name, kind]) => '<span class="ts-unit-effect ' + kind + '">' + escapeHtml(name) + "</span>")
        .join("") +
      "</div>";
    return html.replace(/(<div class="power">)/, tags + "$1");
  };
  const oldRender = renderBattle;
  window.renderBattle = function () {
    const result = oldRender.apply(this, arguments);
    if (!B) return result;
    const root = document.querySelector(".battle");
    if (!root) return result;
    const lines = Array.isArray(B.tsLastEnemyActions) ? B.tsLastEnemyActions : [];
    const report = document.createElement("details");
    report.className = "ts-enemy-report";
    report.open = true;
    report.innerHTML =
      '<summary>ENEMY TURN REPORT <span class="ts-turn-label">· last enemy turn</span></summary>' +
      (lines.length
        ? "<ul>" + lines.map((x) => "<li>" + escapeHtml(x) + "</li>").join("") + "</ul>"
        : "<p>No enemy turn recorded yet. End your turn to see what happened.</p>");
    const board = root.querySelector(".board");
    if (board) board.parentNode.insertBefore(report, board);
    else root.appendChild(report);
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-combat-report-placement-animation-script
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const relocate = () => {
    const root = document.querySelector(".battle.act-battle");
    if (!root) return;
    const report = root.querySelector(".ts-enemy-report");
    const plan = root.querySelector(".enemy-plan");
    if (report && plan && report.parentElement !== plan) plan.appendChild(report);
  };
  const render = window.renderBattle;
  window.renderBattle = function () {
    const value = render.apply(this, arguments);
    relocate();
    return value;
  };
  const flash = (el, cls) => {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 520);
  };
  // Immediate, non-blocking visual feedback when a unit is selected to attack.
  document.addEventListener(
    "click",
    function (e) {
      const btn = e.target.closest(".allied-formation .unit-button, .enemy-formation .unit-button");
      if (!btn) return;
      flash(btn.closest(".formation-slot, .unit-slot, .occupied") || btn, "ts-combat-lunge");
      if (btn.closest(".enemy-formation")) flash(btn, "ts-combat-impact");
    },
    true,
  );

  relocate();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-enemy-report-runtime-final
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const escapeText = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  function showReport() {
    if (!B) return;
    const plan = document.querySelector(".battle.act-battle .enemy-plan");
    if (!plan) return;
    let panel = plan.querySelector(".ts-enemy-report");
    if (!panel) {
      panel = document.querySelector(".battle.act-battle .ts-enemy-report");
      if (panel) plan.appendChild(panel);
    }
    if (!panel) return;
    const items = Array.isArray(B.tsLastEnemyActions) ? B.tsLastEnemyActions : [];
    const label = B.tsLastEnemyTurn || "last enemy turn";
    panel.innerHTML =
      '<summary>ENEMY TURN REPORT <span class="ts-turn-label">· ' +
      escapeText(label) +
      "</span></summary>" +
      (items.length
        ? "<ul>" + items.map((x) => "<li>" + escapeText(x) + "</li>").join("") + "</ul>"
        : "<p>No enemy turn recorded yet. End your turn to see what happened.</p>");
    panel.open = true;
  }
  const priorRender = window.renderBattle;
  window.renderBattle = function () {
    const result = priorRender.apply(this, arguments);
    showReport();
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-cinematic-combat-v2-script
   ════════════════════════════════════════════════════════════════════ */
(function () {
  let layer = null;
  const enabled = () =>
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !(typeof O !== "undefined" && (O.motion || O.turnAnimations === false));
  function getLayer() {
    if (!layer || !layer.isConnected) {
      layer = document.createElement("div");
      layer.className = "ts-cinematic-layer";
      document.body.appendChild(layer);
    }
    return layer;
  }
  function clean(el, ms = 1300) {
    setTimeout(() => el.remove(), ms);
  }
  function rect(el) {
    return el?.getBoundingClientRect();
  }

  function effect(a, b, label, enemy = false, heal = false) {
    if (!enabled() || !b) return;
    const L = getLayer(),
      r = rect(b);
    if (!r || !r.width) return;
    if (a) {
      const q = rect(a);
      if (q && q.width) {
        const ghost = document.createElement("div");
        ghost.className = "ts-cinematic-ghost";
        ghost.style.cssText = `left:${q.left}px;top:${q.top}px;width:${q.width}px;height:${q.height}px;--dx:${r.left + r.width / 2 - q.left - q.width / 2}px;--dy:${r.top + r.height / 2 - q.top - q.height / 2}px`;
        const img = a.querySelector?.("img") || (a.tagName === "IMG" ? a : null);
        if (img) {
          const pic = document.createElement("img");
          pic.src = img.src;
          ghost.appendChild(pic);
        }
        L.appendChild(ghost);
        clean(ghost, 850);
      }
    }
    const hit = document.createElement("div");
    hit.className = "ts-cinematic-hit" + (enemy ? " enemy" : "");
    hit.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    L.appendChild(hit);
    clean(hit, 750);
    if (label) {
      const n = document.createElement("div");
      n.className = "ts-cinematic-number" + (heal ? " heal" : "");
      n.textContent = label;
      n.style.cssText = `left:${r.left + r.width * 0.55}px;top:${r.top + r.height * 0.25}px`;
      L.appendChild(n);
      clean(n);
    }
    const flash = document.createElement("div");
    flash.className = "ts-cinematic-screen";
    flash.style.setProperty("--fx-x", r.left + r.width / 2 + "px");
    flash.style.setProperty("--fx-y", r.top + r.height / 2 + "px");
    L.appendChild(flash);
    clean(flash, 500);
  }
  // Keep combat calculations immediate; animate the visual result after the state updates.
  let selectedAlly = null;
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest(".allied-formation .unit-button");
      if (b) {
        selectedAlly = b.closest(".formation-slot") || b;
        return;
      }
      const foe = e.target.closest(".enemy-formation .unit-button, .enemy-plan .ts-attack-commander");
      if (foe && selectedAlly) {
        const src = selectedAlly;
        const dest = foe.closest(".formation-slot") || foe;
        effect(src, dest, "HIT", true);
        selectedAlly = null;
      }
    },
    true,
  );

  // Remove the obsolete report from every render (including resumed battles).
  const oldRender = window.renderBattle;
  window.renderBattle = function () {
    const result = oldRender.apply(this, arguments);
    document.querySelectorAll(".ts-enemy-report").forEach((x) => x.remove());
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-enemy-attack-sequence
   ════════════════════════════════════════════════════════════════════ */

/* ════════════════════════════════════════════════════════════════════
   ts-combat-stats-single-row-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  function mergeFooter() {
    document.querySelectorAll(".battle .formation-slot .card").forEach(function (card) {
      const footer = card.querySelector(".power");
      if (!footer) return;
      const existing = card.querySelector(".ts-unit-effects:not(.ts-footer-buffs)");
      let buffs = footer.querySelector(".ts-footer-buffs");
      let stats = footer.querySelector(".ts-footer-stats");
      if (!stats) {
        stats = document.createElement("span");
        stats.className = "ts-footer-stats";
        while (footer.firstChild) stats.appendChild(footer.firstChild);
        footer.appendChild(stats);
      }
      if (existing) {
        if (!buffs) {
          buffs = document.createElement("span");
          buffs.className = "ts-footer-buffs";
          footer.insertBefore(buffs, stats);
        }
        while (existing.firstChild) buffs.appendChild(existing.firstChild);
        existing.remove();
      }
      if (buffs && !buffs.children.length) buffs.remove();
    });
  }
  const old = window.renderBattle;
  if (typeof old === "function")
    window.renderBattle = function () {
      const result = old.apply(this, arguments);
      mergeFooter();
      return result;
    };
  // The battle UI can also be replaced by other rendering paths.
  const observer = new MutationObserver(function () {
    mergeFooter();
  });
  const root = document.getElementById("app") || document.body;
  observer.observe(root, { childList: true, subtree: true });
  mergeFooter();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-player-attack-cinematic
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const resolveAttack = window.enemyTarget;
  let active = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const center = (el, fallback) => {
    if (!el) return fallback;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const slotEl = (side, slot) => {
    const root = document.querySelector(side === "ally" ? ".allied-formation" : ".enemy-formation");
    return root?.querySelectorAll(".formation-slot")?.[slot] || null;
  };
  window.enemyTarget = function (i) {
    if (active) return;
    if (!B || targeting || attack === null || !B.allies[attack] || !B.allies[attack].ready)
      return resolveAttack.apply(this, arguments);
    const attacker = B.allies[attack],
      defender = i >= 0 ? B.foes[i] : null;
    if (i >= 0 && !defender) return resolveAttack.apply(this, arguments);
    if (!unitSneaks(attacker) && B.foes.some(unitGuard) && (i < 0 || !defender || !unitGuard(defender)))
      return resolveAttack.apply(this, arguments);
    const enabled =
      typeof O !== "undefined" &&
      !O.motion &&
      !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!enabled) return resolveAttack.apply(this, arguments);
    const attackIndex = attack,
      attackerName = C[attacker.cardId || attacker.id]?.name || attacker.id,
      targetName = defender ? C[defender.id]?.name || defender.id : "enemy commander";
    const from = center(slotEl("ally", Number.isInteger(attacker.slot) ? attacker.slot : attackIndex), {
      x: innerWidth * 0.42,
      y: innerHeight * 0.6,
    });
    const to = defender
      ? center(slotEl("enemy", Number.isInteger(defender.slot) ? defender.slot : i), {
          x: innerWidth * 0.42,
          y: innerHeight * 0.24,
        })
      : center(
          document.querySelector(".enemy-panel .commander-portrait,.enemy-panel img,.enemy-commander img"),
          { x: innerWidth * 0.88, y: innerHeight * 0.2 },
        );
    const damage = typeof effectiveAttack === "function" ? effectiveAttack(attacker) : attacker.atk;
    const art = typeof CARD_ART !== "undefined" ? CARD_ART[attacker.cardId] || CARD_ART[attacker.id] : null;
    active = true;
    (async () => {
      let stage;
      try {
        stage = document.createElement("div");
        stage.id = "ts-player-cinematic";
        const banner = document.createElement("div");
        banner.className = "ts-pc-banner";
        banner.textContent = attackerName + " attacks " + targetName;
        stage.appendChild(banner);
        const target = document.createElement("div");
        target.className = "ts-pc-target";
        target.style.left = to.x + "px";
        target.style.top = to.y + "px";
        stage.appendChild(target);
        const card = document.createElement("div");
        card.className = "ts-pc-card";
        card.style.left = from.x + "px";
        card.style.top = from.y + "px";
        if (art) {
          const img = document.createElement("img");
          img.src = art;
          card.appendChild(img);
        }
        const label = document.createElement("span");
        label.textContent = attackerName;
        card.appendChild(label);
        stage.appendChild(card);
        document.body.appendChild(stage);
        await wait(280);
        card.style.left = to.x + "px";
        card.style.top = to.y + 24 + "px";
        card.style.transform = "translate(-50%,-50%) scale(1.2) rotate(5deg)";
        await wait(510);
        target.style.background = "rgba(235,76,38,.40)";
        const hit = document.createElement("div");
        hit.className = "ts-pc-impact";
        hit.style.left = to.x + "px";
        hit.style.top = to.y + "px";
        hit.textContent = "⚔ " + damage;
        stage.appendChild(hit);
        await wait(610);
      } catch (e) {
        console.error("Player attack cinematic:", e);
      } finally {
        if (stage) stage.remove();
        active = false;
      }
      // Resolve after the visual strike; preserve existing attack, counterattack, Guard, armor and death logic.
      if (B && B.allies.includes(attacker) && attacker.ready) resolveAttack.call(window, i);
    })();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-targeted-armor-summons-fix
   ════════════════════════════════════════════════════════════════════ */
/* Player-selected targets for single-target armor and positions for spell-created allies. */
(function () {
  let pending = null;
  const basePlay = play,
    baseAlly = allyTarget,
    baseRender = renderBattle,
    baseSelect = tsSelectDeployment;
  const summonEffects = new Set([
    "reinforce",
    "followers",
    "mobilise",
    "return",
    "beastcall",
    "callVanguard",
    "callMilitia",
    "cityCouncil",
    "ringBells",
  ]);
  function openPlacement(ids, label) {
    pending = { ids: ids.filter(Boolean), label };
    if (!pending.ids.length) {
      pending = null;
      renderBattle();
      return;
    }
    renderBattle();
  }
  function finish() {
    if (!pending) return;
    const name = pending.label;
    pending = null;
    addLog("Played " + name);
    if (typeof afterRitual === "function") afterRitual();
    cleanup();
    if (!checkEnd()) renderBattle();
  }
  window.tsOpenPlacement = openPlacement;
  window.tsPickSummonSlot = function (slot) {
    if (!B || !pending) return;
    if (B.allies.some((u) => u.slot === slot) || slot < 0 || slot >= 6)
      return toast("Choose an empty position.");
    const id = pending.ids.shift();
    tsRequestedSlot = slot;
    try {
      summon(id);
    } finally {
      tsRequestedSlot = null;
    }
    if (!pending.ids.length || B.allies.length >= 6) {
      finish();
      return;
    }
    renderBattle();
  };
  window.tsCancelSummonPlacement = function () {
    if (!pending) return; // Preserve the already paid-for summons in free positions.
    while (pending.ids.length && B.allies.length < 6) summon(pending.ids.shift());
    finish();
  };
  play = function (i) {
    if (!B || !B.hand?.[i]) return basePlay(i);
    if (pending) return toast("Place the summoned creatures first.");
    const c = C[B.hand[i]];
    if (c.effect === "armor") {
      if (c.cost > B.energy) return toast("Not enough energy.");
      if (!B.allies.length) return toast("Deploy an ally before granting armor.");
      targeting = { i, tsArmor: true };
      attack = null;
      tsDeployChoice = null;
      renderBattle();
      return;
    }
    if (!summonEffects.has(c.effect)) return basePlay(i);
    if (c.cost > B.energy) return toast("Not enough energy.");
    let ids = [];
    if (c.effect === "reinforce") ids = ["recruit", "recruit"];
    if (c.effect === "callMilitia") ids = ["trained:recruit:militia", "trained:recruit:militia"];
    if (c.effect === "callVanguard")
      ids = ["guard", "rider"].map(
        (base) => R.deck.find((id) => id !== base && baseCardId(id) === base) || base,
      );
    if (c.effect === "followers") ids = ["follower", "follower"];
    if (c.effect === "cityCouncil" || c.effect === "ringBells") {
      const roles = B.allies
        .filter((u) => u.hp > 0)
        .map((u) => C[u.cardId || u.id].role)
        .filter((role) => ["infantry", "archer", "cavalry", "support"].includes(role));
      const count = c.effect === "cityCouncil" ? Math.min(3, new Set(roles).size) : roles.length;
      ids = Array(Math.min(count, 6 - B.allies.length)).fill(
        c.effect === "cityCouncil" ? "trained:recruit:farmer" : "trained:recruit:militia",
      );
      if (!ids.length) return toast("You need a soldier and an empty field.");
    }
    if (c.effect === "mobilise")
      ids = Array(
        Math.min(
          3,
          new Set(
            B.allies
              .filter((x) => ["infantry", "archer", "cavalry", "support"].includes(C[x.id].role))
              .map((x) => C[x.id].role),
          ).size,
        ),
      ).fill("recruit");
    if (c.effect === "return") {
      const j = B.discard.findLastIndex((id) => C[id]?.type === "unit");
      if (j >= 0) ids = [B.discard.splice(j, 1)[0]];
    }
    if (c.effect === "beastcall") {
      for (let n = 0; n < 2; n++) {
        const id = takeFromPiles((x) => x.beast);
        if (id) ids.push(id);
      }
    }
    if (ids.length > 6 - B.allies.length) {
      // Return any cards taken from the discard when there is insufficient room.
      if (c.effect === "return") B.discard.push(...ids);
      if (c.effect === "beastcall") B.discard.push(...ids);
      return toast("Not enough empty formation positions for these summons.");
    }
    spend(i);
    openPlacement(ids, c.name);
  };
  allyTarget = function (i) {
    if (!B || !B.allies?.[i]) return;
    if (targeting?.tsArmor) {
      const c = C[B.hand?.[targeting.i]];
      if (!c || c.effect !== "armor") {
        targeting = null;
        return renderBattle();
      }
      spend(targeting.i);
      targeting = null;
      const u = B.allies[i],
        amount = c.amount ?? 6;
      tsGrantArmor(amount, u);
      if (c.giveGuard) u.guard = true;
      addLog(
        "Granted " + amount + " Armor" + (c.giveGuard ? " and Guard" : "") + " to " + C[u.cardId || u.id].name + ".",
      );
      if (typeof afterRitual === "function") afterRitual();
      cleanup();
      if (!checkEnd()) renderBattle();
      return;
    }
    return baseAlly(i);
  };
  tsSelectDeployment = function (slot) {
    if (pending) return window.tsPickSummonSlot(slot);
    return baseSelect(slot);
  };
  renderBattle = function () {
    baseRender();
    if (!B || !pending) return;
    const board = document.querySelector(".allied-formation");
    if (!board) return;
    // The active battle renderer uses DIV.formation-slot.vacant, not
    // BUTTON.ts-empty-slot. Enable the real formation cells directly.
    const empty = [...board.querySelectorAll(".formation-slot.vacant, .ts-empty-slot")];
    empty.forEach((cell) => {
      const m = (cell.getAttribute("aria-label") || "").match(/(?:slot|position)\s+(\d+)/i);
      if (!m) return;
      const slot = Number(m[1]) - 1;
      cell.classList.add("ts-deploy-open");
      cell.removeAttribute("disabled");
      cell.setAttribute("role", "button");
      cell.setAttribute("tabindex", "0");
      cell.setAttribute("onclick", "tsPickSummonSlot(" + slot + ")");
      cell.setAttribute(
        "onkeydown",
        "if(event.key==='Enter'||event.key===' '){event.preventDefault();tsPickSummonSlot(" + slot + ")}",
      );
      cell.innerHTML = "<span>✣</span><small>Deploy here</small>";
      cell.title = "Place " + (C[pending.ids[0]]?.name || "summoned unit") + " here";
    });
    // Use the same highlighted formation cells as ordinary unit deployment.
    // Keep instructions in the existing battlebar instead of a floating popup
    // that obscures the deck and discard piles.
    const hint = document.querySelector(".battlebar .hint");
    if (hint)
      hint.textContent =
        "Select a glowing empty position for " +
        (C[pending.ids[0]]?.name || "the summoned unit") +
        " (" +
        pending.ids.length +
        " remaining).";
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-armor-gain-animation
   ════════════════════════════════════════════════════════════════════ */
(function () {
  // Compare unit armor across consecutive battle renders. Works for targeted buffs,
  // automatic effects, and armor granted to newly summoned creatures.
  if (typeof renderBattle !== "function") return;
  const lastArmor = new WeakMap();
  const originalRenderBattle = renderBattle;
  renderBattle = function () {
    const allies = typeof B !== "undefined" && B && Array.isArray(B.allies) ? B.allies : [];
    const gained = [];
    for (const u of allies) {
      const now = Number(u.armor) || 0;
      const previous = lastArmor.get(u);
      if (previous !== undefined && now > previous) gained.push(u);
    }
    const result = originalRenderBattle.apply(this, arguments);
    for (const u of allies) lastArmor.set(u, Number(u.armor) || 0);
    if (!gained.length) return result;
    const slots = [...document.querySelectorAll(".battle.act-battle .allied-formation .formation-slot")];
    for (const u of gained) {
      const slot = Number(u.slot);
      if (!Number.isInteger(slot) || slot < 0 || slot >= slots.length) continue;
      const container = slots[slot];
      const el = container?.querySelector(".unit-button") || container;
      if (!el || el.classList.contains("ts-empty-slot") || container?.classList.contains("vacant")) continue;
      el.classList.remove("ts-armor-ward-active");
      void el.offsetWidth;
      el.classList.add("ts-armor-ward-active");
      const shield = document.createElement("span");
      shield.className = "ts-armor-ward-icon";
      shield.textContent = "⬡";
      shield.setAttribute("aria-hidden", "true");
      el.appendChild(shield);
      setTimeout(() => {
        shield.remove();
        el.classList.remove("ts-armor-ward-active");
      }, 1050);
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-oath-standard-adjacent-recruits-fix
   ════════════════════════════════════════════════════════════════════ */
/* Oathbound Standard: adjacent spaces only, never a fallback position. */
(function () {
  const previousSummon = summon;
  summon = function (id) {
    if (id !== "ts_oath_standard") return previousSummon.apply(this, arguments);
    const definition = C[id];
    const originalEntry = definition.entry;
    definition.entry = null; // prevent the old global free-slot recruit spawns
    let deployed = false;
    try {
      deployed = previousSummon.apply(this, arguments);
    } finally {
      definition.entry = originalEntry;
    }
    if (!deployed || !B) return deployed;
    const standard = B.allies[B.allies.length - 1];
    if (!standard || standard.id !== id || (standard.cardId && standard.cardId !== id)) return deployed;
    const chosenSlot = standard.slot;
    for (const neighbor of [chosenSlot - 1, chosenSlot + 1]) {
      if (neighbor < 0 || neighbor >= 6) continue;
      if (B.allies.some((u) => u.slot === neighbor)) continue;
      const oldRequest = tsRequestedSlot;
      try {
        tsRequestedSlot = neighbor;
        previousSummon.call(this, "recruit");
      } finally {
        tsRequestedSlot = oldRequest;
      }
    }
    return deployed;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-drillmaster-formation-highlights
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previousRender = window.renderBattle;
  window.renderBattle = function () {
    const result = previousRender.apply(this, arguments);
    if (!B || !R || R.company !== 0 || R.captain !== 2) return result;
    const slots = Array.from(
      document.querySelectorAll(".battle.act-battle .allied-formation .formation-slot"),
    );
    const next = B.turn % 6;
    slots.forEach((el, i) => {
      el.classList.remove("ts-drill-current");
      el.classList.toggle("ts-drill-next", i === next);
      if (i === next) el.title = "Drillmaster: +1 attack here next turn";
    });
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-breakthrough-active
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const isDrill = () => !!(B && R && R.company === 0 && R.captain === 2);
  let choosing = false;
  const oldPower = window.tsCaptainPower;
  window.tsCaptainPower = function () {
    if (!isDrill()) return oldPower.apply(this, arguments);
    if (B.tsCaptainUsed || B.energy < 2) return;
    choosing = !choosing;
    renderBattle();
  };
  const oldRender = window.renderBattle;
  window.renderBattle = function () {
    const result = oldRender.apply(this, arguments);
    if (!isDrill()) return result;
    const panel = document.querySelector(".battle .ts-cap-panel");
    if (panel) {
      const btn = panel.querySelector('button[onclick*="tsCaptainPower"]');
      if (btn) {
        btn.textContent = choosing
          ? "Cancel Breakthrough targeting"
          : B.tsCaptainUsed
            ? "Breakthrough used"
            : "Breakthrough · 2 energy";
        btn.disabled = !!(B.tsCaptainUsed || (!choosing && B.energy < 2));
      }
      const note = document.createElement("div");
      note.className = "ts-breakthrough-note";
      note.textContent = choosing
        ? "Choose a formation slot to mark for Breakthrough."
        : Number.isInteger(B.tsBreakthroughSlot)
          ? "Breakthrough: position " +
            (B.tsBreakthroughSlot + 1) +
            " ignores Guard; takes double damage from all sources."
          : "Breakthrough: choose one formation slot (2 energy, once per battle).";
      panel.append(note);
    }
    const slots = [...document.querySelectorAll(".battle .allied-formation .formation-slot")];
    slots.forEach((el, i) => {
      const slot =
        Number.isFinite(Number(el.dataset.slot)) && el.dataset.slot !== undefined
          ? Number(el.dataset.slot)
          : i;
      el.classList.toggle("ts-breakthrough-marked", slot === B.tsBreakthroughSlot);
      el.classList.toggle("ts-breakthrough-pick", choosing);
      if (choosing) el.title = "Mark position " + (slot + 1) + " for Breakthrough";
    });
    return result;
  };
  document.addEventListener(
    "click",
    function (e) {
      if (!choosing || !isDrill()) return;
      const el = e.target.closest(".battle .allied-formation .formation-slot");
      if (!el) return;
      const slots = [...document.querySelectorAll(".battle .allied-formation .formation-slot")];
      const slot = el.dataset.slot !== undefined ? Number(el.dataset.slot) : slots.indexOf(el);
      if (!Number.isInteger(slot) || slot < 0 || slot > 5) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      B.energy -= 2;
      B.tsCaptainUsed = true;
      B.tsBreakthroughSlot = slot;
      choosing = false;
      addLog("Drillmaster marks position " + (slot + 1) + " for Breakthrough.");
      renderBattle();
    },
    true,
  );
  const oldTarget = window.enemyTarget;
  window.enemyTarget = function (i) {
    if (!isDrill() || !Number.isInteger(B.tsBreakthroughSlot) || targeting || attack === null)
      return oldTarget.apply(this, arguments);
    const u = B.allies[attack];
    if (!u || !u.ready || u.slot !== B.tsBreakthroughSlot) return oldTarget.apply(this, arguments);
    const foe = i >= 0 ? B.foes[i] : null;
    if (i >= 0 && !foe) return oldTarget.apply(this, arguments);
    const amount = effectiveAttack(u);
    if (i < 0) {
      B.enemy -= amount;
    } else {
      hitAllyFromEnemy(foe, u, Math.max(0, foe.atk));
      hitEnemyWithDevour(u, foe, amount);
    }
    u.ready = false;
    attack = null;
    addLog(C[u.cardId || u.id].name + " uses Breakthrough: ignores Guard" + (foe ? " and takes double damage." : "."));
    cleanup();
    if (typeof tone === "function") tone();
    if (!checkEnd()) renderBattle();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-breakthrough-all-damage-ai-priority
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const isMarked = function (u) {
    return !!(
      B &&
      R &&
      R.company === 0 &&
      R.captain === 2 &&
      u &&
      Number.isInteger(B.tsBreakthroughSlot) &&
      u.slot === B.tsBreakthroughSlot &&
      B.allies.includes(u)
    );
  };
  // Centralized unit damage covers enemy attacks, Charge, deployment effects, hazards and retaliation.
  const previousDamage = tsDamageUnit;
  tsDamageUnit = function (u, amount) {
    return previousDamage.call(this, u, isMarked(u) ? amount * 2 : amount);
  };
  // Enemy AI prioritizes the vulnerable marked formation slot unless a Guard unit blocks it.
  if (typeof targetFor === "function") {
    const previousTarget = targetFor;
    targetFor = function (f) {
      if (B && Array.isArray(B.allies)) {
        const guards = B.allies.filter((u) => u.hp > 0 && unitGuard(u));
        if (!guards.length) {
          const marked = B.allies.find((u) => u.hp > 0 && isMarked(u));
          if (marked) return marked;
        }
      }
      return previousTarget.apply(this, arguments);
    };
  }
})();

/* ════════════════════════════════════════════════════════════════════
   ts-breakthrough-special-attack-animation
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const original = window.enemyTarget;
  let busy = false;
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const center = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  window.enemyTarget = function (i) {
    if (busy) return;
    if (
      !B ||
      !R ||
      R.company !== 0 ||
      R.captain !== 2 ||
      !Number.isInteger(B.tsBreakthroughSlot) ||
      targeting ||
      attack === null
    )
      return original.apply(this, arguments);
    const unit = B.allies[attack];
    if (!unit || !unit.ready || unit.slot !== B.tsBreakthroughSlot) return original.apply(this, arguments);
    const defender = i >= 0 ? B.foes[i] : null;
    if (i >= 0 && !defender) return original.apply(this, arguments);
    const animations =
      typeof O !== "undefined" &&
      O.turnAnimations !== false &&
      !O.motion &&
      !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!animations) return original.apply(this, arguments);
    const args = arguments,
      ctx = this,
      run = B,
      attacker = unit;
    const slotEl = [...document.querySelectorAll(".battle .allied-formation .formation-slot")][unit.slot];
    const foeEl = defender
      ? [...document.querySelectorAll(".battle .enemy-formation .formation-slot")][defender.slot]
      : document.querySelector(
          ".battle .enemy-panel .commander-portrait,.battle .enemy-panel img,.battle .enemy-commander img",
        );
    const from = center(slotEl) || { x: innerWidth * 0.35, y: innerHeight * 0.65 };
    const to = center(foeEl) || { x: innerWidth * 0.77, y: innerHeight * 0.22 };
    const damage = effectiveAttack(unit);
    busy = true;
    (async () => {
      const layer = document.createElement("div");
      layer.className = "ts-bt-fx";
      try {
        const banner = document.createElement("div");
        banner.className = "ts-bt-banner";
        banner.textContent = "BREAKTHROUGH";
        layer.appendChild(banner);
        const card = document.createElement("div");
        card.className = "ts-bt-card";
        card.style.left = from.x + "px";
        card.style.top = from.y + "px";
        const art = typeof CARD_ART !== "undefined" ? CARD_ART[unit.cardId] || CARD_ART[unit.id] : null;
        if (art) {
          const img = document.createElement("img");
          img.src = art;
          card.appendChild(img);
        }
        layer.appendChild(card);
        const flash = document.createElement("div");
        flash.className = "ts-bt-flash";
        flash.style.left = to.x + "px";
        flash.style.top = to.y + "px";
        layer.appendChild(flash);
        document.body.appendChild(layer);
        await pause(130);
        card.style.left = to.x + "px";
        card.style.top = to.y + "px";
        card.style.transform = "translate(-50%,-50%) scale(1.35) rotate(-9deg)";
        await pause(480);
        flash.classList.add("hit");
        const number = document.createElement("div");
        number.className = "ts-bt-damage";
        number.style.left = to.x + "px";
        number.style.top = to.y - 48 + "px";
        number.textContent = "⚔ " + damage;
        layer.appendChild(number);
        await pause(420);
      } catch (err) {
        console.error("Breakthrough animation:", err);
      } finally {
        layer.remove();
        busy = false;
      }
      if (B === run && B.allies.includes(attacker) && attacker.ready) original.apply(ctx, args);
    })();
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-drillmaster-clickable-ability-card
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const prior = window.renderBattle;
  window.renderBattle = function () {
    const result = prior.apply(this, arguments);
    if (!B || !R || R.company !== 0 || R.captain !== 2) return result;
    const panel = document.querySelector(".battle .ts-cap-panel");
    if (!panel) return result;
    panel.classList.add("ts-drill-clickable");
    panel.setAttribute("role", "button");
    panel.setAttribute("tabindex", "0");
    const disabled = !!(B.tsCaptainUsed || B.energy < 2);
    panel.classList.toggle("ts-drill-disabled", disabled);
    panel.setAttribute("aria-disabled", String(disabled));
    let cost = panel.querySelector(".ts-drill-cost");
    if (!cost) {
      cost = document.createElement("span");
      cost.className = "ts-drill-cost";
      panel.prepend(cost);
    }
    cost.textContent = "⚡ 2 energy";
    let summary = panel.querySelector(".ts-drill-summary");
    if (!summary) {
      summary = document.createElement("div");
      summary.className = "ts-drill-summary";
      panel.append(summary);
    }
    summary.textContent =
      "Train the next position (+1 attack). Breakthrough: ignore Guard, but take double damage.";
    let detail = panel.querySelector(".ts-drill-tooltip");
    if (!detail) {
      detail = document.createElement("div");
      detail.className = "ts-drill-tooltip";
      panel.append(detail);
    }
    detail.textContent =
      "Rotating Training: At turn start, give +1 attack to the unit in positions 1 through 6 in order, then repeat. Empty positions receive no bonus. Breakthrough (2 energy, once per battle): Mark a formation position. Its unit ignores Guard when attacking, but takes double damage from all sources. Enemies prioritize that position unless Guard protects it.";

    let hint = panel.querySelector(".ts-drill-action");
    if (!hint) {
      hint = document.createElement("span");
      hint.className = "ts-drill-action";
      panel.append(hint);
    }
    hint.textContent = B.tsCaptainUsed
      ? "Breakthrough used"
      : B.energy < 2
        ? "Not enough energy"
        : "Click to activate Breakthrough";
    const activate = () => {
      if (!B || B.tsCaptainUsed || B.energy < 2) return;
      window.tsCaptainPower();
    };
    panel.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      activate();
    });
    panel.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-finite-enemy-health-recovery
   ════════════════════════════════════════════════════════════════════ */
(function () {
  function repair() {
    if (typeof B === "undefined" || !B) return;
    if (!Number.isFinite(B.enemy)) {
      const cap = Number(B.enemyMax);
      B.enemy = Number.isFinite(cap) && cap > 0 ? cap : 1;
      B.ritualBonus = 0;
      if (typeof addLog === "function") addLog("Enemy commander health recovered from an invalid value.");
    }
    if (!Number.isFinite(Number(B.ritualBonus))) B.ritualBonus = 0;
  }
  const priorRender = window.renderBattle;
  window.renderBattle = function () {
    repair();
    return priorRender.apply(this, arguments);
  };
  const priorCheck = window.checkEnd;
  window.checkEnd = function () {
    repair();
    return priorCheck.apply(this, arguments);
  };
  const priorTarget = window.enemyTarget;
  window.enemyTarget = function (i) {
    repair();
    const result = priorTarget.apply(this, arguments);
    repair();
    return result;
  };
  repair();
})();

/* ════════════════════════════════════════════════════════════════════
   ts-persistent-hand-label
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const prev = window.renderBattle;
  window.renderBattle = function () {
    const v = prev.apply(this, arguments);
    const el = document.querySelector(".battle .hand");
    if (el && !document.querySelector(".battle .ts-hand-rule")) {
      const label = document.createElement("div");
      label.className = "ts-hand-rule";
      label.textContent = "Persistent hand · Draw 2 per turn · Maximum 6 cards";
      document.querySelector(".battle .ts-pile-rail")?.prepend(label);
    }
    return v;
  };
})();
