/* Tales of Tsaragor — js/game/97-broken-rares.js
   One rule-breaking rare for each of the twelve styles (2026-12-22). Part 97, loads before 55-ui-scale.js.

   Most rares are capped (+2, +3, up to 20). These aren't. Each one changes a rule for the rest of the
   battle, costs a whole turn to play, and Exhausts. They only make sense in a deck built for them.
   What is running is listed under your captain (.tsbk-on), and B.tsBig holds it. */
(function () {
  if (typeof C === "undefined" || !window.tsKw) return;
  const X = (window.TS_RW_CUSTOM ??= {});
  const K = (u) => u?.cardId || u?.id;
  const cd = (u) => C[K(u)] || {};
  const live = () => (B?.allies || []).filter((u) => u.hp > 0);
  const liveFoes = () => (B?.foes || []).filter((u) => u.hp > 0);
  const grow = (u, a = 0, h = 0) => { if (u) { u.atk += a; u.hp += h; u.max += h; } };
  const log = (t) => typeof addLog === "function" && addLog(t);
  const pop = window.tsKw.pop || (() => {});
  const isWolf = (u) => !!(cd(u).wolf || C[u?.id]?.wolf);
  const isBeast = (u) => !!(cd(u).beast || C[u?.id]?.beast);
  const isBear = (u) => (cd(u).subtype || C[u?.id]?.subtype) === "Bear";
  const isCiv = (u) => cd(u).role === "civilian";
  const on = (k) => !!B?.tsBig?.[k];
  const safe = (what, f) => { try { return f(); } catch (e) { console.warn("ts-broken " + what, e); } };

  /* ── the cards: [company, style, id, name, cost, text, borrowed picture, lore, extra] ── */
  const LIST = [
    [0, 0, "bk_band", "The Whole Damn Band", 3, "For the rest of the battle, every Deploy effect of yours happens twice. Exhaust.", "hornblower", "Drums, horns, a man with a goat. They play it once so the company moves, and once more because it was good."],
    [0, 1, "bk_everybody", "Everybody Fights", 2, "For the rest of the battle, whenever a Civilian of yours dies, all your other Civilians gain +1/+1. Exhaust.", "pitchfork_mob", "Bakers. Millers. The midwife. Nobody asked them to. Somebody had killed the baker."],
    [0, 2, "bk_nobody", "Nobody Moves", 3, "For the rest of the battle, at the start of your turn each ally gains +1 Attack for every turn it has held its field. Exhaust.", "unbroken_line", "Kael said it once, quietly. That was nine years ago. Some of them are still standing there."],
    [1, 0, "bk_drink", "Drink It All", 2, "For the rest of the battle, energy you don't have is paid in blood: 2 health each. Exhaust.", "apostle", "The cup was never empty. She checked. She checked all night."],
    [1, 1, "bk_pew", "The Empty Pew", 2, "For the rest of the battle, whenever a unit of yours dies, draw a card and gain 1 energy. Exhaust.", "martyr_reliquary", "Every morning there's one more empty seat. Every morning the singing gets louder."],
    [1, 2, "bk_spreads", "It Doesn't Stop", 3, "For the rest of the battle, when an enemy unit with Rot dies, all of its Rot spreads to every other enemy unit and hits their commander. Exhaust.", "pestilence", "They burned the house. Then the street. Then they burned the man who'd carried the torch."],
    [2, 0, "bk_wall", "The Wall Walks", 3, "For the rest of the battle, your units add their Armor to their Attack. Exhaust.", "iron_bastion", "You build a wall so it stays put. That's the whole point of a wall. Nobody had told this one."],
    [2, 1, "bk_one", "One Is Enough", 3, "Choose an ally. The others leave the field, and it gains all their Attack and Health. Whenever it kills this battle, it's ready again. Exhaust.", "nameless_champion", "'Send the others home,' he said. They thought he was being brave. He was being practical."],
    [2, 2, "bk_bury", "Bury Me Standing", 2, "For the rest of the battle, once each turn, every ally that would die stays at 1 Health and gains +2 Attack instead. Exhaust.", "the_unkillable", "The gravedigger's been twice. He's stopped bringing the shovel."],
    [3, 0, "bk_wind", "Blood on the Wind", 2, "For the rest of the battle, whenever a Wolf of yours kills, all your other Wolves are ready again. Exhaust.", "great_hunt", "One smells it. Then they all smell it. Then it's quiet for a while."],
    [3, 1, "bk_winter", "The Winter King", 3, "Double a bear's Attack and Health. Exhaust.", "oldbear", "It ate all autumn. Then it ate the hunters. Then it was winter, and it was still hungry."],
    [3, 2, "bk_master", "No Master", 3, "For the rest of the battle, the first time you deploy each kind of beast every turn, it's free and you draw a card. Exhaust.", "white_stag", "Someone cut the ropes in the night. Nobody was angry. Everybody looked at the dark a bit longer."],
  ];
  const RULE = { bk_band: "Every Deploy twice", bk_everybody: "Everybody fights", bk_nobody: "Nobody moves", bk_drink: "Blood for energy", bk_pew: "The empty pew", bk_spreads: "The Rot spreads", bk_wall: "The wall walks", bk_bury: "Bury me standing", bk_wind: "Blood on the wind", bk_master: "No master" };
  // the pictures (ChatGPT, 2026-12-22)
  const ART = {
    bk_band: "assets/08e6aca6c569.webp", bk_everybody: "assets/33fe6a4cea85.webp",
    bk_nobody: "assets/d48a4cd3beae.webp", bk_drink: "assets/b2cc6868d933.webp",
    bk_pew: "assets/a3d1d99b2e9f.webp", bk_spreads: "assets/3f4f4bf24e7d.webp",
    bk_wall: "assets/110680cd5502.webp", bk_one: "assets/bcc894af1ae0.webp",
    bk_bury: "assets/f3b125dda101.webp", bk_wind: "assets/ee0447c72a58.webp",
    bk_winter: "assets/cae91af0f068.webp", bk_master: "assets/267cea4bcb5d.webp",
  };
  for (const [co, st, id, name, cost, text, art, lore] of LIST) {
    const ops = id === "bk_one" ? [["custom", "bkOne"]] : id === "bk_winter" ? [["custom", "bkWinter"]] : [["custom", "bkRule", id]];
    spell(id, name, cost, text, "rwSpell", "rites", { company: co, target: id === "bk_one" ? "ally" : id === "bk_winter" ? "beast" : "none", rare: true, uncommon: false, rarity: "rare", exhaust: true, tsBroken: true, rw: { ops } });
    CARD_ART[id] = ART[id] || CARD_ART[art] || CARD_ART.veteran;
    CARD_LORE[id] = lore;
    if (!REWARDS[co].includes(id)) REWARDS[co].push(id);
    window.tsAddStyleCard?.(co, st, id);
  }
  window.TS_BROKEN = { list: LIST, on };
  // there is nothing to train on them
  const priorTrain = canTrainCard;
  window.canTrainCard = canTrainCard = function (id) { return C[id]?.tsBroken ? false : priorTrain.apply(this, arguments); };

  /* ── what they do ── */
  X.bkRule = (ctx, id) => {
    (B.tsBig ??= {})[id] = B.turn;
    log((C[id]?.name || "A new rule") + ": from now on, for the rest of the battle.");
  };
  X.bkOne = (ctx) => {
    const t = ctx.target;
    if (!t || t === "commander") return;
    const others = live().filter((u) => u !== t);
    let a = 0, h = 0;
    for (const u of others) {
      a += Math.max(0, u.atk); h += Math.max(0, u.hp);
      B.allies.splice(B.allies.indexOf(u), 1);
      if (u.id !== "free_recruit") B.discard.push(K(u));
    }
    grow(t, a, h);
    t.tsOneEnough = true;
    pop(t, true, "+" + a + "/+" + h);
    log("One Is Enough: " + (cd(t).name || "your unit") + " stands alone with +" + a + "/+" + h + ".");
  };
  X.bkWinter = (ctx) => {
    const t = ctx.target;
    if (!t || t === "commander") return;
    const a = Math.max(0, t.atk), h = t.hp;
    grow(t, a, h);
    pop(t, true, "Doubled");
    log("The Winter King: " + (cd(t).name || "the bear") + " is twice what it was.");
  };
  const priorAlly = allyTarget;
  window.allyTarget = allyTarget = function (i) {
    if (targeting && B?.hand?.[targeting.i] === "bk_winter" && B.allies[i] && !isBear(B.allies[i])) return toast("Choose a bear.");
    return priorAlly.apply(this, arguments);
  };

  // every Deploy twice
  const hasDeploy = (u) => { const c = cd(u); return !!(c.rw?.deploy || c.tsShot || window.tsKw.fxOf?.(u)?.deploy); };
  TS_EVENTS.on("unit:deployed", ({ unit: u }) => safe("deploy", () => {
    if (!on("bk_band") || !u || B.tsEchoing || !live().includes(u) || !hasDeploy(u)) return;
    window.tsWingsEcho?.(u);
  }));

  // deaths: Everybody Fights, The Empty Pew, It Doesn't Stop
  TS_EVENTS.on("unit:died", ({ unit: d, side }) => safe("death", () => {
    if (!B || !d) return;
    if (side === "ally") {
      if (on("bk_everybody") && isCiv(d)) live().filter((u) => u !== d && isCiv(u)).forEach((u) => { grow(u, 1, 1); pop(u, true, "+1/+1"); });
      if (on("bk_pew")) {
        const p = (B.tsPew?.turn === B.turn ? B.tsPew : (B.tsPew = { turn: B.turn, n: 0 }));
        if (p.n++ < 20) { B.energy++; draw(1); }
      }
    } else if (on("bk_spreads") && d.tsRot > 0) {
      const n = d.tsRot;
      liveFoes().filter((f) => f !== d).forEach((f) => window.tsAddRot?.(f, n));
      B.enemy -= n;
      log("It doesn't stop: Rot " + n + " spreads to every enemy, and their commander takes " + n + ".");
    }
  }));

  TS_EVENTS.on("turn:start", () => safe("turn", () => {
    if (!on("bk_nobody")) return;
    for (const u of live()) { const n = Number(u.tsHeld) || 0; if (n > 0) { grow(u, n); pop(u, true, "+" + n + " Attack"); } }
  }));

  // Drink It All: what energy can't cover, blood does. No Master: free beasts
  const freeBeast = (id) => on("bk_master") && !!C[id]?.beast && C[id].type === "unit" && !(B.tsFreeBeast?.turn === B.turn && B.tsFreeBeast.ids.includes(baseCardId(id)));
  const priorCost = battleCardCost;
  const fullCost = function (id) { return freeBeast(id) ? 0 : priorCost.apply(this, arguments); };
  const blood = (id) => {
    if (!on("bk_drink")) return 0;
    const short = fullCost(id) - Math.max(0, B.energy);
    return short > 0 && B.hp > short * 2 ? short * 2 : 0;
  };
  window.battleCardCost = battleCardCost = function (id) {
    const c = fullCost.apply(this, arguments);
    return blood(id) ? Math.max(0, B.energy) : c;
  };
  const priorPay = pay;
  window.pay = pay = function (i) {
    const id = B?.hand?.[i], price = id ? blood(id) : 0, free = id ? freeBeast(id) : false;
    const r = priorPay.apply(this, arguments);
    if (free) { const s = B.tsFreeBeast?.turn === B.turn ? B.tsFreeBeast : (B.tsFreeBeast = { turn: B.turn, ids: [] }); s.ids.push(baseCardId(id)); draw(1); }
    if (price) { log("Drink It All: " + C[id].name + " costs you " + price + " health."); window.tsPlaguePay?.(price); }
    return r;
  };
  // the card in your hand says what it will cost you in blood
  const priorHand = battleHandCard;
  window.battleHandCard = battleHandCard = function (id) {
    const h = priorHand.apply(this, arguments), n = B ? blood(id) : 0;
    return n ? h.replace(/<span class="cost[^"]*"[^>]*>[^<]*<\/span>/, `<span class="cost ts-cost-up tsbk-blood" title="${B.energy} energy and ${n} health">${fullCost(id)}</span>`) : h;
  };

  // The Wall Walks
  const priorAtk = effectiveAttack;
  window.effectiveAttack = effectiveAttack = function (u, foe = false) {
    const a = priorAtk.apply(this, arguments);
    return !foe && u && on("bk_wall") && B.allies.includes(u) ? a + (u.armor || 0) : a;
  };

  // kills: One Is Enough, Blood on the Wind
  const priorHit = hitEnemyWithDevour;
  window.hitEnemyWithDevour = hitEnemyWithDevour = function (attacker, enemy) {
    const before = enemy?.hp;
    const r = priorHit.apply(this, arguments);
    safe("kill", () => {
      if (!B || !(before > 0) || enemy.hp > 0 || !B.allies.includes(attacker) || attacker.hp <= 0) return;
      if (attacker.tsOneEnough) attacker.rwReadyPending = true;
      if (on("bk_wind") && isWolf(attacker)) live().filter((u) => u !== attacker && isWolf(u)).forEach((u) => { if (!u.ready) pop(u, true, "Again"); u.ready = true; });
    });
    return r;
  };

  // Bury Me Standing
  const priorClean = cleanup;
  window.cleanup = cleanup = function () {
    if (on("bk_bury")) safe("bury", () => {
      for (const u of B.allies) if (u.hp <= 0 && !u.sacrificed && !u.rwDeathDone && u.tsBuryTurn !== B.turn) {
        u.tsBuryTurn = B.turn; u.hp = 1; u.atk += 2; pop(u, true, "Standing");
      }
    });
    return priorClean.apply(this, arguments);
  };

  /* ── what's running, under your captain ── */
  TS_RENDER.battle.step("ts-broken-rules", {
    after() {
      const v = document.querySelector("#app section.battle .player-vitals");
      if (!v) return;
      const ids = Object.keys(B?.tsBig || {}).filter((k) => RULE[k] || C[k]?.tsRule);
      let el = v.querySelector(".tsbk-on");
      if (!ids.length) { el?.remove(); return; }
      if (!el) { el = document.createElement("div"); el.className = "tsbk-on"; v.appendChild(el); }
      const h = ids.map((k) => `<span title="${C[k].text.replace(/"/g, "&quot;")}">${RULE[k] || C[k].tsRule}</span>`).join("");
      if (el.innerHTML !== h) el.innerHTML = h;
    },
  });
})();
/* ── end ts-broken-rares ── */
