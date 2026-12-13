/* ── ts-journal: the contract journal as a chapter book ──
   Replaces journal(), and the Trinkets button opens it too (showTrinkets()).
   · Left: the three acts (done / here now / ahead, with wins and gold for the ones you've
     walked) and a few numbers for the whole run.
   · Middle: a parchment page for the chosen act, one entry per stop: where it was (setting
     out, stop N, finale), an icon for the kind of stop, its name, what happened (the journal
     lines), and the gold and health it cost or paid in the margin.
   · Right: the commission now, who rides with you (named mercenaries and recruited elites),
     and the trinkets you carry as medallions, with where each was found.
   To know where each line happened, every save notes for any new journal line the act, the
   stop, its kind and name, and the gold and health at that moment (R.tsJ, one per line), and
   for any new trinket where it was found (R.tsTrFrom). Lines from before this update have no
   stop and are grouped per act as "Earlier on the road". */
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ROMAN = ["I", "II", "III"];
  const actName = (i) => (window.TS_DATA?.acts || [])[i]?.name || (typeof ACTS !== "undefined" && ACTS[i]?.name) || "Act " + ROMAN[i];
  const KIND = {
    battle: ["⚔", "#7a5a30"], elite: ["♛", "#8a5a10"], boss: ["♜", "#9a3a2a"], event: ["?", "#3d5f86"],
    camp: ["⌂", "#3f6a2a"], shop: ["◎", "#8a5a10"], start: ["⚑", "#7a5a30"], stop: ["✦", "#5a4a8a"],
  };

  /* ── 1. noting where each line happened ── */
  function here() {
    const a = R.active;
    let t = a?.type || "", title = "";
    if (a?.dstop) {
      const s = window.tsStopInfo?.(a.dstop);
      t = "stop";
      title = s?.title || "";
    } else if (a?.tsEvent?.title) title = a.tsEvent.title;
    else if (t === "camp") title = "An inn beside the road";
    else if (t === "shop") title = "Stravos's stall";
    return { a: R.act, r: a ? a.row : -1, n: a?.id || "", t: t || (R.row < 0 ? "start" : ""), ti: title, g: R.gold, h: R.hp };
  }
  function sync() {
    if (!R || !Array.isArray(R.journal)) return;
    if (!Array.isArray(R.tsJ)) {
      // a run from before this update: what is already written has no stop
      R.tsJ = R.journal.length > 2 ? R.journal.map(() => ({ old: 1 })) : [];
      R.tsTrFrom = R.tsTrFrom || {};
      if (R.journal.length > 2) (R.trinkets || []).forEach((id) => (R.tsTrFrom[id] = { old: 1 }));
    }
    if (R.tsJ.length > R.journal.length) R.tsJ.length = R.journal.length;
    while (R.tsJ.length < R.journal.length) R.tsJ.push(here());
    const F = (R.tsTrFrom ||= {});
    (R.trinkets || []).forEach((id) => {
      if (!F[id]) F[id] = R.journal.length <= 2 && !R.wins ? { start: 1 } : { a: R.act, r: R.active ? R.active.row : -1, t: R.active?.type || "" };
    });
  }
  const priorSave = save;
  window.save = save = function () {
    try { sync(); } catch (e) {}
    return priorSave.apply(this, arguments);
  };

  /* ── 2. reading it back ── */
  function entries() {
    sync();
    // a line without a stop takes its act from "Accepted … in Act N" lines above it
    let act = 0;
    return R.journal.map((text, i) => {
      const m = R.tsJ[i] || { old: 1 };
      const acc = /in Act (\d)/.exec(text);
      if (m.old) { if (acc) act = Math.max(0, Math.min(2, +acc[1] - 1)); }
      else act = m.a;
      return { text, i, m, act };
    });
  }
  function groups(list, a) {
    const G = [];
    let prev = null;
    list.filter((e) => e.act === a).forEach((e) => {
      const key = e.m.old ? "old" : `${e.m.r}|${e.m.n}|${e.m.t}`;
      if (!prev || prev.key !== key) G.push((prev = { key, m: e.m, lines: [], first: e.i, last: e.i }));
      prev.lines.push(e.text);
      prev.last = e.i;
    });
    // gold and health: the last note of a stop against the last note before it
    G.forEach((g) => {
      if (g.m.old) return;
      const end = R.tsJ[g.last], before = [...R.tsJ.slice(0, g.first)].reverse().find((x) => !x.old);
      if (before && end) { g.dg = end.g - before.g; g.dh = end.h - before.h; }
    });
    return G;
  }
  function title(g) {
    if (g.key === "old") return "Earlier on the road";
    const t = g.m.t;
    if (t === "battle" || t === "elite" || t === "boss") {
      for (const l of g.lines) { const m = /^Defeated (.+?)\. Earned/.exec(l); if (m) return m[1]; }
    }
    if (g.m.ti) return g.m.ti;
    if (t === "start") return R.act === 0 && g.m.a === 0 ? "Faraday" : "Setting out";
    for (const l of g.lines) { const m = /^Encounter: (.+?) —/.exec(l); if (m) return m[1]; }
    return (typeof TYPES !== "undefined" && TYPES[t]?.[1]) || "On the road";
  }
  function where(g) {
    if (g.key === "old") return "";
    if (g.m.t === "boss") return "Finale";
    if (g.m.r < 0 || g.m.t === "start") return "Setting out";
    return "Stop " + (g.m.r + 1);
  }
  const money = (g) => {
    const out = [];
    if (g.dg) out.push(`<span class="${g.dg > 0 ? "up" : "down"}">${g.dg > 0 ? "+" : "−"}${Math.abs(g.dg)} ◎</span>`);
    if (g.dh) out.push(`<span class="${g.dh > 0 ? "heal" : "hurt"}">${g.dh > 0 ? "+" : "−"}${Math.abs(g.dh)} ♥</span>`);
    return out.join("");
  };

  /* ── 3. the page ── */
  let ACT = null;
  function actCard(i, list) {
    const done = i < R.act, now = i === R.act;
    const G = groups(list, i).filter((g) => g.key !== "old");
    const wins = list.filter((e) => e.act === i && /^Defeated /.test(e.text)).length;
    const gold = G.reduce((s, g) => s + Math.max(0, g.dg || 0), 0);
    const state = done ? `Done · ${wins} win${wins === 1 ? "" : "s"}${gold ? " · +" + gold + " gold" : ""}` : now ? `Here now${R.row >= 0 ? " · stop " + (R.row + 1) + " of " + (R.route?.length || 11) : ""}` : "Ahead";
    return `<button type="button" class="cxt-b tsj-act${ACT === i ? " on" : ""}${i > R.act ? " ahead" : ""}" data-act="${i}" ${i > R.act ? "disabled" : ""}><small>Act ${ROMAN[i]}</small><b>${esc(actName(i))}</b><span>${esc(state)}</span></button>`;
  }
  function page(list) {
    const G = groups(list, ACT);
    const head = `<div class="tsj-ph"><div><small>Act ${ROMAN[ACT]} · ${ACT < R.act ? "behind you" : "here now"}</small><h3>${esc(actName(ACT))}</h3></div><em>${G.filter((g) => g.key !== "old").length} stops written down</em></div>`;
    if (!G.length) return head + `<p class="tsj-none">Nothing written yet for this act.</p>`;
    return head + G.map((g) => {
      const k = KIND[g.key === "old" ? "start" : g.m.t] || KIND.event;
      return `<div class="tsj-e"><span class="tsj-w">${esc(where(g))}</span><span class="tsj-i" style="--k:${k[1]}">${k[0]}</span><div class="tsj-t"><b>${esc(title(g))}</b><p>${g.lines.map(esc).join(" ")}</p></div><span class="tsj-m">${money(g)}</span></div>`;
    }).join("");
  }
  function companions() {
    const seen = new Set();
    return (R.deck || []).filter((id) => {
      const b = typeof baseCardId === "function" ? baseCardId(id) : id;
      const named = (typeof NAMED !== "undefined" && NAMED.includes(b)) || /^ts_elite_/.test(b) || b === "ts_brakkus";
      if (!named || seen.has(b)) return false;
      seen.add(b);
      return true;
    });
  }
  function foundAt(id) {
    const f = R.tsTrFrom?.[id];
    if (!f || f.old) return "";
    if (f.start) return "Carried from the start";
    const kind = f.t === "boss" ? "finale" : f.t === "elite" ? "elite" : f.t === "shop" ? "merchant" : f.t === "event" ? "encounter" : f.t || "";
    return `Found in Act ${ROMAN[f.a] || f.a + 1}${f.r >= 0 ? ", stop " + (f.r + 1) : ""}${kind ? " · " + kind : ""}`;
  }
  function side() {
    const c = window.tsContractSummary?.();
    const comp = companions();
    const tr = R.trinkets || [];
    const art = (k) => (typeof CARD_ART !== "undefined" && (CARD_ART[k] || CARD_ART[baseCardId(k)])) || "";
    return `<div class="tsj-k">The commission now</div>` +
      (c ? `<div class="tsj-box"><b>${esc(c.name)}</b><span>${esc(c.text)}</span><small>${c.status === "open" ? `${c.progress} of ${c.need} · pays ${esc(c.pay)}` : c.status === "fulfilled" ? "Fulfilled" : c.status === "ended" ? "Ended your own way" : "Expired"}</small></div>` : `<p class="tsj-none">No commission this act.</p>`) +
      `<div class="tsj-k">Riding with you</div>` +
      (comp.length ? `<div class="tsj-comp">${comp.map((id) => `<span title="${esc(C[id]?.name)}">${art(id) ? `<img src="${esc(art(id))}" alt="">` : "<i></i>"}<b>${esc((C[id]?.name || "").split(",")[0])}</b></span>`).join("")}</div>` : `<p class="tsj-none">Only your own company so far.</p>`) +
      `<div class="tsj-k">Trinkets carried · ${tr.length}</div>` +
      (tr.length ? `<div class="tsj-tr">${tr.map((id) => {
        const t = T[id] || {}, a = (typeof PORTRAIT_ART !== "undefined" && PORTRAIT_ART["t_" + id]) || "", f = foundAt(id);
        return `<div class="tsj-trow${t.rare ? " rare" : ""}"><span class="tsj-disc" data-inspect="trinket" data-entry="${esc(id)}" tabindex="0">${a ? `<img src="${esc(a)}" alt="">` : `<i>${esc((t.name || "?")[0])}</i>`}</span><div><b>${esc(t.name || id)}</b><span>${esc(t.text || "")}</span>${f ? `<small>${esc(f)}</small>` : ""}</div></div>`;
      }).join("")}</div>` : `<p class="tsj-none">No trinkets yet. Elites and finales always offer one.</p>`);
  }
  function draw(dialog) {
    const box = dialog.querySelector(".tsj");
    if (!box) return;
    const list = entries();
    const wins = list.filter((e) => /^Defeated /.test(e.text)).length;
    box.innerHTML =
      `<nav class="tsj-acts">${[0, 1, 2].map((i) => actCard(i, list)).join("")}<div class="tsj-run"><small>This run</small>${wins} victories · ${R.deck.length} cards<br>${companions().length} riding with you · ${(R.trinkets || []).length} trinket${(R.trinkets || []).length === 1 ? "" : "s"}</div></nav>` +
      `<article class="tsj-page">${page(list)}</article>` +
      `<aside class="tsj-side">${side()}</aside>`;
    const pg = box.querySelector(".tsj-page");
    if (pg && ACT === R.act) pg.scrollTop = pg.scrollHeight;
  }

  journal = function () {
    if (!R) return codex("world");
    ACT = Math.min(2, Math.max(0, R.act));
    modal(`<small>CONTRACT JOURNAL</small><h2>The road so far</h2><div class="tsj"></div>`, true);
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog) return;
    dialog.classList.add("tsj-wide");
    draw(dialog);
    dialog.addEventListener("click", (e) => {
      const a = e.target.closest("[data-act]");
      if (a && !a.disabled) { ACT = +a.dataset.act; draw(dialog); }
    });
  };
  window.journal = journal;
  // the Trinkets button: the trinkets you carry as medallions, each with its effect, its lore
  // and where it was found
  window.showTrinkets = showTrinkets = function () {
    if (!R) return codex("trinkets");
    const tr = R.trinkets || [];
    const lore = (id) => (typeof RELIC_LORE !== "undefined" && RELIC_LORE[id]) || "";
    const cards = tr.map((id) => {
      const t = T[id] || {}, a = (typeof PORTRAIT_ART !== "undefined" && PORTRAIT_ART["t_" + id]) || "";
      const co = t.company === undefined || t.company === null ? "Any company" : CO[t.company]?.name || "Any company";
      return `<div class="tstk-c${t.rare ? " rare" : ""}"><small>${t.rare ? "Rare" : "Common"} · ${esc(co)}</small>` +
        `<span class="tstk-disc">${a ? `<img src="${esc(a)}" alt="">` : `<i>${esc((t.name || "?")[0])}</i>`}</span>` +
        `<h3>${esc(t.name || id)}</h3><p>${esc(t.text || "")}</p>${lore(id) ? `<em>${esc(lore(id))}</em>` : ""}<b>${esc(foundAt(id))}</b></div>`;
    }).join("");
    modal(`<small>WHAT THE COMPANY CARRIES</small><h2>Trinkets · ${tr.length}</h2>` +
      (tr.length ? `<div class="tstk">${cards}</div>` : `<p class="tstk-none">No trinkets yet. Elites and act finales always offer one, and the merchant sells a few.</p>`) +
      `<div class="tstk-foot"><button onclick="journal()">Open the journal →</button></div>`, true);
    document.querySelector("#modal .dialog")?.classList.add("tstk-wide");
  };
  window.tsJournalSync = sync;
})();
/* ── end ts-journal ── */
