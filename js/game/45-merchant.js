/* ── ts-merchant: the travelling merchant as a market cart ──
   The stall is still built by 15-road-stops-shop.js (stock, prices, services, the elites'
   extras); this file lays what it drew out again, with Stravos's painting behind:
   · the cards hang on a rope, each with a paper price tag that is its Buy button
     (half price and already-trained written on the tag);
   · the curios lie on a red cloth as round medallions with their price;
   · the services are wooden signs (one each per visit);
   · the purse, the elites' extras and "Return to the road" sit bottom right, and one of
     Stravos's lines is in a speech bubble.
   Every button keeps the onclick it had, so buying, burning, training and restocking work
   as before. The old layout is replaced in a microtask, after every wrapper of shop() ran. */
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ROMAN = ["I", "II", "III", "IV"];
  const TILT = [-3, 2.5, -1.5, 3, -2.5, 1.5, -3, 2];
  const cost = (txt) => (String(txt || "").match(/(\d+)\s*gold/i) || [])[1] || "";

  function draw() {
    const old = document.querySelector("#app > section.tss-shop");
    const a = R?.active;
    if (!old || !a || a.type !== "shop") return;
    const sel = old.querySelector(".selection");
    if (!sel) return;

    // what the old stall drew
    const quote = sel.querySelector(".tsn-stravos")?.textContent.replace(/^[“"]|[”"]$/g, "") || a.tsStravos || "";
    const wares = [...sel.querySelectorAll(".tss-wares > .tss-ware")].map((w) => ({
      card: w.querySelector(".card, article"),
      tag: w.querySelector(".tss-tag"),
      btn: w.querySelector("button"),
    }));
    const curios = [...sel.querySelectorAll(".tss-curios > .tss-ware")].map((w) => {
      const btn = w.querySelector("button");
      const id = btn?.getAttribute("onclick")?.match(/'([^']+)'/)?.[1];
      return { id, btn, only: w.classList.contains("tsr-shop-only") || /MERCHANT ONLY/i.test(w.textContent) };
    }).filter((c) => c.id);
    const services = [...sel.querySelectorAll(".tss-services > .tss-service")].map((s) => ({
      title: s.querySelector("b")?.textContent || "",
      text: s.querySelector("p")?.textContent || "",
      btn: s.querySelector("button"),
      used: s.classList.contains("tss-used"),
    }));
    const extras = sel.querySelector(".actions .tsr-inn");
    const ret = [...sel.querySelectorAll(".actions > button")].find((b) => /completeStop/.test(b.getAttribute("onclick") || ""));

    // the new stall
    const out = document.createElement("section");
    out.className = `tsm road-stop-merchant act-${R.act + 1}`;
    const kicker = `Stravos of Riverside · travelling merchant · Act ${ROMAN[R.act] || R.act + 1}${a.trait === "market" ? " · market road, 15% off" : ""}${a.tsDiscount ? " · a quarter off" : ""}`;
    const n = Math.max(1, wares.length);
    out.style.setProperty("--n", n);
    out.innerHTML =
      `<div class="tsm-top"><div class="tsm-head"><small>${esc(kicker)}</small><h1>Pay before the next battle.</h1></div>${quote ? `<div class="tsm-say">“${esc(quote)}”</div>` : ""}</div>` +
      `<div class="tsm-line"><svg class="tsm-rope" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 6 Q 500 40 1000 4" /></svg><div class="tsm-wares"></div></div>` +
      `<div class="tsm-low"><div class="tsm-cloth"></div><div class="tsm-signs"><small>Services · one each per visit</small></div><div class="tsm-side"></div></div>`;

    const row = out.querySelector(".tsm-wares");
    if (!wares.length) row.innerHTML = `<p class="tsm-empty">Sold out. The rope hangs empty. Stravos counts his coin twice and sighs at it.</p>`;
    wares.forEach((w, i) => {
      const it = document.createElement("div");
      it.className = "tsm-ware";
      it.style.setProperty("--t", TILT[i % TILT.length] + "deg");
      const peg = document.createElement("span");
      peg.className = "tsm-peg";
      it.appendChild(peg);
      if (w.card) it.appendChild(w.card);
      if (w.btn) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tsm-tag";
        b.setAttribute("onclick", w.btn.getAttribute("onclick") || "");
        b.disabled = w.btn.disabled;
        const sale = w.tag?.classList.contains("tss-sale"), trained = w.tag?.classList.contains("tss-seasoned");
        b.innerHTML = `${sale ? "<b class=\"sale\">Half price</b>" : trained ? "<b class=\"trained\">Trained</b>" : ""}${esc(cost(w.btn.textContent))} gold`;
        b.title = "Buy" + (w.card?.querySelector("h3, .card-name, b")?.textContent ? " " + w.card.querySelector("h3, .card-name, b").textContent.trim() : "");
        it.appendChild(b);
      }
      row.appendChild(it);
    });

    const cloth = out.querySelector(".tsm-cloth");
    cloth.innerHTML = curios.length
      ? curios
          .map((c) => {
            const t = T[c.id] || {};
            const art = (typeof PORTRAIT_ART !== "undefined" && PORTRAIT_ART["t_" + c.id]) || "";
            const lore = (typeof RELIC_LORE !== "undefined" && RELIC_LORE[c.id]) || "";
            return `<div class="tsm-curio${t.rare ? " rare" : ""}"><span class="tsm-disc" data-inspect="trinket" data-entry="${esc(c.id)}" tabindex="0">${art ? `<img src="${esc(art)}" alt="">` : `<i>${esc((t.name || "?")[0])}</i>`}</span>
<small>${t.rare ? "Rare" : "Common"}${c.only ? " · merchant only" : ""}</small><b>${esc(t.name || c.id)}</b><span>${esc(t.text || "")}</span>${lore ? `<em>${esc(lore)}</em>` : ""}
<button type="button" class="tsm-tag" onclick="${esc(c.btn.getAttribute("onclick") || "")}" ${c.btn.disabled ? "disabled" : ""}>${esc(cost(c.btn.textContent))} gold</button></div>`;
          })
          .join("")
      : `<p class="tsm-empty">No curios left on the cloth.</p>`;

    const signs = out.querySelector(".tsm-signs");
    services.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tsm-sign" + (s.used ? " used" : "");
      b.setAttribute("onclick", s.btn?.getAttribute("onclick") || "");
      b.disabled = !s.btn || s.btn.disabled;
      const price = s.used ? "Done" : cost(s.btn?.textContent) ? cost(s.btn.textContent) + " gold" : esc(s.btn?.textContent || "");
      b.innerHTML = `<span class="tsm-sh"><b>${esc(s.title)}</b><i>${price}</i></span><span class="tsm-st">${esc(s.text)}${!s.used && b.disabled && /tonic/i.test(s.title) && R.hp >= R.max ? " You're at full health." : ""}</span>`;
      signs.appendChild(b);
    });

    const side = out.querySelector(".tsm-side");
    if (extras) side.appendChild(extras);
    side.insertAdjacentHTML("beforeend", `<div class="tsm-purse"><span class="tsm-coin"></span><b>${R.gold}</b><span>gold in the purse<br><small>♥ ${R.hp}/${R.max} · ${R.deck.length} cards</small></span></div>`);
    const back = document.createElement("button");
    back.type = "button";
    back.className = "tsm-go";
    back.setAttribute("onclick", ret?.getAttribute("onclick") || "completeStop()");
    back.textContent = "Return to the road →";
    side.appendChild(back);

    old.replaceWith(out);
  }
  window.tsMerchantDraw = draw;

  // the first visit: 16-story picks Stravos's line after the stall is drawn, so draw again
  const priorShop = shop;
  window.shop = shop = function () {
    const r = priorShop.apply(this, arguments);
    queueMicrotask(() => {
      try {
        draw();
        const say = document.querySelector("#app > .tsm .tsm-say");
        if (!say && R?.active?.tsStravos) document.querySelector("#app > .tsm .tsm-top")?.insertAdjacentHTML("beforeend", `<div class="tsm-say">“${esc(R.active.tsStravos)}”</div>`);
      } catch (e) {
        console.warn("ts-merchant", e);
      }
    });
    return r;
  };
})();
/* ── end ts-merchant ── */
