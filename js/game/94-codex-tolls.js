/* Tales of Tsaragor — js/game/94-codex-tolls.js
   The Tolls in the Codex (2026-12-18). Part 94, loads before 55-ui-scale.js.

   A Codex tab, "The Tolls": the seven Tolls of the difficulty ladder (69-tolls), each with
   what it makes harder, whether it's open or won, its four Toll cards once won, and its
   witness of the Golden Guard night. A witness you've heard can be heard again. Locked Tolls
   show only a hint. The Overview gets a tile for it too. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const story = () => TS_STORE.get("story");
  const TL = () => story().tolls || { max: 0, won: {}, heard: {} };
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII"];
  const ART = "assets/de1c0fe84a6c.webp"; // the cracked bell

  function counts() {
    const t = TL();
    let n = 0;
    for (let i = 1; i <= 7; i++) n += (t.won?.[i] ? 1 : 0) + (t.heard?.[i] ? 1 : 0);
    return [n, 14];
  }

  window.tsTollWitnessAgain = (n) => {
    const W = window.TS_TOLL_WITNESS;
    if (!W?.lines?.[n] || !TL().heard?.[n]) return;
    closeModal?.();
    setTimeout(() => window.tsStorySay?.(W.lines[n], () => setTimeout(() => window.codex("tolls"), 200)), 150);
  };

  function page() {
    const T = window.TS_TOLLS || [], W = window.TS_TOLL_WITNESS || { lines: {}, titles: {} };
    const t = TL();
    const cards = window.tsTollCards?.() || [];
    const rows = [];
    for (let n = 1; n <= 7; n++) {
      const d = T[n];
      if (!d) continue;
      const open = n <= (t.max || 0), won = !!t.won?.[n], heard = !!t.heard?.[n];
      const mine = cards.filter((id) => C[id]?.tsTollPrize === n);
      const state = won ? "Won" : open ? "Open" : "Locked";
      const cardsHtml = won
        ? `<div class="cxtl-cards">${mine.map((id) => { try { return card(id); } catch (e) { return `<span>${esc(C[id]?.name)}</span>`; } }).join("")}</div>`
        : `<p class="cxtl-dim">${mine.length} Toll cards, one per company. They join the reward pools the first time you win at this Toll.</p>`;
      const wit = heard
        ? `<div class="cxtl-wit"><b>${esc(W.titles?.[n] || "The witness")}</b><i>“${esc(String(W.lines?.[n]?.[1]?.[1] || "").slice(0, 150).replace(/[.…]+$/, ""))}…”</i><button type="button" class="cxtl-btn" onclick="tsTollWitnessAgain(${n})">Hear it again</button></div>`
        : `<div class="cxtl-wit cxtl-dim"><b>${won ? "A witness is waiting at the Boar" : "A witness of the Golden Guard night"}</b><i>${won ? "Go back to the Horned Boar. Someone wants to tell you their side." : "Win a run at this Toll, and someone at the Boar will tell their side."}</i></div>`;
      rows.push(`<article class="cxtl-row cxtl-${state.toLowerCase()}"><header><span class="cxtl-n">${ROMAN[n]}</span><div><small>TOLL ${n} · ${state.toUpperCase()}</small><h4>${esc(d.name)}</h4></div></header>` +
        (open || won ? `<p>${esc(d.hard)}</p>${n === 7 ? `<p class="cxtl-dim">And the Bell Road: Act IV, up to Helion under the bells.</p>` : ""}${cardsHtml}${wit}`
          : `<p class="cxtl-dim">Win a run at Toll ${n - 1 || 0} to open it.</p>`) + `</article>`);
    }
    const [a, b] = counts();
    return `<div class="cxtl"><div class="cxtl-head" style="background-image:url('${ART}')"><div><small>THE TOLLS · ${a} / ${b}</small><p>Each Toll is the bell striking again, and the loop pulling tighter. Win at your highest Toll to open the next. They stack.</p></div></div>${rows.join("")}</div>`;
  }

  function addTab() {
    const tabs = document.querySelector("#modal .ts-codex-dialog .codex-tabs");
    if (!tabs || tabs.querySelector(".cxtl-tab")) return;
    if (!((TL().max || 0) > 0 || Object.keys(TL().won || {}).length)) return; // only once the ladder is open
    tabs.insertAdjacentHTML("beforeend", `<button class="cxtl-tab" onclick="codex('tolls')">The Tolls</button>`);
  }

  const prior = window.codex;
  window.codex = codex = function (tab) {
    if (tab !== "tolls") {
      const r = prior.apply(this, arguments);
      try {
        addTab();
        if (tab === undefined || tab === "home") {
          const tiles = document.querySelector("#modal .cxh-tiles");
          if (tiles && !tiles.querySelector(".cxtl-tile") && document.querySelector(".cxtl-tab")) {
            const [a, b] = counts();
            tiles.insertAdjacentHTML("beforeend", `<button type="button" class="cxh-tile cxtl-tile" onclick="codex('tolls')"><span class="cxh-art"><span style="background-image: url('${ART}')"></span></span>` +
              `<span class="cxh-body"><span class="cxh-row"><b>The Tolls</b><i>${a} / ${b}</i></span><span class="cxh-bar"><span style="width: ${Math.round((100 * a) / b)}%"></span></span></span></button>`);
          }
        }
      } catch (e) { console.warn("codex tolls", e); }
      return r;
    }
    prior.call(this, "trinkets");
    const main = document.querySelector("#modal .ts-codex-dialog .ts-codex-main");
    if (!main) return;
    while (main.nextSibling) main.nextSibling.remove();
    const h2 = main.parentElement.querySelector(":scope > h2");
    if (h2) h2.textContent = "Codex · The Tolls";
    addTab();
    main.querySelectorAll(".codex-tabs > button").forEach((b) => b.classList.toggle("active", b.classList.contains("cxtl-tab")));
    main.insertAdjacentHTML("afterend", page());
  };
})();
/* ── end ts-codex-tolls ── */
