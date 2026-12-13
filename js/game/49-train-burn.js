/* ── ts-train-burn: training and burning cards ──
   Training (the inn, the drill yard and the merchant's drillmaster all go through
   showInnTraining): the cards that can train are listed on the left, cards still working on
   their deed below them. The picked card shows as it is next to every way it can be trained,
   each with what changes and its own "Train as …" button.
   Burning (the merchant's service) and retiring (the inn): the deck in a row along the bottom,
   the picked card held up over the fire, and a small box with what it changes.
   Both read the old dialog's buttons and keep them hidden: every action still goes through the
   game's own trainInnCard / tsShopRemove / trimCard, so prices and rules stay where they are. */
(function () {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || CARD_ART[baseCardId(k)])) || (typeof EMBEDDED_ASSETS !== "undefined" && C[k] && EMBEDDED_ASSETS[C[k].img]) || "";
  const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const role = (c) => (c.role ? c.role.charAt(0).toUpperCase() + c.role.slice(1) : "");
  const typeLine = (c) => (c.type === "unit" ? "Unit" + (role(c) ? " · " + role(c) : "") : "Tactic");
  const the = (c, cap) => (c.type === "unit" ? (cap ? "The " : "the ") : "") + (c.name || "");
  const a_n = (w) => (/^[aeiou]/i.test(w) ? "an " : "a ") + w;

  function deed(k, i) {
    const D = window.TS_DEEDS;
    if (!D || !D.eligible(k)) return null;
    const r = D.recAt(i);
    if (!r) return null;
    const trained = String(k).startsWith("trained:");
    const n = D.need(k), p = Math.min(r.p || 0, n);
    const text = D.DEED[D.kind(k)].text(n);
    return { text, p, n, full: trained ? !!r.vet : !!r.ready, trained, rec: r };
  }
  const bar = (d) => {
    if (!d) return "";
    const pct = d.full ? 100 : Math.round((100 * d.p) / d.n);
    return `<span class="tstr-bar"><span><i>${esc(d.text)}</i><b>${d.full ? "Done" : d.p + "/" + d.n}</b></span><s><u style="width:${pct}%"></u></s></span>`;
  };

  /* ═════════ training ═════════ */
  let PICK = null;
  function context() {
    const a = R?.active || {};
    if (a.tsShopTrain) return "The merchant's drillmaster";
    if (a.tsDrillCost) return "The drill yard · costs " + a.tsDrillCost + " health";
    return "The inn · tonight";
  }
  const chip = (t, good) => `<em class="${good ? "up" : "down"}">${esc(t)}</em>`;
  function changes(base, key) {
    const b = C[base], t = C[key];
    if (!b || !t) return "";
    const out = [];
    if (t.cost !== b.cost) out.push(chip(`${t.cost < b.cost ? "−" : "+"}${Math.abs(t.cost - b.cost)} cost`, t.cost < b.cost));
    if (t.type === "unit") {
      if ((t.atk ?? 0) !== (b.atk ?? 0)) out.push(chip(`${t.atk > b.atk ? "+" : "−"}${Math.abs(t.atk - b.atk)} Attack`, t.atk > b.atk));
      if ((t.hp ?? 0) !== (b.hp ?? 0)) out.push(chip(`${t.hp > b.hp ? "+" : "−"}${Math.abs(t.hp - b.hp)} Health`, t.hp > b.hp));
    }
    if (plain(t.text) !== plain(b.text)) out.push(chip(plain(b.text) ? "New ability" : "Gains an ability", true));
    return out.join("");
  }
  function trainSide(i) {
    const k = R.deck[i], c = C[k];
    if (!c) return "";
    const d = deed(k, i), nm = d?.rec?.name;
    const paths = typeof hasUpgradePaths === "function" && hasUpgradePaths(k) ? Object.keys(cardUpgradePaths[k]) : [null];
    const opts = paths.map((p) => {
      const key = registerTrainedCard(k, p);
      if (!key || !C[key]) return "";
      const call = p ? `trainInnCard(${i},'${p}')` : `trainInnCard(${i})`;
      return `<div class="tstr-path"><div class="tstr-card">${card(key)}</div><div class="tstr-chips">${changes(k, key)}</div><button type="button" class="cxt-b tstr-go" onclick="${call}">Train as ${esc(C[key].name)}</button></div>`;
    }).join("");
    const many = paths.length > 1;
    return `<div class="tstr-ph"><h3>${esc(c.name)}</h3>${nm ? `<span class="tstr-who">${esc(nm)}</span>` : ""}${d && d.full && !d.trained ? `<span class="tstr-done">Deed done · ${esc(d.text.charAt(0).toLowerCase() + d.text.slice(1))}</span>` : ""}<span class="tstr-gap"></span><span class="tstr-hint">${many ? "Pick one path for this copy" : "One way to train it"}</span></div>
<div class="tstr-roads"><div class="tstr-now"><div class="tstr-card">${card(k)}</div><span>As it is</span></div>
<svg class="tstr-fork" width="70" height="120" viewBox="0 0 70 120" aria-hidden="true">${many ? `<path d="M4 60 H30 M30 60 C44 60 44 22 66 22 M30 60 C44 60 44 98 66 98"/><path d="M60 16 L67 22 L60 28 M60 92 L67 98 L60 104"/>` : `<path d="M4 60 H64"/><path d="M58 54 L65 60 L58 66"/>`}</svg>${opts}</div>`;
  }
  function trainView() {
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog || dialog.querySelector(".tstr")) return;
    const btns = [...dialog.querySelectorAll('button[onclick^="trainInnCard("]')];
    const idx = btns.map((b) => +((b.getAttribute("onclick") || "").match(/trainInnCard\((\d+)/)?.[1] ?? -1)).filter((i) => i >= 0 && R.deck[i]);
    const h = dialog.querySelector("h2")?.textContent || "Train a card";
    const p = dialog.querySelector("h2 + p")?.textContent || "";
    const extra = [...dialog.querySelectorAll("button")].filter((b) => !b.classList.contains("close") && !/trainInnCard|showInnTraining/.test(b.getAttribute("onclick") || ""));
    const innProper = R.active?.type === "camp" && !R.active.tsDrillCost && !R.active.tsShopTrain;
    if (PICK == null || !idx.includes(PICK)) PICK = idx[0] ?? null;
    const row = (i, ready) => {
      const k = R.deck[i], c = C[k] || {}, d = deed(k, i), a = art(k), nm = d?.rec?.name;
      const right = ready ? `<span class="tstr-ok">${d && d.full && !d.trained ? "Deed done" : "Can train"}</span>` : bar(d);
      const tag = ready ? "button" : "div";
      return `<${tag}${ready ? ` type="button" data-i="${i}"` : ""} class="cxt-b tstr-row${ready ? "" : " wait"}${i === PICK ? " on" : ""}">${a ? `<img src="${esc(a)}" alt="">` : `<span class="tstr-noart"></span>`}<span class="tstr-nm"><b>${esc(nm || c.name)}</b><small>${esc(nm ? c.name + " · " : "")}${esc(typeLine(c))}</small></span>${right}</${tag}>`;
    };
    let wait = [];
    if (innProper) {
      window.TS_DEEDS?.sync?.();
      wait = R.deck.map((k, i) => ({ k, i, d: deed(k, i) })).filter((r) => r.d && !r.d.trained && !r.d.full && canTrainCard(r.k)).sort((a, b) => b.d.p / b.d.n - a.d.p / a.d.n);
    }
    const src = document.createElement("div");
    src.className = "tstr-src";
    src.hidden = true;
    btns.concat(extra).forEach((b) => src.appendChild(b));
    const close = dialog.querySelector(".close");
    dialog.innerHTML = "";
    if (close) dialog.appendChild(close);
    dialog.classList.add("tstr-wide");
    dialog.insertAdjacentHTML("beforeend", `<div class="tstr-top"><div><small class="tstr-k">${esc(context())}</small><h2>${esc(h)}</h2>${p ? `<p>${esc(p)}</p>` : ""}</div>${idx.length ? `<span class="tstr-count">${idx.length} ${innProper ? "ready" : "can train"}</span>` : ""}</div>
<div class="tstr"><aside class="tstr-list">${idx.length ? `<div class="tstr-lk ok">${innProper ? "Ready to train" : "Can be trained"} · ${idx.length}</div>${idx.map((i) => row(i, true)).join("")}` : `<p class="tstr-none">No card has done its deed yet. A card trains once it has.</p>`}
${wait.length ? `<div class="tstr-lk">Still proving themselves · ${wait.length}</div>${wait.map((r) => row(r.i, false)).join("")}` : ""}</aside>
<section class="tstr-main" aria-live="polite">${PICK != null ? trainSide(PICK) : `<div class="tstr-empty">Win fights and the cards' deeds fill up. Then they can train here.</div>`}
<div class="tstr-foot"><span>Trained cards keep their soldier's name and scars. Elites never train here.</span><span class="tstr-gap"></span>${extra.map((b, n) => `<button type="button" class="cxt-b tstr-x" data-x="${n}">${esc(b.textContent.trim())}</button>`).join("")}</div></section></div>`);
    dialog.appendChild(src);
    dialog.addEventListener("click", (e) => {
      const r = e.target.closest(".tstr-row[data-i]");
      if (r) {
        PICK = +r.dataset.i;
        dialog.querySelectorAll(".tstr-row.on").forEach((x) => x.classList.remove("on"));
        r.classList.add("on");
        const m = dialog.querySelector(".tstr-main");
        const foot = m.querySelector(".tstr-foot");
        m.innerHTML = trainSide(PICK);
        m.appendChild(foot);
        return;
      }
      const x = e.target.closest(".tstr-x");
      if (x) extra[+x.dataset.x]?.click();
    });
  }
  const priorShow = window.showInnTraining || showInnTraining;
  window.showInnTraining = showInnTraining = function () {
    const r = priorShow.apply(this, arguments);
    if (R?.active?.type === "camp") trainView();
    return r;
  };
  // a card with paths opens on this screen, not the old path dialog
  window.chooseInnUpgrade = chooseInnUpgrade = function (index) {
    PICK = index;
    return showInnTraining();
  };
  // a new stop starts fresh
  TS_EVENTS?.on?.("stop:shown", () => { PICK = null; });

  /* ═════════ burning and retiring ═════════ */
  let HELD = null;
  function fireView(kind) {
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog || dialog.querySelector(".tsbn")) return;
    const re = kind === "burn" ? /^tsShopRemove\((\d+)\)/ : /^trimCard\((\d+)\)/;
    const btns = [...dialog.querySelectorAll("button")].filter((b) => re.test(b.getAttribute("onclick") || ""));
    if (!btns.length) return;
    const byI = new Map(btns.map((b) => [+(b.getAttribute("onclick").match(re)[1]), b]));
    const price = kind === "burn" ? +(dialog.querySelector("h2 + p")?.textContent.match(/(\d+)\s*gold/)?.[1] || 0) : 0;
    HELD = null;
    const src = document.createElement("div");
    src.className = "tsbn-src";
    src.hidden = true;
    btns.forEach((b) => src.appendChild(b));
    const close = dialog.querySelector(".close");
    dialog.innerHTML = "";
    if (close) dialog.appendChild(close);
    dialog.classList.add("tsbn-wide");
    const verb = kind === "burn" ? "Burn" : "Retire";
    const mini = (i) => {
      const k = R.deck[i], c = C[k] || {}, a = art(k);
      return `<button type="button" class="cxt-b tsbn-mini" data-i="${i}" aria-label="${esc(c.name)}"><span class="tsbn-mc">${a ? `<img src="${esc(a)}" alt="">` : ""}<b>${esc(c.name)}</b></span><small>${c.cost ?? 0} cost</small></button>`;
    };
    const order = [...byI.keys()].sort((x, y) => (C[R.deck[x]]?.cost ?? 0) - (C[R.deck[y]]?.cost ?? 0) || (C[R.deck[x]]?.name || "").localeCompare(C[R.deck[y]]?.name || "") || x - y);
    dialog.insertAdjacentHTML("beforeend", `<div class="tsbn"><div class="tsbn-glow" aria-hidden="true"></div>
<div class="tsbn-head"><small class="tstr-k">${kind === "burn" ? `Stravos of Riverside · ${price} gold` : "The inn · free"}</small><h2>${kind === "burn" ? "Into the fire." : "Retire a card."}</h2><p>${kind === "burn" ? "Pick a card from the row below. Whatever you burn is gone for the rest of the run." : "Pick a card from the row below. A retired card leaves the company for the rest of the run, and the evening is spent."}</p></div>
<div class="tsbn-info" aria-live="polite"></div>
<div class="tsbn-stage" aria-live="polite"></div>
<div class="tsbn-row">${order.map(mini).join("")}</div></div>`);
    dialog.appendChild(src);
    const stage = dialog.querySelector(".tsbn-stage"), info = dialog.querySelector(".tsbn-info");
    const show = () => {
      dialog.querySelectorAll(".tsbn-mini").forEach((m) => m.classList.toggle("held", +m.dataset.i === HELD));
      if (HELD == null) {
        stage.innerHTML = `<div class="tsbn-hint">Pick a card to hold it over the fire.</div>`;
        info.innerHTML = `<div><span>Deck</span><b>${R.deck.length}</b></div>${kind === "burn" ? `<div><span>Purse</span><b>◎ ${R.gold}</b></div>` : ""}`;
        return;
      }
      const k = R.deck[HELD], c = C[k] || {}, d = deed(k, HELD), nm = d?.rec?.name;
      const same = R.deck.filter((x) => (C[x]?.cost ?? 0) === (c.cost ?? 0)).length;
      stage.innerHTML = `<div class="tsbn-card">${card(k)}</div><div class="tsbn-acts"><button type="button" class="cxt-b tsbn-go">${verb} ${esc(the(c))}</button><button type="button" class="cxt-b tsbn-back">Put it back</button></div>${nm ? `<p class="tsbn-who">${esc(nm)}, ${esc(a_n(c.name))}${d.rec.f ? `. Has fallen ${d.rec.f} time${d.rec.f === 1 ? "" : "s"}` : ""}.</p>` : ""}`;
      const note = d && d.full && !d.trained ? `<p class="ok">${esc(the(c, true))} has done its deed: ${kind === "burn" ? "an inn would train it free" : "it could train here instead"}.</p>` : d && !d.trained && d.p ? `<p>Its deed is ${d.p} of ${d.n} done. That's lost with it.</p>` : "";
      info.innerHTML = `<div><span>Deck</span><b>${R.deck.length} → <u>${R.deck.length - 1}</u></b></div>${kind === "burn" ? `<div><span>Purse</span><b>◎ ${R.gold} → <u>${R.gold - price}</u></b></div>` : ""}<div><span>${c.cost ?? 0}-cost cards</span><b>${same} → <u>${same - 1}</u></b></div>${note}`;
    };
    show();
    dialog.addEventListener("click", (e) => {
      const m = e.target.closest(".tsbn-mini");
      if (m) { HELD = +m.dataset.i === HELD ? null : +m.dataset.i; return show(); }
      if (e.target.closest(".tsbn-back")) { HELD = null; return show(); }
      if (e.target.closest(".tsbn-go") && HELD != null) byI.get(HELD)?.click();
    });
  }
  const priorService = window.tsShopService;
  if (priorService) window.tsShopService = function (key) {
    const r = priorService.apply(this, arguments);
    if (key === "remove") fireView("burn");
    return r;
  };
  const priorCamp = campBase;
  window.campBase = campBase = function (kind) {
    const r = priorCamp.apply(this, arguments);
    if (kind === "trim") fireView("retire");
    return r;
  };
})();
/* ── end ts-train-burn ── */
