/* ════════════════════════════════════════════════════════════════════
   ts-special-cards — the story characters' cards catch up with the reworks
   · Brakkus: hunts the company that sold him: +3 damage to Helion's golden men.
   · Anders: his gate key in battle: Deploy: Snare the enemy across from him.
   · Tigress: the Beastmasters' lost captain: beasts next to her have +1 Attack.
   · Golden Blade and Golden Shield: Helion's gold (kills pay; a full purse armours).
   · The twelve Unsilenced (Ring the Bells): each ghost fights in its own captain's style.
   · The Crimson One's twelve captain cards: each one leans into its captain's style.
   Uses the style hooks of 71-elite-rework (Hold, Fallen, Blood Paid, Alone…) where it can.
   First draft (2026-12-16).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof C === "undefined" || !window.tsKw) return;
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const log = (t) => typeof addLog === "function" && addLog(t);
  const pop = window.tsKw.pop || (() => {});
  const nm = (u) => cd(u).name || "Your unit";
  const adj = (u) => live().filter((x) => x !== u && Math.abs((x.slot ?? -9) - (u.slot ?? 9)) === 1);
  const held = (u) => window.tsWingsHeld?.(u) || 0;
  const roles = () => window.tsWingsRoles?.() || 0;
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const isBeast = (u) => !!(cd(u).beast || cd(u).role === "beast");
  const golden = (f) => /^ts_(pro|gold)_|^ts_helion_final$/.test(f?.id || "");

  // put props and text on a card and on every trained path of it
  function rework(id, props, text) {
    const set = (c) => { if (!c) return; Object.assign(c, props); if (text) c.text = typeof text === "function" ? text(c.text || "") : text; };
    set(C[id]);
    for (const p of Object.keys(cardUpgradePaths?.[id] || {})) { set(cardUpgradePaths[id][p]); set(C["trained:" + id + ":" + p]); }
  }
  const plus = (line) => (t) => (t.includes(line) ? t : (t ? t.trim() + " " : "") + line);

  /* ════════ 1. the characters ════════ */
  rework("ts_brakkus", { tsEGoldHate: 3 }, plus("He deals +3 damage to Helion's golden men."));
  rework("ts_anders", { tsEDeploySnare: true }, plus("Deploy: Snare the enemy across from him."));
  rework("ts_tigress", { tsEAdjBeast: 1 }, plus("Beasts next to her have +1 Attack."));
  rework("ts_gold_card_blade", { tsEKillGold: 5 }, "Helion's steel: each enemy unit it kills pays 5 gold.");
  rework("ts_gold_card_shield", { tsEGoldArmor: 50 }, "Guard. Start of your turn: if you carry 50 gold or more, it gains 2 Armor.");

  /* ════════ 2. the Unsilenced: each ghost in its captain's style ════════ */
  const GHOST = [
    [
      [{ tsECAAtk: { at: 3, a: 2 } }, "Combined Arms (3): +2 Attack."],
      [{ tsEDeploySummon: "recruit" }, "Deploy: summon a Recruit."],
      [{ tsEHoldAtk: 2 }, "Hold (2): +2 Attack."],
    ],
    [
      [{ tsEPaidAtk: 3 }, "+1 Attack for every 3 health you've paid in blood this battle."],
      [{ tsEFallen: { at: 2, a: 2 } }, "Fallen 2: +2 Attack."],
      [{ tsEDeployRot: 2 }, "Deploy: Rot 2 on the enemy across from it."],
    ],
    [
      [{ tsSpiked: true }, "Spiked."],
      [{ tsAloneTwice: true }, "Alone: attacks twice."],
      [{ tsScarred: true }, "Scarred."],
    ],
    [
      [{ wolf: true, beast: true, subtype: "Wolf" }, "Gang Up."],
      [{ beast: true, subtype: "Bear", tsMoves: ["maul"] }, "Maul."],
      [{ beast: true, entry: "ready", tsPounceDmg: 2 }, "Charge. On the turn it arrives, it deals +2 damage."],
    ],
  ];
  GHOST.forEach((row, co) => row.forEach(([props, line], k) => {
    const id = "ts_ghost_" + co + "_" + k;
    if (C[id]) rework(id, props, "Rise. " + line + " Called back out of the black water by the bells.");
  }));

  /* ════════ 3. the Crimson One's cards: each in its captain's style ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  X.xRolesTemp = (ctx) => X.crimTempAll?.(ctx, Math.max(1, Math.min(4, roles())));
  X.xFeverDrill = () => live().forEach((u) => {
    if (held(u) >= 2) { u.atk += 1; (B.tsCrimTemp ||= []).push([u, 1]); }
    else tsDamageUnit(u, 1);
  });
  X.xPay = (ctx, n) => window.tsPlaguePay?.(n, ctx);
  X.xRotAll = (ctx, n) => liveFoes().forEach((f) => window.tsAddRot?.(f, n));
  X.xArmorSpiked = (ctx, n) => live().forEach((u) => armor(u, (u.tsSpiked || cd(u).tsSpiked) ? n * 2 : n));
  X.xTrophyIfAlone = (ctx) => { const t = ctx.target; if (t && t !== "commander" && window.tsAlone?.(t)) window.tsAddTrophy?.(t, 1); };
  X.xScarAll = () => live().forEach((u) => { u.tsScarred = true; });
  X.xGrowWolves = (ctx, n) => live().filter((u) => cd(u).wolf).forEach((u) => (u.atk += n));
  X.xBearArmor = (ctx, n) => live().filter((u) => cd(u).subtype === "Bear").forEach((u) => armor(u, n));
  const CRIM = {
    ts_crim_0_0: ["Your units gain +1 Attack this turn for each role on the field (up to +4). Your captain loses 2 health.", [["custom", "xRolesTemp"], ["loseHp", 2]]],
    ts_crim_0_2: ["Ready all your units. Units that held their field 2 turns gain +1 Attack this turn; the rest take 1 damage.", [["custom", "crimReadyAll"], ["custom", "xFeverDrill"]]],
    ts_crim_1_0: ["Pay 2 health. Deal 3 damage to all enemies.", [["custom", "xPay", 2], ["hitAll", 3]]],
    ts_crim_1_2: ["Enemy units lose 1 Attack and gain Rot 2.", [["custom", "crimFoesWeaken", { atk: 1, dmg: 0 }], ["custom", "xRotAll", 2]], { damaging: false }],
    ts_crim_2_0: ["Your units gain 2 Armor (Spiked units 4). Gain 1 energy. Your captain loses 2 health.", [["custom", "xArmorSpiked", 2], ["energy", 1], ["loseHp", 2]]],
    ts_crim_2_1: ["Give an ally +4 Attack for this battle. It takes 2 damage. If it stands Alone, it takes a Trophy.", [["custom", "crimBlade", { atk: 4, dmg: 2 }], ["custom", "xTrophyIfAlone"]]],
    ts_crim_2_2: ["Heal your captain 6. Your units take 1 damage and become Scarred.", [["healCaptain", 6], ["custom", "crimHurtAllies", 1], ["custom", "xScarAll"]]],
    ts_crim_3_0: ["Your units gain +1 Attack for this battle, Wolves +2. Your captain loses 2 health.", [["custom", "crimGrowAll", 1], ["custom", "xGrowWolves", 1], ["loseHp", 2]]],
    ts_crim_3_1: ["Heal your units 3; Bears also gain 2 Armor. Enemy units gain +1 Attack.", [["custom", "crimHealAllies", 3], ["custom", "xBearArmor", 2], ["custom", "crimFoesGrow", 1]]],
  };
  for (const [id, [text, ops, more]] of Object.entries(CRIM)) {
    if (!C[id]) continue;
    C[id].text = text;
    C[id].rw = { ...(C[id].rw || {}), ops };
    if (more) Object.assign(C[id], more);
  }

  /* ════════ 4. the hooks ════════ */
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe) {
    let a = priorAtk.apply(this, arguments);
    if (foe || !B || !u || !B.allies.includes(u)) return a;
    try {
      const c = cd(u);
      if (c.tsECAAtk && roles() >= c.tsECAAtk.at) a += c.tsECAAtk.a;
      if (isBeast(u)) for (const x of adj(u)) if (cd(x).tsEAdjBeast) a += cd(x).tsEAdjBeast;
    } catch (e) {}
    return a;
  };
  window.effectiveAttack = effectiveAttack;

  // your units hitting enemy units: Brakkus's hate, the Golden Blade's pay
  if (typeof hitEnemyWithDevour === "function") {
    const priorHit = hitEnemyWithDevour;
    hitEnemyWithDevour = function (attacker, enemy, amount) {
      const mine = !!(B && attacker && B.allies.includes(attacker));
      let n = amount;
      if (mine && enemy && cd(attacker).tsEGoldHate && golden(enemy)) { n += cd(attacker).tsEGoldHate; pop(attacker, true, "Old debts"); }
      const before = enemy?.hp;
      const r = priorHit.call(this, attacker, enemy, n);
      try {
        if (mine && enemy && before > 0 && enemy.hp <= 0 && cd(attacker).tsEKillGold && R) {
          R.gold = (R.gold || 0) + cd(attacker).tsEKillGold;
          log(nm(attacker) + " takes " + cd(attacker).tsEKillGold + " gold off the body.");
        }
      } catch (e) {}
      return r;
    };
    window.hitEnemyWithDevour = hitEnemyWithDevour;
  }

  window.TS_EVENTS?.on?.("unit:deployed", ({ unit: u } = {}) => {
    if (!B || !u || !B.allies.includes(u)) return;
    try {
      const c = cd(u);
      const opp = () => window.tsKw.opposite?.(u);
      if (c.tsEDeploySnare && opp()) window.tsKw.snare(opp());
      if (c.tsEDeployRot && opp()) window.tsAddRot?.(opp(), c.tsEDeployRot);
      if (c.tsEDeploySummon && B.allies.length < 6 && !u.tsESummoned) { u.tsESummoned = true; summon(c.tsEDeploySummon); }
    } catch (e) { console.warn("ts-special deploy", e); }
  });

  const priorTurn = newTurn;
  newTurn = function () {
    const r = priorTurn.apply(this, arguments);
    try {
      if (B && !R?.over) for (const u of live()) if (cd(u).tsEGoldArmor && (R.gold || 0) >= cd(u).tsEGoldArmor) { armor(u, 2); pop(u, true, "+2 Armor"); }
    } catch (e) {}
    return r;
  };
  window.newTurn = newTurn;
})();
