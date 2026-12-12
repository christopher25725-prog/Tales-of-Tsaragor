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
    stravos: "assets/0d46b19671cb.webp",
    hask: "assets/3d3473c8d8dc.webp",
    trail: "assets/e5069d075c72.webp",
    meet: "assets/e42d9ebee1de.webp",
    ashes: "assets/e0419fe26faa.webp",
  };
  window.tsStorySpeakers = window.tsStorySpeakers || {};
  // Stravos had only a mark until now: give him his portrait everywhere he speaks
  window.tsStorySpeakers.stravos = { ...(window.tsStorySpeakers.stravos || { name: "Stravos of Riverside", sub: "carpet and tapestry merchant" }), img: ART.stravos, zoom: true };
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

  window.tsContractsArt = ART;
})();
/* ── end ts-contracts-v2 ── */
