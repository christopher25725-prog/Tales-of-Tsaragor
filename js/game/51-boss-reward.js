/* ── ts-boss-reward: claiming a boss's signature card ──
   04-patches-elites-bosses draws a plain section.selection with the boss's signature cards
   (buttons calling tsClaimBossCard). It is drawn from several places (rewards(), victory,
   tsBossFinalReward), so this watches #app and redraws it whenever it appears: the boss's
   portrait down the left with the name, subtitle and the three acts (done, next, later), and
   on the right the cards in a row. Clicking a card picks it and a box below explains it, with
   the button that claims it through the game's own tsClaimBossCard. */
(function () {
  "use strict";
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const plain = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const bossArt = (id) => { try { return TS_BOSSES.get(id)?.portrait || window.TS_DATA?.bossPortraits?.[id] || ""; } catch (e) { return window.TS_DATA?.bossPortraits?.[id] || ""; } };
  const ROMAN = ["I", "II", "III"];
  let PICK = null;

  function detail(id) {
    const c = C[id];
    if (!c) return "";
    const kind = c.type === "unit" ? `${c.cost ?? 0} cost · ⚔ ${c.atk ?? 0} ♥ ${c.hp ?? 0}` : `Tactic · ${c.cost ?? 0} cost`;
    return `<div class="tsbr-say"><span class="tsbr-k">${esc(c.name)} · ${esc(kind)}</span><p>${esc(plain(c.text))}</p></div><button type="button" class="cxt-b tsbr-go" onclick="tsClaimBossCard('${esc(id)}')">Claim ${c.type === "unit" ? "the " : ""}${esc(c.name)}</button>`;
  }

  function draw() {
    const app = document.getElementById("app");
    const sec = app?.querySelector(":scope > section.selection:not(.tsbr)");
    const data = R?.tsBossReward;
    if (!sec || !data || !sec.querySelector('[onclick^="tsClaimBossCard("]')) return;
    const d = (window.tsBossActOneDefinitions || []).find((x) => x.id === data.id);
    if (!d) return;
    const ids = [...sec.querySelectorAll('[onclick^="tsClaimBossCard("]')].map((b) => b.getAttribute("onclick").match(/tsClaimBossCard\('([^']+)'\)/)?.[1]).filter((id) => id && C[id]);
    if (!ids.length) return;
    if (!ids.includes(PICK)) PICK = null;
    const act = R.act ?? 0;
    const art = bossArt(d.id) || R.reward?.tsFoe?.art || "";
    const acts = (typeof ACTS !== "undefined" ? ACTS : []).map((a, i) => {
      const st = i < act ? "done" : i === act ? "done" : i === act + 1 ? "next" : "later";
      return `<div class="tsbr-act ${st}"><span>${st === "done" ? "✓ " : st === "next" ? "→ " : ""}${esc(a.name)}</span><small>Act ${ROMAN[i] || i + 1}${st === "next" ? " · next" : ""}</small></div>`;
    }).join("") + (act >= 2 ? `<div class="tsbr-act next"><span>→ The pages beneath the altar</span><small>the choice</small></div>` : "");
    const theName = d.name.replace(/^The /, "the ");
    sec.className = "selection tsbr";
    sec.innerHTML = `<div class="tsbr-left">${art ? `<img class="tsbr-face" src="${esc(art)}" alt="${esc(d.name)}">` : ""}<div class="tsbr-shade"></div>
<div class="tsbr-who"><span class="tsbr-k">Boss defeated · Act ${ROMAN[act] || act + 1}</span><h1>${esc(d.name)}</h1>${d.subtitle ? `<p class="tsbr-sub">${esc(d.subtitle)}</p>` : ""}<div class="tsbr-acts">${acts}</div></div></div>
<div class="tsbr-right"><div class="tsbr-head"><h2>Claim one of ${esc(theName)}'s signature cards.</h2><p>No one else carried these. The one you take stays with your company for the rest of the run.</p></div>
<div class="tsbr-cards">${ids.map((id) => `<button type="button" class="cxt-b tsbr-pick${id === PICK ? " on" : ""}" data-id="${esc(id)}" aria-label="${esc(C[id].name)}">${card(id)}<span>${id === PICK ? "Picked" : (C[id].type === "unit" ? "Unit" : "Tactic") + " · " + (C[id].cost ?? 0) + " cost"}</span></button>`).join("")}</div>
<div class="tsbr-detail" aria-live="polite">${PICK ? detail(PICK) : `<p class="tsbr-hint">Pick a card to see what it does, then claim it.</p>`}</div></div>`;
    sec.addEventListener("click", (e) => {
      const b = e.target.closest(".tsbr-pick");
      if (!b) return;
      PICK = b.dataset.id;
      sec.querySelectorAll(".tsbr-pick").forEach((x) => {
        const on = x.dataset.id === PICK;
        x.classList.toggle("on", on);
        const c = C[x.dataset.id];
        x.querySelector(":scope > span").textContent = on ? "Picked" : (c.type === "unit" ? "Unit" : "Tactic") + " · " + (c.cost ?? 0) + " cost";
      });
      sec.querySelector(".tsbr-detail").innerHTML = detail(PICK);
    });
  }

  const start = () => {
    const app = document.getElementById("app");
    if (!app) return;
    new MutationObserver(() => draw()).observe(app, { childList: true });
    draw();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
/* ── end ts-boss-reward ── */
