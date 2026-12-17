/* Tales of Tsaragor — js/game/32-looks.js
   Card backs and frames (2026-12-12). Part 32, loads after 31-trophies.js.

   Cosmetics on the Keeper's tab. One card back (shown on the draw and discard piles in
   battle) and one frame (the edge and the vellum of your own cards) can be in use at a time:
   story.look = { back, frame }. Some are earned first: a win with that company, lifetime
   Iron, or a patron's work seen through. No stat boosts. */
(function () {
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const owned = (id) => !!window.tsTabOwned?.(id);
  const hist = () => (Array.isArray(M?.history) ? M.history : []);
  const wonWith = (c) => hist().some((h) => h && h.win && h.company === c);
  const ironTier = () => (window.tsIron ? window.tsIron().tier || 0 : 0);
  const seen = (pid) => !!window.tsPatronSeenThrough?.(pid);

  // [id, name, art, cost, ok, lock]
  const BACKS = [
    ["boar", "The Horned Boar", "", 3, null, ""],
    ["plague", "The Scarlet Plague", "", 3, () => wonWith(1), "Win a run with the Scarlet Plague"],
    ["forsaken", "The Forsaken", "", 3, () => wonWith(2), "Win a run with the Forsaken"],
    ["beasts", "The Beastmasters", "", 3, () => wonWith(3), "Win a run with the Beastmasters"],
    ["iron", "Draghul's Iron", "", 3, () => ironTier() >= 1, "Become Iron-touched"],
    ["bell", "The Old Bell", "", 3, () => seen("reiner"), "See the Keeper's bell jobs through"],
    ["seal", "Wren's Seal", "", 3, () => seen("wren"), "See Wren's work through"],
    ["sun", "The Watch's Sun", "", 3, () => seen("watch"), "See the Watch's work through"],
  ];
  const BACK_ART = {
    boar: "assets/2953b328c21f.webp", plague: "assets/25db073a9198.webp", forsaken: "assets/36bcabd78fa4.webp", beasts: "assets/3b7ccb6d493c.webp",
    iron: "assets/0b647155584e.webp", bell: "assets/ad5891fc2600.webp", seal: "assets/9c4e5d5c3256.webp", sun: "assets/7755b5a0ef80.webp",
  };
  // [id, name, text, cost, ok, lock]
  const FRAMES = [
    ["gilded", "Gilded Edges", "A thin line of gold leaf around every card of yours.", 4, null, ""],
    ["iron", "Iron-Bound", "Black iron edges and smoke-grey vellum.", 4, () => ironTier() >= 1, "Become Iron-touched"],
    ["blood", "Plague Vellum", "Vellum the colour of old blood, and a red edge.", 4, () => wonWith(1), "Win a run with the Scarlet Plague"],
    ["ash", "Ash Vellum", "Grey vellum and a pale, ashen edge.", 4, () => wonWith(2), "Win a run with the Forsaken"],
    ["bronze", "Bell Bronze", "Green-bronze edges and verdigris vellum.", 4, () => seen("reiner"), "See the Keeper's bell jobs through"],
  ];
  const look = () => story().look || {};
  const backArt = (id) => BACK_ART[id] || "";

  function apply() {
    const L = look(), b = document.body;
    if (!b) return;
    const back = L.back && owned("back:" + L.back) && backArt(L.back);
    b.classList.toggle("tsk-has-back", !!back);
    if (back) b.style.setProperty("--tsk-back", `url("${new URL(back, location.href).href}")`);
    else b.style.removeProperty("--tsk-back");
    for (const [id] of FRAMES) b.classList.toggle("tsk-fr-" + id, L.frame === id && owned("frame:" + id));
  }
  window.tsLookApply = apply;

  window.tsLookUse = function (kind, id) {
    if (!owned(kind + ":" + id)) return;
    setStory((s) => { const L = { ...(s.look || {}) }; L[kind] = L[kind] === id ? null : id; s.look = L; });
    apply();
    window.tsKeeperTab?.();
  };
  const toggle = (kind, id) => () =>
    look()[kind] === id
      ? `<button class="tsk-on" title="Click to stop using it" onclick="tsLookUse('${kind}','${id}')">In use ✓</button>`
      : `<button title="Use this one" onclick="tsLookUse('${kind}','${id}')">Use it</button>`;

  const ITEMS = (window.tsKeeperItems ??= []);
  for (const [id, name, , cost, ok, lock] of BACKS)
    ITEMS.push({
      id: "back:" + id, shelf: "Card backs", cost, name, text: "On your draw and discard piles in battle.",
      get art() { return backArt(id); }, ok: ok || undefined, lock, toggle: toggle("back", id),
      bought() { setStory((s) => { s.look = { ...(s.look || {}), back: id }; }); apply(); },
    });
  for (const [id, name, text, cost, ok, lock] of FRAMES)
    ITEMS.push({
      id: "frame:" + id, shelf: "Card frames", cost, name, text, frame: id, ok: ok || undefined, lock, toggle: toggle("frame", id),
      bought() { setStory((s) => { s.look = { ...(s.look || {}), frame: id }; }); apply(); },
    });
  const SI = (window.tsKeeperShelfIntro ??= {});
  SI["Card backs"] = "The Keeper's had decks printed for every company that drinks here. Pick one for your piles in battle.";
  SI["Card frames"] = "New edges for your own cards. Rarity still shows in the colour of the ink rules.";

  // a sample card in the frame's own style, for the tab
  const priorTab = window.tsKeeperTab;
  window.tsKeeperTab = function () {
    const r = priorTab.apply(this, arguments);
    try {
      document.querySelectorAll('#modal .tsk-item[data-id^="frame:"]').forEach((el) => {
        const id = el.dataset.id.slice(6);
        if (el.querySelector(".tsk-frame-demo")) return;
        el.classList.add("tsk-carditem");
        el.insertAdjacentHTML("afterbegin", `<div class="tsk-card tsk-frame-demo tsk-fr-demo-${id}">${card("guard")}</div>`);
      });
    } catch (e) {}
    return r;
  };

  TS_EVENTS.on("map:shown", apply);
  TS_EVENTS.on("battle:start", apply);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply); else apply();

  /* achievements */
  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    const n = (p) => Object.keys(story().tab || {}).filter((k) => k.startsWith(p)).length;
    ACH.push(["look_backs", "The Loop", "A Deck for Every Table", "Put all eight card backs on your tab.", () => n("back:") >= 8, "🂠", () => [n("back:"), 8]]);
  }
})();
/* ── end ts-looks ── */
