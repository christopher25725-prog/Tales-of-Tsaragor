/* Tales of Tsaragor — js/game/27-contracts.js
   Patron contracts (2026-12-12 rework). Part 27, loads after 26-happenings-codex.js.

   The contract board (05-dev-contracts.js) still offers one of three commissions at the start
   of every act. The old counter contracts are no longer offered: the board now draws from
   patron chains registered here, plus the monster hunts.

   A patron runs a chain of three stages. If you finished a patron's stage this run, the
   board always offers their next stage. Each stage puts its target on the map (stops to
   visit, a bounty to fight, a wagon to escort) and the last stage ends with a choice.
   Patrons remember you across loops: story.patrons[pid] = { runs, chains, failed, last }.

   A job: window.tsJobs[id] = { patron, patronName, stage, name, text, label, goal, pay,
   quote, art, chain, accept(), progress(), reward(), fail(), stop(node), encounter(node),
   won(node) }. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const abs = (p) => new URL(p, location.href).href;
  const JOBS = (window.tsJobs = window.tsJobs || {});
  const PATRONS = (window.tsPatrons = window.tsPatrons || {});

  /* ── per run and across loops ── */
  const run = (pid) => ((R.tsPatrons ||= {})[pid] ||= { stage: 0 });
  const mem = (pid) => story().patrons?.[pid] || {};
  const setMem = (pid, o) => TS_STORE.update("story", (s) => { s.patrons = { ...(s.patrons || {}) }; s.patrons[pid] = { ...(s.patrons[pid] || {}), ...o }; });
  window.tsPatronMemory = mem;
  window.tsPatronRun = (pid) => (R ? run(pid) : {});
  const cur = () => (typeof window.tsContractState === "function" ? window.tsContractState() : null);
  const job = () => JOBS[cur()?.id];
  const tick = () => { window.tsContractCheck?.(); save(); };

  // the board: each patron offers their next stage, unless you failed them this run
  window.tsJobOffers = function () {
    const out = [];
    for (const pid of Object.keys(PATRONS)) {
      const r = R.tsPatrons?.[pid] || { stage: 0 };
      if (r.failed || r.stage >= 3) continue;
      const id = pid + (r.stage + 1);
      const j = JOBS[id];
      if (!j || (j.ok && !j.ok())) continue;
      out.push({ id, cont: r.stage > 0 && r.lastAct === R.act - 1 });
    }
    return out;
  };
  // the first stage of every chain counts as one more run with that patron
  const begin = (pid, n) => { if (n === 1) setMem(pid, { runs: (mem(pid).runs || 0) + 1 }); };
  // a stage done: the chain moves on; the last one is remembered
  function advance(pid, n) {
    const r = run(pid);
    r.stage = n;
    r.lastAct = R.act;
    if (n === 3) setMem(pid, { chains: (mem(pid).chains || 0) + 1 });
  }
  function failed(pid) {
    run(pid).failed = true;
    setMem(pid, { failed: (mem(pid).failed || 0) + 1, lastFailed: true });
  }

  /* ── marking targets on the map ── */
  const special = (x) => x.dstop || x.mercenary || x.monster || x.tsBrakkus || x.tsAnders || x.tsCrimsonCart || x.tsCellar || x.tsTigressMeet ||
    x.tsGold || x.tsGoldOffer || x.tsRed || x.tsGreyCloaks || x.tsShepCart || x.tsShepMeet || x.tsShepGate || x.tsMsgMeet || x.tsMsgHorse ||
    x.tsMsgLetter || x.tsGraveNode || x.tsJob || x.type === "boss" || x.type === "camp" || x.type === "shop";
  // one node in rows [a, b) of the current act, preferring the given type
  function mark(a, b, type, fields) {
    const rows = R.route.slice(a, b).flat().filter((x) => !x.done && !special(x));
    const n = rnd(rows.filter((x) => x.type === type)) || rnd(rows.filter((x) => x.type === "event" || x.type === "battle"));
    if (!n) return null;
    if (type === "event" && n.type !== "event") n.type = "event";
    if (type === "battle" && n.type !== "battle" && n.type !== "elite") n.type = "battle";
    n.encounter = null;
    n.fog = false;
    Object.assign(n, fields);
    return n;
  }
  window.tsJobMark = mark;
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog || !n.tsJobMark) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      btn.classList.add("tsj-node", "tsj-" + (JOBS[n.tsJob]?.patron || "job"));
      const m = btn.querySelector(".campaign-marker"), name = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = n.tsJobMark.icon;
      if (name) name.textContent = n.tsJobMark.name;
      btn.title = n.tsJobMark.title || "";
    }
    return r;
  };

  /* ── job stops and fights ── */
  function scene(art, label, title, paras, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene tsh-scene tsj-scene" style="--road-stop-art:url('${abs(art)}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${paras.map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions">${actions}</div></article></section>`;
    const a = R?.active;
    if (a && !a.tsJobShown) { a.tsJobShown = true; TS_EVENTS.emit("stop:shown", { type: a.type, node: a }); }
  }
  window.tsJobScene = scene;
  const cont = `<button class="primary" onclick="completeStop()">Continue →</button>`;
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.tsJob && a.type === "event" && !a.tsRite && JOBS[a.tsJob]?.stop) return JOBS[a.tsJob].stop(a);
    return priorShow.apply(this, arguments);
  };
  const priorChoose = chooseEncounter;
  window.chooseEncounter = chooseEncounter = function () {
    const a = R?.active;
    if (a?.tsJobFight && !a.encounter && JOBS[a.tsJob]?.encounter) a.encounter = JOBS[a.tsJob].encounter(a);
    return priorChoose.apply(this, arguments);
  };
  TS_EVENTS.on("battle:won", ({ node }) => {
    if (node?.tsJobFight && JOBS[node.tsJob]?.won) { JOBS[node.tsJob].won(node); tick(); }
  });
  // a job fight's rank and file: this act's own units
  const actUnits = () => (TS_DATA.acts[R.act]?.units || []).filter((id) => C[id]);
  const wave = (n) => { const u = actUnits(); return Array.from({ length: n }, () => rnd(u)); };

  /* ════════ Stravos of Riverside: the Sealed Account Book ════════ */
  const ART = {
    stravos: "assets/66fe0a36b1f7.webp", // his Horned Boar portrait (16-story.js)
    hask: "assets/3d3473c8d8dc.webp",
    trail: "assets/e5069d075c72.webp",
    meet: "assets/147d87eca1a8.webp",
    ashes: "assets/e0419fe26faa.webp",
  };
  window.tsStorySpeakers = window.tsStorySpeakers || {};
  PATRONS.stravos = { name: "Stravos of Riverside", chain: "The Sealed Account Book" };
  const SM = () => mem("stravos");
  const stravosQuote = (n) => {
    const m = SM();
    if (n === 1) {
      if (m.last === "stravos") return "“You brought me the book once. I lost it again, somehow. I always lose it again. Will you help me one more time?”";
      if (m.last === "wren") return "“You sold my book to Wren. Don't look at me like that, I remember. I don't know how I remember.”";
      if (m.last === "burned") return "“You burned it. I watched the pages go up. And now it's missing again, as if it never burned at all.”";
      if (m.lastFailed) return "“You gave up on the trail last time. I didn't. I never can.”";
      return "“Wren's escort vanished with a sealed account book. Find it before Wren does, and bring it to me, not him. I'll make it worth your while.”";
    }
    return n === 2 ? "“The deserters have my book. Their captain carries it on a chain. Take it from him.”" : "“You have it? Don't open it. Bring it to me. Please.”";
  };
  const common = (n) => ({
    patron: "stravos", patronName: "Stravos of Riverside", stage: n, art: ART.stravos,
    label: `THE SEALED ACCOUNT BOOK · ${["I", "II", "III"][n - 1]}`,
    quote: () => stravosQuote(n),
    chain: n === 1 ? "A chain of three. Finish this and Stravos offers the next part in the next act." : n === 2 ? "Part two of three." : "The last part: who gets the book?",
  });

  // I · the escort's trail: two stops
  const CLUES = [
    ["Wagon ruts", "The ruts leave the trade road and turn north, towards nothing. In the mud you find a plug of pale wax, about the size of a fingertip. The kind you'd press into an ear."],
    ["The waystation", "A burned waystation. Someone scratched names into the doorframe with a knife, dozens of them, small and careful. At the bottom, fresher than the rest: THEY TOOK OUR EARS FIRST."],
  ];
  JOBS.stravos1 = {
    ...common(1), name: "The Escort's Trail", goal: 2,
    text: "Follow the missing escort's trail: visit the two stops marked on your map.",
    pay: "80 gold · Stravos offers the next part in the next act",
    accept() {
      begin("stravos", 1);
      R.tsStravos = { clues: 0 };
      mark(2, 5, "event", { tsJob: "stravos1", tsClue: 0, tsJobMark: { icon: "✒", name: "The Escort's Trail", title: "A sign of Wren's missing escort" } });
      mark(5, 9, "event", { tsJob: "stravos1", tsClue: 1, tsJobMark: { icon: "✒", name: "The Escort's Trail", title: "A sign of Wren's missing escort" } });
    },
    progress: () => R.tsStravos?.clues || 0,
    stop(a) {
      const c = CLUES[a.tsClue] || CLUES[0];
      if (!a.tsJobDone) {
        a.tsJobDone = true;
        R.tsStravos = R.tsStravos || { clues: 0 };
        R.tsStravos.clues++;
        R.journal.push("The escort's trail: " + c[0].toLowerCase() + ".");
        tick();
      }
      scene(ART.trail, "THE ESCORT'S TRAIL", c[0], [c[1], R.tsStravos.clues >= 2 ? "That's enough to go on. Stravos will want to hear it." : "There's more further along the road."], cont);
    },
    reward() { R.gold += 80; advance("stravos", 1); },
    fail() { failed("stravos"); },
  };

  // II · the deserter captain: a bounty fight
  enemy("ts_deserter_cpt", "Hask, the Deserter Captain", 4, 12, "soldier", { guard: true, text: "Guard. Carries the account book. When he falls, his deserters run." });
  CARD_ART.ts_deserter_cpt = ART.hask;
  CARD_LORE.ts_deserter_cpt = "He took the escort's pay and the escort's book, and he still can't read.";
  JOBS.stravos2 = {
    ...common(2), name: "The Deserter Captain", goal: 1,
    text: "The deserters who robbed the escort have the book. Their captain is marked on your map: take it from him.",
    pay: "A rare card · the book is yours. Next act: decide who gets it",
    accept() {
      begin("stravos", 2);
      mark(3, 8, "battle", { tsJob: "stravos2", tsJobFight: true, tsJobMark: { icon: "✒", name: "The Deserter Captain", title: "Hask and his deserters. He has the account book" } });
    },
    encounter: () => ({
      name: "Hask, the Deserter Captain",
      hp: 26 + 10 * R.act,
      plan: [wave(2), wave(2).concat("ts_deserter_cpt"), wave(2), wave(1)],
      rule: "Hask carries the account book. When he falls, his deserters break and run.",
      kind: "deserters",
    }),
    progress: () => (R.tsStravos?.book ? 1 : 0),
    won() { (R.tsStravos ||= {}).book = true; },
    reward() {
      const pool = (REWARDS[R.company] || []).filter((id) => C[id] && (C[id].rare || C[id].rarity === "rare"));
      const id = rnd(pool.length ? pool : REWARDS[R.company] || []);
      if (id) { R.deck.push(id); discover(id); }
      R.journal.push("Took the sealed account book from Hask, the Deserter Captain.");
      advance("stravos", 2);
    },
    fail() { failed("stravos"); },
  };
  // Hask falls: his deserters run
  TS_EVENTS.on("unit:died", ({ unit: u, side }) => {
    if (!B || side !== "foe" || u?.id !== "ts_deserter_cpt" || !R?.active?.tsJobFight) return;
    B.enemy = 0;
    addLog("HASK FALLS. His deserters throw down their weapons and run. The account book is yours.");
    setTimeout(() => { try { if (B && !R.over) checkEnd(); } catch (e) {} }, 300);
  });

  // III · the book: who gets it?
  T.ts_ledger_ashes = { name: "Ashes of the Ledger", rare: true, eventOnly: true, text: "Once per run, when your captain would fall, they get up again with 10 health." };
  PORTRAIT_ART.t_ts_ledger_ashes = ART.ashes;
  const priorEnd = checkEnd;
  window.checkEnd = checkEnd = function () {
    if (B && B.hp <= 0 && R?.trinkets?.includes("ts_ledger_ashes") && !R.tsAshesUsed) {
      R.tsAshesUsed = true;
      B.hp = 10;
      addLog("ASHES OF THE LEDGER: your name was burned out of the book. Death can't find it. You get up again.");
    }
    return priorEnd.apply(this, arguments);
  };
  JOBS.stravos3 = {
    ...common(3), name: "The Book", goal: 1,
    text: "You have the account book. Stravos waits at the stop marked on your map. Decide who gets it.",
    pay: "Your choice: the Missing Pages, 250 gold from Wren, or burn it",
    ok: () => !!R.tsStravos?.book,
    accept() {
      begin("stravos", 3);
      mark(3, 8, "event", { tsJob: "stravos3", tsJobMark: { icon: "✒", name: "Stravos's Rendezvous", title: "Stravos is waiting for his book" } });
    },
    progress: () => (R.tsStravos?.choice ? 1 : 0),
    stop(a) {
      const who = story().origin?.who;
      if (R.tsStravos?.choice) return scene(ART.meet, "THE RENDEZVOUS", "The Book", [a.tsJobText || "It's done."], cont);
      scene(ART.meet, "THE RENDEZVOUS", "The Book", [
        "Stravos is waiting in a ruined chapel off the road, with a lantern and far too much wine. He keeps glancing at the door.",
        "You haven't opened the book. You open it now. Names, prices, dates. Ears. And a destination, on every page: the Abbey.",
        who === "prisoner" ? "Page forty has your name on it. The price is underlined twice." : "Somewhere in the back, in the same neat hand, the names of companies. Some of them are yours.",
        "\"Give it to me,\" Stravos says. \"I'll take it to the council. Or Wren will pay you anything for it. I know he will. Please don't.\"",
      ], `<button class="primary" onclick="tsStravosBook('stravos')">Give it to Stravos · The Missing Pages (legendary trinket); evidence for Expose</button>` +
        `<button onclick="tsStravosBook('wren')">Sell it to Wren · 250 gold, +2 Corruption</button>` +
        `<button onclick="tsStravosBook('burn')">Burn it, and your own page with it · Ashes of the Ledger (rare trinket)</button>`);
    },
    reward() { advance("stravos", 3); },
    fail() { failed("stravos"); },
  };
  window.tsStravosBook = function (k) {
    const a = R?.active;
    if (!a || a.tsJob !== "stravos3" || R.tsStravos?.choice) return;
    R.tsStravos.choice = k;
    const give = (id) => { R.trinkets = R.trinkets || []; if (!R.trinkets.includes(id)) R.trinkets.push(id); M.seenTrinkets = M.seenTrinkets || []; if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id); };
    if (k === "stravos") {
      give("ts_missing_pages");
      R.tsEvidence = (R.tsEvidence || 0) + 2;
      setMem("stravos", { last: "stravos", lastFailed: false });
      a.tsJobText = "Stravos takes the book in both hands like a holy relic, and for once his hands don't shake. \"The council will have to listen now,\" he says. You keep a few loose pages. They name the sellers.";
      R.journal.push("Gave the sealed account book to Stravos. You kept the missing pages: evidence.");
    } else if (k === "wren") {
      R.gold += 250;
      R.tsCorruption = (R.tsCorruption || 0) + 2;
      setMem("stravos", { last: "wren", lastFailed: false });
      a.tsJobText = "Wren's man is waiting outside the chapel, as if he knew. He counts out two hundred and fifty in good coin and takes the book without a word. Stravos doesn't say anything at all.";
      R.journal.push("Sold the sealed account book to Wren for 250 gold.");
    } else {
      give("ts_ledger_ashes");
      setMem("stravos", { last: "burned", lastFailed: false, burned: (SM().burned || 0) + 1 });
      a.tsJobText = "You hold the book over the lantern until it catches. Stravos makes a small sound, then says nothing. Page forty curls and goes black, and with it a name. You feel lighter, as if something that was holding on to you has let go.";
      R.journal.push("Burned the sealed account book, and your own page with it.");
    }
    tick();
    JOBS.stravos3.stop(a);
  };


  /* ════════ Factor Silas Wren: the Sealed Wagons ════════
     Your employer's own jobs for the abbey trade. The best pay on the road, and every stage
     adds Corruption. At every drop-off you can open the wagon instead: people inside, with
     wax in their ears. Open one and Wren never offers you work again this run. */
  const WART = {
    wren: "assets/d45d58e63ab3.webp", // his Horned Boar portrait (16-story.js)
    wagon: "assets/387fe66a7acc.webp",
    captive: "assets/87c67c176aa8.webp",
    drop: "assets/0019437c118b.webp",
    crossing: "assets/5a7dd5a6b137.webp",
    opened: "assets/eb21f6bdafba.webp",
    seal: "assets/35908409c5c3.webp",
    broken: "assets/13ca8629c633.webp",
  };
  PATRONS.wren = { name: "Factor Silas Wren", chain: "The Sealed Wagons" };
  const WM = () => mem("wren");
  const W = () => (R.tsWren ||= {});
  const corrupt = (n) => { R.tsCorruption = (R.tsCorruption || 0) + n; };
  const evidence = (n) => { R.tsEvidence = (R.tsEvidence || 0) + n; };
  const wrenQuote = (n) => {
    const m = WM();
    if (n === 1) {
      if (m.last === "opened") return "“Strange. I feel I ought to be careful with you, captain, and I can't think why. One wagon. Sealed. You won't open it, will you?”";
      if (m.last === "delivered") return "“You always deliver. I like that in a company. One sealed wagon to the Wayhouse, and there's more work after.”";
      return "“A sealed wagon to the Wayhouse. Don't open it, don't ask, and you'll be paid well. I always pay on time.”";
    }
    return n === 2 ? "“My carts need to cross at the Greyford. Hold it for them. And don't look in the carts.”" : "“One last wagon, to the Abbey's postern gate. After this you'll never need to work for anyone else.”";
  };
  const wcommon = (n) => ({
    patron: "wren", patronName: "Factor Silas Wren, your employer", stage: n, art: WART.wren,
    label: `THE SEALED WAGONS · ${["I", "II", "III"][n - 1]}`,
    quote: () => wrenQuote(n),
    chain: n === 1 ? "A chain of three. The best pay on the road, and every stage adds Corruption." : n === 2 ? "Part two of three." : "The last part.",
    fail() { if (!W().opened) failed("wren"); },
  });

  // the wagon: rides in your formation until the drop-off, and can't fight
  troop("ts_sealed_wagon", "Wren's Sealed Wagon", 0, 0, 12, "soldier", "infantry", { token: true, tsGhost: true, eventOnly: true, text: "Can't attack. Wren's cargo: if it's destroyed, the commission fails." });
  CARD_ART.ts_sealed_wagon = WART.wagon;
  CARD_LORE.ts_sealed_wagon = "Locked, sealed with green wax, and very quiet. Sometimes it rocks a little on its axles when no one is pulling it.";
  troop("ts_freed_captive", "Freed Captive", 1, 1, 4, "soldier", "infantry", { rarity: "uncommon", eventOnly: true, guard: true, text: "Guard. Pulled out of one of Wren's wagons with wax still in their ears." });
  CARD_ART.ts_freed_captive = WART.captive;
  CARD_LORE.ts_freed_captive = "They can't hear you yet. They follow you anyway.";
  TS_EVENTS.on("battle:start", () => {
    if (!B || W().wagon !== "riding") return;
    const slot = [5, 4, 3, 2, 1, 0].find((i) => !B.allies.some((u) => u.hp > 0 && u.slot === i));
    if (slot === undefined) return;
    const u = unit("ts_sealed_wagon");
    u.max = 12 + 4 * R.act;
    u.hp = Math.min(u.max, W().hp ?? u.max);
    u.slot = slot;
    u.tsWagon = true;
    B.allies.push(u);
    addLog("WREN'S SEALED WAGON rolls along behind your line. Keep it whole.");
    try { renderBattle(); } catch (e) {}
  });
  TS_EVENTS.on("turn:start", () => { for (const u of B?.allies || []) if (u.tsWagon) u.ready = false; });
  TS_EVENTS.on("cleanup:done", () => {
    const w = B?.allies?.find((u) => u.tsWagon);
    if (w && w.hp > 0) W().hp = w.hp;
  });
  TS_EVENTS.on("unit:died", ({ unit: u, side }) => {
    if (side !== "ally" || !u?.tsWagon || W().wagon !== "riding") return;
    W().wagon = "lost";
    const st = cur();
    if (st && !st.done && /^wren/.test(st.id)) {
      st.failed = true;
      JOBS[st.id]?.fail?.();
      R.journal.push("Wren's sealed wagon was destroyed. The commission has failed.");
      addLog("WREN'S WAGON IS DESTROYED. The commission has failed.");
      save();
    }
  });
  // the drop-off: deliver it, or open it
  function dropStop(a, n) {
    const title = n === 1 ? "The Wayhouse Drop" : "The Abbey Postern";
    if (W().wagon === "lost") return scene(WART.drop, "THE DROP-OFF", title, ["Wren's man is waiting. You have nothing to give him. He writes something in a small book, and leaves."], cont);
    if (a.tsJobText) return scene(W().opened ? WART.opened : WART.drop, "THE DROP-OFF", title, [a.tsJobText], cont);
    scene(n === 1 ? WART.drop : WART.opened, "THE DROP-OFF", title, n === 1
      ? ["Wren's man is waiting at the Wayhouse yard with a fresh team of horses and a purse. He doesn't look at the wagon. Nobody ever looks at the wagon.",
         "In the quiet you hear it, very faint: something inside shifting its weight. Then nothing."]
      : ["The Abbey's postern gate is a small door in a tall wall. Two monks wait beside it. Neither of them has a tongue. Wren's man is with them, holding a purse and a small brass seal.",
         "Inside the wagon, someone is humming. It stops when the monks step forward."],
      `<button class="primary" onclick="tsWrenDrop('deliver')">Deliver it · ${n === 1 ? "120 gold" : "Wren's Seal (rare trinket) and 200 gold"}, +1 Corruption</button>` +
      `<button onclick="tsWrenDrop('open')">Break the seal and open it · Wren won't offer you work again this run</button>`);
  }
  // opening a wagon ends Wren's commission: done, but not "fulfilled", and unpaid
  const endQuietly = () => { const st = cur(); if (st && !st.done) st.done = true; };
  window.tsWrenDrop = function (k) {
    const a = R?.active, n = a?.tsJob === "wren1" ? 1 : a?.tsJob === "wren3" ? 3 : 0;
    if (!n || a.tsJobText || W().wagon !== "riding") return;
    W().wagon = "done";
    const who = story().origin?.who;
    if (k === "deliver") {
      corrupt(1);
      if (n === 1) { R.gold += 120; a.tsJobText = "Wren's man hands you the purse and takes the reins. The wagon rolls away down the north road, towards nothing. You don't look at it either."; }
      else {
        R.gold += 200;
        R.trinkets = R.trinkets || [];
        if (!R.trinkets.includes("ts_wren_seal")) R.trinkets.push("ts_wren_seal");
        a.tsJobText = "The monks lead the wagon through the postern, and the door closes behind it without a sound. Wren's man presses a small brass seal into your hand. \"The factor says you're one of us now.\"";
        setMem("wren", { last: "delivered" });
      }
      R.journal.push(`Delivered Wren's sealed wagon (${n === 1 ? "the Wayhouse" : "the Abbey postern"}).`);
    } else {
      W().opened = true;
      evidence(n === 1 ? 1 : 2);
      R.deck.push("ts_freed_captive");
      discover("ts_freed_captive");
      run("wren").failed = true;
      setMem("wren", { last: "opened" });
      if (n === 3) { R.trinkets = R.trinkets || []; if (!R.trinkets.includes("ts_broken_seal")) R.trinkets.push("ts_broken_seal"); }
      a.tsJobText = (n === 1
        ? "You break the green wax and pull the door open. Four people sit inside in a row, chained at the ankle, wax pressed into their ears. They don't hear you. They only look up when the light hits them."
        : "You break the seal in front of the monks. Inside: the missing escort, every one of them, alive, wax in their ears. The ones from Stravos's book. The monks step back from the light.")
        + (who === "prisoner" ? " You know that smell. You rode in a wagon like this once." : "")
        + " Wren's man closes his book and walks away without a word. One of them follows you.";
      R.journal.push("Opened one of Wren's sealed wagons. There were people inside.");
      endQuietly();
    }
    tick();
    dropStop(a, n);
  };
  T.ts_wren_seal = { name: "Wren's Seal", rare: true, eventOnly: true, text: "Every battle you win pays 15 more gold. You're one of his now." };
  PORTRAIT_ART.t_ts_wren_seal = WART.seal;
  T.ts_broken_seal = { name: "The Broken Seal", rare: true, eventOnly: true, text: "At the start of every battle, your captain gains 4 Armor." };
  PORTRAIT_ART.t_ts_broken_seal = WART.broken;
  TS_EVENTS.on("battle:won", () => { if (R?.trinkets?.includes("ts_wren_seal")) R.gold += 15; });
  TS_EVENTS.on("battle:start", () => { if (B && R?.trinkets?.includes("ts_broken_seal")) { B.armor = (B.armor || 0) + 4; addLog("THE BROKEN SEAL: your captain gains 4 Armor."); } });

  JOBS.wren1 = {
    ...wcommon(1), name: "A Sealed Wagon", goal: 1,
    text: "Escort one of Wren's sealed wagons to the Wayhouse marked on your map. It rides in your formation until then, and it can't fight.",
    pay: "120 gold, +1 Corruption · or open the wagon",
    accept() {
      begin("wren", 1);
      Object.assign(W(), { wagon: "riding", hp: null, opened: false });
      mark(6, 9, "event", { tsJob: "wren1", tsJobMark: { icon: "⛟", name: "The Wayhouse Drop", title: "Where Wren's sealed wagon is going" } });
    },
    progress: () => (W().wagon === "done" ? 1 : 0),
    stop(a) { dropStop(a, 1); },
    reward() { if (!W().opened) advance("wren", 1); },
  };
  JOBS.wren2 = {
    ...wcommon(2), name: "Hold the Crossing", goal: 1,
    text: "Wren's carts cross at the Greyford, marked on your map. Hold the crossing until they're over: survive five turns.",
    pay: "150 gold, +1 Corruption · or stop the carts and look inside",
    accept() {
      begin("wren", 2);
      mark(3, 8, "event", { tsJob: "wren2", tsJobMark: { icon: "⛟", name: "Wren's Crossing", title: "Wren's carts, and the raiders waiting for them" } });
    },
    progress: () => (W().held || W().openedCarts ? 1 : 0),
    stop(a) {
      if (a.tsJobText) return scene(WART.crossing, "THE GREYFORD", "Wren's Crossing", [a.tsJobText], cont);
      scene(WART.crossing, "THE GREYFORD", "Wren's Crossing", [
        "A line of covered carts waits at the ford, sealed with green wax, the drivers hunched on their benches. Across the river, torches: raiders, and plenty of them.",
        "\"Hold them off until we're over,\" the lead driver says. \"Five turns of the glass. The factor pays for every cart that crosses.\"",
      ], `<button class="primary" onclick="tsWrenCrossing('hold')">Hold the crossing · fight until the carts are over</button><button onclick="tsWrenCrossing('open')">Stop the carts and open one · Wren won't offer you work again this run</button>`);
    },
    encounter: () => ({
      name: "Raiders at the Greyford",
      hp: 60 + 15 * R.act,
      plan: [wave(2), wave(3), wave(2), wave(3), wave(3), wave(3)],
      rule: "Hold the crossing until Wren's carts are over: survive to the start of turn 6 and the crossing is held.",
      kind: "raiders",
      tsHold: 6,
    }),
    won() { W().held = true; },
    reward() {
      if (W().openedCarts) return;
      R.gold += 150;
      corrupt(1);
      R.journal.push("Held the Greyford for Wren's carts.");
      advance("wren", 2);
    },
  };
  window.tsWrenCrossing = function (k) {
    const a = R?.active;
    if (a?.tsJob !== "wren2" || a.tsJobText) return;
    if (k === "hold") {
      a.type = "battle";
      a.tsJobFight = true;
      a.encounter = null;
      save();
      return beginBattle();
    }
    W().openedCarts = true;
    W().opened = true;
    evidence(1);
    R.deck.push("ts_freed_captive");
    discover("ts_freed_captive");
    run("wren").failed = true;
    setMem("wren", { last: "opened" });
    a.tsJobText = "You stop the first cart and cut the seal. Inside, packed in straw like apples: children, wax in their ears. The drivers whip the other carts into the river and scatter. The raiders across the water watch, and then they go home. You keep the children. One of them is old enough to hold a spear.";
    R.journal.push("Stopped Wren's carts at the Greyford and opened one. There were children inside.");
    endQuietly();
    tick();
    JOBS.wren2.stop(a);
  };
  // holding: survive to the start of the given turn
  TS_EVENTS.on("turn:start", () => {
    const h = B?.encounter?.tsHold;
    if (!h || B.turn < h || B.enemy <= 0) return;
    B.enemy = 0;
    addLog("THE LAST CART IS ACROSS. The crossing is held.");
    setTimeout(() => { try { if (B && !R.over) checkEnd(); } catch (e) {} }, 300);
  });
  JOBS.wren3 = {
    ...wcommon(3), name: "The Last Wagon", goal: 1,
    text: "Take one last sealed wagon to the Abbey's postern gate, marked on your map. It rides with you until then.",
    pay: "Wren's Seal (rare trinket) and 200 gold, +1 Corruption · or open it",
    accept() {
      begin("wren", 3);
      Object.assign(W(), { wagon: "riding", hp: null, opened: false });
      mark(6, 9, "event", { tsJob: "wren3", tsJobMark: { icon: "⛟", name: "The Abbey Postern", title: "Where Wren's last wagon is going" } });
    },
    progress: () => (W().wagon === "done" ? 1 : 0),
    stop(a) { dropStop(a, 3); },
    reward() { if (!W().opened) advance("wren", 3); },
  };
  window.tsContractsArt = ART;
})();
/* ── end ts-contracts-v2 ── */
