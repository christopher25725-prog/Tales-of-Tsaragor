/* Tales of Tsaragor — js/game/26-happenings-codex.js
   The codex and achievements for the happenings, and locked upgrade paths.
   Part 26. Loads after 25-happenings.js and wraps the codex built in 21-codex.js.

   1. Upgrade paths: the codex shows an upgrade path only once you've unlocked it (had the
      trained card in your deck). Unlocked paths live in story.paths = { "base:path": time }.
      Older profiles are backfilled from the records, elite memories and Chronicles.
   2. Heroes & Villains: a "Strange roads" section for the happenings.
   3. Enemies: a "Strange roads" section for their foes, monsters and lairs.
   4. Achievements: a "Happenings" and a "The Loop" category. */
(function () {
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const story = () => TS_STORE.get("story");
  const rec = () => { try { return window.tsRecords ? window.tsRecords() : {}; } catch (e) { return {}; } };
  const all = () => window.tsDevFullLibrary === true;
  const dev = () => document.body.classList.contains("ts-dev-active");
  const img = (src, cls = "") => (src ? `<span class="cx-face ${cls}" style="background-image:url('${esc(src)}')"></span>` : `<span class="cx-face cx-blank ${cls}"></span>`);

  /* ── 1. unlocked upgrade paths ── */
  const PATH_RE = /^trained:([^:]+):([^:]+)$/;
  const isUpgrade = (base, path) => !/^wax_/.test(path) && path !== "risen";
  const paths = () => story().paths || {};
  function note(ids) {
    if (dev()) return;
    const have = paths(), add = [];
    for (const id of ids || []) {
      const m = PATH_RE.exec(String(id));
      if (m && isUpgrade(m[1], m[2]) && !have[m[1] + ":" + m[2]]) add.push(m[1] + ":" + m[2]);
    }
    if (add.length) TS_STORE.update("story", (s) => { s.paths = { ...(s.paths || {}) }; for (const k of add) s.paths[k] ||= Date.now(); });
  }
  const noteDeck = () => R?.deck && note(R.deck);
  for (const ev of ["map:shown", "stop:shown", "battle:start", "battle:won", "run:ending"]) TS_EVENTS.on(ev, noteDeck);
  // once per profile: what older saves already show you unlocked
  if (!story().pathsTracked) {
    const ids = new Set(Object.keys(rec().upgrades || {}));
    for (const h of M?.history || []) for (const id of h?.rec?.upgrades || []) ids.add(id);
    for (const id of R?.deck || []) ids.add(id);
    const st = story();
    for (const [eid, e] of Object.entries(st.el || {})) {
      const card = TS_DATA.elites?.[eid]?.card || (window.tsEliteRoster || []).find((x) => x.id === eid)?.card;
      if (card && e?.path) ids.add("trained:" + card + ":" + e.path);
    }
    if (st.anders?.path) ids.add("trained:ts_anders:" + st.anders.path);
    const add = {};
    for (const id of ids) { const m = PATH_RE.exec(id); if (m && isUpgrade(m[1], m[2])) add[m[1] + ":" + m[2]] = 1; }
    TS_STORE.update("story", (s) => { s.paths = { ...add, ...(s.paths || {}) }; s.pathsTracked = true; });
  }
  const unlocked = (base, path) => all() || !!paths()[base + ":" + path];
  window.tsPathUnlocked = unlocked;
  const pathsOf = (id) => Object.keys(window.tsEliteV2?.[id]?.paths || cardUpgradePaths[id] || {});

  const LOCKED = `<div class="card ts-undiscovered-card ts-locked-path"><div class="ts-unknown-mark">?</div><h3>Undiscovered path</h3><div class="ts-unknown-art">✦</div><div class="type">UPGRADE PATH</div><div class="ts-unknown-copy">Unlock this upgrade in a run to see it here.</div></div>`;
  const priorPaths = window.openCardUpgradePaths;
  window.openCardUpgradePaths = openCardUpgradePaths = function (id) {
    const r = priorPaths.apply(this, arguments);
    const box = document.querySelector("#modal .ts-codex-upgrade-paths");
    if (!box) return r;
    let found = 0, total = 0;
    for (const el of [...box.querySelectorAll('.card[data-entry^="trained:"]')]) {
      const m = PATH_RE.exec(el.dataset.entry || "");
      if (!m) continue;
      total++;
      if (unlocked(m[1], m[2])) { found++; continue; }
      el.outerHTML = LOCKED;
    }
    if (total) box.insertAdjacentHTML("beforebegin", `<p class="ts-path-found">${found} of ${total} paths discovered.</p>`);
    return r;
  };

  /* ── the card grid: how many paths of each card you've found ── */
  function badges() {
    if (all()) return; // the developer library shows every path, so the counter says nothing there
    for (const el of document.querySelectorAll("#modal .ts-codex-upgrade-card[data-upgrade-card]")) {
      if (el.querySelector(".ts-path-count")) continue;
      const id = el.dataset.upgradeCard, ps = pathsOf(id);
      if (!ps.length) continue;
      const n = ps.filter((p) => unlocked(id, p)).length;
      el.insertAdjacentHTML("beforeend", `<span class="ts-path-count ${n === ps.length ? "done" : ""}" title="Upgrade paths discovered">⇮ ${n}/${ps.length} paths</span>`);
    }
  }
  const priorFaction = window.codexCardsFaction;
  if (priorFaction) window.codexCardsFaction = function () { const r = priorFaction.apply(this, arguments); badges(); return r; };

  /* ── 2. Heroes & Villains: the happenings ── */
  const capName = (key) => { const [co, k] = String(key).split(":").map(Number); return window.tsCaptainName ? window.tsCaptainName(co, k) : "A captain"; };
  function person(name, sub, src, text, locked) {
    return `<article class="cx-person ${locked ? "cx-unmet" : ""}">${img(locked ? "" : src, "cx-port")}<div class="cx-body"><small>${esc(locked ? "Not yet met" : sub)}</small><h4>${esc(locked ? "???" : name)}</h4><p>${locked ? `<span class="cx-locked">${esc(locked)}</span>` : esc(text)}</p></div></article>`;
  }
  function people() {
    const st = story(), foes = st.codex?.foes || {};
    const A = st.anders || {}, T = st.tigress || {}, H = st.helionLoop || {}, S = st.shepherd || {}, Ms = st.messenger || {}, G = st.gravedigger || {};
    const fever = Object.entries(st.fever || {});
    const sick = fever.filter(([, v]) => v === "infected" || v === "champion").map(([k]) => capName(k));
    const andersFate = { recruited: `He rides with you now, as ${C["trained:ts_anders:" + A.path]?.name || "one of yours"}.`, spared: "You let him go home. He's sobering up in a corner of the Horned Boar.", sold: "You sold him to the grey cloaks, the way he sold you.", killed: "You killed him at the ford. He doesn't remember it. You do." }[A.fate] || "";
    const rows = [
      person("Anders, Who Opened the Gate", "A drunk at the ford · one of the four sellers", CARD_ART.ts_anders,
        "He had the river gate the night Helion sold his camp, and he lifted the bar for the grey cloaks. He still carries the key, and it still opens doors that let something in behind you. " + andersFate,
        A.met || all() ? "" : "A drunk at a ford, somewhere in Act I. He goes white when he sees you."),
      person("The Grey Cloaks", "The buyers' men", CARD_ART.ts_greycloak,
        "No lanterns, no faces. They came through the river gate the night of the sale, and they hunt the last witnesses. Whoever they work for, they keep a ledger, and they never forget a debt. Not in this life. Not in the next one.",
        foes.ts_greycloak || foes.ts_greyfactor || all() ? "" : "Someone is hunting the man who opened the gate."),
      person("The Crimson One", "The plague god · physician of the red roads", CARD_ART.ts_crim_one,
        "He doesn't tempt. He marks the map. A red-robed physician tending the sick by a plague cart, and every road he touches turns red." + (sick.length ? ` His fever lives on in ${sick.join(", ")}.` : "") + (fever.some(([, v]) => v === "cured") ? " At least one of your captains burned it out, and paid for it." : ""),
        st.crimsonMet || all() ? "" : "A plague cart on the road, with someone in red tending the sick."),
      person("Tigress, the Lost Captain", "Of the Beastmasters · one of the four sellers", CARD_ART.ts_tigress,
        "She sold her own pack alongside Helion, and her price was to become the beast, so she'd never be the one in a cage. Animals live by instinct, so she half-remembers the loops." + (T.beaten ? ` You've beaten her on the Tiger's Road ${T.beaten}×.` : "") + (T.joined ? " She has ridden with you, and every kill took a little more of the woman away." : ""),
        T.met || all() ? "" : "Claw marks on the trees. Something is watching the road."),
      person("The Golden Guard", "Helion's own · they never break formation", CARD_ART.ts_gold_lancer,
        "Helion remembers the loops too. Every loop takes away the godhood he has bought, so he plays a step ahead: he buys the elites you trusted and waits on the roads you take, with a guard built against your company." + (H.joined ? " You took his hand once." : "") + (H.sold ? " He sold you again, and something tore the night back before the buyers could take you." : ""),
        H.seen || all() ? "" : "A golden banner on a road you took last time."),
      person("The Shepherd", "Of Ca'lestra's pilgrim train", CARD_ART.ts_shepherd_foe,
        "The kindest stop on the road: a quiet woman with a cart and a candle, and no price. She believes silence is mercy. Her blessings leave a small, pretty wax seal on everything she touches." + (S.beaten ? ` You broke her seals at the Abbey gate${S.freed?.length ? ", and the pilgrims she took went home to the Horned Boar" : ""}.` : ""),
        S.met || all() ? "" : "A woman with a cart and a candle, who says she only wants you to rest."),
      person("The Messenger", "Of Murrow's Wings", CARD_ART.ts_courier,
        "He carried Helion's letter to the buyers the night of the sale and never knew what it said. In the loop he carries letters the other way: orders in your own hand, from the runs you lost." + (Ms.deaths ? ` He has carried word of ${Ms.deaths} of your deaths.` : "") + (Ms.done ? " He has delivered his last letter. His satchel is empty now." : ""),
        Ms.met || all() ? "" : "A rider on a lame horse, waiting at a crossroads."),
      person("The Gravedigger", "By the river", window.tsGravediggerArt?.digger,
        "After Helion's camp burned he buried everyone who fought, alone. Then the night came back and the graves were empty, so he dug them again. The graves keep the names even when the world forgets." + (Object.keys(G.raised || {}).length ? ` He has dug up ${Object.keys(G.raised).map((id) => C[id]?.name).filter(Boolean).join(", ")} for you.` : "") + (G.buried ? " You buried him in the grave with your name. He doesn't dig any more." : ""),
        G.met || all() ? "" : "An old man digging by the road, who knows a name you've forgotten."),
    ];
    const met = rows.filter((r) => !r.includes("cx-unmet")).length;
    return `<h3 class="cx-h">Strange roads</h3><p class="cx-sub">Rare faces. A run meets one or two of them, and they remember you across the loops. ${met} of ${rows.length} met.</p><div class="cx-people">${rows.join("")}</div>`;
  }

  /* ── 3. Enemies: their foes, monsters and lairs ── */
  function unitTile(id, seen) {
    const c = C[id];
    if (!c) return "";
    if (!seen) return `<article class="cx-unit cx-unmet cx-unknown"><span class="cx-face cx-blank cx-uart"><b>?</b></span><div><h5>???</h5><p class="cx-locked">Not yet seen on the road.</p></div></article>`;
    const tags = [c.guard && "Guard", c.tsHunt && "Hunt"].filter(Boolean);
    return `<article class="cx-unit">${img(CARD_ART[id], "cx-uart")}<div><h5>${esc(c.name)}</h5><span class="cx-stat">⚔ ${c.atk} · ♥ ${c.hp}</span>${tags.map((t) => `<span class="cx-tag">${t}</span>`).join("")}<p>${esc(c.text || "No special ability.")}</p></div></article>`;
  }
  const unknown = (label, hint) => `<article class="cx-boss cx-unmet cx-unknown"><span class="cx-face cx-blank cx-port"><b>?</b></span><div class="cx-body"><small>${esc(label)}</small><h4>???</h4><p class="cx-locked">${esc(hint)}</p></div></article>`;
  function lair(seen, art, label, name, quote, rule, slain) {
    if (!seen) return unknown(label + " · not yet found", "Off the road, on one of the strange roads.");
    return `<article class="cx-boss cx-mon">${img(art, "cx-bart")}<div class="cx-body"><small>${esc(label)}</small><h4>${esc(name)}</h4>${quote ? `<blockquote>“${esc(quote)}”</blockquote>` : ""}<p>${esc(rule)}</p>${slain !== null ? `<p class="cx-rec">${slain ? `Beaten ${slain}×` : "Not yet beaten"}</p>` : ""}</div></article>`;
  }
  function foesHtml() {
    const st = story(), foes = st.codex?.foes || {}, mons = { ...(rec().monsters || {}), ...(st.codex?.monsters || {}) };
    const slain = rec().monsters || {};
    const M2 = window.tsMonsters || {};
    const see = (id) => all() || !!foes[id];
    const mon = (k, label, quote) => { const m = M2[k]; return m ? lair(all() || !!mons[k], CARD_ART[m.unit], label + " · " + (m.lair || ""), m.name, quote, m.rule, slain[k] || 0) : ""; };
    const lairs = [
      mon("ts_ashjaw", "Tigress's first beast", "He was the best of the pack. She made him first."),
      mon("ts_matron", "Tigress's second beast", "Every cub is a promise she broke."),
      mon("ts_tigress", "The Tiger's Road", "The beast doesn't forget."),
      lair(see("ts_crim_one"), CARD_ART.ts_crim_one, "The Crimson One's lair", "The Crimson One", "You again. Good.", "Clear two red roads before Act III to find him. Fever: from your second turn on, your units lose 1 health each turn (not below 1). Beat him and your captain is infected.", null),
      lair(see("ts_shepherd_foe"), CARD_ART.ts_shepherd_foe, "The Abbey Gate", "The Shepherd at the Abbey Gate", "Hush now. It's nearly over.", "Everyone you gave her fights you, wax in their ears. Every second turn your wax-sealed units go quiet. The more you let her help you, the fuller the gate.", null),
    ].join("");
    const groups = [
      ["The grey cloaks", ["ts_greycloak", "ts_greyknife", "ts_greyfactor"]],
      ["The red roads", ["ts_crim_afflicted", "ts_crim_fever"]],
      ["The Golden Guard", ["ts_gold_lancer", "ts_gold_keeper", "ts_gold_exec"]],
      ["The pilgrim train", ["ts_wax_pilgrim"]],
      ["The pack", ["ts_tig_cub"]],
    ];
    return `<section class="cx-act"><h3 class="cx-h">Strange roads</h3><p class="cx-sub">What the happenings send against you. They don't come every run.</p>
      <h4 class="cx-h4">Lairs and gates</h4><div class="cx-bosses">${lairs}</div>
      ${groups.map(([title, ids]) => `<h4 class="cx-h4">${esc(title)}</h4><div class="cx-units">${ids.map((id) => unitTile(id, see(id))).join("")}</div>`).join("")}</section>`;
  }

  const priorCodex = window.codex;
  window.codex = codex = function (tab) {
    const r = priorCodex.apply(this, arguments);
    try {
      if (!tab || tab === "cards") badges();
      if (tab === "heroes") {
        const box = document.querySelector("#modal .cx.cx-heroes");
        const before = box && [...box.querySelectorAll(":scope > h3.cx-h")].find((h) => /short stories/i.test(h.textContent));
        if (before) before.insertAdjacentHTML("beforebegin", people());
        else box?.insertAdjacentHTML("beforeend", people());
      }
      if (tab === "enemies") document.querySelector("#modal .cx.cx-enemies")?.insertAdjacentHTML("beforeend", foesHtml());
    } catch (e) { console.error("Codex (happenings):", e); }
    return r;
  };

  /* ── 4. achievements ── */
  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    const st = () => story();
    const cnt = (o) => Object.keys(o || {}).length;
    const metCount = () => {
      const s = st();
      return [!!s.anders?.met, !!s.crimsonMet, !!s.tigress?.met, !!s.helionLoop?.seen, !!s.shepherd?.met, !!s.messenger?.met, !!s.gravedigger?.met, !!(rec().monsters || {}).skrall || (window.tsEliteProgress?.("brakkus")?.met || 0) > 0].filter(Boolean).length;
    };
    const guests = () => { let n = 0; for (const f of window.tsBoarGuestList || []) { try { if (f()) n++; } catch (e) {} } return n; };
    const fever = (v) => Object.values(st().fever || {}).includes(v);
    ACH.push(
      ["hap_met4", "Happenings", "Strange Roads", "Meet four of the eight happenings.", () => metCount() >= 4, "✶", () => [Math.min(metCount(), 4), 4]],
      ["hap_met8", "Happenings", "Every Face on the Road", "Meet all eight happenings.", () => metCount() >= 8, "✷", () => [metCount(), 8]],
      ["hap_skrall", "Happenings", "The Axes Fall Silent", "Hunt down Skrall the Ravager.", (s) => (s.monsters || {}).skrall > 0, "⚔"],
      ["hap_anders", "Happenings", "The Gate Stays Shut", "Fight the grey cloaks for Anders and keep him.", () => st().anders?.fate === "recruited", "⚿"],
      ["hap_anders_sold", "Happenings", "The Price of a Witness", "Sell Anders to the grey cloaks.", () => st().anders?.fate === "sold", "⛁"],
      ["hap_crimson", "Happenings", "Red Roads", "Beat the Crimson One in his lair.", () => cnt(st().fever) > 0, "✚"],
      ["hap_cured", "Happenings", "Burned Out", "Burn the fever out of an infected captain.", () => fever("cured"), "✕"],
      ["hap_champion", "Happenings", "The Red Champion", "Let an infected captain give in to the fever.", () => fever("champion"), "✚"],
      ["hap_tigress", "Happenings", "Big Game", "Beat Tigress on the Tiger's Road.", () => (st().tigress?.beaten || 0) > 0, "ᚦ"],
      ["hap_beast", "Happenings", "The Beast Within", "Let Tigress become the beast.", () => !!paths()["ts_tigress:beast"], "ᚦ"],
      ["hap_helion", "Happenings", "Under the Golden Banner", "Follow Helion's banners and take his hand.", () => (st().helionLoop?.joined || 0) > 0, "☀"],
      ["hap_sold", "Happenings", "Sold Again", "Finish a run with Helion in your deck.", () => (st().helionLoop?.sold || 0) > 0, "☀"],
      ["hap_refused", "Happenings", "Not This Time", "Refuse Helion's hand at his banner.", () => (st().helionLoop?.refused || 0) > 0, "✋"],
      ["hap_shepherd", "Happenings", "Silence Broken", "Break the Shepherd's seals at the Abbey gate.", () => (st().shepherd?.beaten || 0) > 0, "✥"],
      ["hap_wax", "Happenings", "Very Quiet Now", "Carry five wax-sealed cards at once.", () => (st().shepherd?.maxWax || 0) >= 5, "✥", () => [Math.min(st().shepherd?.maxWax || 0, 5), 5]],
      ["hap_letter", "Happenings", "Return to Sender", "Read the Messenger's last letter.", () => !!st().messenger?.done, "✉"],
      ["hap_courier", "Happenings", "Different Orders", "Swap the enemy's waves with the Courier.", () => !!st().messenger?.swapped, "✉"],
      ["hap_raised", "Happenings", "Equal Weight", "Raise someone from the Gravedigger's grave.", () => cnt(st().gravedigger?.raised) > 0, "✝"],
      ["hap_buried", "Happenings", "Rest Now", "Bury the Gravedigger in the grave with your name.", () => !!st().gravedigger?.buried, "✝"],
      ["loop_wake", "The Loop", "The Same Stool", "Win a run, then wake up at the Horned Boar as if it never happened.", () => (st().seen?.woke || 0) > 0, "↺"],
      ["loop_orsound", "The Loop", "Orsound of the Tolling", "Learn Reiner's true name.", () => !!window.tsChapterUnlocked?.(9, true), "🔔"],
      ["loop_guests", "The Loop", "A Full House", "Have five guests at the Horned Boar at once.", () => guests() >= 5, "⌂", () => [Math.min(guests(), 5), 5]],
      ["loop_paths", "The Loop", "Many Lives", "Discover 25 upgrade paths.", () => cnt(paths()) >= 25, "⇮", () => [Math.min(cnt(paths()), 25), 25]],
    );
    // flags the happenings don't keep themselves
    const prevOffer = window.tsHelionOffer;
    if (prevOffer) window.tsHelionOffer = function (opt) {
      const a = R?.active, valid = a?.tsGoldOffer && !a.tsDone;
      const r = prevOffer.apply(this, arguments);
      if (valid && opt === "no") TS_STORE.update("story", (s) => { s.helionLoop = { ...(s.helionLoop || {}), refused: (s.helionLoop?.refused || 0) + 1 }; });
      return r;
    };
    const prevSwap = window.tsCourierSwap;
    if (prevSwap) window.tsCourierSwap = function (yes) {
      const ok = yes && window.__tsCourier && B;
      const r = prevSwap.apply(this, arguments);
      if (ok) TS_STORE.update("story", (s) => { s.messenger = { ...(s.messenger || {}), swapped: true }; });
      window.tsCheckAchievements?.();
      return r;
    };
    const noteWax = () => {
      const n = (R?.deck || []).filter((id) => /:wax_/.test(id)).length;
      if (n > (story().shepherd?.maxWax || 0)) TS_STORE.update("story", (s) => { s.shepherd = { ...(s.shepherd || {}), maxWax: n }; });
    };
    TS_EVENTS.on("stop:shown", noteWax);
    TS_EVENTS.on("map:shown", noteWax);
    // most of these unlock at a road stop or in a dialogue, not after a battle
    for (const ev of ["stop:shown", "dialogue:closed", "map:shown"]) TS_EVENTS.on(ev, () => setTimeout(() => window.tsCheckAchievements?.(), 50));
  }
})();
/* ── end ts-happenings-codex ── */
