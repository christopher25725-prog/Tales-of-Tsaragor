/* Tales of Tsaragor — js/game/98-black-wagon.js
   The Black Wagon: somewhere to spend real money (2026-12-19). Part 98, loads before 55-ui-scale.js.

   Once per act, one ordinary road event becomes the Black Wagon (a ⚜ on the map, fog never hides
   her). Old Mother Vey sells what nobody else will:
     · two Black Wagon cards: strong, strange, and only ever sold here (8 in all);
     · a sealed reliquary, a gamble: one of her own trinkets (5 in all, only here), a rare
       trinket, a common one, or nothing but a rat;
     · nothing she sells is cheap, and her prices rise a quarter each act.
   Leaving costs nothing. You can buy as much as you can carry. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const price = (n) => Math.round((n * (1 + 0.25 * (R?.act || 0))) / 5) * 5;
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  // the pictures (ChatGPT, 2026-12-19)
  const ART = (window.TS_WAGON_ART = Object.assign({
    scene: "assets/499dad9c9d46.webp", vey: "assets/f2777eca1aa1.webp",
    ts_bw_gilded: "assets/20da4e1feb14.webp", ts_bw_drum: "assets/d7df50065369.webp",
    ts_bw_thunder: "assets/77f5ed09fa05.webp", ts_bw_finger: "assets/a70903bb3c4b.webp",
    ts_bw_contract: "assets/0f436e80320e.webp", ts_bw_clapper: "assets/7c48d128b462.webp",
    ts_bw_ferry: "assets/5b2d546de224.webp", ts_bw_gauntlet: "assets/3da12af002a6.webp",
    t_ts_bw_seal: "assets/616e69b4e4c4.webp", t_ts_bw_bell: "assets/3f45e8f72f5d.webp",
    t_ts_bw_hook: "assets/f13132c08565.webp", t_ts_bw_ring: "assets/ea02d993ee55.webp",
    t_ts_bw_die: "assets/6cce504dd7bb.webp",
    ts_hired_blade: "assets/fd9480462706.webp",
  }, window.TS_WAGON_ART || {}));
  const SCENE = () => ART.scene || "assets/de1c0fe84a6c.webp";
  SPK.vey = { name: "Mother Vey", img: ART.vey, zoom: true };

  /* ── the cards ── */
  const rwSpellDef = (id, name, cost, text, rw, extra = {}) => {
    spell(id, name, cost, text, "rwSpell", "rites", { rw, tsWagon: true, eventOnly: true, rare: true, ...extra });
  };
  troop("ts_hired_blade", "Hired Blade", 3, 4, 5, "soldier", "infantry", { tsWagon: true, eventOnly: true, text: "A sellsword. Paid by the fight." });
  troop("ts_bw_gilded", "Gilded Mercenary", 4, 5, 7, "soldier", "infantry", { guard: true, tsWagon: true, eventOnly: true, rare: true, rw: { deploy: [["armorSelf", 3]] }, text: "Guard. Arrives wearing 3 Armor." });
  troop("ts_bw_drum", "War Drum of Kessmark", 2, 1, 6, "soldier", "support", { tsWagon: true, eventOnly: true, rare: true, rw: { turn: [["tempAllies", 1]] }, text: "Turn start: your other units gain +1 Attack this turn." });
  rwSpellDef("ts_bw_thunder", "Bottled Thunder", 2, "Deal 3 damage to every enemy. Exhaust.", { target: "none", ops: [["hitAll", 3]] }, { exhaust: true });
  rwSpellDef("ts_bw_finger", "The Saint's Stolen Finger", 1, "Fully heal every ally. Draw a card. Exhaust.", { target: "none", ops: [["healAll", "full"], ["draw", 1]] }, { exhaust: true });
  rwSpellDef("ts_bw_contract", "A Contract in Blood", 0, "Lose 4 health. Gain 2 energy and draw 2 cards.", { target: "none", ops: [["loseHp", 4], ["energy", 2], ["draw", 2]] });
  rwSpellDef("ts_bw_clapper", "Orsound's Spare Clapper", 2, "Deal 8 damage to the enemy commander. Exhaust.", { target: "none", ops: [["hitCommander", 8]] }, { exhaust: true });
  rwSpellDef("ts_bw_ferry", "The Ferryman's Coin", 2, "Summon two Hired Blades. Exhaust.", { target: "none", ops: [["summon", "ts_hired_blade", 2]] }, { exhaust: true });
  rwSpellDef("ts_bw_gauntlet", "Helion's Spare Gauntlet", 1, "Give an ally +3 Attack and +3 Health for this battle.", { ops: [["growTarget", 3, 3]] }, { target: "ally" });
  const CARDS = ["ts_bw_gilded", "ts_bw_drum", "ts_bw_thunder", "ts_bw_finger", "ts_bw_contract", "ts_bw_clapper", "ts_bw_ferry", "ts_bw_gauntlet"];
  const COST = { ts_bw_gilded: 140, ts_bw_drum: 120, ts_bw_thunder: 130, ts_bw_finger: 110, ts_bw_contract: 120, ts_bw_clapper: 100, ts_bw_ferry: 120, ts_bw_gauntlet: 100 };
  const LORE = {
    ts_hired_blade: "Paid by the fight, not the oath. Fights well enough. Leaves on time.",
    ts_bw_gilded: "Somebody's gold armour, on somebody else. Vey doesn't say whose. He doesn't either.",
    ts_bw_drum: "Kessmark lost the war, but nobody ever beat their drummers. Vey bought the drum off the last one. He wanted it back. She said no.",
    ts_bw_thunder: "Corked in a storm over the Ashen March. Don't shake it. Don't hold it too long. Don't ask what she paid for the storm.",
    ts_bw_finger: "The abbey says it's still on the Saint's hand. The abbey also says a lot of things.",
    ts_bw_contract: "Read the small print. There is no small print. That's the frightening part.",
    ts_bw_clapper: "It fell out of a bell the night the abbey went quiet. It still wants to ring something.",
    ts_bw_ferry: "One coin, two blades, a short crossing. The ferryman never brings anyone back.",
    ts_bw_gauntlet: "Helion had two. He only needed one. Vey found the other one in a ditch, still warm.",
  };
  for (const id of ["ts_hired_blade", ...CARDS]) {
    if (typeof CARD_LORE !== "undefined") CARD_LORE[id] = LORE[id];
    CARD_ART[id] = ART[id] || CARD_ART[id] || CARD_ART.ts_pat_knife || CARD_ART.veteran;
  }

  /* ── her trinkets ── */
  const TR = {
    ts_bw_seal: ["Wren's Spare Seal", "Gain 1 extra energy on each of your first two turns of a battle."],
    ts_bw_bell: ["A Bell Without a Tongue", "After each battle you win, heal 5 health."],
    ts_bw_hook: ["The Collector's Hook", "Whenever an enemy unit dies, deal 1 damage to the enemy commander."],
    ts_bw_ring: ["Draghul's Thumb-Ring", "Your units deploy with +1 Attack."],
    ts_bw_die: ["The Loaded Die", "Every victory pays 20 extra gold."],
  };
  const TLORE = {
    ts_bw_seal: "Pressed into wax, it opens doors that were already locked for you.",
    ts_bw_bell: "It can't ring. It hums, though, after a fight. Your wounds like the hum.",
    ts_bw_hook: "Every corpse a coin. The Collector always did his sums that way.",
    ts_bw_ring: "Too big for any human thumb. It fits yours anyway. Don't think about that.",
    ts_bw_die: "It rolls six. It always rolls six. Vey used it to win the wagon.",
  };
  for (const [id, [name, text]] of Object.entries(TR)) {
    T[id] = Object.assign(T[id] || {}, { name, text, rare: true, eventOnly: true, pool: "wagon", tsWagon: true });
    if (typeof RELIC_LORE !== "undefined") RELIC_LORE[id] = TLORE[id];
    if (typeof PORTRAIT_ART !== "undefined") PORTRAIT_ART["t_" + id] = ART["t_" + id] || PORTRAIT_ART["t_" + id] || PORTRAIT_ART.t_blackcoin || PORTRAIT_ART.t_charm;
  }
  const own = (id) => !!R?.trinkets?.includes(id);
  TS_EVENTS.on("turn:start", ({ turn }) => { if (B && own("ts_bw_seal") && (turn === 1 || turn === 2)) B.energy += 1; });
  TS_EVENTS.on("battle:won", () => {
    if (!R) return;
    if (own("ts_bw_bell")) R.hp = Math.min(R.max, R.hp + 5);
    if (own("ts_bw_die")) R.gold += 20;
  });
  TS_EVENTS.on("unit:died", ({ side }) => { if (B && side === "foe" && own("ts_bw_hook")) B.enemy = Math.max(0, B.enemy - 1); });
  TS_EVENTS.on("unit:deployed", ({ unit }) => { if (unit && own("ts_bw_ring") && !unit.tsBwRing) { unit.tsBwRing = true; unit.atk += 1; } });

  /* ── where she turns up: one road event per act ── */
  TS_EVENTS.on("map:shown", () => {
    if (!R?.route || R.tsPrologue || screen !== "map") return;
    const key = "a" + R.act;
    const W = (R.tsWagon ||= {});
    const had = W[key] && R.route.flat().some((x) => x.id === W[key] && x.tsBlackWagon);
    if (!(key in W) || (W[key] && !had)) {
      const n = shuffle(R.route.flat().filter((x) => !x.done && !x.fog && x.type === "event" && x.row > R.row && x.row < R.route.length - 1 && !x.monster && !x.tsRite && !x.dstop && !Object.keys(x).some((k) => /^ts[A-Z]/.test(k))))[0];
      W[key] = n ? n.id : null;
      if (n) { n.tsBlackWagon = true; try { save(); } catch (e) {} }
    }
    // mark it on the chart
    document.querySelectorAll(".campaign-parchment .campaign-node").forEach((btn) => {
      const id = (btn.getAttribute("onclick") || "").match(/travel\('([^']+)'\)/)?.[1];
      const n = id && R.route.flat().find((x) => x.id === id);
      if (!n?.tsBlackWagon || n.done || n.fog) return;
      const m = btn.querySelector(".campaign-marker"), nm = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = "⚜";
      if (nm) nm.textContent = "Black Wagon";
      btn.title = "The Black Wagon — rare wares, dear prices";
      btn.classList.add("tsbw-node");
    });
  });

  /* ── the stop ── */
  const priorShow = window.showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (!a?.tsBlackWagon || a.type !== "event") return priorShow.apply(this, arguments);
    header();
    screen = "stop";
    if (!a.tsBw) {
      a.tsBw = { cards: shuffle(CARDS).slice(0, 2), sold: [], box: 0 };
      try { save(); } catch (e) {}
    }
    draw();
    if (!a.tsBwHello) {
      a.tsBwHello = true;
      const first = !TS_STORE.get("story").veyMet;
      if (first) TS_STORE.update("story", (s) => { s.veyMet = Date.now(); });
      setTimeout(() => say(first ? [
        ["narrator", "A wagon by the road, painted black, with no horse that I can see. Lanterns on poles. Something in a cage that might be a bird."],
        ["vey", "Customers! Real ones, with real purses. Come closer, captain. I don't bite. The cage does."],
        ["vey", "Nothing here is cheap and nothing here is fair. That's how you know it's good. Look all you like. Looking's free. Touching costs."],
      ] : [["vey", rnd(["Back again. The purse is heavier. I can always tell.", "You again! I saved you the cursed ones. I mean the good ones.", "Look, don't touch. Then touch, and pay.", "Everything's for sale, captain. Even the wagon. Even me. Not you, though. You're not worth much yet."])]]), 300);
    }
    TS_EVENTS.emit?.("stop:shown", { type: "wagon" });
  };

  function draw() {
    const a = R.active, w = a.tsBw;
    const cards = w.cards.map((id) => {
      const sold = w.sold.includes(id), cost = price(COST[id]);
      return `<div class="tsbw-ware${sold ? " sold" : ""}">${card(id)}<button onclick="tsBwBuy('${id}')" ${sold || R.gold < cost ? "disabled" : ""}>${sold ? "Sold" : `${cost} gold`}</button></div>`;
    }).join("");
    const box = price(70 + 30 * w.box);
    $("#app").innerHTML =
      `<section class="journey-stop tsbw" style="background-image:linear-gradient(90deg, rgba(8,6,5,.93) 0%, rgba(8,6,5,.8) 50%, rgba(8,6,5,.3) 100%), url('${SCENE()}')"><div class="tsbw-in">` +
      `<small>THE BLACK WAGON · MOTHER VEY · ACT ${R.act + 1}</small><h1>Nothing here is cheap.</h1>` +
      `<p class="tsbw-purse">◈ <b>${R.gold}</b> gold</p>` +
      `<h2>Under the cloth</h2><div class="tsbw-wares">${cards}</div>` +
      `<h2>A sealed reliquary</h2><div class="tsbw-box"><div><p>Lead-sealed, heavy, and it rattles. Could be one of her own pieces. Could be a rat.</p><i>Her own trinket 1 in 5 · a rare one 2 in 5 · a common one · or nothing much</i></div>` +
      `<button onclick="tsBwBox()" ${R.gold < box ? "disabled" : ""}>Break the seal · ${box} gold</button></div>` +
      `<div class="actions"><button class="primary" onclick="tsBwLeave()">Leave the wagon →</button></div></div></section>`;
  }
  window.tsBwBuy = function (id) {
    const a = R?.active, w = a?.tsBw, cost = price(COST[id]);
    if (!w || w.sold.includes(id) || R.gold < cost) return;
    R.gold -= cost;
    w.sold.push(id);
    R.deck.push(id);
    try { discover(id); } catch (e) {}
    R.journal.push(`Bought ${C[id].name} from the Black Wagon (−${cost} gold).`);
    save();
    draw();
    header();
    say([["vey", rnd(["Pleasure. Mostly mine.", "No refunds. No returns. No complaints, not that anyone's ever been left to make one.", "Look after it. It won't look after you.", "Good choice. They're all good choices. Some are just more expensive."])]]);
  };
  window.tsBwBox = function () {
    const a = R?.active, w = a?.tsBw, cost = price(70 + 30 * (w?.box || 0));
    if (!w || R.gold < cost) return;
    R.gold -= cost;
    w.box++;
    const r = Math.random();
    const mine = Object.keys(TR).filter((k) => !own(k));
    const pool = (p) => Object.keys(T).filter((k) => T[k].pool === p && !T[k].retired && !own(k));
    let got = null, line;
    if (r < 0.2 && mine.length) { got = rnd(mine); line = "Oh. Oh, that one. I didn't mean to sell that one. Well. A deal's a deal."; }
    else if (r < 0.6 && pool("rare").length) { got = rnd(pool("rare")); line = "Something good. Don't look so surprised. I only sell good things. Expensively."; }
    else if (r < 0.9 && pool("common").length) { got = rnd(pool("common")); line = "Well, it's not nothing. It's nearly nothing. It's something."; }
    if (got) {
      R.trinkets.push(got);
      M.seenTrinkets = M.seenTrinkets || [];
      if (!M.seenTrinkets.includes(got)) M.seenTrinkets.push(got);
      R.journal.push(`Broke a sealed reliquary at the Black Wagon: ${T[got].name} (−${cost} gold).`);
    } else {
      R.hp = Math.max(1, R.hp - 3);
      R.gold += 10;
      R.journal.push(`Broke a sealed reliquary at the Black Wagon: a rat (−${cost} gold, −3 health).`);
      line = "A rat! Ha! Well, he bit you, so he's yours now. Here, ten back. I'm not a monster.";
    }
    save();
    draw();
    header();
    if (got) modal(`<h2>${T[got].tsWagon ? "One of Vey's own" : "From the reliquary"}</h2><div class="trinket-grid">${trinketCard(got)}</div><p><i>“${esc(line)}”</i></p><div class="actions"><button class="primary" onclick="closeModal()">Keep it</button></div>`, true);
    else say([["vey", line]]);
  };
  window.tsBwLeave = function () {
    const a = R?.active;
    if (!a?.tsBlackWagon) return;
    say([["vey", rnd(["Come back richer.", "Mind the road. The road doesn't mind you.", "Same wagon, next act. I'll know you by the purse."])]], () => completeStop());
  };

  // the Codex lists her cards and trinkets with the others; the bot just leaves
  window.TS_WAGON = { CARDS, TR, COST };
})();
/* ── end ts-black-wagon ── */
