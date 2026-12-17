/* Tales of Tsaragor — js/game/31-trophies.js
   The trophy wall (2026-12-12). Part 31, loads after 30-keeper.js.

   Sixteen trophies, each earned by an achievement: the first win, the bosses, the strange
   roads. Buy "A wall for your trophies" on the Keeper's tab, and every trophy you've earned
   can be hung on the Boar's wall (story.trophies[id] = when). The first time you hang one,
   the Keeper pays a tale for the story behind it. Hung trophies show on a card at the Boar;
   click one and the Keeper says something about it. Cosmetic: no stat boosts. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const rec = () => (window.tsRecords ? window.tsRecords() : { ach: {} });
  const owned = (id) => !!window.tsTabOwned?.(id);

  // [id, achievement, name, the Keeper's line, art]
  const TROPHIES = [
    ["contract", "victory", "The First Contract", "Framed it myself. First one you finished. Most of them never come back to have it framed.", ""],
    ["banners", "champion", "Five Banners", "Five runs. Five banners. The roof still holds. Barely.", ""],
    ["gatekey", "boss_castellan", "The Castellan's Gate-Key", "Opens a gate that isn't there any more. I keep it oiled anyway.", ""],
    ["fang", "boss_matriarch", "The Black-Maw's Fang", "The dog won't go near that wall. Smart dog.", ""],
    ["censer", "boss_abbess", "The Abbess's Censer", "Still smokes, some nights. I haven't lit it. Nobody has.", ""],
    ["clapper", "boss_saint", "A Clapper from Beneath the Bells", "I sat and looked at it for an hour. Didn't sell a single story that night.", ""],
    ["helms", "allbosses", "Nine Broken Helms", "Nine of them. You'd think the road would run out of masters. It doesn't. Neither do I, of nails.", ""],
    ["skull", "allmonsters", "The Bog Wyrm's Skull", "The carpenter charged me double to hang it. Said it watched him.", ""],
    ["axe", "hap_skrall", "Skrall's Axe-Hand", "Brakkus came in, saw it, and sat with his back to it all night.", ""],
    ["claw", "hap_tigress", "Tigress's Claw", "She saw it on the wall and laughed. Then she sharpened the other ones.", ""],
    ["mask", "hap_crimson", "The Crimson Mask", "Don't breathe near it. I'm only half joking.", ""],
    ["gold", "hap_helion", "A Scrap of Golden Banner", "Still shines. Gold doesn't tarnish. Neither does what he did.", ""],
    ["seal", "hap_shepherd", "The Shepherd's Broken Seal", "The pilgrims touch it on the way past. For luck, they say. I think it's to check it's still broken.", ""],
    ["satchel", "hap_letter", "The Messenger's Empty Satchel", "Empty. He asked me to keep it that way.", ""],
    ["spade", "hap_buried", "The Gravedigger's Spade", "He left it by the door. I didn't have the heart to move it, so I hung it up.", ""],
    ["pages", "expose", "The Missing Pages", "Every name in Faraday, signed and sealed. I keep them where the council can see them when they drink here. They don't drink here any more.", ""],
  ];
  const T = Object.fromEntries(TROPHIES.map(([id, ach, name, line, art]) => [id, { id, ach, name, line, art }]));
  const ART = {
    contract: "assets/5d1aad3d89d0.webp", banners: "assets/4680f1015ee7.webp", gatekey: "assets/f9221db36ade.webp", fang: "assets/8fb1e99cb4f2.webp",
    censer: "assets/1a9417fc32b4.webp", clapper: "assets/00b47207f1d9.webp", helms: "assets/d6b2736f22fe.webp", skull: "assets/fc7913bcb8fa.webp",
    axe: "assets/aab3db37b28c.webp", claw: "assets/5f15b23d0211.webp", mask: "assets/e182d55567b1.webp", gold: "assets/8c45fb43a516.webp",
    seal: "assets/30595ca6e6f6.webp", satchel: "assets/9f277430dc80.webp", spade: "assets/f24766a64a6f.webp", pages: "assets/d119ecbf635a.webp",
  };
  const artOf = (t) => ART[t.id] || t.art;
  const achOf = (id) => (window.tsAchievements || []).find((a) => a[0] === id);
  const earned = (t) => !!rec().ach?.[t.ach];
  const hung = (t) => !!story().trophies?.[t.id];
  window.tsTrophies = T;

  /* the Keeper's tab: a wall to hang them on */
  (window.tsKeeperItems ??= []).push({
    id: "wall", shelf: "Upstairs", cost: 3, name: "A wall for your trophies",
    text: "I clear the wall by the hearth. Every trophy you earn can hang there, and I pay a tale for the story behind each one.",
  });

  window.tsTrophyHang = function (id) {
    const t = T[id];
    if (!t || !owned("wall") || !earned(t) || hung(t)) return;
    setStory((s) => {
      s.trophies = { ...(s.trophies || {}), [id]: Date.now() };
      const tl = s.tales || { have: 0, total: 0 };
      s.tales = { ...tl, have: (tl.have || 0) + 1, total: (tl.total || 0) + 1 };
    });
    window.toast?.(`${t.name} · hung on the wall · +1 tale`);
    window.tsCheckAchievements?.();
    window.tsTrophyWall();
    say([["keeper", t.line]]);
  };
  window.tsTrophyTalk = function (id) {
    const t = T[id];
    if (t && hung(t)) say([["keeper", t.line]]);
  };

  /* the wall itself */
  window.tsTrophyWall = function () {
    const list = TROPHIES.map(([id]) => T[id]);
    const n = list.filter(hung).length, ready = list.filter((t) => earned(t) && !hung(t)).length;
    const tile = (t) => {
      const a = achOf(t.ach);
      if (hung(t)) return `<button class="tst-tile hung" onclick="tsTrophyTalk('${t.id}')" title="${esc(t.name)}"><img src="${esc(artOf(t))}" alt=""><b>${esc(t.name)}</b><i>${esc(a?.[2] || "")}</i></button>`;
      if (earned(t)) return `<div class="tst-tile ready"><img src="${esc(artOf(t))}" alt=""><b>${esc(t.name)}</b>${owned("wall") ? `<button onclick="tsTrophyHang('${t.id}')">Hang it · +1 tale</button>` : `<i>Needs a wall</i>`}</div>`;
      return `<div class="tst-tile locked"><span class="tst-q">?</span><b>An empty hook</b><i>${esc(a ? `${a[2]}: ${a[3]}` : "")}</i></div>`;
    };
    modal(
      `<div class="tst-wall"><small>THE HORNED BOAR · BY THE HEARTH</small><h2>The Trophy Wall</h2>` +
        `<p class="tst-intro">${owned("wall") ? `"Every one of these is a story. Every story is paid for." ${n} of ${list.length} hung${ready ? `, ${ready} waiting to go up` : ""}.` : `The wall by the hearth is full of my old junk. Put "A wall for your trophies" on your tab and he'll clear it for you.`}</p>` +
        `<div class="tst-grid">${list.map(tile).join("")}</div></div>`,
      true,
    );
  };

  /* the card at the Boar */
  const priorBoar = window.tsBoar;
  window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    try {
      const col = document.querySelector("#app .tsb-boar .tsb-col");
      // the wall shows at the Boar only once it's bought on the Keeper's tab
      if (col && owned("wall") && !col.querySelector(".tsb-trophies")) {
        const list = TROPHIES.map(([id]) => T[id]);
        const up = list.filter(hung), ready = list.filter((t) => earned(t) && !hung(t)).length;
        const html =
          `<article class="tsb-card tsb-trophies"><small>BY THE HEARTH</small><h3>The Trophy Wall</h3>` +
          (up.length ? `<div class="tst-row">${up.map((t) => `<button class="tst-mini" onclick="tsTrophyTalk('${t.id}')" title="${esc(t.name)}"><img src="${esc(artOf(t))}" alt=""></button>`).join("")}</div>` : "") +
          `<p>${owned("wall") ? `${up.length} of ${list.length} trophies hung.${ready ? ` ${ready} waiting to go up.` : ""}` : "My old junk covers the wall by the hearth. Antlers. A boot. Don't ask about the boot."}</p><button onclick="tsTrophyWall()">Look at the wall →</button></article>`;
        const after = col.querySelector(".tsb-tab") || col.querySelector(".tsb-board");
        if (after) after.insertAdjacentHTML("afterend", html); else col.insertAdjacentHTML("beforeend", html);
      }
    } catch (e) { console.error("Trophy wall:", e); }
    return r;
  };

  /* achievements */
  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    const hungN = () => Object.keys(story().trophies || {}).length;
    ACH.push(
      ["wall_first", "The Loop", "Something to Show for It", "Hang a trophy on the Horned Boar's wall.", () => hungN() > 0, "🏆"],
      ["wall_full", "The Loop", "No Room Left", "Hang all sixteen trophies.", () => hungN() >= 16, "🏆", () => [Math.min(hungN(), 16), 16]],
    );
  }
})();
/* ── end ts-trophies ── */
