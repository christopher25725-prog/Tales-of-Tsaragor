/* Tales of Tsaragor — js/game/63-beast-rework.js
   ════════════════════════════════════════════════════════════════════
   ts-beast-rework — the Beastmasters rebuilt around three styles, one per captain.
   Company identity: fang and hand. Handlers make the beasts next to them better.
     · The Pack (the Packleader): many Wolves.
         Gang Up: when a Wolf attacks an enemy unit another Wolf already hit this turn, +2 damage.
         Grows Up: a Young March Wolf becomes a March Wolf after 2 of your turns.
     · Bear Tamer (the Keeper): Handlers command, bears perform.
         Commands: cheap tactics that only work on a beast standing next to a Handler.
         Bear moves: Maul (also hits the units beside the target for half), Trample (damage
         beyond the kill hits the enemy commander), Hibernate (a bear that didn't attack last
         turn heals fully and its next attack deals +3), Roar (at the start of your turn the
         enemy unit across from it and those beside that lose 1 Attack). Handlers teach moves to
         the bear next to them.
     · Untamed (the Wildcaller): no Handlers.
         Untamed: +2 Attack while you control no Handler.
         Pounce: on the turn it arrives, the unit it attacks can't strike back.
         Hit and Run: after it attacks, it returns to your hand and costs 1 less (never below 1).
   Same rules as the Wings (60), Plague (61) and Forsaken (62) reworks. */
(function () {
  if (typeof C === "undefined" || !window.tsKw || typeof cardUpgradePaths === "undefined") return;
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const log = (t) => typeof addLog === "function" && addLog(t);
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const pop = window.tsKw.pop || (() => {});
  const nm = (u) => cd(u).name || "Your beast";
  const grow = (u, a = 0, h = 0) => { if (u) { u.atk += a; u.hp += h; u.max += h; } };
  const temp = (u, n) => { if (u && n) { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; } };
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const isBeast = (u) => !!cd(u).beast || !!C[u?.id]?.beast;
  const isWolf = (u) => !!(cd(u).wolf || C[u?.id]?.wolf);
  const isBear = (u) => (cd(u).subtype || C[u?.id]?.subtype) === "Bear";
  const isHandler = (u) => !!(cd(u).handler || cd(u).role === "handler");
  const adj = (u) => live().filter((x) => x !== u && Math.abs((x.slot ?? -9) - (u.slot ?? 9)) === 1);
  const handlersBeside = (u) => (B?.tsBig?.tl_horn ? live().filter((x) => x !== u) : adj(u)).filter(isHandler); // the Beastmaster's Horn: every Handler counts
  const noHandler = () => !live().some(isHandler);
  const across = (u) => liveFoes().find((f) => f.slot === u?.slot) || null;
  const besideOf = (f) => liveFoes().filter((x) => x !== f && Math.abs(x.slot - f.slot) === 1);
  const arrivedNow = (u) => u && u.tsSeen !== B?.turn;
  const MOVES = ["maul", "trample", "hibernate", "roar"];
  function hasMove(u, m) {
    if (!u || !isBear(u)) return false;
    if ((cd(u).tsMoves || []).includes(m) || (u.tsMovesU || []).includes(m)) return true;
    return handlersBeside(u).some((h) => (cd(h).tsTeach || []).includes(m));
  }
  window.tsBearMove = hasMove;
  function roar(u) {
    const f = across(u);
    const hit = f ? [f, ...besideOf(f)] : [];
    hit.forEach((x) => (x.atk = Math.max(1, x.atk - 1)));
    if (hit.length) { pop(u, true, "Roar"); log(nm(u) + " roars: " + hit.length + " enemy unit" + (hit.length === 1 ? "" : "s") + " lose 1 Attack."); }
  }
  function summonPup(n = 1, atk = 0) {
    for (let i = 0; i < n && B.allies.length < 6; i++) {
      const before = new Set(B.allies);
      summon("pup");
      const p = B.allies.find((x) => !before.has(x));
      if (p && atk) grow(p, atk);
    }
  }

  /* ════════ 1. custom effects ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  X.bCommandBoost = (ctx, a = {}) => { const t = ctx.target; if (!t) return; if (a.ready) t.ready = true; grow(t, a.atk || 0, a.hp || 0); if (a.armor) armor(t, a.armor); };
  X.bMaul = (ctx, a = {}) => {
    const t = ctx.target;
    if (!t) return;
    const n = effectiveAttack(t) + (a.plus || 0);
    const f = across(t);
    if (!f) { B.enemy -= n; log(nm(t) + " lunges at the enemy commander for " + n + "."); return; }
    const before = f.hp + (f.armor || 0);
    tsDamageUnit(f, n);
    besideOf(f).forEach((x) => tsDamageUnit(x, Math.floor(n / 2)));
    if (a.trample && n > before) B.enemy -= n - before;
    pop(t, true, "Maul!");
    log(nm(t) + " mauls the enemy line.");
  };
  X.bRest = (ctx, a = {}) => { const t = ctx.target; if (!t) return; t.hp = t.max; t.tsWake = (t.tsWake || 0) + (a.wake || 3); if (a.armor) armor(t, a.armor); pop(t, true, "Rest"); };
  X.bStand = (ctx, a = {}) => { const t = ctx.target; if (!t) return; t.guard = true; armor(t, a.armor || 3); roar(t); if (a.twice) roar(t); };
  X.bFury = (ctx, a = {}) => {
    const t = ctx.target;
    if (!t) return;
    const n = effectiveAttack(t);
    liveFoes().forEach((f) => tsDamageUnit(f, n));
    if (a.cap) B.enemy -= n;
    log(nm(t) + " tears into every enemy unit for " + n + ".");
  };
  X.bGreatHunt = (ctx, a = {}) => {
    const t = ctx.target;
    if (!t || t === "commander") return;
    if (a.pup) summonPup(1);
    let n = 0;
    for (const w of live().filter(isWolf)) {
      if (t.hp <= 0) break;
      hitEnemyWithDevour(w, t, effectiveAttack(w));
      n++;
    }
    log("The Great Hunt: " + n + " Wolves strike.");
    if (a.draw && t.hp <= 0) draw(a.draw);
  };
  X.bCallPups = (ctx, a = {}) => summonPup(a.n || 1, a.atk || 0);
  X.bAntlers = (ctx, n) => adj(ctx.self).filter(isBeast).forEach((u) => { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; pop(u, true, "+" + n); });
  X.bLitter = (ctx, a = {}) => {
    const s = ctx.self;
    if (!s) return;
    if (a.max && (s.tsLitter || 0) >= a.max) return;
    s.tsLitter = (s.tsLitter || 0) + 1;
    summonPup(1, a.atk || 0);
  };
  X.bStampede = (ctx, a = {}) => {
    const ids = B.hand.filter((id) => C[id]?.beast && C[id]?.type === "unit");
    let n = 0;
    for (const id of ids) {
      if (B.allies.length >= 6) break;
      const at = B.hand.indexOf(id);
      if (at < 0) continue;
      B.hand.splice(at, 1);
      const before = new Set(B.allies);
      summon(id);
      const u = B.allies.find((x) => !before.has(x));
      if (u) { u.ready = true; if (a.atk) temp(u, a.atk); n++; }
    }
    log("STAMPEDE: " + n + " beasts burst onto the field.");
  };
  X.bSwarm = (ctx, a = {}) => liveFoes().forEach((f) => tsDamageUnit(f, a.dmg || 2));
  X.bWildBuff = (ctx, a = {}) => {
    const big = noHandler();
    live().filter(isBeast).forEach((u) => {
      if (a.temp) temp(u, big ? a.temp : a.small || 1);
      else grow(u, big ? a.atk * 2 : a.atk, big ? a.hp * 2 : a.hp);
      if (a.ready) u.ready = true;
    });
  };

  /* ════════ 2. the cards ════════ */
  const NUL = { entry: null, tsAbility: null, death: undefined, deployDraw: undefined, rw: null, tsToll: 0, tsHunt: false, regen: 0 };
  const unitBase = (id, o) => {
    if (!C[id]) troop(id, o.name, o.cost, o.atk, o.hp, o.img || "hound", o.role || "beast", { company: 3 });
    Object.assign(C[id], NUL, { guard: false }, o, { type: "unit", company: 3 });
  };
  const spellBase = (id, o) => {
    if (!C[id]) spell(id, o.name, o.cost, o.text, "rwSpell", o.img || "hound", { company: 3 });
    Object.assign(C[id], { rw: null }, o, { type: "ritual", effect: "rwSpell", company: 3 });
    if (!C[id].target) C[id].target = "none";
  };
  const RAR = (r) => ({ rarity: r, rare: r === "rare", uncommon: r === "uncommon" });
  const SP = (o) => ({ effect: "rwSpell", target: "none", ...o });
  const PATHS = {};
  const P = (id, key, o) => ((PATHS[id] ??= {})[key] = { ...NUL, ...o });
  const WOLF = { beast: true, wolf: true, subtype: "Wolf", role: "beast" };
  const BEAR = { beast: true, subtype: "Bear", role: "beast" };
  const WILD = { beast: true, tsUntamed: true, tsPounce: true, role: "beast" };
  const HAND = { handler: true, role: "handler", beast: false };
  const CMD = (kind = "beast") => ({ target: "beast", needs: "handler", tsCommand: kind });
  // the new pictures (ChatGPT): base cards by id, upgrade paths by "trained:id:path"
  const ART_NEW = {
    "litter_mother": "assets/eac627a9c28e.webp",
    "trained:litter_mother:den": "assets/893df0fb9b50.webp",
    "trained:litter_mother:fierce": "assets/e4997094b0e2.webp",
    "pack_hunter": "assets/50436cd7c6ef.webp",
    "trained:pack_hunter:reaver": "assets/3becc10e4e3a.webp",
    "trained:pack_hunter:tracker": "assets/815780d3e5ea.webp",
    "packmaster": "assets/f80c93e1c67a.webp",
    "trained:packmaster:kennel": "assets/95c76845e9b0.webp",
    "trained:packmaster:whip": "assets/652471837fb3.webp",
    "great_hunt": "assets/7db40d20a9df.webp",
    "trained:great_hunt:pack": "assets/b0a8a571011d.webp",
    "trained:great_hunt:blood": "assets/92b34fe6b7fb.webp",
    "cave_mother": "assets/418e95627870.webp",
    "trained:cave_mother:storm": "assets/9e5fa57b3b88.webp",
    "trained:cave_mother:old": "assets/1656fc9da948.webp",
    "cmd_maul": "assets/f404ea975fb5.webp",
    "trained:cmd_maul:savage": "assets/c319678918fc.webp",
    "trained:cmd_maul:trample": "assets/99a123802536.webp",
    "cmd_rest": "assets/06c2a995d123.webp",
    "trained:cmd_rest:deep": "assets/9ea81e7e2c2c.webp",
    "trained:cmd_rest:den": "assets/2cdf0fb05752.webp",
    "cmd_stand": "assets/0468aed091c5.webp",
    "trained:cmd_stand:thunder": "assets/335909f63599.webp",
    "trained:cmd_stand:wall": "assets/07b9f683e348.webp",
    "bear_fury": "assets/cd81e7b08e54.webp",
    "trained:bear_fury:wrath": "assets/b127050e83c7.webp",
    "trained:bear_fury:rage": "assets/cf4fbcb687fe.webp",
    "shadow_lynx": "assets/b1888030d4b8.webp",
    "trained:shadow_lynx:ghost": "assets/e7de5056ec3d.webp",
    "trained:shadow_lynx:sly": "assets/fd0e894721ee.webp",
    "tusked_boar": "assets/6c2471d70e71.webp",
    "trained:tusked_boar:razor": "assets/54da60d54ab1.webp",
    "trained:tusked_boar:wild": "assets/5601d022c6fe.webp",
    "raven_swarm": "assets/6d92504ea41d.webp",
    "trained:raven_swarm:murder": "assets/09678368828c.webp",
    "trained:raven_swarm:black": "assets/b75552a025cf.webp",
    "white_stag": "assets/eb83c14d858e.webp",
    "trained:white_stag:king": "assets/ac6ffdcc11d7.webp",
    "trained:white_stag:spirit": "assets/2320051037fd.webp",
    "stampede": "assets/bd515786c21b.webp",
    "trained:stampede:thunder": "assets/9b7c679c38e8.webp",
    "trained:stampede:draw": "assets/7572d5652131.webp",
  };

  // ── The Pack ──
  unitBase("wolf", { name: "March Wolf", cost: 2, atk: 3, hp: 3, ...WOLF, ...RAR("common"), text: "Gang Up." });
  P("wolf", "hunting", { name: "Hunting Wolf", cost: 2, atk: 3, hp: 3, ...WOLF, tsHunt: true, text: "Gang Up. Hunt.", keep: "hunting" });
  P("wolf", "swift", { name: "Swift Wolf", cost: 2, atk: 3, hp: 3, ...WOLF, entry: "ready", text: "Charge. Gang Up.", keep: "swift" });

  unitBase("pup", { name: "Young March Wolf", cost: 1, atk: 1, hp: 2, ...WOLF, tsGrowUp: 2, ...RAR("common"), text: "Gang Up. Grows Up: after 2 of your turns it becomes a March Wolf." });
  P("pup", "growing", { name: "Growing Pup", cost: 1, atk: 1, hp: 2, ...WOLF, tsGrowUp: 1, text: "Gang Up. Grows Up: after 1 of your turns it becomes a March Wolf.", keep: "growing" });
  P("pup", "litter", { name: "Litter of Pups", cost: 1, atk: 1, hp: 2, ...WOLF, tsGrowUp: 2, text: "Gang Up. Grows Up (2). Deploy: summon another Young March Wolf.", rw: { deploy: [["custom", "bCallPups", { n: 1 }]] }, keep: "litter" });

  unitBase("ts_cap_27", { name: "Alpha of the March", cost: 4, atk: 4, hp: 5, ...WOLF, ...RAR("rare"), text: "Gang Up. Your other Wolves have +1 Attack.", rw: { wolfAura: 1 } });
  P("ts_cap_27", "hunt", { name: "Alpha of the Hunt", cost: 4, atk: 4, hp: 5, ...WOLF, text: "Gang Up. Your other Wolves have +1 Attack. Deploy: ready your other Wolves.", rw: { wolfAura: 1, deploy: [["readyAllies", "wolf"]] }, keep: "hunt" });
  P("ts_cap_27", "old", { name: "Alpha of the Kill", cost: 4, atk: 4, hp: 5, ...WOLF, tsAlphaGang: 2, text: "Gang Up. Your other Wolves have +1 Attack, and their Gang Up deals +2 more.", rw: { wolfAura: 1 }, keep: "old" });

  unitBase("ts_cap_28", { name: "Pack Stalker", cost: 2, atk: 2, hp: 3, ...WOLF, entry: "ready", tsHunt: true, ...RAR("common"), text: "Charge. Hunt. Gang Up." });
  P("ts_cap_28", "killer", { name: "Pack Killer", cost: 2, atk: 3, hp: 3, ...WOLF, entry: "ready", tsHunt: true, tsGang: 3, text: "Charge. Hunt. Gang Up deals +3 for it.", keep: "killer" });
  P("ts_cap_28", "shadow", { name: "Pack Shadow", cost: 2, atk: 2, hp: 3, ...WOLF, entry: "ready", tsHunt: true, tsKillPup: true, text: "Charge. Hunt. Gang Up. When it kills an enemy unit, summon a Young March Wolf.", keep: "shadow" });

  spellBase("ts_cap_29", { name: "Call the Pack", cost: 2, ...RAR("uncommon"), text: "Summon a March Wolf and a Young March Wolf.", rw: { ops: [["summonEach", ["wolf", "pup"]]] } });
  P("ts_cap_29", "howl", SP({ name: "Howl of the Pack", cost: 3, text: "Summon two March Wolves.", rw: { ops: [["summonEach", ["wolf", "wolf"]]] }, keep: "howl" }));
  P("ts_cap_29", "lone", SP({ name: "Call the Litter", cost: 2, text: "Summon three Young March Wolves.", rw: { ops: [["custom", "bCallPups", { n: 3 }]] }, keep: "lone" }));

  unitBase("ts_cap_33", { name: "Feral Harrier", cost: 2, atk: 3, hp: 2, ...WOLF, entry: "ready", ...RAR("uncommon"), text: "Charge. Gang Up. Deploy: give another Beast +1 Attack this turn.", rw: { deploy: [["tempOtherBeast", 1]] } });
  P("ts_cap_33", "striker", { name: "Feral Striker", cost: 2, atk: 3, hp: 2, ...WOLF, entry: "ready", text: "Charge. Gang Up. The first time each turn it kills an enemy unit, ready it.", rw: { killReady: true }, keep: "striker" });
  P("ts_cap_33", "pack", { name: "Feral Pack Harrier", cost: 2, atk: 3, hp: 3, ...WOLF, entry: "ready", text: "Charge. Gang Up. Deploy: give your other Wolves +1 Attack this turn.", rw: { deploy: [["tempAllies", 1, "wolf"]] }, keep: "pack" });

  unitBase("matriarch", { name: "Den Mother", cost: 4, atk: 4, hp: 6, ...WOLF, ...RAR("rare"), text: "Gang Up. Deploy: summon a March Wolf.", rw: { deploy: [["summon", "wolf"]] } });
  P("matriarch", "mother", { name: "Den Mother of the March", cost: 4, atk: 4, hp: 6, ...WOLF, text: "Gang Up. Deploy: summon a March Wolf and a Young March Wolf.", rw: { deploy: [["summonEach", ["wolf", "pup"]]] }, keep: "mother" });
  P("matriarch", "protective", { name: "Protective Mother", cost: 4, atk: 4, hp: 7, ...WOLF, guard: true, text: "Guard. Gang Up. Deploy: summon a March Wolf.", rw: { deploy: [["summon", "wolf"]] }, keep: "protective" });

  unitBase("litter_mother", { name: "Litter Mother", cost: 3, atk: 2, hp: 5, ...WOLF, ...RAR("uncommon"), text: "Gang Up. At the start of your turn, summon a Young March Wolf (three times per battle).", rw: { turn: [["custom", "bLitter", { max: 3 }]] } });
  P("litter_mother", "den", { name: "Mother of Many", cost: 3, atk: 2, hp: 6, ...WOLF, text: "Gang Up. At the start of your turn, summon a Young March Wolf.", rw: { turn: [["custom", "bLitter", {}]] } });
  P("litter_mother", "fierce", { name: "Fierce Mother", cost: 3, atk: 3, hp: 5, ...WOLF, text: "Gang Up. At the start of your turn, summon a Young March Wolf with +1 Attack (twice per battle).", rw: { turn: [["custom", "bLitter", { max: 2, atk: 1 }]] } });

  unitBase("pack_hunter", { name: "Pack Hunter", cost: 2, atk: 3, hp: 2, ...WOLF, tsGang: 4, ...RAR("common"), text: "Gang Up deals +4 for it." });
  P("pack_hunter", "reaver", { name: "Pack Reaver", cost: 2, atk: 3, hp: 2, ...WOLF, entry: "ready", tsGang: 4, text: "Charge. Gang Up deals +4 for it." });
  P("pack_hunter", "tracker", { name: "Pack Tracker", cost: 2, atk: 3, hp: 3, ...WOLF, tsHunt: true, tsGang: 4, text: "Hunt. Gang Up deals +4 for it." });

  unitBase("packmaster", { name: "Packmaster", cost: 2, atk: 2, hp: 4, ...HAND, img: "soldier", tsAdjAtk: 1, tsAdjGang: 1, ...RAR("common"), text: "Handler. Beasts next to it have +1 Attack; Wolves next to it Gang Up for +1 more." });
  P("packmaster", "kennel", { name: "Kennelmaster of the March", cost: 2, atk: 2, hp: 4, ...HAND, tsAdjAtk: 1, tsAdjGang: 1, text: "Handler. Beasts next to it have +1 Attack; Wolves next to it Gang Up for +1 more. Deploy: summon a Young March Wolf.", rw: { deploy: [["custom", "bCallPups", { n: 1 }]] } });
  P("packmaster", "whip", { name: "Pack Whip", cost: 2, atk: 2, hp: 4, ...HAND, tsAdjAtk: 2, tsAdjGang: 2, text: "Handler. Beasts next to it have +2 Attack; Wolves next to it Gang Up for +2 more." });

  spellBase("great_hunt", { name: "The Great Hunt", cost: 3, target: "foeUnit", ...RAR("rare"), text: "Choose an enemy unit. Every Wolf you have strikes it, one after another, without using its attack.", rw: { ops: [["custom", "bGreatHunt", {}]] } });
  P("great_hunt", "pack", SP({ name: "Hunt of the Pack", cost: 3, target: "foeUnit", text: "Summon a Young March Wolf. Then every Wolf you have strikes the chosen enemy unit, one after another.", rw: { ops: [["custom", "bGreatHunt", { pup: true }]] } }));
  P("great_hunt", "blood", SP({ name: "Blood Hunt", cost: 3, target: "foeUnit", text: "Every Wolf you have strikes the chosen enemy unit, one after another. If it dies, draw 2 cards.", rw: { ops: [["custom", "bGreatHunt", { draw: 2 }]] } }));

  // ── Bear Tamer ──
  unitBase("bear", { name: "Great Bear", cost: 4, atk: 4, hp: 8, ...BEAR, guard: true, tsMoves: ["maul"], ...RAR("common"), text: "Guard. Maul." });
  P("bear", "cave", { name: "Cave Bear", cost: 4, atk: 4, hp: 9, ...BEAR, guard: true, tsMoves: ["maul", "hibernate"], text: "Guard. Maul. Hibernate.", keep: "cave" });
  P("bear", "raging", { name: "Raging Bear", cost: 4, atk: 5, hp: 8, ...BEAR, guard: true, tsMoves: ["maul", "trample"], text: "Guard. Maul. Trample.", keep: "raging" });

  unitBase("oldbear", { name: "Ancient Marsh Bear", cost: 5, atk: 5, hp: 10, ...BEAR, guard: true, tsMoves: ["roar", "hibernate"], ...RAR("rare"), text: "Guard. Roar. Hibernate." });
  P("oldbear", "elder", { name: "Elder of the Marsh", cost: 5, atk: 5, hp: 10, ...BEAR, guard: true, tsMoves: ["roar", "hibernate", "maul"], text: "Guard. Roar. Hibernate. Maul.", keep: "elder" });
  P("oldbear", "titan", { name: "Marsh Titan", cost: 5, atk: 6, hp: 11, ...BEAR, guard: true, tsMoves: ["roar", "hibernate", "trample"], text: "Guard. Roar. Hibernate. Trample.", keep: "titan" });

  unitBase("ts_cap_31", { name: "Ancient Grove Bear", cost: 4, atk: 3, hp: 7, ...BEAR, guard: true, tsMoves: ["hibernate"], ...RAR("uncommon"), text: "Guard. Hibernate. Deploy: gain 4 Armor.", rw: { deploy: [["armorSelf", 4]] } });
  P("ts_cap_31", "elder", { name: "Grove Elder", cost: 4, atk: 3, hp: 8, ...BEAR, guard: true, tsMoves: ["hibernate", "roar"], text: "Guard. Hibernate. Roar. Deploy: gain 4 Armor.", rw: { deploy: [["armorSelf", 4]] }, keep: "elder" });
  P("ts_cap_31", "young", { name: "Grove Brawler", cost: 4, atk: 4, hp: 7, ...BEAR, guard: true, tsMoves: ["hibernate", "maul"], text: "Guard. Hibernate. Maul. Deploy: gain 4 Armor.", rw: { deploy: [["armorSelf", 4]] }, keep: "young" });

  unitBase("cave_mother", { name: "Mother of Bears", cost: 5, atk: 5, hp: 9, ...BEAR, guard: true, tsMoves: ["maul", "trample"], tsCheapCmd: true, ...RAR("rare"), text: "Guard. Maul. Trample. Commands cost 0 while it lives." });
  P("cave_mother", "storm", { name: "Storm of Claws", cost: 5, atk: 6, hp: 9, ...BEAR, guard: true, tsMoves: ["maul", "trample", "roar"], tsCheapCmd: true, text: "Guard. Maul. Trample. Roar. Commands cost 0 while it lives." });
  P("cave_mother", "old", { name: "Old Mother of the Den", cost: 5, atk: 5, hp: 11, ...BEAR, guard: true, tsMoves: ["maul", "trample", "hibernate"], tsCheapCmd: true, text: "Guard. Maul. Trample. Hibernate. Commands cost 0 while it lives." });

  unitBase("handler", { name: "Beast Handler", cost: 1, atk: 1, hp: 3, ...HAND, img: "soldier", tsAdjAtk: 1, ...RAR("common"), text: "Handler. Beasts next to it have +1 Attack." });
  P("handler", "trainer", { name: "Bear Trainer", cost: 1, atk: 1, hp: 3, ...HAND, tsAdjAtk: 1, tsTeach: ["maul"], text: "Handler. Beasts next to it have +1 Attack. Bears next to it have Maul.", keep: "trainer" });
  P("handler", "kennel", { name: "Kennel Master", cost: 1, atk: 1, hp: 3, ...HAND, tsAdjAtk: 1, text: "Handler. Beasts next to it have +1 Attack. Deploy: draw a beast from your draw or discard pile.", rw: { deploy: [["tutor", "beast", 1]] }, keep: "kennel" });

  unitBase("falconer", { name: "March Falconer", cost: 2, atk: 2, hp: 4, ...HAND, img: "soldier", tsAdjAtk: 1, ...RAR("common"), text: "Handler. Beasts next to it have +1 Attack. Deploy: draw a beast from your draw or discard pile.", rw: { deploy: [["tutor", "beast", 1]] } });
  P("falconer", "master", { name: "Master Falconer", cost: 2, atk: 2, hp: 4, ...HAND, tsAdjAtk: 1, text: "Handler. Beasts next to it have +1 Attack. Deploy: draw a beast from your draw or discard pile, then draw a card.", rw: { deploy: [["tutor", "beast", 1], ["draw", 1]] }, keep: "master" });
  P("falconer", "hawk", { name: "Bear Whisperer", cost: 2, atk: 2, hp: 4, ...HAND, tsAdjAtk: 1, tsTeach: ["roar"], text: "Handler. Beasts next to it have +1 Attack. Bears next to it have Roar. Deploy: draw a beast from your draw or discard pile.", rw: { deploy: [["tutor", "beast", 1]] }, keep: "hawk" });

  unitBase("ts_cap_30", { name: "Bearwarden", cost: 3, atk: 2, hp: 5, ...HAND, img: "soldier", tsAdjAtk: 1, tsTeach: ["trample"], ...RAR("uncommon"), text: "Handler. Beasts next to it have +1 Attack. Bears next to it have Trample." });
  P("ts_cap_30", "grove", { name: "Grovewarden", cost: 3, atk: 2, hp: 5, ...HAND, tsAdjAtk: 1, tsTeach: ["trample", "hibernate"], text: "Handler. Beasts next to it have +1 Attack. Bears next to it have Trample and Hibernate.", keep: "grove" });
  P("ts_cap_30", "den", { name: "Den Warden", cost: 3, atk: 2, hp: 6, ...HAND, guard: true, tsAdjAtk: 1, tsTeach: ["trample"], text: "Handler. Guard. Beasts next to it have +1 Attack. Bears next to it have Trample.", keep: "den" });

  spellBase("command", { name: "Sic Them!", cost: 1, ...CMD(), ...RAR("common"), text: "Command. Ready a beast next to a Handler and give it +1 Attack.", rw: { ops: [["custom", "bCommandBoost", { ready: true, atk: 1 }]] } });
  P("command", "kill", SP({ name: "Kill Order!", ...CMD(), cost: 1, text: "Command. Ready a beast next to a Handler and give it +2 Attack.", rw: { ops: [["custom", "bCommandBoost", { ready: true, atk: 2 }]] }, keep: "kill" }));
  P("command", "loose", SP({ name: "Loose the Hounds", needs: null, tsCommand: null, cost: 1, target: "beast", text: "Ready any beast and give it +1 Attack. Needs no Handler.", rw: { ops: [["custom", "bCommandBoost", { ready: true, atk: 1 }]] }, keep: "loose" }));

  spellBase("bond", { name: "Strengthen the Bond", cost: 1, ...CMD(), ...RAR("common"), text: "Command. Give a beast next to a Handler +1 Attack and +3 Health.", rw: { ops: [["custom", "bCommandBoost", { atk: 1, hp: 3 }]] } });
  P("bond", "unbreakable", SP({ name: "Unbreakable Bond", cost: 1, ...CMD(), text: "Command. Give a beast next to a Handler +2 Attack and +3 Health.", rw: { ops: [["custom", "bCommandBoost", { atk: 2, hp: 3 }]] }, keep: "unbreakable" }));
  P("bond", "instinct", SP({ name: "Shared Instinct", needs: null, tsCommand: null, cost: 1, target: "beast", text: "Give any beast +1 Attack, +3 Health and 2 Armor. Needs no Handler.", rw: { ops: [["custom", "bCommandBoost", { atk: 1, hp: 3, armor: 2 }]] }, keep: "instinct" }));

  spellBase("cmd_maul", { name: "Maul!", cost: 1, ...CMD("bear"), ...RAR("common"), text: "Command. A bear next to a Handler hits the enemy across from it for its Attack, and those beside it for half. It keeps its attack.", rw: { ops: [["custom", "bMaul", {}]] } });
  P("cmd_maul", "savage", SP({ name: "Savage Maul!", cost: 1, ...CMD("bear"), text: "Command. A bear next to a Handler strikes the enemy unit across from it for its Attack +2, and the units beside that one for half.", rw: { ops: [["custom", "bMaul", { plus: 2 }]] } }));
  P("cmd_maul", "trample", SP({ name: "Crush!", cost: 1, ...CMD("bear"), text: "Command. Like Maul!, and damage beyond the kill hits the enemy commander.", rw: { ops: [["custom", "bMaul", { trample: true }]] } }));

  spellBase("cmd_rest", { name: "Rest!", cost: 0, ...CMD("bear"), ...RAR("common"), text: "Command. A bear next to a Handler heals fully. Its next attack deals +3.", rw: { ops: [["custom", "bRest", {}]] } });
  P("cmd_rest", "deep", SP({ name: "Deep Sleep!", cost: 0, ...CMD("bear"), text: "Command. A bear next to a Handler heals fully. Its next attack deals +5.", rw: { ops: [["custom", "bRest", { wake: 5 }]] } }));
  P("cmd_rest", "den", SP({ name: "Back to the Den!", cost: 0, ...CMD("bear"), text: "Command. A bear next to a Handler heals fully and gains 3 Armor. Its next attack deals +3.", rw: { ops: [["custom", "bRest", { armor: 3 }]] } }));

  spellBase("cmd_stand", { name: "Stand Tall!", cost: 1, ...CMD("bear"), ...RAR("uncommon"), text: "Command. A bear next to a Handler gains Guard and 3 Armor, and roars.", rw: { ops: [["custom", "bStand", {}]] } });
  P("cmd_stand", "thunder", SP({ name: "Thunderous Roar!", cost: 1, ...CMD("bear"), text: "Command. A bear next to a Handler gains Guard and 3 Armor, and roars twice.", rw: { ops: [["custom", "bStand", { twice: true }]] } }));
  P("cmd_stand", "wall", SP({ name: "Wall of Fur!", cost: 1, ...CMD("bear"), text: "Command. A bear next to a Handler gains Guard and 6 Armor, and roars.", rw: { ops: [["custom", "bStand", { armor: 6 }]] } }));

  spellBase("bear_fury", { name: "The Bear's Fury", cost: 2, ...CMD("bear"), ...RAR("rare"), text: "Command. A bear next to a Handler strikes every enemy unit for its Attack.", rw: { ops: [["custom", "bFury", {}]] } });
  P("bear_fury", "wrath", SP({ name: "Wrath of the Den", cost: 2, ...CMD("bear"), text: "Command. A bear next to a Handler strikes every enemy unit and the enemy commander for its Attack.", rw: { ops: [["custom", "bFury", { cap: true }]] } }));
  P("bear_fury", "rage", SP({ name: "Bear Rage", cost: 2, ...CMD("bear"), text: "Command. A bear next to a Handler strikes every enemy unit for its Attack, then roars.", rw: { ops: [["custom", "bFury", {}], ["custom", "bStand", { armor: 0 }]] } }));

  spellBase("whistle", { name: "Handler’s Whistle", cost: 0, ...RAR("common"), text: "Draw a Handler from your draw or discard pile.", rw: { ops: [["tutor", "handler", 1]] } });
  P("whistle", "rallying", SP({ name: "Rallying Whistle", cost: 0, text: "Draw a Handler from your draw or discard pile, then draw a card.", rw: { ops: [["tutor", "handler", 1], ["draw", 1]] }, keep: "rallying" }));
  P("whistle", "horn", SP({ name: "Hunting Horn", cost: 0, text: "Draw a beast from your draw or discard pile, then draw a card.", rw: { ops: [["tutor", "beast", 1], ["draw", 1]] }, keep: "horn" }));

  spellBase("ts_cap_32", { name: "Shelter the Den", cost: 1, ...RAR("common"), text: "Give all beasts 2 Armor and heal them for 3. Bears next to a Handler also deal +2 on their next attack.", rw: { ops: [["custom", "bDen", { armor: 2, heal: 3, wake: 2 }]] } });
  P("ts_cap_32", "fortress", SP({ name: "Fortress of Fur", cost: 2, text: "Give all beasts 4 Armor and heal them for 4. Bears next to a Handler also deal +2 on their next attack.", rw: { ops: [["custom", "bDen", { armor: 4, heal: 4, wake: 2 }]] }, keep: "fortress" }));
  P("ts_cap_32", "comforts", SP({ name: "Den Comforts", cost: 1, text: "Heal all beasts for 3. Every bear deals +3 on its next attack.", rw: { ops: [["custom", "bDen", { heal: 3, wake: 3, allBears: true }]] }, keep: "comforts" }));
  X.bDen = (ctx, a = {}) => live().filter(isBeast).forEach((u) => {
    if (a.armor) armor(u, a.armor);
    u.hp = Math.min(u.max, u.hp + (a.heal || 0));
    if (isBear(u) && (a.allBears || handlersBeside(u).length)) u.tsWake = (u.tsWake || 0) + a.wake;
  });

  // ── Untamed ──
  unitBase("raven", { name: "Carrion Raven", cost: 1, atk: 2, hp: 1, ...WILD, subtype: "Raven", entry: "ready", tsHitRun: true, ...RAR("common"), text: "Untamed. Charge. Pounce. Hit and Run." });
  P("raven", "flock", { name: "Carrion Flock", cost: 1, atk: 2, hp: 1, ...WILD, subtype: "Raven", entry: "ready", tsHitRun: true, text: "Untamed. Charge. Pounce. Hit and Run. Death: draw a card.", rw: { death: [["draw", 1]] }, keep: "flock" });
  P("raven", "scout", { name: "Scout Raven", cost: 1, atk: 2, hp: 1, ...WILD, subtype: "Raven", entry: "ready", tsHitRun: true, text: "Untamed. Charge. Pounce. Hit and Run. Deploy: draw a card.", rw: { deploy: [["draw", 1]] }, keep: "scout" });

  unitBase("ts_cap_34", { name: "Wildhorn Stag", cost: 3, atk: 4, hp: 3, ...WILD, subtype: "Stag", entry: "ready", ...RAR("uncommon"), text: "Untamed. Charge. Pounce. Deploy: beasts next to it gain +2 Attack this turn.", rw: { deploy: [["custom", "bAntlers", 2]] } });
  P("ts_cap_34", "great", { name: "Great Wildhorn", cost: 3, atk: 5, hp: 4, ...WILD, subtype: "Stag", entry: "ready", text: "Untamed. Charge. Pounce. Deploy: beasts next to it gain +2 Attack this turn.", rw: { deploy: [["custom", "bAntlers", 2]] }, keep: "great" });
  P("ts_cap_34", "runner", { name: "Wildhorn Runner", cost: 3, atk: 4, hp: 3, ...WILD, subtype: "Stag", entry: "ready", tsHitRun: true, text: "Untamed. Charge. Pounce. Hit and Run. Deploy: beasts next to it gain +2 Attack this turn.", rw: { deploy: [["custom", "bAntlers", 2]] }, keep: "runner" });

  unitBase("shadow_lynx", { name: "Shadow Lynx", cost: 2, atk: 3, hp: 2, ...WILD, subtype: "Lynx", entry: "ready", tsHitRun: true, ...RAR("common"), text: "Untamed. Charge. Pounce. Hit and Run." });
  P("shadow_lynx", "ghost", { name: "Ghost Lynx", cost: 2, atk: 4, hp: 2, ...WILD, subtype: "Lynx", entry: "ready", tsHitRun: true, text: "Untamed. Charge. Pounce. Hit and Run." });
  P("shadow_lynx", "sly", { name: "Sly Lynx", cost: 2, atk: 3, hp: 2, ...WILD, subtype: "Lynx", entry: "ready", tsHitRun: true, tsRunDraw: 1, text: "Untamed. Charge. Pounce. Hit and Run. Back in hand: draw 1." });

  unitBase("tusked_boar", { name: "Tusked Boar", cost: 3, atk: 4, hp: 4, ...WILD, subtype: "Boar", entry: "ready", tsPounceDmg: 2, ...RAR("common"), text: "Untamed. Charge. Pounce: deals +2 damage when it pounces." });
  P("tusked_boar", "razor", { name: "Razorback", cost: 3, atk: 4, hp: 5, ...WILD, subtype: "Boar", entry: "ready", tsPounceDmg: 4, text: "Untamed. Charge. Pounce: deals +4 damage when it pounces." });
  P("tusked_boar", "wild", { name: "Wild Boar", cost: 3, atk: 4, hp: 4, ...WILD, subtype: "Boar", entry: "ready", tsPounceDmg: 2, tsHitRun: true, text: "Untamed. Charge. Pounce: +2 damage when it pounces. Hit and Run." });

  unitBase("raven_swarm", { name: "Raven Swarm", cost: 2, atk: 1, hp: 2, ...WILD, subtype: "Raven", entry: "ready", ...RAR("uncommon"), text: "Untamed. Charge. Pounce. Deploy: deal 2 damage to every enemy unit.", rw: { deploy: [["custom", "bSwarm", { dmg: 2 }]] } });
  P("raven_swarm", "murder", { name: "Murder of Crows", cost: 2, atk: 1, hp: 2, ...WILD, subtype: "Raven", entry: "ready", text: "Untamed. Charge. Pounce. Deploy: deal 3 damage to every enemy unit.", rw: { deploy: [["custom", "bSwarm", { dmg: 3 }]] } });
  P("raven_swarm", "black", { name: "Black Wings", cost: 2, atk: 1, hp: 2, ...WILD, subtype: "Raven", entry: "ready", tsHitRun: true, text: "Untamed. Charge. Pounce. Hit and Run. Deploy: deal 2 damage to every enemy unit.", rw: { deploy: [["custom", "bSwarm", { dmg: 2 }]] } });

  unitBase("white_stag", { name: "The White Stag", cost: 4, atk: 5, hp: 5, ...WILD, subtype: "Stag", entry: "ready", tsHitRun: true, tsRunDraw: 1, ...RAR("rare"), text: "Untamed. Charge. Pounce. Hit and Run. Back in hand: draw 1." });
  P("white_stag", "king", { name: "King of the Wood", cost: 4, atk: 6, hp: 6, ...WILD, subtype: "Stag", entry: "ready", tsHitRun: true, tsRunDraw: 2, text: "Untamed. Charge. Pounce. Hit and Run. When it returns to your hand, draw 2 cards." });
  P("white_stag", "spirit", { name: "Spirit Stag", cost: 4, atk: 5, hp: 5, ...WILD, subtype: "Stag", entry: "ready", tsHitRun: true, tsRunReadyAll: true, text: "Untamed. Charge. Pounce. Hit and Run. When it returns to your hand, ready every other beast." });

  spellBase("stampede", { name: "Stampede", cost: 3, ...RAR("rare"), text: "Deploy every beast in your hand for free. They can attack at once.", rw: { ops: [["custom", "bStampede", {}]] } });
  P("stampede", "thunder", SP({ name: "Thundering Stampede", cost: 3, text: "Deploy every beast in your hand for free. They can attack at once and have +2 Attack this turn.", rw: { ops: [["custom", "bStampede", { atk: 2 }]] } }));
  P("stampede", "draw", SP({ name: "Stampede of the Wild", cost: 3, text: "Draw 2 cards. Then deploy every beast in your hand for free. They can attack at once.", rw: { ops: [["draw", 2], ["custom", "bStampede", {}]] } }));

  spellBase("feralchant", { name: "Answer the Wild", cost: 2, retain: true, ...RAR("rare"), text: "Retain. Give all beasts +1 Attack and +2 Health; double that if you control no Handler.", rw: { ops: [["custom", "bWildBuff", { atk: 1, hp: 2 }]] } });
  P("feralchant", "roar", SP({ name: "Roar of the Wild", cost: 2, retain: true, text: "Retain. Give all beasts +2 Attack and +2 Health; double that if you control no Handler.", rw: { ops: [["custom", "bWildBuff", { atk: 2, hp: 2 }]] }, keep: "roar" }));
  P("feralchant", "instinct", SP({ name: "Call of Instinct", cost: 2, retain: true, text: "Retain. Give all beasts +1 Attack and +2 Health and ready them; double the stats if you control no Handler.", rw: { ops: [["custom", "bWildBuff", { atk: 1, hp: 2, ready: true }]] }, keep: "instinct" }));

  spellBase("ts_cap_35", { name: "Unleash the Wild", cost: 2, ...RAR("rare"), text: "Give all beasts +2 Attack this turn; +4 if you control no Handler.", rw: { ops: [["custom", "bWildBuff", { temp: 4, small: 2 }]] } });
  P("ts_cap_35", "frenzy", SP({ name: "Frenzy of the Wild", cost: 2, text: "Give all beasts +2 Attack this turn (+4 if you control no Handler) and ready them.", rw: { ops: [["custom", "bWildBuff", { temp: 4, small: 2, ready: true }]] }, keep: "frenzy" }));
  P("ts_cap_35", "surge", SP({ name: "Untamed Surge", cost: 1, text: "Give all beasts +1 Attack this turn; +3 if you control no Handler.", rw: { ops: [["custom", "bWildBuff", { temp: 3, small: 1 }]] }, keep: "surge" }));

  spellBase("tracking", { name: "Follow the Tracks", cost: 1, ...RAR("common"), text: "Draw two beasts and a Handler from your draw or discard pile.", rw: { ops: [["tutor", "beast", 2], ["tutor", "handler", 1]] } });
  P("tracking", "fresh", SP({ name: "Fresh Tracks", cost: 1, text: "Draw two beasts and a Handler from your draw or discard pile, then draw a card.", rw: { ops: [["tutor", "beast", 2], ["tutor", "handler", 1], ["draw", 1]] }, keep: "fresh" }));
  P("tracking", "quick", SP({ name: "Wild Tracks", cost: 1, text: "Draw three beasts from your draw or discard pile.", rw: { ops: [["tutor", "beast", 3]] }, keep: "quick" }));

  /* ════════ 3. the rules ════════ */
  const gangFor = (w) => {
    let g = cd(w).tsGang || 2;
    if (live().some((x) => x !== w && cd(x).tsAlphaGang)) g += Math.max(...live().filter((x) => x !== w).map((x) => cd(x).tsAlphaGang || 0));
    g += handlersBeside(w).reduce((n, h) => n + (cd(h).tsAdjGang || 0), 0);
    return g;
  };
  const inAttack = (u) => attack !== null && B?.allies?.[attack] === u;
  // your units hitting enemy units: Gang Up, Maul, Trample, Hibernate wake-up, Pounce damage
  const priorHitFoe = hitEnemyWithDevour;
  hitEnemyWithDevour = function (attacker, enemy, amount) {
    const mine = !!(B && attacker && B.allies.includes(attacker));
    if (!mine || !enemy) return priorHitFoe.apply(this, arguments);
    let n = amount;
    try {
      if (isWolf(attacker) && enemy.tsWolfTurn === B.turn && enemy.tsWolfBy !== attacker) { n += gangFor(attacker); pop(attacker, true, "Gang Up"); }
      if (attacker.tsWake) { n += attacker.tsWake; attacker.tsWake = 0; }
      if (cd(attacker).tsPounceDmg && arrivedNow(attacker)) n += cd(attacker).tsPounceDmg;
    } catch (e) { console.warn("ts-beast hit", e); }
    const before = enemy.hp + (enemy.armor || 0);
    const r = priorHitFoe.call(this, attacker, enemy, n);
    try {
      if (isWolf(attacker)) { enemy.tsWolfTurn = B.turn; enemy.tsWolfBy = attacker; }
      if (inAttack(attacker)) attacker.tsLastAtk = B.turn; // striking back is not attacking: it may still hibernate
      if (hasMove(attacker, "maul")) besideOf(enemy).forEach((x) => tsDamageUnit(x, Math.floor(n / 2)));
      if (hasMove(attacker, "trample") && n > before) { B.enemy -= n - before; log("TRAMPLE: " + (n - before) + " damage rolls on into the enemy commander."); }
      if (cd(attacker).tsKillPup && before > 0 && enemy.hp <= 0) summonPup(1);
    } catch (e) { console.warn("ts-beast after hit", e); }
    return r;
  };
  window.hitEnemyWithDevour = hitEnemyWithDevour;
  // Pounce: no strike back on the turn it arrived
  const priorHitAlly = hitAllyFromEnemy;
  hitAllyFromEnemy = function (attacker, target, damage) {
    if (B && target && cd(target).tsPounce && inAttack(target) && target.ready && arrivedNow(target)) { pop(target, true, "Pounce"); return; }
    return priorHitAlly.apply(this, arguments);
  };
  window.hitAllyFromEnemy = hitAllyFromEnemy;
  // Attack: Handlers beside, Untamed
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe) {
    let a = priorAtk.apply(this, arguments);
    if (!foe && B && u && B.allies.includes(u)) {
      if (isBeast(u)) a += handlersBeside(u).reduce((n, h) => n + (cd(h).tsAdjAtk || 0), 0);
      if (cd(u).tsUntamed && noHandler()) a += 2;
    }
    return a;
  };
  window.effectiveAttack = effectiveAttack;
  // after an attack: Hit and Run
  function afterAttack(a) {
    if (!B || !a || !B.allies.includes(a)) return;
    a.tsLastAtk = B.turn;
    if (!cd(a).tsHitRun || a.hp <= 0 || a.ready) return;
    const id = K(a);
    B.allies.splice(B.allies.indexOf(a), 1);
    if (B.hand.length < HAND_MAX) B.hand.push(id);
    else B.discard.push(id);
    (B.tsCheap ??= {})[id] = 1;
    log("HIT AND RUN: " + nm(a) + " slips back into your hand.");
    if (cd(a).tsRunDraw) draw(cd(a).tsRunDraw);
    if (cd(a).tsRunReadyAll) live().filter(isBeast).forEach((x) => (x.ready = true));
    renderBattle();
  }
  const priorTarget = enemyTarget;
  enemyTarget = function (i) {
    const a = !targeting && attack !== null ? B?.allies?.[attack] : null;
    const was = a?.ready;
    const r = priorTarget.apply(this, arguments);
    if (a && was && !a.ready) afterAttack(a);
    return r;
  };
  window.enemyTarget = enemyTarget;
  const priorAfter = window.tsAfterAllyAttack;
  window.tsAfterAllyAttack = function (a) {
    const r = priorAfter?.apply(this, arguments);
    if (a && !a.ready) afterAttack(a);
    return r;
  };
  // card cost: Hit and Run discount, the Mother of Bears' free Commands
  const priorCost = battleCardCost;
  battleCardCost = function (id) {
    let c = priorCost.apply(this, arguments);
    if (!B) return c;
    if (C[id]?.tsCommand && live().some((u) => cd(u).tsCheapCmd)) return 0;
    if (B.tsCheap?.[id] && c > 1) c = Math.max(1, c - B.tsCheap[id]);
    return c;
  };
  window.battleCardCost = battleCardCost;
  // Commands only work on a beast (a bear, for bear commands) next to a Handler
  const priorAllyTarget = allyTarget;
  allyTarget = function (i) {
    try {
      const c = targeting ? C[B.hand[targeting.i]] : null;
      const u = B?.allies?.[i];
      if (c?.tsCommand && u) {
        if (c.tsCommand === "bear" && !isBear(u)) return toast("Choose a bear.");
        if (!isBeast(u)) return toast("Choose a beast.");
        if (!handlersBeside(u).length) return toast("Commands work only on a beast standing next to a Handler.");
      }
    } catch (e) { console.warn("ts-beast command", e); }
    return priorAllyTarget.apply(this, arguments);
  };
  window.allyTarget = allyTarget;
  // start of your turn: Grows Up, Hibernate, Roar
  const priorNew = newTurn;
  newTurn = function () {
    const t0 = B?.turn;
    const r = priorNew.apply(this, arguments);
    if (!B) return r;
    try {
      for (const u of live()) {
        const c = cd(u);
        if (c.tsGrowUp) {
          u.tsAge = (u.tsAge || 0) + 1;
          if (u.tsAge >= c.tsGrowUp) {
            grow(u, 2, 1);
            u.id = "wolf";
            u.cardId = "wolf";
            pop(u, true, "Grown");
            log("A Young March Wolf grows up.");
          }
        }
        if (hasMove(u, "hibernate") && u.tsSeen === t0 && u.tsLastAtk !== t0) {
          u.hp = u.max;
          u.tsWake = Math.max(u.tsWake || 0, 3);
          pop(u, true, "Hibernate");
          log(nm(u) + " wakes from its rest, hungry.");
        }
        if (hasMove(u, "roar")) roar(u);
      }
      for (const u of B.allies) u.tsSeen = B.turn;
    } catch (e) {
      console.warn("ts-beast turn", e);
    }
    return r;
  };
  window.newTurn = newTurn;
  // badges
  const priorChips = window.tsKwChips;
  window.tsKwChips = function (u, mine) {
    const out = priorChips ? priorChips.apply(this, arguments) : [];
    if (!mine || !u) return out;
    const own = cd(u).tsMoves || [];
    for (const m of MOVES) if (hasMove(u, m) && !own.includes(m)) out.push(m[0].toUpperCase() + m.slice(1));
    if (u.tsWake) out.push("Wake +" + u.tsWake);
    if (cd(u).tsGrowUp) out.push("Grows in " + Math.max(0, cd(u).tsGrowUp - (u.tsAge || 0)));
    if (cd(u).tsUntamed && noHandler()) out.push("Untamed");
    if (isBeast(u) && handlersBeside(u).length) out.push("Handled");
    return out;
  };

  /* ════════ 4. upgrade paths, pools, starter decks, art ════════ */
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
  for (const id of Object.keys(PATHS)) for (const key of Object.keys(PATHS[id])) try { registerTrainedCard(id, key); } catch (e) { console.warn("ts-beast-rework path", id, key, e); }
  window.tsBeastPaths = PATHS;
  const NEW = ["litter_mother", "pack_hunter", "packmaster", "great_hunt", "cave_mother", "cmd_maul", "cmd_rest", "cmd_stand", "bear_fury", "shadow_lynx", "tusked_boar", "raven_swarm", "white_stag", "stampede"];
  const PLACEHOLDER = { litter_mother: "matriarch", pack_hunter: "wolf", packmaster: "handler", great_hunt: "ts_cap_29", cave_mother: "oldbear", cmd_maul: "command", cmd_rest: "ts_cap_32", cmd_stand: "bond", bear_fury: "feralchant", shadow_lynx: "ts_cap_33", tusked_boar: "ts_cap_34", raven_swarm: "raven", white_stag: "ts_cap_34", stampede: "ts_cap_35" };
  for (const id of NEW) {
    CARD_ART[id] = ART_NEW[id] || CARD_ART[PLACEHOLDER[id]] || CARD_ART.wolf;
    if (!CARD_LORE[id]) CARD_LORE[id] = "";
  }
  try {
    const keep = REWARDS[3].filter((id) => !NEW.includes(id));
    REWARDS[3].length = 0;
    REWARDS[3].push(...keep, ...NEW);
    const deck = STARTER_DECKS[3];
    deck[0].splice(0, deck[0].length, "wolf", "wolf", "wolf", "pup", "pup", "ts_cap_28", "pack_hunter", "packmaster", "command", "bond", "strike", "strike");
    deck[1].splice(0, deck[1].length, "handler", "handler", "bear", "bear", "wolf", "falconer", "cmd_maul", "cmd_rest", "command", "bond", "whistle", "strike");
    deck[2].splice(0, deck[2].length, "raven", "raven", "shadow_lynx", "shadow_lynx", "tusked_boar", "wolf", "wolf", "ts_cap_33", "strike", "strike", "supplies", "mend");
  } catch (e) {
    console.warn("ts-beast-rework pools", e);
  }
  Object.assign(window.tsEliteKeywords || {}, {
    "Gang Up": "When this Wolf attacks an enemy unit that another Wolf already hit this turn, it deals +2 damage.",
    "Grows Up": "After the given number of your turns, this Young March Wolf becomes a March Wolf.",
    Command: "A tactic that works only on a beast standing next to one of your Handlers.",
    Maul: "This bear's attacks also hit the enemy units beside its target for half the damage.",
    Trample: "Damage this bear deals beyond what kills its target hits the enemy commander.",
    Hibernate: "If this bear didn't attack during your last turn, it heals fully at the start of your turn and its next attack deals +3.",
    Roar: "At the start of your turn, the enemy unit across from this bear and the ones beside that lose 1 Attack (never below 1).",
    Untamed: "Has +2 Attack while you control no Handler.",
    Pounce: "On the turn it arrives, the enemy unit it attacks can't strike back.",
    "Hit and Run": "After it attacks, it returns to your hand and costs 1 less this battle (never below 1).",
  });
})();
/* ── end ts-beast-rework ── */
