/* Tales of Tsaragor — js/game/42-codex-tabs.js: the Codex's Cards, Enemies and Trinkets tabs.
   Cards, "the binder": filters on the left (company with progress, type, cost, rarity, found
   only), a search and a sort, the cards as a grid (unfound ones as blanks), and the picked card
   large on the right with where it comes from and its training paths.
   Enemies, "the bestiary": the acts (and the strange roads) as painted tabs; in each, the
   finales as tall portraits with your record, monster lairs as Wanted posters, the rank and file
   as round portraits; the picked one is read on the right. The entries are still written by
   21/26-…-codex.js; this layer reads them from the page and lays them out again.
   Trinkets, "the display case": one shelf per group (any company, each company, rare), found
   ones first, "+N more" opens the rest; the picked trinket large on the right. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rec = () => { try { return window.tsRecords ? window.tsRecords() : {}; } catch (e) { return {}; } };
  const ACT_ART = ["assets/2406e40da2a0.webp", "assets/1a7e804da608.webp", "assets/75eb0a304870.webp"];
  const ROMAN = ["I", "II", "III"];
  const COL = ["#e6b54e", "#e8705f", "#76a5e8", "#98c873"];
  const RAR_ORDER = { common: 1, uncommon: 2, rare: 3, legendary: 4 };
  const rarity = (c) => c.rarity || (c.legendary ? "legendary" : c.rare ? "rare" : c.uncommon ? "uncommon" : "common");
  const abs = (u) => { try { return new URL(u, document.baseURI).href; } catch (e) { return u; } };
  const artOf = (id) => (typeof CARD_ART !== "undefined" && CARD_ART[id]) || (typeof EMBEDDED_ASSETS !== "undefined" && C[id] && EMBEDDED_ASSETS[C[id].img]) || "";

  /* the shared frame: a wide dialog, the tabs kept, the rest replaced by our page */
  function stage(cls) {
    const dialog = document.querySelector("#modal .dialog.ts-codex-dialog");
    const main = dialog?.querySelector(".ts-codex-main");
    if (!dialog || !main) return null;
    dialog.classList.add("cxt-wide");
    const store = document.createElement("div");
    store.className = "cxt-store";
    store.hidden = true;
    while (main.nextSibling) store.appendChild(main.nextSibling);
    main.querySelectorAll(":scope > :not(.codex-tabs)").forEach((n) => store.appendChild(n));
    const page = document.createElement("div");
    page.className = "cxt " + cls;
    main.after(page, store);
    return { dialog, page, store };
  }

  /* ════════ Cards: the binder ════════ */
  const FILT = { co: "all", types: new Set(), costs: new Set(), rars: new Set(), styles: new Set(), found: false, q: "", sort: "cost", pick: null, page: 0 };
  // the twelve styles (64's names), one line each for the card page
  const STYLE_TIP = [
    ["Field many different roles; Deploy effects worth repeating.", "Cheap Civilians and Recruits in numbers.", "Units that hold their field grow every turn."],
    ["Spend health on rites; Blood Paid powers the payoffs.", "Sacrifice and death: Fallen counts every loss.", "Wear enemies down with Rot."],
    ["Armor as a trap: Spiked and Shatter.", "A few units, spaced out: Alone and Trophies.", "Wounds make them stronger: Scarred."],
    ["Many Wolves: Gang Up and pack auras.", "Few big Bears that Handlers teach.", "Charge in and hit first, no Handler needed."],
  ];
  const styleIn = (co, id) => (window.tsStyleOf ? window.tsStyleOf(co, id) : -1);
  function styleOfCard(id) {
    const f = factionOf(id);
    for (const co of f >= 0 ? [f] : [0, 1, 2, 3]) { const st = styleIn(co, id); if (st >= 0) return [co, st]; }
    return null;
  }
  const styleName = (co, st) => (window.tsStyleNames?.[co]?.[st]) || ["Combined Arms", "The Levy", "The Drill", "Blood Rites", "Martyrdom", "Rot", "Iron Wall", "Lone Blades", "Undying", "The Pack", "Bear Tamer", "Untamed"][co * 3 + st];
  function factionOf(id) {
    const c = C[id];
    if (!c) return -1;
    if (typeof c.company === "number") return c.company;
    if (typeof c.faction === "number") return c.faction;
    for (let i = 0; i < 4; i++) {
      const inRewards = typeof REWARDS !== "undefined" && (REWARDS[i] || []).includes(id);
      const inDeck = typeof DECKS !== "undefined" && (DECKS[i] || []).includes(id) && !(DECKS.filter((d) => d.includes(id)).length > 1);
      if (inRewards || inDeck) return i;
    }
    return -1;
  }
  const seen = (id) => (window.tsCodexSeenCard ? window.tsCodexSeenCard(id) : (M.seen || []).includes(id));
  const libraryIds = () => Object.keys(C).filter((id) => id !== "free_recruit" && !C[id].enemy && !C[id].tsGhost && !/^trained:/.test(id));
  const inCo = (id, k) => k === "all" || (k === "neutral" ? factionOf(id) < 0 : factionOf(id) === +k);
  const costBucket = (c) => (c.cost >= 5 ? "5+" : String(c.cost ?? 0));
  const typeOf = (c) => (c.type === "unit" ? "unit" : "ritual");

  function whereFrom(id) {
    const c = C[id], f = factionOf(id), r = rarity(c);
    const lines = [];
    if (typeof STARTER_DECKS !== "undefined") {
      const caps = [];
      STARTER_DECKS.forEach((decks, co) => (decks || []).forEach((deck, k) => { if ((deck || []).includes(id)) caps.push(window.tsCaptainName?.(co, k) || CO[co].caps[k][0]); }));
      if (caps.length) lines.push(`In the starting deck of ${caps.slice(0, 3).join(", ")}${caps.length > 3 ? " and others" : ""}.`);
    }
    const who = f >= 0 ? CO[f].name : "any company";
    if (r === "rare" || r === "legendary") lines.push(`A ${r} reward for ${who}, after elites and act finales.`);
    else lines.push(`A card reward for ${who} after battles, and sold by merchants.`);
    return lines;
  }
  function tile(id) {
    const c = C[id], on = FILT.pick === id;
    if (!seen(id)) return `<button type="button" class="cxt-b cxt-tile cxt-blank${on ? " on" : ""}" data-id="${esc(id)}" aria-label="Not yet found"><span>?</span><i>Not yet found</i></button>`;
    const art = artOf(id), r = rarity(c);
    const stat = c.type === "unit" ? `<em><span class="a">⚔ ${esc(c.atk)}</span> <span class="h">♥ ${esc(c.hp)}</span></em>` : `<em class="rt">Ritual</em>`;
    return `<button type="button" class="cxt-b cxt-tile r-${r}${on ? " on" : ""}" data-id="${esc(id)}" aria-label="${esc(c.name)}">` +
      `${art ? `<img src="${esc(art)}" alt="" loading="lazy">` : "<span class=\"cxt-noart\"></span>"}<i class="cxt-cost">${esc(c.cost ?? 0)}</i><b>${esc(c.name)}</b>${stat}</button>`;
  }
  function binderDetail(id) {
    if (!id || !C[id]) return `<p class="cxt-hint">Pick a card to read it here.</p>`;
    if (!seen(id)) return `<div class="cxt-dblank">?</div><small>NOT YET FOUND</small><p class="cxt-hint">Find this card on the road: in card rewards, at merchants, from elites and finales.</p>`;
    const c = C[id], f = factionOf(id), r = rarity(c);
    const head = `${f >= 0 ? `<span style="color:${COL[f]}">${esc(CO[f].icon || "")} ${esc(CO[f].name)}</span>` : "Neutral"} · ${r} · ${c.type === "unit" ? esc(c.role || "unit") : "ritual"}`;
    let big = "";
    try { big = card(id); } catch (e) {}
    const paths = typeof hasUpgradePaths === "function" && hasUpgradePaths(id)
      ? `<button type="button" class="cxt-b cxt-btn" onclick="openCardUpgradePaths('${esc(id)}')">See its training paths →</button>` : "";
    const sty = styleOfCard(id);
    const styleRow = sty ? `<div class="cxt-where cxt-style"><b>Style · ${esc(styleName(sty[0], sty[1]))}${f < 0 ? ` <span style="color:${COL[sty[0]]}">(${esc(CO[sty[0]].name)})</span>` : ""}</b><span>${esc(STYLE_TIP[sty[0]][sty[1]])} Taking it leans your card rewards that way.</span></div>` : "";
    return `<div class="cxt-bigcard">${big}</div><small class="cxt-head">${head}</small>${styleRow}` +
      `<div class="cxt-where"><b>Where it comes from</b>${whereFrom(id).map((l) => `<span>${esc(l)}</span>`).join("")}</div>${paths}`;
  }
  function binderList() {
    const q = FILT.q.trim().toLowerCase();
    let ids = libraryIds().filter((id) => inCo(id, FILT.co));
    ids = ids.filter((id) => {
      const c = C[id], s = seen(id);
      if (FILT.found && !s) return false;
      if (FILT.types.size && !FILT.types.has(typeOf(c))) return false;
      if (FILT.costs.size && !FILT.costs.has(costBucket(c))) return false;
      if (FILT.rars.size && !FILT.rars.has(rarity(c))) return false;
      if (FILT.styles.size && /^\d$/.test(FILT.co) && !FILT.styles.has(String(styleIn(+FILT.co, id)))) return false;
      if (q && !(s && c.name.toLowerCase().includes(q))) return false;
      return true;
    });
    const by = {
      cost: (a, b) => (C[a].cost || 0) - (C[b].cost || 0) || C[a].name.localeCompare(C[b].name),
      name: (a, b) => (seen(b) - seen(a)) || C[a].name.localeCompare(C[b].name),
      rarity: (a, b) => (RAR_ORDER[rarity(C[b])] || 0) - (RAR_ORDER[rarity(C[a])] || 0) || (C[a].cost || 0) - (C[b].cost || 0),
    }[FILT.sort];
    return ids.sort(by);
  }
  let binderFill = null;
  window.addEventListener("tsz:change", () => binderFill?.());
  window.addEventListener("resize", () => binderFill?.());
  function binder() {
    const st = stage("cxt-binder");
    if (!st) return;
    const { page } = st;
    const all = libraryIds();
    const coRow = (k, name, icon, col) => {
      const ids = all.filter((id) => inCo(id, k)), have = ids.filter(seen).length;
      const pct = ids.length ? Math.round((100 * have) / ids.length) : 0;
      return `<button type="button" class="cxt-b cxt-co${FILT.co === k ? " on" : ""}" data-co="${k}" style="--c:${col}"><span class="cxt-co-top"><i>${esc(icon)}</i><b>${esc(name)}</b><em>${have}/${ids.length}</em></span><span class="cxt-bar"><span style="width:${pct}%"></span></span></button>`;
    };
    // filters are stamps, cost coins and rarity gems: game pieces, not web chips
    const chip = (group, v, label, cls = "") => {
      const on = FILT[group].has(v);
      return `<button type="button" class="cxt-b cxt-chip ${cls}${on ? " on" : ""}" data-chip="${group}" data-v="${esc(v)}" aria-pressed="${on}"${cls === "cxt-coin" ? ` aria-label="Cost ${esc(v)}"` : ""}>${cls === "cxt-gem" ? `<i class="g-${esc(v)}"></i>` : ""}${esc(label)}</button>`;
    };
    const coName = FILT.co === "all" ? "All cards" : FILT.co === "neutral" ? "Neutral cards" : CO[+FILT.co].name;
    const coIds = all.filter((id) => inCo(id, FILT.co));
    const list = binderList();
    if (!FILT.pick || !list.includes(FILT.pick)) FILT.pick = list.find(seen) || list[0] || null;
    page.innerHTML =
      `<aside class="cxt-filters"><small>COMPANY</small>` +
      coRow("all", "All cards", "◈", "#e0b862") + CO.map((c, i) => coRow(String(i), c.name, c.icon || "", COL[i])).join("") + coRow("neutral", "Neutral", "◇", "#b8aa8c") +
      (/^\d$/.test(FILT.co) ? `<small>STYLE</small><div class="cxt-chips">${[0, 1, 2].map((st) => chip("styles", String(st), styleName(+FILT.co, st), "cxt-stamp")).join("")}</div>` : "") +
      `<small>TYPE</small><div class="cxt-chips">${chip("types", "unit", "Units", "cxt-stamp")}${chip("types", "ritual", "Rituals", "cxt-stamp")}</div>` +
      `<small>ENERGY COST</small><div class="cxt-chips cxt-coins">${["0", "1", "2", "3", "4", "5+"].map((v) => chip("costs", v, v, "cxt-coin")).join("")}</div>` +
      `<small>RARITY</small><div class="cxt-chips">${["common", "uncommon", "rare", "legendary"].map((v) => chip("rars", v, v[0].toUpperCase() + v.slice(1), "cxt-gem")).join("")}</div>` +
      `</aside>` +
      `<section class="cxt-mid"><div class="cxt-bar-top"><h3>${esc(coName)}</h3><span>${coIds.filter(seen).length} of ${coIds.length} found${list.length !== coIds.length ? ` · ${list.length} shown` : ""}</span><span class="cxt-sp"></span>` +
      `<div class="cxt-seg" role="radiogroup" aria-label="Sort cards">${[["cost", "Cost"], ["name", "Name"], ["rarity", "Rarity"]].map(([v, l]) => `<button type="button" class="cxt-b${FILT.sort === v ? " on" : ""}" role="radio" aria-checked="${FILT.sort === v}" data-sort="${v}">${l}</button>`).join("")}</div></div>` +
      `<div class="cxt-bar-find"><button type="button" class="cxt-b cxt-found" role="switch" aria-checked="${FILT.found}"><span class="cxt-lever${FILT.found ? " on" : ""}"><i></i></span>Found only</button><label class="cxt-search"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 4 9 15l-3 5 5-3L22 6z"/><path d="M4 20h7"/></svg><input type="search" placeholder="Find a card by name" aria-label="Find a card by name" value="${esc(FILT.q)}"></label></div>` +
      `<div class="cxt-grid">${list.length ? "" : `<p class="cxt-hint">No cards match. Clear a filter to see more.</p>`}</div>` +
      `<div class="cxt-pager"${list.length ? "" : " hidden"}><button type="button" class="cxt-b cxt-pg" data-pg="-1" aria-label="Previous page">◀</button><span></span><button type="button" class="cxt-b cxt-pg" data-pg="1" aria-label="Next page">▶</button></div></section>` +
      `<aside class="cxt-detail" aria-live="polite">${binderDetail(FILT.pick)}</aside>`;
    // events
    page.querySelector(".cxt-filters").addEventListener("click", (e) => {
      const co = e.target.closest("[data-co]");
      if (co) { FILT.co = co.dataset.co; FILT.styles.clear(); FILT.pick = null; FILT.page = 0; return binder2(); }
      const ch = e.target.closest("[data-chip]");
      if (ch) { const s = FILT[ch.dataset.chip]; s.has(ch.dataset.v) ? s.delete(ch.dataset.v) : s.add(ch.dataset.v); FILT.page = 0; return binder2(); }
    });
    page.querySelector(".cxt-found").addEventListener("click", () => { FILT.found = !FILT.found; FILT.page = 0; binder2(); });
    page.querySelector(".cxt-seg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-sort]");
      if (b) { FILT.sort = b.dataset.sort; FILT.page = 0; binder2(); }
    });
    const search = page.querySelector(".cxt-search input");
    search.addEventListener("input", (e) => { FILT.q = e.target.value; FILT.page = 0; binder2(true); });
    // the cards come in pages that fit the space: no scrolling
    const grid = page.querySelector(".cxt-grid"), pager = page.querySelector(".cxt-pager");
    const fill = () => {
      if (!list.length || !grid.isConnected) return;
      const cs = getComputedStyle(grid), gap = parseFloat(cs.columnGap) || 12, rowGap = parseFloat(cs.rowGap) || 12;
      const cols = Math.max(1, Math.floor((grid.clientWidth + gap) / (122 + gap)));
      // a phone stacks the columns and the grid has no height of its own: four rows a page
      const rows = grid.clientHeight < 176 ? 4 : Math.max(1, Math.floor((grid.clientHeight + rowGap) / (176 + rowGap)));
      const per = cols * rows, pages = Math.max(1, Math.ceil(list.length / per));
      if (FILT.page == null || FILT.page < 0) FILT.page = Math.max(0, Math.floor(list.indexOf(FILT.pick) / per));
      FILT.page = Math.min(FILT.page, pages - 1);
      grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      grid.innerHTML = list.slice(FILT.page * per, FILT.page * per + per).map(tile).join("");
      pager.querySelector("span").textContent = `Page ${FILT.page + 1} of ${pages}`;
      pager.querySelector('[data-pg="-1"]').disabled = FILT.page === 0;
      pager.querySelector('[data-pg="1"]').disabled = FILT.page >= pages - 1;
      pager.classList.toggle("one", pages === 1);
    };
    const turn = (d) => { const before = FILT.page; FILT.page = Math.max(0, FILT.page + d); fill(); return FILT.page !== before; };
    pager.addEventListener("click", (e) => { const b = e.target.closest("[data-pg]"); if (b && !b.disabled) turn(+b.dataset.pg); });
    let wheelAt = 0;
    grid.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      const now = Date.now();
      if (now - wheelAt < 260) return;
      wheelAt = now;
      turn(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    grid.addEventListener("keydown", (e) => {
      if (e.key === "PageDown" || e.key === "PageUp") { turn(e.key === "PageDown" ? 1 : -1); e.preventDefault(); }
    });
    binderFill = fill;
    requestAnimationFrame(fill);
    fill();
    grid.addEventListener("click", (e) => {
      const t = e.target.closest(".cxt-tile");
      if (!t) return;
      FILT.pick = t.dataset.id;
      page.querySelectorAll(".cxt-tile.on").forEach((x) => x.classList.remove("on"));
      t.classList.add("on");
      page.querySelector(".cxt-detail").innerHTML = binderDetail(FILT.pick);
    });
  }
  // redraw in place, keeping the page and, after typing, the search box focus
  function binder2(keepFocus) {
    const old = document.querySelector("#modal .cxt-binder");
    const caret = old?.querySelector(".cxt-search input")?.selectionStart;
    const store = document.querySelector("#modal .cxt-store");
    old?.remove();
    store?.remove();
    const dialog = document.querySelector("#modal .dialog.ts-codex-dialog");
    if (!dialog) return;
    binder();
    const now = document.querySelector("#modal .cxt-binder");
    if (keepFocus) { const s = now?.querySelector(".cxt-search input"); if (s) { s.focus(); if (caret != null) s.setSelectionRange(caret, caret); } }
  }

  /* split a box's tiles into pages that fit its height (no scrolling); the pager turns them,
     as do the mouse wheel and Page Up/Down. PG keeps the page per list. */
  const PG = {};
  function pageKids(box, pager, key, pickSel) {
    const kids = [...box.children];
    const H = box.clientHeight;
    const pages = [];
    let rest = kids.slice(), guard = 0;
    while (rest.length && guard++ < 60) {
      kids.forEach((k) => (k.style.display = rest.includes(k) ? "" : "none"));
      let n = rest.findIndex((k) => k.offsetTop + k.offsetHeight > H + 1);
      if (n === -1) n = rest.length;
      if (n === 0) n = 1;
      pages.push(rest.slice(0, n));
      rest = rest.slice(n);
    }
    if (!pages.length) pages.push([]);
    const picked = pickSel ? box.querySelector(pickSel) : null;
    if (PG[key] == null && picked) PG[key] = Math.max(0, pages.findIndex((pg) => pg.includes(picked)));
    const show = (i) => {
      PG[key] = Math.max(0, Math.min(pages.length - 1, i || 0));
      kids.forEach((k) => (k.style.display = pages[PG[key]].includes(k) ? "" : "none"));
      if (!pager) return;
      pager.classList.toggle("none", pages.length < 2);
      pager.querySelector("span").textContent = `Page ${PG[key] + 1} of ${pages.length}`;
      pager.querySelector('[data-pg="-1"]').disabled = PG[key] === 0;
      pager.querySelector('[data-pg="1"]').disabled = PG[key] >= pages.length - 1;
    };
    show(PG[key]);
    if (pager && !pager.dataset.wired) {
      pager.dataset.wired = 1;
      pager.addEventListener("click", (e) => { const b = e.target.closest("[data-pg]"); if (b && !b.disabled) show(PG[key] + +b.dataset.pg); });
      let at = 0;
      box.addEventListener("wheel", (e) => {
        if (pages.length < 2 || Math.abs(e.deltaY) < 4) return;
        e.preventDefault();
        if (Date.now() - at < 260) return;
        at = Date.now();
        show(PG[key] + (e.deltaY > 0 ? 1 : -1));
      }, { passive: false });
    }
    return show;
  }
  const PAGER = `<div class="cxt-pager"><button type="button" class="cxt-b cxt-pg" data-pg="-1" aria-label="Previous page">◀</button><span></span><button type="button" class="cxt-b cxt-pg" data-pg="1" aria-label="Next page">▶</button></div>`;

  /* ════════ Enemies: the bestiary ════════ */
  let ACT = 0, PICK = null;
  const GSEL = {}; // the group open in each act
  const faceOf = (a) => (a.querySelector(".cx-face")?.getAttribute("style") || "").match(/url\('([^']+)'\)/)?.[1] || "";
  function readEnemies(box) {
    return [...box.querySelectorAll("section.cx-act")].map((sec, si) => {
      const title = sec.querySelector("h3.cx-h")?.textContent.trim() || "";
      const sub = sec.querySelector(":scope > p.cx-sub")?.textContent.trim() || "";
      const groups = [];
      let g = null;
      for (const el of sec.children) {
        if (el.matches("h4.cx-h4")) { g = { title: el.textContent.trim(), items: [] }; groups.push(g); continue; }
        if (g && el.matches(".cx-bosses, .cx-units")) {
          g.kind = el.matches(".cx-units") ? "units" : "bosses";
          for (const a of el.querySelectorAll(":scope > article")) {
            const unmet = a.classList.contains("cx-unmet");
            const body = a.querySelector(".cx-body") || a.querySelector(":scope > div");
            g.items.push({
              unmet, mon: a.classList.contains("cx-mon"), face: unmet ? "" : faceOf(a),
              name: unmet ? "" : (a.querySelector("h4, h5")?.textContent.trim() || ""),
              sub: a.querySelector("em")?.textContent.trim() || "",
              stat: a.querySelector(".cx-stat")?.textContent.trim() || "",
              rec: a.querySelector(".cx-rec")?.textContent.trim() || "",
              hint: a.querySelector(".cx-locked")?.textContent.trim() || "",
              quote: a.querySelector("blockquote cite")?.textContent.trim() || "",
              body: body ? body.innerHTML : "",
            });
          }
        }
      }
      const enc = sec.querySelector(".cx-enc")?.innerHTML || "";
      const items = groups.flatMap((x) => x.items);
      const firstFace = items.find((x) => x.face)?.face || "";
      return { title, sub, groups, enc, items, art: ACT_ART[si] || firstFace || ACT_ART[1], strange: si > 2 };
    });
  }
  function bestiary() {
    const st = stage("cxt-bestiary");
    if (!st) return;
    const { page, store } = st;
    const box = store.querySelector(".cx.cx-enemies");
    if (!box) { page.remove(); store.hidden = false; return; }
    const intro = box.querySelector(":scope > p.cx-intro")?.textContent.trim() || "";
    const acts = readEnemies(box);
    if (!acts.length) { page.remove(); store.hidden = false; return; }
    if (ACT >= acts.length) ACT = 0;
    const killers = rec().killers || {};
    const draw = () => {
      const A = acts[ACT];
      const tabs = acts.map((a, i) => {
        const met = a.items.filter((x) => !x.unmet).length;
        const label = a.strange ? "The strange roads" : a.title.replace(/^Act [IVX]+ · /, "");
        const kick = a.strange ? "Happenings" : `Act ${ROMAN[i] || i + 1}`;
        return `<button type="button" class="cxt-b cxt-act${i === ACT ? " on" : ""}" data-act="${i}" style="--art:url('${esc(abs(a.art))}')"><span><small>${esc(kick)}</small><b>${esc(label)}</b><i>${met} of ${a.items.length} met</i></span></button>`;
      }).join("");
      let n = 0;
      const ids = [];
      const G = Math.min(GSEL[ACT] ?? 0, A.groups.length - 1);
      const gtabs = A.groups.length > 1 ? `<nav class="cxt-gtabs" aria-label="Kinds">${A.groups.map((g, gi) => `<button type="button" class="cxt-b${gi === G ? " on" : ""}" data-g="${gi}">${esc(g.title)} <em>${g.items.filter((x) => !x.unmet).length} / ${g.items.length}</em></button>`).join("")}</nav>` : "";
      const groupHtml = A.groups.map((g, gi) => {
        if (gi !== G) { n += g.items.length; g.items.forEach((x) => ids.push(x)); return ""; }
        const met = g.items.filter((x) => !x.unmet).length;
        const head = A.groups.length > 1 ? "" : `<small class="cxt-gh">${esc(g.title)} <em>${met} of ${g.items.length}</em></small>`;
        if (g.kind === "units") {
          return `<div class="cxt-group">${head}<div class="cxt-rounds">${g.items.map((x) => {
            const i = n++; ids.push(x);
            return `<button type="button" class="cxt-b cxt-round${x.unmet ? " unmet" : ""}" data-i="${i}" aria-label="${esc(x.unmet ? "Not yet seen" : x.name)}">` +
              (x.unmet || !x.face ? `<span class="cxt-rpic q">?</span>` : `<span class="cxt-rpic" style="background-image:url('${esc(x.face)}')"></span>`) +
              `<b>${esc(x.unmet ? "Not yet seen" : x.name)}</b>${x.stat && !x.unmet ? `<em>${esc(x.stat)}</em>` : ""}</button>`;
          }).join("")}</div></div>`;
        }
        const posters = g.items.every((x) => x.mon);
        return `<div class="cxt-group">${head}<div class="${posters ? "cxt-posters" : "cxt-portraits"}">${g.items.map((x) => {
          const i = n++; ids.push(x);
          if (posters) {
            return `<button type="button" class="cxt-b cxt-poster${x.unmet ? " unmet" : ""}" data-i="${i}" aria-label="${esc(x.unmet ? "Monster not yet found" : x.name)}"><span class="cxt-wanted">Wanted</span>` +
              (x.unmet || !x.face ? `<span class="cxt-ppic q"></span>` : `<span class="cxt-ppic" style="background-image:url('${esc(x.face)}')"></span>`) +
              `<b>${esc(x.unmet ? "Not yet found" : x.name)}</b>${x.quote || x.hint ? `<i>${esc(x.unmet ? x.hint : x.quote)}</i>` : ""}</button>`;
          }
          const killed = !x.unmet && killers[x.name] ? `Killed you ${killers[x.name] === 1 ? "once" : killers[x.name] + " times"}` : "";
          const note = [killed, x.rec].filter(Boolean).join(" · ");
          return `<button type="button" class="cxt-b cxt-portrait${x.unmet ? " unmet" : ""}" data-i="${i}" aria-label="${esc(x.unmet ? "Not yet faced" : x.name)}">` +
            (x.unmet || !x.face ? `<span class="cxt-bpic q"></span>` : `<span class="cxt-bpic" style="background-image:url('${esc(x.face)}')"></span>`) +
            `<span class="cxt-plate"><b>${esc(x.unmet ? "? ? ?" : x.name)}</b>${!x.unmet && x.sub ? `<em>${esc(x.sub)}</em>` : ""}<i>${esc(x.unmet ? x.hint : note)}</i></span></button>`;
        }).join("")}</div></div>`;
      }).join("");
      // the first face of the open group, unless the pick is already in it
      const start = A.groups.slice(0, G).reduce((a, g) => a + g.items.length, 0), end = start + (A.groups[G]?.items.length || 0);
      if (PICK == null || !ids[PICK] || PICK < start || PICK >= end) { const f = ids.slice(start, end).findIndex((x) => !x.unmet); PICK = start + Math.max(0, f); }
      page.innerHTML = `<nav class="cxt-acts" aria-label="Acts">${tabs}</nav>` +
        `<div class="cxt-bwrap"><section class="cxt-bmain">${A.sub ? `<p class="cxt-sub">${esc(A.sub)}</p>` : intro && ACT === 0 ? `<p class="cxt-sub">${esc(intro)}</p>` : ""}${gtabs}${groupHtml}${PAGER}${A.enc && A.groups[G]?.kind === "units" ? `<p class="cxt-enc">${A.enc}</p>` : ""}</section>` +
        `<aside class="cxt-detail cxt-bdetail" aria-live="polite"></aside></div>`;
      const gbox = page.querySelector(".cxt-group > :not(small)");
      if (gbox) pageKids(gbox, page.querySelector(".cxt-bmain .cxt-pager"), `e${ACT}:${G}`, `[data-i="${PICK}"]`);
      page.querySelector(".cxt-gtabs")?.addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (b) { GSEL[ACT] = +b.dataset.g; PICK = null; draw(); } });
      const show = (i) => {
        const x = ids[i];
        if (!x) return;
        PICK = i;
        page.querySelectorAll(".cxt-bmain [data-i].on").forEach((el) => el.classList.remove("on"));
        page.querySelector(`.cxt-bmain [data-i="${i}"]`)?.classList.add("on");
        page.querySelector(".cxt-bdetail").innerHTML = (x.unmet || !x.face ? `<div class="cxt-dblank">?</div>` : `<div class="cxt-dpic" style="background-image:url('${esc(x.face)}')"></div>`) + `<div class="cxt-dbody">${x.body}</div>`;
      };
      page.querySelector(".cxt-acts").addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b) { ACT = +b.dataset.act; PICK = null; draw(); } });
      page.querySelector(".cxt-bmain").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) show(+b.dataset.i); });
      show(PICK);
    };
    draw();
  }

  /* ════════ Trinkets: the display case ════════ */
  let TPICK = null, TSEC = null;
  const tFound = (id) => window.tsDevFullLibrary === true || (M.seenTrinkets || []).includes(id);
  const tArt = (id) => (typeof PORTRAIT_ART !== "undefined" && PORTRAIT_ART["t_" + id]) || "";
  function howToFind(t) {
    const who = t.company === undefined ? "" : `Only ${CO[t.company]?.name || "one company"} are offered it. `;
    return who + (t.rare ? "A rare trinket: offered after elites and act finales." : "Defeat elites or visit a quartermaster.");
  }
  function trinketDetail(id) {
    const t = T[id];
    if (!t) return `<p class="cxt-hint">Pick a trinket to read it here.</p>`;
    const head = `${t.company === undefined ? "Any company" : `<span style="color:${COL[t.company]}">${esc(CO[t.company].icon || "")} ${esc(CO[t.company].name)}</span>`} · ${t.rare ? "rare" : "common"} trinket`;
    if (!tFound(id)) return `<div class="cxt-dblank round">?</div><small class="cxt-head">${head}</small><h3 class="cxt-dname">Not yet found</h3><div class="cxt-where"><b>How to find it</b><span>${esc(howToFind(t))}</span></div>`;
    const lore = (typeof RELIC_LORE !== "undefined" && RELIC_LORE[id]) || "";
    return `<div class="cxt-tbig" style="background-image:url('${esc(tArt(id))}')"></div><small class="cxt-head">${head}</small><h3 class="cxt-dname">${esc(t.name)}</h3>` +
      `<p class="cxt-ttext">${esc(t.text)}</p>${lore ? `<p class="cxt-lore">${esc(lore)}</p>` : ""}<div class="cxt-where"><b>How to find it</b><span>${esc(howToFind(t))}</span></div>`;
  }
  function trinkets() {
    const st = stage("cxt-case");
    if (!st) return;
    const { page } = st;
    const ids = Object.keys(T);
    const groups = [
      ["any", "Any company · common", "#d9a85a", ids.filter((id) => T[id].company === undefined && !T[id].rare)],
      ...CO.map((c, i) => [String(i), c.name, COL[i], ids.filter((id) => T[id].company === i)]),
      ["rare", "Rare · any company", "#e0703a", ids.filter((id) => T[id].company === undefined && T[id].rare)],
    ];
    const found = ids.filter(tFound).length;
    if (!TPICK || !T[TPICK]) TPICK = ids.find(tFound) || ids[0];
    const shown = groups.filter(([, , , list]) => list.length);
    if (!shown.some(([k]) => k === TSEC)) TSEC = (shown.find(([, , , list]) => list.includes(TPICK)) || shown[0])[0];
    const item = (id) => {
      const f = tFound(id), on = id === TPICK;
      return `<button type="button" class="cxt-b cxt-trink${f ? "" : " unmet"}${on ? " on" : ""}" data-t="${esc(id)}" aria-label="${esc(f ? T[id].name : "Not yet found")}">` +
        (f ? `<span class="cxt-tpic" style="background-image:url('${esc(tArt(id))}')"></span>` : `<span class="cxt-tpic q">?</span>`) +
        `<b>${esc(f ? T[id].name : "Not found")}</b></button>`;
    };
    const nav = shown.map(([key, label, col, list]) =>
      `<button type="button" class="cxt-b cxt-tsec${key === TSEC ? " on" : ""}" data-sec="${key}" style="--c:${col}"><b>${esc(label)}</b><i>${list.filter(tFound).length} / ${list.length}</i></button>`).join("");
    const [, secLabel, secCol, secList] = shown.find(([k]) => k === TSEC);
    const sorted = secList.slice().sort((a, b) => tFound(b) - tFound(a) || (T[a].rare - T[b].rare));
    page.innerHTML = `<nav class="cxt-tsecs" aria-label="Shelves"><small>${found} of ${ids.length} found</small>${nav}</nav>` +
      `<section class="cxt-tmain"><div class="cxt-bar-top"><h3 style="color:${secCol}">${esc(secLabel)}</h3><span class="cxt-note">${secList.filter(tFound).length} of ${secList.length} found · each company has its own, and the rarest come from elites and finales.</span></div>` +
      `<div class="cxt-tgrid">${sorted.map(item).join("")}</div>${PAGER}</section>` +
      `<aside class="cxt-detail cxt-tdetail" aria-live="polite">${trinketDetail(TPICK)}</aside>`;
    pageKids(page.querySelector(".cxt-tgrid"), page.querySelector(".cxt-tmain .cxt-pager"), "t:" + TSEC, ".cxt-trink.on");
    page.querySelector(".cxt-tsecs").addEventListener("click", (e) => {
      const b = e.target.closest("[data-sec]");
      if (b) { TSEC = b.dataset.sec; redraw("trinkets"); }
    });
    page.querySelector(".cxt-tgrid").addEventListener("click", (e) => {
      const b = e.target.closest("[data-t]");
      if (!b) return;
      TPICK = b.dataset.t;
      page.querySelectorAll(".cxt-trink.on").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      page.querySelector(".cxt-tdetail").innerHTML = trinketDetail(TPICK);
    });
  }
  function redraw(tab) {
    document.querySelector("#modal .cxt")?.remove();
    const store = document.querySelector("#modal .cxt-store");
    if (store) { const main = document.querySelector("#modal .ts-codex-main"); while (store.firstChild) main.parentElement.appendChild(store.firstChild); store.remove(); }
    if (tab === "trinkets") trinkets();
  }

  const VIEWS = { cards: binder, enemies: bestiary, trinkets };
  const prior = window.codex;
  window.codex = codex = function (tab) {
    const r = prior.apply(this, arguments);
    const view = VIEWS[tab];
    if (view) { try { view(); } catch (e) { console.error("Codex " + tab + ":", e); } }
    return r;
  };
})();
