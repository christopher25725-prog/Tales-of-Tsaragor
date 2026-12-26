/* Tales of Tsaragor — js/game/60-wings-rework.js
   ════════════════════════════════════════════════════════════════════
   ts-wings-rework — every Murrow's Wings card rebuilt around three styles, one per captain:
     · Combined Arms (the Commander): many different roles on the field. Keyword
       "Combined Arms (N)": active while you control N different roles (Civilian, Infantry,
       Archer, Cavalry, Support).
     · The Levy (the Recruiter): cheap Civilians that die, come back and grow stronger.
     · The Drill (the Drillmaster): units that hold their field grow. Every ally counts the
       turns it has stayed in its field ("Held"); keyword "Hold (N)": active once it has held
       its field for N of your turns.
   Rules for the rework: no blank cards; both upgrade paths keep every keyword of the base
   card and lean into a style; effects scale with the style instead of a flat +1.
   Built on the card engine of 07 (rw ops: deploy / death / turn, rwSpell) and the effect
   hooks of 11 (window.tsKw.fx: deploy, allyDeploy, allyDeath, atk, aura, turn, chip). */
(function () {
  if (typeof C === "undefined" || !window.tsKw || typeof cardUpgradePaths === "undefined") return;
  const { fx } = window.tsKw;
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const log = (t) => typeof addLog === "function" && addLog(t);
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const adj = (u) => live().filter((x) => x !== u && Math.abs((x.slot ?? -9) - (u.slot ?? 9)) === 1);
  const grow = (u, a = 0, h = 0) => { if (u) { u.atk += a; u.hp += h; u.max += h; } };
  const temp = (u, n) => { if (u && n) { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; } };
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const pop = window.tsKw.pop || (() => {});

  /* ════════ 1. styles: roles, Civilians, held fields ════════ */
  const ROLES = ["civilian", "infantry", "archer", "cavalry", "support"];
  const isCiv = (u) => cd(u).role === "civilian";
  function roleSet() {
    if (B && B.tsAllRoles === B.turn) return new Set(ROLES); // Murrow's Wings (69): every role this turn
    const s = new Set();
    let conscripts = 0;
    for (const u of live()) {
      if (cd(u).tsConscript) conscripts++;
      const r = cd(u).role;
      if (ROLES.includes(r)) s.add(r);
    }
    for (const r of ROLES) if (conscripts > 0 && !s.has(r)) { s.add(r); conscripts--; }
    return s;
  }
  const roles = () => roleSet().size;
  window.tsWingsRoles = roles;
  // the Commander's passive counts roles the same way (Conscripts fill a gap)
  try { commanderRoles = roleSet; window.commanderRoles = roleSet; } catch (e) {}
  const civs = () => live().filter(isCiv);
  const held = (u) => Number(u?.tsHeld) || 0;
  window.tsWingsHeld = held;

  /* ════════ 2. custom effects (rw ops: ["custom", name, arg]) ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  const randomOf = (list) => list[Math.floor(Math.random() * list.length)];
  X.wArmorAdjOne = (ctx, n) => { const t = adj(ctx.self).sort((a, b) => a.hp - b.hp)[0]; if (t) { armor(t, n); pop(t, true, "+" + n + " Armor"); } };
  X.wArmorOtherRoles = (ctx, n) => live().filter((u) => u !== ctx.self && cd(u).role !== cd(ctx.self).role).forEach((u) => armor(u, n));
  X.wScoutDraw = (ctx, a) => draw(roles() >= (a?.at || 3) ? a?.many || 2 : 1);
  X.wEnergyAt = (ctx, a) => { if (roles() >= a.at) { B.energy += a.n; log("Combined Arms: +" + a.n + " energy."); } };
  X.wAdjutant = (ctx, a) => {
    const big = roles() >= 4;
    adj(ctx.self).forEach((u) => { grow(u, big ? a.big : a.small); if (a.armor) armor(u, a.armor); if (a.hold) u.tsHeld = held(u) + 1; });
    if (big && a.draw) draw(a.draw);
    else if (a.drawAlways) draw(a.drawAlways);
  };
  X.wTutorNewRole = (ctx, n) => {
    for (let i = 0; i < (n || 1); i++) {
      const have = roleSet();
      if (!tutor((c) => c.type === "unit" && ROLES.includes(c.role) && !have.has(c.role))) break;
    }
  };
  X.wAddHand = (ctx, id) => { if (B.hand.length < HAND_MAX) B.hand.push(id); };
  X.wCivGrow = (ctx, a) => {
    const others = civs().filter((u) => u !== ctx.self);
    const list = a?.all ? others : others.length ? [randomOf(others)] : [];
    const n = 1 + civilianBuffBoost(); // Peasants' Revolt
    list.forEach((u) => { grow(u, n); pop(u, true, "+" + n + " Attack"); });
    if (list.length) log(cd(ctx.self).name + " falls; " + (a?.all ? "the other Civilians" : cd(list[0]).name) + " fight harder.");
  };
  X.wRecruitsAdj = (ctx, a) => {
    const self = ctx.self;
    for (const s of [self.slot - 1, self.slot + 1]) {
      if (s < 0 || s > 5 || B.allies.length >= 6 || B.allies.some((u) => u.hp > 0 && u.slot === s)) continue;
      const before = new Set(B.allies);
      tsRequestedSlot = s;
      try { summon("recruit"); } finally { tsRequestedSlot = null; }
      const r = B.allies.find((u) => !before.has(u));
      if (r && a?.grow) grow(r, a.grow, a.grow);
      if (a?.one) break;
    }
  };
  X.wPressLevy = (ctx, a) => {
    let n = Math.min(3, Math.max(0, civs().length - 1));
    if (n) n += civilianBuffBoost(); // Peasants' Revolt
    civs().forEach((u) => { grow(u, n + (a?.plus || 0), n + (a?.plus || 0)); if (a?.armor) armor(u, a.armor); });
    log("The Levy stands together: Civilians +" + (n + (a?.plus || 0)) + "/+" + (n + (a?.plus || 0)) + ".");
  };
  X.wKitchen = (ctx, a) => {
    if (B.allies.length < 6) {
      if (a?.adj) X.wRecruitsAdj(ctx, { one: true });
      else summon("recruit");
    }
    if (a?.heal) civs().forEach((u) => (u.hp = Math.min(u.max, u.hp + a.heal)));
    if (a?.armorAdj) adj(ctx.self).forEach((u) => armor(u, a.armorAdj));
  };
  X.wNumbers = (ctx, a) => {
    const n = 2 * live().length + (a?.civ ? civs().length : 0) + (ctx.bonus || 0);
    const t = ctx.target;
    if (t === "commander") B.enemy -= n;
    else if (t) tsDamageUnit(t, n);
    if (a?.armor) live().forEach((u) => armor(u, a.armor));
    log("Strength in Numbers: " + n + " damage.");
  };
  X.wHoldGrow = (ctx, a) => {
    const u = ctx.self;
    if (held(u) < 1 || (u.tsHoldGain || 0) >= (a?.max || 3)) return;
    u.tsHoldGain = (u.tsHoldGain || 0) + 1;
    grow(u, 1);
  };
  X.wHoldArmor = (ctx, n) => { if (held(ctx.self) >= 1) armor(ctx.self, n); };
  X.wBannerTurn = (ctx, a) => {
    const list = a?.all ? live().filter((u) => u !== ctx.self) : adj(ctx.self);
    for (const u of list) {
      if (held(u) < 1 || (u.tsBannerGain || 0) >= (a?.max || 3)) continue;
      u.tsBannerGain = (u.tsBannerGain || 0) + 1;
      grow(u, 1, a?.hp || 0);
    }
  };
  X.wCashHeld = (ctx, a) => {
    live().filter((u) => u !== ctx.self).forEach((u) => {
      const n = Math.min(a?.max || 3, held(u));
      if (n) grow(u, n);
      if (a?.armorAt && held(u) >= a.armorAt) armor(u, 2);
    });
    log("The sergeant's drill pays off.");
  };
  X.wRoleAtk = (ctx, n) => live().filter((u) => u !== ctx.self && cd(u).role !== cd(ctx.self).role).forEach((u) => grow(u, n));
  X.wShieldwall = (ctx, a) => {
    const all = a?.allAt && roles() >= a.allAt;
    (all ? live() : adj(ctx.self)).forEach((u) => armor(u, held(u) >= 1 ? a?.held || 2 : 1));
    if (a?.heal) adj(ctx.self).forEach((u) => (u.hp = Math.min(u.max, u.hp + a.heal)));
  };
  X.wHoldLine = (ctx, a) => {
    const big = a?.roleAt ? roles() >= a.roleAt : false;
    live().forEach((u) => armor(u, big ? a.big : held(u) >= 2 ? a.held : a.base));
  };
  X.wInstructor = (ctx, a) => {
    const list = adj(ctx.self).filter((u) => held(u) >= 1).sort((x, y) => held(y) - held(x));
    (a?.both ? list : list.slice(0, 1)).forEach((u) => grow(u, 1, 1));
  };
  X.wRepeatAdj = (ctx) => {
    const t = adj(ctx.self).sort((a, b) => (cd(b).rw?.deploy ? 1 : 0) - (cd(a).rw?.deploy ? 1 : 0))[0];
    if (t) echo(t);
  };
  X.wDrillForm = (ctx, a) => {
    live().forEach((u) => { const n = Math.min(a?.max || 3, held(u)); if (n) grow(u, n, a?.hp ? n : 0); });
    log("Drill Formation: the line remembers every turn it held.");
  };
  X.wRally = (ctx, a) => live().forEach((u) => grow(u, held(u) >= 1 && a?.held ? a.held : 1, a?.hp || 0));
  X.wStandardFlies = (ctx, a) => {
    live().forEach((u) => { grow(u, a?.atk ?? 1, a?.hp ?? 2); if (held(u) >= 1 && a?.armor) armor(u, a.armor); });
    if (a?.draw) draw(a.draw);
  };
  X.wHoldPosition = (ctx, a) => {
    const t = ctx.target;
    if (!t || t === "commander") return;
    armor(t, a?.armor || 3);
    t.tsHeld = held(t) + (a?.turns || 1);
    if (a?.civAdj) adj(t).filter(isCiv).forEach((u) => armor(u, a.armor || 3));
    pop(t, true, "Holding");
  };
  X.wSpearWall = (ctx, a) => {
    for (const u of live()) {
      if (!a?.all && held(u) < 1) continue;
      const f = liveFoes().find((x) => x.slot === u.slot);
      if (!f) continue;
      const n = a?.half ? Math.ceil(effectiveAttack(u) / 2) : effectiveAttack(u) + (a?.plus || 0);
      tsDamageUnit(f, n);
    }
    log("Spear Wall: the line strikes the enemies across from it.");
  };
  X.wLineTurn = (ctx, a) => {
    const n = live().filter((u) => held(u) >= (a?.at ?? 2)).length + (a?.roles ? roles() : 0);
    if (!n) return;
    B.enemy -= n;
    log(cd(ctx.self).name + ": the line presses on. " + n + " damage to the enemy commander.");
  };
  X.wMarshal = (ctx, a) => {
    const n = roles() + (a?.held ? live().filter((u) => held(u) >= 2).length : 0);
    if (n) { B.enemy -= n; log(cd(ctx.self).name + " directs the assault: " + n + " damage to the enemy commander."); }
    if (a?.drawAt && roles() >= a.drawAt) draw(1);
  };
  X.wAssault = (ctx, a) => {
    const by = new Map();
    for (const u of live()) {
      const r = cd(u).role;
      if (!ROLES.includes(r)) continue;
      const cur = by.get(r);
      if (!cur || effectiveAttack(u) > effectiveAttack(cur)) by.set(r, u);
    }
    const list = a?.all ? live() : [...by.values()];
    const bonus = a?.perRole ? roles() : a?.atk || 1;
    list.forEach((u) => { u.ready = true; temp(u, bonus); pop(u, true, "Assault!"); });
    log("Combined Assault: " + list.length + " units ready to strike.");
  };
  X.wOrders = (ctx, a) => {
    const t = ctx.target;
    if (!t || t === "commander") return;
    const times = roles() >= 4 ? 2 : 1;
    for (let i = 0; i < times; i++) echo(t);
    if (a?.hold) t.tsHeld = held(t) + 1;
  };

  /* repeat a unit's Deploy where it stands (Field Orders, Hornblower, Relief Officer) */
  function echo(u) {
    if (!B || !u || u.hp <= 0 || B.tsEchoing) return false;
    const i = B.allies.indexOf(u);
    if (i < 0) return false;
    const ready = u.ready, slot = u.slot;
    B.tsEchoing = true;
    B.allies.splice(i, 1);
    tsRequestedSlot = slot;
    redeployingUnit = u;
    try {
      summon(u.id);
    } finally {
      tsRequestedSlot = null;
      redeployingUnit = null;
      B.tsEchoing = false;
    }
    if (!B.allies.includes(u)) { u.slot = slot; B.allies.push(u); }
    u.ready = ready || u.ready;
    log(cd(u).name + "'s Deploy happens again.");
    return true;
  }
  window.tsWingsEcho = echo;

  /* ════════ 3. the cards ════════ */
  const NUL = { entry: null, tsAbility: null, infantryAttackAura: 0, civilianAttackAura: 0, death: undefined, deployDraw: undefined, tsInitialArmor: 0, rw: null };
  const unitBase = (id, o) => {
    if (!C[id]) troop(id, o.name, o.cost, o.atk, o.hp, o.img || "soldier", o.role, { company: 0 });
    Object.assign(C[id], NUL, { guard: false, tsToll: 0, tsSneak: false, tsPikeCard: 0 }, o, { type: "unit", company: 0 });
  };
  const spellBase = (id, o) => {
    if (!C[id]) spell(id, o.name, o.cost, o.text, "rwSpell", o.img || "rites", { company: 0 });
    Object.assign(C[id], NUL, o, { type: "ritual", effect: "rwSpell", company: 0 });
    if (!C[id].target) C[id].target = "none";
  };
  const RAR = (r) => ({ rarity: r, rare: r === "rare", uncommon: r === "uncommon" });
  const D = (ops) => ({ deploy: ops });
  // the new pictures (ChatGPT, 2026-12-13): base cards by id, upgrade paths by "trained:id:path"
  const ART_NEW = {
    "quartermaster": "assets/f7f6360f3c2c.webp",
    "field_orders": "assets/ad29e89c9556.webp",
    "hornblower": "assets/338d8e7c6618.webp",
    "combined_assault": "assets/9d17353c420e.webp",
    "field_marshal": "assets/fb7d6c2abf94.webp",
    "field_kitchen": "assets/fc4907b3e543.webp",
    "alarm_bell": "assets/c26202b9e4ee.webp",
    "pitchfork_mob": "assets/71026829f717.webp",
    "strength_numbers": "assets/133828d352db.webp",
    "levy_banner": "assets/03f7e14ba7b3.webp",
    "hold_position": "assets/d75f37f2d4d7.webp",
    "line_veteran": "assets/35b6686b0869.webp",
    "spear_wall": "assets/842b7fc49d99.webp",
    "unbroken_line": "assets/7a465bbf3cb4.webp",
    "trained:quartermaster:supply": "assets/a2e82212e0ce.webp",
    "trained:quartermaster:camp": "assets/7f6527a1886c.webp",
    "trained:field_orders:standing": "assets/d55ae37ebf1f.webp",
    "trained:field_orders:drill": "assets/e6455fdd97f4.webp",
    "trained:hornblower:herald": "assets/6e1e55bebbf4.webp",
    "trained:hornblower:crier": "assets/3afb9ea0c05a.webp",
    "trained:combined_assault:grand": "assets/7260f257dad9.webp",
    "trained:combined_assault:charge": "assets/a17f5f3e2df7.webp",
    "trained:field_marshal:wings": "assets/5c85ade9e520.webp",
    "trained:field_marshal:iron": "assets/2233e3b092df.webp",
    "trained:field_kitchen:camp": "assets/89c6905825a4.webp",
    "trained:field_kitchen:mess": "assets/578294ffc09a.webp",
    "trained:alarm_bell:tocsin": "assets/baa3bdb9cd82.webp",
    "trained:alarm_bell:watch": "assets/d9766126a262.webp",
    "trained:pitchfork_mob:torch": "assets/aadd5bd96dac.webp",
    "trained:pitchfork_mob:pikes": "assets/43aba47a951a.webp",
    "trained:strength_numbers:weight": "assets/6838f2d86fa7.webp",
    "trained:strength_numbers:shield": "assets/6247640b9118.webp",
    "trained:levy_banner:hettie": "assets/3ea3def57b1a.webp",
    "trained:levy_banner:march": "assets/4b27435f9bb4.webp",
    "trained:hold_position:dig": "assets/d61519115b57.webp",
    "trained:hold_position:together": "assets/4abafda11465.webp",
    "trained:line_veteran:sergeant": "assets/250b2241e18d.webp",
    "trained:line_veteran:campaigner": "assets/83127ee150ca.webp",
    "trained:spear_wall:spears": "assets/de60188c233f.webp",
    "trained:spear_wall:volley": "assets/e0771f31a69a.webp",
    "trained:unbroken_line:ober": "assets/edbefa4e644c.webp",
    "trained:unbroken_line:wings": "assets/ed0264f4e296.webp",
    "trained:guard:shieldcaptain": "assets/411fc0596dc6.webp",
    "trained:rider:lancer": "assets/838c81a4988f.webp",
    "trained:recruit:conscript": "assets/13c11b926ee5.webp",
  };
  // every Wings card's two upgrade paths, replaced as a whole
  const PATHS = {};
  const P = (id, key, o) => {
    (PATHS[id] ??= {})[key] = { ...NUL, ...o };
  };

  // ── Combined Arms (the Commander) ──
  unitBase("guard", { name: "Shieldbearer", cost: 2, atk: 2, hp: 4, role: "infantry", guard: true, tsToll: 1, ...RAR("common"),
    text: "Guard. Toll (1). Deploy: an adjacent ally gains 2 Armor.", rw: D([["custom", "wArmorAdjOne", 2]]) });
  P("guard", "shieldcaptain", { name: "Shield-Captain", cost: 3, atk: 2, hp: 5, guard: true, tsToll: 1, text: "Guard. Toll (1). Deploy: every ally of a different role gains 2 Armor.", rw: D([["custom", "wArmorOtherRoles", 2]]), lore: "Archers, riders, levies: under his shield every one of them is his." });
  P("guard", "towershield", { name: "Towershield", cost: 2, atk: 2, hp: 6, guard: true, tsToll: 2, text: "Guard. Toll (2). Deploy: an adjacent ally gains 2 Armor. Gains 1 Armor at the start of each turn it holds its field.", rw: { deploy: [["custom", "wArmorAdjOne", 2]], turn: [["custom", "wHoldArmor", 1]] }, keep: "towershield" });

  unitBase("archer", { name: "Company Archer", cost: 2, atk: 3, hp: 2, role: "archer", ...RAR("common"),
    text: "Deploy: deal 1 damage to an enemy unit for each different role you control.", rw: null, tsShot: "roles" });
  P("archer", "headhunter", { name: "Headhunter", cost: 2, atk: 3, hp: 2, text: "Deploy: deal 1 damage to an enemy unit for each different role you control. Double against a wounded unit.", tsShot: "roles2", keep: "headhunter" });
  P("archer", "rampart", { name: "Rampart Archer", cost: 2, atk: 2, hp: 4, text: "Deploy: deal 1 damage to an enemy unit for each different role you control. Hold (1): at the start of your turn, 1 damage to the enemy across from it.", tsShot: "roles", rw: { turn: [["custom", "wRampart", 1]] }, keep: "strider" });
  X.wRampart = (ctx, n) => { if (held(ctx.self) < 1) return; const f = liveFoes().find((x) => x.slot === ctx.self.slot); if (f) tsDamageUnit(f, n); };

  unitBase("rider", { name: "Outrider", cost: 3, atk: 4, hp: 3, role: "cavalry", tsSneak: true, ...RAR("common"),
    text: "Sneak. Has Charge while you control an Infantry.", tsChargeIf: "infantry" });
  P("rider", "lancer", { name: "Lancer of the Wings", cost: 3, atk: 4, hp: 3, tsSneak: true, tsChargeIf: "infantry", tsVsCommander: 2, text: "Sneak. Has Charge while you control an Infantry. Deals +2 damage to the enemy commander." });
  P("rider", "nightrider", { name: "Nightrider", cost: 3, atk: 4, hp: 3, tsSneak: true, entry: "ready", text: "Sneak. Charge.", keep: "nightrider" });

  unitBase("ts_cap_1", { name: "Banner Adjutant", cost: 2, atk: 1, hp: 4, role: "support", ...RAR("common"),
    text: "Deploy: adjacent allies gain +1 Attack. Combined Arms (4): +2 instead, and draw a card.", rw: D([["custom", "wAdjutant", { small: 1, big: 2, draw: 1 }]]) });
  P("ts_cap_1", "signal", { name: "Signal Adjutant", cost: 2, atk: 1, hp: 4, text: "Deploy: adjacent allies gain +1 Attack; draw a card. Combined Arms (4): +2 instead, and draw 2.", rw: D([["custom", "wAdjutant", { small: 1, big: 2, draw: 2, drawAlways: 1 }]]), keep: "signal" });
  P("ts_cap_1", "captain", { name: "Banner Captain", cost: 2, atk: 2, hp: 4, text: "Deploy: adjacent allies gain +1 Attack and 1 Armor, and count as having held their field one turn longer.", rw: D([["custom", "wAdjutant", { small: 1, big: 1, armor: 1, hold: 1 }]]), keep: "captain" });

  unitBase("scout", { name: "Road Scout", cost: 1, atk: 1, hp: 2, role: "support", ...RAR("common"),
    text: "Deploy: draw a card. Combined Arms (3): draw 2 instead.", rw: D([["custom", "wScoutDraw", { at: 3, many: 2 }]]) });
  P("scout", "runner", { name: "Road Runner", cost: 1, atk: 1, hp: 2, text: "Deploy: draw 2 cards. Combined Arms (4): gain 1 energy.", rw: D([["draw", 2], ["custom", "wEnergyAt", { at: 4, n: 1 }]]), keep: "runner" });
  P("scout", "vanguard", { name: "Vanguard Scout", cost: 1, atk: 2, hp: 2, role: "civilian", text: "Deploy: draw a card. Death: add a Recruit to your hand.", rw: { deploy: [["draw", 1]], death: [["custom", "wAddHand", "recruit"]] }, keep: "vanguard" });

  unitBase("bannerknight", { name: "Knight of the Wings", cost: 5, atk: 4, hp: 7, role: "cavalry", entry: "wingCharge", ...RAR("rare"),
    text: "While this Knight lives, units deployed to adjacent fields gain Charge." });
  P("bannerknight", "royal", { name: "Royal Knight", cost: 6, atk: 5, hp: 8, entry: "royalCharge", text: "Deploy: for 3 turns, every unit you deploy gains Charge.", keep: "royal" });
  P("bannerknight", "winged", { name: "Winged Cavalry", cost: 5, atk: 5, hp: 6, entry: "wingCharge", tsWingAtk: 1, text: "While it lives, units deployed to adjacent fields gain Charge and +1 Attack.", keep: "winged" });

  unitBase("ts_cap_7", { name: "Hardened Spearman", cost: 2, atk: 2, hp: 4, role: "infantry", ...RAR("common"),
    text: "Deploy: gain +1 Attack for each other role you control (up to +3).", rw: D([["custom", "wSpear", 3]]) });
  X.wSpear = (ctx, max) => { const n = Math.min(max, Math.max(0, roles() - 1)); grow(ctx.self, n); };
  P("ts_cap_7", "spearcaptain", { name: "Spear Captain", cost: 2, atk: 2, hp: 5, guard: true, text: "Guard. Deploy: gain +1 Attack for each other role you control (up to +3).", rw: D([["custom", "wSpear", 3]]), keep: "spearcaptain" });
  P("ts_cap_7", "drilled", { name: "Drilled Spearman", cost: 2, atk: 3, hp: 4, text: "Deploy: gain +1 Attack for each other role you control (up to +2). Hold (2): +2 Attack.", rw: D([["custom", "wSpear", 2]]), tsHoldAtk: [2, 2], keep: "drilled" });

  unitBase("quartermaster", { name: "Quartermaster", cost: 1, atk: 1, hp: 3, role: "support", img: "soldier", ...RAR("common"),
    text: "Deploy: draw a unit whose role isn't on your field yet.", rw: D([["custom", "wTutorNewRole", 1]]) });
  P("quartermaster", "supply", { name: "Supply Officer", cost: 1, atk: 1, hp: 4, text: "Deploy: draw two units whose roles aren't on your field yet.", rw: D([["custom", "wTutorNewRole", 2]]) });
  P("quartermaster", "camp", { name: "Camp Quartermaster", cost: 1, atk: 1, hp: 3, role: "civilian", text: "Deploy: draw a unit whose role isn't on your field yet, and add a Recruit to your hand.", rw: D([["custom", "wTutorNewRole", 1], ["custom", "wAddHand", "recruit"]]) });

  spellBase("field_orders", { name: "Field Orders", cost: 1, target: "ally", ...RAR("uncommon"),
    text: "Repeat an ally's Deploy. Combined Arms (4): repeat it twice.", rw: { ops: [["custom", "wOrders", {}]] } });
  P("field_orders", "standing", { name: "Standing Orders", cost: 0, effect: "rwSpell", target: "ally", text: "Repeat an ally's Deploy. Combined Arms (4): repeat it twice.", rw: { ops: [["custom", "wOrders", {}]] } });
  P("field_orders", "drill", { name: "Drill Orders", cost: 1, effect: "rwSpell", target: "ally", text: "Repeat an ally's Deploy (twice with Combined Arms (4)). It counts as having held its field one turn longer.", rw: { ops: [["custom", "wOrders", { hold: true }]] } });

  unitBase("hornblower", { name: "Hornblower", cost: 2, atk: 2, hp: 4, role: "support", img: "vow", ...RAR("uncommon"),
    text: "Rally: a unit deployed next to it triggers its Deploy twice.", tsHorn: 1 });
  P("hornblower", "herald", { name: "Herald of the Wings", cost: 3, atk: 2, hp: 5, tsHorn: 1, tsHornAtk: true, text: "Rally: a unit deployed next to it triggers its Deploy twice. Combined Arms (4): it also gains +1 Attack." });
  P("hornblower", "crier", { name: "Village Crier", cost: 2, atk: 2, hp: 4, role: "civilian", tsHorn: 1, text: "Rally: a unit deployed next to it triggers its Deploy twice. Deploy: summon a Recruit next to it.", rw: D([["custom", "wRecruitsAdj", { one: true }]]) });

  spellBase("combined_assault", { name: "Combined Assault", cost: 2, ...RAR("rare"),
    text: "Ready one ally of each different role. They gain +1 Attack this turn.", rw: { ops: [["custom", "wAssault", { atk: 1 }]] } });
  P("combined_assault", "grand", { name: "Grand Assault", cost: 2, effect: "rwSpell", target: "none", text: "Ready one ally of each different role. They gain +2 Attack this turn.", rw: { ops: [["custom", "wAssault", { atk: 2 }]] } });
  P("combined_assault", "charge", { name: "Charge of the Wings", cost: 3, effect: "rwSpell", target: "none", text: "Ready every ally. Each gains +1 Attack this turn for each different role you control.", rw: { ops: [["custom", "wAssault", { all: true, perRole: true }]] } });

  unitBase("field_marshal", { name: "Field Marshal", cost: 4, atk: 3, hp: 6, role: "support", img: "vow", ...RAR("rare"),
    text: "Turn start: 1 damage to the enemy commander for each different role you control.", rw: { turn: [["custom", "wMarshal", {}]] } });
  P("field_marshal", "wings", { name: "Marshal of the Wings", cost: 4, atk: 3, hp: 7, text: "Turn start: 1 damage to the enemy commander for each different role you control. Combined Arms (4): draw a card.", rw: { turn: [["custom", "wMarshal", { drawAt: 4 }]] } });
  P("field_marshal", "iron", { name: "Iron Marshal", cost: 4, atk: 3, hp: 7, guard: true, text: "Guard. Turn start: 1 damage to the enemy commander for each different role you control, and 1 for each ally that has held its field 2 turns.", rw: { turn: [["custom", "wMarshal", { held: true }]] } });

  // ── The Levy (the Recruiter) ──
  unitBase("recruit", { name: "Recruit", cost: 1, atk: 1, hp: 2, role: "civilian", ...RAR("common"),
    text: "Death: another Civilian gains +1 Attack for the battle.", rw: { death: [["custom", "wCivGrow", {}]] } });
  P("recruit", "militia", { name: "Militia", cost: 1, atk: 2, hp: 2, text: "Death: every other Civilian gains +1 Attack for the battle.", rw: { death: [["custom", "wCivGrow", { all: true }]] }, keep: "militia" });
  P("recruit", "conscript", { name: "Conscript", cost: 1, atk: 1, hp: 2, tsConscript: true, text: "Counts as the role you are missing for Combined Arms. Death: another Civilian gains +1 Attack for the battle.", rw: { death: [["custom", "wCivGrow", {}]] } });

  spellBase("reinforce", { name: "Call Reinforcements", cost: 1, ...RAR("common"), text: "Deploy two Recruits.", rw: { ops: [["summon", "recruit", 2]] } });
  P("reinforce", "village", { name: "Call the Village", cost: 2, effect: "rwSpell", target: "none", text: "Deploy three Recruits.", rw: { ops: [["summon", "recruit", 3]] }, keep: "militia" });
  P("reinforce", "vanguard", { name: "Call the Vanguard", cost: 3, effect: "rwSpell", target: "none", text: "Deploy a Shieldbearer and an Outrider.", rw: { ops: [["summonEach", ["guard", "rider"]]] }, keep: "vanguard" });

  unitBase("ts_cap_3", { name: "Levy Captain", cost: 2, atk: 2, hp: 4, role: "support", ...RAR("common"),
    text: "Deploy: summon a Recruit into every empty field next to it.", rw: D([["custom", "wRecruitsAdj", {}]]) });
  P("ts_cap_3", "muster", { name: "Muster Captain", cost: 3, atk: 2, hp: 5, text: "Deploy: summon a Recruit into every empty field next to it. They arrive with +1 Attack and +1 Health.", rw: D([["custom", "wRecruitsAdj", { grow: 1 }]]), keep: "muster" });
  P("ts_cap_3", "sergeant", { name: "Levy Sergeant", cost: 2, atk: 3, hp: 5, guard: true, text: "Guard. Deploy: summon a Recruit into an empty field next to it.", rw: D([["custom", "wRecruitsAdj", { one: true }]]), keep: "sergeant" });

  unitBase("ts_cap_4", { name: "Camp Follower", cost: 1, atk: 1, hp: 2, role: "civilian", ...RAR("common"),
    text: "Death: draw a card.", rw: { death: [["draw", 1]] } });
  P("ts_cap_4", "cook", { name: "Camp Cook", cost: 1, atk: 1, hp: 3, text: "Death: draw a card and heal your captain for 2.", rw: { death: [["draw", 1], ["healCaptain", 2]] }, keep: "cook" });
  P("ts_cap_4", "runner", { name: "Camp Runner", cost: 1, atk: 1, hp: 2, text: "Deploy: draw a card. Death: draw a card.", rw: { deploy: [["draw", 1]], death: [["draw", 1]] }, keep: "runner" });

  spellBase("ts_cap_5", { name: "Press the Levy", cost: 2, ...RAR("uncommon"),
    text: "Your Civilians gain +1 Attack and +1 Health for each other Civilian you control (up to +3).", rw: { ops: [["custom", "wPressLevy", {}]] } });
  P("ts_cap_5", "arm", { name: "Arm the Levy", cost: 1, effect: "rwSpell", target: "none", text: "Your Civilians gain +1 Attack and +1 Health for each other Civilian you control (up to +3).", rw: { ops: [["custom", "wPressLevy", {}]] }, keep: "arm" });
  P("ts_cap_5", "harden", { name: "Harden the Levy", cost: 2, effect: "rwSpell", target: "none", text: "Your Civilians gain +1 Attack and +1 Health for each other Civilian you control (up to +3), and 2 Armor.", rw: { ops: [["custom", "wPressLevy", { armor: 2 }]] }, keep: "harden" });

  unitBase("field_kitchen", { name: "Field Kitchen", cost: 2, atk: 1, hp: 5, role: "support", img: "soldier", ...RAR("common"),
    text: "At the start of your turn, summon a Recruit into an empty field.", rw: { turn: [["custom", "wKitchen", {}]] } });
  P("field_kitchen", "camp", { name: "Camp Kitchen", cost: 2, atk: 1, hp: 6, text: "At the start of your turn, summon a Recruit into an empty field, and heal your Civilians for 1.", rw: { turn: [["custom", "wKitchen", { heal: 1 }]] } });
  P("field_kitchen", "mess", { name: "Mess Sergeant", cost: 2, atk: 2, hp: 5, text: "At the start of your turn, summon a Recruit next to it; allies next to it gain 1 Armor.", rw: { turn: [["custom", "wKitchen", { adj: true, armorAdj: 1 }]] } });

  unitBase("alarm_bell", { name: "Alarm Bell", cost: 1, atk: 0, hp: 4, role: "support", img: "vow", ...RAR("uncommon"),
    text: "Whenever one of your Civilians dies, deal 2 damage to the enemy commander.", tsBell: 2 });
  P("alarm_bell", "tocsin", { name: "Tocsin", cost: 1, atk: 0, hp: 5, tsBell: 3, text: "Whenever one of your Civilians dies, deal 3 damage to the enemy commander." });
  P("alarm_bell", "watch", { name: "Watch Bell", cost: 1, atk: 0, hp: 6, guard: true, tsBell: 2, tsBellHeld: true, text: "Guard. Whenever one of your Civilians dies, deal 2 damage to the enemy commander, +1 for each turn it has held its field (up to +3)." });

  unitBase("pitchfork_mob", { name: "Pitchfork Mob", cost: 3, atk: 2, hp: 3, role: "civilian", img: "soldier", ...RAR("uncommon"),
    text: "Has +1 Attack for each other Civilian you control.", tsMob: 1 });
  P("pitchfork_mob", "torch", { name: "Torch Mob", cost: 3, atk: 2, hp: 4, entry: "ready", tsMob: 1, text: "Charge. Has +1 Attack for each other Civilian you control." });
  P("pitchfork_mob", "pikes", { name: "Militia Pikes", cost: 3, atk: 2, hp: 5, guard: true, tsMob: 1, text: "Guard. Has +1 Attack for each other Civilian you control." });

  spellBase("strength_numbers", { name: "Strength in Numbers", cost: 2, target: "enemy", damaging: true, ...RAR("rare"),
    text: "Deal damage equal to twice the number of units you control to an enemy unit or the commander.", rw: { ops: [["custom", "wNumbers", {}]] } });
  P("strength_numbers", "weight", { name: "Weight of Numbers", cost: 2, effect: "rwSpell", target: "enemy", damaging: true, text: "Deal damage equal to twice the number of units you control, +1 for each Civilian, to an enemy unit or the commander.", rw: { ops: [["custom", "wNumbers", { civ: true }]] } });
  P("strength_numbers", "shield", { name: "Shield of Numbers", cost: 2, effect: "rwSpell", target: "enemy", damaging: true, text: "Deal damage equal to twice the number of units you control to an enemy unit or the commander. Every ally gains 1 Armor.", rw: { ops: [["custom", "wNumbers", { armor: 1 }]] } });

  unitBase("levy_banner", { name: "The Levy Banner", cost: 4, atk: 2, hp: 6, role: "support", img: "vow", ...RAR("rare"),
    text: "Your Civilians have +1 Attack. Once per turn, when a Civilian dies, a new Recruit takes its field.", tsLevyBanner: 1 });
  P("levy_banner", "hettie", { name: "Hettie's Banner", cost: 4, atk: 2, hp: 7, tsLevyBanner: 2, text: "Your Civilians have +1 Attack. Twice per turn, when a Civilian dies, a new Recruit takes its field." });
  P("levy_banner", "march", { name: "Banner of the March", cost: 4, atk: 2, hp: 7, guard: true, tsLevyBanner: 1, rw: { turn: [["custom", "wBannerCivArmor", 1]] }, text: "Guard. Your Civilians have +1 Attack and gain 1 Armor at the start of each turn they hold their field. Once per turn, when a Civilian dies, a new Recruit takes its field." });
  X.wBannerCivArmor = (ctx, n) => civs().filter((u) => held(u) >= 1).forEach((u) => armor(u, n));

  // ── The Drill (the Drillmaster) ──
  unitBase("pike", { name: "Pike Company", cost: 2, atk: 2, hp: 4, role: "infantry", guard: true, tsPikeCard: 1, ...RAR("common"),
    text: "Guard. Pike Wall: allies next to it have Toll (1). Gains +1 Attack each turn it holds its field (up to +3).", rw: { turn: [["custom", "wHoldGrow", { max: 3 }]] } });
  P("pike", "phalanx", { name: "Phalanx", cost: 2, atk: 2, hp: 4, guard: true, tsPikeCard: 1, tsPhalanx: 1, rw: { turn: [["custom", "wHoldGrow", { max: 3 }]] }, text: "Guard. Pike Wall. Gains +1 Attack each turn it holds its field (up to +3). +1 Attack for each other Phalanx.", keep: "phalanx" });
  P("pike", "lancer", { name: "Pike Lancer", cost: 2, atk: 3, hp: 4, guard: true, tsPikeCard: 2, rw: { turn: [["custom", "wHoldGrow", { max: 2 }]] }, text: "Guard. Pike Wall: allies next to it have Toll (2). Gains +1 Attack each turn it holds its field (up to +2).", keep: "lancer" });

  unitBase("sergeant", { name: "Veteran Sergeant", cost: 3, atk: 3, hp: 4, role: "support", ...RAR("uncommon"),
    text: "Deploy: every other ally gains +1 Attack for each turn it has held its field (up to +3).", rw: D([["custom", "wCashHeld", { max: 3 }]]) });
  P("sergeant", "oldguard", { name: "Old Guard", cost: 4, atk: 3, hp: 5, text: "Deploy: every other ally gains +1 Attack for each turn it has held its field (up to +3); those that held 2 turns also gain 2 Armor.", rw: D([["custom", "wCashHeld", { max: 3, armorAt: 2 }]]), keep: "oldguard" });
  P("sergeant", "newblooded", { name: "New Blooded Sergeant", cost: 2, atk: 3, hp: 4, text: "Deploy: every ally of a different role gains +1 Attack.", rw: D([["custom", "wRoleAtk", 1]]), keep: "newblooded" });

  unitBase("standard", { name: "Standard Bearer", cost: 3, atk: 1, hp: 5, role: "support", ...RAR("rare"),
    text: "At the start of your turn, allies next to it that held their field gain +1 Attack (up to +3 each).", rw: { turn: [["custom", "wBannerTurn", { max: 3 }]] } });
  P("standard", "flagbearer", { name: "Flagbearer", cost: 4, atk: 2, hp: 6, text: "At the start of your turn, every ally that held its field gains +1 Attack (up to +3 each).", rw: { turn: [["custom", "wBannerTurn", { all: true, max: 3 }]] }, keep: "flagbearer" });
  P("standard", "martyr", { name: "Martyr of the Standard", cost: 3, atk: 3, hp: 3, text: "At the start of your turn, allies next to it that held their field gain +1 Attack (up to +3 each). Death: every ally gains +2 Attack.", rw: { turn: [["custom", "wBannerTurn", { max: 3 }]], death: [["atkAllies", 2]] }, keep: "martyr" });

  unitBase("ts_cap_0", { name: "Shieldwall Sergeant", cost: 3, atk: 2, hp: 5, role: "support", ...RAR("uncommon"),
    text: "At the start of your turn, allies next to it gain 1 Armor, 2 if they held their field.", rw: { turn: [["custom", "wShieldwall", { held: 2 }]] } });
  P("ts_cap_0", "medic", { name: "Shieldwall Surgeon", cost: 3, atk: 2, hp: 6, text: "At the start of your turn, allies next to it heal 2 and gain 1 Armor, 2 if they held their field.", rw: { turn: [["custom", "wShieldwall", { held: 2, heal: 2 }]] }, keep: "medic" });
  P("ts_cap_0", "organizer", { name: "Shieldwall Organizer", cost: 2, atk: 1, hp: 5, text: "At the start of your turn, allies next to it gain 1 Armor, 2 if they held their field. Combined Arms (4): every ally does.", rw: { turn: [["custom", "wShieldwall", { held: 2, allAt: 4 }]] }, keep: "organizer" });

  spellBase("ts_cap_2", { name: "Hold the Line", cost: 2, ...RAR("uncommon"),
    text: "Every ally gains 2 Armor; allies that held their field for 2 turns gain 4 instead.", rw: { ops: [["custom", "wHoldLine", { base: 2, held: 4 }]] } });
  P("ts_cap_2", "shieldwall", { name: "Shieldwall", cost: 2, effect: "rwSpell", target: "none", text: "Every ally gains 3 Armor; allies that held their field for 2 turns gain 5 instead.", rw: { ops: [["custom", "wHoldLine", { base: 3, held: 5 }]] }, keep: "shieldwall" });
  P("ts_cap_2", "brace", { name: "Brace the Line", cost: 1, effect: "rwSpell", target: "none", text: "Every ally gains 2 Armor. Combined Arms (4): 3 instead.", rw: { ops: [["custom", "wHoldLine", { base: 2, held: 2, roleAt: 4, big: 3 }]] }, keep: "brace" });

  unitBase("ts_cap_6", { name: "Veteran Instructor", cost: 3, atk: 2, hp: 5, role: "support", ...RAR("uncommon"),
    text: "At the start of your turn, the ally next to it that has held its field longest gains +1 Attack and +1 Health.", rw: { turn: [["custom", "wInstructor", {}]] } });
  P("ts_cap_6", "coach", { name: "Formation Coach", cost: 3, atk: 2, hp: 6, text: "At the start of your turn, both allies next to it gain +1 Attack and +1 Health if they held their field.", rw: { turn: [["custom", "wInstructor", { both: true }]] }, keep: "coach" });
  P("ts_cap_6", "relief", { name: "Relief Officer", cost: 2, atk: 2, hp: 4, text: "Deploy: repeat the Deploy of an ally next to it.", rw: D([["custom", "wRepeatAdj", {}]]), keep: "relief" });

  spellBase("ts_cap_8", { name: "Drill Formation", cost: 2, ...RAR("rare"),
    text: "Every ally gains +1 Attack for the battle for each turn it has held its field (up to +3).", rw: { ops: [["custom", "wDrillForm", { max: 3 }]] } });
  P("ts_cap_8", "perfect", { name: "Perfect Drill", cost: 2, effect: "rwSpell", target: "none", text: "Every ally gains +1 Attack and +1 Health for the battle for each turn it has held its field (up to +3).", rw: { ops: [["custom", "wDrillForm", { max: 3, hp: true }]] }, keep: "perfect" });
  P("ts_cap_8", "quick", { name: "Quick Drill", cost: 1, effect: "rwSpell", target: "none", text: "Every ally gains +1 Attack for the battle for each turn it has held its field (up to +2).", rw: { ops: [["custom", "wDrillForm", { max: 2 }]] }, keep: "quick" });

  spellBase("rally", { name: "Rally the Ranks", cost: 1, ...RAR("common"), text: "Every ally gains +1 Attack for the battle.", rw: { ops: [["custom", "wRally", {}]] } });
  P("rally", "drilled", { name: "Drilled Rally", cost: 1, effect: "rwSpell", target: "none", text: "Every ally gains +1 Attack for the battle; +2 if it held its field.", rw: { ops: [["custom", "wRally", { held: 2 }]] }, keep: "laststand" });
  P("rally", "together", { name: "Together We Stand", cost: 1, effect: "rwSpell", target: "none", text: "Every ally gains +1 Attack and +1 Health for the battle.", rw: { ops: [["custom", "wRally", { hp: 1 }]] }, keep: "together" });

  spellBase("laststand", { name: "The Standard Still Flies", cost: 2, retain: true, ...RAR("rare"),
    text: "Retain. Every ally gains +1 Attack and +2 Health; those that held their field also gain 2 Armor. Draw a card.", rw: { ops: [["custom", "wStandardFlies", { armor: 2, draw: 1 }]] } });
  P("laststand", "outpost", { name: "Murrow Outpost", cost: 2, effect: "rwSpell", target: "none", text: "Retain. Every ally gains +3 Health; those that held their field also gain 3 Armor. Draw 2 cards.", rw: { ops: [["custom", "wStandardFlies", { atk: 0, hp: 3, armor: 3, draw: 2 }]] }, keep: "outpost" });
  P("laststand", "secret", { name: "Secret Base", cost: 2, effect: "rwSpell", target: "none", text: "Retain. Every ally gains +2 Attack. Draw a card.", rw: { ops: [["custom", "wStandardFlies", { atk: 2, hp: 0, draw: 1 }]] }, keep: "secret" });

  spellBase("hold_position", { name: "Hold Position", cost: 1, target: "ally", ...RAR("common"),
    text: "An ally gains 3 Armor and counts as having held its field one turn longer.", rw: { ops: [["custom", "wHoldPosition", { armor: 3, turns: 1 }]] } });
  P("hold_position", "dig", { name: "Dig In", cost: 1, effect: "rwSpell", target: "ally", text: "An ally gains 4 Armor and counts as having held its field one turn longer. Draw a card.", rw: { ops: [["custom", "wHoldPosition", { armor: 4, turns: 1 }], ["draw", 1]] } });
  P("hold_position", "together", { name: "Stand Together", cost: 1, effect: "rwSpell", target: "ally", text: "An ally and every Civilian next to it gain 3 Armor; it counts as having held its field one turn longer.", rw: { ops: [["custom", "wHoldPosition", { armor: 3, turns: 1, civAdj: true }]] } });

  unitBase("line_veteran", { name: "Line Veteran", cost: 2, atk: 2, hp: 4, role: "infantry", guard: true, img: "soldier", ...RAR("common"),
    text: "Guard. Hold (2): +2 Attack.", tsHoldAtk: [2, 2] });
  P("line_veteran", "sergeant", { name: "Line Sergeant", cost: 2, atk: 2, hp: 5, guard: true, tsHoldAtk: [2, 2], tsHoldAura: 1, text: "Guard. Hold (2): +2 Attack, and allies next to it have +1 Attack." });
  P("line_veteran", "campaigner", { name: "Old Campaigner", cost: 2, atk: 3, hp: 4, guard: true, tsHoldAtk: [2, 2], rw: D([["custom", "wSpear", 2]]), text: "Guard. Deploy: +1 Attack for each other role you control (up to +2). Hold (2): +2 Attack." });

  spellBase("spear_wall", { name: "Spear Wall", cost: 2, ...RAR("uncommon"),
    text: "Every ally that held its field deals damage equal to its Attack to the enemy across from it.", rw: { ops: [["custom", "wSpearWall", {}]] } });
  P("spear_wall", "spears", { name: "Wall of Spears", cost: 2, effect: "rwSpell", target: "none", text: "Every ally that held its field deals its Attack +1 to the enemy across from it.", rw: { ops: [["custom", "wSpearWall", { plus: 1 }]] } });
  P("spear_wall", "volley", { name: "Volley of Spears", cost: 2, effect: "rwSpell", target: "none", text: "Every ally deals half its Attack (rounded up) to the enemy across from it.", rw: { ops: [["custom", "wSpearWall", { all: true, half: true }]] } });

  unitBase("unbroken_line", { name: "The Unbroken Line", cost: 5, atk: 4, hp: 8, role: "infantry", guard: true, img: "soldier", ...RAR("rare"),
    text: "Guard. Turn start: 1 damage to the enemy commander for each ally that has held its field 2 turns.", rw: { turn: [["custom", "wLineTurn", { at: 2 }]] } });
  P("unbroken_line", "ober", { name: "Ober's Line", cost: 5, atk: 4, hp: 9, guard: true, tsToll: 1, text: "Guard. Toll (1). Turn start: 1 damage to the enemy commander for each ally that held its field.", rw: { turn: [["custom", "wLineTurn", { at: 1 }]] } });
  P("unbroken_line", "wings", { name: "Line of the Wings", cost: 5, atk: 4, hp: 8, guard: true, text: "Guard. Turn start: 1 damage to the enemy commander for each ally that has held its field 2 turns, and 1 for each different role you control.", rw: { turn: [["custom", "wLineTurn", { at: 2, roles: true }]] } });

  /* ════════ 4. effects that live on the unit (attack, auras, triggers) ════════ */
  const atkFx = (u) => {
    const c = cd(u);
    let n = 0;
    if (c.tsMob) n += Math.max(0, civs().filter((x) => x !== u).length) * c.tsMob;
    if (c.tsHoldAtk && held(u) >= c.tsHoldAtk[0]) n += c.tsHoldAtk[1];
    if (c.tsPhalanx) n += live().filter((x) => x !== u && cd(x).tsPhalanx).length;
    return n;
  };
  const auraFx = (s, u) => {
    const c = cd(s);
    let n = 0;
    if (c.tsLevyBanner && isCiv(u) && u !== s) n += 1;
    if (c.tsHoldAura && held(s) >= 2 && Math.abs(s.slot - u.slot) === 1) n += c.tsHoldAura;
    return n;
  };
  const deployFx = (u) => {
    const c = cd(u);
    if (u.tsHeldSlot === undefined) { u.tsHeldSlot = u.slot; u.tsHeld = 0; }
    if (c.tsChargeIf && live().some((x) => x !== u && cd(x).role === c.tsChargeIf)) { u.ready = true; pop(u, true, "Charge"); }
    if (c.tsHornAtk && roles() >= 4) grow(u, 1);
  };
  const allyDeployFx = (s, n) => {
    const c = cd(s);
    if (c.tsHorn && Math.abs(s.slot - n.slot) === 1 && !B.tsEchoing && n.hp > 0 && (cd(n).rw?.deploy || cd(n).tsShot || cd(n).entry === "draw")) {
      if (echo(n)) pop(n, true, "Horn!");
    }
    if (c.tsWingAtk && Math.abs(s.slot - n.slot) === 1) grow(n, c.tsWingAtk);
  };
  const allyDeathFx = (s, d) => {
    const c = cd(s);
    if (c.tsBell && isCiv(d)) {
      const n = c.tsBell + (c.tsBellHeld ? Math.min(3, held(s)) : 0);
      B.enemy -= n;
      log(cd(s).name + " rings: " + n + " damage to the enemy commander.");
      pop(null, false, "Bell −" + n);
    }
    if (c.tsLevyBanner && isCiv(d) && B.allies.length < 6) {
      const k = "tsLevyBannerUses";
      if ((s[k + "Turn"] !== B.turn ? 0 : s[k] || 0) < c.tsLevyBanner) {
        s[k] = (s[k + "Turn"] === B.turn ? s[k] || 0 : 0) + 1;
        s[k + "Turn"] = B.turn;
        const slot = d.slot;
        if (!B.allies.some((u) => u.hp > 0 && u.slot === slot)) {
          tsRequestedSlot = slot;
          try { summon("recruit"); } finally { tsRequestedSlot = null; }
          log("A new Recruit takes the fallen field.");
        }
      }
    }
  };
  const chipFx = (u) => {
    const bits = [];
    if (held(u) >= 1) bits.push("Held " + held(u));
    const c = cd(u);
    if (c.tsMob) bits.push("+" + civs().filter((x) => x !== u).length + " Mob");
    return bits.join(" · ") || null;
  };
  const ALL_IDS = [...new Set([...Object.keys(PATHS), "guard", "archer", "rider", "ts_cap_1", "scout", "bannerknight", "ts_cap_7"])];
  const hookSet = { deploy: deployFx, allyDeploy: allyDeployFx, allyDeath: allyDeathFx, atk: atkFx, aura: auraFx, chip: chipFx };
  for (const id of ALL_IDS) {
    fx(id, null, hookSet);
    for (const p of Object.keys(PATHS[id] || {})) fx(id, p, hookSet);
  }
  // every other unit (recruits from other cards, elites in a Wings deck) still tracks held fields
  const priorSummon = summon;
  summon = function (id) {
    const shotsBefore = B ? B.archerShots || 0 : 0;
    const before = B ? new Set(B.allies) : null;
    const r = priorSummon.apply(this, arguments);
    if (B && before) {
      const u = B.allies.find((x) => !before.has(x)) || (redeployingUnit && B.allies.includes(redeployingUnit) ? redeployingUnit : null);
      if (u) {
        if (u.tsHeldSlot === undefined) { u.tsHeldSlot = u.slot; u.tsHeld = 0; }
        // the reworked Archer family shoots on every Deploy, also a repeated one
        // (and so does any other unit that aims a shot when it arrives, like the Watch Crossbowman: 1 damage, 06)
        if ((cd(u).tsShot || cd(u).entry === "archerShot") && liveFoes().length && (B.archerShots || 0) === shotsBefore) {
          B.archerDeployQueue ??= [];
          B.archerDeployQueue.push(K(u));
          B.archerShots = (B.archerShots || 0) + 1;
        }
      }
    }
    return r;
  };
  window.summon = summon;

  // the Archer's shot: its damage grows with Combined Arms
  const priorTarget = enemyTarget;
  window.enemyTarget = enemyTarget = function (i) {
    const head = B?.archerShots > 0 ? B.archerDeployQueue?.[0] : null;
    const kind = head && C[head]?.tsShot;
    if (kind && liveFoes().length) {
      const enemy = B.foes[i];
      if (!enemy || enemy.hp <= 0) return toast("Choose an enemy unit for " + C[head].name + ".");
      B.archerShots--;
      B.archerDeployQueue.shift();
      let n = Math.max(1, roles());
      if (kind === "roles2" && enemy.hp < enemy.max) n *= 2;
      tsDamageUnit(enemy, n);
      log(C[head].name + " shoots " + (C[enemy.id]?.name || "an enemy") + " for " + n + ".");
      cleanup();
      if (!liveFoes().length) { B.archerShots = 0; B.archerDeployQueue = []; }
      if (!checkEnd()) renderBattle();
      return;
    }
    // Lancer of the Wings: +2 against the commander
    const a = B && !targeting && attack !== null && i < 0 ? B.allies[attack] : null;
    const bonus = a ? cd(a).tsVsCommander || 0 : 0;
    const before = B?.enemy;
    const r = priorTarget.apply(this, arguments);
    if (bonus && B && B.enemy < before) { B.enemy -= bonus; if (!checkEnd()) renderBattle(); }
    return r;
  };

  // held fields: counted at the start of each of your turns, before any turn effect
  const priorNew = newTurn;
  newTurn = function () {
    if (B) for (const u of live()) {
      if (u.tsHeldSlot === u.slot) u.tsHeld = held(u) + 1;
      else { u.tsHeldSlot = u.slot; u.tsHeld = 0; }
    }
    return priorNew.apply(this, arguments);
  };
  window.newTurn = newTurn;

  /* ════════ 5. upgrade paths, pools, starter decks, art ════════ */
  const OLD = {};
  for (const id of Object.keys(PATHS)) {
    OLD[id] = cardUpgradePaths[id] || {};
    cardUpgradePaths[id] = {};
    for (const [key, p] of Object.entries(PATHS[id])) {
      const { keep, lore, ...rest } = p;
      const oldArt = keep ? OLD[id][keep]?.art : null;
      cardUpgradePaths[id][key] = { ...rest, art: ART_NEW["trained:" + id + ":" + key] || oldArt || CARD_ART[id], lore: lore || OLD[id][keep || key]?.lore || CARD_LORE[id] || "" };
      // trained cards are built on first use; drop any built from the old paths
      try { delete C["trained:" + id + ":" + key]; } catch (e) {}
    }
    for (const k of Object.keys(OLD[id])) if (!PATHS[id][k]) try { delete C["trained:" + id + ":" + k]; } catch (e) {}
  }
  // the codex and the inn show upgrade cards that were built at load time: build the new ones now
  for (const id of Object.keys(PATHS)) for (const key of Object.keys(PATHS[id])) try { registerTrainedCard(id, key); } catch (e) { console.warn("ts-wings-rework path", id, key, e); }
  window.tsWingsPaths = PATHS;
  const NEW = ["quartermaster", "field_orders", "hornblower", "combined_assault", "field_marshal", "field_kitchen", "alarm_bell", "pitchfork_mob", "strength_numbers", "levy_banner", "hold_position", "line_veteran", "spear_wall", "unbroken_line"];
  const PLACEHOLDER = { quartermaster: "ts_cap_4", field_orders: "orders", hornblower: "standard", combined_assault: "orders", field_marshal: "bannerknight", field_kitchen: "ts_cap_4", alarm_bell: "standard", pitchfork_mob: "recruit", strength_numbers: "reinforce", levy_banner: "standard", hold_position: "ts_cap_2", line_veteran: "pike", spear_wall: "pike", unbroken_line: "guard" };
  for (const id of NEW) {
    CARD_ART[id] = ART_NEW[id] || CARD_ART[PLACEHOLDER[id]] || CARD_ART.recruit;
    if (!CARD_LORE[id]) CARD_LORE[id] = "";
  }
  try {
    const keep = REWARDS[0].filter((id) => !NEW.includes(id));
    REWARDS[0].length = 0;
    REWARDS[0].push(...keep, ...NEW);
    const deck = STARTER_DECKS[0];
    deck[0].splice(0, deck[0].length, "recruit", "guard", "guard", "archer", "archer", "rider", "rider", "ts_cap_1", "quartermaster", "volley", "rally", "strike");
    deck[1].splice(0, deck[1].length, "recruit", "recruit", "recruit", "recruit", "guard", "ts_cap_3", "ts_cap_4", "field_kitchen", "reinforce", "reinforce", "rally", "strike");
    deck[2].splice(0, deck[2].length, "guard", "pike", "pike", "line_veteran", "archer", "rider", "ts_cap_7", "hold_position", "rally", "rally", "strike", "strike");
  } catch (e) {
    console.warn("ts-wings-rework pools", e);
  }
  // glossary
  Object.assign(window.tsEliteKeywords || {}, {
    "Combined Arms": "Active while you control that many different roles: Civilian, Infantry, Archer, Cavalry, Support.",
    Hold: "Active once this unit has stayed in its field for that many of your turns. Moving it starts the count again.",
    Held: "How many of your turns this unit has stayed in its field.",
  });
})();
/* ── end ts-wings-rework ── */
