/* Tales of Tsaragor — js/game/96-codex-loop.js
   The Codex: "The Loop" (2026-12-19). Part 96, loads before 55-ui-scale.js.

   One page for everything that carries across runs:
     · Endings: every ending, found or not, with how often you've reached it;
     · The Freed: the elites you've let go, and the keepsake each one left (81);
     · Quests: every elite quest (95), how far it's got;
     · how far the loop itself has come (freed, the Bell Road, the Morning).
   The tab shows once any of it has started. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const story = () => TS_STORE.get("story");
  const ENDINGS = [
    ["bells", "Ring the Bells", "assets/6f6d363b2602.webp", "Wake the dead, and never stop ringing."],
    ["expose", "The Truth Told", "assets/70c2ab591396.webp", "Carry the evidence to Faraday."],
    ["sell", "Silence Bought", "assets/a2326da0881a.webp", "Sell your silence."],
    ["helion", "Helion's Bargain", "assets/ae674cbc57ab.webp", "Kill the Saint with him, and serve Draghul."],
    ["iron", "Draghul's Own", "assets/6260ce305a3b.webp", "Make Helion kneel, and take Draghul's throne yourself."],
    ["voice", "The Voice Given", "assets/de7b2cecebd1.webp", "Give her your voice. Not to the abbey. To her."],
    ["golden", "The Golden Captain", "assets/d55edde98d25.webp", "Kill Helion. Take the golden banner from his hand."],
    ["unnamed", "Unnamed", "assets/665a7a4bf009.webp", "Burn your page in the buyers' ledger."],
    ["free", "Off the Leash", "assets/0787dcdb7d25.webp", "Find the tiger. She knows the way out."],
    ["morning", "The Morning", "assets/7404264d07d5.webp", "Free every elite. Beat Helion under the bells."],
  ];
  const seen = (k) => Math.max(window.tsRecords?.()?.endings?.[k] || 0, (M?.history || []).filter((h) => h?.win && h.ending === k).length, k === "morning" ? story().morning || 0 : 0);

  function started() {
    const s = story();
    return ENDINGS.some(([k]) => seen(k)) || Object.keys(s.freed || {}).length || Object.keys(s.quests || {}).length;
  }

  function page() {
    const s = story();
    const K = window.tsKeepsakes || {}, Q = window.TS_ELITE_QUESTS || {};
    const freed = s.freed || {};
    const nameOf = (card) => String(C[card]?.name || card).split(",")[0];
    const found = ENDINGS.filter(([k]) => seen(k)).length;
    const ends = ENDINGS.map(([k, name, art, line]) => {
      const n = seen(k);
      return `<div class="cxlp-end${n ? "" : " cxlp-dim"}"><span style="background-image:url('${art}')"></span><b>${n ? esc(name) : "?"}</b><i>${n ? `Reached ${n}×` : esc(line)}</i></div>`;
    }).join("");
    const keeps = Object.entries(K).map(([card, k]) => {
      const free = !!freed[card];
      return `<div class="cxlp-keep${free ? "" : " cxlp-dim"}"><span style="background-image:url('${free ? CARD_ART[card] || "" : ""}')"></span><div><b>${free ? esc(k[0]) : "A keepsake"}</b><small>${esc(nameOf(card))}</small><i>${free ? esc(k[1]) : "Finish their story in a run, and let them go."}</i></div></div>`;
    }).join("");
    const quests = Object.entries(Q).map(([eid, q]) => {
      const n = Math.min(3, s.quests?.[eid]?.step || 0);
      const who = window.TS_ELITE_STORY?.[eid]?.short || eid;
      return `<div class="cxlp-q${n ? "" : " cxlp-dim"}"><b>${esc(who)}</b><small>${n ? esc(q.name) : "…"}</small><span class="cxlp-pips">${[0, 1, 2].map((i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span></div>`;
    }).join("");
    const qDone = Object.keys(Q).filter((e) => (s.quests?.[e]?.step || 0) >= 3).length;
    const nFree = Object.keys(freed).filter((c) => K[c]).length;
    const state = s.morning ? "The loop is broken. It's morning." : s.loopBroken ? "The loop is broken." : nFree ? `${nFree} of ${Object.keys(K).length} freed. The walls are getting thin.` : "Same stool. Same mud. Same glass.";
    return `<div class="cxlp"><div class="cxlp-head"><small>THE LOOP</small><p>${esc(state)}</p></div>` +
      `<h3>Endings <em>${found} / ${ENDINGS.length}</em></h3><div class="cxlp-ends">${ends}</div>` +
      `<h3>The freed and their keepsakes <em>${nFree} / ${Object.keys(K).length}</em></h3><div class="cxlp-keeps">${keeps}</div>` +
      `<h3>Quests <em>${qDone} / ${Object.keys(Q).length} finished</em></h3><p class="cxlp-note">Each elite's quest, in full, is in Heroes &amp; Villains.</p><div class="cxlp-qs">${quests}</div></div>`;
  }

  function addTab() {
    const tabs = document.querySelector("#modal .ts-codex-dialog .codex-tabs");
    if (!tabs || tabs.querySelector(".cxlp-tab") || !started()) return;
    tabs.insertAdjacentHTML("beforeend", `<button class="cxlp-tab" onclick="codex('loop')">The Loop</button>`);
  }
  const prior = window.codex;
  window.codex = codex = function (tab) {
    if (tab !== "loop") {
      const r = prior.apply(this, arguments);
      try { addTab(); } catch (e) {}
      return r;
    }
    prior.call(this, "trinkets");
    const main = document.querySelector("#modal .ts-codex-dialog .ts-codex-main");
    if (!main) return;
    while (main.nextSibling) main.nextSibling.remove();
    const h2 = main.parentElement.querySelector(":scope > h2");
    if (h2) h2.textContent = "Codex · The Loop";
    addTab();
    main.querySelectorAll(".codex-tabs > button").forEach((b) => b.classList.toggle("active", b.classList.contains("cxlp-tab")));
    main.insertAdjacentHTML("afterend", page());
  };
})();
/* ── end ts-codex-loop ── */
