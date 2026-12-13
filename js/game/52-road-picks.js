/* ── ts-road-picks: choosing cards at road stops ──
   The road stops (15-road-stops-shop, 33-roadstops) open plain dialogs: a grid of new cards
   (buttons calling tsRoadPick('id')) or your whole deck (buttons calling tsRoadRemove(i)).
   This watches #modal and redraws them, keeping the old buttons hidden and clicking them:
   · take one: the stop's picture, story and price on the left (gold, health and deck before and
     after), the cards on the right, the picked one explained, with "Sign on the …" and so on;
   · give one: your deck in a row, the picked card held up on the table with what it costs or
     risks beside it (staking at the card game, the surgeon, the shrine, selling under the tarp);
   · the rival company's trade (window.tsTradeView, called by 33-roadstops): their offers on top,
     your deck along the bottom, both picks side by side before anything changes hands. */
(function () {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || CARD_ART[baseCardId(k)])) || (typeof EMBEDDED_ASSETS !== "undefined" && C[k] && EMBEDDED_ASSETS[C[k].img]) || "";
  const the = (c, cap) => (c.type === "unit" ? (cap ? "The " : "the ") : "") + (c.name || "");
  const kindLine = (c) => (c.type === "unit" ? `${c.cost ?? 0} cost · ⚔ ${c.atk ?? 0} ♥ ${c.hp ?? 0}` : `Tactic · ${c.cost ?? 0} cost`);

  // what each picker costs or risks, by its title
  const TAKE = {
    "The saint answers": { verb: "Take", hp: -8, note: "The blood is paid when you choose." },
    "The sergeant's last recruits": { verb: "Sign on", gold: -20 },
    "Under the tarp": { verb: "Buy", gold: -45 },
    "You win the hand": { verb: "Take", note: "You keep your stake." },
    "She turns over three cards": { verb: "Take" },
    "What's left of his company": { verb: "Hire", gold: -35 },
  };
  const GIVE = {
    "Put a card on the table": { verb: "Stake", odds: [[55, "ok", "You win: keep {c} and choose a rare card."], [45, "bad", "You lose: {c} is gone for the rest of the run."]], keep: true },
    "What should he cut out?": { verb: "Cut out", gold: -15, lines: ["{C} goes into one of his jars, gone for the rest of the run."] },
    "Lay a card at the saint's feet": { verb: "Leave", lines: ["{C} stays at the shrine, gone for the rest of the run."] },
    "Sell a card": { verb: "Sell", gold: 20, lines: ["{C} is sold, no questions asked, and gone for the rest of the run."] },
  };

  // the stop behind the dialog: its title, story and picture
  function stop() {
    const sec = document.querySelector("#app .journey-stop, #app section");
    const title = sec?.querySelector("h1")?.textContent?.trim() || "On the road";
    const text = sec?.querySelector("article > p, p")?.textContent?.trim() || "";
    let pic = "";
    for (const el of [sec, ...(sec ? sec.querySelectorAll("*") : [])].slice(0, 40)) {
      const v = el && getComputedStyle(el).getPropertyValue("--road-stop-art");
      const m = v && v.match(/url\(["']?([^"')]+)["']?\)/);
      // a url written in a stylesheet ("../assets/…") is relative to css/, not the page
      if (m) { pic = new URL(m[1].replace(/^(\.\.\/)+/, ""), location.href).href; break; }
    }
    return { title, text, pic: pic || new URL("assets/d9cb21fcdd72.webp", location.href).href };
  }
  const row = (label, a, b) => `<div><span>${esc(label)}</span><b>${a}${b != null ? ` → <u>${b}</u>` : ""}</b></div>`;
  const mini = (i, state) => {
    const k = R.deck[i], c = C[k] || {}, a = art(k);
    return `<button type="button" class="cxt-b tsbn-mini" data-i="${i}" aria-label="${esc(c.name)}"><span class="tsbn-mc">${a ? `<img src="${esc(a)}" alt="">` : ""}<b>${esc(c.name)}</b></span><small>${c.cost ?? 0} cost</small></button>`;
  };
  const byCost = (list) => list.sort((x, y) => (C[R.deck[x]]?.cost ?? 0) - (C[R.deck[y]]?.cost ?? 0) || (C[R.deck[x]]?.name || "").localeCompare(C[R.deck[y]]?.name || "") || x - y);
  const who = (i) => { const r = window.TS_DEEDS?.recAt?.(i); const c = C[R.deck[i]] || {}; return r?.name ? `<p class="tsbn-who">${esc(r.name)}, ${/^[aeiou]/i.test(c.name) ? "an" : "a"} ${esc(c.name)}.</p>` : ""; };
  function frame(dialog, cls) {
    const close = dialog.querySelector(".close");
    const src = document.createElement("div");
    src.hidden = true;
    dialog.querySelectorAll('button[onclick^="tsRoadPick("], button[onclick^="tsRoadRemove("]').forEach((b) => src.appendChild(b));
    dialog.innerHTML = "";
    if (close) dialog.appendChild(close);
    dialog.className = "dialog wide " + cls;
    return src;
  }

  /* ── take one new card ── */
  function takeView(dialog) {
    const btns = [...dialog.querySelectorAll('button[onclick^="tsRoadPick("]')];
    const ids = btns.map((b) => b.getAttribute("onclick").match(/tsRoadPick\('([^']+)'\)/)?.[1]).filter((id) => id && C[id]);
    if (!ids.length) return;
    const title = dialog.querySelector("h2")?.textContent?.trim() || "Choose one";
    const note = dialog.querySelector("h2 + p")?.textContent?.trim() || "";
    const T = TAKE[title] || (/^From /.test(title) ? { verb: "Take" } : { verb: "Take" });
    const S = stop();
    const src = frame(dialog, "tsrp-wide");
    let PICK = null;
    const box = () => `${row("Deck", R.deck.length, R.deck.length + 1)}${T.gold ? row("Purse", "◎ " + R.gold, R.gold + T.gold) : ""}${T.hp ? row("Health", "♥ " + R.hp, Math.max(0, R.hp + T.hp)) : ""}`;
    dialog.insertAdjacentHTML("beforeend", `<div class="tsrp">
<aside class="tsrp-stop"><img src="${esc(S.pic)}" alt=""><div class="tsrp-shade"></div><div class="tsrp-say"><span class="tsrp-k">${esc(S.title)}</span><h2>${esc(title)}</h2>${S.text ? `<p>${esc(S.text)}</p>` : ""}
<div class="tsrp-box">${T.gold || T.hp ? `<div><span>Costs</span><b class="cost">${T.gold ? -T.gold + " gold" : ""}${T.gold && T.hp ? " · " : ""}${T.hp ? -T.hp + " health" : ""}</b></div>` : `<div><span>Costs</span><b>Nothing</b></div>`}${box()}</div>
<button type="button" class="cxt-b tsrp-away">Walk away instead</button></div></aside>
<section class="tsrp-main"><div><span class="tsrp-k">Choose one</span><h1>${esc(/^From /.test(title) ? title : "Which one?")}</h1>${note || T.note ? `<p class="tsrp-note">${esc(note || T.note)}</p>` : ""}</div>
<div class="tsrp-cards">${ids.map((id) => `<button type="button" class="cxt-b tsrp-pick" data-id="${esc(id)}" aria-label="${esc(C[id].name)}">${card(id)}<span>${(C[id].type === "unit" ? "Unit" : "Tactic") + " · " + (C[id].cost ?? 0) + " cost"}</span></button>`).join("")}</div>
<div class="tsrp-detail" aria-live="polite"><p class="tsrp-hint">Pick a card to see what it does.</p></div></section></div>`);
    dialog.appendChild(src);
    dialog.addEventListener("click", (e) => {
      if (e.target.closest(".tsrp-away")) return closeModal();
      const p = e.target.closest(".tsrp-pick");
      if (p) {
        PICK = p.dataset.id;
        dialog.querySelectorAll(".tsrp-pick").forEach((x) => { x.classList.toggle("on", x.dataset.id === PICK); x.querySelector(":scope > span").textContent = x.dataset.id === PICK ? "Picked" : (C[x.dataset.id].type === "unit" ? "Unit" : "Tactic") + " · " + (C[x.dataset.id].cost ?? 0) + " cost"; });
        const c = C[PICK];
        const price = [T.gold ? -T.gold + " gold" : "", T.hp ? -T.hp + " health" : ""].filter(Boolean).join(" · ");
        dialog.querySelector(".tsrp-detail").innerHTML = `<div class="tsrp-what"><span class="tsrp-k">${esc(c.name)} · ${esc(kindLine(c))}</span><p>${esc(plain(c.text)) || "No special rules."}</p></div><button type="button" class="cxt-b tsrp-go">${esc(c.type === "unit" ? T.verb : T.verb === "Buy" ? "Buy" : "Take")} ${esc(the(c))}${price ? " · " + esc(price) : ""}</button>`;
        return;
      }
      if (e.target.closest(".tsrp-go") && PICK) src.querySelector(`[onclick="tsRoadPick('${PICK}')"]`)?.click();
    });
  }

  /* ── give one of your cards ── */
  function giveView(dialog) {
    const btns = [...dialog.querySelectorAll('button[onclick^="tsRoadRemove("]')];
    const byI = new Map(btns.map((b) => [+b.getAttribute("onclick").match(/tsRoadRemove\((\d+)\)/)[1], b]));
    if (!byI.size) return;
    const title = dialog.querySelector("h2")?.textContent?.trim() || "Choose a card";
    const note = dialog.querySelector("h2 + p")?.textContent?.trim() || "";
    const G = GIVE[title] || { verb: "Give", lines: ["{C} leaves your company."] };
    const S = stop();
    const src = frame(dialog, "tsbn-wide");
    let HELD = null;
    dialog.insertAdjacentHTML("beforeend", `<div class="tsbn tsbn-table" style="--tsrp-bg:url('${esc(S.pic)}')"><div class="tsbn-glow" aria-hidden="true"></div>
<div class="tsbn-head"><small class="tstr-k">${esc(S.title)}</small><h2>${esc(title)}</h2><p>${esc(note || "Pick the card from the row below.")}</p></div>
<div class="tsbn-info" aria-live="polite"></div><div class="tsbn-stage" aria-live="polite"></div>
<div class="tsbn-row">${byCost([...byI.keys()]).map((i) => mini(i)).join("")}</div></div>`);
    dialog.appendChild(src);
    const stage = dialog.querySelector(".tsbn-stage"), info = dialog.querySelector(".tsbn-info");
    const fill = (s, c) => s.replace("{c}", the(c)).replace("{C}", the(c, true));
    const show = () => {
      dialog.querySelectorAll(".tsbn-mini").forEach((m) => m.classList.toggle("held", +m.dataset.i === HELD));
      if (HELD == null) {
        stage.innerHTML = `<div class="tsbn-hint">Pick a card to put it on the table.</div>`;
        info.innerHTML = G.odds ? `<span class="tsrp-k">The stakes</span>${G.odds.map(([p, k, t]) => `<p class="tsrp-odd ${k}"><b>${p}%</b><span>${esc(t.replace("{c}", "it").replace(/^You lose: it is/, "You lose: it's"))}</span></p>`).join("")}` : `${row("Deck", R.deck.length)}${G.gold ? row("Purse", "◎ " + R.gold) : ""}`;
        return;
      }
      const k = R.deck[HELD], c = C[k] || {};
      stage.innerHTML = `<div class="tsbn-card">${card(k)}</div><div class="tsbn-acts"><button type="button" class="cxt-b tsbn-go">${esc(G.verb)} ${esc(the(c))}${G.gold ? " · " + (G.gold > 0 ? "+" : "−") + Math.abs(G.gold) + " gold" : ""}</button><button type="button" class="cxt-b tsbn-back">Take it back</button></div>${who(HELD)}`;
      info.innerHTML = G.odds
        ? `<span class="tsrp-k">The stakes</span>${G.odds.map(([p, kk, t]) => `<p class="tsrp-odd ${kk}"><b>${p}%</b><span>${esc(fill(t, c))}</span></p>`).join("")}`
        : `${row("Deck", R.deck.length, R.deck.length - 1)}${G.gold ? row("Purse", "◎ " + R.gold, R.gold + G.gold) : ""}${(G.lines || []).map((t) => `<p>${esc(fill(t, c))}</p>`).join("")}`;
    };
    show();
    dialog.addEventListener("click", (e) => {
      const m = e.target.closest(".tsbn-mini");
      if (m) { HELD = +m.dataset.i === HELD ? null : +m.dataset.i; return show(); }
      if (e.target.closest(".tsbn-back")) { HELD = null; return show(); }
      if (e.target.closest(".tsbn-go") && HELD != null) byI.get(HELD)?.click();
    });
  }

  /* ── the rival company's trade: both sides at once ── */
  window.tsTradeView = function (from, ids, onTrade) {
    ids = (ids || []).filter((id) => C[id]);
    if (!ids.length || !R) return false;
    const S = stop();
    modal("", true);
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog) return false;
    dialog.classList.add("tsbn-wide", "tsrp-trade");
    let GIVE_I = null, TAKE_ID = null;
    dialog.insertAdjacentHTML("beforeend", `<div class="tsbn tsbn-trade" style="--tsrp-bg:url('${esc(S.pic)}')">
<div class="tsbn-head"><small class="tstr-k">${esc(S.title)}</small><h2>Trade a card.</h2><p>Give one of yours, take one of theirs. Both sides are on the table before anything changes hands.</p></div>
<div class="tsrp-offer"><span class="tsrp-k blue">${esc(from)} offer · choose one</span><div class="tsrp-cards">${ids.map((id) => `<button type="button" class="cxt-b tsrp-pick" data-id="${esc(id)}" aria-label="${esc(C[id].name)}">${card(id)}<span>${C[id].type === "unit" ? "Unit" : "Tactic"} · ${C[id].cost ?? 0} cost</span></button>`).join("")}</div></div>
<div class="tsbn-info tsrp-deal" aria-live="polite"></div>
<div class="tsbn-row tsrp-give"><span class="tsrp-k red">You give · choose one</span><div>${byCost(R.deck.map((_, i) => i)).map((i) => mini(i)).join("")}</div></div></div>`);
    const deal = dialog.querySelector(".tsrp-deal");
    const line = (lab, cls, k) => { const c = k && C[k]; const a = k ? art(k) : ""; return `<div class="tsrp-side ${cls}"><span>${lab}</span>${a ? `<img src="${esc(a)}" alt="">` : `<i></i>`}<b>${c ? esc(c.name) : "—"}</b></div>`; };
    const show = () => {
      dialog.querySelectorAll(".tsbn-mini").forEach((m) => m.classList.toggle("giving", +m.dataset.i === GIVE_I));
      dialog.querySelectorAll(".tsrp-pick").forEach((x) => x.classList.toggle("on", x.dataset.id === TAKE_ID));
      const ok = GIVE_I != null && TAKE_ID;
      deal.innerHTML = `<span class="tsrp-k">The trade</span>${line("You give", "give", GIVE_I != null ? R.deck[GIVE_I] : null)}${line("You take", "take", TAKE_ID)}<p>Your deck stays at ${R.deck.length} cards.</p><div class="tsrp-dealacts"><button type="button" class="cxt-b tsbn-go"${ok ? "" : " disabled"}>Make the trade</button><button type="button" class="cxt-b tsbn-back">Not today</button></div>`;
    };
    show();
    dialog.addEventListener("click", (e) => {
      const m = e.target.closest(".tsbn-mini");
      if (m) { GIVE_I = +m.dataset.i === GIVE_I ? null : +m.dataset.i; return show(); }
      const p = e.target.closest(".tsrp-pick");
      if (p) { TAKE_ID = p.dataset.id === TAKE_ID ? null : p.dataset.id; return show(); }
      if (e.target.closest(".tsbn-back")) return closeModal();
      if (e.target.closest(".tsbn-go") && GIVE_I != null && TAKE_ID && R.deck[GIVE_I]) {
        const i = GIVE_I, id = TAKE_ID;
        closeModal();
        onTrade(i, id);
      }
    });
    return true;
  };

  function look() {
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog || dialog.classList.contains("tsrp-wide") || dialog.classList.contains("tsbn-wide")) return;
    if (dialog.querySelector('button[onclick^="tsRoadPick("]')) takeView(dialog);
    else if (dialog.querySelector('button[onclick^="tsRoadRemove("]')) giveView(dialog);
  }
  const start = () => {
    const m = document.getElementById("modal");
    if (m) new MutationObserver(look).observe(m, { childList: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
/* ── end ts-road-picks ── */
