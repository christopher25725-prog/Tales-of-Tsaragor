/* Tales of Tsaragor — js/game/98d-balance.js
   Company balance (2026-12-22): one Health up or down on the cards every deck of a company leans on,
   for the base card and all its upgrades. Attack, cost and the repeated cards followed on 2026-12-27. Measured with 12 guided bot runs before and after
   (project doc tsaragor-balance-2026-12-22). The Drillmaster's drill is in 03, Plague Wind in 61. */
(function () {
  const HP = {
    guard: 1, pike: 1, line_veteran: 1, ts_cap_7: 1, archer: 1, // Wings: the line falls too fast to be combined or held
    ts_cap_15: 1, ts_cap_12: 1, acolyte: 1,                     // Plague: the bodies in front of the rituals
    sentinel: -1, warder: -1, ts_cap_24: -1,                    // Forsaken: the walls that never fell
    veteran: -1,                                                // 2026-12-27: the Forsaken's safe start
    pitchfork_mob: 1, bone_choir: 1,                            // 2026-12-27: too weak to be worth taking
  };
  // 2026-12-27: cards the bot did clearly worse with than without (36,000 single fights), and the same for their upgrades
  const ATK = { ts_cap_0: 1, ts_cap_6: 1, falconer: 1, packmaster: 1, ts_cap_30: 2 };
  const COST = { standard: -1, sanguine_font: -1, blood_altar: -1, ts_cap_17: -1 };
  const bumpAll = (table, key) => {
    for (const [id, n] of Object.entries(table)) {
      const done = new Set();
      const bump = (c) => { if (c && typeof c[key] === "number" && !done.has(c)) { done.add(c); c[key] = Math.max(0, c[key] + n); } };
      bump(C[id]);
      for (const p of Object.values(cardUpgradePaths[id] || {})) bump(p);
      for (const k of Object.keys(C)) if (k.startsWith("trained:" + id + ":")) bump(C[k]);
    }
  };
  bumpAll(HP, "hp");
  bumpAll(ATK, "atk");
  bumpAll(COST, "cost");

  /* cards that did the same as another one for a worse price: a rule of their own (2026-12-27) */
  const X = (window.TS_RW_CUSTOM ??= {});
  const paid = () => Number(B?.tsBloodPaid) || 0;
  X.zLedger = (ctx, a) => draw(1 + Math.min(a.max, Math.floor(paid() / a.per)));
  X.zLastOath = (ctx, a) => {
    const t = ctx.target;
    if (!t || t === "commander") return;
    const n = B.allies.filter((u) => u.hp > 0).length === 1 ? a * 2 : a;
    t.atk += n;
    window.tsKw?.pop?.(t, true, "+" + n + " Attack");
  };
  X.zSold = (ctx, per) => TS_RW_CUSTOM.tsGold?.(ctx, (ctx.sacCost || 0) * per);
  const set = (id, path, o) => {
    for (const c of path ? [cardUpgradePaths[id]?.[path], C["trained:" + id + ":" + path]] : [C[id]]) if (c) Object.assign(c, o);
  };
  const sp = (text, ops, more = {}) => ({ text, effect: "rwSpell", rw: { ops }, ...more });
  // The Blood Ledger (was: Price of Revelation, but dearer)
  set("ts_blood_ledger", null, sp("Pay 3 health. Draw a card, and one more for every 4 Blood Paid this battle (up to 3 more).", [["custom", "pPay", 3], ["custom", "zLedger", { per: 4, max: 3 }]]));
  set("ts_blood_ledger", "red", sp("Pay 3 health. Draw a card, and one more for every 3 Blood Paid this battle (up to 4 more).", [["custom", "pPay", 3], ["custom", "zLedger", { per: 3, max: 4 }]]));
  set("ts_blood_ledger", "debts", sp("Pay 3 health. Draw a card, and one more for every 4 Blood Paid this battle (up to 3 more).", [["custom", "pPay", 3], ["custom", "zLedger", { per: 4, max: 3 }]], { cost: 0 }));
  // The Last Oath (was: Tempered Blade without the Equipment)
  set("ts_final_resolve", null, sp("Give an ally +2 Attack for this battle, or +4 if it's the last one standing.", [["custom", "zLastOath", 2]], { target: "ally" }));
  // The Buyers' Ledger (was: Final Offering, but dearer): sold by the head
  const SOLD = (g) => `Sacrifice an allied unit. Gain 2 energy, draw 2 cards and gain ${g} gold for every energy it cost.`;
  set("ts_pat_ledger", null, sp(SOLD(4), [["sacTarget"], ["draw", 2], ["custom", "zSold", 4]]));
  set("ts_pat_ledger", "settled", sp(SOLD(8), [["sacTarget"], ["draw", 2], ["custom", "zSold", 8]]));
  set("ts_pat_ledger", "name", sp(SOLD(4) + " Pay 2 health: draw 1 more.", [["sacTarget"], ["draw", 2], ["custom", "zSold", 4], ["custom", "xPayDraw", 2]]));
})();
/* ── end ts-balance-2026-12-22 ── */
