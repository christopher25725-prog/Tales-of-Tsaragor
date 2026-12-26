/* Tales of Tsaragor — js/game/62-forsaken-rework.js
   ════════════════════════════════════════════════════════════════════
   ts-forsaken-rework — the Forsaken rebuilt around three styles, one per captain.
   Company identity: few, hard, equipped.
     · Iron Wall (the Veteran): Armor as a trap, not a second health bar.
         Spiked: when an enemy attacks it, the attacker takes damage equal to its Armor.
         Shatter: when its Armor breaks, it deals that much damage to the enemy across from it.
     · Lone Blades (the Exile): spread out and hunt.
         Alone: no ally stands next to it (replaces both "only unit" and "no neighbour").
         Trophy: when an ally kills an enemy unit while Alone it takes a Trophy, +1 Attack for
         the battle (2 for a unit with 10 or more Health). Some cards spend Trophies.
     · Undying (the Undying): wounds make it stronger.
         Scarred: each time it takes damage and survives, it gains +1 Attack for the battle.
   Equipment is the company thread: each style has its own pieces.
   Same rules as the Wings (60) and Plague (61) reworks: no blank cards; both upgrade paths
   keep the base card's keywords and lean into a style. Built on 07's rw ops (rw.isolated,
   rw.wounded, rw.perArmor, rw.killReady) and 11's fx hooks, Rise (tsRise) and Retain. */
(function () {
  if (typeof C === "undefined" || !window.tsKw || typeof cardUpgradePaths === "undefined") return;
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const log = (t) => typeof addLog === "function" && addLog(t);
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const pop = window.tsKw.pop || (() => {});
  const nm = (u) => cd(u).name || "Your unit";
  const isForsaken = () => !!(R && (R.company === 2 || R.tsBanner?.co === 2)); // or a hired Forsaken banner (100)
  const grow = (u, a = 0, h = 0) => { if (u) { u.atk += a; u.hp += h; u.max += h; } };
  const temp = (u, n) => { if (u && n) { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; } };
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const heal = (u, n) => { if (!u) return 0; const b = u.hp; u.hp = Math.min(u.max, u.hp + n); return u.hp - b; };
  const alone = (u) => !!u && !live().some((x) => x !== u && Math.abs((x.slot ?? -9) - (u.slot ?? 9)) === 1);
  window.tsAlone = alone;
  const across = (u) => liveFoes().filter((f) => f.slot === u?.slot)[0] || liveFoes().sort((a, b) => Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot))[0];

  /* ════════ 1. keywords on units ════════ */
  const spiked = (u) => !!(u?.tsSpiked || cd(u).tsSpiked);
  const shatters = (u) => !!(u?.tsShatter || cd(u).tsShatter);
  const scarred = (u) => !!(u?.tsScarred || cd(u).tsScarred);
  const trophies = (u) => Number(u?.tsTrophy) || 0;
  const allTrophies = () => live().reduce((n, u) => n + trophies(u), 0);
  window.tsTrophies = trophies;

  function addTrophy(u, n) {
    if (!u || !(n > 0)) return;
    u.tsTrophy = trophies(u) + n;
    const c = cd(u);
    if (c.tsTrophyHp) grow(u, 0, n);
    if (c.tsTrophyArmor) armor(u, c.tsTrophyArmor);
    if (u.tsBelt) u.hp = u.max;
    for (const x of live()) if (cd(x).tsNameless) grow(x, 0, n);
    pop(u, true, "Trophy +" + n);
    log(nm(u) + " takes " + (n === 1 ? "a Trophy" : n + " Trophies") + " (" + trophies(u) + ").");
    if (c.tsTrophyReady && u.hp > 0) { u.rwReadyPending = true; log(nm(u) + " is ready to strike again."); }
  }
  window.tsAddTrophy = addTrophy;
  const trophyFor = (f) => ((f?.max || 0) >= 10 ? 2 : 1);

  const X = (window.TS_RW_CUSTOM ??= {});
  /* ════════ 2. custom effects ════════ */
  // every piece of equipment ends with fEquip, so the Armourers see it
  X.fEquip = (ctx, a = {}) => {
    const t = ctx.target;
    if (!t) return;
    if (a.spiked) t.tsSpiked = true;
    if (a.spikeMult) t.tsSpikeMult = Math.max(t.tsSpikeMult || 1, a.spikeMult);
    if (a.shatter) t.tsShatter = true;
    if (a.shatterAll) t.tsShatterAll = true;
    if (a.rebuild) t.tsRebuild = a.rebuild;
    if (a.scarred) t.tsScarred = true;
    if (a.rise) t.tsWrapped = true;
    if (a.belt) t.tsBelt = true;
    for (const s of live()) {
      const c = cd(s);
      if (c.tsArmourer) live().forEach((x) => armor(x, c.tsArmourer));
      if (c.tsSpikesmith) t.tsSpiked = true;
    }
  };
  X.fGive = (ctx, a = {}) => X.fEquip(ctx, a); // the same flags on a tactic that isn't equipment
  X.fReckoning = (ctx, a) => {
    const n = Math.min(a.max || 20, live().reduce((s, u) => s + (u.armor || 0), 0));
    B.enemy -= n;
    log("Iron Reckoning: the wall strikes the enemy commander for " + n + ".");
  };
  X.fThorns = () => {
    let n = 0;
    for (const u of live()) {
      const f = liveFoes().find((x) => x.slot === u.slot);
      if (f && u.armor) { tsDamageUnit(f, u.armor); n++; }
    }
    log("Reckoning of Thorns strikes " + n + " enemy unit" + (n === 1 ? "" : "s") + ".");
  };
  X.fStep = (ctx, a = {}) => {
    const t = ctx.target;
    if (!t) return;
    const taken = new Set(B.allies.filter((x) => x !== t && x.hp > 0).map((x) => x.slot));
    const free = [0, 1, 2, 3, 4, 5].filter((s) => !taken.has(s));
    const lonely = free.filter((s) => !taken.has(s - 1) && !taken.has(s + 1));
    const pool = lonely.length ? lonely : free;
    const to = pool.sort((x, y) => Math.abs(x - t.slot) - Math.abs(y - t.slot))[0];
    if (to !== undefined && to !== t.slot) { t.slot = to; log(nm(t) + " moves to field " + (to + 1) + "."); }
    if (a.armor) armor(t, a.armor);
    if (alone(t)) {
      temp(t, a.atk || 2);
      if (a.draw) draw(a.draw);
      pop(t, true, "Alone");
    }
  };
  X.fHang = (ctx, a = {}) => {
    const t = ctx.target;
    const n = trophies(t);
    if (!t || !n) return log("No Trophies to hang.");
    t.tsTrophy = 0;
    if (a.weaken) liveFoes().forEach((f) => (f.atk = Math.max(1, f.atk - n)));
    else { B.enemy -= n * (a.per || 3); log("The Trophies are hung: " + n * (a.per || 3) + " damage to the enemy commander."); }
  };
  X.fDuel = (ctx, a = {}) => {
    const best = live().sort((x, y) => effectiveAttack(y) - effectiveAttack(x))[0];
    const t = ctx.target;
    if (!best || !t) return;
    const n = effectiveAttack(best) * (a.mult || 2) + (ctx.bonus || 0);
    if (t === "commander") { B.enemy -= n; if (a.draw) draw(a.draw); return; }
    const before = t.hp;
    tsDamageUnit(t, n);
    if (a.armor) armor(best, Math.min(10, Math.floor(n / 2)));
    if (a.trophy && before > 0 && t.hp <= 0) addTrophy(best, trophyFor(t));
    if (a.draw) draw(a.draw);
  };
  X.fWrath = (ctx, a = {}) => {
    const t = ctx.target;
    const miss = live().map((u) => [u, u.max - u.hp]).sort((x, y) => y[1] - x[1]);
    let n = a.all ? Math.min(a.max || 15, miss.reduce((s, m) => s + m[1], 0)) : miss[0]?.[1] || 0;
    n += ctx.bonus || 0;
    if (t === "commander") B.enemy -= n;
    else if (t) tsDamageUnit(t, n);
    if (a.armor && miss[0]) armor(miss[0][0], Math.min(a.armor, miss[0][1]));
    log("Pain into wrath: " + n + " damage.");
  };
  X.fStitch = (ctx, a = {}) => {
    for (const u of live()) {
      if (u.hp >= u.max) continue;
      heal(u, a.heal || 2);
      grow(u, 1);
      if (a.scarred) u.tsScarred = true;
    }
  };
  X.fUnkillable = (ctx, a = {}) => {
    const s = ctx.self;
    const n = Math.min(a.max || 10, (s?.max || 0) - (s?.hp || 0));
    if (n > 0) { B.enemy -= n; log(nm(s) + " strikes the enemy commander for " + n + "."); }
    if (a.heal) live().forEach((u) => heal(u, a.heal));
  };
  X.fScarAll = (ctx, a = {}) => live().filter((u) => u !== ctx.self && (!a.wounded || u.hp < u.max)).forEach((u) => { u.tsScarred = true; if (a.atk) grow(u, a.atk); });
  X.fRiseAll = () => live().forEach((u) => (u.tsWrapped = true));
  X.fTendScars = (ctx) => { const n = heal(ctx.target, 999); grow(ctx.target, Math.floor(n / 2)); };
  X.fSecondWind = (ctx) => { heal(ctx.target, 999); grow(ctx.target, 1); if (ctx.target) ctx.target.ready = true; };
  X.fResolveLone = (ctx) => { const t = ctx.target; if (!t) return; grow(t, alone(t) ? 3 : 1, 2); t.ready = true; };
  X.fShieldDuel = (ctx) => { const t = ctx.target; if (!t) return; armor(t, 4); t.tsSpiked = true; if (alone(t)) t.ready = true; };
  X.fVetArmor = (ctx, n) => live().filter((u) => cd(u).role === "veteran").forEach((u) => armor(u, n));
  X.fHealArmorAll = (ctx, a) => live().forEach((u) => { heal(u, a.heal); armor(u, a.armor); });
  X.fHealGrowAll = (ctx, a) => live().forEach((u) => { if (heal(u, a.heal) > 0) grow(u, 1); });
  X.fArmorAll = (ctx, n) => live().filter((u) => u !== ctx.self).forEach((u) => armor(u, n));

  /* ════════ 3. the cards ════════ */
  const NUL = { entry: null, tsAbility: null, death: undefined, deployDraw: undefined, rw: null, tsLS: 0, tsToll: 0, tsRise: null };
  const unitBase = (id, o) => {
    if (!C[id]) troop(id, o.name, o.cost, o.atk, o.hp, o.img || "vow", "veteran", { company: 2 });
    Object.assign(C[id], NUL, { guard: false }, o, { type: "unit", company: 2 });
  };
  const spellBase = (id, o) => {
    if (!C[id]) spell(id, o.name, o.cost, o.text, "rwSpell", o.img || "vow", { company: 2 });
    Object.assign(C[id], NUL, o, { type: "ritual", effect: "rwSpell", company: 2 });
    if (!C[id].target) C[id].target = "none";
  };
  const RAR = (r) => ({ rarity: r, rare: r === "rare", uncommon: r === "uncommon" });
  const SP = (o) => ({ effect: "rwSpell", target: "none", ...o });
  const PATHS = {};
  const P = (id, key, o) => ((PATHS[id] ??= {})[key] = { ...NUL, ...o });
  const EQ = (a, ...ops) => ({ ops: [...ops, ["custom", "fEquip", a]] });
  // the new pictures (ChatGPT): base cards by id, upgrade paths by "trained:id:path"
  const ART_NEW = {
    "spiked_pavise": "assets/31920418d92c.webp",
    "trained:spiked_pavise:tower": "assets/26fb93e1a645.webp",
    "trained:spiked_pavise:bloodied": "assets/4a997760730f.webp",
    "forsaken_armourer": "assets/cf5268d26892.webp",
    "trained:forsaken_armourer:master": "assets/bb5b591f5727.webp",
    "trained:forsaken_armourer:spikesmith": "assets/6507ea8ecae8.webp",
    "iron_bastion": "assets/68475c20c223.webp",
    "trained:iron_bastion:citadel": "assets/ef4cc08ced17.webp",
    "trained:iron_bastion:breaking": "assets/77e58d23d75d.webp",
    "shatterplate": "assets/73a7d28b0d19.webp",
    "trained:shatterplate:thunder": "assets/d42fd74821d7.webp",
    "trained:shatterplate:rebuilt": "assets/9c301b1828f4.webp",
    "iron_reckoning": "assets/cc2b50a2bf32.webp",
    "trained:iron_reckoning:avalanche": "assets/53f277cc3c92.webp",
    "trained:iron_reckoning:thorns": "assets/d7fdd1233a57.webp",
    "step_aside": "assets/db9d84cd9b13.webp",
    "trained:step_aside:open": "assets/d329a10c1f29.webp",
    "trained:step_aside:side": "assets/072b2bae6222.webp",
    "trophy_belt": "assets/fac70a42ae4c.webp",
    "trained:trophy_belt:bandolier": "assets/fa28d954c1ff.webp",
    "trained:trophy_belt:grisly": "assets/33eb31853e4b.webp",
    "headtaker": "assets/45addae234e9.webp",
    "trained:headtaker:headsman": "assets/c1e4d1594c0c.webp",
    "trained:headtaker:scarred": "assets/e32016f519d0.webp",
    "hang_trophies": "assets/e8f15706650f.webp",
    "trained:hang_trophies:wall": "assets/930021cbc2b7.webp",
    "trained:hang_trophies:show": "assets/cc65c3f7d82e.webp",
    "nameless_champion": "assets/730faf584033.webp",
    "trained:nameless_champion:banner": "assets/e9fc275405de.webp",
    "trained:nameless_champion:revenant": "assets/d6679f784e5f.webp",
    "scarred_recruit": "assets/c8ae45ef1ea5.webp",
    "trained:scarred_recruit:hardened": "assets/df635a707dc9.webp",
    "trained:scarred_recruit:bloodied": "assets/509ab66256a8.webp",
    "pain_wrath": "assets/163e37b1cc17.webp",
    "trained:pain_wrath:fury": "assets/5253d18e9333.webp",
    "trained:pain_wrath:iron": "assets/a3358a15e740.webp",
    "stitcher": "assets/af1c2e04d3b3.webp",
    "trained:stitcher:master": "assets/6edd31efc01e.webp",
    "trained:stitcher:scars": "assets/9bc3da245f34.webp",
    "grave_wrappings": "assets/152baf8ff729.webp",
    "trained:grave_wrappings:shroud": "assets/58da44febdfc.webp",
    "trained:grave_wrappings:iron": "assets/e7eefd8d9bb8.webp",
    "the_unkillable": "assets/6748bef4279c.webp",
    "trained:the_unkillable:unbroken": "assets/ee9d21ff36fb.webp",
    "trained:the_unkillable:king": "assets/b7987d9f4db9.webp",
    "trained:blade:masterwork": "assets/712d0e2838de.webp",
  };

  // ── Iron Wall ──
  unitBase("veteran", { name: "Forsaken Veteran", cost: 2, atk: 3, hp: 4, ...RAR("common"), text: "Deploy: gain 2 Armor.", rw: { deploy: [["armorSelf", 2]] } });
  P("veteran", "grizzled", { name: "Grizzled Veteran", cost: 2, atk: 3, hp: 5, tsSpiked: true, text: "Spiked. Deploy: gain 2 Armor. At the start of your turn, gain 1 Armor.", rw: { deploy: [["armorSelf", 2]], turn: [["armorSelf", 1]] }, keep: "grizzled" });
  P("veteran", "scarred", { name: "Scarred Veteran", cost: 2, atk: 3, hp: 5, tsScarred: true, text: "Scarred. Deploy: gain 2 Armor.", rw: { deploy: [["armorSelf", 2]] }, keep: "scarred" });

  unitBase("sentinel", { name: "Forsaken Sentinel", cost: 3, atk: 2, hp: 8, guard: true, tsSpiked: true, ...RAR("common"), text: "Guard. Spiked." });
  P("sentinel", "unmoving", { name: "Unmoving Sentinel", cost: 3, atk: 2, hp: 9, guard: true, tsSpiked: true, tsBastion: 1, text: "Guard. Spiked. Whenever it is attacked, it gains 1 Armor.", keep: "unmoving" });
  P("sentinel", "watchful", { name: "Watchful Sentinel", cost: 3, atk: 2, hp: 8, guard: true, tsSpiked: true, text: "Guard. Spiked. At the start of your turn, allies next to it gain 1 Armor.", rw: { turn: [["armorAdj", 1]] }, keep: "watchful" });

  unitBase("warder", { name: "Oathscarred Warder", cost: 2, atk: 2, hp: 6, guard: true, tsSpiked: true, ...RAR("common"), text: "Guard. Spiked. Deploy: gain 2 Armor.", rw: { deploy: [["armorSelf", 2]] } });
  P("warder", "shieldwarden", { name: "Shieldwarden", cost: 2, atk: 2, hp: 6, guard: true, tsSpiked: true, text: "Guard. Spiked. Deploy: gain 2 Armor and give allies next to it 2 Armor.", rw: { deploy: [["armorSelf", 2], ["armorAdj", 2]] }, keep: "shieldwarden" });
  P("warder", "ironwarder", { name: "Shatterwarden", cost: 2, atk: 2, hp: 6, guard: true, tsSpiked: true, tsShatter: true, text: "Guard. Spiked. Shatter. Deploy: gain 3 Armor.", rw: { deploy: [["armorSelf", 3]] }, keep: "ironwarder" });

  unitBase("champion", { name: "Last of the Old Guard", cost: 5, atk: 5, hp: 9, guard: true, ...RAR("rare"), text: "Guard. Deploy: gain 5 Armor.", rw: { deploy: [["armorSelf", 5]] } });
  P("champion", "captain", { name: "Captain of the Old Guard", cost: 5, atk: 5, hp: 9, guard: true, tsSpiked: true, text: "Guard. Spiked. Deploy: gain 5 Armor and give every other ally 2 Armor.", rw: { deploy: [["armorSelf", 5], ["custom", "fArmorAll", 2]] }, keep: "captain" });
  P("champion", "breaker", { name: "Old Guard Breaker", cost: 5, atk: 5, hp: 9, guard: true, tsShatter: true, text: "Guard. Shatter. Deploy: gain 8 Armor.", rw: { deploy: [["armorSelf", 8]] }, keep: "last" });

  unitBase("ts_cap_18", { name: "Ironbound Oathkeeper", cost: 4, atk: 3, hp: 6, tsSpiked: true, ...RAR("rare"), text: "Spiked. Deploy: gain 4 Armor. Has +1 Attack for every 2 Armor it has.", rw: { deploy: [["armorSelf", 4]], perArmor: 2 } });
  P("ts_cap_18", "champion", { name: "Ironbound Champion", cost: 4, atk: 3, hp: 7, tsSpiked: true, text: "Spiked. Deploy: gain 7 Armor. Has +1 Attack for every 2 Armor it has.", rw: { deploy: [["armorSelf", 7]], perArmor: 2 }, keep: "champion" });
  P("ts_cap_18", "gate", { name: "Oathkeeper of the Gate", cost: 4, atk: 3, hp: 6, guard: true, tsSpiked: true, tsShatter: true, text: "Guard. Spiked. Shatter. Deploy: gain 4 Armor. Has +1 Attack for every 2 Armor it has.", rw: { deploy: [["armorSelf", 4]], perArmor: 2 }, keep: "gate" });

  unitBase("ts_cap_19", { name: "Wall of the Lost", cost: 2, atk: 1, hp: 5, guard: true, tsSpiked: true, ...RAR("common"), text: "Guard. Spiked. Deploy: gain 3 Armor.", rw: { deploy: [["armorSelf", 3]] } });
  P("ts_cap_19", "fallen", { name: "Wall of the Fallen", cost: 2, atk: 1, hp: 6, guard: true, tsSpiked: true, text: "Guard. Spiked. Deploy: gain 3 Armor and give allies next to it 2 Armor.", rw: { deploy: [["armorSelf", 3], ["armorAdj", 2]] }, keep: "fallen" });
  P("ts_cap_19", "ironclad", { name: "Shattering Wall", cost: 2, atk: 1, hp: 5, guard: true, tsSpiked: true, tsShatter: true, text: "Guard. Spiked. Shatter. Deploy: gain 4 Armor.", rw: { deploy: [["armorSelf", 4]] }, keep: "ironclad" });

  spellBase("ts_cap_20", { name: "Oath of Iron", cost: 2, target: "ally", ...RAR("uncommon"), text: "Give an ally 3 Armor and Spiked, then +1 Attack for every 2 Armor it carries.", rw: EQ({ spiked: true }, ["armorTarget", 3], ["atkPerArmorTarget", 2]) });
  P("ts_cap_20", "steel", SP({ name: "Oath of Steel", cost: 2, target: "ally", text: "Give an ally 5 Armor and Spiked, then +1 Attack for every 2 Armor it carries.", rw: EQ({ spiked: true }, ["armorTarget", 5], ["atkPerArmorTarget", 2]), keep: "steel" }));
  P("ts_cap_20", "thorns", SP({ name: "Oath of Thorns", cost: 2, target: "ally", text: "Give an ally 3 Armor and Spiked. Its Spikes deal double damage.", rw: EQ({ spiked: true, spikeMult: 2 }, ["armorTarget", 3]), keep: "quick" }));

  spellBase("plate", { name: "Fitted Armour", cost: 1, target: "ally", ...RAR("common"), text: "Equipment. Give an ally +4 Health and 2 Armor.", rw: EQ({}, ["growTarget", 0, 4], ["armorTarget", 2]) });
  P("plate", "heavy", SP({ name: "Spiked Plate", cost: 1, target: "ally", text: "Equipment. Give an ally +4 Health, 2 Armor and Spiked.", rw: EQ({ spiked: true }, ["growTarget", 0, 4], ["armorTarget", 2]), keep: "heavy" }));
  P("plate", "repairs", SP({ name: "Scarred Plate", cost: 1, target: "ally", text: "Equipment. Give an ally +4 Health, 2 Armor and Scarred.", rw: EQ({ scarred: true }, ["growTarget", 0, 4], ["armorTarget", 2]), keep: "repairs" }));

  spellBase("bastion", { name: "Armour of the Forsaken", cost: 2, target: "ally", retain: true, ...RAR("rare"), text: "Retain. Equipment. Give an ally +2 Attack, +4 Health and Guard.", rw: EQ({}, ["growTarget", 2, 4], ["guardTarget"]) });
  P("bastion", "bulwark", SP({ name: "Bulwark of the Forsaken", cost: 2, target: "ally", retain: true, text: "Retain. Equipment. Give an ally +2 Attack, +4 Health, Guard, 3 Armor and Spiked.", rw: EQ({ spiked: true }, ["growTarget", 2, 4], ["guardTarget"], ["armorTarget", 3]), keep: "bulwark" }));
  P("bastion", "light", SP({ name: "Armour of the Dead", cost: 2, target: "ally", retain: true, text: "Retain. Equipment. Give an ally +2 Attack, +4 Health, Guard and Rise.", rw: EQ({ rise: true }, ["growTarget", 2, 4], ["guardTarget"]), keep: "light" }));

  spellBase("findveteran", { name: "Call an Old Friend", cost: 1, ...RAR("common"), text: "Draw a Veteran from your draw or discard pile. Then draw a card.", rw: { ops: [["tutor", "veteran", 1], ["draw", 1]] } });
  P("findveteran", "friends", SP({ name: "Old Friends", cost: 1, text: "Draw two Veterans from your draw or discard pile.", rw: { ops: [["tutor", "veteran", 2]] }, keep: "friends" }));
  P("findveteran", "familiar", SP({ name: "Old Comrades", cost: 1, text: "Draw a Veteran from your draw or discard pile. Every Veteran on the field gains 2 Armor.", rw: { ops: [["tutor", "veteran", 1], ["custom", "fVetArmor", 2]] }, keep: "familiar" }));

  spellBase("spiked_pavise", { name: "Spiked Pavise", cost: 1, target: "ally", ...RAR("common"), text: "Equipment. Give an ally 3 Armor and Spiked.", rw: EQ({ spiked: true }, ["armorTarget", 3]) });
  P("spiked_pavise", "tower", SP({ name: "Tower Pavise", cost: 1, target: "ally", text: "Equipment. Give an ally 5 Armor and Spiked.", rw: EQ({ spiked: true }, ["armorTarget", 5]) }));
  P("spiked_pavise", "bloodied", SP({ name: "Bloodied Pavise", cost: 1, target: "ally", text: "Equipment. Give an ally 3 Armor, Spiked and Scarred.", rw: EQ({ spiked: true, scarred: true }, ["armorTarget", 3]) }));

  unitBase("forsaken_armourer", { name: "Forsaken Armourer", cost: 2, atk: 2, hp: 4, role: "veteran", tsArmourer: 1, ...RAR("common"), text: "Whenever you play Equipment, every ally gains 1 Armor." });
  P("forsaken_armourer", "master", { name: "Master Armourer", cost: 2, atk: 2, hp: 5, tsArmourer: 2, text: "Whenever you play Equipment, every ally gains 2 Armor." });
  P("forsaken_armourer", "spikesmith", { name: "Spikesmith", cost: 2, atk: 2, hp: 4, tsArmourer: 1, tsSpikesmith: true, text: "Whenever you play Equipment, every ally gains 1 Armor and the equipped ally gains Spiked." });

  unitBase("iron_bastion", { name: "Iron Bastion", cost: 4, atk: 2, hp: 8, role: "veteran", guard: true, tsSpiked: true, tsBastion: 2, ...RAR("uncommon"), text: "Guard. Spiked. Whenever it is attacked, it gains 2 Armor." });
  P("iron_bastion", "citadel", { name: "Iron Citadel", cost: 4, atk: 2, hp: 10, guard: true, tsSpiked: true, tsBastion: 3, text: "Guard. Spiked. Whenever it is attacked, it gains 3 Armor." });
  P("iron_bastion", "breaking", { name: "Breaking Bastion", cost: 4, atk: 2, hp: 8, guard: true, tsSpiked: true, tsShatter: true, tsBastion: 2, text: "Guard. Spiked. Shatter. Whenever it is attacked, it gains 2 Armor." });

  spellBase("shatterplate", { name: "Shatterplate", cost: 2, target: "ally", ...RAR("uncommon"), text: "Equipment. Give an ally 5 Armor and Shatter.", rw: EQ({ shatter: true }, ["armorTarget", 5]) });
  P("shatterplate", "thunder", SP({ name: "Thundering Plate", cost: 2, target: "ally", text: "Equipment. Give an ally 5 Armor and Shatter. Its Shatter hits every enemy unit.", rw: EQ({ shatter: true, shatterAll: true }, ["armorTarget", 5]) }));
  P("shatterplate", "rebuilt", SP({ name: "Reforged Plate", cost: 2, target: "ally", text: "Equipment. Give an ally 5 Armor and Shatter. When it shatters, it regains 3 Armor.", rw: EQ({ shatter: true, rebuild: 3 }, ["armorTarget", 5]) }));

  spellBase("iron_reckoning", { name: "Iron Reckoning", cost: 3, ...RAR("rare"), text: "Deal damage to the enemy commander equal to the total Armor of your units (up to 20).", rw: { ops: [["custom", "fReckoning", { max: 20 }]] } });
  P("iron_reckoning", "avalanche", SP({ name: "Iron Avalanche", cost: 4, text: "Deal damage to the enemy commander equal to the total Armor of your units (up to 30).", rw: { ops: [["custom", "fReckoning", { max: 30 }]] } }));
  P("iron_reckoning", "thorns", SP({ name: "Reckoning of Thorns", cost: 3, text: "Each enemy unit takes damage equal to the Armor of your ally across from it.", rw: { ops: [["custom", "fThorns"]] } }));

  // ── Lone Blades ──
  unitBase("duelist", { name: "Exiled Duelist", cost: 3, atk: 5, hp: 3, tsAloneTwice: true, ...RAR("common"), text: "Alone: attacks twice." });
  P("duelist", "champion", { name: "Exiled Champion", cost: 3, atk: 5, hp: 4, tsAloneTwice: true, tsTrophyHp: true, text: "Alone: attacks twice. Each Trophy also gives it +1 Health.", keep: "champion" });
  P("duelist", "swift", { name: "Swift Duelist", cost: 3, atk: 5, hp: 3, entry: "ready", tsAloneTwice: true, text: "Charge. Alone: attacks twice.", keep: "swift" });

  unitBase("ts_cap_21", { name: "Lone Duelist", cost: 3, atk: 4, hp: 4, ...RAR("uncommon"), text: "Alone: +2 Attack.", rw: { isolated: 2 } });
  P("ts_cap_21", "champion", { name: "Lone Champion", cost: 3, atk: 4, hp: 5, tsAloneTwice: true, text: "Alone: +2 Attack and attacks twice.", rw: { isolated: 2 }, keep: "champion" });
  P("ts_cap_21", "wanderer", { name: "Wandering Blade", cost: 3, atk: 4, hp: 4, entry: "ready", text: "Charge. Alone: +2 Attack.", rw: { isolated: 2 }, keep: "wanderer" });

  unitBase("ts_cap_22", { name: "Outcast Blade", cost: 2, atk: 3, hp: 3, entry: "ready", ...RAR("common"), text: "Charge. Alone: +2 Attack.", rw: { isolated: 2 } });
  P("ts_cap_22", "captain", { name: "Outcast Captain", cost: 2, atk: 3, hp: 4, entry: "ready", tsTrophyArmor: 3, text: "Charge. Alone: +2 Attack. Taking a Trophy gives it 3 Armor.", rw: { isolated: 2 }, keep: "captain" });
  P("ts_cap_22", "raider", { name: "Outcast Raider", cost: 2, atk: 3, hp: 4, entry: "ready", tsScarred: true, text: "Charge. Scarred. Alone: +2 Attack.", rw: { isolated: 2 }, keep: "raider" });

  spellBase("ts_cap_23", { name: "Single Combat", cost: 1, target: "ally", ...RAR("uncommon"), text: "Give an ally +3 Attack this turn. If it is Alone, ready it.", rw: { ops: [["tempTarget", 3], ["readyIfIsolated"]] } });
  P("ts_cap_23", "trial", SP({ name: "Trial of Blades", cost: 1, target: "ally", text: "Give an ally +3 Attack this turn and ready it, Alone or not.", rw: { ops: [["tempTarget", 3], ["readyTarget"]] }, keep: "trial" }));
  P("ts_cap_23", "vigil", SP({ name: "Shield Duel", cost: 1, target: "ally", text: "Give an ally 4 Armor and Spiked. If it is Alone, ready it.", rw: { ops: [["custom", "fShieldDuel"]] }, keep: "vigil" }));

  spellBase("duel", { name: "Challenge to Single Combat", cost: 2, target: "enemy", damaging: true, retain: true, needs: "ally", ...RAR("rare"), text: "Retain. Deal damage equal to twice your strongest ally's Attack to an enemy. If it kills a unit, that ally takes a Trophy.", rw: { ops: [["custom", "fDuel", { mult: 2, trophy: true }]] } });
  P("duel", "trial", SP({ name: "Trial by Combat", cost: 2, target: "enemy", damaging: true, retain: true, needs: "ally", text: "Retain. Deal damage equal to twice your strongest ally's Attack to an enemy. If it kills a unit, that ally takes a Trophy. Draw a card.", rw: { ops: [["custom", "fDuel", { mult: 2, trophy: true, draw: 1 }]] }, keep: "trial" }));
  P("duel", "honour", SP({ name: "Duel of Honour", cost: 2, target: "enemy", damaging: true, retain: true, needs: "ally", text: "Retain. Deal damage equal to twice your strongest ally's Attack to an enemy. That ally gains Armor equal to half the damage.", rw: { ops: [["custom", "fDuel", { mult: 2, armor: true }]] }, keep: "honour" }));

  spellBase("blade", { name: "Tempered Blade", cost: 1, target: "ally", ...RAR("common"), text: "Equipment. Give an ally +2 Attack.", rw: EQ({}, ["growTarget", 2]) });
  P("blade", "balanced", SP({ name: "Balanced Blade", cost: 1, target: "ally", text: "Equipment. Give an ally +2 Attack and 3 Armor.", rw: EQ({}, ["growTarget", 2], ["armorTarget", 3]), keep: "balanced" }));
  P("blade", "masterwork", SP({ name: "Notched Blade", cost: 1, target: "ally", text: "Equipment. Give an ally +2 Attack and Scarred.", rw: EQ({ scarred: true }, ["growTarget", 2]), keep: "masterwork" }));

  spellBase("resolve", { name: "Unbroken Resolve", cost: 1, target: "ally", ...RAR("uncommon"), text: "Give an ally +1 Attack and +2 Health. Ready it.", rw: { ops: [["growTarget", 1, 2], ["readyTarget"]] } });
  P("resolve", "unyielding", SP({ name: "Lone Resolve", cost: 1, target: "ally", text: "Give an ally +1 Attack and +2 Health (+3 Attack if it is Alone). Ready it.", rw: { ops: [["custom", "fResolveLone"]] }, keep: "unyielding" }));
  P("resolve", "second", SP({ name: "Second Wind", cost: 1, target: "ally", text: "Fully heal an ally, give it +1 Attack and ready it.", rw: { ops: [["custom", "fSecondWind"]] }, keep: "second" }));

  spellBase("step_aside", { name: "Step Aside", cost: 0, target: "ally", ...RAR("common"), text: "Move an ally to an empty field, Alone if one is free. If it is Alone there, it gains +2 Attack this turn.", rw: { ops: [["custom", "fStep", { atk: 2 }]] } });
  P("step_aside", "open", SP({ name: "Into the Open", cost: 0, target: "ally", text: "Move an ally to an empty field, Alone if one is free. If it is Alone there, it gains +2 Attack this turn and you draw a card.", rw: { ops: [["custom", "fStep", { atk: 2, draw: 1 }]] } }));
  P("step_aside", "side", SP({ name: "Shield Step", cost: 0, target: "ally", text: "Move an ally to an empty field, Alone if one is free, and give it 3 Armor. If it is Alone there, it gains +2 Attack this turn.", rw: { ops: [["custom", "fStep", { atk: 2, armor: 3 }]] } }));

  spellBase("trophy_belt", { name: "Trophy Belt", cost: 1, target: "ally", ...RAR("common"), text: "Equipment. Give an ally +1 Attack. Whenever it takes a Trophy, heal it fully.", rw: EQ({ belt: true }, ["growTarget", 1]) });
  P("trophy_belt", "bandolier", SP({ name: "Trophy Bandolier", cost: 1, target: "ally", text: "Equipment. Give an ally +2 Attack and 2 Armor. Whenever it takes a Trophy, heal it fully.", rw: EQ({ belt: true }, ["growTarget", 2], ["armorTarget", 2]) }));
  P("trophy_belt", "grisly", SP({ name: "Grisly Belt", cost: 1, target: "ally", text: "Equipment. Give an ally +1 Attack and Scarred. Whenever it takes a Trophy, heal it fully.", rw: EQ({ belt: true, scarred: true }, ["growTarget", 1]) }));

  unitBase("headtaker", { name: "Headtaker", cost: 3, atk: 4, hp: 3, role: "veteran", entry: "ready", tsTrophyReady: true, ...RAR("uncommon"), text: "Charge. Whenever it takes a Trophy, ready it." });
  P("headtaker", "headsman", { name: "Headsman", cost: 3, atk: 4, hp: 4, entry: "ready", tsTrophyReady: true, tsTrophyArmor: 2, text: "Charge. Whenever it takes a Trophy, ready it and gain 2 Armor." });
  P("headtaker", "scarred", { name: "Scarred Headtaker", cost: 3, atk: 4, hp: 4, entry: "ready", tsTrophyReady: true, tsScarred: true, text: "Charge. Scarred. Whenever it takes a Trophy, ready it." });

  spellBase("hang_trophies", { name: "Hang the Trophies", cost: 1, target: "ally", ...RAR("uncommon"), text: "Remove all Trophies from an ally. Deal 3 damage to the enemy commander for each.", rw: { ops: [["custom", "fHang", { per: 3 }]] } });
  P("hang_trophies", "wall", SP({ name: "The Trophy Wall", cost: 1, target: "ally", text: "Remove all Trophies from an ally. Deal 4 damage to the enemy commander for each.", rw: { ops: [["custom", "fHang", { per: 4 }]] } }));
  P("hang_trophies", "show", SP({ name: "Show the Trophies", cost: 1, target: "ally", text: "Remove all Trophies from an ally. Every enemy unit loses 1 Attack for each (never below 1).", rw: { ops: [["custom", "fHang", { weaken: true }]] } }));

  unitBase("nameless_champion", { name: "Nameless Champion", cost: 5, atk: 5, hp: 5, role: "veteran", tsAloneTwice: true, tsNameless: true, ...RAR("rare"), text: "Alone: attacks twice. Has +1 Attack and +1 Health for every Trophy your units hold.", rw: { deploy: [["custom", "fNamelessHp"]] } });
  X.fNamelessHp = (ctx) => grow(ctx.self, 0, allTrophies());
  P("nameless_champion", "banner", { name: "Champion Without a Banner", cost: 5, atk: 5, hp: 5, entry: "ready", tsAloneTwice: true, tsNameless: true, text: "Charge. Alone: attacks twice. Has +1 Attack and +1 Health for every Trophy your units hold.", rw: { deploy: [["custom", "fNamelessHp"]] } });
  P("nameless_champion", "revenant", { name: "Nameless Revenant", cost: 5, atk: 5, hp: 5, tsRise: "once", tsAloneTwice: true, tsNameless: true, text: "Rise. Alone: attacks twice. Has +1 Attack and +1 Health for every Trophy your units hold.", rw: { deploy: [["custom", "fNamelessHp"]] } });

  // ── Undying ──
  unitBase("ts_cap_24", { name: "Last Survivor", cost: 3, atk: 3, hp: 6, tsScarred: true, ...RAR("uncommon"), text: "Scarred. Has +2 Attack while wounded.", rw: { wounded: 2 } });
  P("ts_cap_24", "standing", { name: "Last One Standing", cost: 3, atk: 3, hp: 6, tsScarred: true, tsRise: "once", text: "Scarred. Rise. Has +3 Attack while wounded.", rw: { wounded: 3 }, keep: "standing" });
  P("ts_cap_24", "grim", { name: "Grim Survivor", cost: 3, atk: 3, hp: 6, tsScarred: true, text: "Scarred. Has +2 Attack while wounded. At the start of your turn, heal 2 and gain 1 Armor.", rw: { wounded: 2, turn: [["healSelf", 2], ["armorSelf", 1]] }, keep: "grim" });

  unitBase("avenger", { name: "Unburied Avenger", cost: 4, atk: 4, hp: 5, entry: "ready", tsRise: "once", ...RAR("rare"), text: "Charge. Rise." });
  P("avenger", "vengeful", { name: "Vengeful Dead", cost: 4, atk: 4, hp: 6, entry: "ready", tsRise: "once", tsScarred: true, text: "Charge. Rise. Scarred.", keep: "vengeful" });
  P("avenger", "graverider", { name: "Grave Rider", cost: 4, atk: 5, hp: 4, entry: "ready", tsRise: "once", text: "Charge. Rise. The first time each turn it kills an enemy unit, ready it.", rw: { killReady: true }, keep: "graverider" });

  unitBase("medic", { name: "Forsaken Surgeon", cost: 3, atk: 2, hp: 4, ...RAR("uncommon"), text: "Deploy: heal your captain for 4 and every ally for 2.", rw: { deploy: [["healCaptain", 4], ["healAllies", 2]] } });
  P("medic", "surgeon", { name: "Field Surgeon", cost: 3, atk: 2, hp: 4, text: "Deploy: heal your captain for 4 and every ally for 3. Each ally that heals gains +1 Attack.", rw: { deploy: [["healCaptain", 4], ["custom", "fHealGrowAll", { heal: 3 }]] }, keep: "surgeon" });
  P("medic", "combat", { name: "Combat Medic", cost: 3, atk: 2, hp: 4, text: "Deploy: heal your captain for 4, and every ally for 2 and give it 2 Armor.", rw: { deploy: [["healCaptain", 4], ["custom", "fHealArmorAll", { heal: 2, armor: 2 }]] }, keep: "combat" });

  spellBase("tend", { name: "Tend the Wounded", cost: 1, target: "ally", ...RAR("common"), text: "Fully heal an ally and draw a card.", rw: { ops: [["healTarget", "full"], ["draw", 1]] } });
  P("tend", "arm", SP({ name: "Tend and Arm", cost: 1, target: "ally", text: "Fully heal an ally, give it 3 Armor and draw a card.", rw: { ops: [["healTarget", "full"], ["armorTarget", 3], ["draw", 1]] }, keep: "arm" }));
  P("tend", "triage", SP({ name: "Tend the Scars", cost: 1, target: "ally", text: "Fully heal an ally. It gains +1 Attack for every 2 Health healed. Draw a card.", rw: { ops: [["custom", "fTendScars"], ["draw", 1]] }, keep: "triage" }));

  unitBase("ts_cap_25", { name: "Grave Sentinel", cost: 2, atk: 2, hp: 4, guard: true, ...RAR("common"), text: "Guard. Death: your other allies gain 2 Armor.", rw: { death: [["armorAllies", 2]] } });
  P("ts_cap_25", "warden", { name: "Grave Warden", cost: 2, atk: 2, hp: 5, guard: true, tsSpiked: true, text: "Guard. Spiked. Death: your other allies gain 3 Armor.", rw: { death: [["armorAllies", 3]] }, keep: "warden" });
  P("ts_cap_25", "herald", { name: "Grave Herald", cost: 2, atk: 2, hp: 4, guard: true, text: "Guard. Death: your other allies gain 1 Armor and Scarred.", rw: { death: [["armorAllies", 1], ["custom", "fScarAll", {}]] }, keep: "herald" });

  spellBase("ts_cap_26", { name: "Refuse the Grave", cost: 2, ...RAR("uncommon"), needs: "ally", text: "Heal each wounded ally for 3 and give it +1 Attack.", rw: { ops: [["growAllies", 1, { f: "wounded" }], ["healAllies", 3]] } });
  P("ts_cap_26", "defy", SP({ name: "Defy Death", cost: 2, needs: "ally", text: "Every ally gains Rise.", rw: { ops: [["custom", "fRiseAll"]] }, keep: "defy" }));
  P("ts_cap_26", "stubborn", SP({ name: "Stubborn Hearts", cost: 1, needs: "ally", text: "Each wounded ally gains +2 Attack and Scarred.", rw: { ops: [["custom", "fScarAll", { wounded: true, atk: 2 }]] }, keep: "stubborn" }));

  unitBase("scarred_recruit", { name: "Battle-Scarred Recruit", cost: 1, atk: 1, hp: 4, role: "veteran", tsScarred: true, ...RAR("common"), text: "Scarred." });
  P("scarred_recruit", "hardened", { name: "Hardened Recruit", cost: 1, atk: 1, hp: 4, tsScarred: true, text: "Scarred. Deploy: gain 2 Armor.", rw: { deploy: [["armorSelf", 2]] } });
  P("scarred_recruit", "bloodied", { name: "Bloodied Recruit", cost: 1, atk: 1, hp: 5, tsScarred: true, text: "Scarred. Has +2 Attack while wounded.", rw: { wounded: 2 } });

  spellBase("pain_wrath", { name: "Pain into Wrath", cost: 1, target: "enemy", damaging: true, needs: "ally", ...RAR("common"), text: "Deal damage to an enemy equal to the missing Health of your most wounded ally.", rw: { ops: [["custom", "fWrath", {}]] } });
  P("pain_wrath", "fury", SP({ name: "Fury of the Wounded", cost: 2, target: "enemy", damaging: true, needs: "ally", text: "Deal damage to an enemy equal to the missing Health of all your allies (up to 15).", rw: { ops: [["custom", "fWrath", { all: true, max: 15 }]] } }));
  P("pain_wrath", "iron", SP({ name: "Pain into Iron", cost: 1, target: "enemy", damaging: true, needs: "ally", text: "Deal damage to an enemy equal to the missing Health of your most wounded ally. That ally gains that much Armor (up to 6).", rw: { ops: [["custom", "fWrath", { armor: 6 }]] } }));

  unitBase("stitcher", { name: "Stitcher of the Fallen", cost: 3, atk: 2, hp: 5, role: "support", ...RAR("uncommon"), text: "At the start of your turn, heal each wounded ally for 2. Each one healed gains +1 Attack.", rw: { turn: [["custom", "fStitch", { heal: 2 }]] } });
  P("stitcher", "master", { name: "Master Stitcher", cost: 3, atk: 2, hp: 6, text: "At the start of your turn, heal each wounded ally for 3. Each one healed gains +1 Attack.", rw: { turn: [["custom", "fStitch", { heal: 3 }]] } });
  P("stitcher", "scars", { name: "Stitcher of Scars", cost: 3, atk: 2, hp: 5, text: "At the start of your turn, heal each wounded ally for 2. Each one healed gains +1 Attack and Scarred.", rw: { turn: [["custom", "fStitch", { heal: 2, scarred: true }]] } });

  spellBase("grave_wrappings", { name: "Grave Wrappings", cost: 2, target: "ally", ...RAR("uncommon"), text: "Equipment. Give an ally +3 Health and Rise.", rw: EQ({ rise: true }, ["growTarget", 0, 3]) });
  P("grave_wrappings", "shroud", SP({ name: "Burial Shroud", cost: 2, target: "ally", text: "Equipment. Give an ally +3 Health, Rise and Scarred.", rw: EQ({ rise: true, scarred: true }, ["growTarget", 0, 3]) }));
  P("grave_wrappings", "iron", SP({ name: "Iron Wrappings", cost: 2, target: "ally", text: "Equipment. Give an ally +3 Health, 3 Armor and Rise.", rw: EQ({ rise: true }, ["growTarget", 0, 3], ["armorTarget", 3]) }));

  unitBase("the_unkillable", { name: "The Unkillable", cost: 5, atk: 4, hp: 10, role: "veteran", tsScarred: true, tsRise: "once", ...RAR("rare"), text: "Scarred. Rise. At the start of your turn, deal damage to the enemy commander equal to its missing Health (up to 10).", rw: { turn: [["custom", "fUnkillable", {}]] } });
  P("the_unkillable", "unbroken", { name: "The Unbroken", cost: 5, atk: 4, hp: 10, tsScarred: true, tsSpiked: true, tsRise: "once", text: "Scarred. Spiked. Rise. At the start of your turn, deal damage to the enemy commander equal to its missing Health (up to 10).", rw: { turn: [["custom", "fUnkillable", {}]] } });
  P("the_unkillable", "king", { name: "The Undying King", cost: 5, atk: 4, hp: 10, tsScarred: true, tsRise: "once", text: "Scarred. Rise. At the start of your turn, deal damage to the enemy commander equal to its missing Health (up to 10) and heal every ally for 2.", rw: { turn: [["custom", "fUnkillable", { heal: 2 }]] } });

  /* ════════ 4. the rules: Spiked, Shatter, Scarred, Trophy, Alone, Rise ════════ */
  // damage to your units: Shatter and Scarred
  const priorDmg = tsDamageUnit;
  tsDamageUnit = function (u, n) {
    const mine = !!(B && u && B.allies.includes(u));
    const a0 = mine ? u.armor || 0 : 0;
    const h0 = mine ? u.hp : 0;
    const r = priorDmg.apply(this, arguments);
    if (!mine || !B) return r;
    try {
      if (shatters(u) && a0 > 0 && (u.armor || 0) === 0) {
        const hit = u.tsShatterAll ? liveFoes() : [across(u)].filter(Boolean);
        hit.forEach((f) => priorDmg(f, a0));
        pop(u, true, "Shatter " + a0);
        log("SHATTER: " + nm(u) + "'s Armor bursts for " + a0 + ".");
        if (u.tsRebuild && u.hp > 0) armor(u, u.tsRebuild);
      }
      if (scarred(u) && u.hp > 0 && u.hp < h0) {
        u.atk += 1;
        u.tsScars = (u.tsScars || 0) + 1;
        pop(u, true, "Scar +1");
      }
    } catch (e) {
      console.warn("ts-forsaken damage", e);
    }
    return r;
  };
  window.tsDamageUnit = tsDamageUnit;
  // enemies attacking your units: Spiked and the Bastions
  const priorHitAlly = hitAllyFromEnemy;
  hitAllyFromEnemy = function (attacker, target, damage) {
    const a0 = target?.armor || 0;
    const r = priorHitAlly.apply(this, arguments);
    try {
      if (B && target && attacker && attacker.hp > 0 && spiked(target) && a0 > 0) {
        const n = Math.min(6 * (target.tsSpikeMult || 1), a0 * (target.tsSpikeMult || 1)); // balance 2026-12-16: reflection capped at 6
        tsDamageUnit(attacker, n);
        log("SPIKED: " + (C[attacker.id]?.name || "The attacker") + " takes " + n + ".");
      }
      if (B && target && target.hp > 0 && cd(target).tsBastion) armor(target, cd(target).tsBastion);
    } catch (e) {
      console.warn("ts-forsaken spiked", e);
    }
    return r;
  };
  window.hitAllyFromEnemy = hitAllyFromEnemy;
  // kills while Alone take Trophies
  const priorHitFoe = hitEnemyWithDevour;
  hitEnemyWithDevour = function (attacker, enemy, amount) {
    const before = enemy?.hp;
    const wasAlone = alone(attacker);
    const r = priorHitFoe.apply(this, arguments);
    try {
      if (isForsaken() && B && before > 0 && enemy.hp <= 0 && wasAlone && B.allies.includes(attacker) && attacker.hp > 0) addTrophy(attacker, trophyFor(enemy));
    } catch (e) {
      console.warn("ts-forsaken trophy", e);
    }
    return r;
  };
  window.hitEnemyWithDevour = hitEnemyWithDevour;
  // Trophies and the Nameless Champion add Attack
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe) {
    let a = priorAtk.apply(this, arguments);
    if (!foe && B && u && B.allies.includes(u)) {
      a += trophies(u);
      if (cd(u).tsNameless) a += allTrophies();
    }
    return a;
  };
  window.effectiveAttack = effectiveAttack;
  // Alone: attacks twice (once more per turn)
  function aloneAgain(a) {
    if (!B || !a || a.hp <= 0 || a.ready || !B.allies.includes(a) || !cd(a).tsAloneTwice || !alone(a)) return;
    const k = a.uid + ":" + B.turn;
    B.tsAloneUsed ??= {};
    if (B.tsAloneUsed[k]) return;
    B.tsAloneUsed[k] = 1;
    a.ready = true;
    log("ALONE: " + nm(a) + " attacks again.");
    renderBattle();
  }
  const priorTarget = enemyTarget;
  enemyTarget = function (i) {
    const a = !targeting && attack !== null ? B?.allies?.[attack] : null;
    const was = a?.ready;
    const r = priorTarget.apply(this, arguments);
    if (a && was && !a.ready) aloneAgain(a);
    return r;
  };
  window.enemyTarget = enemyTarget;
  const priorAfter = window.tsAfterAllyAttack;
  window.tsAfterAllyAttack = function (a) {
    const r = priorAfter?.apply(this, arguments);
    aloneAgain(a);
    return r;
  };
  // Rise granted by equipment and Defy Death
  const priorClean = cleanup;
  cleanup = function () {
    if (!B) return priorClean.apply(this, arguments);
    const before = [...B.allies];
    const r = priorClean.apply(this, arguments);
    if (!B) return r;
    try {
      for (const d of before) {
        if (B.allies.includes(d) || d.hp > 0 || !d.tsWrapped || d.tsToken || cd(d).tsRise) continue;
        d.tsWrapped = false;
        (B.tsRising ??= []).push({ card: K(d), slot: d.slot, origin: d.tsOrigin || d.uid, n: (d.tsRiseN || 0) + 1 });
        log(nm(d) + " will rise again.");
      }
    } catch (e) {
      console.warn("ts-forsaken rise", e);
    }
    return r;
  };
  window.cleanup = cleanup;
  // badges
  const priorChips = window.tsKwChips;
  window.tsKwChips = function (u, mine) {
    const out = priorChips ? priorChips.apply(this, arguments) : [];
    if (!mine) return out;
    const c = cd(u);
    if (spiked(u) && !c.tsSpiked) out.push("Spiked");
    if (shatters(u) && !c.tsShatter) out.push("Shatter");
    if (scarred(u)) out.push(u.tsScars ? "Scars " + u.tsScars : c.tsScarred ? null : "Scarred");
    if (trophies(u)) out.push("Trophy " + trophies(u));
    if (u.tsWrapped && !c.tsRise) out.push("Rise");
    if (isForsaken() && alone(u) && (c.tsAloneTwice || c.rw?.isolated || R.captain === 1)) out.push("Alone");
    return out.filter(Boolean);
  };

  /* ════════ 5. upgrade paths, pools, starter decks, art ════════ */
  for (const id of Object.keys(PATHS)) {
    const old = cardUpgradePaths[id] || {};
    cardUpgradePaths[id] = {};
    for (const [key, p] of Object.entries(PATHS[id])) {
      const { keep, lore, ...rest } = p;
      const oldArt = keep ? old[keep]?.art : null;
      cardUpgradePaths[id][key] = { ...rest, art: ART_NEW["trained:" + id + ":" + key] || oldArt || CARD_ART[id], lore: lore || old[keep || key]?.lore || CARD_LORE[id] || "" };
      try { delete C["trained:" + id + ":" + key]; } catch (e) {}
    }
    for (const k of Object.keys(old)) if (!PATHS[id][k]) try { delete C["trained:" + id + ":" + k]; } catch (e) {}
  }
  for (const id of Object.keys(PATHS)) for (const key of Object.keys(PATHS[id])) try { registerTrainedCard(id, key); } catch (e) { console.warn("ts-forsaken-rework path", id, key, e); }
  window.tsForsakenPaths = PATHS;
  const NEW = ["spiked_pavise", "forsaken_armourer", "iron_bastion", "shatterplate", "iron_reckoning", "step_aside", "trophy_belt", "headtaker", "hang_trophies", "nameless_champion", "scarred_recruit", "pain_wrath", "stitcher", "grave_wrappings", "the_unkillable"];
  const PLACEHOLDER = { spiked_pavise: "plate", forsaken_armourer: "veteran", iron_bastion: "sentinel", shatterplate: "bastion", iron_reckoning: "ts_cap_20", step_aside: "ts_cap_23", trophy_belt: "blade", headtaker: "ts_cap_22", hang_trophies: "duel", nameless_champion: "ts_cap_21", scarred_recruit: "veteran", pain_wrath: "ts_cap_26", stitcher: "medic", grave_wrappings: "tend", the_unkillable: "ts_cap_24" };
  for (const id of NEW) {
    CARD_ART[id] = ART_NEW[id] || CARD_ART[PLACEHOLDER[id]] || CARD_ART.veteran;
    if (!CARD_LORE[id]) CARD_LORE[id] = "";
  }
  try {
    const keep = REWARDS[2].filter((id) => !NEW.includes(id));
    REWARDS[2].length = 0;
    REWARDS[2].push(...keep, ...NEW);
    const deck = STARTER_DECKS[2];
    deck[0].splice(0, deck[0].length, "veteran", "veteran", "sentinel", "warder", "ts_cap_19", "spiked_pavise", "plate", "blade", "duelist", "brace", "strike", "strike");
    deck[1].splice(0, deck[1].length, "duelist", "duelist", "ts_cap_22", "ts_cap_22", "veteran", "sentinel", "step_aside", "blade", "trophy_belt", "findveteran", "strike", "supplies");
    deck[2].splice(0, deck[2].length, "veteran", "veteran", "scarred_recruit", "scarred_recruit", "sentinel", "ts_cap_25", "duelist", "tend", "plate", "pain_wrath", "strike", "mend");
  } catch (e) {
    console.warn("ts-forsaken-rework pools", e);
  }
  Object.assign(window.tsEliteKeywords || {}, {
    Spiked: "When an enemy unit attacks this unit, the attacker takes damage equal to this unit's Armor.",
    Shatter: "When this unit's Armor breaks, it deals that much damage to the enemy unit across from it.",
    Alone: "Active while no ally stands in a field next to this unit.",
    Trophy: "When one of your units kills an enemy unit while Alone, it takes a Trophy: +1 Attack for the battle (2 for an enemy with 10 or more Health). Some cards spend Trophies.",
    Scarred: "Each time this unit takes damage and survives, it gains +1 Attack for the battle.",
    Equipment: "Stays on the unit until it falls or the battle ends.",
  });
})();
/* ── end ts-forsaken-rework ── */
