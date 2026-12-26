/* ════════════════════════════════════════════════════════════════════
   ts-path-leans — every upgrade goes somewhere of its own
   Upgrades of elites and named characters already have a rule of their own and get nothing here.
   The upgrades of boss, mercenary and road cards that only changed numbers get one small rule
   each, and no rule is used twice (2026-12-27; before that, 90 lines came from 25 stock ones).
   Built on the style hooks of 71–73; adds Hold for neighbours and Rot on hit.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof C === "undefined" || typeof cardUpgradePaths === "undefined" || !window.tsKw) return;
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const pop = window.tsKw.pop || (() => {});
  const adj = (u) => live().filter((x) => x !== u && Math.abs((x.slot ?? -9) - (u.slot ?? 9)) === 1);

  // shorthands for the style leans
  const L = {
    holdAdj: () => [{ tsEHoldAdj: true }, "Allies next to it hold their field a turn faster."],
    civAtk: () => [{ tsECivAtk: 1 }, "Your other Civilians have +1 Attack."],
    recruit: () => [{ tsEDeploySummon: "recruit" }, "Deploy: summon a Recruit."],
    fallenTwice: () => [{ tsEFallenTwice: true }, "When it dies or is sacrificed, it counts as Fallen twice."],
    rotAll: () => [{ tsEDeployRotAll: 1 }, "Deploy: Rot 1 on every enemy unit."],
    rotTurn: () => [{ tsEPaleRot: 1 }, "Start of your turn: Rot 1 on the weakest enemy unit."],
    spiked: () => [{ tsSpiked: true }, "Spiked."],
    shatter: () => [{ tsShatter: true }, "Shatter."],
    scarred: () => [{ tsScarred: true }, "Scarred."],
    // spells: an extra op
    op: (o, line, into) => [{ __op: o }, line, into],
    // units: something extra on Deploy, on death, at the start of the turn, or a battle rule
    dep: (ops, line, into) => [{ __rw: { deploy: ops } }, line, into],
    death: (ops, line, into) => [{ __rw: { death: ops } }, line, into],
    turn: (ops, line, into) => [{ __rw: { turn: ops } }, line, into],
    rw: (o, line) => [{ __rw: o }, line],
  };

  /* ════════ 1. the elites, the named mercenaries and the story characters ════════
     No repeated lines (his decision, 2026-12-27): a path that already has a rule of its own gets
     nothing extra. Only the four paths that were just numbers, or just a keyword, are listed. */
  const ELITE = {
    ts_elite_bram: { bitter: L.scarred(), lone: [{ entry: "ready" }, "Charge."] },
    ts_elite_othren: { colossus: [{ tsStitchTwice: true }, "He stitches twice: both allies beside him, if you like."] },
    torren_grey: { sold: L.dep([["custom", "tsGold", 10]], "Deploy: gain 10 gold.") },
  };

  /* ════════ 2. upgrades that only changed numbers: each gets one small rule, and no two get the same ════════ */
  const DULL = {
    ts_cast_bulwark: { doorward: L.dep([["armorAdj", 2]], "Deploy: allies next to it gain 2 Armor.", ["Deploy: gain 5 Armor.", "Deploy: gain 5 Armor, and allies next to it gain 2."]) },
    ts_cast_standard: { rallying: L.dep([["tempAllies", 1]], "Deploy: your units gain +1 Attack this turn.") },
    ts_cast_hold: { line: L.op(["custom", "xHeldTemp", 1], "Units that held their field 2 turns gain +1 Attack this turn.") },
    ts_maw_cub: { runt: L.dep([["tempOtherBeast", 1]], "Deploy: another beast gains +1 Attack this turn.") },
    ts_abb_devotee: { zealot: L.dep([["custom", "xPay", 2], ["ready"]], "Deploy: pay 2 health, and it can attack at once.") },
    ts_abb_martyr: { saint: L.rotAll(), kindled: [{ entry: "ready" }, "Charge."] },
    ts_col_scribe: { keeper: L.dep([["custom", "tsGold", 5]], "Deploy: gain 5 gold.", ["Deploy: draw a card.", "Deploy: draw a card and gain 5 gold."]), auditor: L.dep([["hitCommander", 2]], "Deploy: deal 2 damage to the enemy captain.", ["Deploy: draw a card.", "Deploy: draw a card and deal 2 damage to the enemy captain."]) },
    ts_col_hound: { collar: [{ guard: true }, "Guard."] },
    ts_col_call: { foreclose: L.op(["weakenTarget", 2], "If it lives, it loses 2 Attack.") },
    ts_mar_bearer: { ragged: L.recruit() },
    ts_mar_lancer: { outrider: L.shatter() },
    ts_mar_marksman: { volley: L.dep([["custom", "xVolley", 1]], "Deploy: deal 1 more damage to all enemy units.", ["Deploy and at the start of your turn: deal 1 damage to all enemy units.", "Deploy: deal 2 damage to all enemy units. At the start of your turn: deal 1."]) },
    ts_mar_raise: { rises: L.op(["healAllies", 2], "Heal your units for 2.") },
    ts_pit_sapper: { mine: L.death([["hitCommander", 2]], "Death: deal 2 damage to the enemy captain too.", ["Death: deal 2 damage to all enemy units.", "Death: deal 2 damage to every enemy, including their captain."]) },
    ts_pit_arbalist: { heavy: [{ guard: true }, "Guard."] },
    ts_pit_mantlet: { iron: L.death([["armorAllies", 2]], "Death: your other allies gain 2 Armor.") },
    ts_pit_barrage: { burning: L.op(["custom", "xRotAll", 1], "Every enemy unit gets Rot 1 more.", ["Every enemy unit gets Rot 1.", "Every enemy unit gets Rot 2."]) /* xRotAll, not X: the same effect twice in one card is only kept once */ },
    ts_sai_choir: { cantor: L.dep([["draw", 1]], "Deploy: draw a card."), embers: L.fallenTwice() },
    ts_sai_penitent: { chained: [{ tsEDeploySnare: true }, "Deploy: Snare the enemy across from it."] },
    ts_sai_toll: { final: L.op(["custom", "xFallenDraw", { at: 3, n: 1 }], "Fallen 3: draw a card.") },
    ts_rel_acolyte: { reliquarist: L.death([["healCaptain", 2]], "Death or sacrifice: heal your captain for 2.", ["draw a card and your units gain 2 Armor.", "draw a card, heal your captain for 2, and your units gain 2 Armor."]) },
    ts_abt_brother: { elder: L.turn([["custom", "xWeakAcross", 1]], "At the start of your turn, the enemy across from it loses 1 Attack.") },
    ts_abt_vowkeeper: { sworn: L.spiked(), breaker: L.scarred() },
    ts_abt_herald: { silent: L.dep([["weakenFoes", 1]], "Deploy: all enemy units lose 1 Attack.") },
    ts_merc_merra: { trail: [{ tsSneak: true }, "Sneak."] },
    ts_merc_hale: { surgeon: L.turn([["armorAllies", 1, "wounded"]], "Those still wounded gain 1 Armor.", ["heal all your units for 3.", "heal all your units for 3. Those still wounded gain 1 Armor."]) },
    ts_merc_gorm: { cleaver: L.rw({ killReady: true }, "The first kill each turn readies him.") },
    ts_boar_orders: { lockin: L.op(["draw", 1], "Draw a card.") },
    ts_boar_tankard: { bottomless: L.op(["tempAllies", 1], "Your units gain +1 Attack this turn.") },
    ts_boar_dog: { old: [{ tsToll: 1 }, "Toll (1)."] },
    ts_boar_brawler: { chair: L.dep([["custom", "xHitAcross", 2]], "Deploy: deal 2 damage to the enemy across from it.", ["Deploy: deal 1 damage to every enemy unit.", "Deploy: deal 1 damage to every enemy unit, and 2 more to the one across from it."]) },
    ts_boar_cobbler: { master: L.holdAdj() },
    ts_pat_wagonguard: { strongbox: L.dep([["armorSelf", 4]], "Deploy: gain 4 Armor."), paymaster: L.civAtk() },
    ts_pat_seal: { great: L.op(["custom", "xHoldTarget", 2], "It counts as holding its field 2 turns."), broken: L.op(["custom", "xScarTarget"], "It becomes Scarred.") },
    ts_pat_warrant: { dead: L.op(["custom", "ifKilledDraw", 1], "If it dies, draw a card.", ["If it dies, gain 15 gold.", "If it dies, gain 15 gold and draw a card."]) },
    ts_pat_crossbow: { marksman: L.rw({ vsWounded: 2 }, "Deals +2 damage to wounded enemy units.") },
    ts_pat_ledger: { name: L.op(["custom", "xPayDraw", 2], "Pay 2 health: draw 1 more.") },
    ts_pat_toll: { true: L.op(["custom", "xRotAllX", 1], "Every enemy unit gets Rot 1.") },
    ts_pat_ringer: { orsound: L.rotTurn() },
  };

  /* ════════ 3. apply ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  X.xHoldTarget = (ctx, n) => { const t = ctx.target && ctx.target !== "commander" ? ctx.target : null; if (t) { t.tsHeld = (Number(t.tsHeld) || 0) + n; pop(t, true, "Held +" + n); } };
  const foeAcross = (u) => (B?.foes || []).find((f) => f.hp > 0 && f.slot === u?.slot);
  X.xVolley = (ctx, n) => (B?.foes || []).filter((f) => f.hp > 0).forEach((f) => tsDamageUnit(f, n));
  X.xHitAcross = (ctx, n) => { const f = foeAcross(ctx.self); if (f) tsDamageUnit(f, n); };
  X.xWeakAcross = (ctx, n) => { const f = foeAcross(ctx.self); if (f && f.atk > 0) { f.atk = Math.max(0, f.atk - n); pop(f, false, "−" + n + " Attack"); } };
  X.xPayDraw = (ctx, n) => { window.tsPlaguePay?.(n, ctx); draw(1); };

  const kw = /^(Spiked|Shatter|Scarred|Charge|Guard|Sneak|Toll \(1\))\./;
  function addLine(t, line, flags) {
    t = String(t || "").trim();
    if (flags.entry === "ready" && /(^|\. )Charge\./.test(t)) line = line.replace(/^Charge\. ?/, "");
    if (!line || t.includes(line)) return t;
    if (kw.test(line) && !line.includes(" On ")) {
      // keyword reminders go first, after the keywords already there
      const m = t.match(/^((?:[A-Z][a-z]+(?: [A-Z][a-z]+)?(?: \(\d+\))?\. )*)/);
      const head = m ? m[1] : "";
      return head + line + " " + t.slice(head.length);
    }
    return t + " " + line;
  }
  // into: [sentence already on the card, the sentence that replaces it], so one thing is said once
  function lean(b, p, [props, line, into]) {
    const targets = [cardUpgradePaths[b]?.[p], C["trained:" + b + ":" + p]].filter(Boolean);
    if (!targets.length) return false;
    for (const c of targets) {
      const { __op, __rw, ...flags } = props;
      if (__op) {
        if (!Array.isArray(c.rw?.ops)) continue;
        if (!c.rw.ops.some((o) => JSON.stringify(o) === JSON.stringify(__op))) c.rw = { ...c.rw, ops: [...c.rw.ops, __op] };
      }
      if (__rw) {
        c.rw = { ...(c.rw || {}) };
        for (const [k, v] of Object.entries(__rw))
          c.rw[k] = Array.isArray(v) ? [...(c.rw[k] || []), ...v.filter((o) => !(c.rw[k] || []).some((x) => JSON.stringify(x) === JSON.stringify(o)))] : v;
      }
      Object.assign(c, flags);
      c.text = into && String(c.text).includes(into[0]) ? c.text.replace(into[0], into[1]) : addLine(c.text, line, flags);
    }
    return true;
  }
  const missing = [];
  for (const table of [ELITE, DULL])
    for (const [b, paths] of Object.entries(table))
      for (const [p, d] of Object.entries(paths)) if (!lean(b, p, d)) missing.push(b + ":" + p);
  if (missing.length) console.warn("ts-path-leans: no such path", missing.join(", "));
  window.tsPathLeans = { ELITE, DULL };

  /* ════════ 4. short wording, so the longer cards still fit their frame ════════
     The style lines of 71–74 written out long first (clear in code), then shortened on
     every card that carries them. */
  const SHORT = [
    [/On the turn (it|she|he) arrives, (it|she|he) deals \+(\d) damage\./g, "+$3 damage on the turn $1 arrives."],
    [/Hold \(2\): gains (\d) Armor at the start of each of your turns\./g, "Hold (2): +$1 Armor each turn."],
    [/\+1 Attack for every (\d) health you've paid in blood this battle\./g, "+1 Attack per $1 Blood Paid."],
    [/When (it|she) dies or is sacrificed, (it|she) counts as Fallen twice\./g, "Counts as Fallen twice."],
    [/Whenever you pay health, (it|she) gains \+1 Attack this turn\./g, "When you pay health: +1 Attack this turn."],
    [/Start of your turn: Rot 1 on the weakest enemy unit\./g, "Turn start: Rot 1 on the weakest enemy."],
    [/Deploy: Rot 1 on every enemy unit\./g, "Deploy: Rot 1 to every enemy."],
    [/Enemy units it damages gain Rot (\d)\./g, "Its hits leave Rot $1."],
    [/Your wounded units have \+1 Attack\./g, "Wounded allies have +1 Attack."],
    [/Beasts next to it have \+1 Attack\./g, "Beasts beside it have +1 Attack."],
    [/Allies next to it hold their field a turn faster\./g, "Allies beside it count Hold a turn faster."],
    [/Your other Civilians have \+1 Attack\./g, "Other Civilians have +1 Attack."],
    [/Combined Arms \(4\): Deploy: draw a card\./g, "Combined Arms (4): Deploy: draw 1."],
    [/Wolves next to (it|her) deal \+(\d) more with Gang Up\./g, "Wolves beside $1: Gang Up +$2."],
  ];
  const shorten = (c) => { if (c && typeof c.text === "string") for (const [re, to] of SHORT) c.text = c.text.replace(re, to); };
  for (const id of Object.keys(C)) shorten(C[id]);
  for (const b of Object.keys(cardUpgradePaths)) for (const p of Object.keys(cardUpgradePaths[b] || {})) { shorten(cardUpgradePaths[b][p]); shorten(C["trained:" + b + ":" + p]); }
  for (const r of window.tsEliteRoster || []) if (C[r.card]) r.effect = C[r.card].text;

  /* ════════ 5. the two new hooks ════════ */
  // allies next to a Hold-leaning unit count one more turn held at the start of your turn
  const priorTurn = newTurn;
  newTurn = function () {
    const r = priorTurn.apply(this, arguments);
    try {
      if (B && !R?.over) {
        const boosted = new Set();
        for (const u of live()) if (cd(u).tsEHoldAdj) for (const x of adj(u)) if (!boosted.has(x)) { boosted.add(x); x.tsHeld = (Number(x.tsHeld) || 0) + 1; }
      }
    } catch (e) {}
    return r;
  };
  window.newTurn = newTurn;

  // enemy units it damages gain Rot
  if (typeof hitEnemyWithDevour === "function") {
    const priorHit = hitEnemyWithDevour;
    hitEnemyWithDevour = function (attacker, enemy, amount) {
      const before = enemy?.hp;
      const r = priorHit.apply(this, arguments);
      try {
        const n = cd(attacker).tsEAttackRot;
        if (n && B?.allies?.includes(attacker) && enemy && enemy.hp > 0 && enemy.hp < before) window.tsAddRot?.(enemy, n);
      } catch (e) {}
      return r;
    };
    window.hitEnemyWithDevour = hitEnemyWithDevour;
  }
})();
