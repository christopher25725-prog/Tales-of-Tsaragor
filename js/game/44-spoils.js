/* ── ts-spoils: the spoils after a battle ──
   Three layouts, all drawn over the old reward section (which is replaced):
   · a normal fight (A): what the fight paid at the top, three cards to choose from, and your
     deck beside them (cards by cost with the chosen card's cost lit up, units and tactics,
     what you have added this run). Click a card to choose it, click again or "Take" to take it.
   · an elite or a finale (D): the rare cards on the left, the trinkets on the right, pick one
     of each (or none), "You take … + …", then March on. One screen instead of two.
   · a trinket on its own (C): the trinkets as round medallions with their text and lore, and
     the trinkets you already carry underneath.
   The choices still go through chooseReward / chooseTrinket, so every wrapper on them runs.
   Boss claim screens, champions and elite fates keep their own screens. */
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const cardArt = (id) => (typeof CARD_ART !== "undefined" && CARD_ART[id]) || (typeof EMBEDDED_ASSETS !== "undefined" && C[id] && EMBEDDED_ASSETS[C[id].img]) || "";
  const bossArt = (id) => { try { return TS_BOSSES.get(id)?.portrait || window.TS_DATA?.bossPortraits?.[id] || ""; } catch (e) { return ""; } };
  const tArt = (id) => (typeof PORTRAIT_ART !== "undefined" && PORTRAIT_ART["t_" + id]) || "";
  const ROMAN = ["I", "II", "III", "IV"];

  /* ── who was beaten: kept on the reward so a reload still shows it ── */
  let pendingFoe = null;
  const priorVictory = victory;
  window.victory = victory = function () {
    pendingFoe = null;
    try {
      if (B && R) {
        const boss = B.encounter?.tsBossId || R.active?.tsBossId;
        let art = (boss && bossArt(boss)) || (B.tsMonster?.id && cardArt(B.tsMonster.unit || B.tsMonster.id)) || "";
        if (!art) art = document.querySelector(".battle .enemy-leader-portrait img, .battle .enemy-commander img, .battle .enemy-plan .portrait img, .battle .enemy-vitals img")?.getAttribute("src") || "";
        if (!art && B.foes?.length) art = cardArt(B.foes[0].id);
        pendingFoe = { name: B.name || "", art, row: R.active?.row ?? R.row ?? 0, act: R.act };
      }
    } catch (e) {}
    const r = priorVictory.apply(this, arguments);
    if (pendingFoe && R?.reward && !R.reward.tsFoe) {
      R.reward.tsFoe = pendingFoe;
      try { save(); } catch (e) {}
    }
    pendingFoe = null;
    return r;
  };

  /* ── what is chosen on the screen (not saved: a reload starts the pick again) ── */
  let pick = { card: null, trinket: null };
  let pickFor = null;

  function mode(rw) {
    if (rw.stage === "trinket") return "trinket";
    if (rw.stage !== "card") return null;
    if ((rw.elite || rw.boss) && rw.trinkets?.length) return "both";
    return "card";
  }

  function companyName(t) {
    return t.company === undefined || t.company === null ? "Any company" : CO[t.company]?.name || "Any company";
  }

  function medal(id, on, small) {
    const t = T[id] || {};
    const art = tArt(id);
    const lore = (typeof RELIC_LORE !== "undefined" && RELIC_LORE[id]) || "";
    return `<button type="button" class="tssp-medal${t.rare ? " rare" : ""}${on ? " on" : ""}${small ? " row" : ""}" data-sp-trinket="${esc(id)}" onclick="tsSpoilsPick('trinket','${esc(id)}')">
<span class="tssp-disc">${art ? `<img src="${esc(art)}" alt="">` : `<i>${esc((t.name || "?")[0])}</i>`}</span>
<span class="tssp-mtext"><small>${t.rare ? "Rare" : "Common"} · ${esc(companyName(t))}</small><b>${esc(t.name || id)}</b><span>${esc(t.text || "")}</span>${!small && lore ? `<em>${esc(lore)}</em>` : ""}</span></button>`;
  }

  function cardTile(id, on) {
    return `<button type="button" class="tssp-pick${on ? " on" : ""}" data-sp-card="${esc(id)}" onclick="tsSpoilsPick('card','${esc(id)}')">${card(id, "reward")}</button>`;
  }

  function foeBar(rw, big) {
    const f = rw.tsFoe || pendingFoe || {}; // the very first draw happens before the reward knows who was beaten
    const stops = R.route?.length || 0;
    const actName = (typeof ACTS !== "undefined" && ACTS[R.act]?.name) || "Act " + (ROMAN[R.act] || R.act + 1);
    const kind = rw.boss ? "Finale won" : rw.elite ? "Elite victory" : "Victory";
    const where = stops ? ` · stop ${Math.min(stops, (f.row ?? R.row ?? 0) + 1)} of ${stops}, ${esc(actName)}` : "";
    const name = f.name ? esc(f.name) : "The enemy";
    const head = big ? `${name} is beaten. Take your pick.` : `${name} beaten.`;
    return { kind: kind + where, head, art: f.art || "" };
  }

  function stat(v, k, cls) {
    return `<div class="tssp-stat ${cls || ""}"><b>${v}</b><small>${k}</small></div>`;
  }

  function deckPanel(sel) {
    const deck = R.deck || [];
    const curve = [0, 0, 0, 0, 0, 0];
    let units = 0;
    deck.forEach((id) => {
      const c = C[id];
      if (!c) return;
      curve[Math.min(5, Math.max(0, c.cost || 0))]++;
      if (c.type === "unit") units++;
    });
    const hi = sel && C[sel] ? Math.min(5, Math.max(0, C[sel].cost || 0)) : -1;
    const mx = Math.max(1, ...curve.map((n, i) => n + (i === hi ? 1 : 0)));
    const bars = curve
      .map((n, i) => {
        const add = i === hi ? 1 : 0;
        return `<div class="tssp-bar${i === hi ? " hi" : ""}"><span class="n">${n}${add ? "<i>+1</i>" : ""}</span><span class="col"><span style="height:${Math.round((96 * (n + add)) / mx)}px"></span></span><span class="c">${i === 5 ? "5+" : i}</span></div>`;
      })
      .join("");
    // what is new since the captain set out: the deck minus the starting deck
    const left = typeof startingDeck === "function" ? startingDeck(R.company, R.captain) : [];
    const added = [];
    deck.forEach((id) => {
      const k = left.indexOf(id);
      if (k >= 0) left.splice(k, 1);
      else added.push(id);
    });
    const show = added.slice(-10).reverse();
    const thumbs = show.length
      ? show.map((id) => { const a = cardArt(id); return `<span class="tssp-thumb" title="${esc(C[id]?.name || id)}">${a ? `<img src="${esc(a)}" alt="">` : `<i>${esc((C[id]?.name || "?")[0])}</i>`}</span>`; }).join("") + (added.length > show.length ? `<span class="tssp-more">+${added.length - show.length}</span>` : "")
      : `<p class="tssp-none">Nothing yet. This would be the first.</p>`;
    return `<aside class="tssp-deck">
<div class="tssp-dh"><span class="tssp-k">Your deck</span><span>${deck.length} cards</span></div>
<p class="tssp-hint">Cards by cost${hi >= 0 ? " · lit up: where your choice goes" : " · choose a card to see where it goes"}</p>
<div class="tssp-curve">${bars}</div>
<div class="tssp-split"><span><b>${units}</b> units</span><span><b>${deck.length - units}</b> tactics</span></div>
<div class="tssp-k small">Added this run · ${added.length}</div><div class="tssp-thumbs">${thumbs}</div>
<button type="button" class="tssp-link" onclick="showDeck()">Look at the whole deck ›</button></aside>`;
  }

  function carrying() {
    const list = R.trinkets || [];
    if (!list.length) return `<div class="tssp-carry"><span class="tssp-k small">Already carrying</span><span class="tssp-none">Nothing yet.</span></div>`;
    const one = list.length === 1 ? T[list[0]] : null;
    return `<div class="tssp-carry"><span class="tssp-k small">Already carrying</span>${list
      .slice(0, 10)
      .map((id) => { const a = tArt(id), t = T[id] || {}; return `<span class="tssp-mini${t.rare ? " rare" : ""}" title="${esc((t.name || id) + " · " + (t.text || ""))}">${a ? `<img src="${esc(a)}" alt="">` : `<i>${esc((t.name || "?")[0])}</i>`}</span>`; })
      .join("")}${list.length > 10 ? `<span class="tssp-more">+${list.length - 10}</span>` : ""}${one ? `<span class="tssp-one"><b>${esc(one.name)}</b> · ${esc(one.text || "")}</span>` : ""}</div>`;
  }

  function draw() {
    const rw = R?.reward;
    if (!rw || screen !== "reward") return;
    const m = mode(rw);
    const sec = document.querySelector("#app > section.selection, #app > .tssp");
    if (!m || !sec) return;
    if ((R.tsBossReward && rw.tsBoss) || sec.querySelector('[onclick*="tsClaimBossCard"]')) return;
    if (sec.classList.contains("selection")) {
      // only the plain reward screen: it carries the skip button
      const skip = [...sec.querySelectorAll(".actions button")].some((b) => /choose(Reward|Trinket)\(null\)/.test(b.getAttribute("onclick") || ""));
      if (!skip) return;
    }
    const key = rw.stage + "|" + (rw.ids || []).join(",") + "|" + (rw.trinkets || []).join(",");
    if (pickFor !== key) {
      pick = { card: null, trinket: null };
      pickFor = key;
    }
    if (pick.card && !rw.ids?.includes(pick.card)) pick.card = null;
    if (pick.trinket && !rw.trinkets?.includes(pick.trinket)) pick.trinket = null;
    document.querySelectorAll(".tsn-caption").forEach((n) => n.remove());

    const f = foeBar(rw, m === "both");
    const face = f.art ? `<img class="tssp-face" src="${esc(f.art)}" alt="">` : `<span class="tssp-face none"></span>`;
    let html = "";
    if (m === "card") {
      const sel = pick.card;
      const cards = rw.ids.map((id) => cardTile(id, id === sel)).join("");
      html = `<div class="tssp-top">${face}<div class="tssp-tt"><div class="tssp-k">${f.kind}</div><h1>${f.head}</h1></div><span class="tssp-gap"></span>${stat("+" + (rw.gold || 0), "gold", "gold")}${stat(`${R.hp}/${R.max}`, "health left", "hp")}${stat(R.wins || 0, R.wins === 1 ? "victory" : "victories")}</div>
<div class="tssp-body"><div class="tssp-main"><h2>Spoils of the road</h2><p class="tssp-sub">Pick one card for your deck, or march on and keep it lean.</p>
<div class="tssp-cards">${cards}</div>
<div class="tssp-acts"><button type="button" class="tssp-take" ${sel ? "" : "disabled"} onclick="tsSpoilsTake()">${sel ? `Take ${esc(C[sel]?.name || sel)} →` : "Choose a card"}</button><button type="button" class="tssp-skip" onclick="tsSpoilsSkip()">Leave them and march on</button></div></div>
${deckPanel(sel)}</div>`;
    } else if (m === "trinket") {
      const sel = pick.trinket;
      const took = rw.tsTook ? `<span class="tssp-took">✓ ${esc(C[rw.tsTook]?.name || rw.tsTook)} added to your deck</span>` : "";
      html = `<div class="tssp-thead">${took ? `<div class="tssp-tr">${took}${rw.ids?.length ? `<span class="tssp-k">Step 2 of 2</span>` : ""}</div>` : ""}<h1>Claim a trinket.</h1><p class="tssp-sub">It stays with your company for the rest of this run.</p></div>
<div class="tssp-medals">${rw.trinkets.map((id) => medal(id, id === sel)).join("")}</div>
<div class="tssp-acts"><button type="button" class="tssp-take" ${sel ? "" : "disabled"} onclick="tsSpoilsTake()">${sel ? `Claim ${esc(T[sel]?.name || sel)} →` : "Choose a trinket"}</button><button type="button" class="tssp-skip" onclick="tsSpoilsSkip()">Skip the trinket</button></div>
${carrying()}`;
    } else {
      const sc = pick.card, st = pick.trinket;
      const you = [];
      if (sc) { const a = cardArt(sc); you.push(`<span class="tssp-you-i">${a ? `<img class="c" src="${esc(a)}" alt="">` : ""}<b>${esc(C[sc]?.name || sc)}</b></span>`); }
      if (st) { const a = tArt(st); you.push(`<span class="tssp-you-i">${a ? `<img class="t${T[st]?.rare ? " rare" : ""}" src="${esc(a)}" alt="">` : ""}<b>${esc(T[st]?.name || st)}</b></span>`); }
      const youTxt = you.length ? you.join(`<span class="tssp-plus">+</span>`) : `<span class="tssp-none">Nothing chosen yet. Pick a card and a trinket, or march on with only the gold.</span>`;
      html = `<div class="tssp-top bare">${face}<div class="tssp-tt"><div class="tssp-k">${f.kind}</div><h1>${f.head}</h1></div><span class="tssp-gap"></span><span class="tssp-goldbig">+${rw.gold || 0} gold</span></div>
<div class="tssp-both"><div class="tssp-col"><div class="tssp-ch"><span class="tssp-k">1 · A rare card</span><small>or none</small></div><div class="tssp-cards">${rw.ids.map((id) => cardTile(id, id === sc)).join("") || `<p class="tssp-none">No rare card is left to find.</p>`}</div></div>
<div class="tssp-col grow"><div class="tssp-ch"><span class="tssp-k">2 · A trinket</span><small>or none</small></div><div class="tssp-list">${rw.trinkets.map((id) => medal(id, id === st, true)).join("")}</div></div></div>
<div class="tssp-you"><span class="tssp-k small">You take</span>${youTxt}<span class="tssp-gap"></span><button type="button" class="tssp-skip" onclick="tsSpoilsSkip()">Take nothing</button><button type="button" class="tssp-take" onclick="tsSpoilsTake()">March on →</button></div>`;
    }
    const out = document.createElement("section");
    out.className = "tssp tssp-" + m;
    out.innerHTML = html;
    sec.replaceWith(out);
  }

  window.tsSpoilsPick = function (kind, id) {
    const rw = R?.reward;
    if (!rw) return;
    const m = mode(rw);
    if (kind === "card") {
      if (!rw.ids?.includes(id)) return;
      if (typeof tsNamedOwned === "function" && tsNamedOwned(id)) return toast("This mercenary is already recruited. Choose another reward.");
      if (pick.card === id) {
        if (m === "card") return tsSpoilsTake();
        pick.card = null; // in the combined screen a second click lets it go again
      } else pick.card = id;
    } else {
      if (!rw.trinkets?.includes(id)) return;
      if (pick.trinket === id) {
        if (m === "trinket") return tsSpoilsTake();
        pick.trinket = null;
      } else pick.trinket = id;
    }
    draw();
  };

  let busy = false;
  window.tsSpoilsTake = function () {
    const rw = R?.reward;
    if (!rw || busy) return;
    const m = mode(rw);
    busy = true;
    try {
      if (m === "card") {
        if (pick.card) chooseReward(pick.card);
      } else if (m === "trinket") {
        if (pick.trinket) chooseTrinket(pick.trinket);
      } else if (m === "both") {
        const c = pick.card, t = pick.trinket;
        if (c && typeof tsNamedOwned === "function" && tsNamedOwned(c)) return toast("This mercenary is already recruited. Choose another reward.");
        rw.tsTook = c || null;
        chooseReward(c || null);
        // chooseReward moves the reward on to its trinket stage; finish that too
        if (R?.reward === rw && rw.stage === "trinket") chooseTrinket(t && rw.trinkets.includes(t) ? t : null);
      }
    } finally {
      busy = false;
    }
  };
  window.tsSpoilsSkip = function () {
    const rw = R?.reward;
    if (!rw || busy) return;
    const m = mode(rw);
    busy = true;
    try {
      if (m === "trinket") chooseTrinket(null);
      else {
        chooseReward(null);
        if (m === "both" && R?.reward === rw && rw.stage === "trinket") chooseTrinket(null);
      }
    } finally {
      busy = false;
    }
  };

  // a card taken on the card screen is named on the trinket screen after it
  const priorChoose = chooseReward;
  window.chooseReward = chooseReward = function (id) {
    if (R?.reward && R.reward.stage === "card" && id) R.reward.tsTook = id;
    return priorChoose.apply(this, arguments);
  };

  const priorRewards = rewards;
  window.rewards = rewards = function () {
    const r = priorRewards.apply(this, arguments);
    try {
      if (!busy) draw();
    } catch (e) {
      console.warn("ts-spoils", e);
    }
    return r;
  };
  window.tsSpoilsDraw = draw;
})();
/* ── end ts-spoils ── */
