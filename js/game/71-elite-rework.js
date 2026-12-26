/* ════════════════════════════════════════════════════════════════════
   ts-elite-rework — every elite feeds one of the twelve company styles
   After the company reworks (60–63) the elites were strong units that added
   nothing to the deck you were building. Now each elite:
     · has a role or beast type, so it counts for Combined Arms, Civilians, Bears…;
     · carries one style line on its base card, kept by all three rite paths;
     · counts towards that style on the reward screen (64's STYLE_CARDS).
   Their own mechanics, rites, stories and fates stay as they were (11, 18).
   Bram's Last Stand became Alone, like the Forsaken's Lone Blades.
   First draft (2026-12-16); Christopher reworks the elites' stories later.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof C === "undefined" || !window.tsEliteV2 || !window.tsKw) return;
  const E = window.tsEliteV2;
  const K = (u) => u?.cardId || u?.id;
  const BS = (u) => (typeof baseCardId === "function" ? baseCardId(K(u)) : K(u));
  const cd = (u) => C[K(u)] || {};
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const log = (t) => typeof addLog === "function" && addLog(t);
  const pop = window.tsKw.pop || (() => {});
  const nm = (u) => cd(u).name || "Your unit";
  const adj = (u) => live().filter((x) => x !== u && Math.abs((x.slot ?? -9) - (u.slot ?? 9)) === 1);
  const alive = (b) => live().filter((u) => BS(u) === b);
  const held = (u) => window.tsWingsHeld?.(u) || 0;
  const roles = () => window.tsWingsRoles?.() || 0;
  const fallen = () => window.tsPlagueFallen?.() || 0;
  const paid = () => window.tsPlaguePaid?.() || 0;
  const alone = (u) => (window.tsAlone ? window.tsAlone(u) : !adj(u).length);
  const armor = (u, n) => { if (u && n > 0) u.armor = Math.max(0, Math.min(20, (u.armor || 0) + n)); };
  const temp = (u, n) => { if (u && n) { u.atk += n; u.rwTemp = (u.rwTemp || 0) + n; } };
  const isCiv = (u) => cd(u).role === "civilian";

  /* ════════ 1. the elites and their styles ════════
     co/style: index into 64's STYLE_NAMES. props go on the base and every path.
     line: the style line added to the base text and kept by every path. */
  const ELITES = {
    garran_vale: { co: 0, style: 2, props: { role: "infantry", tsEHoldArmor: 1 }, line: "Hold (2): gains 1 Armor at the start of each of your turns." },
    ts_elite_maela: { co: 2, style: 1, props: { tsEAlone: 2 }, line: "Alone: +2 Attack." },
    ts_elite_orric: { co: 2, style: 0, props: { role: "infantry", tsSpiked: true }, line: "Spiked." },
    ts_elite_rusk: { co: 0, style: 1, props: { role: "civilian" }, line: "" },
    ts_elite_hessa: { co: 3, style: 2, props: { role: "archer", entry: "ready", tsPounceDmg: 2 }, line: "On the turn she arrives, she deals +2 damage." },
    ts_elite_bram: { co: 2, style: 1, props: { tsTrophyAny: true }, line: "Kills while Alone give him a Trophy." },
    ts_elite_ysolda: { co: 0, style: 1, props: { role: "support", tsECivArmor: 1 }, line: "Deploy: your Civilians gain 1 Armor." },
    ts_elite_corven: { co: 0, style: 0, props: { role: "cavalry", tsECorven: 1 }, line: "Combined Arms (4): his Rally gives +1/+1 more." },
    sereth_cinder: { co: 1, style: 1, props: { tsEFallen: { at: 3, a: 2 } }, line: "Fallen 3: +2 Attack." },
    ts_elite_dorran: { co: 2, style: 0, props: { role: "infantry", tsShatter: true }, line: "Shatter." },
    ts_elite_kestrel: { co: 1, style: 2, props: { role: "support", tsEFuseRot: 2 }, line: "The enemy she fuses gets Rot 2." },
    ts_elite_mirelle: { co: 0, style: 2, props: { role: "support", tsEBannerHold: 1 }, line: "Hold (2): her Banner gives +1 more Attack." },
    ts_elite_varric: { co: 3, style: 0, props: {}, line: "Gang Up." },
    ts_elite_tamsin: { co: 0, style: 1, props: { role: "civilian", tsECivAtk: 1 }, line: "Your other Civilians have +1 Attack." },
    ts_elite_halvek: { co: 3, style: 1, props: { subtype: "Bear", tsMoves: ["maul"] }, line: "Maul." },
    ts_elite_edris: { co: 0, style: 2, props: { role: "infantry", tsEHoldAtk: 2 }, line: "Hold (2): +2 Attack." },
    veska_thorn: { co: 3, style: 1, props: { tsTeach: ["maul", "roar"] }, line: "Bears next to her know Maul and Roar." },
    ts_elite_motherwax: { co: 2, style: 2, props: { role: "support", tsEWaxScar: true }, line: "The first unit you deploy each turn becomes Scarred." },
    ts_elite_othren: { co: 1, style: 1, props: { tsEFallen: { at: 4, a: 3 } }, line: "Fallen 4: +3 Attack." },
    ts_elite_sistervale: { co: 1, style: 2, props: { role: "support", tsEHymnRot: 1 }, line: "Her Hymn also leaves Rot 1." },
    ts_elite_pale: { co: 1, style: 2, props: { tsEPaleRot: 1 }, line: "Start of your turn: Rot 1 on the weakest enemy unit." },
    ts_elite_rhett: { co: 2, style: 2, props: { tsScarred: true }, line: "Scarred." },
    ts_elite_alwen: { co: 1, style: 0, props: { role: "support", tsEPayAtk: 1 }, line: "Whenever you pay health, she gains +1 Attack this turn." },
    ts_elite_penitent: { co: 1, style: 0, props: { tsEPaidAtk: 4 }, line: "+1 Attack for every 4 health you've paid in blood this battle." },
    // the named mercenaries
    mara_vesk: { co: 0, style: 0, props: { tsECADraw: 1 }, line: "Combined Arms (4): draw a card." },
    isel_ash: { co: 1, style: 1, props: { tsEFallenTwice: true }, line: "When she dies or is sacrificed, she counts as Fallen twice." },
    torren_grey: { co: 2, style: 0, props: { tsSpiked: true }, line: "Spiked." },
    nara_fen: { co: 3, style: 0, props: { tsAdjGang: 2 }, line: "Wolves next to her deal +2 more with Gang Up." },
  };
  window.tsEliteStyles = ELITES;

  // Bram: Last Stand becomes Alone (no ally next to him), like the Lone Blades
  const BRAM = {
    base: { tsLS: 0, tsAloneTwice: true, text: "Alone: attacks twice. Desertion." },
    bitter: { tsLS: 0, tsAloneTwice: true, tsEAlone: 2, text: "Alone: attacks twice with +2 Attack. Desertion." },
    lone: { tsLS: 0, tsAloneTwice: true, tsEAlone: 3, text: "Alone: attacks twice with +3 Attack." },
  };

  const addLine = (text, line) => {
    const t = String(text || "").trim();
    if (!line || t.includes(line)) return t;
    // keywords that stand alone go first, like the other cards ("Spiked. Guard. …")
    return /^[A-Z][a-z]+( [A-Z][a-z]+)?\.$/.test(line) ? line + " " + t : (t ? t + " " : "") + line;
  };
  function apply(target, e, extra) {
    if (!target) return;
    Object.assign(target, e.props, extra || {});
    target.text = addLine(extra?.text ?? target.text, e.line);
  }
  for (const [b, e] of Object.entries(ELITES)) {
    if (!C[b]) continue;
    const bram = b === "ts_elite_bram";
    apply(C[b], e, bram ? BRAM.base : null);
    const ros = window.tsEliteRoster?.find((x) => x.card === b);
    if (ros) ros.effect = C[b].text;
    for (const p of new Set([...Object.keys(E[b]?.paths || {}), ...Object.keys(cardUpgradePaths[b] || {})])) {
      const extra = bram ? BRAM[p] : null;
      apply(cardUpgradePaths[b]?.[p], e, extra);
      apply(C["trained:" + b + ":" + p], e, extra);
    }
  }

  /* ════════ 2. the style lines in battle ════════ */
  // Attack
  const priorAtk = effectiveAttack;
  effectiveAttack = function (u, foe) {
    let a = priorAtk.apply(this, arguments);
    if (foe || !B || !u || !B.allies.includes(u)) return a;
    try {
      const c = cd(u);
      if (c.tsEAlone && alone(u)) a += c.tsEAlone;
      if (c.tsEHoldAtk && held(u) >= 2) a += c.tsEHoldAtk;
      if (c.tsEFallen && fallen() >= c.tsEFallen.at) a += c.tsEFallen.a;
      if (c.tsEPaidAtk) a += Math.floor(paid() / c.tsEPaidAtk);
      for (const x of live()) {
        if (x === u) continue;
        const xc = cd(x);
        if (xc.tsECivAtk && isCiv(u)) a += xc.tsECivAtk;
        if (xc.tsEBannerHold && held(x) >= 2) a += xc.tsEBannerHold;
      }
    } catch (e) { console.warn("ts-elite-rework atk", e); }
    return a;
  };
  window.effectiveAttack = effectiveAttack;

  // start of your turn: Garran's Armor, the Pale Confessor's Rot, Sister Vale's Hymn leaves Rot
  const priorTurn = newTurn;
  newTurn = function () {
    const r = priorTurn.apply(this, arguments);
    if (!B || R?.over) return r;
    try {
      let changed = false;
      for (const u of live()) {
        const c = cd(u);
        if (c.tsEHoldArmor && held(u) >= 2) { armor(u, c.tsEHoldArmor); pop(u, true, "+" + c.tsEHoldArmor + " Armor"); changed = true; }
        if (c.tsEPaleRot && window.tsAddRot) {
          const t = liveFoes().sort((x, y) => x.hp - y.hp)[0];
          if (t) { window.tsAddRot(t, c.tsEPaleRot); log(nm(u) + " marks " + nm(t) + ": Rot " + c.tsEPaleRot + "."); changed = true; }
        }
        if (c.tsEHymnRot && window.tsAddRot) {
          for (const f of liveFoes()) if (f.tsHymn && f.tsEHymnRotTurn !== B.turn) { f.tsEHymnRotTurn = B.turn; window.tsAddRot(f, c.tsEHymnRot); changed = true; }
        }
      }
      if (changed) renderBattle();
    } catch (e) { console.warn("ts-elite-rework turn", e); }
    return r;
  };
  window.newTurn = newTurn;

  // Kestrel: a fused enemy gets Rot (the fuse may be planted on deploy or after you pick a target)
  function fuseRot() {
    const k = live().find((x) => cd(x).tsEFuseRot);
    if (!k || !window.tsAddRot) return false;
    let hit = false;
    for (const f of liveFoes()) if (f.tsFuse > B.turn && !f.tsEFuseRot) { f.tsEFuseRot = true; window.tsAddRot(f, cd(k).tsEFuseRot); hit = true; }
    return hit;
  }
  // deploys: Ysolda's Armor, Corven's Combined Arms Rally, Kestrel's Rot, Mother Wax's Scarred
  window.TS_EVENTS?.on?.("unit:deployed", ({ unit: u } = {}) => {
    if (!B || !u || !B.allies.includes(u)) return;
    try {
      const c = cd(u);
      if (c.tsECADraw && roles() >= 4 && typeof draw === "function") { draw(c.tsECADraw); log("Combined Arms: " + nm(u) + " draws a card."); }
      if (c.tsECivArmor) live().filter(isCiv).forEach((x) => armor(x, c.tsECivArmor));
      if (c.tsEFuseRot) fuseRot();
      if (roles() >= 4 && adj(u).some((x) => cd(x).tsECorven)) {
        u.atk += 1; u.hp += 1; u.max += 1;
        pop(u, true, "+1/+1");
        log("Combined Arms: Corven's Rally gives " + nm(u) + " +1/+1 more.");
      }
      const wax = live().find((x) => x !== u && cd(x).tsEWaxScar);
      if (wax && B.tsEWaxTurn !== B.turn && !cd(u).tsScarred) {
        B.tsEWaxTurn = B.turn;
        u.tsScarred = true;
        pop(u, true, "Scarred");
        log("Mother Wax seals " + nm(u) + " in wax: Scarred.");
      }
    } catch (e) { console.warn("ts-elite-rework deploy", e); }
  });

  // Isel counts twice among the Fallen
  window.TS_EVENTS?.on?.("unit:died", ({ unit: u, side } = {}) => {
    if (!B || side !== "ally" || !u || !cd(u).tsEFallenTwice) return;
    (B.tsDead ??= []).push(BS(u));
  });

  // paying health: Alwen
  if (typeof window.tsPlaguePay === "function") {
    const priorPay = window.tsPlaguePay;
    window.tsPlaguePay = function () {
      const r = priorPay.apply(this, arguments);
      try { for (const u of live()) if (cd(u).tsEPayAtk) { temp(u, cd(u).tsEPayAtk); pop(u, true, "+" + cd(u).tsEPayAtk + " Attack"); } } catch (e) {}
      return r;
    };
  }

  // Bram's Trophies in any company; Kestrel's Rot once the target is picked (the Forsaken already take them for every unit)
  const priorEnemy = enemyTarget;
  enemyTarget = function (i) {
    const a = B && !targeting && attack !== null ? B.allies[attack] : null;
    const f = B?.foes?.[i];
    const watch = a && f && cd(a).tsTrophyAny && R?.company !== 2 && R?.tsBanner?.co !== 2 && alone(a) && f.hp > 0;
    const r = priorEnemy.apply(this, arguments);
    try {
      if (watch && f.hp <= 0 && a.hp > 0 && B.allies.includes(a) && window.tsAddTrophy) window.tsAddTrophy(a, (f.max || 0) >= 10 ? 2 : 1);
      if (B && fuseRot()) renderBattle();
    } catch (e) {}
    return r;
  };
  window.enemyTarget = enemyTarget;

  /* ════════ 3. the reward screen counts them in their style ════════ */
  window.tsEliteStyleOf = (co, id) => {
    const e = ELITES[typeof baseCardId === "function" ? baseCardId(id) : id];
    return e && e.co === co ? e.style : -1;
  };
})();
