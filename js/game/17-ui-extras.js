/* Tales of Tsaragor — js/game/17-ui-extras.js
   Story and road-stop art; click empty space or press Escape to cancel; save profiles.
   Part 17 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 22736–22803 of js/game.js. */
/* ── ts-missing-art-v1: story, contract and road-stop art ── */
(function () {
  const A = {
 "t_ts_t_compass": "assets/22d5104ceb5e.webp",
 "t_ts_t_satchel": "assets/226b50072156.webp",
 "ts_merc_brannoc": "assets/a2eb6cb29b69.webp",
 "ts_mon_hatchling": "assets/951d31f8a0f8.webp",
 "t_ts_t_hook": "assets/7a45a7a257bb.webp",
 "t_ts_t_heart": "assets/29c22aa2f6ca.webp",
 "ts_mon_wyrm": "assets/249ce957ab7f.webp",
 "t_ts_t_tooth": "assets/9a4f6c9ea84f.webp",
 "ts_mon_hound": "assets/fbb0c305afdc.webp",
 "ts_mon_golem": "assets/16ae7de579e2.webp",
 "t_ts_t_clapper": "assets/e2c48663222a.webp",
 "t_ts_t_ring": "assets/6a759e784a48.webp",
 "ts_merc_merra": "assets/b7ca123a53b1.webp",
 "ts_mon_belleater": "assets/d32e0ca4e666.webp",
 "ts_merc_hale": "assets/3ee4bbc76c49.webp",
 "ts_merc_gorm": "assets/870ef42f2d64.webp",
 "t_ts_t_scale": "assets/55afc9b2708e.webp",
 "helion_portrait": "assets/d7c79b9170a6.webp",
 "ts_draghul_iron": "assets/b22c82e9caa1.webp",
 "ts_brakkus__draghul": "assets/2ddd046c5b38.webp",
 "ts_brakkus": "assets/8292b7f44ced.webp",
 "ts_brakkus__pupil": "assets/c2a6aeb6c333.webp",
 "draghul_voice": "assets/b291d4fec07f.webp",
 "ts_brakkus__avenged": "assets/d8185a50d7bb.webp",
 "ts_skrall": "assets/778406d00cf0.webp"
};
  for (const id of ["ts_merc_brannoc", "ts_mon_hatchling", "ts_mon_wyrm", "ts_mon_hound", "ts_mon_golem", "ts_merc_merra", "ts_mon_belleater", "ts_merc_hale", "ts_merc_gorm", "ts_draghul_iron", "ts_brakkus", "ts_skrall"]) if (C[id]) CARD_ART[id] = A[id];
  for (const p of ["pupil", "avenged", "draghul"]) {
    const src = A["ts_brakkus__" + p];
    if (cardUpgradePaths.ts_brakkus?.[p]) cardUpgradePaths.ts_brakkus[p].art = src;
    CARD_ART["trained:ts_brakkus:" + p] = src;
  }
  for (const k of Object.keys(A)) if (k.startsWith("t_")) PORTRAIT_ART[k] = A[k];
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.helion = Object.assign({}, SPK.helion, { img: A.helion_portrait, zoom: true });
  SPK.draghul = Object.assign({}, SPK.draghul, { img: A.draghul_voice, zoom: true });
  SPK.skrall = Object.assign({}, SPK.skrall, { img: A.ts_skrall, zoom: true });
  SPK.brakkus = Object.assign({}, SPK.brakkus, { img: A.ts_brakkus, zoom: true });
})();
/* ── end ts-missing-art-v1 ── */

/* ── ts-click-away-cancel: no cancel buttons; click empty space (or Escape)
   to cancel placing a unit, aiming a tactic, or a selected attacker ── */
(function () {
  const busy = () => B && ((typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null) || targeting || attack !== null);
  function cancelAll() {
    if (!B) return;
    if (typeof tsDeployChoice !== "undefined" && tsDeployChoice !== null && typeof tsCancelDeployment === "function") return tsCancelDeployment();
    if (targeting) return cancelTarget();
    if (attack !== null) {
      attack = null;
      renderBattle();
    }
  }
  document.addEventListener("click", (e) => {
    if (!busy() || B.tsKeepMode || screen !== "battle") return;
    if (e.target.closest?.("button, [onclick], .hand-card, #modal, .tsb-talk, header, a, input, select")) return;
    cancelAll();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && busy() && !B.tsKeepMode && document.getElementById("modal")?.classList.contains("hidden")) cancelAll();
  });
})();
/* ── end ts-click-away-cancel ── */

/* ── ts-profiles: separate save profiles (storage: TS_STORE profiles in js/storage.js) ──
   The main menu shows who is playing and opens the profile list. Each profile keeps its
   own run, unlocks, history, records and story; options are shared. Switching or
   creating a profile reloads the page, so nothing of the old profile stays in memory. */
(function () {
  const S = TS_STORE;
  const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let editing = null, confirming = null, resetting = null;
  function summary(id) {
    const m = S.peek(id, "meta"), st = S.peek(id, "story"), run = S.peek(id, "run");
    const hist = (m.history || []).filter((h) => h && typeof h.company === "number");
    const caps = (m.unlocks || [1, 1, 1, 1]).reduce((n, u) => n + Math.min(3, u || 1), 0);
    const chapter = Math.max(1, ...Object.keys(st.seen || {}).map(Number).filter((n) => n > 0 && n < 10));
    const ORIGIN = { cult: "Ca'lestra's follower", merc: "Helion's mercenary", prisoner: "Helion's prisoner" };
    const origin = ORIGIN[st.origin?.who];
    if (!hist.length && !run) return origin ? `${origin} · no runs yet.` : "A fresh start: no runs yet.";
    return [
      ...(origin ? [origin] : []),
      `${hist.length} run${hist.length === 1 ? "" : "s"} recorded`,
      `${hist.filter((h) => h.win).length} victor${hist.filter((h) => h.win).length === 1 ? "y" : "ies"}`,
      `${caps} of 12 captains`,
      `chapter ${chapter} of 9`,
      ...(run && !run.over ? [`a run in progress (Act ${(run.act || 0) + 1})`] : []),
    ].join(" · ");
  }
  function draw() {
    const P = S.profiles();
    const row = (p) => {
      const on = p.id === P.active;
      const name = editing === p.id
        ? `<input class="tsp-input" id="tsp-rename" maxlength="40" value="${esc(p.name)}" onkeydown="if(event.key==='Enter')tsProfileRename('${p.id}',true)"><button onclick="tsProfileRename('${p.id}',true)">Save</button>`
        : `<b>${esc(p.name)}</b>${on ? `<em>playing now</em>` : ""}`;
      const reset = resetting === p.id
        ? `<button class="tsp-danger" onclick="tsProfileReset('${p.id}',true)">Really start over? Everything in it is lost</button>`
        : `<button onclick="tsProfileReset('${p.id}')">Start over</button>`;
      const del = p.id === "default" || on ? "" : confirming === p.id
        ? `<button class="tsp-danger" onclick="tsProfileDelete('${p.id}',true)">Really delete? Everything in it is lost</button>`
        : `<button onclick="tsProfileDelete('${p.id}')">Delete</button>`;
      return `<div class="tsp-row ${on ? "tsp-on" : ""}"><div class="tsp-name">${name}</div><p>${esc(summary(p.id))}</p><div class="tsp-btns">${on ? "" : `<button class="primary" onclick="tsProfileUse('${p.id}')">Play this profile</button>`}${editing === p.id ? "" : `<button onclick="tsProfileRename('${p.id}')">Rename</button>`}${reset}${del}</div></div>`;
    };
    modal(
      `<small>PROFILES</small><h2>Who's playing?</h2><p>Each profile keeps its own runs, unlocks, story and records, so a new profile starts the game from the very beginning. Sound and display options are shared.</p>` +
        `<div class="tsp-list">${P.list.map(row).join("")}</div>` +
        `<div class="tsp-new"><input class="tsp-input" id="tsp-new-name" maxlength="40" placeholder="Name of the new profile" onkeydown="if(event.key==='Enter')tsProfileCreate()"><button class="primary" onclick="tsProfileCreate()">New profile · start over</button></div>`,
      true,
    );
  }
  window.tsProfiles = () => { editing = confirming = resetting = null; draw(); };
  window.tsProfileReset = (id, sure) => {
    if (!sure) { resetting = id; editing = confirming = null; return draw(); }
    S.resetProfile(id);
    resetting = null;
    if (id === S.profiles().active) return location.reload();
    draw();
  };
  window.tsProfileUse = (id) => { if (S.useProfile(id)) location.reload(); };
  window.tsProfileCreate = () => {
    const name = document.getElementById("tsp-new-name")?.value || "";
    const id = S.createProfile(name);
    if (S.useProfile(id)) location.reload();
  };
  window.tsProfileRename = (id, commit) => {
    if (commit) { S.renameProfile(id, document.getElementById("tsp-rename")?.value); editing = null; }
    else editing = id;
    confirming = null;
    draw();
    if (editing) document.getElementById("tsp-rename")?.select();
    if (commit) menuLine();
  };
  window.tsProfileDelete = (id, sure) => {
    if (sure) { S.deleteProfile(id); confirming = null; }
    else confirming = id;
    editing = resetting = null;
    draw();
  };
  // "Playing as …" on the main menu
  function menuLine() {
    const art = document.querySelector("#app .main-menu article");
    if (!art) return;
    art.querySelector(".tsp-active")?.remove();
    const P = S.profiles(), me = P.list.find((p) => p.id === P.active);
    const foot = art.querySelector(".menu-foot");
    const html = `<p class="tsp-active">Playing as <b>${esc(me?.name || "Default")}</b> · <button onclick="tsProfiles()">Switch profile</button></p>`;
    if (foot) foot.insertAdjacentHTML("beforebegin", html);
    else art.insertAdjacentHTML("beforeend", html);
  }
  TS_EVENTS.on("menu:shown", menuLine);
  setTimeout(menuLine, 0); // the first menu is drawn before the event emitters load
})();
/* ── end ts-profiles ── */
