/* Tales of Tsaragor — js/game/38-codex-home.js: the Codex front page and the portrait gallery.
   Front page: opening the Codex (codex() with no tab, or "home") shows how much of the road is
   written down: a progress ring, a picture tile for each part with its count, the cards found
   most recently, and the parts closest to complete. Counts come from the parts themselves.
   Heroes & Villains becomes a wall of framed portraits, grouped as before; pick one to read
   their whole entry beside the wall. The entries are still built by 21/26-…-codex.js and kept
   (hidden) on the page; the gallery reads them. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rec = () => { try { return window.tsRecords ? window.tsRecords() : {}; } catch (e) { return {}; } };
  const PARTS = [
    ["cards", "Cards", ["assets/f2ae60436cc3.webp", "assets/77e443b9ff37.webp", "assets/bedffe6c7436.webp"]],
    ["companies", "Companies & Captains", ["assets/2f938995bf43.webp", "assets/0da6ca1ffc92.webp", "assets/91532255e4d6.webp"]],
    ["heroes", "Heroes & Villains", ["assets/80cab172c184.webp", "assets/d45d58e63ab3.webp", "assets/2ae7f71706d5.webp"]],
    ["trinkets", "Trinkets", ["assets/43cb1446d58c.webp", "assets/86fd9655b945.webp", "assets/15ccd4fbf35e.webp"]],
    ["enemies", "Enemies", ["assets/da28a13d17c4.webp", "assets/989439d9b1f9.webp", "assets/57b9d0ff8589.webp"]],
  ];
  const HINT = { cards: "Card rewards, merchants and elites", companies: "Lead each captain on a contract", heroes: "Meet them on the road", trinkets: "Elites, finales and quartermasters", enemies: "Fight them to write them down" };

  /* how much of each part is written down: drawn once, counted from what it shows */
  function count(prior, tab) {
    if (tab === "cards") return cardCounts().all;
    if (tab === "trinkets") { const ids = Object.keys(T); return [ids.filter((id) => (M.seenTrinkets || []).includes(id)).length, ids.length]; }
    if (tab === "companies") { const caps = rec().captains || {}; return [Object.values(caps).filter((r) => r && r.runs > 0).length, CO.reduce((n, co) => n + co.caps.length, 0) || 12]; }
    prior(tab);
    const m = document.querySelector("#modal");
    const q = (s) => m.querySelectorAll(s).length;
    if (tab === "heroes") { const all = q(".cx-heroes article"); return [all - q(".cx-heroes article.cx-unmet"), all]; }
    if (tab === "enemies") { const all = q(".cx-enemies article"); return [all - q(".cx-enemies article.cx-unmet"), all]; }
    return [0, 0];
  }
  // cards, all and per company, counted from the cards page itself (it ends on "all cards")
  let cc = null;
  function cardCounts() {
    if (cc) return cc;
    cc = {};
    for (const k of ["0", "1", "2", "3", "neutral", "all"]) {
      window.codexCardsFaction(k);
      const m = document.querySelector("#modal");
      const all = m.querySelectorAll(".ts-codex-dialog .card").length;
      cc[k] = [all - m.querySelectorAll(".ts-codex-dialog .card.ts-undiscovered-card").length, all];
    }
    return cc;
  }
  function companyGaps() {
    const c = cardCounts();
    return ["0", "1", "2", "3", "neutral"].map((k) => ({ name: k === "neutral" ? "Neutral cards" : CO[+k]?.name || "A company", left: c[k][1] - c[k][0], unit: "card", hint: HINT.cards }));
  }

  function home(prior) {
    cc = null;
    const counts = {};
    for (const [tab] of PARTS) { try { counts[tab] = count(prior, tab); } catch (e) { counts[tab] = [0, 0]; } }
    const near0 = companyGaps();
    prior("cards");
    const main = document.querySelector("#modal .ts-codex-dialog .ts-codex-main");
    if (!main) return;
    while (main.nextSibling) main.nextSibling.remove();
    main.querySelectorAll(":scope > :not(.codex-tabs)").forEach((n) => n.remove());
    const h2 = main.parentElement.querySelector(":scope > h2");
    if (h2) h2.textContent = "Codex";
    markTab("home");
    const found = Object.values(counts).reduce((s, [a]) => s + a, 0), total = Object.values(counts).reduce((s, [, b]) => s + b, 0) || 1;
    const pct = Math.round((100 * found) / total);
    const R0 = 54, circ = 2 * Math.PI * R0;
    const ring = `<svg class="cxh-ring" role="img" aria-label="${pct} percent written down" viewBox="0 0 140 140"><circle cx="70" cy="70" r="${R0}" fill="none" stroke="rgba(201,168,106,.2)" stroke-width="9"/><circle cx="70" cy="70" r="${R0}" fill="none" stroke="#e0b862" stroke-width="9" stroke-linecap="round" stroke-dasharray="${((circ * pct) / 100).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 70 70)"/><text x="70" y="79" text-anchor="middle">${pct}%</text></svg>`;
    const tiles = PARTS.map(([tab, name, art]) => {
      const [a, b] = counts[tab];
      return `<button type="button" class="cxh-tile" onclick="codex('${tab}')"><span class="cxh-art">${art.map((s) => `<span style="background-image: url('${s}')"></span>`).join("")}</span>` +
        `<span class="cxh-body"><span class="cxh-row"><b>${esc(name)}</b><i>${a} / ${b}</i></span><span class="cxh-bar"><span style="width: ${b ? Math.round((100 * a) / b) : 0}%"></span></span></span></button>`;
    }).join("");
    const seen = ((typeof M !== "undefined" && M?.seen) || []).filter((id) => C[id] && !C[id].enemy);
    const recent = seen.slice(-5).reverse();
    const near = [
      ...near0,
      ...["heroes", "enemies", "trinkets"].map((t) => ({ name: PARTS.find((p) => p[0] === t)[1], left: counts[t][1] - counts[t][0], unit: t === "heroes" ? "face" : t === "enemies" ? "foe" : "trinket", hint: HINT[t] })),
    ].filter((x) => x.left > 0).sort((x, y) => x.left - y.left).slice(0, 3);
    main.insertAdjacentHTML("afterend",
      `<div class="cxh"><div class="cxh-head">${ring}<div><small>WHAT THE ROAD HAS SHOWN YOU</small><p>${found} of ${total} entries written down. The rest are still out there.</p></div></div>` +
      `<div class="cxh-tiles">${tiles}</div>` +
      `<div class="cxh-low"><section><small>RECENTLY FOUND</small>${recent.length ? `<div class="cxh-recent">${recent.map((id) => { try { return card(id); } catch (e) { return ""; } }).join("")}</div>` : `<p class="cxh-empty">New cards show up here as you find them.</p>`}</section>` +
      `<section><small>CLOSE TO COMPLETE</small>${near.length ? near.map((x) => `<div class="cxh-near"><span></span><div><b>${esc(x.name)} · ${x.left} ${x.unit}${x.left === 1 ? "" : "s"} left</b><i>${esc(x.hint)}</i></div></div>`).join("") : `<p class="cxh-empty">Everything is written down.</p>`}</section></div></div>`);
  }

  /* the tab strip: an Overview tab first, and the right one lit */
  function markTab(tab) {
    const tabs = document.querySelector("#modal .ts-codex-dialog .codex-tabs");
    if (!tabs) return;
    if (!tabs.querySelector(".cxh-tab")) tabs.insertAdjacentHTML("afterbegin", `<button class="cxh-tab" onclick="codex('home')">Overview</button>`);
    tabs.querySelectorAll(":scope > button").forEach((b) => {
      const t = (b.getAttribute("onclick") || "").match(/codex\('([^']+)'\)/)?.[1];
      b.classList.toggle("active", t === tab);
    });
  }

  /* ════════ Heroes & Villains as a portrait gallery ════════
     Sections with their counts on the left, one section's faces in the middle, the picked
     face on the right. */
  let secAt = 0;
  function gallery() {
    const box = document.querySelector("#modal .cx.cx-heroes");
    if (!box || box.querySelector(".cxg")) return;
    const groups = [];
    let cur = null;
    for (const el of [...box.children]) {
      if (el.matches("h3.cx-h")) { cur = { title: el.textContent.trim(), sub: "", items: [] }; groups.push(cur); continue; }
      if (cur && el.matches("p.cx-sub")) { cur.sub = el.textContent.trim(); continue; }
      if (cur) cur.items.push(...el.querySelectorAll("article"));
    }
    const intro = box.querySelector(":scope > p.cx-intro")?.textContent.trim() || "";
    const hide = document.createElement("div");
    hide.className = "cxg-store";
    hide.hidden = true;
    while (box.firstChild) hide.appendChild(box.firstChild);
    const faceOf = (a) => (a.querySelector(".cx-face")?.getAttribute("style") || "").match(/url\('([^']+)'\)/)?.[1] || "";
    const frames = [];
    const shown = groups.filter((g) => g.items.length);
    // the sections are a list with counts; the wall shows one section's faces
    const nav = shown.map((g, gi) => {
      const met = g.items.filter((a) => !a.classList.contains("cx-unmet")).length;
      return `<button type="button" class="cxg-sec" data-g="${gi}"><b>${esc(g.title.replace(/^Elites of Act (\w+) · .*$/, "Act $1 elites"))}</b><i>${met} / ${g.items.length}</i></button>`;
    }).join("");
    const walls = shown.map((g, gi) => {
      const tiles = g.items.map((a) => {
        const i = frames.push(a) - 1;
        const locked = a.classList.contains("cx-unmet");
        const face = faceOf(a), name = a.querySelector("h4")?.textContent.trim() || "";
        const hint = a.querySelector(".cx-locked")?.textContent.trim() || a.querySelector(".cx-body p")?.textContent.trim() || "";
        return `<button type="button" class="cxg-frame${locked ? " cxg-unmet" : ""}" data-i="${i}" aria-label="${esc(locked ? "Not yet met" : name)}">` +
          (locked || !face ? `<span class="cxg-pic cxg-q">?</span>` : `<span class="cxg-pic" style="background-image: url('${esc(face)}')"></span>`) +
          `<span class="cxg-plate">${esc(locked ? hint : name)}</span></button>`;
      }).join("");
      return `<section class="cxg-group" data-g="${gi}" hidden><h3>${esc(g.title)}</h3>${g.sub ? `<p>${esc(g.sub)}</p>` : ""}<div class="cxg-wall">${tiles}</div></section>`;
    }).join("");
    const met = frames.filter((a) => !a.classList.contains("cx-unmet")).length;
    box.insertAdjacentHTML("afterbegin", `<div class="cxg cxg-3"><nav class="cxg-secs" aria-label="Sections"><small>${met} of ${frames.length} met</small>${nav}</nav><div class="cxg-left">${walls}</div><aside class="cxg-detail" aria-live="polite"></aside></div>`);
    if (intro) box.querySelector(".cxg-secs").setAttribute("title", intro);
    box.appendChild(hide);
    const detail = box.querySelector(".cxg-detail");
    const pick = (i) => {
      const a = frames[i];
      if (!a) return;
      box.querySelectorAll(".cxg-frame.cxg-on").forEach((f) => f.classList.remove("cxg-on"));
      box.querySelector(`.cxg-frame[data-i="${i}"]`)?.classList.add("cxg-on");
      const locked = a.classList.contains("cx-unmet"), face = faceOf(a);
      detail.innerHTML = (locked || !face ? `<span class="cxg-big cxg-q">?</span>` : `<span class="cxg-big" style="background-image: url('${esc(face)}')"></span>`) +
        `<div class="cxg-text">${a.querySelector(".cx-body")?.innerHTML || ""}</div>`;
    };
    box.querySelector(".cxg-left").addEventListener("click", (e) => {
      const f = e.target.closest(".cxg-frame");
      if (f) pick(+f.dataset.i);
    });
    const open = (gi) => {
      secAt = gi;
      box.querySelectorAll(".cxg-sec").forEach((b) => b.classList.toggle("on", +b.dataset.g === gi));
      box.querySelectorAll(".cxg-group").forEach((g) => (g.hidden = +g.dataset.g !== gi));
      const tiles = [...box.querySelectorAll(`.cxg-group[data-g="${gi}"] .cxg-frame`)];
      const first = tiles.find((t) => !t.classList.contains("cxg-unmet")) || tiles[0];
      if (first) pick(+first.dataset.i);
    };
    box.querySelector(".cxg-secs").addEventListener("click", (e) => {
      const b = e.target.closest(".cxg-sec");
      if (b) open(+b.dataset.g);
    });
    open(Math.min(secAt, shown.length - 1));
  }

  const priorCodex = window.codex;
  window.codex = codex = function (tab) {
    if (tab === undefined || tab === "home") {
      try { home((t) => priorCodex.call(this, t)); return; } catch (e) { console.error("Codex home:", e); return priorCodex.call(this, "cards"); }
    }
    const r = priorCodex.apply(this, arguments);
    try { markTab(tab); if (tab === "heroes") gallery(); } catch (e) { console.error("Codex gallery:", e); }
    return r;
  };
})();
/* ── end ts-codex-home ── */
