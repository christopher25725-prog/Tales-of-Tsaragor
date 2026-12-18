/* ════════════════════════════════════════════════════════════════════
   ts-style-answers — the road answers how you fight
   1. Answers: word of your company's way of fighting travels ahead of you. In elite and
      boss fights (and now and then in a road fight from Act II), the enemy has hired one
      unit built against your strongest style: a Siege Ram for a held line, a Cauterizer
      for Rot, an Armour-Breaker for Spiked walls… Beat it for 10 gold. Twelve answers,
      one per style. They only push back; the fight stays winnable with any deck.
   2. Achievements for the twelve styles (a feat for each) and for the answers.
   The Codex's style filter and style line live in 42-codex-tabs.js.
   First draft (2026-12-16).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof C === "undefined" || typeof enemy !== "function") return;
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const log = (t) => typeof addLog === "function" && addLog(t);
  const pop = window.tsKw?.pop || (() => {});
  const nm = (u) => cd(u).name || "Your unit";
  const adj = (u) => live().filter((x) => x !== u && Math.abs((x.slot ?? -9) - (u.slot ?? 9)) === 1);
  const alone = (u) => (window.tsAlone ? window.tsAlone(u) : !adj(u).length);
  const isWolf = (u) => !!cd(u).wolf;
  const isBear = (u) => cd(u).subtype === "Bear";
  const story = () => TS_STORE.get("story");

  /* ════════ 1. the twelve answers (company, style) ════════ */
  const ANSWERS = [
    ["ts_ans_breaker", 0, 0, "Order-Breaker", "Whenever you deploy a unit whose role isn't on the field yet, it takes 2 damage.", "ts_gold_keeper", "Someone told him you field one of everything. He brought a pole for each."],
    ["ts_ans_reaver", 0, 1, "Press-Gang Reaver", "Deals +3 damage to Civilians.", "marauder", "He takes farmers for a living. Yours look like farmers."],
    ["ts_ans_ram", 0, 2, "Siege Ram", "Start of the enemy turn: shoves the unit across from it into another empty field. Its Hold starts again.", "ashpike", "Built for gates. A line of men is a gate that bleeds."],
    ["ts_ans_leech", 1, 0, "Blood-Leech", "Whenever you pay health, it heals that much and gains +1 Attack.", "ts_crim_fever", "It drinks what you spend. Every rite you bleed for feeds it."],
    ["ts_ans_taker", 1, 1, "Corpse-Taker", "Whenever one of your units dies, it gains +1/+1.", "ts_gold_exec", "Your dead are his wages. He has never been so well paid."],
    ["ts_ans_cautery", 1, 2, "Cauterizer", "Start of the enemy turn: burns all Rot off itself and the units beside it.", "ts_crim_afflicted", "Hot iron, held to the wound. Rot doesn't take where he's been."],
    ["ts_ans_armourbreak", 2, 0, "Armour-Breaker", "Its attacks strip all Armor before they land, so Spiked never hurts it.", "ts_gold_lancer", "A hammer on a long haft, made for one thing: plate."],
    ["ts_ans_flanker", 2, 1, "Flanker", "Deals double damage to units with no ally beside them.", "asharcher", "He goes for whoever stands alone. In your company, that's everyone."],
    ["ts_ans_headsman", 2, 2, "Headsman", "Deals +3 damage to wounded units.", "ts_gold_exec", "The ones who won't stay down get his attention first."],
    ["ts_ans_wolfspear", 3, 0, "Wolf-Spear", "Each Wolf that attacks it takes 2 damage.", "ashpike", "A boar-spear with a crossbar, so the pack can't run up the shaft."],
    ["ts_ans_baiter", 3, 1, "Bear-Baiter", "Takes half damage from Bears.", "warhound", "Chains, dogs and a long stick. He's done this in a pit for money."],
    ["ts_ans_spears", 3, 2, "Spear-Setter", "Your units that arrived this turn take 3 damage when they attack it.", "ashpike", "Spears set in the ground, points out. Charge into that, if you like."],
  ];
  const BY = Object.fromEntries(ANSWERS.map((a) => [a[0], a]));
  // their own pictures (2026-12-18); before that they borrowed a soldier's
  const OWN_ART = {
    ts_ans_breaker: "418bf2ea0ac9", ts_ans_reaver: "f476532e69fb", ts_ans_ram: "abdc9a99c053", ts_ans_leech: "92afd22cbc4d",
    ts_ans_taker: "fb6a41dea660", ts_ans_cautery: "aa0eb55daaac", ts_ans_armourbreak: "fb7288baa640", ts_ans_flanker: "0696931ea813",
    ts_ans_headsman: "0ba74e1c6eae", ts_ans_wolfspear: "439f13d74417", ts_ans_baiter: "f33fe21733e0", ts_ans_spears: "fe07dcc8ac60",
  };
  for (const [id, , , name, text, art, lore] of ANSWERS) {
    enemy(id, name, 3, 6, "soldier", { text, tsAnswer: true });
    if (typeof CARD_ART !== "undefined") CARD_ART[id] = OWN_ART[id] ? "assets/" + OWN_ART[id] + ".webp" : CARD_ART[art] || CARD_ART[id];
    if (typeof CARD_LORE !== "undefined") CARD_LORE[id] = lore;
  }
  window.tsAnswers = ANSWERS;
  const has = (id) => liveFoes().some((f) => f.id === id);
  const all = (id) => liveFoes().filter((f) => f.id === id);

  // which answer: the strongest style of your deck (the reward screen's count)
  function pick() {
    const lean = window.tsStyleLean?.();
    if (!R || !lean || lean.top < 0) return null;
    return ANSWERS.find((a) => a[1] === R.company && a[2] === lean.top) || null;
  }
  TS_EVENTS.on("battle:start", () => {
    const a = R?.active;
    if (!B || !a || R.tsPrologue || B.tsAnswerDone) return;
    B.tsAnswerDone = true;
    const big = a.type === "elite" || a.type === "boss" || !!B.tsBoss;
    if (!big && !(R.act >= 1 && Math.random() < 0.3)) return;
    const ans = pick();
    if (!ans) return;
    const slot = [2, 3, 1, 4, 0, 5].find((i) => !B.foes.some((f) => f.hp > 0 && f.slot === i));
    if (slot === undefined) return;
    const u = unit(ans[0]);
    const act = Math.max(0, Math.min(2, R.act || 0));
    u.atk += act; u.hp += act * 3; u.max = (u.max || u.hp) + act * 3;
    u.slot = slot;
    u.tsArrived = B.turn;
    B.foes.push(u);
    const style = window.tsStyleLean?.().names?.[ans[2]] || "your way of fighting";
    log("THE ROAD ANSWERS: word of your " + style + " went ahead of you. They hired " + (/^[AEIOU]/.test(ans[3]) ? "an " : "a ") + ans[3] + ".");
    renderBattle();
  });
  // beating one
  TS_EVENTS.on("unit:died", ({ unit: u, side } = {}) => {
    if (!B || !u) return;
    if (side === "foe" && BY[u.id]) {
      R.gold = (R.gold || 0) + 10;
      log(BY[u.id][3] + " falls: 10 gold for your trouble.");
      TS_STORE.update("story", (s) => { (s.answers ||= {})[u.id] = (s.answers[u.id] || 0) + 1; });
      window.tsCheckAchievements?.();
    }
    // the Corpse-Taker grows on your dead
    if (side === "ally") all("ts_ans_taker").forEach((t) => { t.atk += 1; t.hp += 1; t.max = (t.max || t.hp) + 1; pop(t, false, "+1/+1"); });
  });

  // your deploys: the Order-Breaker; remember who arrived this turn (Spear-Setter)
  TS_EVENTS.on("unit:deployed", ({ unit: u } = {}) => {
    if (!B || !u || !B.allies.includes(u)) return;
    u.tsArrTurn = B.turn;
    try {
      const role = cd(u).role;
      if (has("ts_ans_breaker") && role && !live().some((x) => x !== u && cd(x).role === role)) {
        tsDamageUnit(u, 2);
        pop(u, true, "−2");
        log("The Order-Breaker punishes a new role: " + nm(u) + " takes 2.");
      }
    } catch (e) {}
  });

  // paying health: the Blood-Leech
  if (typeof window.tsPlaguePay === "function") {
    const priorPay = window.tsPlaguePay;
    window.tsPlaguePay = function (n) {
      const r = priorPay.apply(this, arguments);
      try { all("ts_ans_leech").forEach((l) => { l.hp = Math.min(l.max || l.hp + n, l.hp + (n || 0)); l.atk += 1; pop(l, false, "Feeds"); }); } catch (e) {}
      return r;
    };
  }

  // start of the enemy turn: the Siege Ram, the Cauterizer
  if (typeof window.tsEnemyTurnStart === "function") {
    const priorTurn = window.tsEnemyTurnStart;
    window.tsEnemyTurnStart = function () {
      const r = priorTurn.apply(this, arguments);
      try {
        for (const ram of all("ts_ans_ram")) {
          const t = live().find((x) => x.slot === ram.slot);
          if (!t) continue;
          const free = [0, 1, 2, 3, 4, 5].filter((s) => !B.allies.some((x) => x.hp > 0 && x.slot === s));
          if (free.length) t.slot = free.sort((a, b) => Math.abs(b - t.slot) - Math.abs(a - t.slot))[0];
          t.tsHeld = 0; t.tsHeldSlot = t.slot;
          pop(t, true, "Shoved");
          log("The Siege Ram shoves " + nm(t) + (free.length ? " into field " + (t.slot + 1) : " back on its heels") + ". Its Hold starts again.");
        }
        for (const c of all("ts_ans_cautery"))
          for (const f of liveFoes()) if ((f === c || Math.abs(f.slot - c.slot) === 1) && f.tsRot > 0) { f.tsRot = 0; pop(f, false, "Cauterized"); }
      } catch (e) { console.warn("ts-answers enemy turn", e); }
      return r;
    };
  }

  // enemies hitting your units: Reaver, Armour-Breaker, Flanker, Headsman
  if (typeof hitAllyFromEnemy === "function") {
    const priorHitAlly = hitAllyFromEnemy;
    hitAllyFromEnemy = function (attacker, target, damage) {
      try {
        if (attacker && target && BY[attacker.id]) {
          if (attacker.id === "ts_ans_armourbreak" && target.armor) { target.armor = 0; pop(target, true, "Armor broken"); }
          let d = damage;
          if (attacker.id === "ts_ans_reaver" && cd(target).role === "civilian") d += 3;
          if (attacker.id === "ts_ans_flanker" && alone(target)) d *= 2;
          if (attacker.id === "ts_ans_headsman" && target.hp < (target.max || target.hp)) d += 3;
          if (d !== damage) return priorHitAlly.call(this, attacker, target, d);
        }
      } catch (e) {}
      return priorHitAlly.apply(this, arguments);
    };
    window.hitAllyFromEnemy = hitAllyFromEnemy;
  }

  // your units hitting them: Wolf-Spear, Bear-Baiter, Spear-Setter
  if (typeof hitEnemyWithDevour === "function") {
    const priorHit = hitEnemyWithDevour;
    hitEnemyWithDevour = function (attacker, en, amount) {
      let n = amount;
      try {
        if (attacker && en && B?.allies?.includes(attacker)) {
          if (en.id === "ts_ans_baiter" && isBear(attacker)) n = Math.ceil(n / 2);
          if (en.id === "ts_ans_wolfspear" && isWolf(attacker)) { tsDamageUnit(attacker, 2); log("The Wolf-Spear catches " + nm(attacker) + " for 2."); }
          if (en.id === "ts_ans_spears" && attacker.tsArrTurn === B.turn) { tsDamageUnit(attacker, 3); log(nm(attacker) + " runs onto the set spears: 3 damage."); }
        }
      } catch (e) {}
      return priorHit.call(this, attacker, en, n);
    };
    window.hitEnemyWithDevour = hitEnemyWithDevour;
  }

  /* ════════ 2. the twelve feats and their achievements ════════ */
  const FEATS = [
    ["st_arms", 0, "All Five Arms", "Have all five roles on the field at once.", () => (window.tsWingsRoles?.() || 0) >= 5, "⚔"],
    ["st_levy", 0, "The Whole Village", "Have five Civilians on the field at once.", () => live().filter((u) => cd(u).role === "civilian").length >= 5, "⚒"],
    ["st_drill", 0, "Rooted", "Have a unit hold its field for six turns.", () => live().some((u) => (Number(u.tsHeld) || 0) >= 6), "▣"],
    ["st_blood", 1, "Paid in Full", "Pay 20 health in blood in one battle.", () => (window.tsPlaguePaid?.() || 0) >= 20, "♥"],
    ["st_martyr", 1, "A Field of Graves", "Reach Fallen 8 in one battle.", () => (window.tsPlagueFallen?.() || 0) >= 8, "✝"],
    ["st_rot", 1, "Rotten to the Core", "Put Rot 10 on a single enemy unit.", () => liveFoes().some((f) => (Number(f.tsRot) || 0) >= 10), "☣"],
    ["st_iron", 2, "Walking Fortress", "Have a unit carry 15 Armor.", () => live().some((u) => (u.armor || 0) >= 15), "⛨"],
    ["st_lone", 2, "Hang Them High", "Have a unit carry five Trophies.", () => live().some((u) => (Number(u.tsTrophy) || 0) >= 5), "☠"],
    ["st_undying", 2, "Too Stubborn to Die", "Have a unit carry six Scars.", () => live().some((u) => (Number(u.tsScars) || 0) >= 6), "✚"],
    ["st_pack", 3, "The Full Pack", "Have five Wolves on the field at once.", () => live().filter(isWolf).length >= 5, "ᚹ"],
    ["st_bear", 3, "Every Lesson", "Have a Bear that knows Maul, Trample, Hibernate and Roar at once.", () => live().some((u) => isBear(u) && ["maul", "trample", "hibernate", "roar"].every((m) => window.tsBearMove?.(u, m))), "ᛒ"],
    ["st_wild", 3, "Stampede", "Deploy four beasts in a single turn.", () => (B?.tsEBeastTurn?.[B.turn] || 0) >= 4, "➶"],
  ];
  TS_EVENTS.on("unit:deployed", ({ unit: u } = {}) => {
    if (!B || !u || !B.allies.includes(u)) return;
    if (cd(u).beast || cd(u).role === "beast") (B.tsEBeastTurn ??= {})[B.turn] = (B.tsEBeastTurn[B.turn] || 0) + 1;
  });
  let gotCache = null;
  function feats() {
    if (!B || !R || R.tsPrologue) return;
    const got = (gotCache ??= story().styleFeats || {});
    const fresh = FEATS.filter(([id, , , , test]) => { if (got[id]) return false; try { return !!test(); } catch (e) { return false; } });
    if (!fresh.length) return;
    TS_STORE.update("story", (s) => { s.styleFeats ||= {}; for (const f of fresh) s.styleFeats[f[0]] = Date.now(); gotCache = { ...s.styleFeats }; });
    window.tsCheckAchievements?.();
  }
  for (const ev of ["unit:deployed", "turn:start", "cleanup:done"]) TS_EVENTS.on(ev, () => { try { feats(); } catch (e) {} });
  if (typeof window.tsPlaguePay === "function") {
    const priorPay2 = window.tsPlaguePay;
    window.tsPlaguePay = function () { const r = priorPay2.apply(this, arguments); try { feats(); } catch (e) {} return r; };
  }

  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    for (const [id, co, name, text, , sym] of FEATS)
      ACH.push([id, "Styles", name, text + " (" + (typeof CO !== "undefined" ? CO[co].name : "") + ")", () => !!story().styleFeats?.[id], sym]);
    const beaten = () => Object.keys(story().answers || {}).filter((k) => BY[k]).length;
    ACH.push(
      ["st_styles4", "Styles", "Four Ways to Fight", "Earn four style feats.", () => Object.keys(story().styleFeats || {}).length >= 4, "✦", () => [Math.min(Object.keys(story().styleFeats || {}).length, 4), 4]],
      ["st_styles12", "Styles", "Master of Every Style", "Earn all twelve style feats.", () => FEATS.every((f) => story().styleFeats?.[f[0]]), "✷", () => [FEATS.filter((f) => story().styleFeats?.[f[0]]).length, 12]],
      ["ans_first", "Styles", "They Saw You Coming", "Beat an enemy hired to answer your style.", () => beaten() >= 1, "⚑"],
      ["ans_all", "Styles", "No Answer for You", "Beat all twelve answers.", () => beaten() >= 12, "♛", () => [beaten(), 12]],
    );
  }
})();
