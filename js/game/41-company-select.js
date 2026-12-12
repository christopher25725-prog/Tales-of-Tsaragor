/* Tales of Tsaragor — js/game/41-company-select.js: choosing a company and captain as a line-up.
   The four companies are tabs across the top, each in its own colour (Murrow's Wings gold, the
   Scarlet Plague red, the Forsaken blue, the Beastmasters green) over a painting tinted to match.
   Its three captains stand side by side: the chosen one larger and lit, a locked one dark with
   who to win with to unlock it. Underneath, one strip holds the captain's passive and active,
   the starting deck fanned out, the captain's record and Accept.
   Earlier layers still run first (they set the screen and the header); this one draws the page. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ROMAN = ["I", "II", "III"];
  // per company: accent colour, a deep tint for the painting, and which painting
  const LOOK = [
    { accent: "#e6b54e", deep: "58, 40, 8", art: "assets/2406e40da2a0.webp" },
    { accent: "#e8705f", deep: "64, 12, 10", art: "assets/75eb0a304870.webp" },
    { accent: "#76a5e8", deep: "14, 28, 60", art: "assets/1a7e804da608.webp" },
    { accent: "#98c873", deep: "20, 40, 14", art: "assets/2406e40da2a0.webp" },
  ];
  const abs = (u) => { try { return new URL(u, document.baseURI).href; } catch (e) { return u; } };
  const capName = (co, k) => window.tsCaptainName?.(co, k) || CO[co]?.caps?.[k]?.[0] || "A captain";
  const portrait = (co, k) => { try { return PORTRAIT_ART["cap_" + CAPTAIN_KEYS[co][k]] || ""; } catch (e) { return ""; } };
  const cardArt = (id) => (typeof CARD_ART !== "undefined" && CARD_ART[id]) || (typeof EMBEDDED_ASSETS !== "undefined" && C[id] && EMBEDDED_ASSETS[C[id].img]) || "";
  const unlocked = (co) => (M.unlocks || [])[co] || 1;

  // "Name: text. Active: Name: text." → [{label, name, text}]
  function abilities(text) {
    const parts = String(text || "").split(/\s+(?=Active:)|(?<=[.)])\s+(?=[A-Z][\w’' ]{2,28}:)/);
    return parts.map((p, i) => {
      const active = /^Active:\s*/.test(p);
      const body = p.replace(/^Active:\s*/, "");
      const m = body.match(/^([A-Z][\w’' ]{2,28}):\s*(.*)$/s);
      return { label: active || i > 0 ? "Active" : "Passive", name: m ? m[1] : "", text: m ? m[2] : body };
    });
  }
  function record(co, k) {
    const c = window.tsRecords?.()?.captains?.[co + ":" + k];
    if (!c || !c.runs) return "Never led";
    return `${c.runs} run${c.runs === 1 ? "" : "s"} · ${c.wins || 0} won${c.bestAct ? ` · best Act ${ROMAN[Math.min(2, c.bestAct - 1)]}` : ""}`;
  }
  function fan(co, k) {
    const deck = startingDeck(co, k).filter((id) => C[id]);
    const counts = new Map();
    deck.forEach((id) => counts.set(id, (counts.get(id) || 0) + 1));
    const ids = [...counts.keys()];
    const mid = (ids.length - 1) / 2;
    const ov = Math.max(30, Math.ceil((ids.length * 84 - 430) / Math.max(1, ids.length - 1)));
    return `<div class="tscs-fan" style="--ov:${ov}px" aria-label="Starting deck">${ids.map((id, i) => {
      const art = cardArt(id), n = counts.get(id), cost = C[id].cost ?? "";
      return `<div class="tscs-card" style="--r:${((i - mid) * 3.4).toFixed(1)}deg;--y:${(Math.abs(i - mid) * 3).toFixed(1)}px" title="${esc(C[id].name)}${n > 1 ? " ×" + n : ""}">` +
        `${art ? `<img src="${esc(art)}" alt="">` : "<span></span>"}<i>${esc(cost)}</i>${n > 1 ? `<em>×${n}</em>` : ""}<b>${esc(C[id].name)}</b></div>`;
    }).join("")}</div><small class="tscs-count">Starting deck · ${deck.length} cards</small>`;
  }

  function draw() {
    const co = choice.company, k = choice.captain;
    const look = LOOK[co] || LOOK[0];
    const tabs = CO.map((c, i) => `<button class="tscs-tab${i === co ? " on" : ""}" style="--acc:${(LOOK[i] || LOOK[0]).accent};--deep:${(LOOK[i] || LOOK[0]).deep}" onclick="pickCompany(${i})" aria-pressed="${i === co}">` +
      `<span class="tscs-sig">${c.icon || ""}</span><b>${esc(c.name)}</b><small>${unlocked(i)}/3</small></button>`).join("");
    const caps = CO[co].caps.map((cap, i) => {
      const open = i < unlocked(co), on = i === k;
      const sub = open ? `<em>${esc(cap[0])}</em>` : `<em class="tscs-lock"><svg aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Win a run with ${esc(capName(co, i - 1))}</em>`;
      return `<button class="tscs-cap${on ? " on" : ""}${open ? "" : " locked"}" ${open ? `onclick="pickCaptain(${i})"` : "disabled"} aria-pressed="${on}">` +
        `<img src="${esc(portrait(co, i))}" alt=""><span class="tscs-plate"><small>Captain ${i + 1}</small><b>${esc(capName(co, i))}</b>${sub}</span></button>`;
    }).join("");
    const ab = abilities(CO[co].caps[k][1]).map((a) => `<div class="tscs-ab tscs-${a.label.toLowerCase()}"><small>${a.label}${a.name ? " · " + esc(a.name) : ""}</small><p>${esc(a.text)}</p></div>`).join("");
    const lore = (typeof CAPTAIN_LORE !== "undefined" && CAPTAIN_LORE[co]?.[k]) || "";
    $("#app").innerHTML =
      `<section class="tscs" style="--acc:${look.accent};--deep:${look.deep};--tscs-art:url('${abs(look.art)}')">` +
      `<nav class="tscs-tabs" aria-label="Companies">${tabs}</nav>` +
      `<p class="tscs-desc">${esc(CO[co].desc || "")}</p>` +
      `<div class="tscs-stage">${caps}</div>` +
      `<div class="tscs-bar"><div class="tscs-abs">${ab}${lore ? `<p class="tscs-lore">${esc(lore)}</p>` : ""}</div>` +
      `<div class="tscs-deck">${fan(co, k)}</div>` +
      `<div class="tscs-go"><button class="primary" onclick="beginRun()">Accept the contract →</button>` +
      `<div class="tscs-meta"><span>${esc(capName(co, k))} · ${esc(record(co, k))}</span><button class="tscs-back" onclick="menu()">‹ Back</button></div></div></div>` +
      `</section>`;
  }

  const prior = selection;
  window.selection = selection = function () {
    const r = prior.apply(this, arguments);
    try {
      if (screen === "selection" && typeof choice !== "undefined" && CO[choice.company]) draw();
    } catch (e) {
      console.warn("company select", e);
    }
    return r;
  };
})();
