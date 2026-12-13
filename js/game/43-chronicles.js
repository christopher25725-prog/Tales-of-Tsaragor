/* Tales of Tsaragor — js/game/43-chronicles.js: the Chronicles of the Fallen as a memorial wall.
   The front: a band of numbers (expeditions, how many came back, the deadliest foe, the longest
   road, the captain led most), filters, and a wall of portrait plaques, one per run, the fallen
   in sepia and the ones who came back in colour with a gold frame, each with a stripe in its
   company's colour. The picked run is read on the right. "Read the whole entry" opens the
   Keeper's page for that run (the old chronicle's details, laid out as one page in the same dark
   colours): who it was, what ended it, the numbers, the whole last muster, trinkets, elites,
   veterans and what they beat. Earlier layers kept the data on M.history[i].rec. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const COL = ["#e6b54e", "#e8705f", "#76a5e8", "#98c873"];
  const ROMAN = ["I", "II", "III"];
  const rec = () => { try { return window.tsRecords ? window.tsRecords() : {}; } catch (e) { return {}; } };
  const list = () => (Array.isArray(M.history) ? M.history : []);
  const portrait = (co, k) => { try { return PORTRAIT_ART["cap_" + CAPTAIN_KEYS[co][k]] || ""; } catch (e) { return ""; } };
  const capName = (r) => r.rec?.captainName || window.tsCaptainName?.(r.company, r.captain) || CO[r.company]?.caps?.[r.captain]?.[0] || "A captain";
  const capTitle = (r) => CO[r.company]?.caps?.[r.captain]?.[0] || "";
  const date = (t) => (t ? new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
  const cardArt = (id) => (typeof CARD_ART !== "undefined" && CARD_ART[id]) || (typeof EMBEDDED_ASSETS !== "undefined" && C[id] && EMBEDDED_ASSETS[C[id].img]) || "";
  const bossName = (id) => { try { return TS_BOSSES.name(id) || id; } catch (e) { return id; } };
  const bossArt = (id) => { try { return TS_BOSSES.get(id)?.portrait || window.TS_DATA?.bossPortraits?.[id] || ""; } catch (e) { return ""; } };
  const monName = (id) => window.tsMonsters?.[id]?.name || id;
  const monArt = (id) => cardArt(window.tsMonsters?.[id]?.unit || id);
  // a foe's picture from its name: a boss, a monster, or a card with that name
  function foeArt(name, where) {
    if (where?.boss) return bossArt(where.boss);
    if (where?.monster) return monArt(where.monster);
    if (!name) return "";
    try { const b = TS_BOSSES.list().find((d) => d.name === name); if (b) return bossArt(b.id); } catch (e) {}
    const m = Object.entries(window.tsMonsters || {}).find(([, x]) => x.name === name);
    if (m) return monArt(m[0]);
    const id = Object.keys(C).find((k) => C[k].name === name);
    return id ? cardArt(id) : "";
  }
  const ENDINGS = { expose: "The Truth Told", sell: "Silence Bought", helion: "Helion's Bargain", bells: "Ring the Bells", iron: "Draghul's Own" };
  const endName = (e) => ENDINGS[e] || window.tsEndingNames?.[e] || "";
  function cause(r) {
    const w = r.rec?.where;
    if (r.win) return `Came back${endName(r.ending) ? " · " + endName(r.ending) : ""}`;
    if (w?.abandoned) return `Turned back in Act ${ROMAN[(w.act || r.act) - 1] || r.act}`;
    const who = w ? (w.boss ? bossName(w.boss) : w.monster ? monName(w.monster) : w.enemy) : "";
    return who ? `Fell to ${who}` : `Fell in Act ${ROMAN[r.act - 1] || r.act}`;
  }
  function whereLong(r) {
    const w = r.rec?.where;
    if (r.win && window.tsEndingSummary?.[r.ending]) return window.tsEndingSummary[r.ending];
    if (r.win) return r.ending === "expose" ? "Completed the contract and exposed the evidence." : r.ending === "sell" ? "Completed the contract and sold their silence." : r.ending === "helion" ? "Took Helion's bargain. Serves Draghul now." : r.ending === "bells" ? "Rang the abbey's bells. Still ringing." : r.ending === "iron" ? "Claimed the iron, and made Helion kneel." : "Completed the contract.";
    if (!w) return `Fell in Act ${ROMAN[r.act - 1] || r.act}.`;
    if (w.abandoned) return `Abandoned the contract in Act ${ROMAN[w.act - 1] || w.act}.`;
    const what = w.boss ? "the act boss, " + bossName(w.boss) : w.monster ? "the monster hunt, " + monName(w.monster) : w.type === "elite" ? "an elite fight against " + w.enemy : w.enemy;
    return `Fell to ${what} on turn ${w.turn} · Act ${ROMAN[w.act - 1] || w.act}, stop ${w.stop}.`;
  }
  const state = (r) => (r.win ? "won" : r.rec?.where?.abandoned ? "turned" : "fell");

  let FILTER = "all", PICK = 0, VIEW = "wall";
  const shown = () => list().map((r, i) => ({ r, i })).filter(({ r }) => FILTER === "all" || (FILTER === "won" ? r.win : FILTER === "fell" ? !r.win : String(r.company) === FILTER));

  /* ── the band of numbers ── */
  function band() {
    const L = list(), S = rec();
    const won = L.filter((r) => r.win).length;
    const killers = Object.entries(S.killers || {}).sort((a, b) => b[1] - a[1]);
    const deadly = killers[0];
    const longest = L.reduce((m, r) => Math.max(m, r.rec?.minutes || 0), 0);
    const led = {};
    for (const r of L) { const k = r.company + ":" + r.captain; led[k] = (led[k] || 0) + 1; }
    const top = Object.entries(led).sort((a, b) => b[1] - a[1])[0];
    const stat = (v, k, img, small) => `<div class="chr-stat">${img ? `<span class="chr-sface" style="background-image:url('${esc(img)}')"></span>` : ""}<div><b class="${small ? "sm" : ""}">${esc(v)}</b><small>${esc(k)}</small></div></div>`;
    let topHtml = "";
    if (top) { const [co, k] = top[0].split(":").map(Number); topHtml = stat(window.tsCaptainName?.(co, k) || CO[co]?.caps?.[k]?.[0] || "", `Most led · ${top[1]} run${top[1] === 1 ? "" : "s"}`, portrait(co, k), true); }
    return `<div class="chr-band">${stat(L.length, "Expeditions")}${stat(won, "Came back")}` +
      (deadly ? stat(deadly[0], `Deadliest · ${deadly[1]} compan${deadly[1] === 1 ? "y" : "ies"}`, foeArt(deadly[0]), true) : "") +
      (longest ? stat(`${longest} min`, "Longest road") : "") + topHtml +
      `<span class="chr-sp"></span><div class="chr-chips">${[["all", "All"], ["won", "Came back"], ["fell", "Fell"]].map(([v, l]) => `<button type="button" class="cxt-b chr-chip${FILTER === v ? " on" : ""}" data-f="${v}">${l}</button>`).join("")}` +
      `${CO.map((c, i) => `<button type="button" class="cxt-b chr-chip${FILTER === String(i) ? " on" : ""}" data-f="${i}" style="--c:${COL[i]}" title="${esc(c.name)}"><i>${esc(c.icon || "")}</i></button>`).join("")}</div></div>`;
  }

  /* ── one plaque ── */
  function plaque({ r, i }) {
    const st = state(r), img = portrait(r.company, r.captain);
    return `<button type="button" class="cxt-b chr-plaque chr-${st}${i === PICK ? " on" : ""}" data-i="${i}" style="--c:${COL[r.company] || "#b8aa8c"}" aria-label="${esc(capName(r) + ", " + cause(r))}">` +
      `<span class="chr-pic" style="background-image:url('${esc(img)}')"></span><span class="chr-stripe"></span>${r.win ? `<span class="chr-tag">Came back</span>` : ""}` +
      `<span class="chr-plate"><b>${esc(capName(r))}</b><span class="chr-co"><i>${esc(CO[r.company]?.icon || "")}</i> ${esc(CO[r.company]?.name || "")}</span><em>${esc(cause(r))}</em><span class="chr-date">${esc(date(r.date))}</span></span></button>`;
  }

  /* ── the picked run, short ── */
  function side(i) {
    const r = list()[i];
    if (!r) return `<p class="cxt-hint">Your finished expeditions will hang here.</p>`;
    const rc = r.rec, st = state(r);
    const nums = [[r.wins, "Battles won"], rc && [rc.goldEarned, "Gold earned"], rc && [rc.deck.length, "Cards"], rc?.minutes && [rc.minutes, "Minutes"]].filter(Boolean);
    const beat = rc ? [...(rc.bosses || []).map((b) => [bossArt(b), bossName(b)]), ...(rc.monsters || []).map((m) => [monArt(m), monName(m)])] : [];
    const w = rc?.where;
    const killer = !r.win && w && !w.abandoned ? (w.boss ? bossName(w.boss) : w.monster ? monName(w.monster) : w.enemy) : "";
    return `<small class="chr-when chr-${st}">${esc(date(r.date))} · ${st === "won" ? "came back" : st === "turned" ? "turned back" : "fell"}</small>` +
      `<h3 class="chr-name">${esc(capName(r))}</h3><div class="chr-co2" style="color:${COL[r.company]}">${esc(CO[r.company]?.icon || "")} ${esc(CO[r.company]?.name || "")}${capTitle(r) ? " · " + esc(capTitle(r)) : ""}</div>` +
      `<p class="chr-where">${esc(whereLong(r))}${r.win && endName(r.ending) ? ` Ending: <b>${esc(endName(r.ending))}</b>` : ""}</p>` +
      (killer ? `<div class="chr-killer">${foeArt(killer, w) ? `<span class="chr-kpic" style="background-image:url('${esc(foeArt(killer, w))}')"></span>` : ""}<span><small>Killed by</small><b>${esc(killer)}</b></span></div>` : "") +
      `<div class="chr-nums">${nums.map(([v, k]) => `<div><b>${esc(v)}</b><small>${esc(k)}</small></div>`).join("")}</div>` +
      (beat.length ? `<div><small>Defeated</small><div class="chr-beat">${beat.map(([a, n]) => (a ? `<span class="chr-bpic" style="background-image:url('${esc(a)}')" title="${esc(n)}"></span>` : "")).join("")}<span>${beat.map(([, n]) => esc(n)).join(" · ")}</span></div></div>` : "") +
      (rc ? `<div><small>${r.win ? "The company that came home" : "The company's last muster"}</small>${fan(rc.deck)}</div>` : `<p class="cxt-hint">Recorded before detailed chronicles were kept.</p>`) +
      (rc ? `<button type="button" class="cxt-b chr-read" data-read="${i}">Read the whole entry →</button>` : "");
  }
  function best(deck, n) {
    const R = { legendary: 4, rare: 3, uncommon: 2, common: 1 };
    const rar = (c) => c.rarity || (c.rare ? "rare" : c.uncommon ? "uncommon" : "common");
    return [...new Set(deck)].filter((id) => C[id]).sort((a, b) => (R[rar(C[b])] || 0) - (R[rar(C[a])] || 0) || (C[b].cost || 0) - (C[a].cost || 0)).slice(0, n);
  }
  function fan(deck) {
    const ids = best(deck || [], 5), mid = (ids.length - 1) / 2;
    return `<div class="chr-fan">${ids.map((id, k) => `<span class="chr-mini" style="--r:${((k - mid) * 4).toFixed(1)}deg">${cardArt(id) ? `<img src="${esc(cardArt(id))}" alt="">` : "<i></i>"}<b>${esc(C[id].name)}</b></span>`).join("")}</div>`;
  }

  /* ── the whole entry: the Keeper's page ── */
  function entry(i) {
    const L = list(), r = L[i];
    if (!r) return "";
    const rc = r.rec, st = state(r), w = rc?.where, name = capName(r);
    const killer = !r.win && w && !w.abandoned ? (w.boss ? bossName(w.boss) : w.monster ? monName(w.monster) : w.enemy) : "";
    const nums = [[r.wins, "Battles won"], rc && [rc.goldEarned, "Gold earned"], rc && [rc.played, "Cards played"], rc && [`${rc.hp}/${rc.max}`, "Health at the end"], rc?.minutes && [rc.minutes, "Minutes"]].filter(Boolean);
    const counts = {};
    for (const id of rc?.deck || []) counts[id] = (counts[id] || 0) + 1;
    const rar = (c) => c.rarity || (c.rare ? "rare" : c.uncommon ? "uncommon" : "common");
    const deck = Object.entries(counts).filter(([id]) => C[id]).sort((a, b) => (C[a[0]].cost || 0) - (C[b[0]].cost || 0) || C[a[0]].name.localeCompare(C[b[0]].name))
      .map(([id, n]) => `<span class="chr-chip-card r-${rar(C[id])}">${cardArt(id) ? `<img src="${esc(cardArt(id))}" alt="">` : "<i></i>"}<em>${esc(C[id].cost ?? "")}</em><b>${esc(C[id].name)}</b>${n > 1 ? `<u>×${n}</u>` : ""}</span>`).join("");
    const trink = (rc?.trinkets || []).filter((id) => T[id]).map((id) => `<span class="chr-trk"><span style="background-image:url('${esc(PORTRAIT_ART?.["t_" + id] || "")}')"></span>${esc(T[id].name)}</span>`).join("");
    const fates = Object.entries(rc?.fates || {}).map(([id, f]) => `${esc((window.tsEliteRoster || []).find((e) => e.id === id)?.short || id)} <i>${f === "recruit" ? "recruited" : f === "spare" ? "spared" : f === "kill" ? "killed" : esc(f)}</i>`).join(" · ");
    const vets = (rc?.veterans || []).map((v) => esc(v.name + ", " + v.card) + (v.vet ? " ✦" : "") + (v.scar ? " · " + esc(v.scar) : "") + (v.falls ? " · fell " + v.falls + (v.falls === 1 ? " time" : " times") : "")).join("<br>");
    const beat = rc ? [...(rc.bosses || []).map((b) => [bossArt(b), bossName(b)]), ...(rc.monsters || []).map((m) => [monArt(m), monName(m)])] : [];
    const keeper = r.win ? `“${name} came back. Most don't. I'll tell it for half price.”` : `“Write it in the book. ${name}. Someone will be paid for this.”`;
    const pos = shown().findIndex((x) => x.i === i), S = shown();
    const prev = pos > 0 ? S[pos - 1].i : null, next = pos >= 0 && pos < S.length - 1 ? S[pos + 1].i : null;
    return `<div class="chr-entry chr-${st}">` +
      `<div class="chr-enav"><button type="button" class="cxt-b chr-back">‹ The wall</button><span class="chr-sp"></span>` +
      `<button type="button" class="cxt-b chr-step" ${prev == null ? "disabled" : `data-go="${prev}"`}>‹ Newer</button><button type="button" class="cxt-b chr-step" ${next == null ? "disabled" : `data-go="${next}"`}>Older ›</button></div>` +
      `<div class="chr-ebody"><section class="chr-eleft">` +
      `<div class="chr-ehead"><span class="chr-photo" style="background-image:url('${esc(portrait(r.company, r.captain))}')"></span><div><small>${esc(date(r.date))} · entry ${L.length - i}</small><h3>${esc(name)}</h3><em style="color:${COL[r.company]}">${esc(CO[r.company]?.icon || "")} ${esc(capTitle(r))}${capTitle(r) ? " of " : ""}${esc(CO[r.company]?.name || "")}</em></div>` +
      `<span class="chr-stamp">${st === "won" ? "Came<br>back" : st === "turned" ? "Turned<br>back" : `Fell<br>Act ${ROMAN[(w?.act || r.act) - 1] || r.act}`}</span></div>` +
      `<p class="chr-where big">${esc(whereLong(r))}${r.win && endName(r.ending) ? ` Ending: <b>${esc(endName(r.ending))}</b>.` : ""}</p>` +
      (killer ? `<div class="chr-killer">${foeArt(killer, w) ? `<span class="chr-kpic" style="background-image:url('${esc(foeArt(killer, w))}')"></span>` : ""}<span><small>Killed by</small><b>${esc(killer)}</b>${w?.turn ? `<i>On turn ${esc(w.turn)} · Act ${ROMAN[w.act - 1] || w.act}, stop ${esc(w.stop)}</i>` : ""}</span></div>` : "") +
      `<div class="chr-nums wide">${nums.map(([v, k]) => `<div><b>${esc(v)}</b><small>${esc(k)}</small></div>`).join("")}</div>` +
      (beat.length ? `<div><small>Defeated</small><div class="chr-beat">${beat.map(([a, n]) => (a ? `<span class="chr-bpic" style="background-image:url('${esc(a)}')" title="${esc(n)}"></span>` : "")).join("")}<span>${beat.map(([, n]) => esc(n)).join(" · ")}</span></div></div>` : "") +
      `<p class="chr-keeper">${esc(keeper)} <span>— the keeper</span></p></section>` +
      `<section class="chr-eright">` +
      (rc ? `<small>${r.win ? "The company that came home" : "The company's last muster"} · ${rc.deck.length} cards</small><div class="chr-deck">${deck}</div>` : `<p class="cxt-hint">Recorded before detailed chronicles were kept.</p>`) +
      (trink ? `<small>Trinkets</small><div class="chr-trks">${trink}</div>` : "") +
      (rc?.upgrades?.length ? `<small>Elite upgrades</small><p class="chr-p">${rc.upgrades.map((id) => esc(C[id]?.name || id)).join(" · ")}</p>` : "") +
      (fates ? `<small>Elites met</small><p class="chr-p">${fates}</p>` : "") +
      (vets ? `<small>Veterans</small><p class="chr-p">${vets}</p>` : "") +
      `</section></div></div>`;
  }

  function draw() {
    const dialog = document.querySelector("#modal .dialog.tsr-chronicles");
    const box = dialog?.querySelector(".chr");
    if (!box) return;
    if (VIEW === "entry" && list()[PICK]?.rec) { box.innerHTML = entry(PICK); return; }
    VIEW = "wall";
    const S = shown();
    if (!S.some((x) => x.i === PICK)) PICK = S[0]?.i ?? 0;
    box.innerHTML = band() + `<div class="chr-main"><div class="chr-wall">${S.length ? S.map(plaque).join("") : `<p class="cxt-hint">${list().length ? "No expeditions match." : "Your finished expeditions will hang here."}</p>`}</div>` +
      `<aside class="chr-side" aria-live="polite">${S.length ? side(PICK) : ""}</aside></div>`;
  }

  history = function () {
    const L = list();
    const late = !!window.tsChapterUnlocked?.(7, true);
    if (!list()[PICK]) PICK = 0;
    VIEW = "wall";
    modal(`<small>${late ? "THE ABBEY'S RECEIPTS" : "THE MERCENARY'S RECORD"}</small><h2>Chronicles of the Fallen</h2>` +
      `<p class="tsr-sub chr-sub">${late ? "<i>Every company here was paid for. Read the dates as delivery dates.</i> · " : ""}${L.length} expedition${L.length === 1 ? "" : "s"} · ${L.filter((r) => r.win).length} came back · the last 30 are kept</p><div class="chr"></div>`, true);
    const dialog = document.querySelector("#modal .dialog");
    if (!dialog) return;
    dialog.classList.add("tsr-chronicles", "chr-wide");
    dialog.addEventListener("click", (e) => {
      const f = e.target.closest("[data-f]");
      if (f) { FILTER = f.dataset.f === FILTER && FILTER !== "all" ? "all" : f.dataset.f; return draw(); }
      const p = e.target.closest(".chr-plaque");
      if (p) {
        PICK = +p.dataset.i;
        dialog.querySelectorAll(".chr-plaque.on").forEach((x) => x.classList.remove("on"));
        p.classList.add("on");
        const s = dialog.querySelector(".chr-side");
        if (s) s.innerHTML = side(PICK);
        return;
      }
      const rd = e.target.closest("[data-read]");
      if (rd) { PICK = +rd.dataset.read; VIEW = "entry"; draw(); dialog.querySelector(".chr")?.scrollTo?.(0, 0); return; }
      const go = e.target.closest("[data-go]");
      if (go) { PICK = +go.dataset.go; VIEW = "entry"; return draw(); }
      if (e.target.closest(".chr-back")) { VIEW = "wall"; draw(); dialog.querySelector(`.chr-plaque[data-i="${PICK}"]`)?.scrollIntoView({ block: "nearest" }); }
    });
    draw();
  };
})();
