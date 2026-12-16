/* ── ts-trinket-rework (2026-12-16) ──
   Company trinkets reworked to the company reworks (60–63). Six per company: a common for each
   captain's style (also that captain's starting trinket) and a rare for each style.
     Wings      · Combined Arms (roles) · The Levy (Civilians) · The Drill (Held)
     Plague     · Blood Rites (Blood Paid) · Martyrdom (Fallen) · Rot
     Forsaken   · Iron (Armor, Spiked) · Lone Blades (Alone, Trophy) · Undying (Scarred)
     Beasts     · The Pack (Wolves) · The Den (Handlers, Commands, Bears) · The Wild (no Handler, arrival)
   Old company trinkets are retired from the pools; ones already carried in a saved run keep working
   (their code in 12 stays). Kept and re-used: formation (now also energy at 5 roles), gravebell, twinfang.
   Rhett's heirloom becomes a piece of his soul. */
(function () {
  const own = (id) => !!R?.trinkets?.includes(id);
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || C[u?.id] || {};
  const nm = (u) => cd(u).name || "Your unit";
  const log = (t) => typeof addLog === "function" && addLog(t);
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const temp = (u, n) => { if (u && n) { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; } };
  const pop = (u, mine, t) => window.tsKw?.pop?.(u, mine, t);
  const isBeast = (u) => !!(cd(u).beast || C[u?.id]?.beast);
  const isWolf = (u) => !!(cd(u).wolf || C[u?.id]?.wolf);
  const isBear = (u) => (cd(u).subtype || C[u?.id]?.subtype) === "Bear";
  const isHandler = (u) => !!(cd(u).handler || cd(u).role === "handler");
  const isCiv = (u) => cd(u).role === "civilian";
  const held = (u) => Number(u?.tsHeld) || 0;
  const alone = (u) => (window.tsAlone ? window.tsAlone(u) : !live().some((x) => x !== u && Math.abs(x.slot - u.slot) === 1));
  const S = () => (B.tsTr2 ??= {});
  const freshTurn = () => { const s = S(); if (s.turn !== B.turn) { s.turn = B.turn; s.roleNew = false; s.civRoll = false; s.lead = false; s.lancet = false; } return s; };

  /* ── the catalogue ── [id, name, text, company, rare, borrowed art, lore] */
  const NEW = [
    // Murrow's Wings
    ["wg_pennant", "Pennant of Many Colours", "The first unit you deploy each turn whose role isn't on the field yet gains +1/+1.", 0, false, "pennant",
      "Every arm of the company stitched a strip onto it. The archers' strip is the shortest. They say it's because they never stand still long enough."],
    ["wg_muster", "The Muster Roll", "At the start of each battle, a Recruit takes the field.", 0, false, "musterdrum",
      "Names in four hands, most of them crossed out. There's always room at the bottom for one more."],
    ["wg_whistle", "Drill-Sergeant's Whistle", "Units you deploy count as having held their field for 1 turn already.", 0, false, "badge",
      "One blast: hold. Two blasts: hold. Three blasts: hold, and stop asking."],
    ["formation", "Clasps of the Three Arms", "At the start of your turn: control 3 roles to draw a card; control all 5 to also gain 1 energy.", 0, true, null, null],
    ["wg_roll", "Roll of the Missing", "Each turn, the first Civilian of yours that dies is replaced by a Recruit in its field.", 0, true, "casualty",
      "Every name read out at muster, and somebody always answers. Not always the same somebody."],
    ["wg_stake", "Iron Stake of the Line", "At the start of your turn, each unit that has held its field 3 turns or more gains 1 Armor and +1 Attack this turn.", 0, true, "whetstone",
      "Ober drove it into the mud at the ford and said the line ended there. It did. He didn't."],
    // The Scarlet Plague
    ["pl_lancet", "Bloodletter's Lancet", "The first time you pay health each turn, draw a card.", 1, false, "candle",
      "Thin as a hair, and still warm from the last vein. The Ritualist says it only ever takes what it's owed."],
    ["pl_bowl", "Copper Offering Bowl", "Whenever one of your units dies or is sacrificed, your weakest other unit gains 2 Armor.", 1, false, "bowl",
      "Green at the rim, black at the bottom. The Martyr says it has never once been empty."],
    ["pl_ratcage", "Rat-Catcher's Cage", "The first enemy wave of each battle gets Rot 1.", 1, false, "redmirror",
      "The door doesn't latch. That isn't a fault. The Herald calls it a sermon."],
    ["pl_chalice", "Chalice of the Red Debt", "The first three times your Blood Paid reaches 6, 12 and 18 in a battle, deal 4 damage to every enemy unit.", 1, true, "ashglass",
      "Fill it once and the debt is paid. Nobody has ever filled it once."],
    ["pl_rosary", "Bone Rosary", "Fallen 3: your units have +1 Attack. Fallen 6: +2 instead.", 1, true, "censer",
      "One bead for every brother who went first. It's getting heavy. It's getting long."],
    ["pl_rotcenser", "Censer of Sweet Rot", "When an enemy unit with Rot dies, half its Rot (at least 1) spreads to every other enemy unit.", 1, true, "sereth_censer",
      "It smells of honey and the inside of a grave. The smoke goes looking for people."],
    // The Forsaken
    ["fs_rivets", "Bag of Spiked Rivets", "The first unit you deploy each battle gains 3 Armor and Spiked.", 2, false, "badge",
      "Hammered through the plate from the inside out. Wearing it hurts. Hitting it hurts more."],
    ["fs_whetstone", "Whetstone of the Exile", "Your units that are Alone have +1 Attack.", 2, false, "whetstone",
      "Worn hollow in the middle. A man alone has a great deal of time for sharpening."],
    ["fs_dirt", "Pouch of Grave Dirt", "The first unit you deploy each battle gains Scarred.", 2, false, "ts_ironseal",
      "Dirt from the grave he climbed out of. He keeps it so he'll never have to go back for more."],
    ["fs_anvil", "Anvil Shard", "At the start of your turn, each of your units with Armor gains 1 Armor; Spiked units gain 2.", 2, true, "ts_ironseal",
      "Chipped off the last forge of the old Guard. It still rings when struck. Nobody strikes it lightly."],
    ["fs_hooks", "Trophy Hooks", "Units you deploy with no ally beside them gain a Trophy.", 2, true, "duelmedal",
      "Iron hooks on a belt. Empty, they look like a threat. Full, they look like a promise kept."],
    ["gravebell", "The Bell That Waits", "Once per battle, the first ally that would die survives at 1 Health.", 2, true, null, null],
    // Beastmasters
    ["bm_horn", "Howling Horn", "Your Wolves have +1 Attack while two or more Wolves stand.", 3, false, "collar",
      "Blow it and every wolf on the march answers. Some nights they answer when nobody blew it."],
    ["bm_lead", "Handler's Lead", "The first Command you play each turn costs 1 less.", 3, false, "tag",
      "Braided leather, chewed at one end. The beasts know whose hand it's in."],
    ["bm_fetish", "Raven-Feather Fetish", "Beasts you deploy while you control no Handler gain Charge.", 3, false, "ts_bonewhistle",
      "The Wildcaller ties one on for every beast that never came back. It's a long string."],
    ["twinfang", "Fangs of the Running Pack", "Wolves you deploy while another Wolf stands can attack immediately.", 3, true, null, null],
    ["bm_honey", "Honeycomb of the Old Den", "Bears you deploy learn Maul.", 3, true, "oakheart",
      "The Keeper keeps it wrapped in a cloth. The bears know exactly which pocket."],
    ["bm_crown", "Crown of the White Stag", "Beasts have +2 Attack on the turn they arrive.", 3, true, "tag",
      "Antler and old silver. Nobody who saw the White Stag up close wanted to talk about it."],
  ];
  const RETIRE = ["pennant", "musterdrum", "casualty", "bowl", "candle", "censer", "ashglass", "redmirror", "whetstone", "badge", "duelmedal", "tag", "collar", "oakheart"];
  const STARTER = [["wg_pennant", "wg_muster", "wg_whistle"], ["pl_lancet", "pl_bowl", "pl_ratcage"], ["fs_rivets", "fs_whetstone", "fs_dirt"], ["bm_horn", "bm_lead", "bm_fetish"]];
  const OLD_STARTER = ["pennant", "bowl", "whetstone", "tag"];

  const artOf = (id) => (typeof PORTRAIT_ART !== "undefined" ? PORTRAIT_ART["t_" + id] : null);
  for (const id of RETIRE) if (T[id]) T[id].retired = true;
  for (const [id, name, text, co, rare, borrow, lore] of NEW) {
    T[id] = Object.assign(T[id] || {}, { name, text, rare: !!rare, company: co, eventOnly: false, pool: "company:" + co, v2: true, retired: false });
    if (borrow && typeof PORTRAIT_ART !== "undefined" && !PORTRAIT_ART["t_" + id] && artOf(borrow)) PORTRAIT_ART["t_" + id] = artOf(borrow);
    if (lore && typeof RELIC_LORE !== "undefined") RELIC_LORE[id] = lore;
  }

  /* ── Rhett's heirloom: a piece of his soul ── */
  const SOUL = "ts_token_rhett";
  const soulText = "The first ally that dies each battle Rises at full Health. The enemy across from it loses 2 Attack: it keeps a piece.";
  if (T[SOUL]) Object.assign(T[SOUL], { name: "A Piece of Rhett's Soul", text: soulText });
  if (typeof RELIC_LORE !== "undefined") RELIC_LORE[SOUL] = "A small blue pearl, cold in the hand. Whatever kills Rhett keeps a piece of him. This time, that was you. Crush it and he'd feel somewhat more whole again. Keep it and it keeps your dead walking.";
  const ros = (window.tsEliteRoster || []).find((e) => e.id === "rhett");
  if (ros) Object.assign(ros, { heirloom: "A Piece of Rhett's Soul", heirloomEffect: soulText });
  if (window.tsTrinketsV2?.[SOUL]) Object.assign(window.tsTrinketsV2[SOUL], { name: "A Piece of Rhett's Soul", text: soulText });

  /* ── starting trinket: the captain's style ── */
  TS_EVENTS.on("run:start", () => {
    if (!R || R.company == null) return;
    const want = STARTER[R.company]?.[R.captain || 0];
    if (!want) return;
    const old = OLD_STARTER[R.company];
    if (!R.trinkets || !R.trinkets.length) R.trinkets = [want];
    else if (R.trinkets.length === 1 && R.trinkets[0] === old) R.trinkets = [want];
    if (typeof M !== "undefined" && M.seenTrinkets && !M.seenTrinkets.includes(want)) M.seenTrinkets.push(want);
  });

  // the first enemies to take the field (waves arrive on the enemy turn)
  function ratCage() {
    if (!own("pl_ratcage") || !window.tsAddRot || S().rats || !liveFoes().length) return;
    S().rats = true;
    liveFoes().forEach((f) => window.tsAddRot(f, 1));
    log("Rat-Catcher's Cage: the first wave carries Rot.");
  }

  /* ── battle start ── */
  TS_EVENTS.on("battle:start", () => {
    if (!B || !R) return;
    ratCage();
    if (own("wg_muster") && B.allies.length < 6) {
      try { summon("free_recruit"); log("The Muster Roll: a Recruit takes the field."); } catch (e) {}
      if (typeof renderBattle === "function") renderBattle();
    }
  });

  /* ── deploying ── */
  TS_EVENTS.on("unit:deployed", ({ unit: u }) => {
    if (!B || !u || u.tsTr2Seen) return;
    u.tsTr2Seen = true;
    u.tsArrTurn = B.turn;
    const s = freshTurn();
    try {
      if (own("wg_pennant") && !s.roleNew) {
        const role = cd(u).role;
        if (role && !live().some((x) => x !== u && cd(x).role === role)) {
          s.roleNew = true;
          u.atk += 1; u.hp += 1; u.max += 1;
          pop(u, true, "+1/+1");
        }
      }
      if (own("wg_whistle")) { u.tsHeldSlot = u.slot; u.tsHeld = Math.max(held(u), 1); }
      if (!s.firstUnit && !u.tsToken) {
        s.firstUnit = true;
        if (own("fs_rivets")) { armor(u, 3); u.tsSpiked = true; pop(u, true, "Spiked"); }
        if (own("fs_dirt")) { u.tsScarred = true; pop(u, true, "Scarred"); }
      }
      if (own("fs_hooks") && alone(u) && window.tsAddTrophy) window.tsAddTrophy(u, 1);
      if (isBeast(u)) {
        if (own("bm_fetish") && !live().some(isHandler)) { u.ready = true; pop(u, true, "Charge"); }
        if (own("bm_honey") && isBear(u)) { u.tsMovesU = [...new Set([...(u.tsMovesU || []), "maul"])]; pop(u, true, "Maul"); }
      }
    } catch (e) { console.warn("ts-trinket-rework deploy", e); }
  });

  /* ── attack ── */
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe = false) {
    let a = priorAtk.apply(this, arguments);
    if (!B || !u || foe || !B.allies.includes(u)) return a;
    if (own("fs_whetstone") && alone(u)) a += 1;
    if (own("bm_horn") && isWolf(u) && live().filter(isWolf).length >= 2) a += 1;
    if (own("bm_crown") && isBeast(u) && u.tsArrTurn === B.turn) a += 2;
    if (own("pl_rosary")) { const f = window.tsPlagueFallen?.() || 0; a += f >= 6 ? 2 : f >= 3 ? 1 : 0; }
    return a;
  };
  window.effectiveAttack = effectiveAttack;

  /* ── blood ── */
  function bloodCheck() {
    if (!B) return;
    const s = freshTurn();
    const paid = Number(B.tsBloodPaid) || 0;
    if (own("pl_lancet") && !s.lancet && paid > (s.paidSeen || 0)) {
      s.lancet = true;
      draw(1);
      log("Bloodletter's Lancet: you draw a card.");
    }
    s.paidSeen = paid;
    if (own("pl_chalice")) {
      while ((s.chalice || 0) < 3 && paid >= 6 * ((s.chalice || 0) + 1)) {
        s.chalice = (s.chalice || 0) + 1;
        liveFoes().forEach((f) => tsDamageUnit(f, 4));
        log("Chalice of the Red Debt: 4 damage to every enemy unit.");
        cleanup();
      }
    }
  }
  // playing a card (01-core's pay(i)) may spend blood; Commands get cheaper with the Lead
  const priorPay = pay;
  pay = function (i) {
    const id = B?.hand?.[i];
    const n = B?.hand?.length || 0;
    const r = priorPay.apply(this, arguments);
    if (B) {
      // the Lead's discount is spent once a Command actually leaves the hand
      if (id && C[id]?.tsCommand && own("bm_lead") && B.hand.length < n) freshTurn().lead = true;
      bloodCheck();
    }
    return r;
  };
  const priorCost = battleCardCost;
  battleCardCost = function (id) {
    const c = priorCost.apply(this, arguments);
    if (B && own("bm_lead") && C[id]?.tsCommand && !freshTurn().lead) return Math.max(0, c - 1);
    return c;
  };
  window.battleCardCost = battleCardCost;

  /* ── deaths ── */
  TS_EVENTS.on("unit:died", ({ unit: d, side }) => {
    if (!B || !d) return;
    try {
      if (side === "ally") {
        if (own("pl_bowl")) {
          const w = live().filter((x) => x !== d).sort((a, b) => a.hp - b.hp)[0];
          if (w) { armor(w, 2); pop(w, true, "+2 Armor"); }
        }
        const s = freshTurn();
        if (own("wg_roll") && isCiv(d) && !s.civRoll && !d.tsToken && B.allies.length < 6) {
          s.civRoll = true;
          B.tsSilent = (B.tsSilent || 0) + 1;
          if (!B.allies.some((x) => x.hp > 0 && x.slot === d.slot)) tsRequestedSlot = d.slot;
          try { summon("free_recruit"); } finally { B.tsSilent--; }
          log("Roll of the Missing: a Recruit answers to the name.");
        }
        // the piece of Rhett's soul: the one who rises comes back whole, and the killer keeps a piece
        if (own(SOUL) && B.tsRising?.some((x) => x.origin === (d.tsOrigin || d.uid)) && !S().soul) {
          S().soul = true;
          (S().soulRise ??= []).push(d.tsOrigin || d.uid);
          const f = liveFoes().find((x) => x.slot === d.slot) || liveFoes()[0];
          if (f) { f.atk = Math.max(0, f.atk - 2); pop(f, false, "−2 Attack"); log("A piece of Rhett's soul: " + (C[f.id]?.name || "the enemy") + " keeps a piece, and loses 2 Attack."); }
        }
      } else if (side === "foe" && own("pl_rotcenser") && (Number(d.tsRot) || 0) > 0 && window.tsAddRot) {
        const n = Math.max(1, Math.floor(d.tsRot / 2));
        liveFoes().filter((x) => x !== d).forEach((x) => window.tsAddRot(x, n));
        log("Censer of Sweet Rot: Rot " + n + " spreads.");
      }
    } catch (e) { console.warn("ts-trinket-rework death", e); }
  });

  /* ── turn start ── */
  TS_EVENTS.on("turn:start", () => {
    if (!B) return;
    try {
      const s = freshTurn();
      const al = live();
      if (own("formation") && (window.tsWingsRoles?.() || 0) >= 5) { B.energy++; log("Clasps of the Three Arms: all five roles stand. +1 energy."); }
      if (own("wg_stake")) al.filter((u) => held(u) >= 3).forEach((u) => { armor(u, 1); temp(u, 1); });
      if (own("fs_anvil")) al.filter((u) => (u.armor || 0) > 0).forEach((u) => armor(u, u.tsSpiked || cd(u).tsSpiked ? 2 : 1));
      // risen with a piece of Rhett's soul: whole again
      if (s.soulRise?.length) {
        for (const o of s.soulRise.splice(0)) {
          const u = B.allies.find((x) => x.tsOrigin === o);
          if (u) { u.hp = u.max; pop(u, true, "Whole"); }
        }
      }
      ratCage();
      bloodCheck();
      // redraw only if one of these trinkets is carried
      if (["formation", "wg_stake", "fs_anvil", "pl_ratcage", "pl_lancet", "pl_chalice", "ts_token_rhett"].some(own) && typeof renderBattle === "function") renderBattle();
    } catch (e) { console.warn("ts-trinket-rework turn", e); }
  });
})();
/* ── own art for the reworked trinkets and Rhett's pearl (ChatGPT, 2026-12-16) ── */
(function () {
  const ART = {
    bm_crown: "assets/ce970e37f5e3.webp",
    bm_fetish: "assets/8e542bacc623.webp",
    bm_honey: "assets/72bea6a79659.webp",
    bm_horn: "assets/82aca8000735.webp",
    bm_lead: "assets/4aaf383e7516.webp",
    fs_anvil: "assets/da937f867671.webp",
    fs_dirt: "assets/997f92bd019a.webp",
    fs_hooks: "assets/8c748fa13930.webp",
    fs_rivets: "assets/48b4c8b0411d.webp",
    pl_chalice: "assets/d2f2cbc1753e.webp",
    pl_lancet: "assets/b9a686b7a281.webp",
    pl_ratcage: "assets/7158ed800c0d.webp",
    pl_rosary: "assets/248ad9aa321c.webp",
    pl_rotcenser: "assets/43541692d53d.webp",
    ts_token_rhett: "assets/21792f55eef6.webp",
    wg_muster: "assets/466f0565a254.webp",
    wg_pennant: "assets/6a02906c2a9a.webp",
    wg_stake: "assets/1b712743a50d.webp",
    wg_whistle: "assets/be5a20700a89.webp",
  };
  if (typeof PORTRAIT_ART !== "undefined") for (const [id, src] of Object.entries(ART)) PORTRAIT_ART["t_" + id] = src;
})();
/* ── end ts-trinket-rework ── */
