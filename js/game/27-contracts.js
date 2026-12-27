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
  const roadHere = () => ["on the Riverside road", "in the Ashen March", "on the abbey road"][R?.act || 0] || "on the road";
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
  function mark(a, b, type, fields, ok = () => true) {
    const rows = R.route.slice(a, b).flat().filter((x) => !x.done && !special(x) && ok(x));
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
  // every stop you can still get to from this one, following the roads on the map
  function ahead(n) {
    const out = new Set([n]);
    for (const row of R.route.slice(n.row + 1)) for (const x of row) if ((R.route[n.row + 1] === row ? [n] : R.route[x.row - 1]).some((p) => out.has(p) && routeConnected(p.lane, x))) out.add(x);
    out.delete(n);
    return out;
  }
  tsMapMark({
    when: (n) => !!n.tsJobMark, cls: (n) => ["tsj-node", "tsj-" + (JOBS[n.tsJob]?.patron || "job")],
    glyph: (n) => n.tsJobMark.icon, name: (n) => n.tsJobMark.name, title: (n) => n.tsJobMark.title || "",
  });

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
  tsStopScene({ when: (a) => a.tsJob && a.type === "event" && !a.tsRite && !!JOBS[a.tsJob]?.stop, show: (a) => JOBS[a.tsJob].stop(a) });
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
      if (m.last === "stravos") return "“You brought me the book once. I lost it again, somehow. I always lose it again. By Talora, will you help me one more time? I would pay. Modestly.”";
      if (m.last === "wren") return "“You sold my book to Wren. Do not look at me like that, I remember! I do not know how I remember. I simply do. It is a gift. A curse. Both.”";
      if (m.last === "burned") return "“You burned it. I watched the pages go up. And now it is missing again, as if it never burned at all. I need a drink. You need a drink. Let us both have a drink.”";
      if (m.lastFailed) return "“You gave up on the trail last time. I didn't. I never can.”";
      return "“Wren's escort vanished with a sealed account book. Find it before Wren does, and bring it to me. Not him. Me. Stravos of Riverside will make it worth your while, I dare say.”";
    }
    return n === 2 ? "“The deserters have my book. Their captain carries it on a chain. Take it from him.”" : "“You have it? Do not open it. Bring it to me. Please. I am begging, and I do not beg.”";
  };
  const common = (n) => ({
    patron: "stravos", patronName: "Stravos of Riverside", stage: n, art: ART.stravos,
    label: `THE SEALED ACCOUNT BOOK · ${["I", "II", "III"][n - 1]}`,
    quote: () => stravosQuote(n),
    chain: n === 1 ? "A chain of three. Finish this and Stravos offers the next part in the next act." : n === 2 ? "Part two of three." : "The last part: who gets the book?",
  });

  // I · the escort's trail: two stops
  const CLUES = [
    ["Wagon ruts", "The ruts leave the trade road and turn north. Towards nothing. In the mud, a plug of pale wax. Fingertip-sized. The kind you'd press into an ear."],
    ["The waystation", "A burned waystation. Still smells of it. Someone scratched names into the doorframe with a knife. Dozens. Small and careful. At the bottom, fresher than the rest: THEY TOOK OUR EARS FIRST."],
  ];
  JOBS.stravos1 = {
    ...common(1), name: "The Escort's Trail", goal: 2,
    text: "Follow the missing escort's trail: visit the two stops marked on your map.",
    pay: "80 gold · Stravos offers the next part in the next act",
    accept() {
      begin("stravos", 1);
      R.tsStravos = { clues: 0 };
      // both stops must lie on one road, or the trail can't be followed to its end
      const open = (x) => !x.done && !special(x) && (x.type === "event" || x.type === "battle");
      const second = (n) => { const to = ahead(n); return R.route.slice(5, 9).flat().filter((x) => open(x) && to.has(x)); };
      const first = mark(2, 5, "event", { tsJob: "stravos1", tsClue: 0, tsJobMark: { icon: "✒", name: "The Escort's Trail", title: "A sign of Wren's missing escort" } }, (n) => second(n).length > 0) ||
        mark(1, 8, "event", { tsJob: "stravos1", tsClue: 0, tsJobMark: { icon: "✒", name: "The Escort's Trail", title: "A sign of Wren's missing escort" } }, (n) => R.route.slice(n.row + 1, 9).flat().some((x) => open(x) && ahead(n).has(x)));
      mark(first && !second(first).length ? first.row + 1 : 5, 9, "event", { tsJob: "stravos1", tsClue: 1, tsJobMark: { icon: "✒", name: "The Escort's Trail", title: "A sign of Wren's missing escort" } }, first ? (x) => ahead(first).has(x) : undefined);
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
  enemy("ts_deserter_cpt", "Brandt, the Deserter Captain", 4, 12, "soldier", { guard: true, text: "Guard. Carries the account book. When he falls, his deserters run." });
  CARD_ART.ts_deserter_cpt = ART.hask;
  CARD_LORE.ts_deserter_cpt = "He took the escort's pay and the escort's book. He still can't read.";
  JOBS.stravos2 = {
    ...common(2), name: "The Deserter Captain", goal: 1,
    text: "The deserters who robbed the escort have the book. Their captain is marked on your map: take it from him.",
    pay: "A rare card · the book is yours. Next act: decide who gets it",
    accept() {
      begin("stravos", 2);
      mark(3, 8, "battle", { tsJob: "stravos2", tsJobFight: true, tsJobMark: { icon: "✒", name: "The Deserter Captain", title: "Brandt and his deserters. He has the account book" } });
    },
    encounter: () => ({
      name: "Brandt, the Deserter Captain",
      hp: 26 + 10 * R.act,
      plan: [wave(2), wave(2).concat("ts_deserter_cpt"), wave(2), wave(1)],
      rule: "Brandt carries the account book. When he falls, his deserters break and run.",
      kind: "deserters",
    }),
    progress: () => (R.tsStravos?.book ? 1 : 0),
    won() { (R.tsStravos ||= {}).book = true; },
    reward() {
      const pool = (REWARDS[R.company] || []).filter((id) => C[id] && (C[id].rare || C[id].rarity === "rare"));
      const id = rnd(pool.length ? pool : REWARDS[R.company] || []);
      if (id) { R.deck.push(id); discover(id); }
      R.journal.push("Took the sealed account book from Brandt, the Deserter Captain.");
      advance("stravos", 2);
    },
    fail() { failed("stravos"); },
  };
  // a bounty's target falls: the fight is won (Brandt, Red Hob, Pell; both Ash Sisters)
  const TARGETS = { ts_deserter_cpt: [1, "HASK FALLS. His deserters throw down their weapons and run. The account book is yours."] };
  window.tsJobTargets = TARGETS;
  TS_EVENTS.on("unit:died", ({ unit: u, side }) => {
    const t = u && TARGETS[u.id];
    if (!B || side !== "foe" || !t || !R?.active?.tsJobFight) return;
    B.tsTargetKills = { ...(B.tsTargetKills || {}) };
    B.tsTargetKills[u.id] = (B.tsTargetKills[u.id] || 0) + 1;
    if (B.tsTargetKills[u.id] < t[0]) return;
    B.enemy = 0;
    addLog(t[1]);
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
        "Stravos is waiting in a ruined chapel off the road. A lantern. Far too much wine. Two bottles empty, a third in his hand. He keeps glancing at the door.",
        "You haven't opened the book. You open it now. Names. Prices. Dates. Ears. One destination on every page. The Abbey.",
        who === "prisoner" ? "Page forty has your name on it. The price is underlined twice." : "Somewhere in the back, in the same neat hand, the names of companies. Some of them are yours.",
        "\"Give it to me,\" Stravos says. \"I will take it to the council. I will make them listen, I swear it by Talora. Or Wren will pay you anything for it. I know he will. Please do not.\"",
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
      a.tsJobText = "Stravos takes the book in both hands like a holy relic. For once his hands don't shake. \"The council will have to listen now,\" he says. You keep a few loose pages. They name the sellers.";
      R.journal.push("Gave the sealed account book to Stravos. You kept the missing pages: evidence.");
    } else if (k === "wren") {
      R.gold += 250;
      corrupt(2);
      setMem("stravos", { last: "wren", lastFailed: false });
      a.tsJobText = "Wren's man is waiting outside the chapel. Like he knew. He counts out two hundred and fifty in good coin and takes the book without a word. Stravos doesn't say anything at all. For once.";
      R.journal.push("Sold the sealed account book to Wren for 250 gold.");
    } else {
      give("ts_ledger_ashes");
      setMem("stravos", { last: "burned", lastFailed: false, burned: (SM().burned || 0) + 1 });
      a.tsJobText = "You hold the book over the lantern until it catches. Stravos makes a small sound. Then nothing. Page forty curls and goes black, and a name with it. You feel lighter. Like something holding on to you let go.";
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
  const corrupt = (n) => (window.tsCorrupt ? window.tsCorrupt(n) : (R.tsCorruption = (R.tsCorruption || 0) + n));
  const evidence = (n) => { R.tsEvidence = (R.tsEvidence || 0) + n; };
  const wrenQuote = (n) => {
    const m = WM();
    if (n === 1) {
      if (m.last === "opened") return "“Strange. I feel I ought to be careful with you, captain. I can't think why. One wagon. Sealed. You won't open it, will you?”";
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
    fail() { if (W().wagon === "riding") W().wagon = "missed"; if (!W().opened) failed("wren"); }, // a missed drop-off: the wagon leaves your line
  });

  // the wagon: rides in your formation until the drop-off, and can't fight
  troop("ts_sealed_wagon", "Wren's Sealed Wagon", 0, 0, 12, "soldier", "infantry", { token: true, tsGhost: true, eventOnly: true, text: "Can't attack. Wren's cargo: if it's destroyed, the commission fails." });
  CARD_ART.ts_sealed_wagon = WART.wagon;
  CARD_LORE.ts_sealed_wagon = "Locked. Sealed with green wax. Very quiet. Sometimes it rocks a little on its axles when no one is pulling it.";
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
    if (W().wagon === "lost") return scene(WART.drop, "THE DROP-OFF", title, ["Wren's man is waiting. You have nothing to give him. He writes something in a small book. Leaves."], cont);
    if (a.tsJobText) return scene(W().opened ? WART.opened : WART.drop, "THE DROP-OFF", title, [a.tsJobText], cont);
    scene(n === 1 ? WART.drop : WART.opened, "THE DROP-OFF", title, n === 1
      ? ["Wren's man is waiting at the Wayhouse yard. Fresh horses. A purse. He doesn't look at the wagon. Nobody ever looks at the wagon.",
         "In the quiet you hear it. Very faint. Something inside shifting its weight. Then nothing."]
      : ["The Abbey's postern gate. A small door in a tall wall. Two monks wait beside it. Neither has a tongue. Wren's man is with them. A purse. A small brass seal.",
         "Inside the wagon, someone is humming. It stops when the monks step forward."],
      `<button class="primary" onclick="tsWrenDrop('deliver')">Deliver it · ${n === 1 ? "120 gold" : "Wren's Seal (rare trinket) and 200 gold"}, +1 Corruption</button>` +
      `<button onclick="tsWrenDrop('open')">Break the seal and open it · Wren won't offer you work again this run</button>`);
  }
  // opening a wagon ends Wren's commission: done, but not "fulfilled", and unpaid
  const endQuietly = () => { const st = cur(); if (st && !st.done) { st.done = true; st.tsEnded = true; } };
  window.tsWrenDrop = function (k) {
    const a = R?.active, n = a?.tsJob === "wren1" ? 1 : a?.tsJob === "wren3" ? 3 : 0;
    if (!n || a.tsJobText || W().wagon !== "riding") return;
    W().wagon = "done";
    const who = story().origin?.who;
    if (k === "deliver") {
      corrupt(1);
      if (n === 1) { R.gold += (window.tsIronPay ? window.tsIronPay(120) : 120); a.tsJobText = "Wren's man hands you the purse and takes the reins. The wagon rolls away down the north road. Towards nothing. You don't look at it either."; }
      else {
        R.gold += (window.tsIronPay ? window.tsIronPay(200) : 200);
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
        ? "You break the green wax and pull the door open. The smell hits first. Four people sit inside in a row. Chained at the ankle. Wax in their ears. They don't hear you. They only look up when the light hits them."
        : "You break the seal in front of the monks. Inside: the missing escort, every one of them, alive, wax in their ears. The ones from Stravos's book. The monks step back from the light.")
        + (who === "prisoner" ? " You know that smell. You rode in a wagon like this once." : "")
        + " Wren's man closes his book and walks away without a word. One of them follows you.";
      R.journal.push("Opened one of Wren's sealed wagons. There were people inside.");
      window.tsCleanse?.(1, "You opened Wren's wagon");
      endQuietly();
    }
    tick();
    dropStop(a, n);
  };
  T.ts_wren_seal = { name: "Wren's Seal", rare: true, eventOnly: true, text: "Every battle you win pays 15 more gold. You're one of his now." };
  PORTRAIT_ART.t_ts_wren_seal = WART.seal;
  T.ts_broken_seal = { name: "The Broken Seal", rare: true, eventOnly: true, text: "The first unit you deploy in every battle gets 4 Armor." };
  PORTRAIT_ART.t_ts_broken_seal = WART.broken;
  TS_EVENTS.on("battle:won", () => { if (R?.trinkets?.includes("ts_wren_seal")) R.gold += 15; });
  TS_EVENTS.on("battle:start", () => { if (B && R?.trinkets?.includes("ts_broken_seal")) { tsGrantArmor(4); addLog("THE BROKEN SEAL: 4 Armor waits for your first unit."); } });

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
        "A line of covered carts waits at the ford. Green wax on every seal. Drivers hunched on their benches. Across the river, torches. Raiders. Plenty of them.",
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
      R.gold += (window.tsIronPay ? window.tsIronPay(150) : 150);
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
    window.tsCleanse?.(1, "You opened Wren's cart");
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

  /* ── shared helpers for the last three patrons ── */
  const giveT = (id) => { R.trinkets = R.trinkets || []; if (!R.trinkets.includes(id)) R.trinkets.push(id); M.seenTrinkets = M.seenTrinkets || []; if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id); };
  const quietEnd = () => { const st = cur(); if (st && !st.done) { st.done = true; st.tsEnded = true; } };
  // a choice after a won fight: shown on the next map (a job's after(k) handles it)
  function afterChoice(jobId, data) { R.tsJobAfter = { job: jobId, ...data }; save(); }
  TS_EVENTS.on("map:shown", () => {
    const a = R?.tsJobAfter;
    if (!a || document.querySelector("#modal:not(.hidden) .tsj-after")) return;
    setTimeout(() => {
      if (!R?.tsJobAfter || screen !== "map") return;
      modal(`<div class="tsj-after"><small>${esc(a.label || "A COMMISSION")}</small><h2>${esc(a.title)}</h2>${a.art ? `<img class="tsj-after-art" src="${esc(a.art)}" alt="">` : ""}${(a.paras || []).map((x) => `<p>${esc(x)}</p>`).join("")}<div class="actions">${(a.options || []).map(([k, label], i) => `<button class="${i ? "" : "primary"}" onclick="tsJobAfterPick('${k}')">${esc(label)}</button>`).join("")}</div></div>`);
    }, 350);
  });
  window.tsJobAfterPick = function (k) {
    const a = R?.tsJobAfter;
    if (!a) return;
    R.tsJobAfter = null;
    closeModal();
    try { JOBS[a.job]?.after?.(k); } catch (e) { console.error("contract choice", e); }
    tick();
    try { map(); } catch (e) {}
  };

  /* ════════ The Faraday Watch: bounties ════════
     Captain Ilsa Moor wants named targets brought in alive. After each fight you choose:
     bring them in, or take their purse (and the Watch never offers you work again this run). */
  const WA = {
    ilsa: "assets/2021a91a6026.webp", hob: "assets/2b6c80d349bc.webp", sister: "assets/f9e2a8d4b79a.webp", pell: "assets/351eba3a6847.webp",
    sergeant: "assets/a70360882887.webp", guard: "assets/dacd43de5037.webp", warrant: "assets/07bd36024461.webp",
  };
  PATRONS.watch = { name: "The Faraday Watch", chain: "Bounties" };
  window.tsStorySpeakers.ilsa = { name: "Captain Ilsa Moor", sub: "of the Faraday Watch", img: WA.ilsa, zoom: true };
  const WT = () => (R.tsWatch ||= {});
  const ilsaQuote = (n) => {
    const m = mem("watch");
    if (n === 1) {
      if (m.last === "purse") return "“I've got a feeling about you, captain. A bad one. Bring this one in alive, and maybe I'll stop having it.”";
      if (m.last === "pell") return "“Strange. I trust you, and I don't trust anyone. A bandit chief, Red Hob. Alive, please.”";
      return `“Red Hob robs every caravan ${roadHere()}. Bring him in alive and the Watch will owe you a sword.”`;
    }
    return n === 2 ? "“Two sisters have been burning waystations. Alive. I want to know who's paying them.”" : "“The sisters talked. Their paymaster keeps Wren's books. Bring me Orrin Pell, and every page he's carrying.”";
  };
  const wtcommon = (n) => ({
    patron: "watch", patronName: "Captain Ilsa Moor of the Faraday Watch", stage: n, art: WA.ilsa,
    label: `BOUNTY · ${["I", "II", "III"][n - 1]}`,
    quote: () => ilsaQuote(n),
    chain: n === 1 ? "A chain of three bounties. After each fight: bring them in alive, or take their purse." : n === 2 ? "Bounty two of three." : "The last bounty.",
    progress: () => (WT().done?.[n] ? 1 : 0),
    fail() { failed("watch"); },
  });
  enemy("ts_red_hob", "Red Hob", 4, 14, "soldier", { text: "Every turn he's on the field, Hob pockets 5 of your gold. When he falls, his band scatters." });
  enemy("ts_ash_sister", "Ash Sister", 3, 7, "soldier", { text: "At the start of your turn she sets a fire: one of your units takes 2 damage." });
  enemy("ts_pell", "Orrin Pell, Wren's Bookkeeper", 1, 10, "soldier", { guard: true, text: "Guard. Every turn he's on the field he burns one of Wren's pages." });
  enemy("ts_watch_guard", "Watch Guard", 3, 6, "soldier", { guard: true, text: "Guard. The Faraday Watch, doing its job." });
  troop("ts_watch_sergeant", "Watch Sergeant", 2, 2, 5, "soldier", "infantry", { rarity: "rare", rare: true, eventOnly: true, guard: true, text: "Guard. Lent to you by Captain Ilsa Moor." });
  Object.assign(CARD_ART, { ts_red_hob: WA.hob, ts_ash_sister: WA.sister, ts_pell: WA.pell, ts_watch_guard: WA.guard, ts_watch_sergeant: WA.sergeant });
  CARD_LORE.ts_watch_sergeant = "“The captain says I'm to keep you honest.”";
  CARD_LORE.ts_red_hob = "He's robbed every caravan on the road, and he tips the innkeepers well.";
  CARD_LORE.ts_pell = "Neat hands, ink-stained cuffs, and a satchel full of other people's names.";
  TARGETS.ts_red_hob = [1, "RED HOB FALLS. His band scatters into the trees."];
  TARGETS.ts_ash_sister = [2, "THE ASH SISTERS ARE DOWN. Their fire burns out."];
  TARGETS.ts_pell = [1, "PELL GOES DOWN, clutching what's left of his pages."];
  T.ts_watch_warrant = { name: "The Watch's Warrant", rare: true, eventOnly: true, text: "In every battle, the first enemy unit to take the field has −2 Attack." };
  PORTRAIT_ART.t_ts_watch_warrant = WA.warrant;
  TS_EVENTS.on("turn:start", () => {
    if (!B) return;
    const live = (B.foes || []).filter((f) => f.hp > 0);
    if (live.some((f) => f.id === "ts_red_hob") && R.gold > 0) { const g = Math.min(5, R.gold); R.gold -= g; addLog(`RED HOB pockets ${g} of your gold.`); try { header(); } catch (e) {} }
    for (const f of live.filter((x) => x.id === "ts_ash_sister")) {
      const t = rnd((B.allies || []).filter((u) => u.hp > 0));
      if (t) { tsDamageUnit(t, 2); addLog("AN ASH SISTER sets a fire: " + (C[t.cardId || t.id]?.name || "a unit") + " takes 2."); }
    }
    if (live.some((f) => f.id === "ts_pell") && (WT().pages ?? 5) > 0) { WT().pages = (WT().pages ?? 5) - 1; addLog(`PELL burns one of Wren's pages. ${WT().pages} left.`); }
  });
  TS_EVENTS.on("battle:rendered", () => {
    if (!B || !R?.trinkets?.includes("ts_watch_warrant") || B.tsWarrant) return;
    const f = (B.foes || []).find((x) => x.hp > 0);
    if (!f) return;
    B.tsWarrant = true;
    f.atk = Math.max(0, f.atk - 2);
    addLog("THE WATCH'S WARRANT: " + (C[f.id]?.name || "the first enemy") + " has −2 Attack.");
  });
  const bounty = (n, name, plan, rule, hp) => ({ name, hp: hp + 10 * R.act, plan, rule, kind: "bounty" });
  JOBS.watch1 = {
    ...wtcommon(1), name: "Bounty: Red Hob", goal: 1,
    text: "Red Hob's band is marked on your map. Beat him; then bring him in alive, or take his purse.",
    pay: "Alive: a Watch Sergeant joins you · his purse: 90 gold, +1 Corruption",
    accept() { begin("watch", 1); mark(2, 7, "battle", { tsJob: "watch1", tsJobFight: true, tsJobMark: { icon: "⚖", name: "Bounty: Red Hob", title: "Red Hob and his band" } }); },
    encounter: () => bounty(1, "Red Hob's Band", [wave(2), ["ts_red_hob"].concat(wave(1)), wave(2), wave(2)], "Hob pockets 5 of your gold every turn he's on the field. When he falls, his band scatters.", 28),
    won() { afterChoice("watch1", { label: "BOUNTY · I", title: "Red Hob, bound", art: WA.hob, paras: ["Hob sits in the mud with his hands tied, grinning through a split lip. \"There's a purse in my boot,\" he says. \"Ninety in gold. Take it and cut me loose. The Watch never needs to know.\""], options: [["alive", "Bring him in alive · a Watch Sergeant joins you"], ["purse", "Take his purse · 90 gold, +1 Corruption"]] }); },
    after(k) {
      (WT().done ||= {})[1] = k;
      if (k === "alive") { R.deck.push("ts_watch_sergeant"); discover("ts_watch_sergeant"); R.journal.push("Brought Red Hob in alive. A Watch Sergeant joins you."); }
      else { R.gold += 90; corrupt(1); run("watch").failed = true; setMem("watch", { last: "purse" }); quietEnd(); R.journal.push("Took Red Hob's purse and cut him loose."); }
    },
    reward() { if (WT().done?.[1] === "alive") advance("watch", 1); },
  };
  JOBS.watch2 = {
    ...wtcommon(2), name: "Bounty: the Ash Sisters", goal: 1,
    text: "The Ash Sisters have been burning waystations. Their camp is marked on your map. Beat both; then bring them in, or take what they were paid.",
    pay: "Alive: the Watch's scouts clear the next act's road (or 100 gold in Act III) · their pay: 130 gold, +1 Corruption",
    accept() { begin("watch", 2); mark(3, 8, "battle", { tsJob: "watch2", tsJobFight: true, tsJobMark: { icon: "⚖", name: "Bounty: the Ash Sisters", title: "Two sisters who burn waystations" } }); },
    encounter: () => bounty(2, "The Ash Sisters", [["ts_ash_sister"].concat(wave(1)), wave(2), ["ts_ash_sister"].concat(wave(1)), wave(2)], "Each Ash Sister sets a fire at the start of your turn: one of your units takes 2 damage. Beat both sisters to win.", 30),
    won() { afterChoice("watch2", { label: "BOUNTY · II", title: "The Ash Sisters", art: WA.sister, paras: ["The sisters sit back to back, soot to the elbows. The older one spits. \"We were paid in gold by a man with ink on his cuffs. You want it? It's yours. Let us walk.\""], options: [["alive", R.act < 2 ? "Bring them in · the Watch's scouts clear the next act's road" : "Bring them in · 100 gold"], ["purse", "Take the gold · 130 gold, +1 Corruption"]] }); },
    after(k) {
      (WT().done ||= {})[2] = k;
      if (k === "alive") {
        if (R.act < 2) { R.tsBoons = R.tsBoons || {}; (R.tsBoons[R.act + 1] ||= []).push("informant"); } else R.gold += 100;
        R.journal.push("Brought the Ash Sisters in. They named their paymaster: a man with ink on his cuffs.");
      } else { R.gold += 130; corrupt(1); run("watch").failed = true; setMem("watch", { last: "purse" }); quietEnd(); R.journal.push("Took the Ash Sisters' gold and let them walk."); }
    },
    reward() { if (WT().done?.[2] === "alive") advance("watch", 2); },
  };
  JOBS.watch3 = {
    ...wtcommon(3), name: "Bounty: Wren's Bookkeeper", goal: 1,
    text: "Orrin Pell keeps Wren's books, and he's on the road with them. He's marked on your map. Every turn he's on the field he burns a page: be quick.",
    pay: "Alive: evidence for every page left, and the Watch's Warrant · his offer: 250 gold, +2 Corruption",
    accept() { begin("watch", 3); WT().pages = 5; mark(3, 8, "battle", { tsJob: "watch3", tsJobFight: true, tsJobMark: { icon: "⚖", name: "Bounty: Wren's Bookkeeper", title: "Orrin Pell, and Wren's books" } }); },
    encounter: () => bounty(3, "Orrin Pell's Escort", [["ts_pell"].concat(wave(2)), wave(2), wave(3), wave(2)], "Pell burns one of Wren's pages every turn he's on the field. When he falls, the fight is won.", 34),
    won() {
      const left = Math.max(1, WT().pages ?? 1);
      afterChoice("watch3", { label: "BOUNTY · III", title: "Orrin Pell", art: WA.pell, paras: [`Pell clutches his satchel. ${left} page${left > 1 ? "s" : ""} left, scorched at the edges. \"The factor will pay you two hundred and fifty to forget my face,\" he says. \"He always pays on time.\"`], options: [["alive", `Bring him in · ${left} evidence and the Watch's Warrant`], ["purse", "Take Wren's money · 250 gold, +2 Corruption"]] });
    },
    after(k) {
      (WT().done ||= {})[3] = k;
      if (k === "alive") { evidence(Math.max(1, WT().pages ?? 1)); giveT("ts_watch_warrant"); setMem("watch", { last: "pell" }); R.journal.push("Brought Orrin Pell in, with what was left of Wren's pages."); }
      else { R.gold += 250; corrupt(2); run("watch").failed = true; setMem("watch", { last: "purse" }); quietEnd(); R.journal.push("Took Wren's money and let his bookkeeper go."); }
    },
    reward() { if (WT().done?.[3] === "alive") advance("watch", 3); },
  };

  /* ════════ The buyers: runaways ════════
     The Grey Factor pays for people who ran. Catch them, or let them go; prisoners recognise
     their cage-mates. Then a witness, and your own page in the buyers' ledger. */
  const BA = {
    factor: CARD_ART.ts_greyfactor, runaways: "assets/5dd62909d67b.webp", ferry: "assets/b39fe96e2f26.webp",
    ledger: "assets/a2326da0881a.webp", page: "assets/70c2ab591396.webp",
  };
  PATRONS.buyers = { name: "The Grey Factor", chain: "Runaways" };
  const BY = () => (R.tsBuyers ||= { caught: 0, freed: 0 });
  const prisoner = () => story().origin?.who === "prisoner";
  const factorQuote = (n) => {
    const m = mem("buyers");
    if (n === 1) {
      if (m.last === "burned") return "“You burned my ledger. I wrote it again. I always write it again. Three runaways, captain. Usual rate.”";
      if (m.last === "freed") return "“You let them go last time. I know. I know everything that's written down. Three more.”";
      return prisoner() ? `“You look familiar. Never mind. Three runaways ${roadHere()}. Thirty-five a head.”` : `“Three runaways ${roadHere()}. Thirty-five a head, no questions. They won't be hard to find.”`;
    }
    return n === 2 ? "“A ferryman saw the camp burn. He talks too much. Bring him to me.”" : "“You've done good work. Come and see the ledger. There's a page in it you'll want to read.”";
  };
  const bcommon = (n) => ({
    patron: "buyers", patronName: "The Grey Factor, for the buyers", stage: n, art: BA.factor,
    label: `RUNAWAYS · ${["I", "II", "III"][n - 1]}`,
    quote: () => factorQuote(n),
    chain: n === 1 ? "A chain of three. Pays in coin and Corruption. Let them go and the buyers are done with you." : n === 2 ? "Part two of three." : "The last part: the ledger.",
    fail() { failed("buyers"); },
  });
  const RUN_TEXT = [
    ["A hayloft", "Three of them, under the hay in a barn by the road. A woman. A boy. An old man. Wax half picked out of their ears. The hay smells of piss and fear."],
    ["The drainage ditch", "Two runaways lying flat in a drainage ditch. Soaked through. Holding hands. One of them wears a mercenary's boots."],
    ["A hollow oak", "A girl curled inside a hollow oak. A stolen knife. She holds it the wrong way round."],
  ];
  JOBS.buyers1 = {
    ...bcommon(1), name: "Three Runaways", goal: 2,
    text: "Three runaways are hiding along the road, at the stops marked on your map. Catch two of them.",
    pay: "35 gold and +1 Corruption for each one caught, 60 more for two",
    accept() {
      begin("buyers", 1);
      Object.assign(BY(), { caught: 0, freed: 0 });
      [[2, 4], [4, 7], [6, 9]].forEach(([a, b], i) => mark(a, b, "event", { tsJob: "buyers1", tsRun: i, tsJobMark: { icon: "⛓", name: "Runaways", title: "Someone hiding from the buyers" } }));
    },
    progress: () => BY().caught,
    stop(a) {
      const t = RUN_TEXT[a.tsRun] || RUN_TEXT[0];
      if (a.tsJobText) return scene(BA.runaways, "RUNAWAYS", t[0], [a.tsJobText], cont);
      scene(BA.runaways, "RUNAWAYS", t[0], [t[1], prisoner() ? "You know them. You rode in the same cage. They know you too. They don't run. They just look at you." : "They see you, and they don't run. There's nowhere left to run to."],
        `<button class="primary" onclick="tsBuyersRun('catch')">Catch them · 35 gold, +1 Corruption</button><button onclick="tsBuyersRun('free')">Let them go · they share what food they have (heal 8)</button>`);
    },
    reward() { R.gold += (window.tsIronPay ? window.tsIronPay(60) : 60); advance("buyers", 1); },
  };
  window.tsBuyersRun = function (k) {
    const a = R?.active;
    if (a?.tsJob !== "buyers1" || a.tsJobText) return;
    if (k === "catch") { BY().caught++; R.gold += (window.tsIronPay ? window.tsIronPay(35) : 35); corrupt(1); a.tsJobText = "You tie their hands. Nobody fights. The grey cloaks come for them before dark, and leave a purse on the fence post."; R.journal.push("Caught runaways for the buyers."); }
    else {
      BY().freed++; R.hp = Math.min(R.max, R.hp + 8);
      a.tsJobText = "You let them go. Before they leave they press a heel of bread and a strip of dried meat into your hands. Stale. It's all they have.";
      R.journal.push("Let runaways go.");
      window.tsCleanse?.(1, "You let the runaways go");
      if (BY().freed >= 2) { setMem("buyers", { last: "freed" }); const st = cur(); if (st && !st.done) { st.failed = true; } run("buyers").failed = true; R.journal.push("The buyers' commission is over: too many got away."); }
    }
    tick();
    JOBS.buyers1.stop(a);
  };
  JOBS.buyers2 = {
    ...bcommon(2), name: "The Witness", goal: 1,
    text: "A ferryman who saw Helion's camp burn waits at the crossing marked on your map, under the Watch's protection. Bring him in, or warn him.",
    pay: "160 gold, +1 Corruption · or warn him (he tells you what he saw)",
    accept() { begin("buyers", 2); mark(3, 8, "event", { tsJob: "buyers2", tsJobMark: { icon: "⛓", name: "The Witness", title: "A ferryman who saw the camp burn" } }); },
    progress: () => (BY().witness ? 1 : 0),
    stop(a) {
      if (a.tsJobText) return scene(BA.ferry, "THE FERRY", "The Witness", [a.tsJobText], cont);
      scene(BA.ferry, "THE FERRY", "The Witness", [
        "An old ferryman sits on his flat-bottomed boat, mending a net. Two men of the Faraday Watch lean on their halberds nearby. Bored. Picking their teeth.",
        "\"I saw it burn,\" he tells anyone who'll listen. \"Helion's camp. The grey cloaks went in with cages and came out full. I'll tell the council. I'll tell anyone.\"",
      ], `<button class="primary" onclick="tsBuyersWitness('take')">Take him · fight the Watch for him</button><button onclick="tsBuyersWitness('warn')">Warn him · the buyers are done with you; +1 evidence</button>`);
    },
    encounter: () => ({ name: "The Watch at the Ferry", hp: 30 + 10 * R.act, plan: [["ts_watch_guard", "ts_watch_guard"], wave(2), ["ts_watch_guard"].concat(wave(1)), wave(2)], rule: "The Faraday Watch protects the witness. They won't give him up.", kind: "watch" }),
    won() { BY().witness = "taken"; },
    reward() {
      if (BY().witness !== "taken") return;
      R.gold += (window.tsIronPay ? window.tsIronPay(160) : 160); corrupt(1);
      R.journal.push("Took the ferryman for the buyers.");
      advance("buyers", 2);
    },
  };
  window.tsBuyersWitness = function (k) {
    const a = R?.active;
    if (a?.tsJob !== "buyers2" || a.tsJobText) return;
    if (k === "take") { a.type = "battle"; a.tsJobFight = true; a.encounter = null; save(); return beginBattle(); }
    BY().witness = "warned";
    evidence(1);
    run("buyers").failed = true;
    setMem("buyers", { last: "freed" });
    quietEnd();
    a.tsJobText = "You tell him who's coming. He pushes off into the current without a word. From the middle of the river he shouts it back to you. The names of the cloaks. The number of the cages. The price per head. You write it all down.";
    R.journal.push("Warned the ferryman. He told you what he saw.");
    window.tsCleanse?.(1, "You warned the ferryman");
    tick();
    JOBS.buyers2.stop(a);
  };
  T.ts_own_page = { name: "Your Own Page", rare: true, eventOnly: true, text: "You belong to no one. Gain 1 extra energy on the first turn of each battle." };
  PORTRAIT_ART.t_ts_own_page = BA.page;
  JOBS.buyers3 = {
    ...bcommon(3), name: "The Ledger", goal: 1,
    text: "The Grey Factor waits with the buyers' ledger at the stop marked on your map. There's a page in it with your name.",
    pay: "Buy your page (150 gold), sell someone in your place, or burn the ledger",
    accept() { begin("buyers", 3); mark(3, 8, "event", { tsJob: "buyers3", tsJobMark: { icon: "⛓", name: "The Grey Factor", title: "The buyers' ledger" } }); },
    progress: () => (BY().ledger ? 1 : 0),
    stop(a) {
      if (a.tsJobText) return scene(BA.ledger, "THE LEDGER", "Your Own Page", [a.tsJobText], cont);
      const sell = R.deck.map((id, i) => [id, i]).filter(([id]) => C[id]?.type === "unit").sort((x, y) => (C[y[0]].cost || 0) - (C[x[0]].cost || 0))[0];
      a.tsSell = sell ? sell[0] : null;
      scene(BA.ledger, "THE LEDGER", "Your Own Page", [
        "The Grey Factor opens the ledger on a barrel head. Names. Prices. Dates. A small, neat hand. He turns to a page near the back. Taps it with one grey finger. Tap. Tap.",
        prisoner() ? "Your name. Your price. And beside it, in red: ESCAPED. RECLAIM." : "Your name, and your company's. A price, already agreed. A date, left blank.",
        "\"Everyone is in the book,\" he says. \"Everyone. But a page can be bought. Or a name can be changed. I'm a reasonable man.\"",
      ], `<button class="primary" ${R.gold >= 150 ? "" : "disabled"} onclick="tsBuyersLedger('buy')">Buy your page · 150 gold: Your Own Page (rare trinket)</button>` +
        (a.tsSell ? `<button onclick="tsBuyersLedger('sell')">Write ${esc(C[a.tsSell].name)} in instead · 200 gold, +2 Corruption, and the card is gone</button>` : "") +
        `<button onclick="tsBuyersLedger('burn')">Burn the ledger · fight the Grey Factor and his cloaks</button>`);
    },
    encounter: () => ({ name: "The Grey Factor", hp: 40 + 10 * R.act, plan: [["ts_greycloak", "ts_greyknife"], ["ts_greycloak"].concat(wave(1)), ["ts_greyfactor", "ts_greyknife"], wave(2)], rule: "The buyers' own. They don't speak, and they don't stop.", kind: "greycloaks" }),
    won() {
      BY().ledger = "burned";
      giveT("ts_ledger_ashes");
      setMem("buyers", { last: "burned", burned: (mem("buyers").burned || 0) + 1 });
      R.journal.push("Burned the buyers' ledger, and every page in it.");
    },
    reward() { advance("buyers", 3); },
  };
  window.tsBuyersLedger = function (k) {
    const a = R?.active;
    if (a?.tsJob !== "buyers3" || a.tsJobText || BY().ledger) return;
    if (k === "burn") { a.type = "battle"; a.tsJobFight = true; a.encounter = null; save(); return beginBattle(); }
    if (k === "buy") {
      if (R.gold < 150) return;
      R.gold -= 150; BY().ledger = "bought"; giveT("ts_own_page");
      setMem("buyers", { last: "bought" });
      a.tsJobText = "He tears the page out along the binding. Very carefully. Hands it to you. \"You belong to no one now,\" he says. \"Until someone writes you in again.\"";
      R.journal.push("Bought your own page out of the buyers' ledger.");
    } else {
      const i = R.deck.indexOf(a.tsSell);
      if (i < 0) return;
      const nm = C[a.tsSell].name;
      R.deck.splice(i, 1); R.gold += (window.tsIronPay ? window.tsIronPay(200) : 200); corrupt(2); BY().ledger = "sold";
      setMem("buyers", { last: "sold" });
      a.tsJobText = `He crosses out your name and writes ${nm} in above it. Same neat hand. The grey cloaks come for them at dusk. You hear them ask for you. Once.`;
      R.journal.push(`Wrote ${nm} into the buyers' ledger in your place.`);
    }
    tick();
    JOBS.buyers3.stop(a);
  };

  /* ════════ The Keeper: the bell jobs ════════
     Strange small jobs from the man behind the bar (Orsound, though he won't say so yet).
     Ids stay "reiner…" so older saves keep their progress. */
  const RA = {
    reiner: "assets/80cab172c184.webp", // the Keeper's Horned Boar portrait (16-story.js)
    reeds: "assets/8a892751a181.webp", shrine: "assets/6881caf8f82b.webp", crack: "assets/3923c8c2f525.webp",
    clapper: "assets/d46e88bce45f.webp", toll: "assets/df80d6f82f95.webp", tongue: "assets/ffa6616d38cf.webp",
  };
  PATRONS.reiner = { name: "The Keeper", chain: "The Bell Jobs" };
  const RE = () => (R.tsReinerJob ||= {});
  const reinerQuote = (n) => {
    const m = mem("reiner");
    if (n === 1) {
      if (m.tolled) return `“You rang it for me${m.tolled > 1 ? ", more than once" : ""}. I heard it from behind this bar. Every loop I hear it a little less. There's a clapper in the reeds again, captain.”`;
      if (m.last === "silent") return "“You left it silent last time. That's alright. Everyone does, at first. There's a clapper in the reeds. Go on. No charge for the job. That should tell you something.”";
      return "“There's a bell clapper in the reeds past the ford. Bring it to me. Don't ask why an innkeeper wants a clapper. I don't ask why you want my ale.”";
    }
    return n === 2 ? "“There's a shrine on the road with a bell nobody rings. Ring it. Hold it while it rings. You'll see.”" : "“One more. Where the ground cracked, the night Helion sold his camp. Ring it there. Please. I don't say please. Ask Reiner.”";
  };
  const rcommon = (n) => ({
    patron: "reiner", patronName: "The Keeper, behind the bar", stage: n, art: RA.reiner,
    label: `THE BELL JOBS · ${["I", "II", "III"][n - 1]}`,
    quote: () => reinerQuote(n),
    chain: n === 1 ? "A chain of three. Strange jobs, small pay, and they matter more than they should." : n === 2 ? "Part two of three." : "The last toll.",
    fail() { failed("reiner"); },
  });
  T.ts_reed_clapper = { name: "The Reed Clapper", rare: true, eventOnly: true, text: "In every battle, the first enemy unit to take the field skips its first attack." };
  T.ts_orsound_toll = { name: "The Toll of Orsound", rare: true, eventOnly: true, text: "At the start of turn 3 of every battle, the bell tolls: 2 damage to every enemy unit." };
  T.ts_orsound_tongue = { name: "Orsound's Tongue", rare: true, eventOnly: true, text: "Gain 1 extra energy on the first turn of each battle, and heal 3 after every battle you win." };
  PORTRAIT_ART.t_ts_reed_clapper = RA.clapper;
  PORTRAIT_ART.t_ts_orsound_toll = RA.toll;
  PORTRAIT_ART.t_ts_orsound_tongue = RA.tongue;
  TS_EVENTS.on("battle:rendered", () => {
    if (!B || !R?.trinkets?.includes("ts_reed_clapper") || B.tsClapper) return;
    const f = (B.foes || []).find((x) => x.hp > 0);
    if (!f) return;
    B.tsClapper = true;
    f.tsQuiet = B.turn;
    addLog("THE REED CLAPPER rings once. " + (C[f.id]?.name || "The first enemy") + " stands still and listens.");
  });
  TS_EVENTS.on("turn:start", () => {
    if (!B) return;
    const has = (id) => R?.trinkets?.includes(id);
    if (B.turn === 1 && has("ts_orsound_tongue")) { B.energy++; addLog("ORSOUND'S TONGUE: +1 energy."); }
    if (B.turn === 1 && has("ts_own_page")) { B.energy++; addLog("YOUR OWN PAGE: +1 energy."); }
    if (B.turn === 3 && has("ts_orsound_toll")) {
      const live = (B.foes || []).filter((f) => f.hp > 0);
      live.forEach((f) => tsDamageUnit(f, 2));
      if (live.length) addLog("THE TOLL OF ORSOUND: the bell tolls. 2 damage to every enemy unit.");
    }
  });
  TS_EVENTS.on("battle:won", () => { if (R?.trinkets?.includes("ts_orsound_tongue")) R.hp = Math.min(R.max, R.hp + 3); });
  JOBS.reiner1 = {
    ...rcommon(1), name: "A Clapper in the Reeds", goal: 1,
    // these jobs give away who the Keeper is, so he only asks a captain who has already been told (chapter 9)
    ok: () => !!window.tsChapterUnlocked?.(9, true),
    text: "Find the bell clapper in the reeds, at the stop marked on your map, and bring it back.",
    pay: "The Reed Clapper (rare trinket)",
    accept() { begin("reiner", 1); mark(3, 8, "event", { tsJob: "reiner1", tsJobMark: { icon: "🔔", name: "The Reeds", title: "A bell clapper, somewhere in the reeds" } }); },
    progress: () => (RE().clapper ? 1 : 0),
    stop(a) {
      if (a.tsJobText) return scene(RA.reeds, "THE REEDS", "A Clapper in the Reeds", [a.tsJobText], cont);
      scene(RA.reeds, "THE REEDS", "A Clapper in the Reeds", [
        "Past the ford the river spreads out into reeds and black water. Stinks of rot. Half sunk in it, a little shrine without a roof. In the mud at its door, a bronze clapper as long as your arm.",
        "When you lift it, it's warm. For a moment you'd swear you hear a bell. Very far away. And a cloth going round and round inside a glass.",
      ], `<button class="primary" onclick="tsReinerJob('take')">Take it to the Keeper · The Reed Clapper</button><button onclick="tsReinerJob('leave')">Leave it in the mud · the Keeper offers no more jobs this run</button>`);
    },
    reward() { advance("reiner", 1); },
  };
  JOBS.reiner2 = {
    ...rcommon(2), name: "The Silent Shrine", goal: 1,
    text: "A shrine on the road has a bell nobody rings. It's marked on your map. Ring it, and hold the shrine while it rings.",
    pay: "The Toll of Orsound (rare trinket)",
    accept() { begin("reiner", 2); mark(3, 8, "event", { tsJob: "reiner2", tsJobMark: { icon: "🔔", name: "The Silent Shrine", title: "A bell nobody rings" } }); },
    progress: () => (RE().shrine ? 1 : 0),
    stop(a) {
      if (a.tsJobText) return scene(RA.shrine, "THE SILENT SHRINE", "The Silent Shrine", [a.tsJobText], cont);
      scene(RA.shrine, "THE SILENT SHRINE", "The Silent Shrine", [
        "A roadside shrine. A bell in its little tower. A rope hanging down, untouched for years. Every pilgrim on the road walks past it, eyes on the ground.",
        "Somewhere behind the hill, you hear sandals on stone. Ca'lestra's monks don't like bells.",
      ], `<button class="primary" onclick="tsReinerJob('ring')">Ring the bell · hold the shrine until it stops (turn 5)</button><button onclick="tsReinerJob('leave')">Leave it silent · the Keeper offers no more jobs this run</button>`);
    },
    encounter: () => ({ name: "Ca'lestra's Monks", hp: 50 + 12 * R.act, plan: [wave(2), wave(2), wave(3), wave(3)], rule: "The bell is ringing: hold the shrine until it stops, at the start of turn 5.", kind: "monks", tsHold: 5 }),
    won() { RE().shrine = true; giveT("ts_orsound_toll"); R.journal.push("Rang the bell at the silent shrine, and held it while it rang."); },
    reward() { advance("reiner", 2); },
  };
  JOBS.reiner3 = {
    ...rcommon(3), name: "The Last Toll", goal: 1,
    text: "Go to the place where the ground cracked, the night Helion sold his camp. It's marked on your map. Ring the last toll there.",
    pay: "Ring it: Orsound's Tongue (rare trinket) · or let it lie: +8 maximum health",
    accept() { begin("reiner", 3); mark(4, 9, "event", { tsJob: "reiner3", tsJobMark: { icon: "🔔", name: "The Cracked Ground", title: "Where the ground cracked open" } }); },
    progress: () => (RE().toll ? 1 : 0),
    stop(a) {
      if (a.tsJobText) return scene(RA.crack, "THE CRACKED GROUND", "The Last Toll", [a.tsJobText], cont);
      scene(RA.crack, "THE CRACKED GROUND", "The Last Toll", [
        "The ground here is split open. A long black crack across the field where Helion's camp stood. Grass won't grow near it. The air hums.",
        "You put the clapper to the edge of the crack. It shivers in your hands. Like something below is listening.",
        "Then you hear him. Clearly. Like he's standing next to you, not in a bar three days' ride away. \"Ring it. Please. I'm so tired of the quiet.\"",
      ], `<button class="primary" onclick="tsReinerJob('toll')">Ring the last toll · Orsound's Tongue</button><button onclick="tsReinerJob('lie')">Let it lie · the silence settles on you (+8 maximum health)</button>`);
    },
    reward() { advance("reiner", 3); },
  };
  window.tsReinerJob = function (k) {
    const a = R?.active, j = a?.tsJob;
    if (!/^reiner/.test(j || "") || a.tsJobText) return;
    if (k === "leave") {
      run("reiner").failed = true;
      setMem("reiner", { last: "silent" });
      const st = cur(); if (st && !st.done) st.failed = true;
      a.tsJobText = "You leave it. On the way back to the road you can't shake the feeling that someone, somewhere, has stopped drying a glass.";
      R.journal.push("Left the Keeper's job undone.");
    } else if (k === "take") {
      RE().clapper = true; giveT("ts_reed_clapper");
      a.tsJobText = "You wrap the clapper in a cloak. It hums against your back all the way to the road. The Keeper will want it. You keep it a little longer first.";
      R.journal.push("Took the bell clapper out of the reeds.");
    } else if (k === "ring") { a.type = "battle"; a.tsJobFight = true; a.encounter = null; save(); return beginBattle(); }
    else if (k === "toll") {
      RE().toll = true; giveT("ts_orsound_tongue");
      setMem("reiner", { last: "tolled", tolled: (mem("reiner").tolled || 0) + 1 });
      a.tsJobText = "You ring it. The sound goes down into the crack and keeps going. Deeper than the ground should go. Something below answers. Very faint. The way a voice answers in a dream. When you take your hand away, your tongue tastes of bronze.";
      R.journal.push("Rang the last toll at the cracked ground. Something answered.");
      window.tsCleanse?.(2, "The last toll rang the iron out of you");
    } else if (k === "lie") {
      RE().toll = "silent"; R.max += 8; R.hp += 8;
      setMem("reiner", { last: "silent" });
      a.tsJobText = "You put the clapper down beside the crack and walk away. The silence follows you a while. Soft. Heavy. Like snow. You feel stronger in it. You don't like that you do.";
      R.journal.push("Let the last toll lie.");
    }
    tick();
    JOBS[j].stop(a);
  };
  window.tsContractsArt = ART;
})();
/* ── end ts-contracts-v2 ── */
