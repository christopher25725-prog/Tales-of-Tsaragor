/* Tales of Tsaragor — js/game/40-run-end.js: the end of a run as a page of its own.
   A lost run ("the last page"): the act where the company fell, darkened behind everything; the
   captain's portrait marked FELL; what ended it; the road of that act stop by stop with the fatal
   stop in red; the numbers of the run; the best cards; the Keeper's line and the tales chalked up.
   A won run ("they came back"): the same parts in gold, with the ending's name, the three acts
   cleared and the achievements earned on the way as seals.
   Earlier layers still write the old parchment (title, text, the Keeper's line, notes, buttons);
   this one runs last, keeps their words and buttons and lays them out again. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ART = ["assets/2406e40da2a0.webp", "assets/1a7e804da608.webp", "assets/75eb0a304870.webp"];
  const KEEPER = "assets/80cab172c184.webp";
  const ROMAN = ["I", "II", "III"];
  const RANK = { legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1 };
  const ENDINGS = { expose: "The Truth Told", sell: "Silence Bought" };
  const abs = (u) => { try { return new URL(u, document.baseURI).href; } catch (e) { return u; } };
  const actName = (i) => window.TS_DATA?.acts?.[i]?.name || ACTS?.[i]?.name || `Act ${ROMAN[i]}`;
  const bossName = (id) => { try { return TS_BOSSES.name(id) || ""; } catch (e) { return ""; } };
  const bossArt = (id) => { try { return TS_BOSSES.get(id)?.portrait || window.TS_DATA?.bossPortraits?.[id] || ""; } catch (e) { return ""; } };
  const cardArt = (id) => (typeof CARD_ART !== "undefined" && CARD_ART[id]) || (typeof EMBEDDED_ASSETS !== "undefined" && C[id] && EMBEDDED_ASSETS[C[id].img]) || "";
  const rarity = (c) => c.rarity || (c.rare ? "rare" : c.uncommon ? "uncommon" : "common");

  /* ── what we need from the moment of the end, while the battle is still there ── */
  let snap = null;
  TS_EVENTS.on("run:ending", ({ win } = {}) => {
    snap = null;
    if (!R || R.over || R.tsPrologue) return;
    let foe = "";
    try {
      const boss = B?.encounter?.tsBossId || R.active?.tsBossId;
      foe = (boss && bossArt(boss)) || (B?.tsMonster?.id && cardArt(B.tsMonster.unit || B.tsMonster.id)) || "";
      if (!foe) foe = document.querySelector(".battle .enemy-commander img, .battle .enemy-plan .portrait img, .battle .enemy-vitals img")?.getAttribute("src") || "";
      if (!foe && B?.foes?.length) foe = cardArt(B.foes[0].id);
    } catch (e) {}
    snap = {
      win: !!win, act: R.act, row: R.active?.row ?? R.row ?? 0, activeId: R.active?.id, foe,
      enemy: B?.name || "", turn: B?.turn || 0, standing: B ? (B.allies || []).filter((u) => u.hp > 0).length : 0,
      unlocksBefore: (M.unlocks || [])[R.company], started: R.tsRec?.started || 0,
    };
  });

  /* ── the parts ── */
  function bestCards(deck, n = 5) {
    const seen = new Set();
    return deck.filter((id) => C[id] && !seen.has(id) && seen.add(id))
      .sort((a, b) => (RANK[rarity(C[b])] || 0) - (RANK[rarity(C[a])] || 0) || (C[b].cost || 0) - (C[a].cost || 0))
      .slice(0, n);
  }
  function fan(deck) {
    const ids = bestCards(deck);
    const mid = (ids.length - 1) / 2;
    return `<div class="tsre-fan">${ids.map((id, i) => {
      const art = cardArt(id);
      return `<div class="tsre-card r-${rarity(C[id])}" style="--r:${(i - mid) * 5}deg;--y:${Math.abs(i - mid) * 6}px">${art ? `<img src="${esc(art)}" alt="">` : "<span></span>"}<b>${esc(C[id].name)}</b></div>`;
    }).join("")}</div>`;
  }
  function stats(list) {
    return `<div class="tsre-stats">${list.filter(Boolean).map(([v, k]) => `<div><b>${esc(v)}</b><small>${esc(k)}</small></div>`).join("")}</div>`;
  }
  const short = (n) => {
    if (n.type === "boss") return bossName(n.tsBossId) || "Finale";
    if (n.monster) return window.tsMonsters?.[n.monster]?.name || "Monster";
    let l = "";
    try { l = routeNodeLabel(n); } catch (e) { l = TYPES[n.type]?.[1] || ""; }
    return l === "Traveling Merchant" ? "Merchant" : l;
  };
  const icon = (n) => (n.type === "boss" ? "♜" : n.monster ? "✹" : TYPES[n.type]?.[0] || "·");
  // the act they fell in, stop by stop
  function strip(fellRow, activeId, abandoned) {
    const rows = R.route || [];
    const walked = [];
    for (let r = 0; r <= Math.min(fellRow, rows.length - 1); r++) {
      const n = rows[r].find((x) => x.id === activeId) || rows[r].find((x) => x.done);
      if (n) walked.push(n);
    }
    const left = Math.max(0, rows.length - 1 - fellRow);
    if (abandoned) walked.push(null);
    const nodes = walked.map((n, i) => {
      if (!n) return `<li class="tsre-fatal"><i>⚑</i><span>Turned back</span></li>`;
      const last = !abandoned && i === walked.length - 1;
      return `<li class="${last ? "tsre-fatal" : n.type === "elite" || n.type === "boss" ? "tsre-hard" : ""}"><i>${last ? "✕" : icon(n)}</i><span>${esc(short(n))}</span></li>`;
    });
    if (left) nodes.push(`<li class="tsre-left"><i>…</i><span>${left} stop${left > 1 ? "s" : ""} left</span></li>`);
    return `<ol class="tsre-strip">${nodes.join("")}</ol>`;
  }
  function road(win, fellAct, fellRow, activeId, abandoned) {
    const total = (R.route || []).length || 11;
    const acts = [0, 1, 2].map((i) => {
      const st = win || i < fellAct ? "done" : i === fellAct ? "fell" : "never";
      const boss = bossName(R.tsActBoss?.[i]);
      const sub = st === "done" ? (boss ? `${esc(boss)} beaten` : "Cleared")
        : st === "fell" ? (abandoned ? `abandoned at stage ${fellRow + 1} of ${total}` : `fell at stage ${fellRow + 1} of ${total}`) : "never reached";
      return `<div class="tsre-act tsre-${st}"><i>${st === "done" ? "✓" : st === "fell" ? "✕" : "·"}</i><span><b>${esc(actName(i))}</b><small>${sub}</small></span></div>`;
    }).join("");
    if (win) return `<div class="tsre-road"><div class="tsre-acts">${acts}</div></div>`;
    return `<div class="tsre-road"><div class="tsre-acts">${acts}</div><div class="tsre-band" style="--band:url('${abs(ART[fellAct] || ART[0])}')"><small>ACT ${ROMAN[fellAct] || "I"} · THE ROAD WALKED</small>${strip(fellRow, activeId, abandoned)}</div></div>`;
  }
  function seals(started) {
    const S = window.tsRecords?.() || {};
    const all = (window.tsAchievements || []).filter((a) => S.ach?.[a[0]] && started && S.ach[a[0]] >= started);
    const got = all.length > 4 ? all.slice(0, 3) : all;
    const more = all.length - got.length;
    return got.map((a) => `<div class="tsre-seal"><i>${esc(a[5] || "✦")}</i><span><b>${esc(a[2])}</b><small>${esc(a[3])}</small></span></div>`).join("") +
      (more ? `<div class="tsre-seal tsre-more"><i>+${more}</i><span><b>${more} more</b><small>${esc(all.slice(3).map((a) => a[2]).join(", "))}</small></span></div>` : "");
  }

  /* ── the page ── */
  function build(win, ending, sec) {
    const s = snap || {};
    snap = null;
    const art = sec.querySelector(":scope > article");
    if (!art) return;
    const h = M.history?.[0] || {};
    const rec = h.rec || {};
    const co = R.company, cap = R.captain;
    const name = window.tsCaptainName?.(co, cap) || CO[co]?.caps?.[cap]?.[0] || "Your captain";
    const title = CO[co]?.caps?.[cap]?.[0] || "";
    let face = "";
    try { face = PORTRAIT_ART["cap_" + CAPTAIN_KEYS[co][cap]] || ""; } catch (e) {}

    // keep what the earlier layers wrote
    const h1 = art.querySelector(":scope > h1")?.textContent.trim() || "";
    const notes = [...art.querySelectorAll(".tsk-note, .tsi-note")];
    const epi = art.querySelector(".tsb-epitaph");
    const epilogue = art.querySelector(".tse-epilogue");
    const actions = art.querySelector(":scope > .actions");
    const mainP = [...art.querySelectorAll(":scope > p")].find((p) => !p.matches(".tsk-note, .tsi-note, .tsb-epitaph"));
    let text = mainP?.textContent.trim() || "";
    const unlocked = text.match(/Captain unlocked: ([^.]+)\./)?.[1] || "";
    text = text.replace(/\s*Captain unlocked: [^.]+\.\s*/, " ").trim();
    if (!win && /^The expedition has failed\./.test(text)) text = "";
    const keeperLine = (epi?.textContent || "").replace(/\s*—\s*the keeper\s*$/i, "").trim();
    const where = rec.where || {};
    const abandoned = !!where.abandoned;
    const fellAct = Math.max(0, (where.act || h.act || R.act + 1) - 1);
    const fellRow = Math.max(0, (where.stop || (s.row ?? 0) + 1) - 1);
    const mins = rec.minutes;
    const bosses = (rec.bosses || []).length;
    const bgArt = sec.style.getPropertyValue("--tse-art") || `url("${abs(win ? ART[2] : ART[fellAct] || ART[0])}")`;

    sec.classList.add("tsre", win ? "tsre-won" : "tsre-lost");
    sec.style.setProperty("--tsre-art", bgArt);

    const faceHtml = `<span class="tsre-face">${face ? `<img src="${esc(face)}" alt="">` : ""}${win ? "" : `<em>${abandoned ? "TURNED BACK" : "FELL"}</em>`}</span>`;
    const sub = `${esc(CO[co]?.name || "")}${title ? " · " + esc(title) : ""}${mins ? ` · ${mins} minute${mins === 1 ? "" : "s"} on the road` : ""}`;
    const keeper = keeperLine ? `<div class="tsre-keeper"><img src="${KEEPER}" alt=""><div><p>${esc(keeperLine)}</p><small>THE KEEPER</small></div></div>` : "";
    const newCap = unlocked ? `<div class="tsre-unlock"><i>✦</i><span><b>New captain: ${esc(unlocked)}</b><small>Ready to lead ${esc(CO[co]?.name || "the company")} on the next contract.</small></span></div>` : "";

    let html;
    if (win) {
      const custom = !ENDINGS[ending] && h1 && !/^Your company returns\.?$/.test(h1);
      const head = custom ? h1 : `${name} came back.`;
      const endName = ENDINGS[ending] || window.tsEndingNames?.[ending] || "";
      const sealHtml = seals(s.started);
      html =
        `<div class="tsre-top"><small>THE ROAD IS WALKED · ALL THREE ACTS</small>${faceHtml}<h1>${esc(head)}</h1><p class="tsre-sub">${sub}</p>` +
        `${endName && head.replace(/\.$/, "") !== endName ? `<p class="tsre-ending">Ending: <b>${esc(endName)}</b></p>` : ""}${text ? `<p class="tsre-text">${esc(text)}</p>` : ""}</div>` +
        road(true, 3, 0) +
        `<div class="tsre-cols"><div class="tsre-col">` +
        (sealHtml || newCap ? `<div class="tsre-box"><small>EARNED ON THIS ROAD</small>${sealHtml ? `<div class="tsre-seals">${sealHtml}</div>` : ""}${newCap}</div>` : "") +
        `<div class="tsre-slot-epilogue"></div><div class="tsre-slot-actions"></div></div>` +
        `<div class="tsre-col"><small>THE COMPANY THAT CAME HOME</small>${fan(rec.deck || R.deck)}` +
        stats([[R.wins || 0, "VICTORIES"], [(rec.deck || R.deck).length, "CARDS"], [rec.goldEarned ?? R.gold, "GOLD EARNED"], bosses && [bosses, bosses === 1 ? "BOSS" : "BOSSES"]]) +
        `${keeper}<div class="tsre-slot-notes"></div></div></div>`;
    } else {
      const killer = abandoned
        ? `<div class="tsre-killer"><span class="tsre-kface">⚑</span><div><small>WHAT ENDED IT</small><b>The contract was abandoned</b><p>The company turned back before the end of the road.</p></div></div>`
        : `<div class="tsre-killer">${s.foe ? `<img src="${esc(s.foe)}" alt="">` : '<span class="tsre-kface">☠</span>'}<div><small>WHAT ENDED IT</small><b>${esc(where.enemy || s.enemy || "The road")}</b>` +
          `<p>${s.turn || where.turn ? `On turn ${esc(s.turn || where.turn)}` : "In battle"}${fellRow >= ((R.route || []).length || 11) - 1 ? ` of the Act ${ROMAN[fellAct]} finale` : `, at stage ${fellRow + 1} of Act ${ROMAN[fellAct]}`}${s.standing ? `, with ${s.standing} all${s.standing === 1 ? "y" : "ies"} still standing` : ""}.</p></div></div>`;
      html =
        `<div class="tsre-cols"><div class="tsre-col">` +
        `<small class="tsre-kick">THE ROAD ENDS HERE · ACT ${ROMAN[fellAct] || "I"}</small>` +
        `<div class="tsre-who">${faceHtml}<div><h1>${esc(name)} ${abandoned ? "turned back from" : "fell on"} ${esc(actName(fellAct))}.</h1><p class="tsre-sub">${sub}</p></div></div>` +
        `${text ? `<p class="tsre-text">${esc(text)}</p>` : ""}${killer}` +
        road(false, fellAct, fellRow, s.activeId, abandoned) +
        stats([[R.wins || 0, "VICTORIES"], [(rec.deck || R.deck).length, "CARDS IN THE DECK"], [rec.goldEarned ?? R.gold, "GOLD EARNED"], bosses && [bosses, bosses === 1 ? "BOSS BEATEN" : "BOSSES BEATEN"]]) +
        `</div><div class="tsre-col"><small>THE COMPANY'S LAST MUSTER</small>${fan(rec.deck || R.deck)}${keeper}<div class="tsre-slot-notes"></div><div class="tsre-slot-epilogue"></div></div></div>` +
        `<div class="tsre-foot"><div class="tsre-slot-actions"></div></div>`;
    }

    const wrap = document.createElement("div");
    wrap.className = "tsre-page";
    wrap.innerHTML = html;
    const put = (slot, node) => node && wrap.querySelector(slot)?.appendChild(node);
    notes.forEach((n) => put(".tsre-slot-notes", n));
    put(".tsre-slot-epilogue", epilogue);
    put(".tsre-slot-actions", actions);
    actions?.querySelectorAll(":scope > button").forEach((b) => {
      const label = b.dataset.tsu ? b.getAttribute("aria-label") || b.textContent : b.textContent;
      b.dataset.tsu = "1";
      b.classList.remove("tsu-choice");
      b.textContent = label.trim();
    });
    art.replaceChildren(wrap);
    document.querySelector(".tsn-caption")?.remove(); // a battle line from the fight that just ended
  }

  const prior = finishRun;
  window.finishRun = finishRun = function (win, ending) {
    const wasOver = !!R?.over;
    const r = prior.apply(this, arguments);
    try {
      const sec = document.querySelector("#app .journey-stop");
      if (!wasOver && R && !R.tsPrologue && screen === "result" && sec && !sec.classList.contains("tsre")) build(!!win, ending || "", sec);
    } catch (e) {
      console.warn("run end page", e);
    }
    return r;
  };
})();
