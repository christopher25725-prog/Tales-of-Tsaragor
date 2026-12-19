/* Tales of Tsaragor — js/game/97-gold.js
   More ways to spend gold (2026-12-19). Part 97, loads before 55-ui-scale.js.

   With training tied to deeds, gold piled up. New things to buy, prices rising by a quarter each act:
   At an inn (they don't end the night, once each per inn):
     · Buy the house a round (30): heal 5, and +1 energy on the first turn of the next battle.
     · Hire a sellsword (50): a Hired Blade joins the deck until the act ends.
   At the merchant (once each per visit):
     · Pay a veteran to drill (60): one card's deed counts as done, so it can train.
     · Retrain a card (80): a trained card takes one of its other paths instead.
     · Show me the back room can be asked again; each time costs 20 more. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const price = (n) => Math.round((n * (1 + 0.25 * (R?.act || 0))) / 5) * 5;
  const pay = (n, what) => { R.gold -= n; R.journal?.push(`${what} (−${n} gold).`); };
  const base = (k) => (typeof baseCardId === "function" ? baseCardId(String(k)) : String(k).replace(/^trained:([^:]+):.*$/, "$1"));
  const innProper = () => R?.active?.type === "camp" && !R.active.dstop && !R.active.tsShopTrain;
  const gp = (n) => `${n} gold`;

  /* ── the Hired Blade ── */
  if (typeof troop === "function" && !C.ts_hired_blade) {
    try { troop("ts_hired_blade", "Hired Blade", 3, 4, 5, "soldier", "infantry", { tsHired: true, eventOnly: true, text: "Hired. Leaves your company when the act ends." }); } catch (e) {}
  }
  if (!C.ts_hired_blade) C.ts_hired_blade = { id: "ts_hired_blade", name: "Hired Blade", type: "unit", cost: 3, atk: 4, hp: 5, role: "infantry", tsHired: true, eventOnly: true, text: "Hired. Leaves your company when the act ends." };
  CARD_ART.ts_hired_blade = window.TS_HIRED_ART || CARD_ART.ts_hired_blade || CARD_ART.ts_pat_knife || CARD_ART.veteran;
  if (typeof CARD_LORE !== "undefined") CARD_LORE.ts_hired_blade = "Paid by the act, not the oath. Fights well enough. Leaves on time.";
  // the sellsword leaves when the act turns over
  TS_EVENTS.on("map:shown", () => {
    if (!R?.deck || R.tsHiredAct === undefined || R.tsHiredAct === R.act) return;
    let n = 0;
    for (let i = R.deck.length - 1; i >= 0; i--) if (R.deck[i] === "ts_hired_blade") { R.deck.splice(i, 1); n++; }
    delete R.tsHiredAct;
    if (n) { R.journal?.push("The Hired Blade took his pay and left at the act's end."); try { save(); } catch (e) {} }
  });

  /* ── the round: +1 energy on the first turn of the next battle ── */
  TS_EVENTS.on("turn:start", ({ turn }) => {
    if (turn !== 1 || !R?.tsRound || !B) return;
    R.tsRound = false;
    B.energy += 1;
    try { log("The round you bought last night pays off: +1 energy."); } catch (e) {}
  });

  /* ── at the inn ── */
  const priorStop = window.showStop;
  window.showStop = showStop = function () {
    const r = priorStop.apply(this, arguments);
    if (!innProper()) return r;
    const a = R.active;
    const box = document.querySelector('#app .journey-stop button[onclick="camp(\'rest\')"]')?.parentNode;
    if (!box || box.parentNode.querySelector(".tsg-extras")) return r;
    const round = price(30), blade = price(50);
    // beside the list, not in it: these don't take the evening
    box.insertAdjacentHTML("afterend",
      `<div class="tsg-extras"><small>AT THE BAR · DOESN'T END THE NIGHT</small><div>` +
      `<button type="button" onclick="tsGoldRound()" ${a.tsRound || R.gold < round ? "disabled" : ""}><b>${a.tsRound ? "Round bought" : "Buy the house a round"}</b><i>${a.tsRound ? "+1 energy next fight" : `${gp(round)} · +5 health, +1 energy next fight`}</i></button>` +
      `<button type="button" onclick="tsGoldBlade()" ${a.tsBlade || R.gold < blade ? "disabled" : ""}><b>${a.tsBlade ? "Sellsword hired" : "Take on a sellsword"}</b><i>${a.tsBlade ? "rides with you this act" : `${gp(blade)} · a Hired Blade for this act`}</i></button></div></div>`);
    return r;
  };
  window.tsGoldRound = function () {
    const a = R.active, n = price(30);
    if (!innProper() || a.tsRound || R.gold < n) return;
    pay(n, "Bought the house a round");
    a.tsRound = true;
    R.tsRound = true;
    R.hp = Math.min(R.max, R.hp + 5);
    save();
    showStop();
    window.tsStorySay?.([["keeper", "Ale for the whole room. Nobody remembers your name in the morning, but they all remember the ale. +5 health, and +1 energy when the next fight starts."]]);
  };
  window.tsGoldBlade = function () {
    const a = R.active, n = price(50);
    if (!innProper() || a.tsBlade || R.gold < n) return;
    pay(n, "Hired a sellsword for the act");
    a.tsBlade = true;
    R.deck.push("ts_hired_blade");
    R.tsHiredAct = R.act;
    save();
    showStop();
    window.tsStorySay?.([["keeper", "A hired blade from the corner table. Paid up to the end of the act. After that, he's someone else's problem."]]);
  };

  /* ── at the merchant ── */
  const drillable = () => R.deck.map((k, i) => {
    const rec = window.TS_DEEDS?.recAt?.(i);
    return rec && !String(k).startsWith("trained:") && !rec.ready && canTrainCard(k) && !C[k]?.tsHired ? i : -1;
  }).filter((i) => i >= 0);
  const retrainable = () => R.deck.map((k, i) => {
    const m = String(k).match(/^trained:([^:]+):(.+)$/);
    return m && Object.keys(cardUpgradePaths?.[m[1]] || {}).length > 1 ? i : -1;
  }).filter((i) => i >= 0);

  const priorShop = window.shop;
  window.shop = shop = function () {
    const r = priorShop.apply(this, arguments);
    try {
      const a = R?.active;
      const list = document.querySelector("#app section.tss-shop .tss-services");
      if (a?.type === "shop" && list && !list.querySelector(".tsg-svc")) {
        const svc = (key, title, text, cost, used, can) =>
          `<div class="tss-service tsg-svc ${used ? "tss-used" : ""}"><b>${title}</b><p>${text}</p><button onclick="tsGoldService('${key}')" ${used || !can || R.gold < cost ? "disabled" : ""}>${used ? "Done this visit" : cost + " gold"}</button></div>`;
        list.insertAdjacentHTML("beforeend",
          svc("drill", "Pay a veteran to drill", "One card's deed counts as done, so it can train.", price(60), a.tsDrilled, drillable().length > 0) +
          svc("retrain", "Retrain a card", "A trained card takes another of its paths instead.", price(80), a.tsRetrained, retrainable().length > 0));
        // the back room can be asked again, dearer each time
        if (a.tsRestocked) {
          const more = (a.tsRestockMore || 0) + 1, n = price(25 + 20 * more);
          const sign = [...list.querySelectorAll(".tss-service")].find((s) => /back room/i.test(s.textContent));
          if (sign) sign.outerHTML = svc("restock", "Show me the back room", `Replace the cards on offer again. ${more > 1 ? "He's getting tired of you." : "He sighs."}`, n, false, true);
        }
      }
    } catch (e) { console.warn("gold: shop", e); }
    return r;
  };
  window.tsGoldService = function (key) {
    const a = R?.active;
    if (a?.type !== "shop") return;
    if (key === "drill") {
      const n = price(60);
      if (a.tsDrilled || R.gold < n) return;
      const ids = drillable();
      modal(`<h2>Pay a veteran to drill</h2><p>${n} gold. Pick a card: its deed counts as done, and it can train at the next inn or after a fight.</p><div class="grid">` +
        ids.map((i) => `<button type="button" class="unit-button" onclick="tsGoldDrill(${i})">${card(R.deck[i])}</button>`).join("") + "</div>", true);
    }
    if (key === "retrain") {
      const n = price(80);
      if (a.tsRetrained || R.gold < n) return;
      const ids = retrainable();
      modal(`<h2>Retrain a card</h2><p>${n} gold. Pick a trained card, then the path it takes instead. Its veteran record starts fresh.</p><div class="grid">` +
        ids.map((i) => `<button type="button" class="unit-button" onclick="tsGoldRetrainPick(${i})">${card(R.deck[i])}</button>`).join("") + "</div>", true);
    }
    if (key === "restock") {
      const more = (a.tsRestockMore || 0) + 1, n = price(25 + 20 * more);
      if (!a.tsRestocked) return window.tsShopService("restock");
      if (R.gold < n) return;
      a.tsRestocked = false;
      const g = R.gold;
      R.gold += 10000; // let the old service run without its own price check, then charge ours
      window.tsShopService("restock");
      R.gold = g - n;
      if (/^Paid the merchant/.test(R.journal?.[R.journal.length - 1] || "")) R.journal.pop();
      a.tsRestocked = true;
      a.tsRestockMore = more;
      R.journal?.push(`Asked for the back room again (−${n} gold).`);
      save();
      showStop();
    }
  };
  window.tsGoldDrill = function (i) {
    const a = R.active, n = price(60), rec = window.TS_DEEDS?.recAt?.(i);
    if (a?.type !== "shop" || a.tsDrilled || R.gold < n || !rec) return;
    pay(n, `Paid a veteran to drill ${C[R.deck[i]]?.name}`);
    rec.ready = true;
    a.tsDrilled = true;
    save();
    closeModal();
    showStop();
  };
  window.tsGoldRetrainPick = function (i) {
    const m = String(R.deck[i]).match(/^trained:([^:]+):(.+)$/);
    if (!m) return;
    const opts = Object.keys(cardUpgradePaths[m[1]] || {}).filter((p) => p !== m[2])
      .map((p) => `<div class="tsri-path">${card(`trained:${m[1]}:${p}`)}<button type="button" class="primary" onclick="tsGoldRetrain(${i},'${p}')">Retrain as ${esc(C[`trained:${m[1]}:${p}`]?.name || p)}</button></div>`).join("");
    modal(`<h2>Retrain ${esc(C[R.deck[i]]?.name)}</h2><p>As it is now:</p><div class="tsri-now">${card(R.deck[i])}</div><div class="tsri-paths">${opts}</div><div class="actions"><button type="button" onclick="tsGoldService('retrain')">← Another card</button></div>`, true);
  };
  window.tsGoldRetrain = function (i, p) {
    const a = R.active, n = price(80);
    const m = String(R.deck[i]).match(/^trained:([^:]+):(.+)$/);
    if (a?.type !== "shop" || a.tsRetrained || R.gold < n || !m || !cardUpgradePaths?.[m[1]]?.[p]) return;
    const was = C[R.deck[i]]?.name;
    pay(n, `Retrained ${was}`);
    R.deck.splice(i, 1, `trained:${m[1]}:${p}`);
    a.tsRetrained = true;
    save();
    closeModal();
    showStop();
  };
})();
/* ── end ts-gold ── */
