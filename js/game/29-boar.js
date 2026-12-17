/* Tales of Tsaragor — js/game/29-boar.js
   The Horned Boar as a hub (2026-12-12). Part 29, loads after 28-iron.js.

   1. The noticeboard: the five patrons and how they remember you, and three rumours from
      the road. Follow one and that happening comes true on the next run (story.rumour,
      read by the happening draw in 25-happenings.js).
   2. The back room: lifetime Iron as a place behind the bar. Draghul offers one thing
      between runs, for more Iron (story.ironBoon, applied when the next run starts).
   3. Scenes between runs: a short moment when you come back after a run. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const hist = () => (Array.isArray(M?.history) ? M.history : []);
  const iron = () => (window.tsIron ? window.tsIron() : { total: 0, tier: 0 });
  const dev = () => document.body.classList.contains("ts-dev-active");
  const SPK = () => window.tsStorySpeakers || {};

  /* ════════ 1. The noticeboard ════════ */
  const PATRON_ART = (pid) => window.tsJobs?.[pid + "1"]?.art || "";
  const MEMORY = {
    stravos: { stravos: "You brought him the book. He lost it again.", wren: "You sold his book to Wren.", burned: "You burned his book, and your page with it." },
    wren: { delivered: "You delivered every wagon. He likes you.", opened: "You opened one of his wagons. He can't think why he distrusts you." },
    watch: { purse: "You took a bounty's purse. Ilsa has a bad feeling about you.", pell: "You brought her Wren's bookkeeper. She trusts you." },
    buyers: { freed: "You let their runaways go.", burned: "You burned their ledger.", bought: "You bought your own page.", sold: "You wrote someone else into the ledger." },
    reiner: { tolled: "You rang the last toll for him.", silent: "You left the bell silent." },
  };
  function patronLine(pid) {
    const m = window.tsPatronMemory ? window.tsPatronMemory(pid) : {};
    const bits = [];
    if (m.last && MEMORY[pid]?.[m.last]) bits.push(MEMORY[pid][m.last]);
    else if (m.lastFailed) bits.push("You let them down last time.");
    if (m.chains) bits.push(`Finished their work ${m.chains}×.`);
    if (!bits.length) bits.push(m.runs ? "You've worked for them, but never all the way through." : "Hasn't worked with you yet.");
    return bits.join(" ");
  }
  const BOARD_ART = "assets/ba4c27baf8ff.webp"; // the noticeboard by the door
  const RUMOURS = {
    brakkus: "Stravos swears he saw a man with axes for hands in the woods towards Riverside. Again.",
    anders: "There's a drunk at the ford who won't stop talking about a gate he should have kept shut.",
    crimson: "A plague cart was seen on the Riverside road, with someone in red tending the sick.",
    tigress: "Claw marks on the trees past the ford, higher than a man can reach.",
    helion: "Golden banners on the hills. Nobody saw who planted them.",
    shepherd: "A woman with a cart and a candle is offering pilgrims rest. She doesn't charge.",
    messenger: "A rider on a lame horse is waiting at the crossroads with a letter for someone.",
    gravedigger: "Somebody is digging graves by the river at night, and the names on them are wrong.",
  };
  function rumourOffer() {
    const st = story(), runs = hist().length;
    if (st.rumourOffer?.at === runs && st.rumourOffer.ids?.length) return st.rumourOffer.ids;
    const pool = Object.keys(RUMOURS).filter((id) => window.TS_HAPPENINGS?.[id] && (!window.TS_HAPPENINGS[id].ok || window.TS_HAPPENINGS[id].ok()));
    const seen = st.hapSeen || {};
    const weighted = pool.sort((a, b) => (seen[a] ?? -99) - (seen[b] ?? -99) + (Math.random() - 0.5) * 6);
    const ids = weighted.slice(0, 3);
    setStory((s) => { s.rumourOffer = { at: runs, ids }; });
    return ids;
  }
  window.tsBoarBoard = function () {
    const st = story(), chosen = st.rumour;
    const pats = Object.keys(window.tsPatrons || {});
    modal(
      `<div class="tsbb-board"><small>THE HORNED BOAR · BY THE DOOR</small><h2>The Noticeboard</h2><img class="tsbb-art" src="${esc(BOARD_ART)}" alt="">` +
        `<p class="tsbb-intro">Contracts, bills and old notices, nailed over each other. Every patron on the road has a corner of it.</p>` +
        `<h3>Patrons</h3><div class="tsbb-patrons">${pats.map((pid) => `<div class="tsbb-patron">${PATRON_ART(pid) ? `<span class="tsbb-face" style="background-image:url('${esc(PATRON_ART(pid))}')"></span>` : ""}<div><b>${esc(window.tsPatrons[pid].name)}</b><i>${esc(window.tsPatrons[pid].chain)}</i><p>${esc(patronLine(pid))}</p></div></div>`).join("")}</div>` +
        `<h3>Rumours from the road</h3><p class="tsbb-intro">Follow one, and you'll find it on your next run.</p><div class="tsbb-rumours">${rumourOffer().map((id) => `<button class="tsbb-rumour ${chosen === id ? "on" : ""}" onclick="tsBoarRumour('${id}')"><span>“${esc(RUMOURS[id])}”</span><i>${chosen === id ? "You're following this one" : "Follow this rumour"}</i></button>`).join("")}</div>` +
        `</div>`,
      true,
    );
  };
  window.tsBoarRumour = function (id) {
    if (!RUMOURS[id]) return;
    setStory((s) => { s.rumour = s.rumour === id ? null : id; });
    window.tsBoarBoard();
  };

  /* ════════ 2. The back room ════════ */
  // The same door, one painting per Iron tier: wood, iron bands, all iron, the arch.
  const DOOR_ART = ["assets/521e0972ef20.webp", "assets/032d49b2d00f.webp", "assets/0dd9da9579cf.webp", "assets/c07b824bfc4b.webp"];
  const doorArt = () => DOOR_ART[Math.max(0, Math.min(3, iron().tier || 0))];
  const BOONS = {
    purse: ["Iron in the purse", "Start your next run with 75 more gold."],
    skin: ["Iron skin", "Start your next run with 8 more maximum health."],
    edge: ["An iron edge", "One unit in your starting deck is tempered in iron."],
  };
  const unlockedBack = () => iron().total > 0 || !!story().metDraghul || (R?.tsPacts || 0) > 0;
  window.tsBoarBack = function () {
    const st = story(), I = iron(), runs = hist().length;
    const took = st.ironOfferAt === runs;
    const tierLine = ["The door behind the bar is plain wood, with an iron ring for a handle. It's warm to the touch.",
      "The door behind the bar has iron bands across it now. You don't remember them being there.",
      "The door behind the bar is all iron, and it rings faintly when you walk past, like something on the other side is tapping it.",
      "There is no door behind the bar any more. There's an iron arch, and a red glow, and a chair waiting for you."][I.tier];
    const reiner = ["The Keeper polishes the same glass, as always.", "The Keeper coughs when you pass, a dry metal sound.", "The Keeper's hands shake around the glass he's polishing. He doesn't look at the door.", "The Keeper leans on the bar to stay upright. His eyes are the colour of old bronze."][I.tier];
    modal(
      `<div class="tsbb-back"><small>THE HORNED BOAR · BEHIND THE BAR</small><h2>The Back Room</h2><img class="tsbb-art tsbb-door" src="${esc(doorArt())}" alt="">` +
        `<p>${esc(tierLine)}</p><p class="tsbb-iron">✠ Lifetime Iron ${I.total} · ${esc(I.name)}${I.next ? ` · ${esc(["Iron-touched", "Iron-sworn", "Draghul's own"][I.tier])} at ${I.next}` : ""}</p><p><i>${esc(reiner)}</i></p>` +
        (took
          ? `<p class="tsbb-took">Draghul has already given you something for the next road: <b>${esc(BOONS[st.ironBoon]?.[0] || "his attention")}</b>. "Go on, then. Spend it."</p>`
          : `<p>The iron speaks in a voice you almost know. "Between roads, captain. A small thing, for the next one. Iron always pays back."</p><div class="actions">${Object.entries(BOONS).map(([k, b]) => `<button onclick="tsBoarBoon('${k}')">${esc(b[0])} · ${esc(b[1])} Lifetime Iron +2</button>`).join("")}<button onclick="closeModal()">Not tonight</button></div>`) +
        `</div>`,
      true,
    );
  };
  window.tsBoarBoon = function (k) {
    if (!BOONS[k] || story().ironOfferAt === hist().length) return;
    const runs = hist().length;
    setStory((s) => { s.ironBoon = k; s.ironOfferAt = runs; s.iron = { ...(s.iron || {}), total: (s.iron?.total || 0) + 2 }; });
    window.tsBoarBack();
    window.toast?.(`${BOONS[k][0]} · lifetime Iron +2`);
  };
  TS_EVENTS.on("run:start", () => {
    const k = story().ironBoon;
    if (!R || !k || R.tsPrologue || dev()) return;
    setStory((s) => { s.ironBoon = null; });
    if (k === "purse") R.gold += 75;
    if (k === "skin") { R.max += 8; R.hp += 8; }
    if (k === "edge") {
      const i = R.deck.findIndex((id) => C[id]?.type === "unit" && id === baseCardId(id) && !C[id].token);
      if (i >= 0 && window.tsTemperCard) R.deck[i] = window.tsTemperCard(R.deck[i]) || R.deck[i];
    }
    R.journal.push(`Draghul's gift from the back room: ${BOONS[k][0]}.`);
  });

  /* ════════ 3. Scenes between runs ════════ */
  function scenes() {
    const h = hist()[0], st = story(), I = iron();
    const cap = h && window.tsCaptainName ? window.tsCaptainName(h.company, h.captain) : null;
    const killer = st.messenger?.lastDeath?.name;
    const out = [];
    if (cap) out.push(["bard", [
      ["narrator", `A bard by the fire is singing about ${cap}${h.win ? " and the road home" : killer ? ` and ${killer}` : " and the Riverside road"}. He gets the ending wrong. Everyone cheers anyway. He passes his hat. It comes back with two bronze and a button.`],
      ["reiner", h.win ? "That's not how it went. I'd know." : "Ha! He makes it sound brave. It wasn't brave. It was quick."],
    ]]);
    out.push(["chair", [
      ["keeper", "That'll be three silver for the chair."],
      ["narrator", "You ask me what chair."],
      ["keeper", "The one you broke. Last week. Or next week. Stopped keeping track of which. Three silver either way."],
    ]]);
    out.push(["debt", [
      ["narrator", "A man in a cobbler's apron is waiting at the door. Your company owes him for forty pairs of boots, he says. You've never seen him in your life. He smells of glue and certainty."],
      ["reiner", "They all say that, boy. Pay him in ale. It's what I do."],
    ]]);
    if (hist().length >= 2) out.push(["stravos", [
      ["stravos", "There you are! I have been telling everyone. The road is worse than ever. Worse than last time. I can feel it in my knees, and my knees, I dare say, are never wrong."],
      ["keeper", "He says that every time you walk in."],
      ["stravos", "And every time I'm right!"],
    ]]);
    if (I.tier >= 1) out.push(["dog", [
      ["narrator", "My old dog gets up from the hearth when you come in. Looks at you a long while. Goes to lie down somewhere else."],
      ["keeper", "Don't take it personally. He does that with the smith, too. And the smith smells better."],
    ]]);
    if (st.rumour) out.push(["rumour", [
      ["narrator", "Two carters at the next table are talking in low voices. You catch half of it."],
      ["narrator", "“…" + (RUMOURS[st.rumour] || "something on the road").toLowerCase() + "”"],
    ]]);
    if (st.anders?.fate) out.push(["anders", [
      ["narrator", "Anders is arguing with me about a door. Any door. He wants the Boar's back door barred at night."],
      ["keeper", "It's barred every night. You check it every night. Twice."],
    ]]);
    if (st.patrons?.wren?.last === "opened") out.push(["wren", [
      ["narrator", "A thin man in a dark coat sits alone in the corner with a small book. Writing. He looks up when you come in. Writes something else."],
    ]]);
    return out;
  }
  function betweenRuns() {
    const runs = hist().length, st = story();
    if (!runs || st.boarSceneAt === runs || dev()) return;
    setStory((s) => { s.boarSceneAt = runs; });
    if (Math.random() < 0.35 && !window.__tsBoarSceneForce) return;
    const recent = st.boarScenes || [];
    const pool = scenes();
    const fresh = pool.filter(([k]) => !recent.includes(k));
    const pick = window.__tsBoarSceneForce ? pool.find(([k]) => k === window.__tsBoarSceneForce) : rnd(fresh.length ? fresh : pool);
    if (!pick) return;
    setStory((s) => { s.boarScenes = [pick[0], ...(s.boarScenes || [])].slice(0, 4); });
    (window.tsWhenDialogueIdle || ((f) => setTimeout(f, 1500)))(() => { if (screen === "boar") say(pick[1]); });
  }

  /* ── the hub: two more cards in the left column ── */
  const priorBoar = window.tsBoar;
  window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    try {
      const col = document.querySelector("#app .tsb-boar .tsb-col");
      if (col && !col.querySelector(".tsb-board")) {
        const rum = story().rumour;
        col.insertAdjacentHTML("beforeend",
          `<article class="tsb-card tsb-board"><img class="tsbb-thumb" src="${esc(BOARD_ART)}" alt=""><small>BY THE DOOR</small><h3>The Noticeboard</h3><p>${rum ? `You're following a rumour: “${esc(RUMOURS[rum] || "")}”` : "Patrons and their memories, and rumours from the road."}</p><button onclick="tsBoarBoard()">Read the board →</button></article>` +
          (unlockedBack() ? `<article class="tsb-card tsb-back"><img class="tsbb-thumb" src="${esc(doorArt())}" alt=""><small>BEHIND THE BAR</small><h3>The Back Room</h3><p>✠ Lifetime Iron ${iron().total} · ${esc(iron().name)}</p><button onclick="tsBoarBack()">Go through the door →</button></article>` : ""));
      }
    } catch (e) { console.error("Boar hub:", e); }
    betweenRuns();
    return r;
  };
})();
/* ── end ts-boar-hub ── */
