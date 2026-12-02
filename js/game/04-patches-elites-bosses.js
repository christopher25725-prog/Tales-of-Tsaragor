/* Tales of Tsaragor — js/game/04-patches-elites-bosses.js
   Elite fates, elite portraits and signature art, the Act I boss rework and art, trinket art v1, rarity frames, captain layout, heirloom art, recruitable elites, named character art.
   Part 4 of 20. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 7104–9305 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-elite-fates-rework-v2
   ════════════════════════════════════════════════════════════════════ */
/* 24 named elites / 8 per act; exclusive Recruit / Spare / Kill choices. */
(function () {
  window.tsEliteRoster = null;
  const roster = [
    {
      id: "garran",
      act: 0,
      name: "Garran Vale, the Tollbreaker",
      short: "Garran Vale",
      portrait: "tollguard",
      base: "guard",
      plan: [["tollguard"], ["marauder"], ["slinger", "cutpurse"]],
      kind: "enforcers",
      hp: 28,
      link: "Mara Vesk · old oath",
      lore: TS_DATA.elites.garran.bio,
      quest: "Win two more battles with Garran Vale in your company.",
      trinket: "Garran Vale’s War Token",
    },
    {
      id: "maela",
      act: 0,
      name: "Maela Blackroad, the Snare Queen",
      short: "Maela Blackroad",
      portrait: "road_trapper",
      base: "archer",
      plan: [
        ["road_trapper", "poacher"],
        ["knife_runner", "slinger"],
        ["cutthroat_captain", "cutpurse"],
      ],
      kind: "enforcers",
      hp: 30,
      link: "Blackroad smugglers · stolen provisions",
      lore: TS_DATA.elites.maela.bio,
      quest: "Win two more battles with Maela Blackroad in your company.",
      trinket: "Maela Blackroad’s War Token",
    },
    {
      id: "orric",
      act: 0,
      name: "Orric Ironhand, the Gatekeeper",
      short: "Orric Ironhand",
      portrait: "tollguard",
      base: "guard",
      plan: [
        ["tollguard", "surgeon"],
        ["tollguard", "marauder"],
        ["road_trapper", "cutthroat_captain"],
      ],
      kind: "enforcers",
      hp: 32,
      link: "Garran Vale · disputed tolls",
      lore: TS_DATA.elites.orric.bio,
      quest: "Win two more battles with Orric Ironhand in your company.",
      trinket: "Orric Ironhand’s War Token",
    },
    {
      id: "rusk",
      act: 0,
      name: "Rusk the Unpaid",
      short: "Rusk the Unpaid",
      portrait: "marauder",
      base: "recruit",
      plan: [
        ["marauder", "cutpurse"],
        ["slinger", "knife_runner"],
        ["tollguard", "marauder"],
      ],
      kind: "enforcers",
      hp: 34,
      link: "The Recruiter · former levy",
      lore: TS_DATA.elites.rusk.bio,
      quest: "Win two more battles with Rusk the Unpaid in your company.",
      trinket: "Rusk the Unpaid’s War Token",
    },
    {
      id: "hessa",
      act: 0,
      name: "Hessa Crowmark, the Scout",
      short: "Hessa Crowmark",
      portrait: "poacher",
      base: "archer",
      plan: [
        ["poacher", "slinger"],
        ["road_trapper", "cutpurse"],
        ["knife_runner", "poacher"],
      ],
      kind: "enforcers",
      hp: 36,
      link: "Nara Fen · hunting trails",
      lore: TS_DATA.elites.hessa.bio,
      quest: "Win two more battles with Hessa Crowmark in your company.",
      trinket: "Hessa Crowmark’s War Token",
    },
    {
      id: "bram",
      act: 0,
      name: "Bram Redknife, the Deserter",
      short: "Bram Redknife",
      portrait: "knife_runner",
      base: "rider",
      plan: [
        ["knife_runner", "cutpurse"],
        ["marauder", "slinger"],
        ["cutthroat_captain", "knife_runner"],
      ],
      kind: "enforcers",
      hp: 38,
      link: "Blackroad Ambushers · rival",
      lore: TS_DATA.elites.bram.bio,
      quest: "Win two more battles with Bram Redknife in your company.",
      trinket: "Bram Redknife’s War Token",
    },
    {
      id: "ysolda",
      act: 0,
      name: "Ysolda the Quartermaster",
      short: "Ysolda the Quartermaster",
      portrait: "surgeon",
      base: "standard",
      plan: [
        ["surgeon", "tollguard"],
        ["slinger", "marauder"],
        ["road_trapper", "surgeon"],
      ],
      kind: "enforcers",
      hp: 40,
      link: "Faraday · unpaid debts",
      lore: TS_DATA.elites.ysolda.bio,
      quest: "Win two more battles with Ysolda the Quartermaster in your company.",
      trinket: "Ysolda the Quartermaster’s War Token",
    },
    {
      id: "corven",
      act: 0,
      name: "Corven Pike, the Road Marshal",
      short: "Corven Pike",
      portrait: "cutthroat_captain",
      base: "veteran",
      plan: [
        ["cutthroat_captain", "tollguard"],
        ["marauder", "poacher"],
        ["slinger", "cutpurse"],
      ],
      kind: "enforcers",
      hp: 42,
      link: "Toll Captain · former officer",
      lore: TS_DATA.elites.corven.bio,
      quest: "Win two more battles with Corven Pike in your company.",
      trinket: "Corven Pike’s War Token",
    },
    {
      id: "sereth",
      act: 1,
      name: "Sereth, the Cinder Confessor",
      short: "Sereth",
      portrait: "ashpike",
      base: "acolyte",
      plan: [["bannerman"], ["ashpike"], ["asharcher", "warhound"]],
      kind: "warcry",
      hp: 36,
      link: "Isel of the Ash Choir · contested rites",
      lore: TS_DATA.elites.sereth.bio,
      quest: "Win two more battles with Sereth in your company.",
      trinket: "Sereth’s War Token",
    },
    {
      id: "dorran",
      act: 1,
      name: "Dorran Ashshield, the Bulwark",
      short: "Dorran Ashshield",
      portrait: "shieldwall",
      base: "guard",
      plan: [
        ["shieldwall", "ashpike"],
        ["bannerman", "ashen_sergeant"],
        ["arbalest", "field_medic"],
      ],
      kind: "warcry",
      hp: 38,
      link: "Ashen Pike Square · defensive line",
      lore: TS_DATA.elites.dorran.bio,
      quest: "Win two more battles with Dorran Ashshield in your company.",
      trinket: "Dorran Ashshield’s War Token",
    },
    {
      id: "kestrel",
      act: 1,
      name: "Kestrel Greyfield, the Sapper",
      short: "Kestrel Greyfield",
      portrait: "sapper",
      base: "archer",
      plan: [
        ["sapper", "war_drummer"],
        ["arbalest", "asharcher"],
        ["shieldwall", "ashen_sergeant"],
      ],
      kind: "warcry",
      hp: 40,
      link: "Greyfield sappers · lost workshop",
      lore: TS_DATA.elites.kestrel.bio,
      quest: "Win two more battles with Kestrel Greyfield in your company.",
      trinket: "Kestrel Greyfield’s War Token",
    },
    {
      id: "mirelle",
      act: 1,
      name: "Mirelle of the Last Banner",
      short: "Mirelle of the Last Banner",
      portrait: "bannerman",
      base: "standard",
      plan: [
        ["bannerman", "ashpike"],
        ["war_drummer", "asharcher"],
        ["shieldwall", "bannerman"],
      ],
      kind: "warcry",
      hp: 42,
      link: "Unpaid Company · broken standard",
      lore: TS_DATA.elites.mirelle.bio,
      quest: "Win two more battles with Mirelle of the Last Banner in your company.",
      trinket: "Mirelle of the Last Banner’s War Token",
    },
    {
      id: "varric",
      act: 1,
      name: "Rimefang, the Packbreaker",
      short: "Rimefang",
      portrait: "wolf",
      base: "wolf",
      plan: [
        ["wolf", "handler"],
        ["warhound", "wolf"],
        ["ts_beast_alpha", "wolf"],
      ],
      kind: "warcry",
      hp: 44,
      link: "The Red-Maw Pack · broken hunting horns",
      lore: "Rimefang is an enormous ash-grey wolf with a split muzzle and a mane of old scars. He leads the Red-Maw Pack through the ruined war roads, answering only to the oldest hunters of the wild.",
      quest: "Win two more battles with Rimefang in your company.",
      trinket: "Rimefang’s Fang",
    },
    {
      id: "tamsin",
      act: 1,
      name: "Tamsin Bloodledger, the Paymaster",
      short: "Tamsin Bloodledger",
      portrait: "ashen_sergeant",
      base: "recruit",
      plan: [
        ["ashen_sergeant", "warhound"],
        ["bannerman", "ashpike"],
        ["asharcher", "war_drummer"],
      ],
      kind: "warcry",
      hp: 46,
      link: "The Recruiter · unpaid levies",
      lore: TS_DATA.elites.tamsin.bio,
      quest: "Win two more battles with Tamsin Bloodledger in your company.",
      trinket: "Tamsin Bloodledger’s War Token",
    },
    {
      id: "halvek",
      act: 1,
      name: "Grond, the Scarred Bear",
      short: "Grond",
      portrait: "bear",
      base: "bear",
      plan: [
        ["bear", "handler"],
        ["warhound", "wolf"],
        ["bear", "ts_beast_tamer"],
      ],
      kind: "warcry",
      hp: 48,
      link: "The Old Den · wounded beasts",
      lore: "Grond is a gigantic battle-scarred brown bear, marked by old spearheads and a torn ear. Beastmasters once healed him after a siege; now he guards their wounded and crushes anyone who threatens his den.",
      quest: "Win two more battles with Grond in your company.",
      trinket: "Grond’s Claw",
    },
    {
      id: "edris",
      act: 1,
      name: "Edris Flint, the Pikewarden",
      short: "Edris Flint",
      portrait: "ashpike",
      base: "veteran",
      plan: [
        ["ashpike", "shieldwall"],
        ["ashen_sergeant", "war_drummer"],
        ["arbalest", "ashpike"],
      ],
      kind: "warcry",
      hp: 50,
      link: "Drillmaster · disputed doctrine",
      lore: TS_DATA.elites.edris.bio,
      quest: "Win two more battles with Edris Flint in your company.",
      trinket: "Edris Flint’s War Token",
    },
    {
      id: "veska",
      act: 2,
      name: "Veska Thorn, the Bell-Hunter",
      short: "Veska Thorn",
      portrait: "penitent",
      base: "handler",
      plan: [["choir"], ["penitent"], ["abomination", "shade"]],
      kind: "procession",
      hp: 44,
      link: "Nara Fen · former hunting companion",
      lore: TS_DATA.elites.veska.bio,
      quest: "Win two more battles with Veska Thorn in your company.",
      trinket: "Veska Thorn’s War Token",
    },
    {
      id: "motherwax",
      act: 2,
      name: "Mother Wax, the Candlekeeper",
      short: "Mother Wax",
      portrait: "wax_martyr",
      base: "acolyte",
      plan: [
        ["choir", "wax_martyr"],
        ["choir", "reliquary_keeper"],
        ["confessor", "hollow_novice"],
      ],
      kind: "procession",
      hp: 46,
      link: "Waxen Choir · forbidden rites",
      lore: TS_DATA.elites.motherwax.bio,
      quest: "Win two more battles with Mother Wax in your company.",
      trinket: "Mother Wax’s War Token",
    },
    {
      id: "othren",
      act: 2,
      name: "Othren the Flesh-Stitcher",
      short: "Othren the Flesh-Stitcher",
      portrait: "flesh_stitcher",
      base: "horror",
      plan: [
        ["flesh_stitcher", "penitent"],
        ["reliquary_keeper", "shade"],
        ["silent_executioner", "choir"],
      ],
      kind: "procession",
      hp: 48,
      link: "Procession of Stitched Flesh · victims",
      lore: TS_DATA.elites.othren.bio,
      quest: "Win two more battles with Othren the Flesh-Stitcher in your company.",
      trinket: "Othren the Flesh-Stitcher’s War Token",
    },
    {
      id: "sistervale",
      act: 2,
      name: "Sister Vale, the Hollow Cantor",
      short: "Sister Vale",
      portrait: "choir",
      base: "standard",
      plan: [
        ["choir", "hollow_novice"],
        ["confessor", "shade"],
        ["choir", "penitent"],
      ],
      kind: "procession",
      hp: 50,
      link: "Bellbound Procession · choir",
      lore: TS_DATA.elites.sistervale.bio,
      quest: "Win two more battles with Sister Vale in your company.",
      trinket: "Sister Vale’s War Token",
    },
    {
      id: "pale",
      act: 2,
      name: "The Pale Confessor",
      short: "The Pale Confessor",
      portrait: "confessor",
      base: "acolyte",
      plan: [
        ["confessor", "penitent"],
        ["wax_martyr", "shade"],
        ["silent_executioner", "choir"],
      ],
      kind: "procession",
      hp: 52,
      link: "Isel of the Ash Choir · heresy",
      lore: TS_DATA.elites.pale.bio,
      quest: "Win two more battles with The Pale Confessor in your company.",
      trinket: "The Pale Confessor’s War Token",
    },
    {
      id: "rhett",
      act: 2,
      name: "Rhett the Gravebound",
      short: "Rhett the Gravebound",
      portrait: "silent_executioner",
      base: "veteran",
      plan: [
        ["silent_executioner", "shade"],
        ["penitent", "hollow_novice"],
        ["abomination", "confessor"],
      ],
      kind: "procession",
      hp: 54,
      link: "Abbey Watchers · fallen comrades",
      lore: TS_DATA.elites.rhett.bio,
      quest: "Win two more battles with Rhett the Gravebound in your company.",
      trinket: "Rhett the Gravebound’s War Token",
    },
    {
      id: "alwen",
      act: 2,
      name: "Alwen of the Reliquary",
      short: "Alwen of the Reliquary",
      portrait: "reliquary_keeper",
      base: "guard",
      plan: [
        ["reliquary_keeper", "choir"],
        ["wax_martyr", "penitent"],
        ["flesh_stitcher", "shade"],
      ],
      kind: "procession",
      hp: 56,
      link: "Waxen Choir · relics",
      lore: TS_DATA.elites.alwen.bio,
      quest: "Win two more battles with Alwen of the Reliquary in your company.",
      trinket: "Alwen of the Reliquary’s War Token",
    },
    {
      id: "penitent",
      act: 2,
      name: "The Last Penitent",
      short: "The Last Penitent",
      portrait: "hollow_novice",
      base: "recruit",
      plan: [
        ["hollow_novice", "penitent"],
        ["choir", "shade"],
        ["abomination", "hollow_novice"],
      ],
      kind: "procession",
      hp: 58,
      link: "The Bellbound Procession · lost name",
      lore: TS_DATA.elites.penitent.bio,
      quest: "Win two more battles with The Last Penitent in your company.",
      trinket: "The Last Penitent’s War Token",
    },
  ];
  window.tsEliteRoster = roster;
  const tsEliteAbilityData = [
    [
      "Rallying Presence",
      "Deploy: Give another allied unit +1 attack.",
      "War Standard",
      "At battle start, your first allied unit gains +1 attack.",
    ],
    [
      "Ambush Expert",
      "Deploy: Deal 2 damage to the enemy commander.",
      "Snare Kit",
      "At battle start, deal 2 damage to the enemy commander.",
    ],
    [
      "Hold the Line",
      "Deploy: Gain 3 Armor on this unit.",
      "Iron Seal",
      "Give your first deployed unit 3 Armor.",
    ],
    [
      "Levy Master",
      "Deploy: Add a Recruit to your hand (if there is room).",
      "Levy Ledger",
      "At battle start, add a Recruit to your hand.",
    ],
    ["Pathfinder", "Deploy: Draw 1 card.", "Scout’s Compass", "At battle start, draw 1 card."],
    [
      "Cutthroat",
      "Deploy: Gain +2 attack if another ally is present.",
      "Red Knife",
      "At battle start, your first allied unit gains +2 attack.",
    ],
    [
      "Field Provisioner",
      "Deploy: Heal your commander for 3.",
      "Supply Satchel",
      "At battle start, heal your commander for 3.",
    ],
    [
      "Veteran Discipline",
      "Deploy: Give the ally in the nearest adjacent slot +1 attack and +1 health.",
      "Marshal’s Baton",
      "At battle start, your first allied unit gains +1 attack and +1 health.",
    ],
    [
      "Cinder Sermon",
      "Deploy: Deal 2 damage to the enemy commander.",
      "Cinder Censer",
      "At battle start, deal 2 damage to the enemy commander.",
    ],
    [
      "Shield Doctrine",
      "Deploy: Gain 3 Armor on this unit.",
      "Ashen Bulwark",
      "Give your first deployed unit 3 Armor.",
    ],
    [
      "Saboteur",
      "Deploy: Deal 2 damage to the enemy commander.",
      "Sapper’s Fuse",
      "At battle start, deal 2 damage to the enemy commander.",
    ],
    [
      "Last Banner",
      "Deploy: Give another allied unit +1 attack.",
      "Torn Standard",
      "At battle start, your first allied unit gains +1 attack.",
    ],
    [
      "Pack Ferocity",
      "Deploy: Gain +2 attack if another ally is present.",
      "Rimefang’s Fang",
      "At battle start, your first allied unit gains +2 attack.",
    ],
    [
      "Paid in Blood",
      "Deploy: Add a Recruit to your hand (if there is room).",
      "Blood Ledger",
      "At battle start, add a Recruit to your hand.",
    ],
    [
      "Den Guardian",
      "Deploy: Heal your commander for 3.",
      "Grond’s Claw",
      "At battle start, heal your commander for 3.",
    ],
    [
      "Pike Formation",
      "Deploy: Give the ally in the nearest adjacent slot +1 attack and +1 health.",
      "Pikewarden’s Pin",
      "At battle start, your first allied unit gains +1 attack and +1 health.",
    ],
    ["Bell Tracker", "Deploy: Draw 1 card.", "Hunter’s Bell", "At battle start, draw 1 card."],
    [
      "Wax Offering",
      "Deploy: Heal your commander for 3.",
      "Waxen Reliquary",
      "At battle start, heal your commander for 3.",
    ],
    [
      "Stitched Resilience",
      "Deploy: Gain 3 Armor on this unit.",
      "Stitching Needle",
      "Give your first deployed unit 3 Armor.",
    ],
    [
      "Hollow Hymn",
      "Deploy: Give another allied unit +1 attack.",
      "Choir Mask",
      "At battle start, your first allied unit gains +1 attack.",
    ],
    [
      "Confession",
      "Deploy: Deal 2 damage to the enemy commander.",
      "Confessor’s Seal",
      "At battle start, deal 2 damage to the enemy commander.",
    ],
    [
      "Grave Discipline",
      "Deploy: Gain +2 attack if another ally is present.",
      "Grave Iron",
      "At battle start, your first allied unit gains +2 attack.",
    ],
    ["Relic Keeper", "Deploy: Draw 1 card.", "Reliquary Key", "At battle start, draw 1 card."],
    [
      "Unending Penitence",
      "Deploy: Add a Recruit to your hand (if there is room).",
      "Penitent’s Cord",
      "At battle start, add a Recruit to your hand.",
    ],
  ];
  roster.forEach((e, i) => {
    const [ability, effect, heirloom, heirloomEffect] = tsEliteAbilityData[i];
    Object.assign(e, { ability, effect, heirloom, heirloomEffect });
  });
  Object.assign(
    roster.find((e) => e.id === "orric"),
    {
      ability: "Shield Oath",
      effect:
        "Deploy: Give another allied unit Guard and 2 Armor. When Orric kills a unit, he gains +1 maximum Health for the rest of the run (up to +5).",
    },
  );
  roster.find((e) => e.id === "garran").ability = "Rally the Guard";
  const oldById = { garran: "garran_vale", sereth: "sereth_cinder", veska: "veska_thorn" };
  const oldRelic = { garran: "garran_chain", sereth: "sereth_censer", veska: "veska_bell" };
  const pools = [[], [], []];
  for (const e of roster) {
    e.card = oldById[e.id] || "ts_elite_" + e.id;
    e.relic = oldRelic[e.id] || "ts_token_" + e.id;
    e.rule =
      e.act === 0
        ? "The commander uses road ambushes and rotating mercenary formations."
        : e.act === 1
          ? "Every third enemy turn, surviving enemies gain +1 attack."
          : "Every third enemy turn, lose 1 health for each living Chorister.";
    pools[e.act].push(e);
    if (!oldById[e.id]) {
      const base = C[e.base] || C.veteran;
      const atk = Math.max(1, (base.atk || 2) + (e.act === 2 ? 1 : 0));
      const hp = Math.max(3, (base.hp || 4) + 1);
      troop(
        e.card,
        e.name,
        Math.min(5, Math.max(2, base.cost || 2)),
        atk,
        hp,
        base.img || "soldier",
        e.id === "varric" || e.id === "halvek" ? "beast" : base.role || "infantry",
        {
          rare: true,
          named: true,
          guard: !!base.guard,
          entry: "tsEliteEffect",
          text: e.effect.replace(/^Deploy:\s*/, ""),
        },
      );
      CARD_LORE[e.card] = e.lore + " " + e.link;
      CARD_ART[e.card] = EMBEDDED_ASSETS[e.portrait] || CARD_ART[e.base] || CARD_ART.veteran;
      T[e.relic] = { name: e.heirloom, text: e.heirloomEffect, rare: true };
    }
  }
  Object.assign(C.ts_elite_orric, { cost: 1, atk: 1, hp: 2, guard: false });
  // Every named elite has a distinct, implemented deployment effect and heirloom.
  for (const e of roster) {
    if (C[e.card]) {
      C[e.card].text = e.effect.replace(/^Deploy:\s*/, "");
      C[e.card].entry = "tsEliteEffect";
      C[e.card].named = true;
    }
    if (T[e.relic]) {
      T[e.relic].name = e.heirloom;
      T[e.relic].text = e.heirloomEffect;
    }
  }
  const tsOriginalSummon = summon;
  summon = function (id) {
    const ok = tsOriginalSummon(id);
    if (!ok || !B) return ok;
    const e = roster.find((x) => x.card === id);
    if (!e) return ok;
    if (C[id]?.tsV2Base) return ok;
    const u = B.allies[B.allies.length - 1];
    const index = roster.indexOf(e),
      mode = index % 8;
    const other = B.allies.filter((x) => x !== u);
    if (e.id === "garran") {
      u.atk += other.filter((ally) => ally.hp > 0 && unitGuard(ally)).length;
      if (other.some((ally) => ally.hp > 0 && ally.id === "mara_vesk")) {
        B.discard.push(...B.hand);
        B.hand = [];
        draw(3);
      }
    } else if (e.id === "orric") {
      if (other.some((ally) => ally.hp > 0)) (B.orricDeployQueue ??= []).push(u.uid);
    } else if (mode === 0 || (mode === 3 && index === 11) || (mode === 3 && index === 19)) {
      if (other.length) other[0].atk += 1;
    } else if ([1, 8, 10, 20].includes(index)) {
      B.enemy = Math.max(0, B.enemy - 2);
    } else if ([2, 9, 18].includes(index)) {
      tsGrantArmor(3, u);
    } else if ([3, 13, 23].includes(index)) {
      if (B.hand.length < HAND_MAX) B.hand.push("recruit");
    } else if ([4, 16, 22].includes(index)) {
      draw(1);
    } else if ([5, 12, 21].includes(index)) {
      if (other.length) u.atk += 2;
    } else if ([6, 14, 17].includes(index)) {
      B.hp = Math.min(R.max, B.hp + 3);
    } else if ([7, 15].includes(index)) {
      const adjacent = other.filter((x) => Math.abs(x.slot - u.slot) === 1)[0];
      if (adjacent) {
        adjacent.atk++;
        adjacent.hp++;
        adjacent.max++;
      }
    } else if ([11, 19].includes(index)) {
      if (other.length) other[0].atk++;
    }
    addLog(e.short + ": " + e.ability);
    return ok;
  };
  const tsOriginalBattleStart = beginBattle;
  beginBattle = function () {
    tsOriginalBattleStart();
    if (!B || !R) return;
    for (const e of roster) {
      continue; // heirloom effects now live in ts-trinkets-v2
      const i = roster.indexOf(e),
        m = i;
      if ([0, 11, 19].includes(m)) {
        B.tsEliteFirstUnitBuff = (B.tsEliteFirstUnitBuff || []).concat("attack1");
      } else if ([1, 8, 10, 20].includes(m)) B.enemy = Math.max(1, B.enemy - 2);
      else if ([2, 9, 18].includes(m)) tsGrantArmor(3);
      else if ([3, 13, 23].includes(m)) {
        if (B.hand.length < HAND_MAX) B.hand.push("recruit");
      } else if ([4, 16, 22].includes(m)) draw(1);
      else if ([5, 12, 21].includes(m))
        B.tsEliteFirstUnitBuff = (B.tsEliteFirstUnitBuff || []).concat("attack2");
      else if ([6, 14, 17].includes(m)) B.hp = Math.min(R.max, B.hp + 3);
      else if ([7, 15].includes(m)) B.tsEliteFirstUnitBuff = (B.tsEliteFirstUnitBuff || []).concat("both1");
    }
    renderBattle();
  };
  // Apply first-unit heirloom buffs when the first ally is actually deployed.
  const tsEliteSummonWithAbility = summon;
  summon = function (id) {
    const ok = tsEliteSummonWithAbility(id);
    if (ok && B?.allies?.length === 1 && B.tsEliteFirstUnitBuff?.length) {
      const u = B.allies[0];
      for (const buff of B.tsEliteFirstUnitBuff) {
        if (buff === "attack1") u.atk++;
        if (buff === "attack2") u.atk += 2;
        if (buff === "both1") {
          u.atk++;
          u.hp++;
          u.max++;
        }
      }
      B.tsEliteFirstUnitBuff = [];
    }
    return ok;
  };
  const oldChoose = chooseEncounter;
  chooseEncounter = function () {
    if (!R?.active || R.active.type !== "elite") return oldChoose();
    if (R.active.encounter) return R.active.encounter;
    R.tsEliteSeen = R.tsEliteSeen || [];
    let available = pools[R.act].filter((e) => !R.tsEliteSeen.includes(e.id));
    if (!available.length) available = pools[R.act];
    const e = available[Math.floor(Math.random() * available.length)];
    R.tsEliteSeen.push(e.id);
    R.active.encounter = {
      name: e.name,
      hp: e.hp,
      plan: e.plan,
      rule: e.rule,
      kind: e.kind,
      champion: e.id,
      tsEliteFate: true,
    };
    save();
    return R.active.encounter;
  };
  const oldVictory = victory;
  victory = function () {
    const defeated = B?.encounter?.tsEliteFate ? roster.find((e) => e.id === B.encounter.champion) : null;
    oldVictory();
    if (!R) return;
    R.tsEliteFates = R.tsEliteFates || {};
    // Progress a recruit's personal obligation only after later victories.
    if (!R.tsEliteQuestProgress) R.tsEliteQuestProgress = {};
    for (const e of roster) {
      if (R.tsEliteFates[e.id] !== "recruit" || e.id === defeated?.id || R.tsEliteQuestProgress[e.id] >= 2)
        continue;
      const n = (R.tsEliteQuestProgress[e.id] || 0) + 1;
      R.tsEliteQuestProgress[e.id] = n;
      if (n === 2) {
        R.gold += 20;
        R.journal.push(e.short + " fulfilled their obligation. The company gains 20 gold.");
      }
    }
    if (defeated && R.reward) {
      R.reward.champion = defeated.id;
      R.reward.stage = "ts-elite-fate";
      R.reward.trinkets = [];
      save();
      showFate();
    } else save();
  };
  function showFate() {
    const e = roster.find((x) => x.id === R?.reward?.champion);
    if (!e) return;
    screen = "reward";
    header();
    $("#app").innerHTML =
      `<section class="selection ts-fate-screen"><small>ELITE DEFEATED · ONE FATE, ONE REWARD</small><h1>${e.name}</h1><p>${e.lore}</p><p><strong>Connection:</strong> ${e.link}</p><p>Choose their fate. You cannot claim another outcome for this character during this run.</p><div class="ts-fate-grid"><button class="primary" onclick="tsChooseEliteFate('recruit')"><b>RECRUIT</b><span>Add ${e.name} as a unique unit to your deck.</span><small>Personal obligation: ${e.quest} Reward: 20 gold.</small></button><button onclick="tsChooseEliteFate('spare')"><b>SPARE</b><span>Leave ${e.short} alive as a potential ally.</span><small>Their contacts provide 12 gold and 3 healing at your next battle.</small></button><button onclick="tsChooseEliteFate('kill')"><b>KILL · CLAIM HEIRLOOM</b><span>Take ${T[e.relic]?.name || e.trinket}.</span><small>${T[e.relic]?.text || "A unique relic."} Their story ends.</small></button></div></section>`;
  }
  window.tsChooseEliteFate = function (choice) {
    const e = roster.find((x) => x.id === R?.reward?.champion);
    if (!e || R.reward.stage !== "ts-elite-fate" || !["recruit", "spare", "kill"].includes(choice)) return;
    R.tsEliteFates = R.tsEliteFates || {};
    if (R.tsEliteFates[e.id]) return;
    R.tsEliteFates[e.id] = choice;
    if (choice === "recruit") {
      if (!R.deck.includes(e.card)) R.deck.push(e.card);
      discover(e.card);
      R.tsEliteQuestProgress = R.tsEliteQuestProgress || {};
      R.tsEliteQuestProgress[e.id] = 0;
      R.journal.push(e.name + " joined the company. " + e.quest);
    } else if (choice === "spare") {
      R.tsEliteAllies = (R.tsEliteAllies || 0) + 1;
      R.journal.push("Spared " + e.name + ". Their contacts promised aid on the next road.");
    } else {
      if (!R.trinkets.includes(e.relic)) R.trinkets.push(e.relic);
      M.seenTrinkets = M.seenTrinkets || [];
      if (!M.seenTrinkets.includes(e.relic)) M.seenTrinkets.push(e.relic);
      R.journal.push("Killed " + e.name + " and claimed " + T[e.relic].name + ".");
    }
    M.tsHeroes = M.tsHeroes || {};
    M.tsHeroes[e.id] = choice === "kill" ? "relic claimed" : choice === "spare" ? "spared" : "recruited";
    R.reward.champion = null;
    R.reward.stage = "card";
    save();
    rewards();
  };
  const oldRewards = rewards;
  rewards = function () {
    if (R?.reward?.stage === "ts-elite-fate") return showFate();
    return oldRewards();
  };
  const oldBegin = beginBattle;
  beginBattle = function () {
    oldBegin();
    if (!R || !B) return;
    const heals = 0;
    if (heals) B.hp = Math.min(R.max, B.hp + heals);
    if (R.tsEliteAllies > 0) {
      R.tsEliteAllies--;
      R.gold += 12;
      B.hp = Math.min(R.max, B.hp + 3);
      R.journal.push("A spared elite’s contacts delivered 12 gold and battlefield aid.");
      save();
    }
    if (heals || R.tsEliteAllies >= 0) renderBattle();
  };
  // Show the entire elite roster in the existing Heroes & Villains codex, with per-run outcomes.
  const oldCodex = codex;
  codex = function (tab = "cards") {
    if (tab !== "heroes") return oldCodex(tab);
    screen = "codex";
    header();
    const html =
      `<p>Eight named elite commanders per act. Their fate is exclusive: recruit, spare or kill. Recruitment unlocks a personal obligation; sparing grants future aid; killing yields a unique relic.</p>` +
      [0, 1, 2]
        .map(
          (act) =>
            `<h3>Act ${act + 1}</h3><div class="ts-roster-grid">${pools[act].map((e) => `<article><small>${R?.tsEliteFates?.[e.id] || M.tsHeroes?.[e.id] || "Undiscovered"}</small><h4>${e.name}</h4><div class="ts-elite-faction">${e.faction || "Unaffiliated"}</div><p class="ts-elite-lore">${e.lore}</p><p><b>Connection:</b> ${e.link}</p><div class="ts-elite-mechanics"><span class="ts-elite-deploy-label">Deploy</span><span class="ts-elite-mechanics-text">${e.effect.replace(/^Deploy:\s*/, "")}</span></div><p class="ts-elite-heirloom"><b>Heirloom · ${e.heirloom}</b><span>${e.heirloomEffect}</span></p><div class="ts-elite-deck"><b>Enemy deployment</b>${(e.deck || e.plan || []).map((wave, i) => "<p>Wave " + (i + 1) + ": " + wave.map((id) => C[id]?.name || id).join(" · ") + "</p>").join("")}</div><p><small>Recruit: unique unit + personal obligation · Spare: future aid · Kill: heirloom</small></p></article>`).join("")}</div>`,
        )
        .join("");
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Heroes & Villains</h2><div class="codex-tabs"><button onclick="codex('cards')">Cards</button><button onclick="codex('companies')">Companies & Captains</button><button onclick="codex('heroes')">Heroes & Villains</button></div>${html}`,
      true,
    );
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-hv-final-override
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const original = codex;
  const escapeHtml = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const originalMercs = [
    ["mara_vesk", "Mara Vesk, the Standardless", "Garran Vale · former comrade"],
    ["isel_ash", "Isel of the Ash Choir", "Sereth · disputed funeral rites"],
    ["torren_grey", "Torren Grey, the Last Shield", "The Forsaken · last surviving watch"],
    ["nara_fen", "Nara Fen, Wolf-Sister", "Veska Thorn · former hunting companion"],
  ];
  codex = function (tab = "cards") {
    if (tab !== "heroes") return original.apply(this, arguments);
    const roster = window.tsEliteRoster || [];
    const portrait = (id) => CARD_ART?.[id] || "";
    const art = (id) =>
      portrait(id)
        ? `<div class="ts-hv-art" style="background-image:url(&quot;${escapeHtml(portrait(id))}&quot;)"></div>`
        : "";
    const mercs = originalMercs
      .map(
        ([id, name, link]) =>
          `<article class="ts-hv-new-card">${art(id)}<small>Named mercenary</small><h3>${escapeHtml(name)}</h3><p>${escapeHtml(CARD_LORE?.[id] || "")}</p><p><b>Connections:</b> ${escapeHtml(link)}</p></article>`,
      )
      .join("");
    const elites = [0, 1, 2]
      .map(
        (act) =>
          `<h3>Act ${act + 1} · Named elites</h3><div class="ts-hv-new-grid">${roster
            .filter((e) => e.act === act)
            .map((e) => {
              const text = String(e.effect || "").replace(/^[^:]+:\s*/, "");
              const keyword = /^Deploy\s*:/i.test(e.effect || "")
                ? "Deploy"
                : /^Deathrattle\s*:/i.test(e.effect || "")
                  ? "Deathrattle"
                  : "";
              const wave = (e.deck || e.plan || [])
                .map(
                  (w, i) =>
                    `<p>Wave ${i + 1}: ${w.map((id) => escapeHtml(C[id]?.name || id)).join(" · ")}</p>`,
                )
                .join("");
              const outcome = R?.tsEliteFates?.[e.id] || M?.tsHeroes?.[e.id] || "Not yet encountered";
              return `<article class="ts-hv-new-card">${art(e.card || e.portrait)}<small>${escapeHtml(e.faction || "Unaffiliated")} · ${escapeHtml(outcome)}</small><h3>${escapeHtml(e.name)}</h3><p>${escapeHtml(e.lore)}</p><p><b>Connections:</b> ${escapeHtml(e.link)}</p><div class="ts-hv-rules"><b>Recruit ability</b><br>${keyword ? `<span class="ts-hv-keyword">${keyword}</span>` : ""}${escapeHtml(text)}</div><div class="ts-hv-relic"><b>Trinket · ${escapeHtml(e.heirloom || "")}</b><p>${escapeHtml(e.heirloomEffect || "")}</p></div><div class="ts-hv-deck"><b>Enemy encounter</b><p>${escapeHtml(e.rule)}</p>${wave}</div><small>Recruit · Spare · Kill</small></article>`;
            })
            .join("")}</div>`,
      )
      .join("");
    const stories = [
      ["Brakkus", "A former mercenary waterboy hunting Skrall and the comrades of his past."],
      ["Skrall the Ravager", "An axe-wielding mercenary bound to Draghul."],
      ["Khaled al-Kazim", "A guardsman in Basharra investigating earless victims."],
      ["Samir", "A wary guardsman investigating the same disappearances."],
    ]
      .map(
        ([n, l]) =>
          `<article class="ts-hv-new-card"><small>From the short stories · not recruitable</small><h3>${escapeHtml(n)}</h3><p>${escapeHtml(l)}</p></article>`,
      )
      .join("");
    screen = "codex";
    header();
    const tabs = [
      ["cards", "Cards"],
      ["companies", "Companies & Captains"],
      ["heroes", "Heroes & Villains"],
      ["trinkets", "Trinkets"],
      ["enemies", "Enemies"],
    ];
    const nav = `<div class="codex-tabs">${tabs.map(([id, label]) => `<button class="${id === "heroes" ? "active" : ""}" onclick="codex('${id}')">${label}</button>`).join("")}</div>`;
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex</h2>${nav}<p class="ts-hv-new-intro">Named mercenaries and 24 elite commanders. Each elite offers an exclusive choice: recruit their unit, spare them for future aid, or kill them for their personal trinket.</p><h3>Named mercenaries</h3><div class="ts-hv-new-grid">${mercs}</div>${elites}<h3>Figures from the stories</h3><div class="ts-hv-new-grid">${stories}</div>`,
      true,
    );
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-portraits-24-integrated
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const portraits = {
    garran: "assets/3c03e1c53f48.jpg",
    maela: "assets/995b64e50d23.jpg",
    orric: "assets/7100b9b7db4e.jpg",
    rusk: "assets/fb16e3eb4584.jpg",
    hessa: "assets/f6bc389881a9.jpg",
    bram: "assets/5e65878e435a.jpg",
    ysolda: "assets/2fc6af6c8bdf.jpg",
    corven: "assets/6f64995377ac.jpg",
    sereth: "assets/5f5ccec2b1dd.jpg",
    dorran: "assets/15617eafd4ac.jpg",
    kestrel: "assets/d809fe66ef1e.jpg",
    mirelle: "assets/71b511e3501a.jpg",
    varric: "assets/d63182a9a430.jpg",
    tamsin: "assets/4415b1059faa.jpg",
    halvek: "assets/a4b70ea74a7b.jpg",
    edris: "assets/8cd777f33a6d.jpg",
    veska: "assets/3c73f67db3e1.jpg",
    motherwax: "assets/8f8597df0124.jpg",
    othren: "assets/6ffd35b40e80.jpg",
    sistervale: "assets/d6745140efc3.jpg",
    pale: "assets/364998c82adc.jpg",
    rhett: "assets/b18e896fe191.jpg",
    alwen: "assets/2bcd9c53a62d.jpg",
    penitent: "assets/67c83786b9aa.jpg",
  };
  const roster = window.tsEliteRoster || [];
  for (const e of roster) {
    const img = portraits[e.id];
    if (!img) continue;
    e.uniquePortrait = img;
    // The recruited elite card, inspected card, and Heroes & Villains Codex
    // all read from CARD_ART[e.card].
    if (e.card && typeof CARD_ART !== "undefined") CARD_ART[e.card] = img;
  }
  // Keep the elite encounter's own portrait aligned with the recruitable card.
  // Do not overwrite the general act enemy art used by other battles.
  window.tsElitePortraitFor = function (id) {
    const e = roster.find((x) => x.id === id || x.card === id);
    return e ? portraits[e.id] || "" : "";
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-boss-rework-act-one-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  const defs = [
    {
      id: "castellan",
      name: "The Iron Castellan",
      hp: 48,
      kind: "ts_boss",
      subtitle: "The Gate That Will Not Fall",
      art: "tollguard",
      rule: "Break the shieldwall. His soldiers protect the gate until his final stand.",
      cards: ["ts_cast_bulwark", "ts_cast_standard", "ts_cast_halberd", "ts_cast_hold"],
      waves: [
        [
          ["ts_cast_bulwark", "guard"],
          ["ts_cast_standard", "tollguard"],
          ["ts_cast_halberd", "veteran"],
        ],
        [
          ["ts_cast_halberd", "ts_cast_bulwark"],
          ["veteran", "ts_cast_standard"],
          ["ts_cast_halberd", "rider"],
        ],
        [
          ["ts_cast_halberd", "veteran"],
          ["ts_cast_bulwark", "rider"],
          ["ts_cast_halberd", "ts_cast_standard"],
        ],
      ],
      phases: ["The Shieldwall", "The Broken Line", "The Last Stand"],
      notes: [
        "Guards and fortified soldiers hold the gate.",
        "The line breaks; veterans press forward.",
        "The Castellan commits his last reserves.",
      ],
    },
    {
      id: "matriarch",
      name: "The Black-Maw Matriarch",
      hp: 43,
      kind: "ts_boss",
      subtitle: "The Hunger in the Pines",
      art: "wolf",
      rule: "Wolves become stronger as the pack thins. Watch for the Bloodtrail.",
      cards: ["ts_maw_stalker", "ts_maw_cub", "ts_maw_hunter", "ts_maw_howl"],
      waves: [
        [
          ["ts_maw_cub", "wolf"],
          ["ts_maw_stalker", "handler"],
          ["ts_maw_cub", "raven"],
        ],
        [
          ["ts_maw_stalker", "ts_maw_hunter"],
          ["wolf", "ts_maw_cub"],
          ["ts_maw_hunter", "handler"],
        ],
        [
          ["ts_maw_hunter", "ts_maw_stalker"],
          ["ts_maw_hunter", "wolf"],
          ["ts_maw_stalker", "bear"],
        ],
      ],
      phases: ["The Hunt Begins", "Blood on the Snow", "The Last Howl"],
      notes: [
        "The pack probes your weakest positions.",
        "The wolves become more aggressive.",
        "A desperate final hunt begins.",
      ],
    },
    {
      id: "abbess",
      name: "The Ashen Abbess",
      hp: 45,
      kind: "ts_boss",
      subtitle: "The Chapel of Cinders",
      art: "rites",
      rule: "Clear her Plague Followers to stop the third-turn sacrifice. Below 20 Health, the Abbess wipes both formations and enters the field.",
      cards: ["ts_abb_devotee", "ts_abb_censer", "ts_abb_martyr", "ts_abb_offering"],
      waves: [
        [
          ["ts_abb_wither_devotee", "follower"],
          ["ts_abb_censer", "acolyte"],
          ["ts_abb_wither_devotee", "follower"],
        ],
        [
          ["ts_abb_wither_martyr", "ts_abb_censer"],
          ["ts_abb_wither_devotee", "acolyte"],
          ["ts_abb_wither_martyr", "follower"],
        ],
        [
          ["ts_abb_wither_martyr", "horror"],
          ["ts_abb_censer", "ts_abb_wither_devotee"],
          ["ts_abb_wither_martyr", "acolyte"],
        ],
      ],
      phases: ["Gather the Faithful", "The Censer Burns", "The Final Offering"],
      notes: [
        "The congregation assembles.",
        "Her strongest units join the ritual.",
        "The Abbess enters the field alone.",
      ],
    },
  ];
  const units = [
    [
      "ts_ash_abbess_unit",
      "The Ashen Abbess",
      5,
      1,
      20,
      "rites",
      "support",
      { rarity: "legendary", guard: true, erase: true, text: "" },
    ],
    [
      "ts_abb_wither_devotee",
      "Ashbound Devotee",
      2,
      2,
      3,
      "follower",
      "follower",
      {
        enemy: true,
        wither: true,
        text: "Wither: Health damage reduces the target’s Attack by 1 for the battle (minimum 0).",
      },
    ],
    [
      "ts_abb_wither_martyr",
      "Cinder Martyr",
      3,
      3,
      4,
      "follower",
      "follower",
      {
        enemy: true,
        wither: true,
        text: "Wither: Health damage reduces the target’s Attack by 1 for the battle (minimum 0).",
      },
    ],
    [
      "ts_cast_bulwark",
      "Castellan's Bulwark",
      3,
      2,
      7,
      "tollguard",
      "infantry",
      { guard: true, entry: "armor", text: "Gain 5 commander armor." },
    ],
    [
      "ts_cast_standard",
      "Iron Standard",
      3,
      1,
      6,
      "bannerman",
      "support",
      { entry: "soldierRally", text: "Give other allied soldiers +1 attack." },
    ],
    ["ts_cast_halberd", "Veteran Halberdier", 3, 4, 5, "veteran", "infantry", { entry: "ready", text: "" }],
    [
      "ts_maw_stalker",
      "Black-Maw Stalker",
      3,
      4,
      4,
      "wolf",
      "beast",
      { beast: true, wolf: true, subtype: "Wolf", text: "Gains +1 attack for each other allied Wolf." },
    ],
    [
      "ts_maw_cub",
      "Moonfang Cub",
      1,
      1,
      2,
      "wolf",
      "beast",
      { beast: true, wolf: true, subtype: "Wolf", death: "draw", text: "Deathrattle: Draw 1 card." },
    ],
    [
      "ts_maw_hunter",
      "Bloodtrail Hunter",
      3,
      4,
      3,
      "wolf",
      "beast",
      { beast: true, wolf: true, subtype: "Wolf", entry: "ready", text: "Charge." },
    ],
    [
      "ts_abb_devotee",
      "Ashbound Devotee",
      2,
      2,
      3,
      "follower",
      "follower",
      { death: "draw", text: "Deathrattle: Draw 1 card." },
    ],
    [
      "ts_abb_censer",
      "Censer Bearer",
      3,
      2,
      6,
      "acolyte",
      "support",
      { entry: "followers", text: "Summon two Plague Followers." },
    ],
    [
      "ts_abb_martyr",
      "Cinder Martyr",
      3,
      3,
      4,
      "follower",
      "follower",
      { death: "energy", text: "Deathrattle: Gain 1 energy." },
    ],
  ];
  for (const [id, name, cost, atk, hp, img, role, extra] of units) {
    if (!C[id]) troop(id, name, cost, atk, hp, img, role, { ...extra, rare: true, eventOnly: true });
    if (typeof CARD_ART !== "undefined" && !CARD_ART[id])
      CARD_ART[id] = CARD_ART[img] || EMBEDDED_ASSETS[img] || EMBEDDED_ASSETS.soldier;
    if (typeof CARD_LORE !== "undefined")
      CARD_LORE[id] = name + " fought in the last battle for the Riverside Road.";
  }
  const spells = [
    ["ts_cast_hold", "Hold the Gate", 2, "Give your allied units +1 attack this battle.", "rally", "vow"],
    ["ts_maw_howl", "Pack Howl", 2, "Give your allied units +1 attack this battle.", "rally", "hound"],
    ["ts_abb_offering", "Final Offering", 2, "Deal 4 damage to an enemy.", "damage", "rites"],
  ];
  for (const [id, name, cost, description, effect, img] of spells) {
    if (!C[id]) spell(id, name, cost, description, effect, img, { rare: true, eventOnly: true });
    if (typeof CARD_ART !== "undefined" && !CARD_ART[id]) CARD_ART[id] = EMBEDDED_ASSETS[img];
    if (typeof CARD_LORE !== "undefined") CARD_LORE[id] = "A forbidden tactic preserved by " + name + ".";
  }
  function boss() {
    return B && R?.active?.type === "boss" && R.act === 0 && B.tsBoss
      ? defs.find((x) => x.id === B.tsBoss.id)
      : null;
  }
  function phase() {
    const d = boss();
    if (!d) return 0;
    return B.enemy <= B.enemyMax * 0.3 ? 2 : B.enemy <= B.enemyMax * 0.65 ? 1 : 0;
  }
  function refresh() {
    const d = boss();
    if (!d) return;
    if (d.id === "abbess") {
      refreshAbbess(d);
      return;
    }
    const ph = phase();
    if (B.tsBoss.phase !== ph) {
      B.tsBoss.phase = ph;
      B.encounter.plan = d.waves[ph].map((w) => w.slice());
      B.tsBoss.phaseTurn = 0;
      addLog(d.name + " enters phase " + (ph + 1) + ": " + d.phases[ph] + ".");
      if (ph === 2 && B.foes.length < 6) {
        const sig =
          d.id === "castellan" ? "ts_cast_halberd" : d.id === "matriarch" ? "ts_maw_hunter" : "ts_abb_martyr";
        const u = unit(sig);
        u.slot = Array.from({ length: 6 }, (_, i) => i).find((i) => !B.foes.some((f) => f.slot === i));
        B.foes.push(u);
      }
    }
  }
  const priorAttack = window.effectiveAttack;
  window.effectiveAttack = function (u, foe) {
    const base = priorAttack.apply(this, arguments);
    if (u?.id !== "ts_maw_stalker" || !B) return base;
    const army = foe ? B.foes : B.allies;
    return base + army.filter((x) => x !== u && C[x.id]?.wolf && x.hp > 0).length;
  };
  const oldBegin = window.beginBattle;
  window.beginBattle = function () {
    if (R?.active?.type === "boss" && R.act === 0) {
      const actOne = defs.filter((x) => !x.act || x.act === 1);
      if (!R.active.tsBossId) R.active.tsBossId = actOne[Math.floor(Math.random() * actOne.length)].id;
      const d = defs.find((x) => x.id === R.active.tsBossId) || defs[0];
      R.active.encounter = {
        name: d.name,
        hp: d.hp,
        kind: d.kind,
        rule: d.rule,
        plan: d.waves[0].map((w) => w.slice()),
        tsBossId: d.id,
      };
    }
    const ret = oldBegin.apply(this, arguments);
    if (B && R?.active?.tsBossId && R.act === 0 && R.active.type === "boss") {
      const d = defs.find((x) => x.id === R.active.tsBossId);
      if (d) {
        B.tsBoss = { id: d.id, phase: 0, phaseTurn: 0 };
        B.encounter = {
          ...B.encounter,
          name: d.name,
          hp: d.hp,
          kind: d.kind,
          plan: d.waves[0].map((w) => w.slice()),
        };
        B.name = d.name;
        B.enemy = d.hp;
        B.enemyMax = d.hp;
        renderBattle();
      }
    }
    return ret;
  };
  const oldRender = window.renderBattle;
  window.renderBattle = function () {
    if (boss()) refresh();
    const result = oldRender.apply(this, arguments);
    const d = boss();
    if (d) {
      const el = document.querySelector(".battle-head");
      if (el && !el.querySelector(".ts-boss-phase")) {
        const phaseNo = B.tsBoss.phase;
        const line = document.createElement("div");
        line.className = "ts-boss-phase";
        line.innerHTML =
          "<b>ACT I BOSS · " +
          d.phases[phaseNo] +
          "</b><span>" +
          d.notes[phaseNo] +
          "</span><span>Next danger: " +
          (d.id === "abbess"
            ? abbessWarning()
            : d.id === "castellan"
              ? "Fortified reinforcements every third enemy turn"
              : "Pack frenzy every third enemy turn") +
          "</span>";
        el.appendChild(line);
      }
    }
    return result;
  };
  const oldIntent = window.intent;
  window.intent = function () {
    const d = boss();
    if (!d) return oldIntent.apply(this, arguments);
    const w = d.waves[B.tsBoss.phase],
      ix = (B.turn - 1) % w.length;
    return w[ix].filter((id) => C[id]).slice(0, Math.max(0, 6 - B.foes.length));
  };

  const oldVictory = window.victory;
  window.victory = function () {
    const d = boss();
    const result = oldVictory.apply(this, arguments);
    if (d && R) {
      R.tsBossReward = { id: d.id, act: 0, ids: d.cards.slice() };
      if (R.reward) {
        R.reward.ids = d.cards.slice(0, 3);
        R.reward.tsBoss = d.id;
      }
      save();
      if (R.reward) rewards();
      else bossFinalReward();
    }
    return result;
  };
  function bossFinalReward() {
    const data = R?.tsBossReward;
    if (!data) return;
    const d = defs.find((x) => x.id === data.id);
    if (!d) return;
    screen = "reward";
    header();
    document.querySelector("#app").innerHTML =
      '<section class="selection"><small>' + String(ACTS[R.act]?.name || "The Road").toUpperCase() + ' · BOSS DEFEATED</small><h1>' +
      d.name +
      '</h1><p>Claim one of this boss’s signature cards. Your choice is permanent for this run.</p><div class="grid">' +
      data.ids
        .filter((id) => d.cards.includes(id))
        .map(
          (id) =>
            `<button class="unit-button" onclick="tsClaimBossCard('${id}')">` +
            card(id, "reward") +
            "</button>",
        )
        .join("") +
      "</div></section>";
  }
  window.tsClaimBossCard = function (id) {
    const data = R?.tsBossReward;
    const boss = defs.find((x) => x.id === data?.id);
    if (!boss || !data.ids.includes(id) || !boss.cards.includes(id)) return;
    R.deck.push(id);
    discover(id);
    R.journal.push("Claimed " + C[id].name + " after defeating " + boss.name + ".");
    const last = R.act === 2;
    R.tsBossReward = null;
    if (last) {
      save();
      finalChoice();
      return;
    }
    if (R.reward) {
      R.reward.ids = [id];
      chooseReward(null);
      return;
    }
    save();
    finalChoice();
  };
  const oldRewards = window.rewards;
  window.rewards = function () {
    if (R?.tsBossReward && R?.reward?.tsBoss) {
      bossFinalReward();
      return;
    }
    return oldRewards.apply(this, arguments);
  };
  const oldChoose = window.chooseReward;
  window.chooseReward = function (id) {
    if (R?.tsBossReward && R?.reward?.tsBoss) {
      if (
        id &&
        R.tsBossReward.ids.includes(id) &&
        defs.find((d) => d.id === R.tsBossReward.id)?.cards.includes(id)
      )
        return window.tsClaimBossCard(id);
      return bossFinalReward();
    }
    return oldChoose.apply(this, arguments);
  };
  window.tsBossActOneDefinitions = defs;
  window.tsBossFinalReward = bossFinalReward;
})();

/* ════════════════════════════════════════════════════════════════════
   ts-boss-artwork-act-one
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const art = {
    castellan: "assets/3d21a1c87f71.jpg",
    matriarch: "assets/5f1ee1444fd7.jpg",
    abbess: "assets/d685b5ecc91f.jpg",
    ts_cast_bulwark: "assets/1c043afa94cc.jpg",
    ts_maw_stalker: "assets/6985d8cca0ab.jpg",
    ts_abb_devotee: "assets/d15930d7d2bf.jpg",
    ts_cast_standard: "assets/1cb409ceea4a.jpg",
    ts_maw_cub: "assets/7cae74284cfa.jpg",
    ts_abb_censer: "assets/152f96207885.jpg",
    ts_cast_halberd: "assets/a2bbf9707379.jpg",
    ts_maw_hunter: "assets/96027b800f36.jpg",
    ts_abb_martyr: "assets/1226da3ba580.jpg",
    ts_cast_hold: "assets/3d21a1c87f71.jpg",
    ts_maw_howl: "assets/0e3c8e27178d.webp",
    ts_abb_offering: "assets/d685b5ecc91f.jpg",
  };
  for (const [id, src] of Object.entries(art)) {
    if (typeof CARD_ART !== "undefined" && id.startsWith("ts_")) CARD_ART[id] = src;
  }
  window.tsActOneBossArt = art;
  const previous = window.renderBattle;
  window.renderBattle = function () {
    const result = previous.apply(this, arguments);
    const d = B?.tsBoss?.id && art[B.tsBoss.id];
    if (d) {
      const head = document.querySelector(".battle-head");
      if (head && !head.querySelector(".ts-boss-portrait")) {
        const img = document.createElement("img");
        img.className = "ts-boss-portrait";
        img.src = d;
        img.alt = "Boss portrait";
        head.prepend(img);
      }
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-signature-unit-art-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const art = {
    ts_wing_banner: "assets/af5310e1963f.jpg",
    ts_wing_vanguard: "assets/3a50b9167ff5.jpg",
    ts_plague_zealot: "assets/e6dc266dc5f5.jpg",
    ts_plague_revenant: "assets/8f7566971d57.jpg",
    ts_forsaken_oathguard: "assets/236a619af8bb.jpg",
    ts_forsaken_blade: "assets/07a33739d58b.jpg",
    ts_beast_alpha: "assets/5a84f7a4f1c4.jpg",
    ts_beast_tamer: "assets/5c0e3b703fea.jpg",
  };
  if (typeof CARD_ART !== "undefined") Object.assign(CARD_ART, art);
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-commander-portrait-fix-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const original = window.enemyCommanderInfo;
  window.enemyCommanderInfo = function (kind) {
    const info = original.apply(this, arguments);
    const id = (typeof B !== "undefined" && B && B.encounter && B.encounter.champion) || null;
    const elite = window.tsEliteRoster?.find((e) => e.id === id);
    if (elite && elite.uniquePortrait) {
      info.image = elite.uniquePortrait;
      info.name = elite.name;
      info.rule = B.encounter.rule || info.rule;
      info.lore = elite.lore || info.lore;
    }
    return info;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-trinket-art-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const art = {
    pennant: "assets/706215009450.webp",
    paybook: "assets/1b83fc5ce153.webp",
    boots: "assets/9df889f87bc4.webp",
    bowl: "assets/a544d7fa31b0.webp",
    candle: "assets/65a8b26f6c60.webp",
    chain: "assets/2e8edf28779a.webp",
    whetstone: "assets/a9e59c4a06a7.webp",
    badge: "assets/27f6671a0f25.webp",
    oathring: "assets/16af0b09059f.webp",
    tag: "assets/7c704b9d2557.webp",
    collar: "assets/6f62b884d74a.webp",
    gloves: "assets/5bc2df55e2a0.webp",
    bedroll: "assets/550aa3f49b04.webp",
    signet: "assets/3c3ca490a2ad.webp",
    purse: "assets/4ab2ada3473c.webp",
    charm: "assets/cce5cb1937af.webp",
  };
  window.TSARAGOR_TRINKET_ART = art;
  const old = window.trinketCard;
  window.trinketCard = function (id) {
    const html = old(id),
      src = art[id];
    if (!src) return html;
    return html.replace("<b>◇</b>", '<img class="ts-trinket-art" src="' + src + '" alt="" loading="lazy">');
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-boss-commander-layout-fix-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const previous = window.renderBattle;
  window.renderBattle = function () {
    const result = previous.apply(this, arguments);
    const bossId = B?.tsBoss?.id;
    if (!bossId || R?.active?.type !== "boss") return result;
    const d = (window.tsBossActOneDefinitions || []).find((x) => x.id === bossId);
    const src = window.tsActOneBossArt?.[bossId];
    const enemy = document.querySelector(".enemy-commander");
    if (!enemy) return result;
    enemy.classList.add("ts-boss-commander");
    const portrait = enemy.querySelector(".enemy-leader-portrait img");
    if (portrait && src) {
      portrait.src = src;
      portrait.alt = (d?.name || "Act I boss") + " portrait";
    }
    const target = enemy.querySelector(".enemy-leader-portrait");
    if (target && d) target.setAttribute("aria-label", "Attack " + d.name);
    const vitals = enemy.querySelector(".enemy-vitals");
    if (vitals && d) {
      const small = vitals.querySelector("small");
      if (small) small.textContent = "ACT " + (["I", "II", "III"][R?.act] || "I") + " BOSS · " + d.name;
      const rule = vitals.querySelector("p");
      if (rule) rule.textContent = d.rule;
    }
    const phase = document.querySelector(".battle-head .ts-boss-phase");
    if (phase) enemy.appendChild(phase);
    // Older boss-art script also injects a second portrait at the far left.
    document.querySelectorAll(".battle-head>.ts-boss-portrait").forEach((el) => el.remove());
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-boss-hover-preview-correction-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const original = window.enemyCommanderPreview;
  window.enemyCommanderPreview = function (kind) {
    const id = B?.tsBoss?.id;
    const art = id && window.tsActOneBossArt?.[id];
    const boss = (window.tsBossActOneDefinitions || []).find((x) => x.id === id);
    if (!art || R?.active?.type !== "boss") return original.apply(this, arguments);
    const node = document.createElement("article");
    node.className = "captain-preview enemy-commander-preview";
    const label = document.createElement("small");
    label.textContent = "ACT " + (["I", "II", "III"][R?.act] || "I") + " BOSS";
    const title = document.createElement("h3");
    title.textContent = boss?.name || B.name || "Act I Boss";
    const img = document.createElement("img");
    img.className = "captain-art";
    img.src = art;
    img.alt = title.textContent + " portrait";
    const rule = document.createElement("p");
    rule.textContent = boss?.rule || B.encounter?.rule || "";
    node.append(label, title, img, rule);
    return node.outerHTML;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-matriarch-vulnerable-interface-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  C.ts_black_maw_matriarch_unit = {
    name: "The Black-Maw Matriarch",
    type: "unit",
    cost: 5,
    atk: 5,
    hp: 20,
    wolf: true,
    role: "beast",
    charge: true,
    hunt: true,
    devour: 5,
    keywords: ["Hunt", "Charge", "Devour (5)"],
    text: "Hunt: Ignore Guard and attack the weakest enemy unit. Charge: Attack immediately when deployed. Devour (5): Whenever this unit kills a unit, heal its commander for 5 Health.",
    lore: "The ancient mother of the Black-Maw pack descends to hunt among her children.",
  };
  if (typeof CARD_ART !== "undefined") {
    const bossArt = window.tsActOneBossArt?.matriarch || CARD_ART.ts_maw_hunter || CARD_ART.wolf;
    if (bossArt) CARD_ART.ts_black_maw_matriarch_unit = bossArt;
  }
  const oldCleanup = window.cleanup;
  window.cleanup = function () {
    if (B?.tsBoss?.id === "matriarch") {
      const dead = B.allies.filter((u) => u.hp <= 0);
      if (dead.length) {
        B.tsBloodtrailPending = true;
        for (const u of dead) if (u.tsBloodtrail) delete u.tsBloodtrail;
      }
    }
    return oldCleanup.apply(this, arguments);
  };
  const previousRender = window.renderBattle;
  window.renderBattle = function () {
    const result = previousRender.apply(this, arguments);
    if (B?.tsBoss?.id !== "matriarch") return result;
    const phase = B.enemy <= B.enemyMax * 0.3 ? 2 : B.enemy <= B.enemyMax * 0.65 ? 1 : 0;
    const next = B.turn % 2 === 0 ? "Pack Frenzy this enemy turn" : "Pack Frenzy next enemy turn";
    const extra = B.enemy < B.enemyMax * 0.5 ? " · Desperate Howl may call a Wolf" : "";
    const box = document.querySelector(".ts-boss-phase");
    if (box) {
      box.innerHTML =
        "<b>ACT I BOSS · " +
        ["THE HUNT BEGINS", "BLOOD ON THE SNOW", "THE LAST HUNT"][phase] +
        "</b><span>Next: " +
        next +
        extra +
        "</span><span>Bloodtrail: when an ally dies, another becomes Vulnerable (double damage from Wolves).</span>" +
        (phase === 2 ? "<span>Last Hunt: Matriarch 5/20 · heals commander 5 on kill.</span>" : "");
    }
    for (const u of B.allies.filter((u) => u.tsBloodtrail)) {
      const slot = document.querySelector('.allied-formation [data-slot="' + u.slot + '"]');
      if (slot) {
        slot.classList.add("ts-bloodtrail-vulnerable");
        slot.title = "Vulnerable: Wolves deal double damage to this unit";
      }
    }
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-matriarch-native-keyword-render-fix-v3
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const id = "ts_black_maw_matriarch_unit";
  if (!C[id]) return;
  Object.assign(C[id], {
    rarity: "legendary",
    rare: false,
    charge: true,
    entry: "ready",
    hunt: true,
    devour: 5,
    keywords: ["Charge", "Hunt", "Devour (5)"],
    text: "",
  });
  const original = window.card;
  window.card = function (cardId, extra = "", unit = null) {
    const html = original.apply(this, arguments);
    if (cardId !== id) return html;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const el = doc.querySelector(".card");
    if (!el) return html;
    el.classList.add("legendary-card");
    let info = el.querySelector(".ts-card-info");
    if (!info) {
      info = doc.createElement("div");
      info.className = "ts-card-info";
      el.querySelector(".power")?.before(info);
    }
    // Use exactly the same ts-keywords/ts-keyword DOM and CSS classes as other cards.
    // Do not rely on late tsKeywordBadges overrides, which omit Hunt and Devour.
    info.innerHTML =
      '<div class="ts-keywords">' +
      '<span class="ts-keyword ts-keyword-charge">Charge</span>' +
      '<span class="ts-keyword ts-keyword-hunt">Hunt</span>' +
      '<span class="ts-keyword ts-keyword-devour">Devour (5)</span></div>';
    return el.outerHTML;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-rarity-frame-system-runtime-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const oldCard = window.card;
  if (typeof oldCard !== "function") return;
  window.card = function (id, extra = "", u = null) {
    const html = oldCard.apply(this, arguments);
    const c = (typeof C !== "undefined" && C[id]) || {};
    const rarity = String(c.rarity || "").toLowerCase();
    const tier =
      rarity === "legendary" || id === "ts_black_maw_matriarch_unit"
        ? "legendary"
        : rarity === "rare" || c.rare
          ? "rare"
          : rarity === "uncommon" || c.uncommon
            ? "uncommon"
            : "normal";
    return html.replace(/class="card(\s)/, 'class="card ts-frame-' + tier + "$1");
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-captain-compact-universal-script-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const old = window.renderBattle;
  window.renderBattle = function () {
    const result = old.apply(this, arguments);
    const panel = document.querySelector(".battle .ts-cap-panel");
    if (!panel || !R || !B) return result;
    panel.classList.add("ts-cap-compact");
    const title = panel.querySelector(":scope > strong");
    const paragraphs = Array.from(panel.querySelectorAll(":scope > p"));
    let details = panel.querySelector(":scope > .ts-cap-details");
    if (!details) {
      details = document.createElement("div");
      details.className = "ts-cap-details";
      panel.appendChild(details);
    }
    const name = (title?.textContent || "Captain").replace(/ · Captain specialization/i, "");
    const isCommander = R.company === 0 && /commander/i.test(name);
    const passive = paragraphs[0]?.textContent || "";
    const active = paragraphs[1]?.textContent || "";
    let summary = panel.querySelector(":scope > .ts-cap-compact-summary");
    if (!summary) {
      summary = document.createElement("div");
      summary.className = "ts-cap-compact-summary";
      title?.after(summary);
    }
    if (isCommander) {
      summary.textContent =
        "Combined Arms · " +
        commanderRoles().size +
        " roles on field" +
        (B.combinedArmsDrawTurn === B.turn ? " · Draw used" : "");
      details.innerHTML =
        "<strong>Combined Arms</strong><p>" + passive + "</p><strong>Redeploy</strong><p>" + active + "</p>";
    } else {
      summary.textContent =
        passive.replace(/^Passive\s*/i, "").slice(0, 85) + (passive.length > 85 ? "…" : "");
      details.replaceChildren();
      for (const [heading, value] of [
        ["Passive", passive],
        ["Active", active],
      ]) {
        if (!value) continue;
        const label = document.createElement("strong");
        label.textContent = heading;
        const p = document.createElement("p");
        p.textContent = value;
        details.append(label, p);
      }
    }
    if (title) title.title = "Hover to read captain abilities";
    return result;
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-elite-heirloom-art-complete-v1
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const art = {
    ts_token_maela: "assets/8d88714c46fd.jpg",
    ts_token_orric: "assets/49dd873fbbf8.jpg",
    ts_token_rusk: "assets/97824213b366.jpg",
    ts_token_hessa: "assets/143d31bf5d55.jpg",
    ts_token_bram: "assets/b847c447ae3c.jpg",
    ts_token_ysolda: "assets/ab7c83da0f3f.jpg",
    ts_token_corven: "assets/118b2858536f.jpg",
    ts_token_dorran: "assets/d02369e3fad2.jpg",
    ts_token_kestrel: "assets/7908f1805d27.jpg",
    ts_token_mirelle: "assets/ee425c2d25a1.jpg",
    ts_token_varric: "assets/217302508dee.jpg",
    ts_token_tamsin: "assets/ed985e6dc5d6.jpg",
    ts_token_halvek: "assets/fedc7de0edd1.jpg",
    ts_token_edris: "assets/d26717894d8f.jpg",
    ts_token_motherwax: "assets/4ff7109d95d5.jpg",
    ts_token_othren: "assets/679338e8fee6.jpg",
    ts_token_sistervale: "assets/1b33d6e79d25.jpg",
    ts_token_pale: "assets/b5a7df49acd6.jpg",
    ts_token_rhett: "assets/3fb1b44c68bc.jpg",
    ts_token_alwen: "assets/2b427fe957df.jpg",
    ts_token_penitent: "assets/df667c857de0.jpg",
  };
  for (const [id, src] of Object.entries(art)) {
    PORTRAIT_ART["t_" + id] = src;
    if (window.TSARAGOR_TRINKET_ART) window.TSARAGOR_TRINKET_ART[id] = src;
  }
})();

/* ════════════════════════════════════════════════════════════════════
   ts-recruitable-elites-v1
   ════════════════════════════════════════════════════════════════════ */
/* Original Tsaragor-inspired characters; existing story protagonists are not altered. */
(function () {
  const champions = [
    {
      id: "garran",
      act: 0,
      name: "Garran Vale, the Tollbreaker",
      short: "Garran Vale",
      kind: "enforcers",
      card: "garran_vale",
      relic: "garran_chain",
      portrait: "tollguard",
      hp: 30,
      plan: [["tollguard"], ["marauder"], ["slinger", "cutpurse"]],
      rule: "His shield line protects a wounded tollhouse; Garran refuses to surrender until his guards are beaten.",
      lore: "Once Mara Vesk’s fellow standard bearer, Garran kept his oath to a commander who stopped paying his men. Mara calls him loyal. Garran calls her a deserter.",
      link: "Mara Vesk · former comrades",
      ability:
        "Gain +1 Attack for each other allied Guard. If Mara Vesk is on the field, discard your hand and draw 3 cards.",
      trinket: "Broken Toll Chain",
      trinketText: "Give your first deployed unit +1 Attack and 4 Armor.",
    },
    {
      id: "sereth",
      act: 1,
      name: "Sereth, the Cinder Confessor",
      short: "Sereth",
      kind: "warcry",
      card: "sereth_cinder",
      relic: "sereth_censer",
      portrait: "ashpike",
      hp: 38,
      plan: [["bannerman"], ["ashpike"], ["asharcher", "warhound"]],
      rule: "Every third enemy turn, surviving enemy units gain +1 attack. The confessor demands a price for every survivor.",
      lore: "Sereth once led the funeral rites that Isel of the Ash Choir recorded. He believes remembrance is an indulgence; she believes forgetting is the greater sin.",
      link: "Isel of the Ash Choir · former ritual partners",
      ability:
        "Give your first other ally +1 Attack. Grant the ally with the least Armor 1 Armor per allied unit.",
      trinket: "Cinder Confessor’s Censer",
      trinketText:
        "At battle start, deal 2 damage to the enemy commander. When you sacrifice a friendly unit, grant 2 Armor to an ally.",
    },
    {
      id: "veska",
      act: 2,
      name: "Veska Thorn, the Bell-Hunter",
      short: "Veska Thorn",
      kind: "procession",
      card: "veska_thorn",
      relic: "veska_bell",
      portrait: "penitent",
      hp: 42,
      plan: [["choir"], ["penitent"], ["abomination", "shade"]],
      rule: "Every third enemy turn, lose 1 health for each living Chorister. Veska pursues the bell’s sound.",
      lore: "Veska once hunted with Nara Fen. The pair parted when Veska sold a wounded wolf to the abbey’s collectors. Neither has forgotten.",
      link: "Nara Fen · former hunting companion",
      ability:
        "Give your first other ally +1 Attack and all allied beasts +1 Health. If Nara Fen is on the field, grant 2 Armor to the ally with the least Armor.",
      trinket: "Cracked Hunter’s Bell",
      trinketText: "At battle start, draw up to 2 cards if there is room in your hand.",
    },
  ];
  const originalElite = ELITES.map((e) => ({ ...e }));
  champions.forEach((ch) => {
    const e = ELITES[ch.act];
    Object.assign(e, {
      name: ch.name,
      hp: ch.hp,
      plan: ch.plan,
      rule: ch.rule,
      kind: ch.kind,
      champion: ch.id,
    });
  });
  troop("garran_vale", "Garran Vale, the Tollbreaker", 4, 1, 7, "sentinel", "infantry", {
    rare: true,
    named: true,
    guard: true,
    text: champions[0].ability,
  });
  troop("sereth_cinder", "Sereth, the Cinder Confessor", 2, 1, 4, "rites", "follower", {
    rare: true,
    named: true,
    text: champions[1].ability,
  });
  troop("veska_thorn", "Veska Thorn, the Bell-Hunter", 2, 2, 4, "handler", "handler", {
    rare: true,
    named: true,
    text: champions[2].ability,
  });
  for (const ch of champions) {
    CARD_LORE[ch.card] = ch.lore;
    CARD_ART[ch.card] = EMBEDDED_ASSETS[ch.portrait];
    T[ch.relic] = { name: ch.trinket, text: ch.trinketText, rare: true };
  }
  for (const ch of champions) {
    const elite = window.tsEliteRoster.find((e) => e.id === ch.id);
    const card = C[ch.card],
      trinket = T[ch.relic];
    card.entry = "tsEliteEffect";
    Object.assign(elite, {
      effect: "Deploy: " + card.text,
      heirloom: trinket.name,
      heirloomEffect: trinket.text,
    });
  }

  const oldSummon = summon;
  summon = function (id) {
    const success = oldSummon(id);
    if (!success || !B) return success;
    if (C[id]?.tsV2Base) return success;
    if (id === "sereth_cinder") tsGrantArmor(B.allies.length);
    if (id === "veska_thorn") {
      B.allies
        .filter((u) => C[u.id].beast)
        .forEach((u) => {
          u.hp++;
          u.max++;
        });
      if (B.allies.some((u) => u.id === "nara_fen")) tsGrantArmor(2);
    }
    return success;
  };
  /* Unique trinkets have real, immediate combat effects. */
  const heroBeginBattle = beginBattle;
  beginBattle = function () {
    heroBeginBattle();
    if (!B) return;
    if (tsOldT("garran_chain")) tsGrantArmor(4);
    if (tsOldT("veska_bell")) draw(1);
    renderBattle();
  };
  const heroSacrifice = sacrifice;
  sacrifice = function (u) {
    heroSacrifice(u);
    if (B && tsOldT("sereth_censer")) tsGrantArmor(2);
  };
  const oldVictory = victory;
  victory = function () {
    const ch = B && B.encounter && champions.find((c) => c.id === B.encounter.champion);
    if (!ch) return oldVictory();
    oldVictory();
    if (!R || !R.reward) return;
    R.reward.champion = ch.id;
    R.reward.stage = "champion";
    R.reward.trinkets = [];
    M.tsHeroes = M.tsHeroes || {};
    M.tsHeroes[ch.id] = "defeated";
    save();
    championReward();
  };
  function championReward() {
    const ch = champions.find((c) => c.id === R?.reward?.champion);
    if (!ch) return rewards();
    screen = "reward";
    header();
    $("#app").innerHTML =
      `<section class="selection"><small>ELITE DEFEATED · A FATE TO DECIDE</small><h1>${ch.name}</h1><p>${ch.lore}</p><p><strong>Connection:</strong> ${ch.link}</p><p>With their followers scattered, the defeated commander awaits your judgement. You may take them into your company or claim a unique heirloom. The choice is permanent for this victory.</p><div class="hv-choices"><button class="primary" onclick="resolveChampion('recruit')"><b>Recruit ${ch.short}</b><small>Gain their unique unit card · ${ch.ability}</small></button><button onclick="resolveChampion('trinket')"><b>Claim ${ch.trinket}</b><small>${ch.trinketText}</small></button></div></section>`;
  }
  window.resolveChampion = function (choice) {
    const ch = champions.find((c) => c.id === R?.reward?.champion);
    if (!ch || R.reward.stage !== "champion" || !["recruit", "trinket"].includes(choice)) return;
    if (choice === "recruit") {
      R.deck.push(ch.card);
      discover(ch.card);
      R.journal.push(ch.name + " joined the company after their defeat.");
    } else {
      if (!R.trinkets.includes(ch.relic)) R.trinkets.push(ch.relic);
      M.seenTrinkets = M.seenTrinkets || [];
      if (!M.seenTrinkets.includes(ch.relic)) M.seenTrinkets.push(ch.relic);
      R.journal.push("Claimed " + ch.trinket + " after defeating " + ch.short + ".");
    }
    M.tsHeroes = M.tsHeroes || {};
    M.tsHeroes[ch.id] = choice === "recruit" ? "recruited" : "relic claimed";
    R.reward.champion = null;
    R.reward.stage = "card";
    save();
    rewards();
  };
  const oldRewards = rewards;
  rewards = function () {
    if (R?.reward?.stage === "champion") return championReward();
    return oldRewards();
  };
  const oldCodex = codex;
  function tsEliteCodexContent() {
    const entries = window.tsEliteRoster || [];
    const safe = (v) =>
      String(v ?? "").replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
      );
    if (!entries.length) return "<p>Elite roster is unavailable.</p>";
    return (
      "<h2>Named elite commanders · " +
      entries.length +
      "</h2><p>Two commanders from each company per act. Their recruitable cards, heirlooms, and enemy decks are listed below.</p>" +
      [0, 1, 2]
        .map(
          (act) =>
            "<h3>Act " +
            (act + 1) +
            '</h3><div class="ts-elite-codex-grid">' +
            entries
              .filter((e) => e.act === act)
              .map((e) => {
                const ability = String(e.effect || e.ability || "").replace(/^[^:]+:\s*/, "");
                const keyword = /^Deploy:/i.test(e.effect || "")
                  ? '<span class="ts-elite-codex-keyword">Deploy</span>'
                  : "";
                const art =
                  typeof CARD_ART !== "undefined"
                    ? CARD_ART[e.card] || CARD_ART[e.portrait] || CARD_ART[e.base] || ""
                    : "";
                return (
                  '<article class="ts-elite-codex-entry">' +
                  (art
                    ? '<div class="ts-elite-codex-art" style="background-image:url(' +
                      String.fromCharCode(39) +
                      safe(art) +
                      String.fromCharCode(39) +
                      ')"></div>'
                    : "") +
                  "<small>" +
                  safe(e.faction || "Named elite") +
                  "</small><h3>" +
                  safe(e.name) +
                  "</h3><p>" +
                  safe(e.lore) +
                  "</p><p><b>Connections:</b> " +
                  safe(e.link) +
                  '</p><div class="ts-elite-codex-rules"><b>Recruit ability</b><br>' +
                  keyword +
                  safe(ability) +
                  "</div><p><b>Heirloom: " +
                  safe(e.heirloom || e.trinket) +
                  "</b></p><p>" +
                  safe(e.heirloomEffect || "") +
                  "</p>" +
                  (e.deck
                    ? "<details><summary>Enemy encounter</summary><p>" +
                      safe(e.rule) +
                      "</p>" +
                      e.deck
                        .map(
                          (w, i) =>
                            "<p>Wave " +
                            (i + 1) +
                            ": " +
                            w.map((id) => safe(C[id]?.name || id)).join(" · ") +
                            "</p>",
                        )
                        .join("") +
                      "</details>"
                    : "") +
                  "</article>"
                );
              })
              .join("") +
            "</div>",
        )
        .join("")
    );
  }
  codex = function (tab = "cards") {
    if (tab !== "heroes") {
      oldCodex(tab === "world" ? "heroes" : tab);
      if (tab !== "world") {
        const tabs = document.querySelector(".codex-tabs");
        if (tabs) {
          const world = [...tabs.querySelectorAll("button")].find((b) => b.textContent.trim() === "World");
          if (world) {
            world.textContent = "Heroes & Villains";
            world.setAttribute("onclick", "codex('heroes')");
          }
        }
        return;
      }
    }
    const named = [
      {
        name: "Mara Vesk, the Standardless",
        portraitCard: "mara_vesk",
        status: "Named mercenary",
        lore: CARD_LORE.mara_vesk,
        link: "Garran Vale · former comrade",
      },
      {
        name: "Isel of the Ash Choir",
        portraitCard: "isel_ash",
        status: "Named mercenary",
        lore: CARD_LORE.isel_ash,
        link: "Sereth · disputed funeral rites",
      },
      {
        name: "Torren Grey, the Last Shield",
        portraitCard: "torren_grey",
        status: "Named mercenary",
        lore: CARD_LORE.torren_grey,
        link: "The Forsaken · last surviving watch",
      },
      {
        name: "Nara Fen, Wolf-Sister",
        portraitCard: "nara_fen",
        status: "Named mercenary",
        lore: CARD_LORE.nara_fen,
        link: "Veska Thorn · former hunting companion",
      },
    ];
    const all = [
      ...named,
      {
        name: "Brakkus",
        status: "From the short stories · not recruitable",
        lore: "A former mercenary waterboy hunting Skrall and the comrades of his past. His story remains unresolved.",
        link: "Skrall · former mercenary family",
      },
      {
        name: "Skrall the Ravager",
        status: "From the short stories · not recruitable",
        lore: "An axe-wielding mercenary bound to Draghul, whose violent history still haunts Brakkus.",
        link: "Brakkus, Helion, Tigress and Anders",
      },
      {
        name: "Khaled al-Kazim",
        status: "From the short stories · not recruitable",
        lore: "A guardsman in Basharra investigating earless victims and the cult of Ca’lestra.",
        link: "Samir · fellow guardsman",
      },
      {
        name: "Samir",
        status: "From the short stories · not recruitable",
        lore: "A wary guardsman who fears the consequences of confronting Ca’lestra’s followers.",
        link: "Khaled al-Kazim · fellow guardsman",
      },
    ];
    const html = `<p>Mercenaries, adversaries and figures from Tsaragor’s stories. Twenty-four named elite commanders can be recruited, spared, or killed for their unique heirlooms. Characters from the short stories are presented as lore only; their fates are not changed.</p><div class="hv-list">${all.map((c) => `<article class="hv-entry">${c.portraitCard ? `<div class="hv-portrait" style="background-image:url('${CARD_ART[c.portraitCard] || ""}')"></div>` : ""}<small>${c.status}</small><h3>${c.name}</h3><p>${c.lore}</p><p><b>Connections:</b> ${c.link}</p>${c.progress ? `<small>Codex record: ${c.progress}</small>` : ""}</article>`).join("")}</div>`;
    modal(
      `<small>TALES OF TSARAGOR</small><h2>Codex</h2><div class="codex-tabs">${[
        ["cards", "Cards"],
        ["companies", "Companies & Captains"],
        ["heroes", "Heroes & Villains"],
      ]
        .map(([id, name]) => `<button onclick="codex('${id}')">${name}</button>`)
        .join("")}</div>${html}${tsEliteCodexContent()}`,
      true,
    );
  };
})();

/* ════════════════════════════════════════════════════════════════════
   ts-missing-named-art-restoration
   ════════════════════════════════════════════════════════════════════ */
/* All sources are already bundled into the standalone HTML. */
(function () {
  const art = { garran_vale: "tollguard", sereth_cinder: "ashpike", veska_thorn: "handler" };
  for (const [id, existing] of Object.entries(art)) if (CARD_ART[existing]) CARD_ART[id] = CARD_ART[existing];
  const relics = { garran_chain: "t_chain", sereth_censer: "t_censer", veska_bell: "t_gravebell" };
  for (const [id, existing] of Object.entries(relics))
    if (PORTRAIT_ART[existing]) PORTRAIT_ART["t_" + id] = PORTRAIT_ART[existing];
})();

/* ════════════════════════════════════════════════════════════════════
   Named character art (folded from: ts-unique-elite-art-v1, ts-named-character-art-v2,
   ts-elite-landscape-card-art-v3, ts-frame-native-named-mercenary-art-v1 — only the final images kept)
   ════════════════════════════════════════════════════════════════════ */
/* Elite champions: 3:2 card compositions; original portrait versions for their commanders.
   Veska's card art is set further down (ts-veska-portrait-visible-face). */
CARD_ART["garran_vale"] = "assets/3bfcaa92af1e.webp";
CARD_ART["sereth_cinder"] = "assets/8d53ec5cc2f3.webp";
COMMANDER_ART["enforcers"] = "assets/afb17e2311b5.webp";
COMMANDER_ART["warcry"] = "assets/79e8d989708a.webp";
COMMANDER_ART["procession"] = "assets/80b805bca8da.webp";
/* Named mercenaries: landscape artwork authored for the 150:94 card-art ratio. */
CARD_ART["mara_vesk"] = "assets/45c2c640a137.webp";
CARD_ART["isel_ash"] = "assets/70aa1febcd00.webp";
CARD_ART["torren_grey"] = "assets/0ca38bc73405.webp";
CARD_ART["nara_fen"] = "assets/2782cb9e5fdd.webp";
