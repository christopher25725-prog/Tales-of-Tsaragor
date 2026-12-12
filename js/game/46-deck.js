/* ── ts-deck: the company deck as one list, with the picked card big ──
   Replaces showDeck(). Every copy is its own row (copies can carry different deeds, names and
   scars), sorted by cost (or by name, or by how close the deed is). Filters: all, units,
   tactics, ready to train. Each row: cost, art, name (and the soldier's name once named),
   type and stats, tags (Trained, Veteran, scar), and the deed as a bar.
   The picked card shows big on the right with the real card frame, its deed, its scar, and
   the ways it can be trained (each path's name, cost, stats and text). */
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || CARD_ART[baseCardId(k)])) || (typeof EMBEDDED_ASSETS !== "undefined" && C[k] && EMBEDDED_ASSETS[C[k].img]) || "";
  const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const ROLE = (c) => (c.role ? c.role.charAt(0).toUpperCase() + c.role.slice(1) : "");
  let FILTER = "all", SORT = "cost", PICK = 0;

  function deed(k, i) {
    const D = window.TS_DEEDS;
    if (!D || !D.eligible(k)) return null;
    const r = D.recAt(i);
    if (!r) return null;
    const trained = String(k).startsWith("trained:");
    const n = D.need(k), p = Math.min(r.p || 0, n);
    const text = D.DEED[D.kind(k)].text(n);
    const full = trained ? !!r.vet : !!r.ready;
    return {
      label: trained ? (r.vet ? "Veteran" : "Veteran deed: " + text.charAt(0).toLowerCase() + text.slice(1)) : text,
      p, n, full, trained, rec: r,
      state: full ? (trained ? "A veteran" : "Ready to train") : `${p}/${n}`,
    };
  }

  function rows() {
    const out = (R?.deck || []).map((k, i) => {
      const c = C[k] || {};
      return { k, i, c, d: deed(k, i) };
    });
    window.TS_DEEDS?.sync?.();
    return out;
  }

  function shown(all) {
    let L = all.filter((r) => FILTER === "all" || (FILTER === "units" ? r.c.type === "unit" : FILTER === "tactics" ? r.c.type !== "unit" : r.d && r.d.full && !r.d.trained));
    const nm = (r) => r.d?.rec?.name || r.c.name || "";
    if (SORT === "name") L.sort((a, b) => nm(a).localeCompare(nm(b)));
    else if (SORT === "deed") L.sort((a, b) => (b.d ? (b.d.full ? 2 : b.d.p / b.d.n) : -1) - (a.d ? (a.d.full ? 2 : a.d.p / a.d.n) : -1));
    else L.sort((a, b) => (a.c.cost ?? 0) - (b.c.cost ?? 0) || (a.c.type === "unit" ? 0 : 1) - (b.c.type === "unit" ? 0 : 1) || (a.c.name || "").localeCompare(b.c.name || "") || a.i - b.i);
    return L;
  }

  function bar(d) {
    if (!d) return `<div class="tsdk-deed none">No deed</div>`;
    const pct = d.full ? 100 : Math.round((100 * d.p) / d.n);
    return `<div class="tsdk-deed${d.full ? " full" : ""}"><div><span>${esc(d.label)}</span><b>${esc(d.state)}</b></div><i><s style="width:${pct}%"></s></i></div>`;
  }

  function tags(r) {
    const t = [];
    if (String(r.k).startsWith("trained:")) t.push(`<em class="tr">Trained</em>`);
    if (r.d?.rec?.vet) t.push(`<em class="vet">Veteran</em>`);
    const s = r.d?.rec?.scar && window.TS_DEEDS?.SCARS?.[r.d.rec.scar];
    if (s) t.push(`<em class="${s.good ? "good" : "bad"}" title="${esc(s.text)}">${esc(s.name)}</em>`);
    if (r.c.rare) t.push(`<em class="rare">Rare</em>`);
    return t.join("");
  }

  function typeLine(c) {
    const kind = c.type === "unit" ? "Unit" + (ROLE(c) ? " · " + ROLE(c) : "") : "Tactic";
    const st = c.type === "unit" ? ` · ⚔ ${c.atk ?? 0} ♥ ${c.hp ?? 0}` : "";
    return kind + st;
  }

  function row(r) {
    const a = art(r.k), nm = r.d?.rec?.name;
    return `<button type="button" class="cxt-b tsdk-row${r.i === PICK ? " on" : ""}" data-i="${r.i}">
<span class="tsdk-cost">${r.c.cost ?? 0}</span>${a ? `<img src="${esc(a)}" alt="">` : `<span class="tsdk-noart"></span>`}
<span class="tsdk-name"><span><b>${esc(nm || r.c.name || r.k)}</b>${nm ? `<small>${esc(r.c.name)}</small>` : ""}${tags(r)}</span><small>${esc(typeLine(r.c))}</small></span>${bar(r.d)}</button>`;
  }

  function paths(k) {
    const base = baseCardId(k);
    if (String(k).startsWith("trained:") || typeof hasUpgradePaths !== "function" || !hasUpgradePaths(base)) return "";
    const b = C[base];
    const list = Object.keys(cardUpgradePaths[base]).map((p) => {
      const key = registerTrainedCard(base, p);
      const t = key && C[key];
      if (!t) return "";
      const stats = [];
      if (t.cost !== b.cost) stats.push(`costs ${t.cost}`);
      if (t.type === "unit" && (t.atk !== b.atk || t.hp !== b.hp)) stats.push(`⚔ ${t.atk} ♥ ${t.hp}`);
      const txt = plain(t.text) !== plain(b.text) ? plain(t.text) : "";
      const a = art(key);
      return `<div class="tsdk-path">${a ? `<img src="${esc(a)}" alt="">` : ""}<div><b>${esc(t.name)}</b>${stats.length ? `<small>${esc(stats.join(" · "))}</small>` : ""}${txt ? `<p>${esc(txt)}</p>` : ""}</div></div>`;
    }).join("");
    return list;
  }

  function side(all) {
    const r = all.find((x) => x.i === PICK) || all[0];
    if (!r) return `<p class="tsdk-empty">Your deck is empty.</p>`;
    const d = r.d, nm = d?.rec?.name;
    const s = d?.rec?.scar && window.TS_DEEDS?.SCARS?.[d.rec.scar];
    const p = paths(r.k);
    const trainHead = !p ? "" : d?.full ? `<div class="tsdk-k ok">Ready to train · ${String(p.match(/tsdk-path/g)?.length || 0)} ways at the next inn</div>` : `<div class="tsdk-k">Can be trained into, once its deed is done</div>`;
    const plainTrain = !p && d && !d.trained && typeof canTrainCard === "function" && canTrainCard(baseCardId(r.k))
      ? `<div class="tsdk-k${d.full ? " ok" : ""}">${d.full ? "Ready to train at the next inn" : "Once its deed is done, an inn can train it"}</div><p class="tsdk-note">${r.c.type === "unit" ? "+1 Attack and +1 Health." : "Costs 1 less."}</p>` : "";
    return `<div class="tsdk-card">${card(r.k)}</div>
${nm ? `<div class="tsdk-who"><b>${esc(nm)}</b>, ${/^[aeiou]/i.test(r.c.name) ? "an" : "a"} ${esc(r.c.name)}${d?.rec?.f ? ` · has fallen ${d.rec.f} time${d.rec.f === 1 ? "" : "s"}` : ""}</div>` : ""}
${s ? `<div class="tsdk-scar ${s.good ? "good" : "bad"}"><b>${esc(s.name)}</b> ${esc(s.text)}</div>` : ""}
<div class="tsdk-sdeed">${bar(d)}</div>
${trainHead}${p ? `<div class="tsdk-paths">${p}</div>` : ""}${plainTrain}`;
  }

  function draw(dialog) {
    const box = dialog.querySelector(".tsdk");
    if (!box) return;
    const all = rows();
    const L = shown(all);
    if (!L.find((r) => r.i === PICK)) PICK = L[0]?.i ?? 0;
    const units = all.filter((r) => r.c.type === "unit").length;
    const ready = all.filter((r) => r.d && r.d.full && !r.d.trained).length;
    const chip = (f, t) => `<button type="button" class="cxt-b tsdk-chip${FILTER === f ? " on" : ""}" data-f="${f}">${t}</button>`;
    const srt = (s, t) => `<button type="button" class="cxt-b tsdk-sort${SORT === s ? " on" : ""}" data-s="${s}">${t}</button>`;
    box.innerHTML =
      `<div class="tsdk-main"><div class="tsdk-bar">${chip("all", "All " + all.length)}${chip("units", "Units " + units)}${chip("tactics", "Tactics " + (all.length - units))}${chip("ready", "Ready to train " + ready)}<span class="tsdk-gap"></span><span class="tsdk-sl">Sort</span>${srt("cost", "Cost")}${srt("name", "Name")}${srt("deed", "Deed")}</div>` +
      `<div class="tsdk-head"><span>Cost</span><span></span><span>Card</span><span>Deed</span></div>` +
      `<div class="tsdk-list">${L.map(row).join("") || `<p class="tsdk-empty">${FILTER === "ready" ? "No card has finished its deed yet." : "Nothing here."}</p>`}</div></div>` +
      `<aside class="tsdk-side" aria-live="polite">${side(all)}</aside>`;
  }

  showDeck = function () {
    if (!R) return codex();
    const all = rows();
    // open on a card that is ready to train, else where you were, else the first row
    const ready = all.find((r) => r.d && r.d.full && !r.d.trained);
    if (ready) PICK = ready.i;
    else if (!all.find((r) => r.i === PICK)) PICK = shown(all)[0]?.i ?? 0;
    modal(`<small>YOUR COMPANY DECK</small><h2>${R.deck.length} cards</h2><p class="tsdk-sub">Every card has a deed. Finish it and an inn can train the card. Fallen units return next battle.</p><div class="tsdk"></div>`, true);
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog) return;
    dialog.classList.add("tsdk-wide");
    draw(dialog);
    dialog.querySelector(".tsdk-row.on")?.scrollIntoView?.({ block: "nearest" });
    dialog.addEventListener("click", (e) => {
      const f = e.target.closest("[data-f]");
      if (f) { FILTER = f.dataset.f === FILTER ? "all" : f.dataset.f; return draw(dialog); }
      const s = e.target.closest("[data-s]");
      if (s) { SORT = s.dataset.s; return draw(dialog); }
      const r = e.target.closest(".tsdk-row");
      if (r) {
        PICK = +r.dataset.i;
        dialog.querySelectorAll(".tsdk-row.on").forEach((x) => x.classList.remove("on"));
        r.classList.add("on");
        const aside = dialog.querySelector(".tsdk-side");
        if (aside) aside.innerHTML = side(rows());
      }
    });
  };
  window.showDeck = showDeck;
})();
/* ── end ts-deck ── */
