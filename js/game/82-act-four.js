/* Tales of Tsaragor — js/game/82-act-four.js
   Act IV belongs to the freed (2026-12-18). Part 82, loads after 81-freedom.js.

   The Bell Road (Act IV, built in 69-tolls) no longer opens at Toll 7. It opens once you've freed
   your first elite: after the Abbey you may climb it, or ring the bells as before.
   Helion waits under the bells, and he can't be beaten alone:
     - while any elite is still in the loop, Draghul steps in when Helion is nearly done. Helion can't
       fall after that, and the run ends under the bells. The Keeper says: count the empty chairs.
     - once every elite is free, they come back through the door for the last fight. Helion can't buy
       anyone, and each turn two of them strike him. Beating him breaks the loop (story.loopBroken). */
(function () {
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const nameOf = (card) => String(C[card]?.name || card).split(",")[0];
  const freedList = () => Object.keys(window.tsFreed?.() || {}).filter((c) => window.tsKeepsakes?.[c]);
  const allFree = () => window.__tsAllFree || freedList().length >= Object.keys(window.tsKeepsakes || {}).length;
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.draghul ||= { name: "Draghul", sub: "who buys what Helion can't", mark: "⛧", tone: "#5a1a14" };
  /* a full-screen picture behind a scene's dialogue, gone when the dialogue closes */
  const ART = { draghul: "assets/bb4851f52d31.webp", door: "assets/5da3740ef3e7.webp" }; // ChatGPT, 2026-12-18
  function backdrop(key) {
    const src = ART[key];
    if (!src) return;
    document.querySelector(".tsa4-scene")?.remove();
    const el = document.createElement("div");
    el.className = "tsa4-scene";
    el.style.backgroundImage = `url("${new URL(src, location.href).href}")`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
  }
  TS_EVENTS.on("dialogue:closed", () => { const el = document.querySelector(".tsa4-scene"); if (el) { el.classList.remove("on"); setTimeout(() => el.remove(), 700); } });
  window.tsAct4Art = ART;

  /* ── the Bell Road, as 69 builds it ── */
  function bellRoad() {
    const id = (r, l) => "3-" + r + "-" + l;
    const node = (r, l, type, more = {}) => ({ id: id(r, l), row: r, lane: l, type, done: false, from: r === 0 ? [] : [l - 1, l, l + 1].filter((x) => x >= 0 && x <= 2), road: ["safe", "hard", "wild"][l], roadName: "The Bell Road", trait: "", stretch: 1, mod: null, fog: false, ...more });
    return [
      [node(0, 0, "battle", { tsGold: "road" }), node(0, 1, "battle"), node(0, 2, "battle", { tsGold: "road" })],
      [node(1, 0, "camp"), node(1, 1, "elite"), node(1, 2, "shop")],
      [node(2, 0, "battle"), node(2, 1, "battle", { tsGold: "road" }), node(2, 2, "elite")],
      [node(3, 0, "camp"), node(3, 1, "camp"), node(3, 2, "camp")],
      [{ id: id(4, 0), row: 4, lane: 0, type: "battle", done: false, from: [0, 1, 2], monster: "ts_helion_final", tsHelionFinal: true, mod: null, fog: false, encounter: null }],
    ];
  }
  function climb() {
    closeModal();
    R.tsAct4 = true;
    R.finalPending = false;
    R.row = -1;
    R.lane = 1;
    R.active = null;
    R.route = bellRoad();
    R.hp = Math.min(R.max, R.hp + 10);
    R.journal?.push("The Abbey falls quiet. The bells are still up there. So is Helion. Act IV: the Bell Road.");
    save();
    const n = freedList().length, all = Object.keys(window.tsKeepsakes || {}).length;
    say([
      ["narrator", "The Abbey is quiet. Then, far up the mountain, a bell strikes. Once. Nobody rang it."],
      ["keeper", "*my voice, from nowhere, far from my bar* That's the last one, captain. The Bell Road. He's waiting at the top. He always was."],
      allFree() ? ["keeper", "Every chair at my bar is empty. Every cup is clean. Go on. You won't be alone up there."]
        : ["keeper", `${n} of ${all} chairs empty. It's not enough. It's never been enough. Go anyway, if you have to. Just count the chairs.`],
    ], () => map());
  }
  window.tsClimbBellRoad = climb;
  window.tsRingNow = function () {
    closeModal();
    R.tsAct4Done = true;
    save();
    finalChoice();
  };

  const priorFinal = window.finalChoice;
  window.finalChoice = finalChoice = function () {
    if (R && !R.over && R.act === 2 && !R.tsAct4 && !R.tsAct4Done) {
      // Act IV is the freed elites' now, not the Last Toll's
      if (!freedList().length || (window.__autoKeep && !window.__climb)) { R.tsAct4Done = true; return priorFinal.apply(this, arguments); }
      return modal(`<div class="tsa4"><small>THE ABBEY IS QUIET</small><h2>A bell strikes, far up the mountain.</h2>` +
        `<p>Nobody rang it. The Bell Road climbs into the dark. Helion is waiting at the top.</p>` +
        `<p class="tsa4-count">${allFree() ? "Every elite is free. They're waiting for you too." : `${freedList().length} of ${Object.keys(window.tsKeepsakes || {}).length} elites are free. Helion has never been beaten alone.`}</p>` +
        `<div class="tsfr-btns"><button onclick="tsClimbBellRoad()">Climb the Bell Road</button><button class="ghost" onclick="tsRingNow()">Ring the bells now</button></div></div>`, false);
    }
    if (R?.tsLoopBroken && !R.tsLoopTold) {
      R.tsLoopTold = true;
      return say([
        ["narrator", "The bells ring. Nobody touches them. They ring anyway, all of them, down the whole mountain."],
        ["keeper", "*far below, at my bar, a cup cracks on the shelf. Then another. Then every one.*"],
        ["keeper", "There. That's the sound of a door that doesn't close again. Go on, captain. You're late for something. For the first time in a very long time."],
      ], () => priorFinal.apply(this, arguments));
    }
    return priorFinal.apply(this, arguments);
  };

  /* ── under the bells ── */
  const H = window.tsMonsters?.ts_helion_final;
  if (H) {
    const priorPre = H.pre;
    H.pre = function (m) {
      if (allFree()) {
        // nobody gets bought: the freed stand in front of every one of yours
        const s = (B.tsHel ??= {});
        if (!s.unbeaten && m.hp < m.max / 2) {
          s.unbeaten = true;
          m.hp = Math.min(m.max, m.hp + 15);
          addLog("Unbeaten: Helion pays for time. Nobody takes his coin.");
          say([["helion", "Not yet. I've paid for more than this. …Why won't they take it?"]]);
        }
        return;
      }
      if (B.tsDraghul) { m.hp = m.max; return; }
      return priorPre.apply(this, arguments);
    };
    const priorDanger = H.danger;
    H.danger = () => (allFree() ? "The freed stand with you: he can't buy anyone" : B?.tsDraghul ? "Draghul's pact: he cannot fall" : priorDanger());
  }
  const helion = () => (B?.tsMonster?.id === "ts_helion_final" ? B.foes.find((f) => (f.id || f.cardId) === "ts_helion_final") : null);

  TS_EVENTS.on("battle:start", () => {
    if (B?.tsMonster?.id !== "ts_helion_final" || window.__autoKeep) return;
    if (allFree()) {
      const who = shuffle(freedList()).slice(0, 4).map(nameOf);
      setTimeout(() => { backdrop("door"); say([
        ["helion", "Alone again, captain? You're always alone. I've made sure of it."],
        ["narrator", "Behind you, the belltower door opens. It hasn't opened in a very long time."],
        ["narrator", `${who.join(", ")}… and the rest of them. Every one you let go. They don't look like ghosts. They look like they've had a good night's sleep.`],
        ["helion", "No. No, you're spent. I spent you. I have the receipts."],
      ]); }, 500);
    }
  });
  // with every elite free: two of them strike Helion at the start of each of your turns
  TS_EVENTS.on("turn:start", () => {
    if (!allFree() || !freedList().length) return;
    const h = helion();
    if (!h || h.hp <= 0) return;
    const two = shuffle(freedList()).slice(0, 2);
    for (const c of two) {
      h.hp = Math.max(1, h.hp - 4);
      addLog(`${nameOf(c)} strikes Helion for 4.`);
    }
    try { renderBattle(); } catch (e) {}
  });
  // while anyone is still in the loop: Draghul pays for Helion
  TS_EVENTS.on("battle:rendered", () => {
    if (allFree() || B?.tsDraghul) return;
    const h = helion();
    if (!h || h.hp <= 0 || h.hp > h.max * 0.25) return;
    B.tsDraghul = true;
    h.hp = h.max;
    h.atk = (h.atk || 7) + 6;
    addLog("Draghul pays for Helion. He cannot fall.");
    setStory((s) => { s.draghulSaved = (s.draghulSaved || 0) + 1; });
    backdrop("draghul");
    say([
      ["narrator", "Helion staggers. For one breath, the bells lean toward you."],
      ["draghul", "*the stones under the tower crack, and something old talks through them* Not this one. I've paid for this one. Many times over."],
      ["helion", "Took your time, old friend. Put it on my account."],
      ["narrator", "Helion's wounds close. He smiles. You've seen that smile before. Every time."],
    ]);
  });
  // the defeat under the bells: the Keeper has a word
  TS_EVENTS.on("run:end", () => {
    if (!R?.tsAct4 || R.tsAct4Done || R.tsLoopBroken || window.__autoKeep) return;
    setStory((s) => { s.bellLosses = (s.bellLosses || 0) + 1; });
  });
  TS_EVENTS.on("boar:open", () => {
    const s = story();
    if (!s.bellLosses || s.bellLossTold === s.bellLosses || window.__autoKeep) return;
    setStory((x) => { x.bellLossTold = x.bellLosses; });
    const n = freedList().length, all = Object.keys(window.tsKeepsakes || {}).length;
    setTimeout(() => say([
      ["keeper", "You went up the Bell Road. I heard it. Everyone down here heard it."],
      ["keeper", `Draghul pays for him, captain. Every time. You can't outbid a thing like that alone. ${n} chairs empty. ${all - n} still full.`],
      ["reiner", "*raises his glass to the full ones* To the ones still drinking. Poor sods."],
    ]), 1200);
  });
  // the win that breaks the loop
  // audit 2026-12-19: battle:won fires after victory() has cleared B, so read the fight from the event
  TS_EVENTS.on("battle:won", (p = {}) => {
    if ((p.monster || B?.tsMonster?.id || R?.active?.monster) !== "ts_helion_final" || !allFree()) return;
    R.tsLoopBroken = true;
    setStory((s) => { s.loopBroken = s.loopBroken || Date.now(); });
    R.journal?.push("Helion fell under the bells, and nobody paid for him. The loop is broken.");
    window.tsCheckAchievements?.();
  });

  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) ACH.push(
    ["bell_road", "Story", "The Bell Road", "Climb the Bell Road after the Abbey.", () => !!story().bellLosses || !!story().loopBroken, "🔔"],
    ["loop_broken", "Story", "The Loop Breaks", "Beat Helion under the bells, with every elite you freed standing behind you.", () => !!story().loopBroken, "🔔"],
  );
})();
/* ── end ts-act-four ── */
