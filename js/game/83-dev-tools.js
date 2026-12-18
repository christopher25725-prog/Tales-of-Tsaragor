/* Tales of Tsaragor — js/game/83-dev-tools.js
   Developer Mode, brought up to date (2026-12-18). Part 83, loads after 82-act-four.js.

   1. A true sandbox. Dev Mode always kept your run safe, but the profile stores (story, records,
      achievements, freed elites, memories…) were written straight to your real save. Now everything
      in localStorage and the meta record is copied when you enter, and put back exactly on Exit Dev
      (or if the page is closed or reloaded while in Dev Mode).
   2. A second row of panels on the Dev Hub for everything added since: your test company, the 13
      road stops and their voices, every elite's run story, freeing and keepsakes, the six memories,
      Act IV and Helion under the bells, any boss, and quick resources.
   3. Battle cheats in the dev toolbar while you're in a fight: energy, cards, heal, win. */
(function () {
  if (typeof window.tsDevHub !== "function") return;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const nameOf = (card) => String(C[card]?.name || card).split(",")[0];
  const inDev = () => !!document.getElementById("ts-dev-toolbar");

  /* ════════ 1. the sandbox ════════ */
  let snap = null;
  function take() {
    if (snap) return;
    const ls = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); } } catch (e) {}
    snap = { ls, meta: JSON.parse(JSON.stringify(typeof M !== "undefined" ? M : {})) };
  }
  function restore() {
    if (!snap) return;
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      for (const k of keys) if (!(k in snap.ls)) localStorage.removeItem(k);
      for (const [k, v] of Object.entries(snap.ls)) if (localStorage.getItem(k) !== v) localStorage.setItem(k, v);
    } catch (e) { console.warn("dev restore", e); }
    try { M = snap.meta; } catch (e) {}
    snap = null;
    delete window.__tsAllFree;
  }
  for (const fn of ["tsDevHub", "tsDevOpenLibrary"]) {
    const prior = window[fn];
    window[fn] = function () { if (!inDev()) take(); return prior.apply(this, arguments); };
  }
  const priorExit = window.tsDevExit;
  window.tsDevExit = function () {
    const r = priorExit.apply(this, arguments);
    restore();
    try { header(); menu(); } catch (e) {}
    return r;
  };
  window.addEventListener("pagehide", restore);
  window.addEventListener("beforeunload", restore);

  /* ════════ 2. the new panels ════════ */
  const STOPS = ["shrine", "gamble", "toll", "wagon", "messenger", "drill", "market", "cards", "hanged", "surgeon", "rivals", "fortune", "sergeant"];
  const elites = () => Object.keys(window.tsRunArcs || {}).filter((k) => C[k]);
  const mine = () => elites().filter((k) => R.deck.some((d) => baseCardId(d) === k));
  let sel = null;
  function panel() {
    const own = mine();
    if (!own.includes(sel)) sel = own[0] || null;
    const freed = Object.keys(window.tsFreed?.() || {}).length;
    const bosses = (() => { try { return TS_BOSSES.ids().map((id) => [id, TS_BOSSES.name(id)]); } catch (e) { return []; } })();
    const btn = (on, label, cls = "") => `<button class="${cls}" onclick="${on}">${esc(label)}</button>`;
    return `<div class="ts-dev-grid tsdv-grid">
<div class="ts-dev-panel"><h2>Your test company</h2>
  <p class="tsdv-note">Gold ${R.gold} · Health ${R.hp}/${R.max} · ${R.deck.length} cards · ${R.trinkets.length} trinkets</p>
  <div class="ts-dev-buttons">${btn("tsDevRes('gold')", "+200 gold")}${btn("tsDevRes('heal')", "Full health")}${btn("tsDevRes('max')", "+20 max health")}${btn("tsDevRes('trinket')", "A trinket")}</div>
  <h2>Add an elite to the deck</h2>
  <div class="ts-dev-buttons tsdv-elites">${elites().map((k) => btn(`tsDevElite('${k}')`, nameOf(k), own.includes(k) ? "active" : "")).join("")}</div>
  <h2>Road stops and their voices</h2>
  <p class="tsdv-note">Voices react to your captain and the elites in your deck.</p>
  <div class="ts-dev-buttons">${STOPS.map((k) => btn(`tsDevRoadStop('${k}')`, k[0].toUpperCase() + k.slice(1))).join("")}</div>
  <h2>The inn</h2>
  <div class="ts-dev-buttons">${btn("tsDevStop('camp')", "Open the inn")}${btn("tsDevFire()", "Around the fire")}</div>
</div>
<div class="ts-dev-panel"><h2>Elite stories</h2>
  ${own.length ? `<div class="ts-dev-buttons">${own.map((k) => btn(`tsDevSel('${k}')`, nameOf(k), k === sel ? "active" : "")).join("")}</div>
  <div class="ts-dev-buttons">${["I", "II", "III", "fell"].map((b) => btn(`tsArcTell('${sel}','${b}')`, b === "fell" ? "If they fall" : "Part " + b)).join("")}${btn(`tsArcEnded('${sel}')`, "Offer to free them")}</div>` : `<p class="tsdv-note">Add an elite to the deck first.</p>`}
  <h2>Freedom · ${freed} freed</h2>
  <div class="ts-dev-buttons">${btn("tsDevFree('none')", "Nobody freed")}${btn("tsDevFree('one')", "One freed")}${btn("tsDevFree('half')", "Half freed")}${btn("tsDevFree('all')", "Everyone freed")}${btn("tsDevKeepsakes()", "Keepsake picker")}${btn("tsDevBoar()", "The Boar remembers")}</div>
  <h2>Your captain's story</h2>
  <div class="ts-dev-buttons">${["I", "II", "III"].map((b) => btn(`tsCapArcTell('${b}')`, "Part " + b)).join("")}</div>
  <h2>What you carried · ${esc(TS_STORE.get("story").origin?.carried || "nothing")}</h2>
  <div class="ts-dev-buttons">${["coin", "bell", "nail"].map((c) => btn(`tsDevCarry('${c}')`, c[0].toUpperCase() + c.slice(1))).join("")}${btn("tsDevEpilogue()", "Preview the epilogue")}</div>
  <h2>Memories of the night</h2>
  <div class="ts-dev-buttons">${[1, 2, 3, 4, 5, 6].map((n) => btn(`tsMemoryShow(${n})`, "Memory " + n)).join("")}</div>
  <h2>Act IV</h2>
  <div class="ts-dev-buttons">${btn("tsDevAct4('ask')", "End of the Abbey")}${btn("tsDevAct4('map')", "The Bell Road")}${btn("tsDevAct4('helion')", "Helion under the bells")}</div>
  <h2>Any boss</h2>
  <div class="ts-dev-buttons tsdv-bosses">${bosses.map(([id, n]) => btn(`tsDevBoss('${id}')`, n)).join("")}</div>
</div></div>`;
  }
  const priorHub = window.tsDevHub;
  window.tsDevHub = function () {
    const r = priorHub.apply(this, arguments);
    try {
      const hub = document.querySelector("#app .ts-dev-hub");
      const warn = hub?.querySelector(".ts-dev-warning");
      if (hub && !hub.querySelector(".tsdv-grid")) (warn || hub.lastChild).insertAdjacentHTML("beforebegin", panel());
      if (warn) warn.textContent = "Developer Mode uses a separate temporary run, and your profile (story, memories, freed elites, achievements) is copied when you enter and restored exactly when you exit. Exit Dev, or reload the page, to go back to your real game.";
    } catch (e) { console.warn("dev panel", e); }
    return r;
  };
  const back = () => tsDevHub();
  window.tsDevSel = (k) => { sel = k; back(); };
  window.tsDevRes = function (what) {
    if (what === "gold") R.gold += 200;
    if (what === "heal") R.hp = R.max;
    if (what === "max") { R.max += 20; R.hp += 20; }
    if (what === "trinket") { const t = trinketChoices(1)[0]; if (t && !R.trinkets.includes(t)) R.trinkets.push(t); toast(t ? "Trinket: " + (T[t]?.name || t) : "No trinket left"); }
    header();
    back();
  };
  window.tsDevElite = function (k) {
    const i = R.deck.findIndex((d) => baseCardId(d) === k);
    if (i >= 0) R.deck.splice(i, 1);
    else R.deck.push(k);
    sel = k;
    back();
  };
  window.tsDevRoadStop = function (kind) {
    R.active = { id: "ts-dev-stop-" + kind, row: 1, lane: 1, type: "event", from: [0, 1, 2], done: false, dstop: kind };
    R.reward = null;
    showStop();
  };
  window.tsDevFire = function () {
    tsDevStop("camp");
    setTimeout(() => window.tsAroundTheFire?.(), 300);
  };
  window.tsDevFree = function (how) {
    const all = Object.keys(window.tsKeepsakes || {});
    const n = { none: 0, one: 1, half: Math.ceil(all.length / 2), all: all.length }[how] ?? 0;
    const pick = (mine().length ? [...mine(), ...all.filter((k) => !mine().includes(k))] : all).slice(0, n);
    TS_STORE.update("story", (s) => { s.freed = Object.fromEntries(pick.map((k) => [k, Date.now()])); s.freedNew = pick.slice(0, 1); });
    if (how === "all") window.__tsAllFree = true; else delete window.__tsAllFree;
    toast(n ? n + " elites free (sandbox only)" : "Nobody is free");
    back();
  };
  window.tsDevCarry = function (c) {
    TS_STORE.update("story", (s) => { s.origin = { ...(s.origin || {}), carried: c }; });
    R.tsKeep = R.tsKeep || [];
    TS_EVENTS.emit("run:start", { company: R.company, captain: R.captain });
    back();
  };
  window.tsDevEpilogue = function () {
    const ls = window.tsEpilogueLines?.() || [];
    modal(`<div class="tsep"><small>WHAT THE ROAD REMEMBERS</small>${ls.length ? ls.map((l) => `<p>${esc(l)}</p>`).join("") : "<p>Nothing yet: make some memory choices, free an elite, or pick what you carried.</p>"}<i>THE KEEPER</i></div>`);
  };
  window.tsDevKeepsakes = function () {
    if (!Object.keys(window.tsFreed?.() || {}).length) return toast("Free someone first.");
    R.tsKeep = null;
    TS_EVENTS.emit("run:start", { company: R.company, captain: R.captain });
  };
  window.tsDevBoar = function () {
    TS_STORE.update("story", (s) => { s.freedNew = Object.keys(s.freed || {}).slice(0, 1); });
    TS_EVENTS.emit("boar:open", {});
  };
  window.tsDevAct4 = function (step) {
    if (!Object.keys(window.tsFreed?.() || {}).length) tsDevFree("one");
    initAct(2);
    if (step === "ask") return finalChoice();
    window.tsClimbBellRoad();
    if (step === "helion") {
      document.querySelectorAll(".tsb-talk").forEach((e) => e.remove());
      R.row = 3;
      R.active = R.route[4][0];
      beginBattle();
    }
  };
  function initAct(a) {
    R.act = a;
    R.over = false;
    R.tsAct4 = false;
    R.tsAct4Done = false;
    R.finalPending = true;
    R.active = null;
    R.reward = null;
  }
  window.tsDevBoss = function (id) {
    const d = (() => { try { return TS_BOSSES.forAct(0).concat(TS_BOSSES.forAct(1), TS_BOSSES.forAct(2)).find((x) => x.id === id); } catch (e) { return null; } })();
    if (d) R.act = Math.max(0, Math.min(2, (d.act || 1) - 1));
    R.active = { id: "ts-dev-boss", row: 4, lane: 0, type: "boss", from: [0, 1, 2], done: false, tsBossId: id };
    R.reward = null;
    showStop();
  };

  /* ════════ 3. battle cheats in the toolbar ════════ */
  function cheats() {
    const bar = document.getElementById("ts-dev-toolbar");
    if (!bar) return;
    let c = bar.querySelector(".tsdv-cheats");
    if (!B || screen !== "battle") { c?.remove(); return; }
    if (c) return;
    bar.insertAdjacentHTML("beforeend", `<span class="tsdv-cheats"><button onclick="tsDevCheat('energy')">+3 energy</button><button onclick="tsDevCheat('draw')">Draw 3</button><button onclick="tsDevCheat('heal')">Heal</button><button onclick="tsDevCheat('win')">Win</button></span>`);
  }
  window.tsDevCheat = function (what) {
    if (!B) return;
    if (what === "energy") B.energy += 3;
    if (what === "draw") try { draw(3); } catch (e) {}
    if (what === "heal") R.hp = R.max;
    if (what === "win") { B.foes.forEach((f) => (f.hp = 0)); try { victory(); } catch (e) { console.warn(e); } return; }
    renderBattle();
  };
  TS_RENDER.battle.step("ts-dev-cheats", { after: cheats });
  TS_EVENTS.on("battle:start", () => setTimeout(cheats, 50));
})();
/* ── end ts-dev-tools ── */
