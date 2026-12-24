/* Tales of Tsaragor — js/game/20-ring-the-bells.js
   Chapter 8 and the true ending: Ring the Bells.
   Part 20 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. */

/* ── ts-ring-the-bells ──
   At the final choice a third way appears once chapter 8 has been told at the Horned Boar
   (Isel and Sereth reconciled, Veska's Bell path) and Sef leads the run or has finished
   her thread. Ringing the bells starts one last fight: the Saint, woken, against your
   company and up to three of the captains you lost, back as ghosts. Win, and your company
   rings the bells for the rest of their lives (ending "bells"). Lose, and the bells fall
   silent (a defeat). What it needs is window.tsBells() in 16-story.js. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const say = (lines, then) => window.tsStorySay(lines, then);
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const capArt = (co, k) => PORTRAIT_ART["cap_" + CAPTAIN_KEYS[co][k]];
  const SAINT_HP = 72;
  const ART = { woken: "assets/f7edf7fd04f3.webp", bells: "assets/6f6d363b2602.webp", helion: "assets/ae674cbc57ab.webp" };
  const SAINT_CARD = CARD_ART.ts_saint_unit;

  // Sef speaks in the scenes even when she isn't leading the run.
  SPK.sef = { name: "Sef", img: capArt(3, 2) };

  /* ── the unsilenced: one ghost card for each captain ── */
  const ghostId = (co, k) => `ts_ghost_${co}_${k}`;
  CO.forEach((c, co) =>
    c.caps.forEach((_, k) => {
      const id = ghostId(co, k);
      troop(id, `${window.tsCaptainName(co, k)}, Unsilenced`, 1, 3, 4, "rites", "commander", {
        tsRise: "once", tsGhost: true, eventOnly: true, rarity: "legendary", rare: true, uncommon: false,
        text: "Rise. A captain you lost, called back out of the black water by the bells.",
      });
      CARD_ART[id] = capArt(co, k);
      CARD_LORE[id] = "They took up their old place in the line as if they had never left it.";
    }),
  );
  // the last three captains you lost (each captain once), newest first
  function ghosts() {
    const seen = new Set(), out = [];
    for (const f of window.tsFallenCompanies?.() || []) {
      const key = f.company + ":" + f.captain;
      if (seen.has(key) || (R && f.company === R.company && f.captain === R.captain)) continue;
      seen.add(key);
      out.push(f);
      if (out.length === 3) break;
    }
    return out;
  }

  /* ── who can ring ── */
  const sefHere = () => !!R && R.company === 3 && R.captain === 2;
  function canRing() {
    const b = window.tsBells?.();
    return !!b && !!TS_STORE.get("story").seen?.[8] && b.ready && (b.sef || sefHere());
  }

  /* ── the final choice ── */
  TS_EVENTS.on("final:choice", () => {
    if (!R || R.tsBellsWon) return;
    const box = document.querySelector("#app .journey-stop .actions");
    if (!box || box.querySelector(".tsb-bells, .tsb-bells-hint")) return;
    if (canRing()) {
      box.insertAdjacentHTML("afterbegin", `<button class="primary tsb-bells" onclick="tsRingTheBells()">Ring the bells. Wake the dead, and never stop ringing.</button>`);
      if (!R.tsBellsTold) {
        R.tsBellsTold = true;
        // after the boss's last words, chapter 6 and Helion (all queued)
        setTimeout(() => say([["narrator", "Under the old ringing-house, a fathom down, Veska's bells are waiting where she said they would be."], [sefHere() ? "captain" : "sef", "They're asking for it, captain, all of them, down in the water. Ring them."]]), 500);
      }
    } else if (TS_STORE.get("story").seen?.[8]) {
      box.insertAdjacentHTML("beforeend", `<p class="tsb-bells-hint"><i>Veska knows where the bells lie, and Isel knows the hymn. But nobody here can hear which rope the dead want pulled first. Sef could.</i></p>`);
    }
  });

  window.tsRingTheBells = function () {
    if (!R || !canRing() || R.tsBells) return;
    R.tsBells = true;
    const dead = ghosts();
    const scene = [
      ["narrator", "Veska leads the company down under the old ringing-house, and the bells lie where she said they would, green with age, cold and wet. The great bell is among them. You can still see the Bell-Eater's teeth marks in the bronze."],
      [sefHere() ? "captain" : "sef", "Pull. No, not that one, that one! They're telling me the order."],
      ["narrator", "Somebody starts the old hymn, the one that names the dead. The company joins in, badly, and all at once."],
      ...(window.tsEliteRingLines?.() || []),
      ["narrator", "The first bell speaks, and under the abbey the black water begins to boil with voices."],
      ...(dead.length
        ? [["narrator", `The ones you lost come out of the water: ${dead.map((f) => f.name).join(", ")}. Nobody has to tell them where to stand. They remember their places in the line.`]]
        : [["narrator", "The silenced come out of the water, more of them than anyone could count, and stand with your company."]]),
    ];
    say(scene, () => {
      R.hp = R.max;
      R.journal.push("Rang the abbey's bells. The dead answered, and the Saint rose to stop them.");
      R.active = { type: "boss", tsBossId: "saint", tsBells: true };
      save();
      beginBattle();
    });
  };

  // The Saint knows exactly what the bells mean.
  window.tsBellsBefore = () => [
    ["boss", "No. No. Quiet. Be QUIET."],
    ["boss", "Do you hear what you've done? They're all talking at once! Do you know how long it took me to make them still?"],
    ["narrator", "The Saint rises out of the black water, awake. The dead stand with you."],
  ];

  /* ── the fight: the Saint woken, the dead at your side ── */
  TS_EVENTS.on("battle:start", ({ kind }) => {
    if (kind !== "boss" || !B || !R?.tsBells || B.tsBellsSet) return;
    B.tsBellsSet = true;
    B.name = "The Saint, Woken";
    B.encounter.name = B.name;
    B.enemy = B.enemyMax = SAINT_HP;
    const free = [0, 1, 2, 3, 4, 5].filter((s) => !B.allies.some((u) => u.slot === s));
    for (const f of ghosts()) {
      const slot = free.shift();
      if (slot === undefined) break;
      const u = unit(ghostId(f.company, f.captain));
      u.slot = slot;
      u.ready = true;
      B.allies.push(u);
      addLog(`${C[u.id].name.toUpperCase()} RISES FROM THE BLACK WATER.`);
    }
    renderBattle();
  });

  // The woken Saint has her own portrait: on the commander, on her unit card, in her lines.
  TS_RENDER.battle.step("bells-saint-woken", {
    around(next) {
      CARD_ART.ts_saint_unit = B && R?.tsBells ? ART.woken : SAINT_CARD; // her unit card, drawn below
      const r = next();
      const img = B && R?.tsBells && document.querySelector("#app .enemy-leader-portrait img");
      if (img && !img.src.endsWith(ART.woken)) { img.src = ART.woken; img.alt = "The Saint, Woken"; }
      return r;
    },
  });

  // Winning ends the run with the true ending instead of the usual final choice.
  TS_EVENTS.on("battle:ending", ({ kind }) => {
    if (kind === "boss" && R?.tsBells) R.tsBellsWon = true;
  });
  const priorFinal = window.finalChoice;
  window.finalChoice = finalChoice = function () {
    if (R?.tsBellsWon && !R.over) return finishRun(true, "bells");
    return priorFinal.apply(this, arguments);
  };
  // no signature card to claim after the bells
  const priorReward = window.tsBossFinalReward;
  window.tsBossFinalReward = function () {
    if (R?.tsBellsWon) return;
    return priorReward?.apply(this, arguments);
  };

  /* ── how it ends ── */
  // the two dark-fantasy endings get their own painting behind the page
  TS_EVENTS.on("run:end", ({ win, ending }) => {
    CARD_ART.ts_saint_unit = SAINT_CARD;
    const art = win && (ending === "bells" ? ART.bells : ending === "helion" ? ART.helion : null);
    const sec = document.querySelector("#app .journey-stop");
    // an absolute url: a relative one inside a CSS variable would resolve against the stylesheet's folder
    if (art && sec) { sec.classList.add("tse-ending-art", "tse-ending-" + ending); sec.style.setProperty("--tse-art", `url("${new URL(art, location.href).href}")`); }
  });
  TS_EVENTS.on("run:end", ({ win, ending }) => {
    if (!R?.tsBells) return;
    const h = document.querySelector("#app .journey-stop h1");
    const p = document.querySelector("#app .journey-stop article > p");
    const ep = document.querySelector("#app .tsb-epitaph");
    const dead = ghosts().map((f) => f.name);
    if (win && ending === "bells") {
      if (h) h.textContent = "Ring the Bells.";
      if (p)
        p.textContent =
          "The bells ring, and the silence breaks. Every voice Ca'lestra took cries out at once in the black water" +
          (dead.length ? `, ${dead.join(" and ")} among them,` : ",") +
          " and then they go quiet again, in the ordinary way, the way the dead are meant to. The goddess loses her hold on Faraday, and the plague turns towards the cleanest town on the road. It gets as far as the abbey gates. There it hears the bells, and it stops. So your company stays. They ring in shifts, day and night, and they'll do it for the rest of their lives. Faraday lives, and nobody there will ever know why. At the Horned Boar, Reiner gets off his stool for the first time anyone can remember and goes to stand at the north window.";
      if (ep) ep.textContent = "\"It's the best story I ever sold. A shame none of them will ever hear me tell it.\" — the keeper";
      TS_STORE.update("story", (s) => { s.found.bells = (s.found.bells || 0) + 1; });
    } else if (!win) {
      if (h) h.textContent = "The Bells Fall Silent.";
      if (p) p.textContent = "The Saint drags the ropes back down into the black water, and the voices go with them. One by one the bells stop. Your company joins the choir it came to free, and the abbey is quiet again, the way the goddess likes it.";
      if (ep) ep.textContent = "\"They rang. For a little while, they rang.\" — the keeper";
    }
  });
})();
/* ── end ts-ring-the-bells ── */
