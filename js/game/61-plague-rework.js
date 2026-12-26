/* Tales of Tsaragor — js/game/61-plague-rework.js
   ════════════════════════════════════════════════════════════════════
   ts-plague-rework — the Scarlet Plague rebuilt around three styles, one per captain.
   Company identity: everything has a price.
     · Blood Rites (the Ritualist): pay health for power. "Blood Paid": the health you have
       paid this battle (shown under your captain); cards grow with it.
     · Martyrdom (the Martyr): deaths and sacrifices. "Fallen (N)": active once N of your units
       have died or been sacrificed this battle (shown under your captain).
     · Rot (the Herald): "Rot (N)" on an enemy unit: it takes N damage at the start of each of
       your turns, and the Rot stays. Each tick also triggers the Herald's passive.
   Same rules as the Wings rework (60): no blank cards; both upgrade paths keep the base
   card's keywords and lean into a style; effects scale with the style.
   Built on 07's rw ops, 11's sacrifice ops (TS_RW_CUSTOM.sac, ritualPlus, destroyFoe,
   feedHorror) and 11's fx hooks. */
(function () {
  if (typeof C === "undefined" || !window.tsKw || typeof cardUpgradePaths === "undefined") return;
  const { fx } = window.tsKw;
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const log = (t) => typeof addLog === "function" && addLog(t);
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const grow = (u, a = 0, h = 0) => { if (u) { u.atk += a; u.hp += h; u.max += h; } };
  const pop = window.tsKw.pop || (() => {});
  const isPlague = () => !!(R && (R.company === 1 || R.tsBanner?.co === 1)); // or a hired Plague banner (100)

  /* ════════ 1. Blood Paid, Fallen, Rot ════════ */
  const paid = () => Number(B?.tsBloodPaid) || 0;
  const fallen = () => (B?.tsDead || []).length;
  window.tsPlaguePaid = paid;
  window.tsPlagueFallen = fallen;
  const rotOf = (f) => Number(f?.tsRot) || 0;
  function addRot(f, n) {
    if (!f || f.hp <= 0 || !(n > 0) || !B.foes.includes(f)) return;
    f.tsRot = rotOf(f) + n;
    pop(f, false, "Rot " + f.tsRot);
  }
  window.tsAddRot = addRot;
  const rotAll = (n) => liveFoes().forEach((f) => addRot(f, n));
  const across = (u) => liveFoes().find((f) => f.slot === u?.slot) || liveFoes().sort((a, b) => Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot))[0];
  const randomFoe = () => { const l = liveFoes(); return l[Math.floor(Math.random() * l.length)] || null; };

  // paying health: the one way every Plague card spends blood
  function pay(n, ctx) {
    if (!B || !(n > 0)) return;
    B.hp = Math.max(1, B.hp - n);
    B.tsBloodPaid = paid() + n;
    for (const u of live()) {
      const c = cd(u);
      if (c.tsCantor) {
        const t = randomFoe();
        if (t) tsDamageUnit(t, c.tsCantor);
        else B.enemy -= c.tsCantor;
      }
      if (c.tsFont && u.tsFontTurn !== B.turn) {
        u.tsFontTurn = B.turn;
        draw(c.tsFont);
        if (c.tsFontRot) addRot(randomFoe(), 1);
      }
      if (c.tsAltar) {
        B.hp = Math.min(R.max, B.hp + Math.floor(n / 2));
        // paid by a ritual: the bonus counts for that very ritual; otherwise for the next one
        if (ctx && "target" in ctx) ctx.bonus = (ctx.bonus || 0) + c.tsAltar;
        else window.TS_RW_CUSTOM.ritualPlus?.({}, c.tsAltar);
      }
    }
    log("You pay " + n + " health in blood (" + paid() + " paid this battle).");
  }
  window.tsPlaguePay = pay;

  /* ════════ 2. custom effects ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  const hit = (ctx, n) => {
    const t = ctx.target;
    n += ctx.bonus || 0;
    if (t === "commander") B.enemy -= n;
    else if (t) { const before = t.hp; tsDamageUnit(t, n); ctx.dealt = Math.max(0, before - Math.max(0, t.hp)); }
    if (t === "commander") ctx.dealt = n;
    return n;
  };
  X.pPay = (ctx, n) => window.tsPlaguePay(n, ctx); // through the window: later files add "when you pay health" there
  X.pHitRot = (ctx, a) => { hit(ctx, a.dmg || 0); if (ctx.target && ctx.target !== "commander") addRot(ctx.target, a.rot); };
  X.pFoesRot = (ctx, a) => { liveFoes().forEach((f) => { if (a.dmg) tsDamageUnit(f, a.dmg + (ctx.bonus || 0)); addRot(f, a.rot); }); if (a.heal) B.hp = Math.min(R.max, B.hp + a.heal); };
  X.pWind = (ctx, a) => { B.enemy -= a.cap + (ctx.bonus || 0); rotAll(a.rot); if (a.weaken) liveFoes().forEach((f) => (f.atk = Math.max(1, f.atk - a.weaken))); };
  X.pRedDebt = (ctx, a) => { const n = Math.min(a.max || 20, paid()); hit(ctx, n); log("The Red Debt is paid: " + (n + (ctx.bonus || 0)) + " damage."); };
  X.pDebtRot = (ctx, a) => { const t = ctx.target; if (t && t !== "commander") addRot(t, Math.min(a.max || 6, Math.floor(paid() / 2))); };
  X.pApostle = (ctx, a) => {
    const n = 3 + Math.floor(paid() / 3);
    B.enemy -= n;
    if (a?.heal) B.hp = Math.min(R.max, B.hp + Math.floor(paid() / 2));
    else B.hp = Math.min(R.max, B.hp + 3);
    log(cd(ctx.self).name + " strikes the enemy commander for " + n + ".");
  };
  X.pCommander = (ctx, n) => { B.enemy -= n; };
  X.pRotAll = (ctx, n) => rotAll(n);
  X.pRotAcross = (ctx, a) => {
    const f = across(ctx.self);
    if (!f) return;
    addRot(f, a.n);
    if (a.near) liveFoes().filter((x) => Math.abs(x.slot - f.slot) === 1).forEach((x) => addRot(x, a.near));
  };
  X.pRotRandom = (ctx, n) => addRot(randomFoe(), n);
  X.pDrawRotRandom = (ctx, a) => { draw(a.draw || 1); addRot(randomFoe(), a.rot); };
  X.pHereticFallen = (ctx, a) => X.destroyFoe(ctx, fallen() >= a.at ? a.big : a.small);
  X.pBurstFallen = (ctx, a) => { const n = a.base + Math.floor(fallen() / 3); liveFoes().forEach((f) => tsDamageUnit(f, n)); B.enemy -= n; };
  X.pSummonFollowers = (ctx, a) => {
    const n = a.fixed || Math.min(a.max || 4, Math.floor(fallen() / (a.per || 2)) + (a.plus || 0));
    let made = 0;
    for (let i = 0; i < n && B.allies.length < 6; i++) {
      const before = new Set(B.allies);
      summon("follower");
      const u = B.allies.find((x) => !before.has(x));
      if (u && a.atk) grow(u, a.atk);
      if (u) made++;
    }
    if (made) log(made + " of the faithful rise.");
  };
  X.pProphet = (ctx, a) => X.pSummonFollowers(ctx, { fixed: fallen() >= (a.at || 99) ? a.big : a.small });
  X.pReturn = (ctx, a) => {
    const n = fallen() >= (a.at || 99) ? a.big : a.small;
    for (let k = 0; k < n; k++)
      for (let j = B.discard.length - 1; j >= 0; j--)
        if (C[B.discard[j]]?.type === "unit" && B.allies.length < 6) { summon(B.discard.splice(j, 1)[0]); break; }
  };
  X.pLastRites = (ctx, a) => {
    draw(fallen() >= 3 ? 3 : 2);
    if (a?.heal) B.hp = Math.min(R.max, B.hp + a.heal);
    if (a?.ritual) X.ritualPlus?.(ctx, a.ritual);
  };
  X.pReliquary = (ctx, a) => {
    const n = Math.min(a.max || 8, fallen());
    if (n) { B.enemy -= n; log(cd(ctx.self).name + ": the fallen strike back for " + n + "."); }
  };
  X.pReliquaryRot = (ctx) => rotAll(fallen() >= 4 ? 2 : 1);
  X.pBenediction = (ctx, a) => {
    liveFoes().forEach((f) => {
      const r = rotOf(f);
      if (a.flat) f.atk = Math.max(1, f.atk - (fallen() >= 3 ? 2 : 1));
      else if (r) f.atk = Math.max(1, f.atk - r);
      if (a.dmg && r) tsDamageUnit(f, r);
    });
    if (a.draw) draw(a.draw);
  };
  X.pContagion = (ctx, a) => {
    liveFoes().forEach((f) => { if (rotOf(f)) f.tsRot = rotOf(f) * (a.mult || 2); else if (a.spread) addRot(f, a.spread); });
    log("Contagion: the Rot spreads.");
  };
  X.pPestilence = (ctx, a) => {
    let total = 0;
    for (const f of liveFoes()) {
      const r = rotOf(f);
      if (!r) continue;
      total += r;
      tsDamageUnit(f, r + (ctx.bonus || 0));
      if (a?.grow && f.hp > 0) addRot(f, 1);
    }
    B.enemy -= total;
    log("Pestilence: " + total + " Rot burns through the enemy line and into their commander.");
  };
  X.pMother = (ctx, a) => {
    rotAll(a?.fallen && fallen() >= 4 ? 2 : 1);
    if (a?.worst) { const f = liveFoes().sort((x, y) => rotOf(y) - rotOf(x))[0]; addRot(f, 1); }
  };

  /* ════════ 3. the cards ════════ */
  const NUL = { entry: null, tsAbility: null, death: undefined, deployDraw: undefined, rw: null };
  const unitBase = (id, o) => {
    if (!C[id]) troop(id, o.name, o.cost, o.atk, o.hp, o.img || "rites", o.role || "follower", { company: 1 });
    Object.assign(C[id], NUL, { guard: false, tsToll: 0 }, o, { type: "unit", company: 1 });
  };
  const spellBase = (id, o) => {
    if (!C[id]) spell(id, o.name, o.cost, o.text, "rwSpell", o.img || "rites", { company: 1 });
    Object.assign(C[id], NUL, o, { type: "ritual", effect: "rwSpell", company: 1 });
    if (!C[id].target) C[id].target = "none";
  };
  const RAR = (r) => ({ rarity: r, rare: r === "rare", uncommon: r === "uncommon" });
  const SP = (o) => ({ effect: "rwSpell", target: "none", ...o });
  const DS = (ops) => ({ death: ops });
  const PATHS = {};
  const P = (id, key, o) => ((PATHS[id] ??= {})[key] = { ...NUL, ...o });
  // the new pictures (ChatGPT): base cards by id, upgrade paths by "trained:id:path"
  const ART_NEW = {
    "cantor_wounds": "assets/f25201a78533.webp",
    "trained:cantor_wounds:scars": "assets/efe8baf38c2f.webp",
    "trained:cantor_wounds:fallen": "assets/82305bee7073.webp",
    "sanguine_font": "assets/1698c3d4dd8e.webp",
    "trained:sanguine_font:overflowing": "assets/fdd13e1f9e2e.webp",
    "trained:sanguine_font:rot": "assets/765ac6dca212.webp",
    "blood_altar": "assets/bd9bc0a5db6a.webp",
    "trained:blood_altar:vessa": "assets/ff73f359bb4f.webp",
    "trained:blood_altar:bone": "assets/b9a4629661d7.webp",
    "red_debt": "assets/f06a07b21a7c.webp",
    "trained:red_debt:reckoning": "assets/f68b4cca07d8.webp",
    "trained:red_debt:plague": "assets/cfc9dce63c55.webp",
    "last_rites": "assets/bb42dd95e859.webp",
    "trained:last_rites:final": "assets/e5a06bb9e912.webp",
    "trained:last_rites:red": "assets/7fa6382f1ad0.webp",
    "bone_choir": "assets/4204a4252058.webp",
    "trained:bone_choir:dead": "assets/e1619da50f98.webp",
    "trained:bone_choir:rot": "assets/166acb7df071.webp",
    "rise_faithful": "assets/9c8b8b43bff5.webp",
    "trained:rise_faithful:damned": "assets/82aa85fcb13e.webp",
    "trained:rise_faithful:bloodied": "assets/ceb1fbefc021.webp",
    "martyr_reliquary": "assets/00feebaf0f30.webp",
    "trained:martyr_reliquary:saints": "assets/15193b099026.webp",
    "trained:martyr_reliquary:rot": "assets/42ef80268a69.webp",
    "rat_swarm": "assets/c7b4b58fec29.webp",
    "trained:rat_swarm:plague": "assets/15dba566928b.webp",
    "trained:rat_swarm:hungry": "assets/6be1a4859818.webp",
    "plague_doctor": "assets/58c7b96b59fe.webp",
    "trained:plague_doctor:beaked": "assets/9b37f2ad6b63.webp",
    "trained:plague_doctor:dead": "assets/4dab5262bb47.webp",
    "contagion": "assets/62db02fe9d90.webp",
    "trained:contagion:epidemic": "assets/05ec44759e3a.webp",
    "trained:contagion:fever": "assets/638a7d50bfa1.webp",
    "mother_rot": "assets/3c0e8cb31c52.webp",
    "trained:mother_rot:pestilence": "assets/4638aa86c0d0.webp",
    "trained:mother_rot:fallen": "assets/fc90ea080031.webp",
    "pestilence": "assets/5d45a463644d.webp",
    "trained:pestilence:great": "assets/1883a2edb75e.webp",
    "trained:pestilence:rite": "assets/7f856a86b5f1.webp",
    "trained:rite:fallen": "assets/78a8af9d14cb.webp",
  };

  // ── Blood Rites (the Ritualist) ──
  spellBase("drain", { name: "Siphon Life", cost: 2, target: "enemy", damaging: true, ...RAR("common"),
    text: "Deal 4 damage to an enemy. Heal your captain for the damage dealt.", rw: { ops: [["hitTarget", 4], ["healDealt"]] } });
  P("drain", "exsanguinate", SP({ name: "Exsanguinate", cost: 2, target: "enemy", damaging: true, text: "Pay 2 health. Deal 7 damage to an enemy. Heal your captain for the damage dealt.", rw: { ops: [["custom", "pPay", 2], ["hitTarget", 7], ["healDealt"]] }, keep: "exsanguinate" }));
  // playtest 2026-12-17: was 2 energy and heal 3 ("highkey op")
  P("drain", "swarm", SP({ name: "Siphon Swarm", cost: 3, damaging: true, text: "Deal 2 damage to every enemy unit and add Rot 1 to each. Heal your captain for 2.", rw: { ops: [["custom", "pFoesRot", { dmg: 2, rot: 1, heal: 2 }]] }, keep: "swarm" }));

  spellBase("rite", { name: "Forbidden Insight", cost: 1, ...RAR("common"), text: "Pay 2 health. Draw 3 cards.", rw: { ops: [["custom", "pPay", 2], ["draw", 3]] } });
  P("rite", "lore", SP({ name: "Forbidden Lore", cost: 1, text: "Pay 3 health. Draw 4 cards.", rw: { ops: [["custom", "pPay", 3], ["draw", 4]] }, keep: "lore" }));
  P("rite", "fallen", SP({ name: "Insight of the Fallen", cost: 1, target: "ally", text: "Sacrifice an ally. Draw 3 cards.", rw: { ops: [["custom", "sac"], ["draw", 3]] } }));

  spellBase("bloodprice", { name: "Price of Revelation", cost: 0, ...RAR("uncommon"), text: "Pay 3 health. Draw 2 cards and gain 1 energy.", rw: { ops: [["custom", "pPay", 3], ["draw", 2], ["energy", 1]] } });
  P("bloodprice", "power", SP({ name: "Price of Power", cost: 0, text: "Pay 3 health. Gain 2 energy.", rw: { ops: [["custom", "pPay", 3], ["energy", 2]] }, keep: "power" }));
  P("bloodprice", "knowledge", SP({ name: "Price of Knowledge", cost: 0, text: "Pay 3 health. Draw 3 cards.", rw: { ops: [["custom", "pPay", 3], ["draw", 3]] }, keep: "knowledge" }));

  unitBase("ts_cap_9", { name: "Blood Channeler", cost: 2, atk: 3, hp: 3, ...RAR("common"), text: "Deploy: pay 2 health and draw a card.", rw: { deploy: [["custom", "pPay", 2], ["draw", 1]] } });
  P("ts_cap_9", "scribe", { name: "Blood Scribe", cost: 2, atk: 3, hp: 3, text: "Deploy: pay 2 health and draw 2 cards.", rw: { deploy: [["custom", "pPay", 2], ["draw", 2]] }, keep: "scribe" });
  P("ts_cap_9", "thorns", { name: "Channeler of Thorns", cost: 2, atk: 3, hp: 4, text: "Deploy: pay 2 health and deal 4 damage to the enemy commander.", rw: { deploy: [["custom", "pPay", 2], ["custom", "pCommander", 4]] }, keep: "thorns" });

  spellBase("ts_cap_11", { name: "Sanguine Torrent", cost: 2, target: "enemy", damaging: true, ...RAR("rare"), text: "Pay 3 health. Deal 6 damage to an enemy.", rw: { ops: [["custom", "pPay", 3], ["hitTarget", 6]] } });
  P("ts_cap_11", "flood", SP({ name: "Sanguine Flood", cost: 3, damaging: true, text: "Pay 4 health. Deal 4 damage to every enemy, including their commander.", rw: { ops: [["custom", "pPay", 4], ["hitAll", 4]] }, keep: "flood" }));
  P("ts_cap_11", "lance", SP({ name: "Red Lance", cost: 1, target: "foeUnit", damaging: true, text: "Pay 2 health. Deal 4 damage to an enemy unit and add Rot 2.", rw: { ops: [["custom", "pPay", 2], ["custom", "pHitRot", { dmg: 4, rot: 2 }]] }, keep: "lance" }));

  unitBase("apostle", { name: "Crimson Apostle", cost: 5, atk: 5, hp: 7, role: "horror", ...RAR("rare"),
    text: "Deploy: deal 3 damage to the enemy commander, +1 for every 3 Blood Paid this battle, and heal your captain for 3.", rw: { deploy: [["custom", "pApostle", {}]] } });
  P("apostle", "saint", { name: "Crimson Saint", cost: 5, atk: 5, hp: 8, text: "Deploy: deal 3 damage to the enemy commander, +1 for every 3 Blood Paid, and heal for 3. Death: 3 damage to every enemy.", rw: { deploy: [["custom", "pApostle", {}]], death: [["hitAll", 3]] }, keep: "saint" });
  P("apostle", "thirst", { name: "Apostle of Thirst", cost: 4, atk: 4, hp: 6, text: "Deploy: deal 3 damage to the enemy commander, +1 for every 3 Blood Paid, and heal for half your Blood Paid.", rw: { deploy: [["custom", "pApostle", { heal: true }]] }, keep: "thirst" });

  unitBase("cantor_wounds", { name: "Cantor of Wounds", cost: 2, atk: 2, hp: 3, ...RAR("common"), tsCantor: 1, text: "Whenever you pay health, deal 1 damage to a random enemy unit." });
  P("cantor_wounds", "scars", { name: "Cantor of Scars", cost: 2, atk: 2, hp: 4, tsCantor: 2, text: "Whenever you pay health, deal 2 damage to a random enemy unit." });
  P("cantor_wounds", "fallen", { name: "Cantor of the Fallen", cost: 2, atk: 2, hp: 3, tsCantor: 1, tsCantorDeath: 1, text: "Whenever you pay health or an ally dies, deal 1 damage to a random enemy unit." });

  unitBase("sanguine_font", { name: "Sanguine Font", cost: 2, atk: 0, hp: 5, role: "support", ...RAR("uncommon"), tsFont: 1, text: "The first time you pay health each turn, draw a card." });
  P("sanguine_font", "overflowing", { name: "Overflowing Font", cost: 2, atk: 0, hp: 6, tsFont: 2, text: "The first time you pay health each turn, draw 2 cards." });
  P("sanguine_font", "rot", { name: "Font of Rot", cost: 2, atk: 0, hp: 5, tsFont: 1, tsFontRot: true, text: "The first time you pay health each turn, draw a card and add Rot 1 to a random enemy unit." });

  unitBase("blood_altar", { name: "Blood Altar", cost: 4, atk: 2, hp: 7, role: "support", ...RAR("rare"), tsAltar: 2, text: "Whenever you pay health, heal back half of it and your next damaging ritual this turn deals +2." });
  P("blood_altar", "vessa", { name: "Altar of Vessa", cost: 4, atk: 2, hp: 8, tsAltar: 3, text: "Whenever you pay health, heal back half of it and your next damaging ritual this turn deals +3." });
  P("blood_altar", "bone", { name: "Bone Altar", cost: 4, atk: 2, hp: 7, tsAltar: 2, tsAltarDeath: 2, text: "Whenever you pay health or an ally dies, your next damaging ritual this turn deals +2. Paying health heals back half of it." });

  spellBase("red_debt", { name: "The Red Debt", cost: 2, target: "enemy", damaging: true, ...RAR("rare"), text: "Deal damage equal to your Blood Paid this battle (up to 20) to an enemy unit or the commander.", rw: { ops: [["custom", "pRedDebt", { max: 20 }]] } });
  P("red_debt", "reckoning", SP({ name: "Blood Reckoning", cost: 3, target: "enemy", damaging: true, text: "Deal damage equal to your Blood Paid this battle (up to 30) to an enemy unit or the commander.", rw: { ops: [["custom", "pRedDebt", { max: 30 }]] } }));
  P("red_debt", "plague", SP({ name: "The Red Plague", cost: 2, target: "foeUnit", text: "Add Rot to an enemy unit equal to half your Blood Paid this battle (up to 8).", rw: { ops: [["custom", "pDebtRot", { max: 8 }]] } }));

  // ── Martyrdom (the Martyr) ──
  unitBase("follower", { name: "Plague Follower", cost: 1, atk: 1, hp: 3, ...RAR("common"), text: "Death or sacrifice: deal 1 damage to the enemy commander.", rw: DS([["custom", "pCommander", 1]]) });
  P("follower", "devout", { name: "Devout Follower", cost: 1, atk: 1, hp: 4, text: "Death or sacrifice: deal 1 damage to the enemy commander; your next damaging ritual this turn deals +2.", rw: DS([["custom", "pCommander", 1], ["custom", "ritualPlus", 2]]), keep: "devout" });
  P("follower", "rotbearer", { name: "Rot-Bearer", cost: 1, atk: 1, hp: 3, text: "Death or sacrifice: add Rot 1 to every enemy unit.", rw: DS([["custom", "pRotAll", 1]]), keep: "fanatic" });

  unitBase("vessel", { name: "Willing Vessel", cost: 1, atk: 0, hp: 4, ...RAR("common"), text: "Death or sacrifice: draw a card.", rw: DS([["draw", 1]]) });
  P("vessel", "brimming", { name: "Brimming Vessel", cost: 1, atk: 0, hp: 5, text: "Death or sacrifice: draw 2 cards.", rw: DS([["draw", 2]]), keep: "brimming" });
  P("vessel", "rot", { name: "Vessel of Rot", cost: 1, atk: 0, hp: 4, text: "Death or sacrifice: draw a card and add Rot 2 to a random enemy unit.", rw: DS([["custom", "pDrawRotRandom", { draw: 1, rot: 2 }]]), keep: "hollow" });

  P("heretic", "burning", { name: "Burning Heretic", cost: 2, atk: 2, hp: 3, text: "Death or sacrifice: destroy the strongest enemy unit with 5 or less Health, then deal 1 damage to every enemy unit.", rw: DS([["custom", "destroyFoe", 5], ["hitFoes", 1]]), keep: "burning" });
  P("heretic", "martyred", { name: "Martyred Heretic", cost: 2, atk: 2, hp: 3, text: "Death or sacrifice: destroy the strongest enemy unit with 4 or less Health; Fallen (3): 7 or less instead.", rw: DS([["custom", "pHereticFallen", { at: 3, small: 4, big: 7 }]]), keep: "unrepentant" });

  unitBase("ts_cap_10", { name: "Crimson Vessel", cost: 2, atk: 1, hp: 4, ...RAR("uncommon"), text: "Death or sacrifice: deal 2 damage to every enemy, including their commander.", rw: DS([["hitAll", 2]]) });
  P("ts_cap_10", "bursting", { name: "Bursting Vessel", cost: 2, atk: 1, hp: 4, text: "Death or sacrifice: deal 2 damage to every enemy, +1 for every 3 Fallen.", rw: DS([["custom", "pBurstFallen", { base: 2 }]]), keep: "bursting" });
  P("ts_cap_10", "font", { name: "Crimson Font", cost: 2, atk: 1, hp: 5, text: "Death or sacrifice: deal 2 damage to every enemy and heal your captain for 2.", rw: DS([["hitAll", 2], ["healCaptain", 2]]), keep: "font" });

  unitBase("ts_cap_12", { name: "Doomed Acolyte", cost: 1, atk: 1, hp: 3, ...RAR("common"), text: "Death or sacrifice: allies next to it gain +1 Attack and 1 Armor.", rw: DS([["custom", "pBeside", { atk: 1, armor: 1 }]]) });
  X.pBeside = (ctx, a) => live().filter((u) => u !== ctx.self && Math.abs(u.slot - ctx.self.slot) === 1).forEach((u) => { grow(u, a.atk || 0); if (a.armor) u.armor = (u.armor || 0) + a.armor; });
  P("ts_cap_12", "choir", { name: "Doomed Choir", cost: 1, atk: 1, hp: 3, text: "Death or sacrifice: allies next to it gain +2 Attack, +1 more with Fallen (4).", rw: DS([["custom", "pBesideFallen", { atk: 2, at: 4 }]]), keep: "choir" });
  X.pBesideFallen = (ctx, a) => X.pBeside(ctx, { atk: a.atk + (fallen() >= a.at ? 1 : 0) });
  P("ts_cap_12", "herald", { name: "Doomed Herald", cost: 1, atk: 1, hp: 3, text: "Death or sacrifice: add Rot 2 to the enemy across from it.", rw: DS([["custom", "pRotAcross", { n: 2 }]]), keep: "novice" });

  P("nova", "cataclysm", SP({ name: "Cataclysm", cost: 3, target: "ally", damaging: true, text: "Retain. Sacrifice an ally. Deal 6 damage to every enemy.", rw: { ops: [["custom", "sac"], ["hitAll", 6]] }, keep: "cataclysm" }));
  P("nova", "rot", SP({ name: "Rupture of Rot", cost: 2, target: "ally", text: "Retain. Sacrifice an ally. Add Rot 2 to every enemy unit.", rw: { ops: [["custom", "sac"], ["custom", "pRotAll", 2]] }, keep: "controlled" }));

  unitBase("prophet", { name: "Plague Prophet", cost: 4, atk: 3, hp: 6, ...RAR("rare"), text: "Deploy: summon two Plague Followers.", rw: { deploy: [["custom", "pSummonFollowers", { fixed: 2 }]] } });
  P("prophet", "ash", { name: "Prophet of Ash", cost: 4, atk: 3, hp: 6, text: "Deploy: summon two Plague Followers with +1 Attack.", rw: { deploy: [["custom", "pSummonFollowers", { fixed: 2, atk: 1 }]] }, keep: "ash" });
  P("prophet", "fallen", { name: "Prophet of the Fallen", cost: 4, atk: 3, hp: 6, text: "Deploy: summon two Plague Followers; Fallen (3): three.", rw: { deploy: [["custom", "pProphet", { small: 2, big: 3, at: 3 }]] }, keep: "false" });

  spellBase("return", { name: "Rise Once More", cost: 2, ...RAR("uncommon"), text: "Deploy the most recent unit in your discard pile.", rw: { ops: [["returnUnits", 1]] } });
  P("return", "again", SP({ name: "Rise Again", cost: 3, text: "Deploy the two most recent units in your discard pile.", rw: { ops: [["returnUnits", 2]] }, keep: "again" }));
  P("return", "fallen", SP({ name: "Return of the Fallen", cost: 2, text: "Deploy the most recent unit in your discard pile; Fallen (4): the two most recent.", rw: { ops: [["custom", "pReturn", { small: 1, big: 2, at: 4 }]] }, keep: "unholy" }));

  spellBase("last_rites", { name: "Last Rites", cost: 0, target: "ally", ...RAR("common"), text: "Sacrifice an ally. Draw 2 cards; Fallen (3): draw 3.", rw: { ops: [["custom", "sac"], ["custom", "pLastRites", {}]] } });
  P("last_rites", "final", SP({ name: "Final Rites", cost: 0, target: "ally", text: "Sacrifice an ally. Draw 2 cards (3 with Fallen (3)) and heal your captain for 2.", rw: { ops: [["custom", "sac"], ["custom", "pLastRites", { heal: 2 }]] } }));
  P("last_rites", "red", SP({ name: "Red Rites", cost: 0, target: "ally", text: "Sacrifice an ally. Draw 2 cards (3 with Fallen (3)); your next damaging ritual this turn deals +2.", rw: { ops: [["custom", "sac"], ["custom", "pLastRites", { ritual: 2 }]] } }));

  unitBase("bone_choir", { name: "Bone Choir", cost: 3, atk: 2, hp: 4, ...RAR("uncommon"), tsChoir: 6, text: "Has +1 Attack for each of your units fallen this battle (up to +6)." });
  P("bone_choir", "dead", { name: "Choir of the Dead", cost: 3, atk: 2, hp: 5, guard: true, tsChoir: 6, text: "Guard. Has +1 Attack for each of your units fallen this battle (up to +6)." });
  P("bone_choir", "rot", { name: "Choir of Rot", cost: 3, atk: 2, hp: 4, tsChoir: 6, tsRotHit: 1, text: "Has +1 Attack for each of your units fallen this battle (up to +6). Its hits add Rot 1." });

  spellBase("rise_faithful", { name: "Rise of the Faithful", cost: 2, ...RAR("uncommon"), text: "Summon a Plague Follower for every 2 of your units fallen this battle (at least 1, up to 4).", rw: { ops: [["custom", "pSummonFollowers", { per: 2, max: 4, plus: 0, min: 1 }]] } });
  X.pSummonFollowers = ((orig) => (ctx, a) => orig(ctx, a.min && !a.fixed ? { ...a, fixed: Math.max(a.min, Math.min(a.max || 4, Math.floor(fallen() / (a.per || 2)) + (a.plus || 0))) } : a))(X.pSummonFollowers);
  P("rise_faithful", "damned", SP({ name: "Rise of the Damned", cost: 2, text: "Summon a Plague Follower with +1 Attack for every 2 of your units fallen this battle (at least 1, up to 4).", rw: { ops: [["custom", "pSummonFollowers", { per: 2, max: 4, min: 1, atk: 1 }]] } }));
  P("rise_faithful", "bloodied", SP({ name: "Rise of the Bloodied", cost: 1, text: "Pay 3 health. Summon three Plague Followers.", rw: { ops: [["custom", "pPay", 3], ["custom", "pSummonFollowers", { fixed: 3 }]] } }));

  unitBase("martyr_reliquary", { name: "Reliquary of the Martyrs", cost: 4, atk: 1, hp: 6, role: "support", ...RAR("rare"), text: "At the start of your turn, deal damage to the enemy commander equal to your units fallen this battle (up to 8).", rw: { turn: [["custom", "pReliquary", { max: 8 }]] } });
  P("martyr_reliquary", "saints", { name: "Reliquary of Saints", cost: 4, atk: 1, hp: 7, text: "At the start of your turn, deal damage to the enemy commander equal to your units fallen this battle (up to 10).", rw: { turn: [["custom", "pReliquary", { max: 10 }]] } });
  P("martyr_reliquary", "rot", { name: "Reliquary of Rot", cost: 4, atk: 1, hp: 6, text: "At the start of your turn, add Rot 1 to every enemy unit; Fallen (4): Rot 2.", rw: { turn: [["custom", "pReliquaryRot"]] } });

  // ── Rot (the Herald) ──
  unitBase("ts_cap_15", { name: "Plague Whisperer", cost: 2, atk: 1, hp: 4, role: "support", ...RAR("common"), text: "Deploy: add Rot 2 to every enemy unit.", rw: { deploy: [["custom", "pRotAll", 2]] } });
  P("ts_cap_15", "crier", { name: "Plague Crier", cost: 2, atk: 1, hp: 4, text: "Deploy: deal 1 damage to every enemy unit and add Rot 1 to each.", rw: { deploy: [["custom", "pFoesRot", { dmg: 1, rot: 1 }]] }, keep: "crier" });
  P("ts_cap_15", "thrall", { name: "Whispering Thrall", cost: 1, atk: 1, hp: 3, text: "Deploy: add Rot 1 to every enemy unit. Death or sacrifice: again.", rw: { deploy: [["custom", "pRotAll", 1]], death: [["custom", "pRotAll", 1]] }, keep: "thrall" });

  spellBase("blight", { name: "Plague Wind", cost: 2, retain: true, damaging: true, ...RAR("common"), text: "Retain. Deal 3 damage to the enemy commander and add Rot 1 to every enemy unit.", rw: { ops: [["custom", "pWind", { cap: 3, rot: 1 }]] } });
  P("blight", "tempest", SP({ name: "Plague Tempest", cost: 3, retain: true, damaging: true, text: "Retain. Deal 4 damage to the enemy commander and add Rot 2 to every enemy unit.", rw: { ops: [["custom", "pWind", { cap: 4, rot: 2 }]] }, keep: "tempest" }));
  P("blight", "miasma", SP({ name: "Lingering Miasma", cost: 2, retain: true, damaging: true, text: "Retain. Deal 3 damage to the enemy commander, add Rot 1 to every enemy unit, and they lose 1 Attack.", rw: { ops: [["custom", "pWind", { cap: 3, rot: 1, weaken: 1 }]] }, keep: "miasma" }));

  unitBase("ts_cap_16", { name: "Rotbound Wretch", cost: 3, atk: 3, hp: 5, role: "horror", ...RAR("uncommon"), tsVsRot: 2, tsRotHit: 1, text: "Deals +2 damage to units with Rot. Its hits add Rot 1." });
  P("ts_cap_16", "ravager", { name: "Rotbound Ravager", cost: 3, atk: 3, hp: 5, tsVsRot: 2, tsRotHit: 2, text: "Deals +2 damage to units with Rot. Its hits add Rot 2.", keep: "ravager" });
  P("ts_cap_16", "brute", { name: "Rotbound Brute", cost: 3, atk: 3, hp: 6, guard: true, tsVsRot: 2, tsRotHit: 1, text: "Guard. Deals +2 damage to units with Rot. Its hits add Rot 1.", keep: "brute" });

  spellBase("ts_cap_17", { name: "Black Benediction", cost: 2, ...RAR("rare"), text: "Every enemy unit loses 1 Attack for each Rot it carries (never below 1). Draw a card.", rw: { ops: [["custom", "pBenediction", { draw: 1 }]] } });
  P("ts_cap_17", "mass", SP({ name: "Black Mass", cost: 2, text: "Every enemy unit loses 1 Attack and takes 1 damage for each Rot it carries. Draw a card.", rw: { ops: [["custom", "pBenediction", { draw: 1, dmg: true }]] }, keep: "mass" }));
  P("ts_cap_17", "quiet", SP({ name: "Quiet Benediction", cost: 1, text: "Every enemy unit loses 1 Attack; 2 with Fallen (3).", rw: { ops: [["custom", "pBenediction", { flat: true }]] }, keep: "quiet" }));

  unitBase("rat_swarm", { name: "Rat Swarm", cost: 1, atk: 1, hp: 2, role: "support", img: "hound", ...RAR("common"), text: "Death or sacrifice: add Rot 2 to the enemy across from it.", rw: DS([["custom", "pRotAcross", { n: 2 }]]) });
  P("rat_swarm", "plague", { name: "Plague Rats", cost: 1, atk: 1, hp: 2, text: "Death or sacrifice: add Rot 2 to the enemy across from it and Rot 1 to the enemies next to that one.", rw: DS([["custom", "pRotAcross", { n: 2, near: 1 }]]) });
  P("rat_swarm", "hungry", { name: "Hungry Rats", cost: 1, atk: 2, hp: 2, entry: "ready", text: "Charge. Death or sacrifice: add Rot 2 to the enemy across from it.", rw: DS([["custom", "pRotAcross", { n: 2 }]]) });

  unitBase("plague_doctor", { name: "Plague Doctor", cost: 2, atk: 2, hp: 4, role: "support", ...RAR("uncommon"), tsDoctorOn: true, tsDoctor: 0, text: "When an enemy unit with Rot dies, its Rot jumps to the enemy next to it." });
  P("plague_doctor", "beaked", { name: "Beaked Doctor", cost: 2, atk: 2, hp: 5, tsDoctorOn: true, tsDoctor: 1, text: "When an enemy unit with Rot dies, its Rot +1 jumps to the enemy next to it." });
  P("plague_doctor", "dead", { name: "Doctor of the Dead", cost: 2, atk: 2, hp: 4, tsDoctorOn: true, tsDoctor: 0, tsDoctorHeal: 2, text: "When an enemy unit with Rot dies, its Rot jumps to the enemy next to it, and your captain heals 2." });

  spellBase("contagion", { name: "Contagion", cost: 1, ...RAR("uncommon"), text: "Double the Rot on every enemy unit.", rw: { ops: [["custom", "pContagion", { mult: 2 }]] } });
  P("contagion", "epidemic", SP({ name: "Epidemic", cost: 2, text: "Double the Rot on every enemy unit; units without Rot get Rot 1.", rw: { ops: [["custom", "pContagion", { mult: 2, spread: 1 }]] } }));
  P("contagion", "fever", SP({ name: "Feverish Contagion", cost: 1, text: "Pay 2 health. Triple the Rot on every enemy unit.", rw: { ops: [["custom", "pPay", 2], ["custom", "pContagion", { mult: 3 }]] } }));

  unitBase("mother_rot", { name: "Mother of Rot", cost: 4, atk: 3, hp: 6, role: "horror", ...RAR("rare"), text: "At the start of your turn, add Rot 1 to every enemy unit.", rw: { turn: [["custom", "pMother", {}]] } });
  P("mother_rot", "pestilence", { name: "Mother of Pestilence", cost: 4, atk: 3, hp: 7, text: "At the start of your turn, add Rot 1 to every enemy unit and 1 more to the one with the most Rot.", rw: { turn: [["custom", "pMother", { worst: true }]] } });
  P("mother_rot", "fallen", { name: "Mother of the Fallen", cost: 4, atk: 3, hp: 6, text: "At the start of your turn, add Rot 1 to every enemy unit; Fallen (4): Rot 2.", rw: { turn: [["custom", "pMother", { fallen: true }]] } });

  spellBase("pestilence", { name: "Pestilence", cost: 3, damaging: true, ...RAR("rare"), text: "Every enemy unit takes damage equal to its Rot, and their commander takes the total.", rw: { ops: [["custom", "pPestilence", {}]] } });
  P("pestilence", "great", SP({ name: "Great Pestilence", cost: 3, damaging: true, text: "Every enemy unit takes damage equal to its Rot and the survivors gain Rot 1; their commander takes the total.", rw: { ops: [["custom", "pPestilence", { grow: true }]] } }));
  P("pestilence", "rite", SP({ name: "Pestilent Rite", cost: 2, damaging: true, text: "Pay 3 health. Every enemy unit takes damage equal to its Rot, and their commander takes the total.", rw: { ops: [["custom", "pPay", 3], ["custom", "pPestilence", {}]] } }));

  /* ════════ 4. unit effects: Bone Choir, Rotbound hits, Cantor/Altar on deaths ════════ */
  const hookSet = {
    atk: (u) => (cd(u).tsChoir ? Math.min(cd(u).tsChoir, fallen()) : 0),
    allyDeath: (s, d) => {
      const c = cd(s);
      if (c.tsCantorDeath) { const t = randomFoe(); if (t) tsDamageUnit(t, c.tsCantorDeath); }
      if (c.tsAltarDeath) X.ritualPlus?.({}, c.tsAltarDeath);
    },
    chip: (u) => (cd(u).tsChoir ? "+" + Math.min(cd(u).tsChoir, fallen()) + " Fallen" : null),
  };
  for (const id of ["bone_choir", "cantor_wounds", "blood_altar"]) {
    fx(id, null, hookSet);
    for (const p of Object.keys(PATHS[id] || {})) fx(id, p, hookSet);
  }
  // your units' hits on rotting enemies
  const priorHit = hitEnemyWithDevour;
  hitEnemyWithDevour = function (attacker, enemy, amount) {
    const c = cd(attacker);
    if (c.tsVsRot && enemy && rotOf(enemy) > 0) amount += c.tsVsRot;
    const r = priorHit.call(this, attacker, enemy, amount);
    if (c.tsRotHit && enemy && enemy.hp > 0) addRot(enemy, c.tsRotHit);
    return r;
  };
  window.hitEnemyWithDevour = hitEnemyWithDevour;
  // Rot spreads with the Plague Doctor
  const priorClean = cleanup;
  cleanup = function () {
    if (!B) return priorClean.apply(this, arguments);
    const before = [...B.foes];
    const r = priorClean.apply(this, arguments);
    if (!B) return r;
    try {
      const docs = live().filter((u) => cd(u).tsDoctorOn);
      if (docs.length) for (const f of before.filter((x) => !B.foes.includes(x) && x.hp <= 0 && rotOf(x) > 0)) {
        const next = liveFoes().sort((a, b) => Math.abs(a.slot - f.slot) - Math.abs(b.slot - f.slot))[0];
        const extra = Math.max(...docs.map((d) => cd(d).tsDoctor || 0));
        if (next) { addRot(next, rotOf(f) + extra); log("The Rot jumps from " + (C[f.id]?.name || "the fallen") + " to " + (C[next.id]?.name || "its neighbour") + "."); }
        const heal = docs.reduce((n, d) => n + (cd(d).tsDoctorHeal || 0), 0);
        if (heal) B.hp = Math.min(R.max, B.hp + heal);
      }
    } catch (e) {
      console.warn("ts-plague-rework cleanup", e);
    }
    return r;
  };
  window.cleanup = cleanup;
  // Rot ticks at the start of your turn (after the turn's own effects)
  const priorNew = newTurn;
  newTurn = function () {
    const r = priorNew.apply(this, arguments);
    if (!B) return r;
    try {
      const rotting = liveFoes().filter((f) => rotOf(f) > 0);
      if (rotting.length) {
        rotting.forEach((f) => tsDamageUnit(f, rotOf(f)));
        log("ROT eats at " + rotting.length + " enemy unit" + (rotting.length === 1 ? "" : "s") + ".");
        cleanup();
        if (B && !checkEnd()) renderBattle();
      }
    } catch (e) {
      console.warn("ts-plague-rework rot", e);
    }
    return r;
  };
  window.newTurn = newTurn;
  // the Ritualist's own Blood Rite counts as blood paid
  const priorPower = window.tsCaptainPower;
  if (priorPower) window.tsCaptainPower = function () {
    const hp = B?.hp;
    const r = priorPower.apply(this, arguments);
    if (B && R.company === 1 && R.captain === 0 && B.hp < hp) B.tsBloodPaid = paid() + (hp - B.hp);
    return r;
  };
  // badges: Rot on enemies
  const priorChips = window.tsKwChips;
  window.tsKwChips = function (u, mine) {
    const out = priorChips ? priorChips.apply(this, arguments) : [];
    if (!mine && rotOf(u) > 0) out.push("Rot " + rotOf(u));
    return out;
  };
  // the counters under your captain
  TS_RENDER.battle.step("ts-plague-counters", {
    after() {
      const v = document.querySelector("#app section.battle .player-vitals");
      if (!v) return;
      let el = v.querySelector(".tsp-count");
      if (!B || !isPlague()) { el?.remove(); return; }
      if (!el) { el = document.createElement("div"); el.className = "tsp-count"; v.appendChild(el); }
      const t = `<span title="Health you have paid this battle">Blood paid <b>${paid()}</b></span><span title="Your units that died or were sacrificed this battle">Fallen <b>${fallen()}</b></span>`;
      if (el.innerHTML !== t) el.innerHTML = t;
    },
  });

  /* ════════ 5. upgrade paths, pools, starter decks, art ════════ */
  const OLD = {};
  for (const id of Object.keys(PATHS)) {
    OLD[id] = cardUpgradePaths[id] || {};
    const keepOld = Object.fromEntries(Object.entries(OLD[id]).map(([k, v]) => [k, v]));
    cardUpgradePaths[id] = {};
    for (const [key, p] of Object.entries(PATHS[id])) {
      const { keep, lore, ...rest } = p;
      const oldArt = keep ? keepOld[keep]?.art : null;
      cardUpgradePaths[id][key] = { ...rest, art: ART_NEW["trained:" + id + ":" + key] || oldArt || CARD_ART[id], lore: lore || keepOld[keep || key]?.lore || CARD_LORE[id] || "" };
      try { delete C["trained:" + id + ":" + key]; } catch (e) {}
    }
    for (const k of Object.keys(OLD[id])) if (!PATHS[id][k]) try { delete C["trained:" + id + ":" + k]; } catch (e) {}
  }
  for (const id of Object.keys(PATHS)) for (const key of Object.keys(PATHS[id])) try { registerTrainedCard(id, key); } catch (e) { console.warn("ts-plague-rework path", id, key, e); }
  window.tsPlaguePaths = PATHS;
  const NEW = ["cantor_wounds", "sanguine_font", "blood_altar", "red_debt", "last_rites", "bone_choir", "rise_faithful", "martyr_reliquary", "rat_swarm", "plague_doctor", "contagion", "mother_rot", "pestilence"];
  const PLACEHOLDER = { cantor_wounds: "acolyte", sanguine_font: "vessel", blood_altar: "apostle", red_debt: "ts_cap_11", last_rites: "offering", bone_choir: "horror", rise_faithful: "gather", martyr_reliquary: "prophet", rat_swarm: "follower", plague_doctor: "ts_cap_15", contagion: "blight", mother_rot: "ts_cap_16", pestilence: "ts_cap_17" };
  for (const id of NEW) {
    CARD_ART[id] = ART_NEW[id] || CARD_ART[PLACEHOLDER[id]] || CARD_ART.follower;
    if (!CARD_LORE[id]) CARD_LORE[id] = "";
  }
  try {
    const keep = REWARDS[1].filter((id) => !NEW.includes(id));
    REWARDS[1].length = 0;
    REWARDS[1].push(...keep, ...NEW);
    const deck = STARTER_DECKS[1];
    deck[0].splice(0, deck[0].length, "follower", "follower", "acolyte", "ts_cap_9", "cantor_wounds", "drain", "drain", "ts_cap_11", "offering", "rite", "strike", "strike");
    deck[1].splice(0, deck[1].length, "follower", "follower", "follower", "acolyte", "heretic", "vessel", "ts_cap_12", "offering", "last_rites", "gather", "strike", "mend");
    deck[2].splice(0, deck[2].length, "follower", "follower", "acolyte", "rat_swarm", "rat_swarm", "ts_cap_15", "blight", "blight", "drain", "rite", "strike", "strike");
  } catch (e) {
    console.warn("ts-plague-rework pools", e);
  }
  Object.assign(window.tsEliteKeywords || {}, {
    Rot: "At the start of your turn, an enemy unit with Rot takes that much damage. The Rot stays.",
    Fallen: "Active once that many of your units have died or been sacrificed this battle.",
    "Blood Paid": "The health you have paid this battle, shown under your captain.",
  });
})();
/* ── end ts-plague-rework ── */
