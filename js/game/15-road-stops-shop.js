/* Tales of Tsaragor — js/game/15-road-stops-shop.js
   Decision stops on the road (roads v3) and the travelling merchant v2.
   Part 15 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 21474–21947 of js/game.js. */
/* ── ts-road-stops: decision stops on the road (roads v3) ──
   Each is a small trade-off. A stop can turn into a fight (forcing the toll
   bridge, getting caught cheating, the wagon's owners coming back). */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const A = () => R?.active;
  const live = () => A() && A().dstop && A().type === "event" && !A().tsRite && !A().monster;
  const btn = (label, js, off) => `<button onclick="${js}" ${off ? "disabled" : ""}>${label}</button>`;
  const hurt = (n) => (R.hp = Math.max(1, R.hp - n));
  const canPay = (g) => R.gold >= g;
  function view(label, title, text, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML = stopHTML(label, title, text, actions, "road-stop-scene tsr-dstop tsr-ds-" + (R.active?.dstop || "") + " act-" + (R.act + 1));
  }
  function done(text) {
    A().dstopDone = text;
    save();
    render();
  }
  function fight(mod, extra = {}) {
    Object.assign(A(), { type: "battle", mod, fog: false, dstopFight: A().dstop }, extra);
    save();
    beginBattle();
  }
  // what a stop has to offer is rolled once: closing the window and coming back shows the same cards
  window.tsStopOffer = function (key, roll) {
    const a = A();
    if (!a) return roll();
    const all = (a.tsOffers ??= {});
    if (!all[key]) { const o = roll(); if (Array.isArray(o) && !o.length) return o; all[key] = o; save(); }
    return all[key];
  };
  function picker(title, ids, onpick, note = "") {
    window.__tsRoadPick = onpick;
    modal(
      "<h2>" + esc(title) + "</h2>" + (note ? "<p>" + esc(note) + "</p>" : "") + '<div class="grid">' +
        ids.map((id) => `<button type="button" class="unit-button" onclick="tsRoadPick('${id}')">${card(id)}</button>`).join("") +
        "</div>",
      true,
    );
  }
  window.tsRoadPick = (id) => {
    const f = window.__tsRoadPick;
    window.__tsRoadPick = null;
    closeModal();
    if (f) f(id);
  };
  function addCard(id) {
    R.deck.push(id);
    if (typeof discover === "function") discover(id);
  }
  function removePicker(title, onpick) {
    window.__tsRoadPick = null;
    modal(
      "<h2>" + esc(title) + '</h2><div class="grid">' +
        R.deck.map((id, i) => `<button type="button" class="unit-button" onclick="tsRoadRemove(${i})">${card(id)}</button>`).join("") +
        "</div>",
      true,
    );
    window.__tsRoadRemove = onpick;
  }
  window.tsRoadRemove = (i) => {
    const f = window.__tsRoadRemove;
    window.__tsRoadRemove = null;
    closeModal();
    if (f && R.deck[i]) f(i);
  };

  const STOPS = {
    shrine: {
      title: "A wayside shrine",
      text: "A moss-eaten saint holds out empty hands. Pilgrims have left candles. Coins. And, on the stone, older stains.",
      actions: () =>
        btn("Light a candle · 15 gold: heal 15", "tsRoad('shrine','candle')", !canPay(15)) +
        btn("Bleed on the stone · lose 8 health: choose a rare card", "tsRoad('shrine','bleed')") +
        btn("Leave an offering of steel · remove a card from your deck", "tsRoad('shrine','offer')", R.deck.length <= 8) +
        btn("Walk on", "tsRoad('shrine','leave')"),
      act: {
        candle() { R.gold -= 15; R.hp = Math.min(R.max, R.hp + 15); done("The candle gutters, and the ache in your bones eases. (+15 health)"); },
        bleed() {
          const ids = tsStopOffer("saint", () => cardChoices(true));
          if (!ids.length) return toast("The saint has nothing to give.");
          picker("The saint answers", ids, (id) => { hurt(8); addCard(id); done("Your blood darkens the stone. " + C[id].name + " joins the company. (−8 health)"); }, "Choose one. The blood is paid when you choose.");
        },
        offer() { removePicker("Lay a card at the saint's feet", (i) => { const id = R.deck.splice(i, 1)[0]; done(C[id].name + " is left at the shrine."); }); },
        leave() { done("You leave the saint to the moss."); },
      },
    },
    gamble: {
      title: "Dice at the fire",
      text: "Off-duty soldiers crouch over a game of knucklebones. The pot's real. So is the knife on the log.",
      actions: () =>
        btn("Bet 20 gold · even odds to win 20", "tsRoad('gamble','bet')", !canPay(20)) +
        btn("Bet 50 gold · even odds to win 50", "tsRoad('gamble','big')", !canPay(50)) +
        btn("Cheat · 70% to win 40 gold, or they draw steel", "tsRoad('gamble','cheat')") +
        btn("Keep walking", "tsRoad('gamble','leave')"),
      act: {
        bet() { const w = Math.random() < 0.5; R.gold += w ? 20 : -20; done(w ? "The bones fall your way. (+20 gold)" : "Snake eyes. (−20 gold)"); },
        big() { const w = Math.random() < 0.5; R.gold += w ? 50 : -50; done(w ? "You sweep the pot. (+50 gold)" : "The pot is theirs, and the laughter too. (−50 gold)"); },
        cheat() {
          if (Math.random() < 0.7) { R.gold += 40; return done("Nobody sees the loaded bone. (+40 gold)"); }
          R.journal.push("Caught cheating at dice.");
          fight("ambush");
        },
        leave() { done("You leave them to their game."); },
      },
    },
    toll: {
      title: "The toll bridge",
      text: "A chain across the bridge. A hut. Men with crossbows who have clearly done this before. Many times.",
      actions: () =>
        btn("Pay the toll · 30 gold", "tsRoad('toll','pay')", !canPay(30)) +
        btn("Force the bridge · an ambush fight, +25 gold if you win", "tsRoad('toll','force')") +
        btn("Wade the ford downstream · lose 10 health", "tsRoad('toll','wade')"),
      act: {
        pay() { R.gold -= 30; done("The chain drops. Nobody meets your eye. (−30 gold)"); },
        force() { R.journal.push("Forced the toll bridge."); fight("ambush", { dstopGold: 25 }); },
        wade() { hurt(10); done("The ford is colder and deeper than it looked. (−10 health)"); },
      },
    },
    wagon: {
      title: "A wrecked wagon",
      text: "Overturned in the ditch. One wheel still turning. Whoever drove it left in a hurry. Might come back.",
      actions: () =>
        btn("Search the cargo · +18 gold", "tsRoad('wagon','search')") +
        btn("Break open the strongbox · a trinket, but its owners return (a fight)", "tsRoad('wagon','box')") +
        btn("Leave it", "tsRoad('wagon','leave')"),
      act: {
        search() { R.gold += 18; done("Salt, rope, and a purse sewn into a sack. (+18 gold)"); },
        box() { R.journal.push("Broke open a strongbox on the road."); fight(null, { dstopTrinket: true }); },
        leave() { done("Some things are better left in ditches."); },
      },
    },
    messenger: {
      title: "A wounded messenger",
      text: "A rider in torn livery. An arrow in the shoulder. A satchel he won't let go of.",
      actions: () =>
        btn("Tend his wounds · lose 6 health: he tells you what lies ahead", "tsRoad('messenger','tend')") +
        btn("Take his satchel · +35 gold, but his friends ambush your next battle", "tsRoad('messenger','rob')") +
        btn("Ride past", "tsRoad('messenger','leave')"),
      act: {
        tend() {
          hurt(6);
          R.route.flat().forEach((n) => (n.fog = false));
          const boss = R.route[R.route.length - 1]?.[0];
          if (boss && !boss.tsBossId) boss.tsBossId = TS_BOSSES.pick(R.act);
          done("He talks while you bind the wound: every road ahead, and who waits at the end of them. The fog lifts from your map. (−6 health)");
        },
        rob() { R.gold += 35; R.tsNextAmbush = true; done("You take the satchel and ride. Someone will want it back. (+35 gold)"); },
        leave() { done("You ride past. He doesn't call after you."); },
      },
    },
    drill: {
      title: "An empty drill yard",
      text: "Straw dummies. A sergeant with no company left. A long afternoon.",
      actions: () =>
        btn("Drill until they drop · lose 8 health: train a card", "tsRoad('drill','train')", !R.deck.some(canTrainCard)) +
        btn("Hire his last recruits · 20 gold: choose 1 of 4 cards", "tsRoad('drill','hire')", !canPay(20)) +
        btn("Let the company rest · heal 5", "tsRoad('drill','rest')"),
      act: {
        train() {
          A().type = "camp";
          A().tsDrillCost = 8;
          save();
          showInnTraining();
        },
        hire() {
          const ids = tsStopOffer("recruits", () => [...new Set([...cardChoices(false), ...cardChoices(false)])].slice(0, 4));
          picker("The sergeant's last recruits", ids, (id) => { R.gold -= 20; addCard(id); done(C[id].name + " joins the company. (−20 gold)"); });
        },
        rest() { R.hp = Math.min(R.max, R.hp + 5); done("An afternoon in the shade. (+5 health)"); },
      },
    },
    market: {
      title: "A black market",
      text: "Under a tarp: weapons with the marks filed off, and a trader who doesn't ask where you got your gold.",
      actions: () =>
        btn("Buy a rare card · 45 gold (choose 1 of 3)", "tsRoad('market','buy')", !canPay(45)) +
        btn("Sell a card · remove it, +20 gold", "tsRoad('market','sell')", R.deck.length <= 8) +
        btn("Move on", "tsRoad('market','leave')"),
      act: {
        buy() {
          const ids = tsStopOffer("tarp", () => cardChoices(true));
          if (!ids.length) return toast("Nothing rare today.");
          picker("Under the tarp", ids, (id) => { R.gold -= 45; addCard(id); done(C[id].name + " changes hands. (−45 gold)"); });
        },
        sell() { removePicker("Sell a card", (i) => { const id = R.deck.splice(i, 1)[0]; R.gold += 20; done(C[id].name + " sold, no questions asked. (+20 gold)"); }); },
        leave() { done("You leave the trader to his tarp."); },
      },
    },
  };

  function render() {
    const a = A(), d = STOPS[a.dstop];
    const info = window.tsDStopInfo?.[a.dstop] || ["", d.title];
    if (a.dstopDone) return view(info[1].toUpperCase(), d.title, a.dstopDone, btn("Continue →", "tsRoadDone()"));
    view(info[1].toUpperCase(), d.title, d.text, d.actions());
  }
  window.tsRoad = (kind, opt) => {
    if (!live() || A().dstop !== kind || A().dstopDone) return;
    STOPS[kind].act[opt]();
  };
  window.tsRoadDone = () => {
    if (A()?.dstopDone) completeStop();
  };

  // show decision stops instead of a normal encounter
  const priorShow = showStop;
  window.showStop = showStop = function () {
    if (live() && STOPS[A().dstop]) return render();
    if (A()?.tsDrillCost && A().type === "camp" && A().dstop) {
      // came back to a drill yard mid-training (reload): show the yard again
      A().type = "event";
      delete A().tsDrillCost;
      return render();
    }
    return priorShow.apply(this, arguments);
  };
  // the drill yard's training costs health once a card is actually trained
  const priorTrain = trainInnCard;
  window.trainInnCard = trainInnCard = function (index, path) {
    const a = A();
    if (!a?.tsDrillCost) return priorTrain.apply(this, arguments);
    const id = R.deck[index];
    if (hasUpgradePaths(id) && !path) return priorTrain.apply(this, arguments);
    hurt(a.tsDrillCost);
    delete a.tsDrillCost;
    return priorTrain.apply(this, arguments);
  };
  const priorClose = closeModal;
  window.closeModal = closeModal = function () {
    const r = priorClose.apply(this, arguments);
    const a = A();
    if (a?.tsDrillCost && a.type === "camp" && screen === "stop") {
      a.type = "event";
      delete a.tsDrillCost;
      save();
    }
    return r;
  };

  // fights that started at a stop, and the messenger's friends
  const priorBegin = window.beginBattle;
  window.beginBattle = beginBattle = function () {
    const a = A();
    if (a && a.type === "battle" && R.tsNextAmbush && !a.monster && !a.tsRite && !B) {
      R.tsNextAmbush = false;
      a.mod = "ambush";
      R.journal.push("The messenger's friends caught up.");
    }
    return priorBegin.apply(this, arguments);
  };
  const priorVictory = window.victory;
  window.victory = victory = function () {
    const a = A() && { ...A() };
    const r = priorVictory.apply(this, arguments);
    if (!R || !a) return r;
    if (a.dstopGold) {
      R.gold += a.dstopGold;
      if (R.reward) R.reward.gold = (R.reward.gold || 0) + a.dstopGold;
    }
    if (a.dstopTrinket && R.reward && !R.reward.trinkets?.length) {
      R.reward.trinkets = trinketChoices(3);
      R.journal.push("The strongbox held a trinket.");
    }
    if (a.dstopGold || a.dstopTrinket) {
      save();
      if (R.reward) rewards();
    }
    return r;
  };

  // road traits that act away from battles
  const priorCost = window.shopCost || shopCost;
  window.shopCost = shopCost = function () {
    const c = priorCost.apply(this, arguments);
    return A()?.trait === "market" && A().type === "shop" ? Math.ceil(c * 0.85) : c;
  };
  const priorCamp = camp;
  window.camp = camp = function (kind) {
    if (kind === "rest" && A()?.type === "camp" && A().trait === "pilgrim") {
      R.hp = Math.min(R.max, R.hp + 6);
      R.journal.push("Pilgrims shared their bread (+6 health).");
    }
    return priorCamp.apply(this, arguments);
  };
})();
/* ── end ts-road-stops ── */

/* ── ts-shop-v2: the travelling merchant, reworked ──
   Wares (5 cards: one on offer at half price, one seasoned card that is
   already trained), curios (trinkets, unchanged) and services that turn
   gold into deck control: remove a card (price rises each time), train a
   card, a surgeon's tonic, and a restock. Each service once per visit. */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const A = () => (R?.active?.type === "shop" || R?.active?.tsShopTrain ? R.active : null);
  const rarity = (id) => { const c = C[id]; return c?.rare || c?.rarity === "rare" || c?.rarity === "legendary" ? "rare" : c?.uncommon || c?.rarity === "uncommon" ? "uncommon" : "common"; };
  const BASE = { common: 25, uncommon: 35, rare: 50 };
  window.cardPrice = cardPrice = function (id) {
    let p = BASE[rarity(id)];
    if (String(id).startsWith("trained:")) p = BASE[rarity(baseCardId(id))] + 22;
    if (A()?.tsSale === id) p = Math.ceil(p / 2);
    return p;
  };
  const removeCost = () => 50 + 25 * (R.tsRemovals || 0);
  const TRAIN = 70, TONIC = 25, TONIC_HEAL = 12, RESTOCK = 15;

  function seasoned() {
    // a trained copy of a company card, as if a veteran sold their kit
    const bases = shuffle(REWARDS[R.company].filter((id) => C[id] && canTrainCard(id) && hasUpgradePaths(id) && !tsNamedOwned?.(id)));
    for (const b of bases) {
      const path = shuffle(Object.keys(cardUpgradePaths[b]))[0];
      const k = registerTrainedCard(b, path);
      if (k) return k;
    }
    return null;
  }
  function stockUp(a) {
    const base = (a.stock || []).filter((id) => C[id] && !String(id).startsWith("trained:"));
    const s = seasoned();
    a.stock = [...base.slice(0, s ? 4 : 5), ...(s ? [s] : [])];
    const plain = a.stock.filter((id) => !String(id).startsWith("trained:"));
    a.tsSale = plain.length ? shuffle(plain)[0] : null;
  }

  const priorShop = shop;
  window.shop = shop = function () {
    const a = R?.active;
    if (!a || a.type !== "shop") return priorShop.apply(this, arguments);
    priorShop.apply(this, arguments); // stocks cards and trinkets, adds elite extras
    if (!a.tsShopV2) {
      a.tsShopV2 = true;
      stockUp(a);
      save();
    }
    render();
  };

  function render() {
    const a = A();
    if (!a) return;
    const extras = document.querySelector("#app .road-stop-merchant .tsr-inn")?.outerHTML || "";
    const wares = (a.stock || [])
      .map((id) => {
        const cost = shopCost(cardPrice(id));
        const tag = a.tsSale === id ? '<span class="tss-tag tss-sale">On offer · half price</span>' : String(id).startsWith("trained:") ? '<span class="tss-tag tss-seasoned">Seasoned · already trained</span>' : "";
        return `<div class="tss-ware">${tag}${card(id)}<button onclick="buy('${id}')" ${R.gold < cost ? "disabled" : ""}>Buy · ${cost} gold</button></div>`;
      })
      .join("") || '<p class="tss-empty">Sold out.</p>';
    const curios = (a.relicStock || [])
      .filter((id) => !hasT(id))
      .map((id) => {
        const cost = window.tsTrinketPrice ? window.tsTrinketPrice(id) : shopCost(45);
        return `<div class="tss-ware">${trinketCard(id)}<button onclick="buyTrinket('${id}')" ${R.gold < cost ? "disabled" : ""}>Buy · ${cost} gold</button></div>`;
      })
      .join("") || '<p class="tss-empty">No curios left.</p>';
    const svc = (key, title, text, cost, used, can) =>
      `<div class="tss-service ${used ? "tss-used" : ""}"><b>${title}</b><p>${text}</p><button onclick="tsShopService('${key}')" ${used || !can || R.gold < cost ? "disabled" : ""}>${used ? "Done this visit" : cost + " gold"}</button></div>`;
    const services =
      svc("remove", "Burn a card", "Remove a card from your deck. The price rises by 25 each time you do this in a run.", shopCost(removeCost()), a.tsRemoved, R.deck.length > 8) +
      svc("train", "Hire a drillmaster", "Train a card, as at an inn.", shopCost(TRAIN), a.tsTrained, R.deck.some((id) => canTrainCard(id))) +
      svc("tonic", "Surgeon's tonic", "Heal " + TONIC_HEAL + " health.", shopCost(TONIC), a.tsTonic, R.hp < R.max) +
      svc("restock", "Show me the back room", "Replace the cards on offer with new ones.", shopCost(RESTOCK), a.tsRestocked, true);
    $("#app").innerHTML =
      `<section class="road-stop-scene road-stop-merchant tss-shop act-${R.act + 1}"><div class="selection">` +
      `<small>TRAVELLING MERCHANT · ACT ${R.act + 1}${a.trait === "market" ? " · MARKET ROAD (15% OFF)" : ""}</small>` +
      `<h1>Pay before the next battle.</h1><p class="tss-purse">◈ <b>${R.gold}</b> gold · ♥ ${R.hp}/${R.max} · ▧ ${R.deck.length} cards</p>` +
      `<h2>Wares</h2><div class="grid tss-wares">${wares}</div>` +
      `<h2>Curios</h2><div class="trinket-grid tss-curios">${curios}</div>` +
      `<h2>Services</h2><div class="tss-services">${services}</div>` +
      `<div class="actions">${extras}<button class="primary" onclick="completeStop()">Return to the road →</button></div></div></section>`;
    // the trinket wrapper marks merchant-only trinkets; keep that look
    document.querySelectorAll("#app .tss-curios > div").forEach((d) => {
      const id = d.querySelector("button")?.getAttribute("onclick").match(/'([^']+)'/)?.[1];
      if (id && !T[id]?.pool && /MERCHANT ONLY/i.test(d.textContent)) d.classList.add("tsr-shop-only");
    });
    // 45-merchant.js lays the stall out as a market cart once the other wrappers have run
    if (window.tsMerchantDraw) queueMicrotask(window.tsMerchantDraw);
  }

  function pay(n) {
    R.gold -= n;
    window.tsSpentAtShop?.(n);
    R.journal.push("Paid the merchant " + n + " gold.");
  }
  window.tsShopService = function (key) {
    const a = A();
    if (!a || a.type !== "shop") return;
    if (key === "remove") {
      const cost = shopCost(removeCost());
      if (a.tsRemoved || R.gold < cost || R.deck.length <= 8) return;
      modal(
        '<h2>Burn a card</h2><p>' + cost + ' gold. The card is gone for the rest of the run.</p><div class="grid">' +
          R.deck.map((id, i) => `<button type="button" class="unit-button" onclick="tsShopRemove(${i})">${card(id)}</button>`).join("") +
          "</div>",
        true,
      );
    }
    if (key === "train") {
      if (a.tsTrained || R.gold < shopCost(TRAIN)) return;
      a.tsShopTrain = true;
      a.type = "camp"; // reuse the inn's training screens
      save();
      showInnTraining();
    }
    if (key === "tonic") {
      if (a.tsTonic || R.gold < shopCost(TONIC)) return;
      pay(shopCost(TONIC));
      a.tsTonic = true;
      R.hp = Math.min(R.max, R.hp + TONIC_HEAL);
      save();
      render();
    }
    if (key === "restock") {
      if (a.tsRestocked || R.gold < shopCost(RESTOCK)) return;
      pay(shopCost(RESTOCK));
      a.tsRestocked = true;
      a.stock = shuffle(tsNamedAvailable([...new Set(REWARDS[R.company].concat(["rethink", "recon", "mend", "rations"]))]).filter((id) => !(a.stock || []).includes(id) && !C[id]?.eventOnly)).slice(0, 6);
      stockUp(a);
      save();
      render();
    }
  };
  window.tsShopRemove = function (i) {
    const a = A();
    const cost = shopCost(removeCost());
    if (!a || a.tsRemoved || R.gold < cost || !R.deck[i] || R.deck.length <= 8) return;
    const id = R.deck.splice(i, 1)[0];
    pay(cost);
    R.tsRemovals = (R.tsRemovals || 0) + 1;
    a.tsRemoved = true;
    R.journal.push("Burned " + C[id].name + " at the merchant's fire.");
    closeModal();
    save();
    render();
  };

  // a card on the table can be bought once: it leaves the stock when you buy it
  const priorBuy = buy;
  window.buy = buy = function (id) {
    const a = A(),
      had = R?.deck?.length;
    const r = priorBuy.apply(this, arguments);
    if (a?.type === "shop" && R.deck.length > had && a.stock?.includes(id)) {
      a.stock.splice(a.stock.indexOf(id), 1);
      if (a.tsSale === id) delete a.tsSale;
      save();
      render();
    }
    return r;
  };

  // training bought at the merchant: train without leaving the shop
  const priorTrain = trainInnCard;
  window.trainInnCard = trainInnCard = function (index, path) {
    const a = R?.active;
    if (!a?.tsShopTrain) return priorTrain.apply(this, arguments);
    const id = R.deck[index];
    if (!canTrainCard(id)) return;
    if (hasUpgradePaths(id) && !path) return chooseInnUpgrade(index, id);
    const trained = registerTrainedCard(id, path);
    if (!trained) return;
    R.deck[index] = trained;
    pay(shopCost(TRAIN));
    a.tsTrained = true;
    delete a.tsShopTrain;
    a.type = "shop";
    R.journal.push("Trained " + C[id].name + " as " + C[trained].name + " with the merchant's drillmaster.");
    closeModal();
    save();
    shop();
  };
  const priorClose = closeModal;
  window.closeModal = closeModal = function () {
    const r = priorClose.apply(this, arguments);
    const a = R?.active;
    if (a?.tsShopTrain && a.type === "camp") {
      delete a.tsShopTrain;
      a.type = "shop";
      save();
      if (screen === "stop") render();
    }
    return r;
  };
  // a reload in the middle of shop training: back to the shop
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.tsShopTrain && a.type === "camp") {
      delete a.tsShopTrain;
      a.type = "shop";
    }
    return priorShow.apply(this, arguments);
  };
})();
/* ── end ts-shop-v2 ── */
