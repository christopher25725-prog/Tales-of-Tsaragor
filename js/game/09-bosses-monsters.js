/* Tales of Tsaragor — js/game/09-bosses-monsters.js
   Bosses v2 (Iron Castellan rework, three bosses per act for Acts II–III), boss art v2, monster hunts, Hunt effects.
   Part 9 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 16052–17277 of js/game.js. */
/* ════════════════════════════════════════════════════════════════════
   ts-bosses-v2 — the Iron Castellan rework and three bosses each for
   Acts II and III, in the vein of the Matriarch and the Abbess
   ════════════════════════════════════════════════════════════════════
   Every boss has three named phases (by health), one signature mechanic
   on a visible countdown, a counterplay, and a final phase in which the
   boss takes the field as a legendary unit; while that unit stands the
   boss cannot fall below 1 health. After the win you claim one of four
   signature cards (they also fight for the boss in its waves).
   Act I bosses stay in ts-boss-rework-act-one-v1; this section adds the
   Castellan's mechanics there and runs Acts II and III itself, sharing the
   Act I reward flow (tsBossActOneDefinitions, tsClaimBossCard).
   State lives on B.tsBoss; nothing here runs outside a boss battle. */
(function () {
  const ROMAN = ["I", "II", "III"];
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || (typeof EMBEDDED_ASSETS !== "undefined" && EMBEDDED_ASSETS[k]))) || "";
  const legendary = (id) => Object.assign(C[id], { rarity: "legendary", rare: true, uncommon: false, eventOnly: true });
  function bossCard(id, name, cost, atk, hp, artKey, role, extra, lore) {
    troop(id, name, cost, atk, hp, "soldier", role, extra);
    legendary(id);
    CARD_ART[id] = art(artKey) || art("soldier");
    if (lore) CARD_LORE[id] = lore;
  }
  function bossTactic(id, name, cost, text, artKey, extra, lore) {
    spell(id, name, cost, text, "rwSpell", "rites", extra);
    legendary(id);
    CARD_ART[id] = art(artKey) || art("rites");
    if (lore) CARD_LORE[id] = lore;
  }
  function bossUnit(id, name, atk, hp, artSrc, extra, lore) {
    troop(id, name, 6, atk, hp, "soldier", "commander", { enemy: true, ...extra });
    legendary(id);
    CARD_ART[id] = artSrc;
    if (lore) CARD_LORE[id] = lore;
  }

  /* ── cards ─────────────────────────────────────────────────────────── */
  // Act I · the Iron Castellan takes the field
  bossUnit("ts_castellan_unit", "The Iron Castellan", 4, 15, "assets/3d21a1c87f71.jpg",
    { guard: true, text: "Guard. Enters with 4 Armor. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "Nineteen winters on that gate. He means to hold it for one more.");

  // Act II · the Oath Collector
  bossCard("ts_col_scribe", "Ledger Scribe", 2, 1, 5, "surgeon", "support",
    { text: "Death or sacrifice: draw 2 cards.", rw: { death: [["draw", 2]] } },
    "Every name in the ledger was written in the same patient hand.");
  bossCard("ts_col_enforcer", "Sworn Enforcer", 3, 4, 5, "shieldwall", "infantry",
    { guard: true, text: "Guard. Deploy: gain 3 Armor.", rw: { deploy: [["armorSelf", 3]] } },
    "Swore an oath to collect. Nobody's ever asked him to forgive. Wouldn't matter.");
  bossCard("ts_col_hound", "Debt Hound", 2, 3, 3, "warhound", "beast",
    { beast: true, entry: "ready", text: "Charge." },
    "It knows the smell of an unpaid promise.");
  bossTactic("ts_col_call", "Call in the Debt", 2, "Deal 5 damage to an enemy. Heal your captain for the damage dealt.", "drain",
    { target: "enemy", damaging: true, rw: { ops: [["hitTarget", 5], ["healDealt"]] } },
    "Interest compounds. So does resentment.");
  bossUnit("ts_collector_unit", "The Oath Collector", 4, 15, "assets/6838cf8008b2.webp",
    { text: "Foreclose: units he kills join his side. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "He has come for what remains of every oath your company ever broke.");

  // Act II · the Ash Marshal
  bossCard("ts_mar_bearer", "Torn Standard-Bearer", 3, 1, 6, "bannerman", "support",
    { enemyAura: true, text: "Deploy: give your other units +1 Attack. (For the Marshal: his other units deal +1 damage.)", rw: { deploy: [["atkAllies", 1]] } },
    "The banner is mostly holes now. They still follow it. Habit.");
  bossCard("ts_mar_lancer", "Ashen Lancer", 3, 4, 3, "marauder", "cavalry",
    { entry: "ready", text: "Charge." },
    "Rode out with the Marshal in the first retreat. Never stopped riding.");
  bossCard("ts_mar_marksman", "Oathless Marksman", 2, 3, 2, "asharcher", "archer",
    { text: "Deploy: deal 1 damage to all enemy units. (For the Marshal: strengthens his Volley.)", rw: { deploy: [["hitFoes", 1]] } },
    "Paid by the arrow, and never short of arrows.");
  bossTactic("ts_mar_raise", "Raise the Broken Standard", 2, "Give your units +1 Attack and 2 Armor.", "laststand",
    { target: "none", rw: { ops: [["atkAllies", 1], ["armorAllies", 2]] } },
    "A torn flag is still a flag.");
  bossUnit("ts_marshal_unit", "The Ash Marshal", 5, 14, art("ashen_sergeant") || art("bannerman"),
    { text: "Last Charge: attacks twice each enemy turn. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "Lost a war. A king. An army. Hasn't lost his nerve yet.");

  // Act II · the Pitchmaster
  bossCard("ts_pit_sapper", "Pitch Sapper", 2, 2, 3, "sapper", "infantry",
    { text: "Deploy: deal 2 damage to the enemy captain.", rw: { deploy: [["hitCommander", 2]] } },
    "Smells of tar, sulphur and very old burns.");
  bossCard("ts_pit_arbalist", "Siege Arbalist", 3, 3, 4, "arbalest", "archer",
    { text: "At the start of your turn, deal 1 damage to all enemy units.", rw: { turn: [["hitFoes", 1]] } },
    "Crank, load, wait. The waiting is the part they teach.");
  bossCard("ts_pit_mantlet", "Mantlet Bearer", 2, 1, 6, "shieldwall", "infantry",
    { guard: true, text: "Guard. Deploy: adjacent allies gain 2 Armor.", rw: { deploy: [["armorAdj", 2]] } },
    "A wall of oak and wet hides. Stinks like a tannery. Carried by a man who complains about it the whole way.");
  bossTactic("ts_pit_barrage", "Pitch Barrage", 2, "Deal 2 damage to every enemy, including their captain.", "volley",
    { target: "none", damaging: true, rw: { ops: [["hitAll", 2]] } },
    "The sky goes dark, then bright, then very loud.");
  bossUnit("ts_pitch_unit", "The Pitchmaster", 3, 13, art("arbalest"),
    { text: "Marks two fields each enemy turn. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "Measures distance in heartbeats. Mercy in barrels.");

  // Act III · the Saint Beneath the Bells
  bossCard("ts_sai_ringer", "Bell-Ringer", 3, 2, 4, "choir", "support",
    { text: "At the start of your turn, deal 1 damage to all enemy units. (For the Saint: each Silence hurts your units.)", rw: { turn: [["hitFoes", 1]] } },
    "The rope wore through his palms years ago. He still pulls.");
  bossCard("ts_sai_choir", "Choir of Ash", 2, 1, 4, "choir", "support",
    { choir: true, text: "At the start of your turn, heal your captain for 2. (For the Saint: heals him 2 each enemy turn.)", rw: { turn: [["healCaptain", 2]] } },
    "They sing the hymn the bells forgot.");
  bossCard("ts_sai_penitent", "Bellbound Penitent", 3, 3, 7, "penitent", "infantry",
    { guard: true, text: "Guard." },
    "Chained to the bell-frame by choice. Unchained by none.");
  bossTactic("ts_sai_toll", "The Last Toll", 2, "All enemy units lose 1 Attack. Deal 2 damage to every enemy, including their captain.", "blight",
    { target: "none", damaging: true, rw: { ops: [["weakenFoes", 1], ["hitAll", 2]] } },
    "After the last toll, nothing in the abbey moved for a year.");
  bossUnit("ts_saint_unit", "The Saint Beneath the Bells", 6, 26, "assets/679a579b9726.webp",
    { text: "Hymn of Ending: at the start of each enemy turn, all your units take 1 damage. Unbreakable: while it stands, the boss cannot fall below 1 health." },
    "The bells are broken. What waited beneath them has finished waiting.");

  // Act III · the Reliquary Warden
  bossCard("ts_rel_acolyte", "Bone Acolyte", 1, 1, 3, "hollow_novice", "follower",
    { text: "Death or sacrifice: draw a card.", rw: { death: [["draw", 1]] } },
    "He sorts the bones by size, then by sin.");
  bossCard("ts_rel_guard", "Reliquary Guard", 3, 2, 7, "abomination", "infantry",
    { guard: true, text: "Guard. Deploy: gain 3 Armor.", rw: { deploy: [["armorSelf", 3]] } },
    "Armour stitched from the reliquaries of eleven saints.");
  bossCard("ts_rel_knight", "Hollow Knight", 4, 5, 6, "silent_executioner", "infantry",
    { text: "Deals +2 damage to wounded enemy units.", rw: { vsWounded: 2 } },
    "Empty beneath the helm. Full of purpose.");
  bossTactic("ts_rel_claim", "Claim the Relics", 1, "Give an ally +2 Attack and +2 Health.", "bastion",
    { target: "ally", rw: { ops: [["growTarget", 2, 2]] } },
    "Holy bones make poor weapons. Excellent luck, though. Good price, too.");
  bossUnit("ts_warden_unit", "The Reliquary Warden", 6, 24, art("reliquary_keeper"),
    { guard: true, text: "Guard. Bone Ward: takes 1 less damage for each Relic on the field. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "He keeps the dead in order. He's got a shelf in mind for you.");

  // Act III · the Silent Abbot
  bossCard("ts_abt_brother", "Silent Brother", 2, 2, 5, "confessor", "support",
    { text: "Deploy: all enemy units lose 1 Attack.", rw: { deploy: [["weakenFoes", 1]] } },
    "Took the vow at nine. Hasn't missed a word since.");
  bossCard("ts_abt_vowkeeper", "Vowkeeper", 3, 3, 6, "penitent", "infantry",
    { guard: true, text: "Guard." },
    "Whoever speaks in the cloister answers to him.");
  bossCard("ts_abt_herald", "Tongueless Herald", 1, 2, 2, "shade", "follower",
    { text: "Death or sacrifice: all enemy units lose 1 Attack.", rw: { death: [["weakenFoes", 1]] } },
    "It still carries the message. It simply cannot deliver it.");
  bossTactic("ts_abt_vow", "Vow of Silence", 1, "An enemy unit loses 3 Attack.", "ts_cap_17",
    { target: "foeUnit", rw: { ops: [["weakenTarget", 3]] } },
    "Silence isn't the absence of sound. It's a weapon, held very still.");
  bossUnit("ts_abbot_unit", "The Silent Abbot", 5, 26, art("confessor"),
    { text: "Silences two of your units each enemy turn; they lose 1 Attack. Unbreakable: while he stands, the boss cannot fall below 1 health." },
    "His last sermon has lasted twenty years. Not one word in it.");

  /* ── boss definitions ─────────────────────────────────────────────── */
  const live = (list) => (list || []).filter((u) => u.hp > 0);
  const alive = (id) => live(B?.foes).some((u) => u.id === id);
  const count = (id) => live(B?.foes).filter((u) => u.id === id).length;
  const freeFoeSlot = (pref = [2, 3, 1, 4, 0, 5]) => pref.find((i) => !B.foes.some((f) => f.hp > 0 && f.slot === i));
  const allyAt = (slot) => live(B.allies).find((u) => u.slot === slot);
  const strongest = (n, skip = () => false) =>
    live(B.allies).filter((u) => !skip(u)).sort((a, b) => effectiveAttack(b) - effectiveAttack(a) || b.hp - a.hp).slice(0, n);
  const every = (n) => B.turn % n === 0;
  const inTurns = (n) => {
    const r = n - (B.turn % n || n);
    return r === 0 ? "this enemy turn" : "in " + r + " enemy turn" + (r === 1 ? "" : "s");
  };
  const name = (u) => C[u.cardId || u.id]?.name || "a unit";

  const NEW = [
    {
      id: "collector", act: 2, name: "The Oath Collector", hp: 46, kind: "ts_boss",
      subtitle: "Every Promise Has a Price", unitId: "ts_collector_unit", portrait: "assets/6838cf8008b2.webp",
      rule: "Each of your fallen units is a Debt. Every third enemy turn he collects: 2 health plus 1 per Debt, and 8 gold per Ledger Scribe. While he counts it he is Open: on your next turn he takes half again as much damage.",
      cards: ["ts_col_scribe", "ts_col_enforcer", "ts_col_hound", "ts_col_call"],
      phases: ["The Ledger Opens", "Interest Accrues", "Foreclosure"],
      notes: ["His clerks tally every fallen soldier.", "The enforcers come for payment.", "The Collector comes in person."],
      waves: [
        [["ts_col_scribe", "ashpike"], ["ts_col_hound", "bannerman"], ["ts_col_enforcer", "asharcher"]],
        [["ts_col_enforcer", "ts_col_hound"], ["ts_col_scribe"], ["ts_col_hound", "asharcher"]],
        [["ts_col_hound", "ts_col_enforcer"], ["ts_col_scribe", "ashen_sergeant"], ["ts_col_hound", "warhound"]],
      ],
      pre() {
        const s = B.tsBoss;
        if (!every(3)) return;
        const debts = Math.min(6, s.debts || 0);
        const amount = 2 + debts;
        B.hp -= amount;
        s.openTurn = B.turn + 1; // 2026-12-22: he no longer heals from it; he counts it, and that's your moment
        const scribes = count("ts_col_scribe");
        const gold = Math.min(R.gold, scribes * 8);
        R.gold -= gold;
        s.debts = 0;
        addLog("COLLECTION: the Oath Collector takes " + amount + " health" + (debts ? " (" + debts + " Debts)" : "") + (gold ? " and " + gold + " gold" : "") + ".");
        fx(".enemy-commander", "Collection −" + amount);
      },
      danger() { return "Collection " + inTurns(3) + " · Debts " + Math.min(6, B.tsBoss.debts || 0); },
      lines() { return ["Debts: " + (B.tsBoss.debts || 0) + " (each fallen unit adds 1, max 6) · Ledger Scribes: " + count("ts_col_scribe")]; },
    },
    {
      id: "marshal", act: 2, name: "The Ash Marshal", hp: 46, kind: "ts_boss",
      subtitle: "The Banner Still Stands", unitId: "ts_marshal_unit", portrait: art("ashen_sergeant") || art("bannerman"),
      rule: "Every Torn Standard gives his other units +1 damage. Every second enemy turn his marksmen volley your two weakest units. While they reload he is Open: on your next turn he takes half again as much damage.",
      cards: ["ts_mar_bearer", "ts_mar_lancer", "ts_mar_marksman", "ts_mar_raise"],
      phases: ["Form the Line", "The Volley", "The Last Charge"],
      notes: ["Deserters rally beneath torn banners.", "The marksmen find their range.", "The Marshal rides at the head of his men."],
      waves: [
        [["ts_mar_bearer", "ashpike"], ["ts_mar_marksman", "ts_mar_lancer"], ["ashpike", "ts_mar_marksman"]],
        [["ts_mar_lancer", "ts_mar_bearer"], ["ts_mar_marksman"], ["ts_mar_lancer", "war_drummer"]],
        [["ts_mar_lancer", "ts_mar_marksman"], ["ts_mar_bearer", "ts_mar_lancer"], ["ts_mar_marksman", "ashen_sergeant"]],
      ],
      pre() {
        const marshal = live(B.foes).find((u) => u.id === "ts_marshal_unit");
        if (marshal && marshal.tsArrived !== B.turn) {
          const t = typeof window.tsEnemyCombatTargetFor === "function" ? window.tsEnemyCombatTargetFor(marshal) : null;
          const a = enemyAttack(marshal);
          if (t) {
            const back = effectiveAttack(t);
            hitAllyFromEnemy(marshal, t, a);
            hitEnemyWithDevour(t, marshal, back);
            addLog("LAST CHARGE: the Ash Marshal strikes " + name(t) + " first.");
          } else {
            B.hp -= a;
            addLog("LAST CHARGE: the Ash Marshal strikes your captain for " + a + ".");
          }
          cleanup();
          if (!B) return;
        }
        if (!every(2)) return;
        B.tsBoss.openTurn = B.turn + 1;
        const bonus = Math.min(2, count("ts_mar_marksman"));
        const targets = live(B.allies).sort((a, b) => a.hp - b.hp || a.slot - b.slot).slice(0, 2);
        targets.forEach((u) => tsDamageUnit(u, 2 + bonus));
        if (targets.length) addLog("VOLLEY: arrows strike " + targets.map(name).join(" and ") + " for " + (2 + bonus) + ".");
        targets.forEach((u) => fx(slotSel(true, u.slot), "Volley −" + (2 + bonus)));
      },
      danger() { return "Volley " + inTurns(2) + " · " + (2 + Math.min(2, count("ts_mar_marksman"))) + " damage to your two weakest"; },
      lines() { return ["Torn Standards: " + count("ts_mar_bearer") + " (each gives his other units +1 damage)"]; },
    },
    {
      id: "pitchmaster", act: 2, name: "The Pitchmaster", hp: 46, kind: "ts_boss",
      subtitle: "Fire from the Hill", unitId: "ts_pitch_unit", portrait: art("arbalest"),
      rule: "Each enemy turn he marks one of your fields; the shot lands next enemy turn (6 damage, 2 to neighbours). Withdraw or keep the field empty: a shot that hits nothing leaves him Open, and on your next turn he takes half again as much damage.",
      cards: ["ts_pit_sapper", "ts_pit_arbalist", "ts_pit_mantlet", "ts_pit_barrage"],
      phases: ["Ranging Shots", "The Bombardment", "Fire from the Hill"],
      notes: ["Spotters chalk your positions.", "The engines find their rhythm.", "The Pitchmaster lights the barrels himself."],
      waves: [
        [["ts_pit_mantlet", "sapper"], ["ts_pit_arbalist", "ashpike"], ["ts_pit_sapper", "ts_pit_mantlet"]],
        [["ts_pit_arbalist", "ts_pit_sapper"], ["arbalest"], ["ts_pit_sapper", "asharcher"]],
        [["ts_pit_sapper", "ts_pit_arbalist"], ["ts_pit_mantlet"], ["arbalest", "ts_pit_arbalist"]],
      ],
      pre() {
        const s = B.tsBoss;
        for (const slot of s.marks || []) {
          const u = allyAt(slot);
          if (u) {
            tsDamageUnit(u, 6);
            addLog("PITCH SHOT lands on field " + (slot + 1) + ": " + name(u) + " takes 6.");
          } else { s.openTurn = B.turn + 1; addLog("PITCH SHOT lands on empty field " + (slot + 1) + ". He's Open while he reloads."); }
          live(B.allies).filter((x) => Math.abs(x.slot - slot) === 1).forEach((x) => tsDamageUnit(x, 2));
          fx(slotSel(true, slot), "Pitch!");
        }
        cleanup();
        if (!B) return;
        const n = alive("ts_pitch_unit") ? 2 : 1;
        const picks = strongest(n).map((u) => u.slot);
        while (picks.length < n) {
          const empty = [2, 3, 1, 4, 0, 5].find((x) => !picks.includes(x));
          if (empty === undefined) break;
          picks.push(empty);
        }
        s.marks = picks;
        addLog("The Pitchmaster marks field" + (picks.length > 1 ? "s " : " ") + picks.map((x) => x + 1).join(" and ") + ".");
      },
      danger() {
        const m = B.tsBoss.marks || [];
        return m.length ? "Shot lands on field " + m.map((x) => x + 1).join(" & ") + " next enemy turn" : "He marks a field this enemy turn";
      },
      lines() { return ["Marked fields glow red on your side. A shot deals 6 to that field and 2 to its neighbours."]; },
    },
    {
      id: "saint", act: 3, name: "The Saint Beneath the Bells", hp: 62, kind: "ts_boss",
      subtitle: "The Bells Remember", unitId: "ts_saint_unit", portrait: "assets/679a579b9726.webp",
      rule: "The bell tolls each enemy turn and costs your captain 1 health; every third toll brings Silence (1 less energy next turn) and each Bell-Ringer hits all your units. Choirs heal the Saint.",
      cards: ["ts_sai_ringer", "ts_sai_choir", "ts_sai_penitent", "ts_sai_toll"],
      phases: ["The First Toll", "The Bells Remember", "The Hymn of Ending"],
      notes: ["The choir gathers beneath the broken bells.", "The tolling grows heavier.", "The Saint rises from beneath the bells."],
      waves: [
        [["ts_sai_choir", "penitent"], ["ts_sai_ringer", "choir"], ["ts_sai_penitent", "shade"]],
        [["ts_sai_ringer", "ts_sai_penitent"], ["ts_sai_choir", "wax_martyr"], ["ts_sai_ringer", "penitent"]],
        [["ts_sai_penitent", "ts_sai_ringer"], ["ts_sai_choir", "abomination"], ["ts_sai_ringer", "silent_executioner"]],
      ],
      pre() {
        const s = B.tsBoss;
        if (alive("ts_saint_unit")) {
          live(B.allies).forEach((u) => tsDamageUnit(u, 1));
          addLog("HYMN OF ENDING: all your units take 1 damage.");
          cleanup();
          if (!B) return;
        }
        s.toll = (s.toll || 0) + 1;
        B.hp -= 1;
        addLog("The bell tolls: your captain loses 1 health.");
        if (s.toll % 3 !== 0) return;
        s.silenceTurn = B.turn + 1;
        const ringers = count("ts_sai_ringer");
        if (ringers) live(B.allies).forEach((u) => tsDamageUnit(u, ringers));
        addLog("THE BELL TOLLS THRICE: Silence falls (1 less energy next turn)" + (ringers ? "; the ringers deal " + ringers + " to all your units" : "") + ".");
        fx(".battle .allied-formation", "Silence");
      },
      danger() {
        const t = (B.tsBoss.toll || 0) % 3;
        return t === 2 ? "Silence this enemy turn (third toll)" : "Toll " + (t + 1) + " of 3 this enemy turn";
      },
      lines() { return ["Bell-Ringers: " + count("ts_sai_ringer") + " · Choirs heal the Saint each enemy turn. Kill them."]; },
    },
    {
      id: "warden", act: 3, name: "The Reliquary Warden", hp: 60, kind: "ts_boss",
      subtitle: "The Dead Are Kept in Order", unitId: "ts_warden_unit", portrait: art("reliquary_keeper"),
      rule: "His fallen soldiers leave Relics. Every third enemy turn he absorbs them: 3 health each, and +1 Attack to his army. Stand opposite a Relic to claim it (+1/+1).",
      cards: ["ts_rel_acolyte", "ts_rel_guard", "ts_rel_knight", "ts_rel_claim"],
      phases: ["The Ossuary", "The Reliquary Opens", "The Warden Walks"],
      notes: ["The acolytes sort the bones.", "Every death feeds the reliquary.", "The Warden takes the field among his relics."],
      waves: [
        [["ts_rel_acolyte", "reliquary_keeper"], ["ts_rel_guard", "hollow_novice"], ["ts_rel_acolyte", "flesh_stitcher"]],
        [["ts_rel_knight", "ts_rel_acolyte"], ["ts_rel_guard", "reliquary_keeper"], ["ts_rel_acolyte", "ts_rel_knight"]],
        [["ts_rel_knight", "ts_rel_guard"], ["ts_rel_acolyte", "ts_rel_knight"], ["reliquary_keeper", "ts_rel_acolyte"]],
      ],
      pre() {
        const s = B.tsBoss;
        if (!every(3) || !(s.relics || []).length) return;
        const n = s.relics.length;
        B.enemy = Math.min(B.enemyMax, B.enemy + 3 * n);
        live(B.foes).forEach((u) => u.atk++);
        addLog("THE RELIQUARY FEEDS: the Warden absorbs " + n + " Relic" + (n > 1 ? "s" : "") + " (+" + 3 * n + " health" + ", his army gains +1 Attack" + ").");
        fx(".enemy-commander", "+" + 3 * n);
        s.relics = [];
      },
      playerTurn() {
        const s = B.tsBoss;
        for (const slot of [...(s.relics || [])]) {
          const u = allyAt(slot);
          if (!u) continue;
          u.atk++;
          u.hp++;
          u.max++;
          s.relics = s.relics.filter((x) => x !== slot);
          addLog(name(u) + " claims the Relic in field " + (slot + 1) + " (+1/+1).");
        }
      },
      danger() { return "Reliquary feeds " + inTurns(3) + " · Relics " + (B.tsBoss.relics || []).length; },
      lines() { return ["Relics mark his fields. Put a unit opposite a Relic: it claims it at your turn start."]; },
    },
    {
      id: "abbot", act: 3, name: "The Silent Abbot", hp: 62, kind: "ts_boss",
      subtitle: "The Vow of Silence", unitId: "ts_abbot_unit", portrait: art("confessor"),
      rule: "Every enemy turn he Silences your strongest unit: it cannot attack and loses Guard on your next turn. Once he takes the field he Silences two, and they lose 1 Attack.",
      cards: ["ts_abt_brother", "ts_abt_vowkeeper", "ts_abt_herald", "ts_abt_vow"],
      phases: ["Compline", "The Vow", "The Last Sermon"],
      notes: ["The brothers file into the cloister.", "The vow tightens around your company.", "The Abbot himself descends to keep the silence."],
      waves: [
        [["ts_abt_brother", "confessor"], ["ts_abt_herald", "ts_abt_vowkeeper"], ["ts_abt_herald", "choir"]],
        [["ts_abt_vowkeeper", "ts_abt_herald"], ["ts_abt_brother", "confessor"], ["ts_abt_herald", "silent_executioner"]],
        [["ts_abt_vowkeeper", "ts_abt_brother"], ["ts_abt_herald", "confessor"], ["silent_executioner", "ts_abt_herald"]],
      ],
      pre() {
        const final = alive("ts_abbot_unit");
        const picks = strongest(final ? 2 : 1, (u) => u.tsSilenced === B.turn + 1);
        picks.forEach((u) => (u.tsSilenced = B.turn + 1));
        if (final) picks.forEach((u) => (u.atk = Math.max(0, u.atk - 1)));
        if (picks.length) addLog("VOW OF SILENCE: " + picks.map(name).join(" and ") + (picks.length > 1 ? " are" : " is") + " Silenced next turn.");
        picks.forEach((u) => fx(slotSel(true, u.slot), "Silenced"));
      },
      playerTurn() {
        for (const u of B.allies) {
          u.tsSilencedNow = u.tsSilenced === B.turn;
          if (u.tsSilencedNow) u.ready = false;
        }
      },
      danger() { return alive("ts_abbot_unit") ? "Silences two units this enemy turn (−1 Attack)" : "Silences your strongest unit this enemy turn"; },
      lines() { return ["Silenced units cannot attack and lose Guard on your next turn."]; },
    },
  ];
  const castellan = {
    id: "castellan", act: 1, unitId: "ts_castellan_unit", name: "The Iron Castellan",
    rule: "Gate Armor: he gains 2 per Guard on his side each enemy turn and it absorbs damage to him. Every third enemy turn, Boiling Pitch hits your units standing opposite his. To pour it he opens the gate: his Gate Armor is gone, and on your next turn his Guards can't block and he takes half again as much damage.",
    pre() {
      const s = B.tsBoss;
      const guards = live(B.foes).filter((u) => unitGuard(u)).length;
      if (guards) {
        s.gate = Math.min(12, (s.gate || 0) + 2 * guards);
        addLog("GATE ARMOR: the Castellan raises his gate (" + s.gate + " armor).");
      }
      if (!every(3)) return;
      s.gate = 0; // 2026-12-22: to pour the pitch he has to open the gate
      s.openTurn = B.turn + 1;
      const hit = live(B.allies).filter((u) => live(B.foes).some((f) => f.slot === u.slot));
      hit.forEach((u) => tsDamageUnit(u, 3));
      addLog(hit.length ? "BOILING PITCH: " + hit.map(name).join(", ") + " take 3 damage." : "BOILING PITCH splashes on empty ground.");
      hit.forEach((u) => fx(slotSel(true, u.slot), "Pitch −3"));
    },
    danger() { return (B.tsBoss.openTurn === B.turn ? "GATE OPEN: hit him past his Guards, for half again as much · " : "") + "Boiling Pitch " + inTurns(3) + ", then his gate stands open"; },
    lines() { return ["Gate Armor: " + (B.tsBoss.gate || 0) + " (absorbs damage to him; 2 per Guard each enemy turn)"]; },
  };
  for (const d of NEW) if (d.act === 2) {
    const danger = d.danger;
    d.danger = function () { return (B.tsBoss.openTurn === B.turn ? "OPEN NOW: he takes half again as much damage · " : "") + danger.call(d); };
  }
  const ALL = Object.fromEntries([...NEW, castellan].map((d) => [d.id, d]));
  const isMine = () => !!(B && B.tsBoss && ALL[B.tsBoss.id] && R?.active?.type === "boss");
  const def = () => (isMine() ? ALL[B.tsBoss.id] : null);
  const actDefs = (act) => NEW.filter((d) => d.act === act);

  // share the Act I definitions list so the reward screens and claims work
  const shared = window.tsBossActOneDefinitions;
  if (Array.isArray(shared)) {
    for (const d of NEW) if (!shared.some((x) => x.id === d.id)) shared.push(d);
    const cast = shared.find((x) => x.id === "castellan");
    if (cast) cast.rule = castellan.rule;
  }
  if (window.tsActOneBossArt) for (const d of NEW) window.tsActOneBossArt[d.id] = d.portrait;

  /* ── little effects ───────────────────────────────────────────────── */
  const slotSel = (allied, slot) => ".battle " + (allied ? ".allied-formation" : ".enemy-formation") + " .formation-slot:nth-child(" + (slot + 1) + ")";
  function fx(selector, text) {
    setTimeout(() => {
      const el = document.querySelector(selector);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const n = document.createElement("div");
      n.className = "tsb-pop";
      n.textContent = text;
      n.style.left = r.left + r.width / 2 + "px";
      n.style.top = r.top + r.height * 0.4 + "px";
      document.body.appendChild(n);
      setTimeout(() => n.remove(), 1700);
    }, 30);
  }

  /* ── phases and the boss taking the field ─────────────────────────── */
  const phaseOf = () => (B.enemy <= B.enemyMax * 0.3 ? 2 : B.enemy <= B.enemyMax * 0.65 ? 1 : 0);
  function phaseCheck(d) {
    const s = B.tsBoss;
    const ph = phaseOf();
    if (d.act !== 1 && s.phase !== ph && ph > (s.phase || 0)) {
      s.phase = ph;
      B.encounter.plan = d.waves[ph].map((w) => w.slice());
      addLog(d.name + ": " + d.phases[ph] + ".");
    }
    if (ph === 2 && !s.entered) {
      s.entered = true;
      if (live(B.foes).length >= 6) {
        const weakest = live(B.foes).sort((a, b) => a.hp - b.hp)[0];
        if (weakest) B.foes.splice(B.foes.indexOf(weakest), 1);
      }
      const u = unit(d.unitId);
      u.slot = freeFoeSlot();
      u.tsArrived = B.turn;
      if (d.id === "castellan") u.armor = 4;
      B.foes.push(u);
      addLog(d.name.toUpperCase() + " TAKES THE FIELD. While " + (d.id === "saint" ? "it stands" : "he stands") + ", the boss cannot fall below 1 health.");
      fx(slotSel(false, u.slot), "Takes the field");
    }
  }

  /* ── Gate Armor, Unbreakable, Debts, Relics ───────────────────────── */
  function sync() {
    if (!isMine()) return;
    const s = B.tsBoss, d = def();
    if (s.gate > 0 && Number.isFinite(s.lastEnemy) && B.enemy < s.lastEnemy) {
      const absorb = Math.min(s.gate, s.lastEnemy - B.enemy);
      B.enemy += absorb;
      s.gate -= absorb;
      if (absorb) addLog("Gate Armor absorbs " + absorb + " damage.");
    }
    // Open (Act II bosses, 2026-12-22): half again as much damage on this one turn
    if (s.openTurn === B.turn && s.preTurn !== B.turn && Number.isFinite(s.lastEnemy) && B.enemy < s.lastEnemy) {
      const more = Math.ceil((s.lastEnemy - B.enemy) / 2);
      B.enemy -= more;
      addLog("OPEN: " + more + " more damage.");
      fx(".enemy-commander", "Open −" + more);
    }
    if (d.unitId && alive(d.unitId) && B.enemy < 1) B.enemy = 1;
    s.lastEnemy = B.enemy;
  }
  const priorCleanup = window.cleanup;
  window.cleanup = cleanup = function () {
    if (isMine()) {
      const s = B.tsBoss;
      if (s.id === "collector")
        for (const u of B.allies) if (u.hp <= 0 && !u.tsDebt && u.id !== "free_recruit") { u.tsDebt = true; s.debts = Math.min(6, (s.debts || 0) + 1); }
      if (s.id === "warden")
        for (const f of B.foes)
          if (f.hp <= 0 && !f.tsRelic && f.id !== "ts_warden_unit" && Number.isInteger(f.slot)) {
            f.tsRelic = true;
            s.relics = [...new Set([...(s.relics || []), f.slot])];
          }
    }
    const r = priorCleanup.apply(this, arguments);
    sync();
    return r;
  };
  const priorCheck = checkEnd;
  checkEnd = function () {
    sync();
    return priorCheck.apply(this, arguments);
  };
  window.checkEnd = checkEnd;
  const priorDamage = window.tsDamageUnit;
  window.tsDamageUnit = tsDamageUnit = function (u, n) {
    if (u && u.id === "ts_warden_unit" && isMine() && B.tsBoss.id === "warden") n = Math.max(0, n - (B.tsBoss.relics || []).length);
    return priorDamage.call(this, u, n);
  };
  const priorGuard = unitGuard;
  unitGuard = function (u) {
    if (u && u.tsSilencedNow) return false;
    // the Castellan's gate stands open for one turn: his Guards don't block it
    if (B?.tsBoss?.id === "castellan" && B.tsBoss.openTurn === B.turn && B.tsBoss.preTurn !== B.turn && B.foes.includes(u) && isMine()) return false;
    return priorGuard.apply(this, arguments);
  };
  const priorHit = hitAllyFromEnemy;
  hitAllyFromEnemy = function (attacker, target, damage) {
    const r = priorHit.apply(this, arguments);
    if (attacker?.id === "ts_collector_unit" && target && target.hp <= 0 && isMine() && target.id !== "free_recruit") {
      const slot = freeFoeSlot();
      if (slot !== undefined && live(B.foes).length < 6) {
        const u = unit(target.cardId || target.id);
        u.slot = slot;
        u.tsForeclosed = true;
        B.foes.push(u);
        addLog("FORECLOSE: " + name(target) + " now fights for the Oath Collector.");
      }
    }
    return r;
  };

  /* ── battle start for Acts II and III ─────────────────────────────── */
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const act = R?.act;
    const mine = R?.active?.type === "boss" && (act === 1 || act === 2);
    let d = null;
    if (mine) {
      const pool = actDefs(act + 1);
      if (!R.active.tsBossId || !pool.some((x) => x.id === R.active.tsBossId)) R.active.tsBossId = pool[Math.floor(Math.random() * pool.length)].id;
      d = ALL[R.active.tsBossId];
      R.active.encounter = { name: d.name, hp: d.hp, kind: d.kind, rule: d.rule, plan: d.waves[0].map((w) => w.slice()), tsBossId: d.id };
    }
    const ret = priorBegin.apply(this, arguments);
    if (B && R?.active?.type === "boss") {
      if (d) {
        B.tsBoss = { id: d.id, phase: 0, phaseTurn: 0 };
        B.encounter = { ...B.encounter, name: d.name, hp: d.hp, kind: d.kind, rule: d.rule, plan: d.waves[0].map((w) => w.slice()) };
        B.name = d.name;
        B.enemy = d.hp;
        B.enemyMax = d.hp;
      }
      if (B.tsBoss && ALL[B.tsBoss.id]) {
        B.tsBoss.lastEnemy = B.enemy;
        renderBattle();
      }
    }
    return ret;
  };
  const priorIntent = window.intent;
  window.intent = intent = function () {
    const d = def();
    if (!d || d.act === 1) return priorIntent.apply(this, arguments);
    const w = d.waves[B.tsBoss.phase || 0], ix = (B.turn - 1) % w.length;
    return w[ix].filter((id) => C[id]).slice(0, Math.max(0, 6 - B.foes.length));
  };

  /* ── each enemy turn: phase, the boss's mechanic ──────────────────── */
  const blocked = () =>
    !B || targeting || (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) ||
    B.rwCapPick || B.commanderRedeploy || B.tsRecruitRallyPending || (B.archerShots > 0 && B.foes.some((f) => f.hp > 0));
  const priorEnd = window.endTurn;
  window.endTurn = endTurn = function () {
    const d = def();
    if (d && !blocked() && B.tsBoss.preTurn !== B.turn) {
      B.tsBoss.preTurn = B.turn;
      try {
        phaseCheck(d);
        d.pre && d.pre(d);
      } catch (e) {
        console.warn("ts-bosses-v2", e);
      }
      if (!B) return;
      cleanup();
      if (checkEnd()) return;
      renderBattle();
    }
    return priorEnd.apply(this, arguments);
  };
  const priorNewTurn = newTurn;
  newTurn = function () {
    const r = priorNewTurn.apply(this, arguments);
    const d = def();
    if (d) {
      const s = B.tsBoss;
      if (s.silenceTurn === B.turn) {
        B.energy = Math.max(0, B.energy - 1);
        addLog("Silence: you have 1 less energy this turn.");
      }
      try {
        d.playerTurn && d.playerTurn(d);
      } catch (e) {
        console.warn("ts-bosses-v2", e);
      }
      if (!d.playerTurn || d.id !== "abbot") B.allies.forEach((u) => (u.tsSilencedNow = false));
    }
    return r;
  };

  /* ── victory: claim a signature card (Acts II and III) ────────────── */
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const d = def();
    const mineAct = d && d.act !== 1 ? d : null;
    const result = priorVictory.apply(this, arguments);
    if (mineAct && R) {
      R.tsBossReward = { id: mineAct.id, act: R.act, ids: mineAct.cards.slice() };
      if (R.reward) {
        R.reward.ids = mineAct.cards.slice(0, 3);
        R.reward.tsBoss = mineAct.id;
      }
      save();
      if (R.reward) rewards();
      else if (typeof window.tsBossFinalReward === "function") window.tsBossFinalReward();
    }
    return result;
  };

  /* ── the phase banner, marks, relics and silence on the board ─────── */
  TS_RENDER.battle.step("bosses-v2", {
    around(next) {
    sync();
    const result = next();
    const d = def();
    if (!d) return result;
    const s = B.tsBoss;
    const head = document.querySelector(".battle-head") || document.querySelector("section.battle");
    let box = document.querySelector("#app .ts-boss-phase");
    if (!box && head) {
      box = document.createElement("div");
      box.className = "ts-boss-phase";
      head.appendChild(box);
    }
    if (box) {
      const phases = d.phases || ["The Shieldwall", "The Broken Line", "The Last Stand"];
      const notes = d.notes || ["", "", ""];
      const ph = d.act === 1 ? Number(s.phase) || 0 : s.phase || 0;
      const html =
        "<b>ACT " + ROMAN[d.act - 1] + " BOSS · " + phases[ph] + "</b>" +
        (notes[ph] ? "<span>" + notes[ph] + "</span>" : "") +
        "<span>Next danger: " + d.danger() + "</span>" +
        d.lines().map((l) => "<span>" + l + "</span>").join("") +
        (alive(d.unitId) ? "<span>Unbreakable: defeat " + C[d.unitId].name + " to finish the fight.</span>" : "");
      if (box.innerHTML !== html) box.innerHTML = html;
    }
    const allied = document.querySelectorAll(".battle .allied-formation .formation-slot");
    const enemy = document.querySelectorAll(".battle .enemy-formation .formation-slot");
    allied.forEach((el, i) => {
      const marked = s.id === "pitchmaster" && (s.marks || []).includes(i);
      el.classList.toggle("tsb-marked", marked);
      const u = allyAt(i);
      el.classList.toggle("tsb-silenced", !!(u && (u.tsSilencedNow || u.tsSilenced === B.turn + 1)));
    });
    enemy.forEach((el, i) => el.classList.toggle("tsb-relic", s.id === "warden" && (s.relics || []).includes(i) && !live(B.foes).some((f) => f.slot === i)));
    return result;
  }
  });

  window.tsBossDefinitionsV2 = ALL;
})();
/* ── end ts-bosses-v2 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-boss-art-v2 — art for the Act II and III bosses and their cards
   ════════════════════════════════════════════════════════════════════ */
(function () {
  const CARDS = {
      "ts_abt_brother": "assets/1e3d9de73fe0.webp",
      "ts_abt_herald": "assets/3aa078ee4167.webp",
      "ts_abt_vow": "assets/119848800d91.webp",
      "ts_abt_vowkeeper": "assets/9b483796c937.webp",
      "ts_col_call": "assets/abcd88359098.webp",
      "ts_col_enforcer": "assets/ea9ac8a17c02.webp",
      "ts_col_hound": "assets/0e0fcc469e9a.webp",
      "ts_col_scribe": "assets/b22a976e3708.webp",
      "ts_mar_bearer": "assets/d36377d0c038.webp",
      "ts_mar_lancer": "assets/fca22ed40854.webp",
      "ts_mar_marksman": "assets/0317fa335d8d.webp",
      "ts_mar_raise": "assets/d5db0e286acb.webp",
      "ts_pit_arbalist": "assets/a5f3f561e89a.webp",
      "ts_pit_barrage": "assets/40de434258cd.webp",
      "ts_pit_mantlet": "assets/b6bb1c9b620b.webp",
      "ts_pit_sapper": "assets/b81f116732fc.webp",
      "ts_rel_acolyte": "assets/355e48030472.webp",
      "ts_rel_claim": "assets/9ca4ccb3ad23.webp",
      "ts_rel_guard": "assets/c6f15e44dc07.webp",
      "ts_rel_knight": "assets/230cda8dcb58.webp",
      "ts_sai_choir": "assets/49b954b69d5a.webp",
      "ts_sai_penitent": "assets/8eac4168744c.webp",
      "ts_sai_ringer": "assets/ea962bdfdf80.webp",
      "ts_sai_toll": "assets/de1c0fe84a6c.webp"
  };
  const PORTRAITS = {"abbot": "assets/9ac2c1926a5d.webp", "marshal": "assets/2020f0f9dac0.webp", "pitchmaster": "assets/5656289907f0.webp", "warden": "assets/cc2c844b36fc.webp"};
  const UNITS = {"abbot": "ts_abbot_unit", "marshal": "ts_marshal_unit", "pitchmaster": "ts_pitch_unit", "warden": "ts_warden_unit"};
  for (const [id, src] of Object.entries(CARDS)) if (C[id]) CARD_ART[id] = src;
  for (const [boss, src] of Object.entries(PORTRAITS)) {
    if (window.tsActOneBossArt) window.tsActOneBossArt[boss] = src;
    const d = window.tsBossDefinitionsV2?.[boss];
    if (d) d.portrait = src;
    if (UNITS[boss] && C[UNITS[boss]]) CARD_ART[UNITS[boss]] = src;
  }
})();
/* ── end ts-boss-art-v2 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-monsters-v1 — monster hunts, special mercenaries, contract trinkets
   ════════════════════════════════════════════════════════════════════
   Monster hunts: a contract places a monster's lair on the map (a battle
   stop with node.monster). The monster fights as a unit; the enemy health
   bar is the monster's health, every hit aimed at the enemy captain lands on
   the monster, and the fight ends when it dies. Monsters are never
   recruited (no fate screen) and pay a rare card choice. Each has one
   mechanic on a visible countdown.
   Special mercenaries: four patrons who join you through their contracts.
   Contract trinkets: eight trinkets that only contracts give.
   Contracts themselves live in ts-contract-system-v1. */
(function () {
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || (typeof EMBEDDED_ASSETS !== "undefined" && EMBEDDED_ASSETS[k]))) || "";
  const live = (list) => (list || []).filter((u) => u.hp > 0);
  const name = (u) => C[u?.cardId || u?.id]?.name || "a unit";

  /* ── special mercenaries ──────────────────────────────────────────── */
  function merc(id, nm, cost, atk, hp, artKey, role, extra, lore) {
    troop(id, nm, cost, atk, hp, "soldier", role, { unique: true, eventOnly: true, ...extra });
    Object.assign(C[id], { rarity: "rare", rare: true, uncommon: false });
    CARD_ART[id] = art(artKey) || art("soldier");
    CARD_LORE[id] = lore;
  }
  merc("ts_merc_merra", "Merra the Pathfinder", 2, 2, 3, "scout", "archer",
    { text: "Deploy: draw 2 cards.", rw: { deploy: [["draw", 2]] } },
    "She's walked every road in Tsáragor twice. Some three times, on purpose.");
  merc("ts_merc_brannoc", "Old Brannoc", 3, 2, 5, "sergeant", "support",
    { text: "At the start of your turn, your units gain +1 Attack this turn.", rw: { turn: [["tempAllies", 1]] } },
    "Retired, he says. Then he corrects your grip.");
  merc("ts_merc_hale", "Sister Hale", 2, 1, 5, "medic", "support",
    { text: "At the start of your turn, heal all your units for 2.", rw: { turn: [["healAllies", 2]] } },
    "She's buried more soldiers than most captains have led. She'd rather not bury yours.");
  merc("ts_merc_gorm", "Gorm the Butcher", 4, 6, 6, "marauder", "infantry",
    { entry: "ready", text: "Charge. Deals +2 damage to wounded enemy units.", rw: { vsWounded: 2 } },
    "He settled his wager with you in coin. Then asked if he could come along. Cheaper than losing again.");

  /* ── contract trinkets ────────────────────────────────────────────── */
  const TR = {
    ts_t_scale: ["Bog Wyrm Scale", "The first unit you deploy in each battle gains 4 Armor.", "t_pennant"],
    ts_t_tooth: ["Gallows Hound Tooth", "After each victory, heal 4 health.", "t_blackcoin"],
    ts_t_heart: ["Ash Golem Heart", "Begin every battle with +1 maximum energy, as if prepared for war.", "t_heirloom"],
    ts_t_clapper: ["The Bell-Eater's Clapper", "Every third turn, deal 2 damage to all enemy units.", "t_paybook"],
    ts_t_compass: ["Mapmaker's Compass", "Fog never hides your road, and every encounter pays 12 gold.", "t_paybook"],
    ts_t_hook: ["The Pit-Master's Hook", "Each enemy unit you defeat pays 1 gold.", "t_blackcoin"],
    ts_t_ring: ["Swift Blade Signet", "The first unit you deploy each turn gains +1 Attack.", "t_heirloom"],
    ts_t_satchel: ["Quartermaster's Satchel", "Cycle 1 extra card on the first turn of each battle.", "t_pennant"],
  };
  for (const [id, [nm, text, artKey]] of Object.entries(TR)) {
    T[id] = { name: nm, text, rare: true, contract: true };
    if (typeof PORTRAIT_ART !== "undefined") PORTRAIT_ART["t_" + id] = PORTRAIT_ART[artKey] || PORTRAIT_ART.t_paybook;
  }
  window.tsContractTrinkets = Object.keys(TR);

  /* ── monster units ────────────────────────────────────────────────── */
  function monsterCard(id, nm, atk, hp, artKey, extra, lore) {
    troop(id, nm, 0, atk, hp, "soldier", "monster", { enemy: true, eventOnly: true, ...extra });
    Object.assign(C[id], { rarity: "legendary", rare: true });
    CARD_ART[id] = art(artKey) || art("abomination");
    CARD_LORE[id] = lore;
  }
  monsterCard("ts_mon_wyrm", "The Bog Wyrm", 4, 26, "abomination",
    { guard: true, text: "Guard. Regenerates 3 health each enemy turn. Every second enemy turn it swallows at your weakest unit (5 damage)." },
    "The reedfolk leave it a sheep at midsummer. This year it didn't wait.");
  monsterCard("ts_mon_hatchling", "Bog Hatchling", 2, 2, "raven", { text: "" }, "Small, wet and mostly teeth.");
  monsterCard("ts_mon_hound", "The Gallows Hound", 5, 22, "warhound",
    { text: "Attacks twice each enemy turn. Gains +1 Attack whenever it kills a unit. Every second enemy turn a war hound answers its howl." },
    "It was the hangman's dog. Now it's the hangman.");
  monsterCard("ts_mon_golem", "The Ash Golem", 3, 30, "abomination",
    { guard: true, text: "Guard. Gains 4 Armor each enemy turn. Every third enemy turn it slams the ground: 3 damage to all your units." },
    "Fennick built it to carry ash. It decided to carry Fennick.");
  monsterCard("ts_mon_belleater", "The Bell-Eater", 6, 26, "shade",
    { text: "Every third enemy turn it swallows your weakest unit whole and heals 6." },
    "It ate the bells first. The ringers took a little longer. Chewier.");

  const MONSTERS = {
    wyrm: {
      name: "The Bog Wyrm", unit: "ts_mon_wyrm", lair: "Hollowmere Fen",
      rule: "Slay the Wyrm to win. It regenerates 3 each turn and swallows at your weakest unit every second turn.",
      waves: [["ts_mon_hatchling"], ["ts_mon_hatchling", "ts_mon_hatchling"], []],
      pre(m) {
        m.hp = Math.min(m.max, m.hp + 3);
        if (B.turn % 2 === 0) {
          const t = live(B.allies).sort((a, b) => a.hp - b.hp)[0];
          if (t) { tsDamageUnit(t, 5); addLog("THE WYRM SWALLOWS at " + name(t) + " for 5."); pop(t, true, "Swallow −5"); }
        }
      },
      danger: () => (B.turn % 2 === 0 ? "Swallow this enemy turn (weakest unit, 5)" : "Swallow next enemy turn · regenerates 3"),
    },
    hound: {
      name: "The Gallows Hound", unit: "ts_mon_hound", lair: "Greyford Gallows",
      rule: "Slay the Hound to win. It attacks twice, grows on every kill, and howls for help every second turn.",
      waves: [["warhound"], [], ["poacher"]],
      pre(m) {
        const t = typeof window.tsEnemyCombatTargetFor === "function" ? window.tsEnemyCombatTargetFor(m) : null;
        if (t) {
          const back = effectiveAttack(t);
          hitAllyFromEnemy(m, t, enemyAttack(m));
          hitEnemyWithDevour(t, m, back);
          addLog("The Gallows Hound lunges at " + name(t) + ".");
        } else B.hp -= enemyAttack(m);
        if (B.turn % 2 === 0 && B.foes.length < 6) {
          const u = unit("warhound");
          u.slot = [0, 1, 3, 4, 5, 2].find((i) => !B.foes.some((f) => f.hp > 0 && f.slot === i));
          B.foes.push(u);
          addLog("HOWL: a war hound answers.");
        }
      },
      danger: () => (B.turn % 2 === 0 ? "Howl this enemy turn · attacks twice" : "Attacks twice · Howl next enemy turn"),
    },
    golem: {
      name: "The Ash Golem", unit: "ts_mon_golem", lair: "Fennick's Kiln",
      rule: "Slay the Golem to win. It gains 4 Armor every turn and slams all your units for 3 every third turn.",
      waves: [["ashpike"], ["asharcher"], []],
      pre(m) {
        m.armor = Math.min(20, (m.armor || 0) + 4);
        if (B.turn % 3 === 0) {
          live(B.allies).forEach((u) => tsDamageUnit(u, 3));
          addLog("THE GOLEM SLAMS: 3 damage to all your units.");
          pop(null, true, "Slam −3");
        }
      },
      danger: () => {
        const r = 3 - (B.turn % 3 || 3);
        return (r === 0 ? "Slam this enemy turn" : "Slam in " + r + " enemy turn" + (r > 1 ? "s" : "")) + " · Armor " + (mon()?.armor || 0);
      },
    },
    belleater: {
      name: "The Bell-Eater", unit: "ts_mon_belleater", lair: "The Drowned Belfry",
      rule: "Slay the Bell-Eater to win. Every third turn it swallows your weakest unit whole and heals 6.",
      waves: [["shade"], ["choir"], ["shade"]],
      pre(m) {
        if (B.turn % 3 !== 0) return;
        const t = live(B.allies).sort((a, b) => a.hp - b.hp)[0];
        if (t) {
          pop(t, true, "Swallowed");
          t.hp = 0;
          m.hp = Math.min(m.max, m.hp + 6);
          addLog("THE BELL-EATER swallows " + name(t) + " whole.");
        }
      },
      danger: () => {
        const r = 3 - (B.turn % 3 || 3);
        return r === 0 ? "Swallows your weakest unit this enemy turn" : "Swallow in " + r + " enemy turn" + (r > 1 ? "s" : "");
      },
    },
  };
  window.tsMonsters = MONSTERS;
  const mon = () => (B?.tsMonster ? B.foes.find((f) => f.id === MONSTERS[B.tsMonster.id]?.unit && f.hp > 0) : null);

  function pop(u, allied, text) {
    setTimeout(() => {
      const el = u ? document.querySelectorAll(".battle " + (allied ? ".allied-formation" : ".enemy-formation") + " .formation-slot")[u.slot] : document.querySelector(".battle .allied-formation");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const n = document.createElement("div");
      n.className = "tsb-pop";
      n.textContent = text;
      n.style.left = r.left + r.width / 2 + "px";
      n.style.top = r.top + r.height * 0.4 + "px";
      document.body.appendChild(n);
      setTimeout(() => n.remove(), 1700);
    }, 30);
  }

  /* ── placing a lair on the map (called by the contract module) ────── */
  window.tsPlaceMonster = function (id) {
    if (!R?.route || !MONSTERS[id]) return null;
    const rows = R.route;
    const row = rows[6] && rows[6].length === 3 ? 6 : Math.min(rows.length - 2, 5);
    const roadLane = rows[row].findIndex((n) => n.road === "wild");
    const node = rows[row][roadLane >= 0 ? roadLane : 1];
    if (!node || node.done) return null;
    Object.assign(node, { type: "battle", monster: id, mod: null, fog: false, mercenary: false });
    return node;
  };

  /* ── the fight ────────────────────────────────────────────────────── */
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const id = R?.active?.monster;
    const d = id && MONSTERS[id];
    if (d && !R.active.encounter) {
      R.active.encounter = { name: d.name, hp: C[d.unit].hp, kind: "ts_monster_" + id, rule: d.rule, plan: d.waves.map((w) => w.slice()) };
    }
    const r = priorBegin.apply(this, arguments);
    if (B && d && !B.tsMonster) {
      B.tsMonster = { id };
      const u = unit(d.unit);
      u.slot = 2;
      B.foes = B.foes.filter((f) => f.slot !== 2);
      B.foes.push(u);
      B.name = d.name;
      B.enemy = u.hp;
      B.enemyMax = u.max;
      B.tsMonster.last = B.enemy;
      addLog("THE HUNT: " + d.name + " — slay it to win.");
      renderBattle();
    }
    return r;
  };
  function msync() {
    if (!B?.tsMonster) return;
    const s = B.tsMonster, m = mon();
    if (m && Number.isFinite(s.last) && B.enemy < s.last) tsDamageUnit(m, s.last - B.enemy);
    const m2 = mon();
    B.enemy = m2 ? Math.max(1, m2.hp) : 0;
    if (m2) B.enemyMax = Math.max(m2.max, 1);
    s.last = B.enemy;
  }
  const priorCleanup = window.cleanup;
  window.cleanup = cleanup = function () {
    const r = priorCleanup.apply(this, arguments);
    msync();
    return r;
  };
  const priorCheck = checkEnd;
  checkEnd = window.checkEnd = function () {
    msync();
    return priorCheck.apply(this, arguments);
  };
  const priorTarget = enemyTarget;
  enemyTarget = window.enemyTarget = function (i) {
    if (B?.tsMonster && i === -1) {
      const m = mon();
      if (m) i = B.foes.indexOf(m);
    }
    return priorTarget.call(this, i);
  };
  const priorHit = hitAllyFromEnemy;
  hitAllyFromEnemy = function (attacker, target) {
    const r = priorHit.apply(this, arguments);
    if (attacker?.id === "ts_mon_hound" && target && target.hp <= 0) {
      attacker.atk++;
      addLog("The Gallows Hound grows stronger (+1 Attack).");
    }
    return r;
  };
  const priorIntent = window.intent;
  window.intent = intent = function () {
    if (!B?.tsMonster) return priorIntent.apply(this, arguments);
    const w = MONSTERS[B.tsMonster.id].waves;
    return (w[(B.turn - 1) % w.length] || []).filter((id) => C[id]).slice(0, Math.max(0, 6 - B.foes.length));
  };
  const priorEnd = window.endTurn;
  window.endTurn = endTurn = function () {
    if (B?.tsMonster && B.tsMonster.preTurn !== B.turn && !targeting && (typeof tsDeployChoice === "undefined" || tsDeployChoice === null) && !(B.archerShots > 0)) {
      B.tsMonster.preTurn = B.turn;
      const m = mon();
      try {
        if (m) MONSTERS[B.tsMonster.id].pre(m);
      } catch (e) {
        console.warn("ts-monsters-v1", e);
      }
      cleanup();
      if (checkEnd()) return;
      renderBattle();
    }
    return priorEnd.apply(this, arguments);
  };
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const wasMonster = !!B?.tsMonster;
    const r = priorVictory.apply(this, arguments);
    if (wasMonster && R?.reward && R.reward.stage === "card") {
      const rare = cardChoices(true);
      if (rare.length) R.reward.ids = rare;
      R.journal.push("The hunt is over. The beast is dead.");
      save();
      rewards();
    }
    return r;
  };
  // the enemy portrait and banner
  const priorInfo = enemyCommanderInfo;
  enemyCommanderInfo = function (kind) {
    const id = String(kind || "").replace(/^ts_monster_/, "");
    const d = /^ts_monster_/.test(kind || "") && MONSTERS[id];
    if (!d) return priorInfo.apply(this, arguments);
    return { name: d.name, rule: d.rule, image: CARD_ART[d.unit], boss: false, lore: CARD_LORE[d.unit] || "" };
  };
  TS_RENDER.battle.step("monsters-v1", {
    around(next) {
    msync();
    const r = next();
    if (B?.tsMonster) {
      const d = MONSTERS[B.tsMonster.id];
      const head = document.querySelector(".battle-head") || document.querySelector("section.battle");
      let box = document.querySelector("#app .ts-boss-phase");
      if (!box && head) {
        box = document.createElement("div");
        box.className = "ts-boss-phase";
        head.appendChild(box);
      }
      const html = "<b>MONSTER HUNT · " + d.lair + "</b><span>Next danger: " + d.danger() + "</span><span>" + d.rule + "</span>";
      if (box && box.innerHTML !== html) box.innerHTML = html;
    }
    return r;
  }
  });

  /* ── contract trinket effects ─────────────────────────────────────── */
  const has = (id) => typeof hasT === "function" && hasT(id);
  const priorSummon = summon;
  summon = function () {
    const before = B ? new Set(B.allies) : null;
    const r = priorSummon.apply(this, arguments);
    if (B && before) {
      const u = B.allies.find((x) => !before.has(x));
      if (u) {
        if (has("ts_t_scale") && !B.tsScaleUsed) {
          B.tsScaleUsed = true;
          u.armor = (u.armor || 0) + 4;
          addLog("Bog Wyrm Scale: " + name(u) + " gains 4 Armor.");
        }
        if (has("ts_t_ring") && B.tsRingTurn !== B.turn) {
          B.tsRingTurn = B.turn;
          u.atk++;
        }
      }
    }
    return r;
  };
  const priorBegin2 = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const r = priorBegin2.apply(this, arguments);
    if (B && has("ts_t_heart") && !B.tsHeart) {
      B.tsHeart = true;
      B.warPreparations = (B.warPreparations || 0) + 1;
      B.energy++;
      addLog("Ash Golem Heart: +1 maximum energy this battle.");
      renderBattle();
    }
    return r;
  };
  const priorNewTurn = newTurn;
  newTurn = function () {
    const r = priorNewTurn.apply(this, arguments);
    if (!B) return r;
    if (has("ts_t_satchel")) B.cycles = (B.cycles || 0) + 1;
    if (has("ts_t_clapper") && B.turn % 3 === 0 && live(B.foes).length) {
      live(B.foes).forEach((f) => tsDamageUnit(f, 2));
      addLog("The Bell-Eater's Clapper tolls: 2 damage to all enemy units.");
      cleanup();
    }
    return r;
  };
  const priorVictory2 = window.victory;
  window.victory = victory = function () {
    const r = priorVictory2.apply(this, arguments);
    if (R && has("ts_t_tooth")) R.hp = Math.min(R.max, R.hp + 4);
    return r;
  };
  const priorCleanup2 = window.cleanup;
  window.cleanup = cleanup = function () {
    if (B && R && has("ts_t_hook")) {
      const dead = B.foes.filter((f) => f.hp <= 0 && !f.tsHooked);
      dead.forEach((f) => (f.tsHooked = true));
      if (dead.length) R.gold += dead.length;
    }
    return priorCleanup2.apply(this, arguments);
  };
  const priorComplete = completeStop;
  completeStop = function () {
    if (R?.active?.type === "event" && has("ts_t_compass")) {
      R.gold += 12;
      R.journal.push("Mapmaker's Compass: 12 gold from the encounter.");
    }
    return priorComplete.apply(this, arguments);
  };
  // (the compass lifting the fog lives with the other trinkets, in 12-trinkets-hand.js)
})();
/* ── end ts-monsters-v1 ── */

/* ════════════════════════════════════════════════════════════════════
   ts-hunt-fx — your Hunt units strike one by one at the end of your turn
   ════════════════════════════════════════════════════════════════════
   Hunt used to resolve instantly as you ended the turn, so it was easy to
   miss who was hit. This outermost endTurn wrapper plays each ready hunter
   in order: its target is marked, a red tracking line runs to it, the hunter
   lunges, then the blow lands (slash marks and damage numbers) before the
   next one. The rules are the same as before (same target: the weakest
   living enemy unit, else the enemy captain; same damage and counter-blow);
   when every hunter is done the normal end of turn runs. Skipped when
   effects or turn animations are off, or the device asks for reduced motion. */
(function () {
  const enabled = () =>
    !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) &&
    !(typeof O !== "undefined" && (O.motion || O.turnAnimations === false));
  let busy = false;
  let layer = null;
  const getLayer = () => {
    if (!layer || !layer.isConnected) {
      layer = document.createElement("div");
      layer.className = "tsh-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
    }
    return layer;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const slotEl = (allied, slot) => document.querySelectorAll(".battle " + (allied ? ".allied-formation" : ".enemy-formation") + " .formation-slot")[slot] || null;
  const rectOf = (el) => {
    if (!el) return null;
    const r = (el.querySelector(".card") || el).getBoundingClientRect();
    return r.width ? { l: r.left, t: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 } : null;
  };
  const captainEl = () => document.querySelector(".battle .enemy-commander, .battle .enemy-plan .portrait, .battle .enemy-vitals");
  function el(cls, css, text) {
    const e = document.createElement("div");
    e.className = cls;
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    getLayer().appendChild(e);
    return e;
  }
  const box = (r) => `left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px`;
  function number(r, text, cls, delay = 0) {
    const n = el("tsh-num " + (cls || ""), `left:${r.cx}px;top:${r.t + r.h * 0.35}px;animation-delay:${delay}ms`, text);
    setTimeout(() => n.remove(), 1500 + delay);
  }
  function trackLine(a, b) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "tsh-line");
    svg.setAttribute("width", innerWidth);
    svg.setAttribute("height", innerHeight);
    const path = document.createElementNS(svgNS, "path");
    const mx = (a.cx + b.cx) / 2, my = Math.min(a.cy, b.cy) - Math.abs(a.cx - b.cx) * 0.18 - 30;
    path.setAttribute("d", `M ${a.cx} ${a.t + 8} Q ${mx} ${my} ${b.cx} ${b.t + b.h * 0.55}`);
    svg.appendChild(path);
    getLayer().appendChild(svg);
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    path.getBoundingClientRect();
    path.style.transition = "stroke-dashoffset .38s ease-out";
    path.style.strokeDashoffset = 0;
    return svg;
  }
  // the same rule the game uses for Hunt
  const pickPrey = () => B.foes.filter((f) => f.hp > 0).sort((a, b) => a.hp - b.hp || a.slot - b.slot)[0] || null;

  async function huntOne(u) {
    const foe = pickPrey();
    const hunterEl = slotEl(true, u.slot);
    const a = rectOf(hunterEl);
    const targetEl = foe ? slotEl(false, foe.slot) : captainEl();
    const b = rectOf(targetEl);
    const show = a && b && enabled();
    let line = null, mark = null, tag = null;
    if (show) {
      tag = el("tsh-tag", `left:${a.cx}px;top:${a.t - 6}px`, "Hunt");
      hunterEl.classList.add("tsh-hunter");
      mark = el("tsh-mark", box(b));
      line = trackLine(a, b);
      await wait(520);
      const card = hunterEl.querySelector(".card") || hunterEl;
      const dx = (b.cx - a.cx) * 0.42, dy = (b.cy - a.cy) * 0.42;
      try {
        card.animate(
          [{ transform: "translate(0,0) scale(1)" }, { transform: `translate(${dx}px,${dy}px) scale(1.06)`, offset: 0.55 }, { transform: "translate(0,0) scale(1)" }],
          { duration: 420, easing: "cubic-bezier(.3,.7,.4,1)" },
        );
      } catch (e) {}
      await wait(230);
    }
    // the blow lands: identical to the game's own Hunt resolution
    const foeHp0 = foe ? foe.hp : B.enemy;
    const myHp0 = u.hp;
    const amount = effectiveAttack(u);
    u.ready = false;
    if (foe) {
      const blow = () => {
        hitAllyFromEnemy(foe, u, enemyAttack(foe));
        hitEnemyWithDevour(u, foe, amount);
        addLog(C[u.cardId || u.id].name + " hunts " + C[foe.id].name + ".");
        cleanup();
      };
      (window.tsWatchSummons?.(blow, () => u.cardId || u.id) || blow)();
    } else {
      B.enemy -= amount;
      addLog(C[u.cardId || u.id].name + " hunts the enemy captain for " + amount + " damage.");
    }
    if (show) {
      const slash = el("tsh-slash", box(b));
      setTimeout(() => slash.remove(), 700);
      const dealt = foe ? foeHp0 - Math.max(0, foe.hp) : foeHp0 - B.enemy;
      number(b, dealt > 0 ? "−" + dealt : "0", "tsh-dealt");
      const taken = myHp0 - Math.max(0, u.hp);
      if (taken > 0) number(a, "−" + taken, "tsh-taken", 140);
      if (foe && foe.hp <= 0) number(b, "Slain", "tsh-slain", 260);
    }
    cleanup();
    const over = checkEnd();
    if (!over) renderBattle();
    if (show) {
      setTimeout(() => { line?.remove(); mark?.remove(); tag?.remove(); }, 260);
      await wait(520);
    }
    // a kill that summoned something: you choose its field before the next hunter goes
    if (!over && window.tsPlacingUnit?.()) {
      const battle = B;
      document.body.classList.remove("tsh-busy");
      while (B === battle && window.tsPlacingUnit?.()) await wait(80);
      document.body.classList.add("tsh-busy");
    }
    return over || !B;
  }

  const priorEnd = window.endTurn;
  const wrapped = function () {
    if (busy) return;
    const blocked =
      !B || targeting || (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) ||
      B.rwCapPick || B.commanderRedeploy || B.tsRecruitRallyPending || (B.archerShots > 0 && B.foes.some((f) => f.hp > 0));
    const hunters = blocked ? [] : [...B.allies].sort((a, b) => a.slot - b.slot).filter((u) => unitHunts(u) && u.ready && u.hp > 0);
    if (!hunters.length || (!enabled() && window.__autoKeep)) return priorEnd.apply(this, arguments);
    busy = true;
    document.body.classList.add("tsh-busy");
    attack = null;
    const self = this, args = arguments;
    (async () => {
      let over = false;
      try {
        for (const u of hunters) {
          if (!B || !B.allies.includes(u) || u.hp <= 0 || !u.ready) continue;
          over = await huntOne(u);
          if (over) break;
        }
      } catch (e) {
        console.warn("ts-hunt-fx", e);
      } finally {
        busy = false;
        document.body.classList.remove("tsh-busy");
        document.querySelectorAll(".tsh-hunter").forEach((x) => x.classList.remove("tsh-hunter"));
      }
      if (!over && B) priorEnd.apply(self, args);
    })();
  };
  window.endTurn = endTurn = wrapped;
})();
/* ── end ts-hunt-fx ── */

/* ── TS_BOSSES: the one place to look up a boss ──
   The boss battles are defined in two modules: the Act I rework (tsBossActOneDefinitions,
   which every later boss is also pushed into) and bosses v2 (tsBossDefinitionsV2: the
   Castellan's v2 rules and the Act II–III bosses). Everything outside those two modules
   reads bosses through this registry instead of merging them itself.
   The core's original BOSSES list (The Toll Captain…) is never used for a boss fight:
   every boss node gets its encounter from these definitions first. */
window.TS_BOSSES = (function () {
  function all() {
    const by = {};
    for (const d of window.tsBossActOneDefinitions || []) by[d.id] = { ...d, act: d.act || 1 };
    for (const [id, d] of Object.entries(window.tsBossDefinitionsV2 || {})) by[id] = { ...(by[id] || {}), ...d };
    return by;
  }
  const list = () => Object.values(all()).sort((a, b) => a.act - b.act);
  return {
    all,
    list,
    ids: () => list().map((d) => d.id),
    get: (id) => all()[id] || null,
    name: (id) => all()[id]?.name || "",
    // bosses of an act; act is 0-based like R.act
    forAct: (act) => list().filter((d) => d.act === act + 1),
    pick: (act) => { const pool = list().filter((d) => d.act === act + 1); return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null; },
  };
})();

/* ── ts-boss-card-paths: upgrade paths for the boss signature cards and the contract mercenaries ──
   Two paths each, chosen when you train the card at an Inn (like every trained path in
   07-inn-training-balance.js). A path keeps its card's art and any hook it doesn't replace;
   its text states everything the card does. */
(function () {
  const U = (name, cost, atk, hp, text, more = {}) => ({ name, cost, atk, hp, text, ...more });
  const S = (name, cost, text, ops, more = {}) => ({ name, cost, text, effect: "rwSpell", target: "none", rw: { ops }, ...more });
  const PATHS = {
    // Act I · the Iron Castellan
    ts_cast_bulwark: {
      gatehouse: U("Gatehouse Bulwark", 3, 2, 8, "Guard. Gain 5 commander armor. Deploy: adjacent allies gain 2 Armor.", { rw: { deploy: [["armorAdj", 2]] } }),
      doorward: U("Iron Doorward", 2, 2, 7, "Guard. Gain 5 commander armor."),
    },
    ts_cast_standard: {
      banner: U("Castellan's Banner", 3, 1, 7, "Give other allied soldiers +1 attack. Deploy: your soldiers gain 1 Armor.", { rw: { deploy: [["armorAllies", 1, "soldier"]] } }),
      rallying: U("Rallying Standard", 2, 1, 5, "Give other allied soldiers +1 attack."),
    },
    ts_cast_halberd: {
      gate: U("Gate Halberdier", 3, 4, 6, "Guard.", { entry: null, guard: true }),
      captain: U("Halberd Captain", 3, 5, 5, "Charge. Deploy: adjacent allies gain +1 Attack.", { rw: { deploy: [["atkAdj", 1]] } }),
    },
    ts_cast_hold: {
      line: S("Hold the Line", 2, "Give your units +1 Attack and 2 Armor this battle.", [["atkAllies", 1], ["armorAllies", 2]]),
      bar: S("Bar the Gate", 1, "Give your units 3 Armor.", [["armorAllies", 3]]),
    },
    // Act I · the Black-Maw Matriarch
    ts_maw_stalker: {
      pack: U("Stalker of the Pack", 3, 4, 5, "Gains +1 attack for each other allied Wolf. Deploy: your Wolves gain +1 Attack this turn.", { rw: { deploy: [["tempAllies", 1, "wolf"]] } }),
      alpha: U("Black-Maw Alpha", 4, 5, 5, "Charge. Gains +1 attack for each other allied Wolf.", { entry: "ready" }),
    },
    ts_maw_cub: {
      yearling: U("Moonfang Yearling", 1, 2, 3, "Deathrattle: Draw 1 card."),
      runt: U("Moonfang Runt", 0, 1, 2, "Deathrattle: Draw 1 card."),
    },
    ts_maw_hunter: {
      tracker: U("Bloodtrail Tracker", 3, 4, 3, "Charge. Deals +2 damage to wounded enemy units.", { rw: { vsWounded: 2 } }),
      ravager: U("Bloodtrail Ravager", 3, 5, 4, "Charge."),
    },
    ts_maw_howl: {
      moon: S("Moon Howl", 2, "Give your Beasts +2 Attack this battle.", [["growAllies", 2, { f: "beast" }]]),
      hunting: S("Hunting Howl", 1, "Give your units +2 Attack this turn.", [["tempAllies", 2]]),
    },
    // Act I · the Ashen Abbess
    ts_abb_devotee: {
      zealot: U("Ashbound Zealot", 2, 3, 3, "Deathrattle: Draw 1 card."),
      penitent: U("Ashbound Penitent", 2, 2, 3, "Deathrattle: Draw 1 card and heal your captain for 2.", { rw: { death: [["healCaptain", 2]] } }),
    },
    ts_abb_censer: {
      thurible: U("Thurible Bearer", 3, 2, 7, "Summon two Plague Followers. Deploy: your Followers gain +1 Attack.", { rw: { deploy: [["atkAllies", 1, "follower"]] } }),
      priest: U("Censer Priest", 3, 3, 6, "Summon two Plague Followers. At the start of your turn, heal your captain for 1.", { rw: { turn: [["healCaptain", 1]] } }),
    },
    ts_abb_martyr: {
      saint: U("Cinder Saint", 3, 3, 5, "Deathrattle: Gain 1 energy and deal 1 damage to all enemy units.", { rw: { death: [["hitFoes", 1]] } }),
      kindled: U("Kindled Martyr", 2, 3, 4, "Deathrattle: Gain 1 energy."),
    },
    ts_abb_offering: {
      searing: S("Searing Offering", 2, "Deal 5 damage to an enemy.", [["hitTarget", 5]], { target: "enemy", damaging: true }),
      tithe: S("Ash Tithe", 2, "Deal 3 damage to an enemy. Heal your captain for the damage dealt.", [["hitTarget", 3], ["healDealt"]], { target: "enemy", damaging: true }),
    },
    // Act II · the Oath Collector
    ts_col_scribe: {
      keeper: U("Ledger Keeper", 2, 2, 6, "Death or sacrifice: draw 2 cards."),
      auditor: U("Debt Auditor", 1, 1, 4, "Death or sacrifice: draw 2 cards."),
    },
    ts_col_enforcer: {
      warden: U("Debt Warden", 3, 4, 6, "Guard. Deploy: gain 4 Armor.", { rw: { deploy: [["armorSelf", 4]] } }),
      bailiff: U("Bailiff", 3, 5, 5, "Guard. Deploy: gain 3 Armor; adjacent allies gain 1 Armor.", { rw: { deploy: [["armorSelf", 3], ["armorAdj", 1]] } }),
    },
    ts_col_hound: {
      blood: U("Bloodhound", 2, 3, 3, "Charge. Deals +2 damage to wounded enemy units.", { rw: { vsWounded: 2 } }),
      collar: U("Collared Hound", 2, 4, 3, "Charge."),
    },
    ts_col_call: {
      foreclose: S("Foreclose", 3, "Deal 7 damage to an enemy. Heal your captain for the damage dealt.", [["hitTarget", 7], ["healDealt"]], { target: "enemy", damaging: true }),
      interest: S("Collect the Interest", 1, "Deal 3 damage to an enemy. Heal your captain for the damage dealt.", [["hitTarget", 3], ["healDealt"]], { target: "enemy", damaging: true }),
    },
    // Act II · the Ash Marshal
    ts_mar_bearer: {
      reclaimed: U("Reclaimed Standard", 3, 1, 7, "Deploy: give your other units +1 Attack and 1 Armor.", { rw: { deploy: [["atkAllies", 1], ["armorAllies", 1]] } }),
      ragged: U("Ragged Bannerman", 2, 1, 5, "Deploy: give your other units +1 Attack."),
    },
    ts_mar_lancer: {
      outrider: U("Ashen Outrider", 3, 5, 3, "Charge."),
      captain: U("Lance Captain", 3, 4, 4, "Charge. Deploy: adjacent allies gain +1 Attack.", { rw: { deploy: [["atkAdj", 1]] } }),
    },
    ts_mar_marksman: {
      volley: U("Volley Marksman", 2, 3, 3, "Deploy: deal 1 damage to all enemy units."),
      sharpshooter: U("Oathless Sharpshooter", 3, 3, 2, "Deploy: deal 2 damage to all enemy units.", { rw: { deploy: [["hitFoes", 2]] } }),
    },
    ts_mar_raise: {
      rises: S("The Standard Rises", 2, "Give your units +1 Attack and 3 Armor.", [["atkAllies", 1], ["armorAllies", 3]]),
      rally: S("Rally to the Rag", 1, "Give your units +1 Attack.", [["atkAllies", 1]]),
    },
    // Act II · the Pitchmaster
    ts_pit_sapper: {
      mine: U("Mine Sapper", 2, 2, 3, "Deploy: deal 3 damage to the enemy captain.", { rw: { deploy: [["hitCommander", 3]] } }),
      trench: U("Trench Sapper", 2, 2, 4, "Deploy: deal 2 damage to the enemy captain. Death: deal 1 damage to all enemy units.", { rw: { death: [["hitFoes", 1]] } }),
    },
    ts_pit_arbalist: {
      heavy: U("Heavy Arbalist", 3, 3, 5, "At the start of your turn, deal 1 damage to all enemy units."),
      rampart: U("Rampart Arbalist", 3, 3, 4, "At the start of your turn, deal 1 damage to all enemy units and to the enemy captain.", { rw: { turn: [["hitFoes", 1], ["hitCommander", 1]] } }),
    },
    ts_pit_mantlet: {
      iron: U("Iron Mantlet", 2, 1, 7, "Guard. Deploy: adjacent allies gain 3 Armor.", { rw: { deploy: [["armorAdj", 3]] } }),
      rolling: U("Rolling Mantlet", 2, 2, 6, "Guard. Deploy: this and adjacent allies gain 2 Armor.", { rw: { deploy: [["armorAdj", 2], ["armorSelf", 2]] } }),
    },
    ts_pit_barrage: {
      burning: S("Burning Barrage", 3, "Deal 3 damage to every enemy, including their captain.", [["hitAll", 3]], { damaging: true }),
      volley: S("Pitch Volley", 1, "Deal 1 damage to every enemy, including their captain. Draw a card.", [["hitAll", 1], ["draw", 1]], { damaging: true }),
    },
    // Act III · the Saint Beneath the Bells
    ts_sai_ringer: {
      great: U("Great-Bell Ringer", 3, 2, 5, "At the start of your turn, deal 1 damage to all enemy units."),
      toll: U("Toll-Keeper", 3, 2, 4, "At the start of your turn, deal 1 damage to all enemy units and to the enemy captain.", { rw: { turn: [["hitFoes", 1], ["hitCommander", 1]] } }),
    },
    ts_sai_choir: {
      cantor: U("Ash Cantor", 2, 1, 5, "At the start of your turn, heal your captain for 2 and your units for 1.", { rw: { turn: [["healCaptain", 2], ["healAllies", 1]] } }),
      embers: U("Choir of Embers", 1, 1, 3, "At the start of your turn, heal your captain for 2."),
    },
    ts_sai_penitent: {
      martyr: U("Bellbound Martyr", 3, 3, 8, "Guard. Death: heal your captain for 3.", { rw: { death: [["healCaptain", 3]] } }),
      chained: U("Chained Penitent", 3, 4, 7, "Guard."),
    },
    ts_sai_toll: {
      final: S("The Final Toll", 3, "All enemy units lose 1 Attack. Deal 3 damage to every enemy, including their captain.", [["weakenFoes", 1], ["hitAll", 3]], { damaging: true }),
      silent: S("The Silent Toll", 1, "All enemy units lose 1 Attack. Draw a card.", [["weakenFoes", 1], ["draw", 1]]),
    },
    // Act III · the Reliquary Warden
    ts_rel_acolyte: {
      reliquarist: U("Bone Reliquarist", 1, 1, 4, "Death or sacrifice: draw a card."),
      ossuary: U("Ossuary Acolyte", 1, 2, 3, "Death or sacrifice: draw a card."),
    },
    ts_rel_guard: {
      ossuary: U("Ossuary Guard", 3, 2, 8, "Guard. Deploy: gain 4 Armor.", { rw: { deploy: [["armorSelf", 4]] } }),
      shield: U("Relic Shield", 3, 2, 7, "Guard. Deploy: gain 3 Armor; adjacent allies gain 1 Armor.", { rw: { deploy: [["armorSelf", 3], ["armorAdj", 1]] } }),
    },
    ts_rel_knight: {
      champion: U("Hollow Champion", 4, 6, 6, "Deals +2 damage to wounded enemy units."),
      reaper: U("Hollow Reaper", 4, 5, 6, "Charge. Deals +3 damage to wounded enemy units.", { entry: "ready", rw: { vsWounded: 3 } }),
    },
    ts_rel_claim: {
      saint: S("The Saint's Relic", 1, "Give an ally +3 Attack and +3 Health.", [["growTarget", 3, 3]], { target: "ally" }),
      armour: S("Reliquary Armour", 1, "Give an ally +2 Attack and 3 Armor.", [["growTarget", 2], ["armorTarget", 3]], { target: "ally" }),
    },
    // Act III · the Silent Abbot
    ts_abt_brother: {
      elder: U("Silent Elder", 2, 2, 6, "Deploy: all enemy units lose 1 Attack."),
      hush: U("Hush-Brother", 3, 2, 5, "Deploy: all enemy units lose 2 Attack.", { rw: { deploy: [["weakenFoes", 2]] } }),
    },
    ts_abt_vowkeeper: {
      sworn: U("Sworn Vowkeeper", 3, 3, 7, "Guard. Deploy: gain 2 Armor.", { rw: { deploy: [["armorSelf", 2]] } }),
      breaker: U("Vow-Breaker", 3, 4, 6, "Guard."),
    },
    ts_abt_herald: {
      crier: U("Tongueless Crier", 1, 2, 3, "Death or sacrifice: all enemy units lose 1 Attack."),
      silent: U("Silent Herald", 2, 2, 2, "Death or sacrifice: all enemy units lose 2 Attack.", { rw: { death: [["weakenFoes", 2]] } }),
    },
    ts_abt_vow: {
      eternal: S("Eternal Vow", 1, "An enemy unit loses 4 Attack.", [["weakenTarget", 4]], { target: "foeUnit" }),
      stillness: S("Vow of Stillness", 0, "An enemy unit loses 2 Attack.", [["weakenTarget", 2]], { target: "foeUnit" }),
    },
    // the contract mercenaries
    ts_merc_merra: {
      trail: U("Merra, Trail-Reader", 2, 2, 4, "Deploy: draw 2 cards."),
      scout: U("Merra, Scout-Captain", 2, 3, 3, "Charge. Deploy: draw 2 cards.", { entry: "ready" }),
    },
    ts_merc_brannoc: {
      sergeant: U("Brannoc, Old Sergeant", 3, 2, 6, "Guard. At the start of your turn, your units gain +1 Attack this turn.", { guard: true }),
      drill: U("Brannoc, Drill-Master", 3, 2, 5, "At the start of your turn, your units gain +1 Attack this turn and 1 Armor.", { rw: { turn: [["tempAllies", 1], ["armorAllies", 1]] } }),
    },
    ts_merc_hale: {
      surgeon: U("Hale, Field Surgeon", 2, 1, 6, "At the start of your turn, heal all your units for 3.", { rw: { turn: [["healAllies", 3]] } }),
      mother: U("Hale, Mother Superior", 2, 1, 5, "At the start of your turn, heal all your units for 2 and your captain for 1.", { rw: { turn: [["healAllies", 2], ["healCaptain", 1]] } }),
    },
    ts_merc_gorm: {
      cleaver: U("Gorm, the Cleaver", 4, 7, 6, "Charge. Deals +2 damage to wounded enemy units."),
      hungry: U("Gorm, the Hungry", 4, 6, 7, "Charge. Deals +2 damage to wounded enemy units. Deploy: gain 2 Armor.", { rw: { deploy: [["armorSelf", 2]] } }),
    },
  };
  // the same merge as the other trained paths (07): keep the card's hooks unless replaced
  for (const [base, paths] of Object.entries(PATHS)) {
    const b = C[base];
    if (!b) continue;
    for (const [key, p] of Object.entries(paths)) {
      if (b.type === "unit") p.rw = { ...(b.rw || {}), ...(p.rw || {}) };
      p.art = CARD_ART[base] || EMBEDDED_ASSETS[b.img];
      p.lore = CARD_LORE[base] || "";
      (cardUpgradePaths[base] ??= {})[key] = p;
      const t = C[registerTrainedCard(base, key)];
      // a trained card keeps its card's rarity (a boss card is no less rare for being trained)
      if (t) Object.assign(t, { rarity: b.rarity, rare: b.rare, uncommon: b.uncommon });
    }
  }
  window.TS_BOSS_CARD_PATHS = PATHS;
})();
/* ── end ts-boss-card-paths ── */
