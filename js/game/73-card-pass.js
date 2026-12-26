/* ════════════════════════════════════════════════════════════════════
   ts-card-pass — the cards outside the four companies join the styles
   The act bosses' reward cards, the merchant's mercenaries and the Keeper's road
   cards each gain one twist that ties them to a company style (Hold, Rot, Spiked,
   Gang Up…). Their old effects stay; base card and every trained path get the twist.
     · Spells: an extra op at the end of their rw ops, and a line of text.
     · Units: a style flag and a line of text.
   Boss cards also fight for the bosses: the twist works only on your side, and an
   enemy copy shows its old text. Keyword flags (Spiked, Shatter, Scarred) are put on
   your unit when it arrives, so an enemy copy never has them.
   Left alone on purpose: the starter basics (Strike, Mend, Brace…), the one-off event
   cards, and the old company signature units that only the enemy fields.
   First draft (2026-12-16).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof C === "undefined" || !window.tsKw) return;
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const BS = (id) => (typeof baseCardId === "function" ? baseCardId(id) : id);
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const log = (t) => typeof addLog === "function" && addLog(t);
  const pop = window.tsKw.pop || (() => {});
  const nm = (u) => cd(u).name || "Your unit";
  const adj = (u) => live().filter((x) => x !== u && Math.abs((x.slot ?? -9) - (u.slot ?? 9)) === 1);
  const held = (u) => window.tsWingsHeld?.(u) || 0;
  const roles = () => window.tsWingsRoles?.() || 0;
  const fallen = () => window.tsPlagueFallen?.() || 0;
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const temp = (u, n) => { if (u && n) { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; } };
  const isCiv = (u) => cd(u).role === "civilian";
  const spiked = (u) => !!(u?.tsSpiked || cd(u).tsSpiked);

  /* ════════ 1. new effects ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  const tgt = (ctx) => (ctx.target && ctx.target !== "commander" ? ctx.target : null);
  X.xSpikeBonus = (ctx, n) => live().filter(spiked).forEach((u) => armor(u, n));
  X.xWolvesMore = (ctx, n) => live().filter((u) => cd(u).wolf).forEach((u) => (u.atk += n));
  X.xFallenDraw = (ctx, a) => { if (fallen() >= a.at) { draw(a.n); log("Fallen " + a.at + ": draw " + a.n + "."); } };
  X.xCATemp = (ctx, a) => { if (roles() >= a.at) live().forEach((u) => temp(u, a.n)); };
  X.xRotAllX = (ctx, n) => liveFoes().forEach((f) => window.tsAddRot?.(f, n));
  X.xRotTarget = (ctx, n) => { const t = tgt(ctx); if (t && t.hp > 0) window.tsAddRot?.(t, n); };
  X.xScarTarget = (ctx) => { const t = tgt(ctx); if (t) { t.tsScarred = true; pop(t, true, "Scarred"); } };
  X.xSpikeTarget = (ctx) => { const t = tgt(ctx); if (t) { t.tsSpiked = true; pop(t, true, "Spiked"); } };
  X.xHeldTemp = (ctx, n) => live().filter((u) => held(u) >= 2).forEach((u) => temp(u, n));
  X.xCivAdj = (ctx, n) => adj(ctx.self).filter(isCiv).forEach((u) => (u.atk += n + civilianBuffBoost()));
  X.xArmorSpikedAll = (ctx, n) => live().filter((u) => u !== ctx.self).forEach((u) => armor(u, spiked(u) ? n * 2 : n));
  X.xPayX = (ctx, n) => window.tsPlaguePay?.(n, ctx);
  X.xFallenEnergy = (ctx, a) => { if (fallen() >= a.at) { B.energy += a.n; log("Fallen " + a.at + ": +" + a.n + " energy."); } };

  /* ════════ 2. the cards ════════
     id: { s: [company, style], props, unit: {flags put on your unit as it arrives},
           ops: [ops added to every version], drop: [op names removed first], line } */
  const PASS = {
    // ── the act bosses' cards ──
    ts_cast_bulwark: { s: [2, 0], unit: { tsSpiked: true }, line: "Spiked." },
    ts_cast_standard: { s: [0, 0], props: { tsECAAtk: { at: 3, a: 2 } }, line: "Combined Arms (3): +2 Attack." },
    ts_cast_halberd: { s: [2, 1], props: { tsEAlone: 2 }, line: "Alone: +2 Attack." },
    ts_cast_hold: { s: [2, 0], ops: [["custom", "xSpikeBonus", 2]], line: "Spiked units gain 2 more Armor." },
    ts_maw_stalker: { s: [3, 0], props: { wolf: true, subtype: "Wolf" }, line: "Gang Up." },
    ts_maw_cub: { s: [3, 0], props: { wolf: true, subtype: "Wolf" }, line: "Gang Up." },
    ts_maw_hunter: { s: [3, 2], props: { tsPounceDmg: 2 }, line: "On the turn it arrives, it deals +2 damage." },
    ts_maw_howl: { s: [3, 0], ops: [["custom", "xWolvesMore", 1]], line: "Wolves gain +1 more." },
    ts_abb_devotee: { s: [1, 1], props: { tsEFallen: { at: 3, a: 2 } }, line: "Fallen 3: +2 Attack." },
    ts_abb_censer: { s: [1, 2], props: { tsEDeployRotAll: 1 }, line: "Deploy: Rot 1 on every enemy unit." },
    ts_abb_martyr: { s: [1, 0], props: { tsEPaidAtk: 4 }, line: "+1 Attack for every 4 health you've paid in blood this battle." },
    ts_abb_offering: { s: [1, 1], ops: [["custom", "xFallenDraw", { at: 3, n: 1 }]], line: "Fallen 3: draw 1 more." },
    ts_col_scribe: { s: [0, 1], props: { role: "civilian", tsECivAtk: 1 }, line: "Your other Civilians have +1 Attack." },
    ts_col_enforcer: { s: [2, 0], unit: { tsShatter: true }, line: "Shatter." },
    ts_col_hound: { s: [3, 0], props: { wolf: true, subtype: "Wolf" }, line: "Gang Up." },
    ts_col_call: { s: [1, 0], ops: [["custom", "tsIfKilledGold", 15]], line: "If it dies, take 15 gold." },
    ts_mar_bearer: { s: [0, 0], props: { tsECAAtk: { at: 4, a: 2 } }, line: "Combined Arms (4): +2 Attack." },
    ts_mar_lancer: { s: [3, 2], props: { tsPounceDmg: 2 }, line: "On the turn it arrives, it deals +2 damage." },
    ts_mar_marksman: { s: [0, 2], props: { tsEHoldAtk: 2 }, line: "Hold (2): +2 Attack." },
    ts_mar_raise: { s: [0, 0], ops: [["custom", "xCATemp", { at: 4, n: 1 }]], line: "Combined Arms (4): +1 more Attack this turn." },
    ts_pit_sapper: { s: [1, 1], props: { tsEFallen: { at: 2, a: 2 } }, line: "Fallen 2: +2 Attack." },
    ts_pit_arbalist: { s: [0, 2], props: { tsEHoldArmor: 1 }, line: "Hold (2): gains 1 Armor at the start of each of your turns." },
    ts_pit_mantlet: { s: [2, 0], unit: { tsSpiked: true }, line: "Spiked." },
    ts_pit_barrage: { s: [1, 2], ops: [["custom", "xRotAllX", 1]], line: "Every enemy unit gets Rot 1." },
    ts_sai_ringer: { s: [1, 2], props: { tsEDeployRot: 2 }, line: "Deploy: Rot 2 on the enemy across from it." },
    ts_sai_choir: { s: [2, 2], props: { tsEWoundedAura: 1 }, line: "Your wounded units have +1 Attack." },
    ts_sai_penitent: { s: [2, 2], unit: { tsScarred: true }, line: "Scarred." },
    ts_sai_toll: { s: [1, 2], ops: [["custom", "xRotAllX", 1]], line: "Every enemy unit gets Rot 1." },
    ts_rel_acolyte: { s: [1, 1], props: { tsEFallenTwice: true }, line: "When it dies or is sacrificed, it counts as Fallen twice." },
    ts_rel_guard: { s: [2, 0], unit: { tsShatter: true }, line: "Shatter." },
    ts_rel_knight: { s: [2, 1], props: { tsTrophyAny: true }, line: "Kills while Alone give it a Trophy." },
    ts_rel_claim: { s: [2, 2], ops: [["custom", "xScarTarget"]], line: "It becomes Scarred." },
    ts_abt_brother: { s: [1, 2], props: { tsEDeployRotAll: 1 }, line: "Deploy: Rot 1 on every enemy unit." },
    ts_abt_vowkeeper: { s: [0, 2], props: { tsEHoldAtk: 2 }, line: "Hold (2): +2 Attack." },
    ts_abt_herald: { s: [1, 1], props: { tsEFallenTwice: true }, line: "When it dies or is sacrificed, it counts as Fallen twice." },
    ts_abt_vow: { s: [1, 2], ops: [["custom", "xRotTarget", 2]], line: "It gets Rot 2." },
    // ── the merchant's mercenaries ──
    ts_merc_merra: { s: [0, 0], props: { tsECADraw: 1 }, line: "Combined Arms (4): draws one more." },
    ts_merc_brannoc: { s: [0, 1], props: { role: "civilian", tsECivAtk: 1 }, line: "Your other Civilians have +1 Attack." },
    ts_merc_hale: { s: [2, 2], props: { tsEWoundedAura: 1 }, line: "Your wounded units have +1 Attack." },
    ts_merc_gorm: { s: [2, 1], props: { tsEAlone: 2 }, line: "Alone: +2 Attack." },
    // ── the Keeper's road cards ──
    ts_boar_orders: { s: [0, 2], ops: [["custom", "xHeldTemp", 1]], line: "Units that held their field 2 turns gain +1 more." },
    ts_boar_tankard: { s: null, props: { retain: true }, line: "Retain." },
    ts_boar_bard: { s: [0, 1], props: { role: "civilian", rw: { deploy: [["atkAdj", 1], ["custom", "xCivAdj", 1]] } }, line: "Civilians next to it gain +1 more.",
      paths: { battle: { rw: { deploy: [["atkAdj", 1], ["armorAdj", 1], ["custom", "xCivAdj", 1]] } }, song: { rw: { deploy: [["atkAdj", 1], ["draw", 1], ["custom", "xCivAdj", 1]] } } } },
    ts_boar_dog: { s: [3, 0], props: { wolf: true, subtype: "Wolf" }, line: "Gang Up." },
    ts_boar_brawler: { s: [2, 2], unit: { tsScarred: true }, line: "Scarred." },
    ts_boar_cobbler: { s: [2, 0], props: { rw: { deploy: [["custom", "xArmorSpikedAll", 1]] } }, line: "Spiked allies gain 2 instead.",
      paths: { master: { rw: null, line: "" }, debt: { rw: { deploy: [["custom", "xArmorSpikedAll", 1], ["custom", "tsGold", 10]] } } } },
    ts_pat_deserters: { s: [2, 1], props: { tsEAlone: 2 }, line: "Alone: +2 Attack." },
    ts_pat_wagonguard: { s: [0, 2], props: { tsEHoldArmor: 1 }, line: "Hold (2): gains 1 Armor at the start of each of your turns." },
    ts_pat_seal: { s: [2, 0], ops: [["custom", "xSpikeTarget"]], line: "It becomes Spiked." },
    ts_pat_warrant: { s: [1, 2], ops: [["custom", "xRotTarget", 2]], line: "If it lives, it gets Rot 2." },
    ts_pat_crossbow: { s: [0, 0], props: { tsECAAtk: { at: 3, a: 2 } }, line: "Combined Arms (3): +2 Attack." },
    ts_pat_knife: { s: [3, 2], props: { entry: "ready", tsPounceDmg: 2 }, line: "Charge. On the turn it arrives, it deals +2 damage." },
    ts_pat_ledger: { s: [1, 1], ops: [["custom", "xFallenEnergy", { at: 3, n: 1 }]], line: "Fallen 3: gain 1 energy." },
    ts_pat_toll: { s: [1, 0], swap: ["loseHp", "xPayX"], line: "The health is paid in blood." },
    ts_pat_ringer: { s: [0, 2], props: { tsEHoldAtk: 2 }, line: "Hold (2): +2 Attack." },
  };
  window.tsCardPass = PASS;

  const ENEMY_TEXT = {}; // boss cards: the text an enemy copy shows
  const addLine = (t, line) => {
    t = String(t || "").trim();
    // don't repeat a keyword the card already has ("Charge. Charge.")
    if (line) line = line.replace(/^(Charge|Guard|Sneak|Hunt)\. /, (m, k) => (new RegExp("(^|\\. )" + k + "\\.").test(t) ? "" : m));
    if (!line || t.includes(line)) return t;
    return /^[A-Z][a-z]+( [A-Z][a-z]+)?\.$/.test(line) && !/^Retain\.$/.test(line) ? line + " " + t : (t ? t + " " : "") + line;
  };
  function patch(c, d, key) {
    if (!c) return;
    if (key && /^ts_(cast|maw|abb|col|mar|pit|sai|rel|abt)_/.test(BS(key)) && c.text) ENEMY_TEXT[key] = c.text;
    if (d.props) {
      const { rw, ...rest } = d.props;
      Object.assign(c, rest);
      if (rw) c.rw = { ...(c.rw || {}), ...rw };
    }
    if (d.unit) c.tsEUnit = { ...(c.tsEUnit || {}), ...d.unit };
    const ops = c.rw?.ops;
    if (d.swap && !(Array.isArray(ops) && ops.some((o) => o[0] === d.swap[0] || (o[0] === "custom" && o[1] === d.swap[1])))) return;
    if (Array.isArray(ops)) {
      if (d.swap) {
        const i = ops.findIndex((o) => o[0] === d.swap[0]);
        if (i >= 0) c.rw.ops = ops.map((o, j) => (j === i ? ["custom", d.swap[1], o[1]] : o));
      }
      if (d.ops) c.rw.ops = [...c.rw.ops, ...d.ops.filter((o) => !c.rw.ops.some((x) => JSON.stringify(x) === JSON.stringify(o)))];
    }
    c.text = addLine(c.text, d.line);
  }
  for (const [id, d] of Object.entries(PASS)) {
    if (!C[id]) continue;
    patch(C[id], d, id);
    for (const p of Object.keys(cardUpgradePaths?.[id] || {})) {
      // an upgrade with an effect of its own keeps it (d.paths) instead of getting the base card's
      const own = d.paths?.[p];
      const dp = own ? { ...d, line: own.line ?? d.line, props: { ...d.props, rw: own.rw || undefined } } : d;
      patch(cardUpgradePaths[id][p], dp, null);
      patch(C["trained:" + id + ":" + p], dp, "trained:" + id + ":" + p);
    }
  }

  /* ════════ 3. hooks ════════ */
  // keyword flags arrive with your unit only
  window.TS_EVENTS?.on?.("unit:deployed", ({ unit: u } = {}) => {
    if (!B || !u || !B.allies.includes(u)) return;
    try {
      const c = cd(u);
      if (c.tsEUnit) Object.assign(u, c.tsEUnit);
      if (c.tsEDeployRotAll) liveFoes().forEach((f) => window.tsAddRot?.(f, c.tsEDeployRotAll));
    } catch (e) { console.warn("ts-card-pass deploy", e); }
  });
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe) {
    let a = priorAtk.apply(this, arguments);
    if (foe || !B || !u || !B.allies.includes(u) || !(u.hp < u.max)) return a;
    try { for (const x of live()) if (x !== u && cd(x).tsEWoundedAura) a += cd(x).tsEWoundedAura; } catch (e) {}
    return a;
  };
  window.effectiveAttack = effectiveAttack;

  // an enemy copy of a boss card shows the text the boss gives it
  if (typeof card === "function") {
    const priorCard = card;
    card = function (id, extra = "", u = null) {
      const pure = ENEMY_TEXT[id];
      if (!pure || !(String(extra).includes("enemy-card") || (u && B?.foes?.includes(u)))) return priorCard.apply(this, arguments);
      const keep = C[id].text;
      C[id].text = pure;
      try { return priorCard.apply(this, arguments); } finally { C[id].text = keep; }
    };
    window.card = card;
  }

  // the reward screen counts them in their style
  const priorStyle = window.tsEliteStyleOf;
  window.tsEliteStyleOf = (co, id) => {
    const d = PASS[BS(id)];
    if (d?.s) return d.s[0] === co ? d.s[1] : -1;
    return priorStyle ? priorStyle(co, id) : -1;
  };
})();
