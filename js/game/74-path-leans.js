/* ════════════════════════════════════════════════════════════════════
   ts-path-leans — every upgrade goes somewhere of its own
   The company reworks' rule for upgrades: both paths keep the base card's keywords
   and lean into a style; never just +1. This applies it to the rest of the cards:
     · the elites', the named mercenaries' and the story characters' rite paths keep
       their own mechanic and rite, and each path now leans a different way (one
       deeper into the elite's style, the others into neighbouring styles);
     · the 46 upgrades of boss, mercenary and road cards that only changed numbers
       now each go in a direction of their own.
   Built on the style hooks of 71–73; adds Hold for neighbours and Rot on hit.
   First draft (2026-12-16).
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
    holdAtk: (a = 2) => [{ tsEHoldAtk: a }, `Hold (2): +${a} Attack.`],
    holdArmor: (a = 1) => [{ tsEHoldArmor: a }, `Hold (2): gains ${a} Armor at the start of each of your turns.`],
    holdAdj: () => [{ tsEHoldAdj: true }, "Allies next to it hold their field a turn faster."],
    ca: (at, a) => [{ tsECAAtk: { at, a } }, `Combined Arms (${at}): +${a} Attack.`],
    caDraw: () => [{ tsECADraw: 1 }, "Combined Arms (4): Deploy: draw a card."],
    civAtk: () => [{ tsECivAtk: 1 }, "Your other Civilians have +1 Attack."],
    recruit: () => [{ tsEDeploySummon: "recruit" }, "Deploy: summon a Recruit."],
    payAtk: () => [{ tsEPayAtk: 1 }, "Whenever you pay health, it gains +1 Attack this turn."],
    paidAtk: (n = 3) => [{ tsEPaidAtk: n }, `+1 Attack for every ${n} health you've paid in blood this battle.`],
    fallen: (at, a) => [{ tsEFallen: { at, a } }, `Fallen ${at}: +${a} Attack.`],
    fallenTwice: () => [{ tsEFallenTwice: true }, "When it dies or is sacrificed, it counts as Fallen twice."],
    rotAll: () => [{ tsEDeployRotAll: 1 }, "Deploy: Rot 1 on every enemy unit."],
    rotHit: (n = 2) => [{ tsEAttackRot: n }, `Enemy units it damages gain Rot ${n}.`],
    rotTurn: () => [{ tsEPaleRot: 1 }, "Start of your turn: Rot 1 on the weakest enemy unit."],
    spiked: () => [{ tsSpiked: true }, "Spiked."],
    shatter: () => [{ tsShatter: true }, "Shatter."],
    alone: (a = 2) => [{ tsEAlone: a }, `Alone: +${a} Attack.`],
    aloneTwice: () => [{ tsAloneTwice: true }, "Alone: attacks twice."],
    scarred: () => [{ tsScarred: true }, "Scarred."],
    wounded: () => [{ tsEWoundedAura: 1 }, "Your wounded units have +1 Attack."],
    beastAura: () => [{ tsEAdjBeast: 1 }, "Beasts next to it have +1 Attack."],
    gang: (n) => [{ tsAdjGang: n }, `Wolves next to it deal +${n} more with Gang Up.`],
    pounce: (n = 2) => [{ tsPounceDmg: n }, `On the turn it arrives, it deals +${n} damage.`],
    charge: (n = 2) => [{ entry: "ready", tsPounceDmg: n }, `Charge. On the turn it arrives, it deals +${n} damage.`],
    teach: (m) => [{ tsTeach: [m] }, `Bears next to it know ${m[0].toUpperCase() + m.slice(1)}.`],
    moves: (m) => [{ tsMoves: m }, m.map((x) => x[0].toUpperCase() + x.slice(1)).join(". ") + "."],
    // spells: an extra op
    op: (o, line) => [{ __op: o }, line],
  };

  /* ════════ 1. the elites, the named mercenaries and the story characters ════════ */
  const ELITE = {
    garran_vale: { oath: L.holdAdj(), paid: L.spiked(), living: L.ca(4, 2) },
    ts_elite_maela: { queen: L.charge(), snare: L.rotHit(2), turncoat: L.aloneTwice() },
    ts_elite_orric: { gate: L.holdArmor(2), keeper: L.shatter(), revenant: L.scarred() },
    ts_elite_rusk: { paid: L.civAtk(), sergeant: L.holdAtk(2), last: L.fallen(3, 3) },
    ts_elite_hessa: { crows: L.caDraw(), trail: L.beastAura(), fog: L.alone(2) },
    ts_elite_bram: { sworn: L.holdAtk(2), bitter: L.scarred(), lone: [{ entry: "ready" }, "Charge."] },
    ts_elite_ysolda: { factor: L.caDraw(), hoard: L.shatter(), kitchen: L.recruit() },
    ts_elite_corven: { lord: L.ca(5, 3), breaker: L.charge(), iron: L.spiked() },
    sereth_cinder: { sole: L.payAtk(), reconciled: L.scarred(), pyre: L.rotAll() },
    ts_elite_dorran: { unmoving: L.holdAtk(2), wall: L.spiked(), bastion: L.scarred() },
    ts_elite_kestrel: { powder: L.paidAtk(3), tunnel: L.alone(2), fuse: L.fallenTwice() },
    ts_elite_mirelle: { standard: L.civAtk(), twin: L.ca(4, 2), black: L.fallen(3, 2) },
    ts_elite_varric: { alpha: L.beastAura(), father: L.charge(), maw: L.scarred() },
    ts_elite_tamsin: { general: L.caDraw(), levy: L.recruit(), ledger: L.payAtk() },
    ts_elite_halvek: { awake: [{ tsMoves: ["maul", "hibernate"] }, "Hibernate."], den: L.spiked(), berserk: L.pounce(3) },
    ts_elite_edris: { pass: L.spiked(), doctrine: L.ca(4, 2), line: L.holdAdj() },
    veska_thorn: { hunt: L.gang(2), coin: L.pounce(2), bell: L.rotAll() },
    ts_elite_motherwax: { effigy: L.fallen(3, 2), choir: L.civAtk(), wick: L.wounded() },
    ts_elite_othren: { colossus: L.spiked(), procession: L.scarred(), surgeon: L.wounded() },
    ts_elite_sistervale: { hymn: L.rotTurn(), cantor: L.holdAtk(2), unsung: L.paidAtk(3) },
    ts_elite_pale: { absolver: L.payAtk(), due: L.fallen(3, 2), inquisitor: L.rotHit(2) },
    ts_elite_rhett: { peace: L.spiked(), lord: L.fallenTwice(), risen: L.wounded() },
    ts_elite_alwen: { saint: L.paidAtk(3), keeper: L.caDraw(), thief: L.alone(2) },
    ts_elite_penitent: { aldric: L.spiked(), hask: L.rotAll(), nameless: L.scarred() },
    mara_vesk: { soldout: L.rotAll(), standard: L.shatter(), heartless: L.alone(2) },
    isel_ash: { voice: [{ tsEDeployRot: 2 }, "Deploy: Rot 2 on the enemy across from her."], reconciled: L.paidAtk(3), heretic: L.recruit() },
    torren_grey: { shield: L.holdArmor(1), last: L.scarred(), sold: L.shatter() },
    nara_fen: { mother: L.teach("hibernate"), hunt: L.beastAura(), pack: [{ tsEDeploySummon: "pup" }, "Deploy: summon a Young March Wolf."] },
    ts_brakkus: { pupil: L.pounce(2), avenged: L.spiked(), draghul: L.payAtk() },
    ts_anders: { gatewarden: L.holdAtk(2), debt: L.scarred(), turncoat: L.alone(2) },
  };

  /* ════════ 2. upgrades that only changed numbers ════════ */
  const DULL = {
    ts_cast_bulwark: { doorward: L.holdAtk(2) },
    ts_cast_standard: { rallying: L.civAtk() },
    ts_cast_hold: { line: L.op(["custom", "xHeldTemp", 1], "Units that held their field 2 turns gain +1 Attack this turn.") },
    ts_maw_cub: { runt: L.fallenTwice() },
    ts_abb_devotee: { zealot: L.paidAtk(3) },
    ts_abb_martyr: { saint: L.rotAll(), kindled: [{ entry: "ready" }, "Charge."] },
    ts_col_scribe: { keeper: L.holdArmor(1), auditor: L.fallenTwice() },
    ts_col_hound: { collar: L.scarred() },
    ts_col_call: { foreclose: L.op(["custom", "xFallenEnergy", { at: 3, n: 1 }], "Fallen 3: gain 1 more energy.") },
    ts_mar_bearer: { ragged: L.civAtk() },
    ts_mar_lancer: { outrider: L.alone(2) },
    ts_mar_marksman: { volley: L.rotAll() },
    ts_mar_raise: { rises: L.op(["custom", "xSpikeBonus", 2], "Spiked units gain 2 more Armor.") },
    ts_pit_sapper: { mine: L.paidAtk(3) },
    ts_pit_arbalist: { heavy: L.spiked() },
    ts_pit_mantlet: { iron: L.holdArmor(1) },
    ts_pit_barrage: { burning: L.op(["custom", "xRotAll", 1], "Every enemy unit gets Rot 1 more.") /* xRotAll, not X: the same effect twice in one card is only kept once */ },
    ts_sai_choir: { cantor: L.civAtk(), embers: L.fallenTwice() },
    ts_sai_penitent: { chained: L.alone(2) },
    ts_sai_toll: { final: L.op(["custom", "xFallenDraw", { at: 3, n: 1 }], "Fallen 3: draw a card.") },
    ts_rel_acolyte: { reliquarist: L.shatter() },
    ts_abt_brother: { elder: L.holdAtk(2), hush: L.alone(2) },
    ts_abt_vowkeeper: { sworn: L.spiked(), breaker: L.scarred() },
    ts_abt_herald: { silent: L.paidAtk(3) },
    ts_merc_merra: { trail: L.holdAtk(2) },
    ts_merc_hale: { surgeon: L.holdArmor(1) },
    ts_merc_gorm: { cleaver: L.scarred() },
    ts_boar_orders: { lockin: L.op(["custom", "xCATemp", { at: 4, n: 1 }], "Combined Arms (4): +1 more Attack this turn.") },
    ts_boar_tankard: { bottomless: L.op(["custom", "xFallenDraw", { at: 3, n: 1 }], "Fallen 3: draw a card.") },
    ts_boar_dog: { old: L.spiked() },
    ts_boar_brawler: { chair: L.alone(2) },
    ts_boar_cobbler: { master: L.holdArmor(1) },
    ts_pat_wagonguard: { strongbox: L.spiked(), paymaster: L.civAtk() },
    ts_pat_seal: { great: L.op(["custom", "xHoldTarget", 2], "It counts as holding its field 2 turns."), broken: L.op(["custom", "xScarTarget"], "It becomes Scarred.") },
    ts_pat_warrant: { dead: L.op(["custom", "xFallenEnergy", { at: 3, n: 1 }], "Fallen 3: gain 1 energy.") },
    ts_pat_crossbow: { marksman: L.holdAtk(2) },
    ts_pat_ledger: { name: L.op(["custom", "xPayDraw", 2], "Pay 2 health: draw 1 more.") },
    ts_pat_toll: { true: L.op(["custom", "xRotAllX", 1], "Every enemy unit gets Rot 1.") },
    ts_pat_ringer: { orsound: L.rotTurn() },
  };

  /* ════════ 3. apply ════════ */
  const X = (window.TS_RW_CUSTOM ??= {});
  X.xHoldTarget = (ctx, n) => { const t = ctx.target && ctx.target !== "commander" ? ctx.target : null; if (t) { t.tsHeld = (Number(t.tsHeld) || 0) + n; pop(t, true, "Held +" + n); } };
  X.xPayDraw = (ctx, n) => { window.tsPlaguePay?.(n, ctx); draw(1); };

  const kw = /^(Spiked|Shatter|Scarred|Charge|Maul|Hibernate)\./;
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
  function lean(b, p, [props, line]) {
    const targets = [cardUpgradePaths[b]?.[p], C["trained:" + b + ":" + p]].filter(Boolean);
    if (!targets.length) return false;
    for (const c of targets) {
      const { __op, ...flags } = props;
      if (__op) {
        if (!Array.isArray(c.rw?.ops)) continue;
        if (!c.rw.ops.some((o) => JSON.stringify(o) === JSON.stringify(__op))) c.rw = { ...c.rw, ops: [...c.rw.ops, __op] };
      }
      Object.assign(c, flags);
      c.text = addLine(c.text, line, flags);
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
