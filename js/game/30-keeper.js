/* Tales of Tsaragor — js/game/30-keeper.js
   The Keeper's tab (2026-12-12). Part 30, loads after 29-boar.js.

   Every run ends with the Keeper chalking tales on your tab: one for coming back, one per
   act finale you beat, one per happening on your road, two more for a win. Tales buy
   things that stay bought (story.tab): no stat boosts, only things that open up the world.

   The catalogue is window.tsKeeperItems: { id, shelf, name, text, cost, ok?, art? }.
   Later parts add their own shelves (cards, patron cards, starting swaps, trophies,
   road stops, card backs, songs). This part adds the first one:

   A bed for a guest → useful guests. One guest from the wall rides with you for a run,
   each with something from their own story. If the run is lost, they're away from the
   wall for two runs. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const hist = () => (Array.isArray(M?.history) ? M.history : []);
  const dev = () => document.body.classList.contains("ts-dev-active");
  const real = () => R && !R.tsPrologue && !dev();

  /* ════════ tales ════════ */
  function tales() {
    const st = story();
    if (st.tales) return st.tales;
    // a returning company already has a few stories to its name
    const start = Math.min(20, hist().length * 2);
    const t = { have: start, total: start, last: 0 };
    setStory((s) => { s.tales = t; });
    return t;
  }
  const addTales = (n) => setStory((s) => { const t = s.tales || tales(); s.tales = { ...t, have: t.have + n, total: t.total + n, last: n }; });
  const owned = (id) => !!story().tab?.[id];
  window.tsTales = () => tales().have;
  window.tsTabOwned = owned;

  function earned(win) {
    const finales = win ? 3 : R.act || 0;
    const haps = (R.tsHap || []).length;
    return { n: 1 + finales + haps + (win ? 2 : 0), finales, haps, win };
  }
  TS_EVENTS.on("run:ending", ({ win, dev: d } = {}) => {
    if (d || !R || R.tsPrologue || dev() || R.tsTalesCounted) return;
    R.tsTalesCounted = true;
    tales();
    const e = earned(!!win);
    addTales(e.n);
    R.tsTalesNote = e;
  });
  TS_EVENTS.on("run:end", () => {
    const e = R?.tsTalesNote;
    const box = document.querySelector("#app .journey-stop article");
    if (!e || !box || box.querySelector(".tsk-note")) return;
    const why = ["coming back", e.finales && `${e.finales} act finale${e.finales > 1 ? "s" : ""}`, e.haps && `${e.haps} strange road${e.haps > 1 ? "s" : ""}`, e.win && "a win"].filter(Boolean).join(", ");
    box.insertAdjacentHTML("beforeend", `<p class="tsk-note">✎ The Keeper chalks ${e.n} tale${e.n > 1 ? "s" : ""} on your tab (${esc(why)}). You have ${tales().have}.</p>`);
  });

  /* ════════ the catalogue ════════ */
  const ITEMS = (window.tsKeeperItems ??= []);
  ITEMS.push({
    id: "bed", shelf: "Upstairs", cost: 6, name: "A bed for a guest",
    text: "I make up the spare room. One guest from the wall can ride with you each run, and bring something from their own story.",
  });
  window.tsKeeperBuy = function (id) {
    const it = ITEMS.find((x) => x.id === id);
    if (!it || owned(id) || tales().have < it.cost || (it.ok && !it.ok())) return;
    setStory((s) => { s.tab = { ...(s.tab || {}), [id]: Date.now() }; s.tales = { ...s.tales, have: s.tales.have - it.cost }; });
    it.bought?.();
    window.toast?.(`${it.name} · on your tab`);
    window.tsCheckAchievements?.();
    window.tsKeeperTab(id);
  };

  /* ════════ useful guests ════════ */
  const ST = () => story();
  const GUESTS = {
    anders: {
      name: "Anders", happening: "anders",
      ok: () => ST().anders?.fate === "spared",
      img: () => CARD_ART.ts_anders,
      boon: "He joins your deck with his ring of keys, and opens a locked cellar in every act: gold and a rare card, but something always follows you through.",
      line: [["anders", "Got my keys. Got my bottle. Water, I mean. It's water."]],
      apply() {
        R.deck.push("ts_anders");
        R.tsAnders = { with: true, cloaks: true, guest: true };
        const ev = (R.route || []).slice(1, 6).flat().filter((n) => n.type === "event" && !n.done && !n.dstop && !n.mercenary && !n.tsBrakkus && !n.tsAnders);
        const n = rnd(ev);
        if (n) n.tsCellar = true;
      },
    },
    tigress: {
      name: "Tigress", happening: "tigress",
      ok: () => (ST().tigress?.beaten || 0) > 0,
      img: () => CARD_ART.ts_tigress,
      boon: "She joins your company for the run. The beast goes where the food is.",
      line: [["tigress", "The beast is hungry. Point it at something."]],
      apply() { R.deck.push("ts_tigress"); },
    },
    messenger: {
      name: "The Messenger", happening: "messenger",
      ok: () => !!ST().messenger?.done,
      img: () => CARD_ART.ts_courier,
      boon: "He carries one last order: the fog over Act I lifts, and the Courier rides with you.",
      line: [["messenger", "One more letter. Mine, this time. Here's the road ahead, as it's going to be."]],
      apply() {
        R.deck.push("ts_courier");
        (R.route || []).flat().forEach((n) => (n.fog = false));
      },
    },
    gravedigger: {
      name: "The Gravedigger", happening: "gravedigger",
      ok: () => !!ST().gravedigger?.met && !ST().gravedigger?.buried,
      img: () => window.tsGravediggerArt?.digger,
      boon: "He digs one grave before you leave town. Bury a card from your starting deck, and someone who rode with you in an earlier loop rises in its place, Forsaken, with Rise.",
      line: [["gravedigger", "One grave before you go. Somebody's been waiting."]],
      apply() { R.tsGuestGrave = { who: graveName() }; },
    },
    shep_pilgrims: {
      name: "A freed pilgrim",
      ok: () => (ST().shepherd?.freed || []).some((id) => C[id]),
      img: () => { const f = (ST().shepherd?.freed || []).filter((id) => C[id]); return CARD_ART[f[f.length - 1]]; },
      boon: "One of the pilgrims you freed from the Shepherd joins your company. They'd rather walk with you than sit and listen to the bell.",
      line: [["narrator", "One of the freed pilgrims is waiting at the door with a pack. Doesn't ask. Just falls in behind the company."]],
      apply() {
        const f = (ST().shepherd?.freed || []).filter((id) => C[id]);
        if (f.length) R.deck.push(rnd(f));
      },
    },
  };
  const awayFor = (k) => Math.max(0, (ST().guestAway?.[k] || 0) - hist().length);
  const invitable = () => Object.entries(GUESTS).filter(([k, g]) => { try { return g.ok(); } catch (e) { return false; } });
  window.tsKeeperGuests = GUESTS;

  // hide guests who are away from the wall
  const list = window.tsBoarGuestList || [];
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    list[i] = () => { const g = f(); return g && GUESTS[g.key] && awayFor(g.key) ? null : g; };
  }
  // keep the guest's own happening off the road while they ride with you
  for (const [k, g] of Object.entries(GUESTS)) {
    const H = window.TS_HAPPENINGS?.[g.happening];
    if (!H) continue;
    const prev = H.ok;
    H.ok = () => ST().guestNext !== k && (!prev || prev());
  }

  window.tsKeeperInvite = function (k) {
    if (!owned("bed") || !GUESTS[k] || awayFor(k)) return;
    setStory((s) => { s.guestNext = s.guestNext === k ? null : k; });
    window.tsKeeperTab("guests");
  };

  TS_EVENTS.on("run:start", () => {
    const k = ST().guestNext, g = GUESTS[k];
    if (!real() || !g || !owned("bed")) return;
    setStory((s) => { s.guestNext = null; });
    let ok = false;
    try { ok = g.ok(); } catch (e) {}
    if (!ok || awayFor(k)) return;
    g.apply();
    R.tsGuest = k;
    if (typeof discover === "function") R.deck.forEach((id) => discover(baseCardId(id)));
    R.journal.push(`${g.name} rode out with you from the Horned Boar.`);
    R.tsGuestHello = true;
    save();
  });
  TS_EVENTS.on("map:shown", () => {
    if (!R?.tsGuestHello) return;
    R.tsGuestHello = false;
    const g = GUESTS[R.tsGuest];
    (window.tsWhenDialogueIdle || ((f) => setTimeout(f, 800)))(() => say(g.line, () => { if (R.tsGuestGrave && !R.tsGuestGrave.done) graveModal(); }));
  });
  TS_EVENTS.on("run:ending", ({ win, dev: d } = {}) => {
    const k = R?.tsGuest;
    if (d || dev() || !k || win || R.tsGuestCounted) return;
    R.tsGuestCounted = true;
    setStory((s) => { s.guestAway = { ...(s.guestAway || {}), [k]: hist().length + 3 }; });
  });
  TS_EVENTS.on("run:ending", ({ win, dev: d } = {}) => {
    if (d || dev() || !win || !R?.tsGuest) return;
    setStory((s) => { s.guestWins = (s.guestWins || 0) + 1; });
  });

  /* the Gravedigger's grave before you go */
  function graveName() {
    const inDeck = new Set((R.deck || []).map(baseCardId));
    const names = (ST().gravedigger?.names || []).filter((id) => C[id] && !inDeck.has(id));
    if (names.length) return rnd(names.slice(0, 6));
    const mine = (window.tsEliteRoster || []).filter((e) => C[e.card] && !inDeck.has(e.card) && M?.tsHeroes?.[e.id] === "recruited");
    return mine.length ? rnd(mine).card : null;
  }
  function graveModal() {
    const gr = R?.tsGuestGrave, who = gr?.who;
    if (!gr || gr.done) return;
    const pool = R.deck.map((id, i) => [id, i]).filter(([id]) => C[id]?.type === "unit" && !C[id].token);
    if (!who || !C[who] || !window.tsRegisterRisen || !pool.length) {
      gr.done = true;
      return say([["gravedigger", "Nobody's name on it yet. There will be. Go on."]]);
    }
    window.__tsGuestGrave = pool.map((p) => p[1]);
    modal(
      `<h2>One grave before you go</h2><p>The marker says ${esc(C[who].name.toUpperCase())}. "Something of equal weight goes in," he says, "and they come out."</p>` +
        `<div class="grid">${pool.map(([id, i]) => `<button type="button" class="unit-button" onclick="tsKeeperGrave(${i})">${card(id)}</button>`).join("")}</div>` +
        `<div class="actions"><button onclick="tsKeeperGrave(-1)">Let them rest</button></div>`,
      true,
    );
  }
  window.tsKeeperGrave = function (i) {
    const gr = R?.tsGuestGrave, ok = window.__tsGuestGrave;
    window.__tsGuestGrave = null;
    closeModal();
    if (!gr || gr.done) return;
    gr.done = true;
    if (i < 0 || !ok?.includes(i) || !R.deck[i]) {
      R.journal.push("The Gravedigger filled the grave back in. They'll keep.");
      save();
      return;
    }
    const gone = R.deck[i], k = window.tsRegisterRisen(gr.who);
    R.deck.splice(i, 1);
    R.deck.push(k);
    if (typeof discover === "function") discover(gr.who);
    R.journal.push(`Buried ${C[gone].name} at the edge of town. ${C[gr.who].name} rose from the Gravedigger's grave.`);
    save();
    say([["narrator", `${C[gone].name} goes into the ground, and ${C[gr.who].name} climbs out, grey with river clay.`], ["gravedigger", "Look after this one. I'm running out of ground."]]);
    if (screen === "map") try { map(); } catch (e) {}
  };

  /* ════════ the tab, at the bar ════════ */
  const SHELF_INTRO = (window.tsKeeperShelfIntro ??= {});
  SHELF_INTRO["Patrons' cards"] = "Two cards from each patron's work. See a patron's work through once, finished or ended your own way, and their set goes on sale. Once bought, the cards can turn up on the road like the Regulars.";
  SHELF_INTRO["The company chest"] = "The Keeper keeps a chest for each company. Put a company's old kit on your tab and it rides out in that company's starting deck, in place of one Measured Strike.";
  SHELF_INTRO["The Regulars"] = "Cards from the Boar's own regulars. Once one is on your tab, it can turn up in card rewards and with merchants, for any company.";
  window.tsKeeperTab = function (focus) {
    const t = tales(), st = ST();
    const shelves = [...new Set(ITEMS.map((x) => x.shelf))];
    const item = (it) => {
      const have = owned(it.id), open = !it.ok || it.ok(), can = t.have >= it.cost && open, cs = cardsOf(it);
      return `<div data-id="${esc(it.id)}" class="tsk-item ${have ? "owned" : ""} ${cs.length ? "tsk-carditem" : ""} ${cs.length > 1 ? "tsk-set" : ""} ${open ? "" : "locked"}">${cs.length ? `<div class="tsk-card">${cs.map((id) => card(id)).join("")}</div>` : it.art ? `<img src="${esc(it.art)}" alt="">` : ""}<div><b>${esc(it.name)}</b><p>${esc(it.text)}</p></div>` +
        (have ? (it.toggle ? it.toggle() : `<span class="tsk-owned">On your tab ✓</span>`) : open ? `<button ${can ? "" : "disabled"} onclick="tsKeeperBuy('${it.id}')">${it.cost} tales</button>` : `<span class="tsk-owned tsk-lock">🔒 ${esc(it.lock || "Not yet")}</span>`) + `</div>`;
    };
    let guests = "";
    if (owned("bed")) {
      const inv = invitable();
      guests = `<h3>A guest for the road</h3><p class="tsk-intro">The spare room's made up. Ask one guest to ride with you on the next run. Lose the run, and they'll be away from the wall for a while.</p>` +
        (inv.length
          ? `<div class="tsk-guests">${inv.map(([k, g]) => {
              const away = awayFor(k), on = st.guestNext === k, img = g.img?.();
              return `<div class="tsk-guest ${on ? "on" : ""} ${away ? "away" : ""}">${img ? `<span class="tsk-face" style="background-image:url('${esc(img)}')"></span>` : ""}<div><b>${esc(g.name)}</b><p>${esc(g.boon)}</p></div>` +
                (away ? `<span class="tsk-owned">Away · back in ${away} run${away > 1 ? "s" : ""}</span>` : `<button onclick="tsKeeperInvite('${k}')">${on ? "Riding with you ✓" : "Ask them along"}</button>`) + `</div>`;
            }).join("")}</div>`
          : `<p class="tsk-intro">Nobody on the wall yet who can travel. Strange things happen on the road. Some of them end up here.</p>`);
    }
    modal(
      `<div class="tsk-tab"><small>THE HORNED BOAR · AT THE BAR</small><h2>The Keeper's Tab</h2>` +
        `<p class="tsk-intro">"Everyone who comes back has a story. I write them down. Some of them, I'll take as payment."</p>` +
        `<p class="tsk-count">✎ ${t.have} tale${t.have === 1 ? "" : "s"} on your tab <i>· ${t.total} told in all</i></p>` +
        `<p class="tsk-how">Every run earns tales: 1 for coming back, 1 for each act finale you beat, 1 for each strange road, 2 more for a win.</p>` +
        shelves.map((s) => `<h3>${esc(s)}</h3>${SHELF_INTRO[s] ? `<p class="tsk-intro">${esc(SHELF_INTRO[s])}</p>` : ""}<div class="tsk-items">${ITEMS.filter((x) => x.shelf === s).map(item).join("")}</div>`).join("") +
        guests + `</div>`,
      true,
    );
    if (focus === "guests") document.querySelector("#modal .tsk-guests")?.scrollIntoView?.({ block: "nearest" });
  };

  /* the card at the Boar, under the noticeboard */
  const priorBoar = window.tsBoar;
  window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    try {
      const col = document.querySelector("#app .tsb-boar .tsb-col");
      if (col && !col.querySelector(".tsb-tab")) {
        const t = tales(), g = GUESTS[ST().guestNext];
        const html = `<article class="tsb-card tsb-tab"><small>AT THE BAR</small><h3>The Keeper's Tab</h3><p>✎ ${t.have} tale${t.have === 1 ? "" : "s"} on your tab.${g && owned("bed") ? ` ${esc(g.name)} is riding with you next run.` : ""}</p><button onclick="tsKeeperTab()">Settle up →</button></article>`;
        const board = col.querySelector(".tsb-board");
        if (board) board.insertAdjacentHTML("afterend", html); else col.insertAdjacentHTML("beforeend", html);
      }
    } catch (e) { console.error("Keeper's tab:", e); }
    return r;
  };

  /* ════════ the Regulars: Boar cards, found on the road once they're on your tab ════════
     Six cards for any company. Bought one at a time; owned ones can turn up in card rewards
     (one slot, about a third of the time) and with merchants (about half of the visits). */
  const REG = {
    ts_boar_orders: { cost: 5, who: "The Keeper" },
    ts_boar_tankard: { cost: 3, who: "Reiner" },
    ts_boar_bard: { cost: 4, who: "The bard by the fire" },
    ts_boar_dog: { cost: 3, who: "The Keeper's old dog" },
    ts_boar_brawler: { cost: 4, who: "Whoever started it" },
    ts_boar_cobbler: { cost: 4, who: "The cobbler" },
  };
  spell("ts_boar_orders", "Last Orders", 2, "Ready all allied units. They gain +1 Attack this turn.", "rwSpell", "supplies", { target: "none", rw: { ops: [["readyAllies"], ["tempAllies", 1]] }, rare: true, tsBoar: true });
  spell("ts_boar_tankard", "Reiner's Tankard", 0, "Heal your captain for 3 and draw a card.", "rwSpell", "supplies", { target: "none", rw: { ops: [["healCaptain", 3], ["draw", 1]] }, uncommon: true, tsBoar: true });
  troop("ts_boar_bard", "The Boar's Bard", 2, 1, 3, "vow", "support", { uncommon: true, tsBoar: true, text: "Deploy: adjacent allies gain +1 Attack.", rw: { deploy: [["atkAdj", 1]] } });
  troop("ts_boar_dog", "The Keeper's Dog", 1, 2, 2, "hound", "beast", { beast: true, guard: true, tsBoar: true, text: "Guard. Death: heal your captain for 2.", rw: { death: [["healCaptain", 2]] } });
  troop("ts_boar_brawler", "Barroom Brawler", 3, 3, 3, "soldier", "infantry", { entry: "ready", uncommon: true, tsBoar: true, text: "Charge. Deploy: deal 1 damage to every enemy unit.", rw: { deploy: [["hitFoes", 1]] } });
  troop("ts_boar_cobbler", "The Cobbler", 2, 1, 4, "soldier", "support", { uncommon: true, tsBoar: true, text: "Deploy: give all other allies 1 Armor.", rw: { deploy: [["armorAllies", 1]] } });
  Object.assign(CARD_ART, {
    ts_boar_orders: "assets/34aa7b937c9a.webp", ts_boar_tankard: "assets/a814f3900745.webp", ts_boar_bard: "assets/81ac34d5759f.webp",
    ts_boar_dog: "assets/e08a79808e31.webp", ts_boar_brawler: "assets/db9a48133ead.webp", ts_boar_cobbler: "assets/e213d76a8ae7.webp",
  });
  Object.assign(CARD_LORE, {
    ts_boar_orders: "I ring the bell. Every mercenary in the room is on their feet before it stops. Half of them still holding their cups.",
    ts_boar_tankard: "Reiner has never once washed it. Says the taste is the point. You can smell the point from the door.",
    ts_boar_bard: "Never been on the road. His songs about it are better than the real thing. Cost less, too.",
    ts_boar_dog: "He doesn't like you. He'll still bite whoever comes for you.",
    ts_boar_brawler: "Nobody remembers who threw the first chair. Everybody remembers who threw the last one. I remember who paid for them. Nobody.",
    ts_boar_cobbler: "Forty pairs of boots. Not one paid for. He follows the company to collect. Smells of glue.",
  });
  const regShelf = { ts_boar_orders: "Last Orders", ts_boar_tankard: "Reiner's Tankard", ts_boar_bard: "The Boar's Bard", ts_boar_dog: "The Keeper's Dog", ts_boar_brawler: "Barroom Brawler", ts_boar_cobbler: "The Cobbler" };
  for (const [id, r] of Object.entries(REG))
    ITEMS.push({
      id: "reg:" + id, shelf: "The Regulars", cost: r.cost, name: regShelf[id], card: id,
      text: r.who + ".",
      get art() { return CARD_ART[id]; },
      bought() { if (typeof discover === "function") discover(id); },
    });

  /* ════════ patron cards: a set of two per patron, once you've seen their work through ════════ */
  const gold = (n) => { if (R && n) { R.gold += n; window.addLog?.(`+${n} gold.`); } };
  const CUSTOM = (window.TS_RW_CUSTOM ??= {});
  CUSTOM.tsGold = (ctx, n) => gold(n);
  CUSTOM.tsIfKilledGold = (ctx, n) => ctx.target && ctx.target !== "commander" && ctx.target.hp <= 0 && gold(n);
  // Stravos
  spell("ts_pat_book", "Stravos's Account Book", 1, "Draw 2 cards. Gain 10 gold.", "rwSpell", "supplies", { target: "none", rw: { ops: [["draw", 2], ["custom", "tsGold", 10]] }, uncommon: true, tsPatron: "stravos" });
  troop("ts_pat_deserters", "Brandt's Deserters", 2, 3, 3, "soldier", "infantry", { entry: "ready", tsDesert: true, tsPatron: "stravos", text: "Charge. Desertion." });
  // Wren
  troop("ts_pat_wagonguard", "Wren's Wagon Guard", 3, 2, 6, "soldier", "infantry", { guard: true, tsToll: 1, uncommon: true, tsPatron: "wren", text: "Guard. Toll (1). Death: gain 15 gold.", rw: { death: [["custom", "tsGold", 15]] } });
  spell("ts_pat_seal", "The Factor's Seal", 1, "Give an allied unit 4 Armor and Guard.", "rwSpell", "vow", { target: "ally", rw: { ops: [["armorTarget", 4], ["guardTarget"]] }, tsPatron: "wren" });
  // the Faraday Watch
  spell("ts_pat_warrant", "Ilsa's Warrant", 1, "Deal 3 damage to an enemy unit. If it dies, gain 10 gold.", "rwSpell", "supplies", { target: "foeUnit", rw: { ops: [["hitTarget", 3], ["custom", "tsIfKilledGold", 10]] }, uncommon: true, tsPatron: "watch" });
  troop("ts_pat_crossbow", "Watch Crossbowman", 3, 3, 3, "soldier", "archer", { entry: "archerShot", tsPatron: "watch", text: "Deploy: deal 1 damage to an enemy unit of your choice." });
  // the buyers
  troop("ts_pat_knife", "A Grey Knife for Hire", 2, 3, 2, "soldier", "infantry", { tsSneak: true, tsPatron: "buyers", text: "Sneak." });
  spell("ts_pat_ledger", "The Buyers' Ledger", 1, "Sacrifice an allied unit. Gain 2 energy and draw 2 cards.", "rwSpell", "rites", { target: "ally", rw: { ops: [["sacTarget"], ["draw", 2]] }, uncommon: true, tsPatron: "buyers" });
  // the Keeper's bell jobs (patron id stays "reiner")
  spell("ts_pat_toll", "One Toll Too Many", 3, "Deal 2 damage to every enemy unit. Your captain loses 2 health.", "rwSpell", "rites", { target: "none", rw: { ops: [["hitFoes", 2], ["loseHp", 2]] }, rare: true, tsPatron: "reiner" });
  troop("ts_pat_ringer", "Bell-Ringer of the Old Tower", 2, 1, 5, "vow", "support", { guard: true, tsToll: 2, tsPatron: "reiner", text: "Guard. Toll (2)." });
  Object.assign(CARD_ART, {
    ts_pat_book: "assets/802570327634.webp", ts_pat_deserters: "assets/b7c266e093c1.webp",
    ts_pat_wagonguard: "assets/cab70861c277.webp", ts_pat_seal: "assets/a3ded6998565.webp",
    ts_pat_warrant: "assets/94d735d774d4.webp", ts_pat_crossbow: "assets/9bdd2a765ec6.webp",
    ts_pat_knife: "assets/238f9d80059c.webp", ts_pat_ledger: "assets/63e6fa0090bd.webp",
    ts_pat_toll: "assets/52af15dd6c55.webp", ts_pat_ringer: "assets/493f276e68d0.webp",
  });
  Object.assign(CARD_LORE, {
    ts_pat_book: "Every debt in Riverside, in Stravos's own cramped hand. He keeps finding it again. You keep finding it for him.",
    ts_pat_deserters: "Brandt's men. They'll charge anything. They'll run from anything, too.",
    ts_pat_wagonguard: "Wren pays his guards well. A silver a day. And asks them never to look inside.",
    ts_pat_seal: "Nobody opens a wagon with Wren's seal on it. Nobody who wants to keep working.",
    ts_pat_warrant: "Signed by Ilsa of the Faraday Watch. She doesn't care if they come in standing.",
    ts_pat_crossbow: "The Watch doesn't chase. It waits on the wall, and it doesn't miss twice.",
    ts_pat_knife: "Grey cloak. No lantern. No name. Paid in advance. Never asked twice.",
    ts_pat_ledger: "A name goes in, and something comes out. The buyers' accounts always balance.",
    ts_pat_toll: "The Keeper rang it once, long ago, for everyone. He's been polishing glasses ever since. Hard enough not to hear the echo.",
    ts_pat_ringer: "The tower fell silent before anyone was born. Someone still climbs it every night.",
  });
  const PATRON_SETS = {
    stravos: ["Stravos's papers", ["ts_pat_book", "ts_pat_deserters"], ["stravos", "wren", "burned"]],
    wren: ["Wren's road", ["ts_pat_wagonguard", "ts_pat_seal"], ["delivered", "opened"]],
    watch: ["The Watch's warrant", ["ts_pat_warrant", "ts_pat_crossbow"], ["pell"]],
    buyers: ["The buyers' trade", ["ts_pat_knife", "ts_pat_ledger"], ["burned", "bought", "sold"]],
    reiner: ["The old bell", ["ts_pat_toll", "ts_pat_ringer"], ["tolled", "silent"]],
  };
  const seenThrough = (pid) => {
    const m = window.tsPatronMemory ? window.tsPatronMemory(pid) : {};
    return (m.chains || 0) > 0 || PATRON_SETS[pid][2].includes(m.last);
  };
  window.tsPatronSeenThrough = seenThrough;
  for (const [pid, [name, cards]] of Object.entries(PATRON_SETS))
    ITEMS.push({
      id: "pat:" + pid, shelf: "Patrons' cards", cost: 5, name, cards,
      get text() { return `${window.tsPatrons?.[pid]?.name || pid}. Two cards from their work.`; },
      get lock() { const n = window.tsPatrons?.[pid]?.name; return n ? `See ${n}'s work through once` : "See their work through once"; },
      ok: () => seenThrough(pid),
      bought() { if (typeof discover === "function") cards.forEach((id) => discover(id)); },
    });
  const regs = () => Object.keys(REG).filter((id) => owned("reg:" + id));
  window.tsBoarRegCards = regs;
  // every card on your tab (the Regulars, patron sets) can turn up on the road
  const cardsOf = (it) => it.cards || (it.card ? [it.card] : []);
  const roadCards = () => ITEMS.filter((it) => owned(it.id) && it.road !== false).flatMap(cardsOf).filter((id) => C[id]);
  window.tsTabCards = roadCards;
  const priorChoices = cardChoices;
  window.cardChoices = cardChoices = function (rare) {
    const out = priorChoices.apply(this, arguments);
    try {
      const mine = roadCards().filter((id) => !out.includes(id) && (!rare || C[id].rare));
      if (R && !R.tsPrologue && mine.length && out.length && Math.random() < (window.__tsRegForce ? 1 : 0.33)) out[out.length - 1] = rnd(mine);
    } catch (e) {}
    return out;
  };
  const priorShopReg = window.shop;
  window.shop = shop = function () {
    const r = priorShopReg.apply(this, arguments);
    const a = R?.active;
    if (a?.type === "shop" && Array.isArray(a.stock) && !a.tsRegChecked) {
      a.tsRegChecked = true;
      const mine = roadCards().filter((id) => !a.stock.includes(id));
      if (mine.length && Math.random() < (window.__tsRegForce ? 1 : 0.5)) {
        a.stock.push(rnd(mine));
        save();
        return priorShopReg.apply(this, arguments);
      }
    }
    return r;
  };

  /* ════════ the company chest: one starting card swap per company ════════
     Each company's old kit replaces one Measured Strike in that company's starting deck
     (every captain). Same 4 damage, plus something in the company's own style. It can be
     left at home from the tab (story.kitOff[company]). */
  spell("ts_kit_wings", "Murrow's Standard", 1, "Deal 4 damage to an enemy. Your units gain 1 Armor.", "rwSpell", "vow", { target: "enemy", rw: { ops: [["hitTarget", 4], ["armorAllies", 1]] }, company: 0, tsKit: true, damaging: true });
  spell("ts_kit_plague", "The Fever's Kiss", 1, "Deal 4 damage to an enemy. Heal your captain for 2.", "rwSpell", "rites", { target: "enemy", rw: { ops: [["hitTarget", 4], ["healCaptain", 2]] }, company: 1, tsKit: true, damaging: true });
  spell("ts_kit_forsaken", "An Old Soldier's Blow", 1, "Deal 4 damage to an enemy. If it dies, draw a card.", "rwSpell", "supplies", { target: "enemy", rw: { ops: [["hitTarget", 4], ["custom", "ifKilledDraw", 1]] }, company: 2, tsKit: true, damaging: true });
  spell("ts_kit_beasts", "The Scent of Blood", 1, "Deal 4 damage to an enemy. Ready your beasts.", "rwSpell", "supplies", { target: "enemy", rw: { ops: [["hitTarget", 4], ["readyAllies", "beast"]] }, company: 3, tsKit: true, damaging: true });
  const KITS = ["ts_kit_wings", "ts_kit_plague", "ts_kit_forsaken", "ts_kit_beasts"];
  Object.assign(CARD_ART, { ts_kit_wings: "assets/e988bb4db178.webp", ts_kit_plague: "assets/60f119b7cf2f.webp", ts_kit_forsaken: "assets/6e230e14ac1f.webp", ts_kit_beasts: "assets/56702d47b2e0.webp" });
  Object.assign(CARD_LORE, {
    ts_kit_wings: "The banner Murrow carried at the river. The company keeps it in a chest at the Boar, and takes it out when it matters.",
    ts_kit_plague: "The first fever any of them caught. They speak of it the way other people speak of first love.",
    ts_kit_forsaken: "No style. No flourish. Thirty years of hitting people who needed it.",
    ts_kit_beasts: "The pack smells it before you do. By the time you've struck, they're already running.",
  });
  const kitOn = (c) => owned("kit:" + c) && !story().kitOff?.[c];
  window.tsKitOn = kitOn;
  CO.forEach((co, c) =>
    ITEMS.push({
      id: "kit:" + c, shelf: "The company chest", cost: 6, name: C[KITS[c]].name, cards: [KITS[c]], road: false,
      text: `${co.name}. Replaces one Measured Strike in the starting deck, for every captain.`,
      toggle: () => (kitOn(c) ? `<button class="tsk-on" title="Click to leave it at home" onclick="tsKitToggle(${c})">In the deck ✓</button>` : `<button title="Click to take it along" onclick="tsKitToggle(${c})">Left at home</button>`),
      bought() { if (typeof discover === "function") discover(KITS[c]); },
    }));
  window.tsKitToggle = (c) => { setStory((s) => { s.kitOff = { ...(s.kitOff || {}), [c]: !s.kitOff?.[c] }; }); window.tsKeeperTab(); };
  const priorStart = startingDeck;
  window.startingDeck = startingDeck = function (c, k) {
    const d = priorStart.apply(this, arguments);
    if (!dev() && kitOn(c)) { const i = d.indexOf("strike"); if (i >= 0) d[i] = KITS[c]; }
    return d;
  };

  /* ════════ upgrade paths for the tab's cards: two each, trained at an inn like any company card ════════
     Same format as 07-inn-training-balance.js: unit paths keep the base card's rw hooks unless
     they bring their own (rwReplace). Art per path in PATH_ART (base → [first, second]). */
  const U = (name, cost, atk, hp, text, more = {}) => ({ name, cost, atk, hp, text, ...more });
  const S = (name, cost, text, ops, more = {}) => ({ name, cost, text, effect: "rwSpell", rw: { ops }, ...more });
  const TAB_PATHS = {
    // the Regulars
    ts_boar_orders: {
      lockin: S("The Lock-In", 2, "Ready all allied units. They gain +2 Attack this turn.", [["readyAllies"], ["tempAllies", 2]], { target: "none", lore: "I bar the door. Nobody leaves until it's settled. Or paid." }),
      house: S("On the House", 1, "Ready all allied units. Draw a card.", [["readyAllies"], ["draw", 1]], { target: "none", lore: "\"This one's on me. Don't get used to it.\"" }),
    },
    ts_boar_tankard: {
      bottomless: S("The Bottomless Tankard", 0, "Heal your captain for 5 and draw a card.", [["healCaptain", 5], ["draw", 1]], { target: "none", lore: "It's never been empty. Reiner says that's the trick of it." }),
      round: S("Reiner's Round", 0, "Heal your captain for 2. Your units gain +1 Attack this turn.", [["healCaptain", 2], ["tempAllies", 1]], { target: "none", lore: "\"A round for the whole company! On the newcomers!\"" }),
    },
    ts_boar_bard: {
      battle: U("The Battle Bard", 2, 2, 4, "Deploy: adjacent allies gain +1 Attack and 1 Armor.", { rw: { deploy: [["atkAdj", 1], ["armorAdj", 1]] }, rwReplace: true, lore: "He came along to write the song. Now he's in it." }),
      song: U("Song of the Last Run", 2, 1, 4, "Deploy: adjacent allies gain +1 Attack. Draw a card.", { rw: { deploy: [["atkAdj", 1], ["draw", 1]] }, rwReplace: true, lore: "He sings about a run you don't remember. Every word of it is true." }),
    },
    ts_boar_dog: {
      old: U("The Old Guard Dog", 1, 2, 4, "Guard. Death: heal your captain for 3.", { rw: { death: [["healCaptain", 3]] }, rwReplace: true, lore: "He sleeps across the doorway. Nobody has ever stepped over him." }),
      hound: U("Hound of the Boar", 2, 3, 3, "Guard. Charge. Death: heal your captain for 2.", { entry: "ready", lore: "He's never liked you. He likes whoever's coming at you even less." }),
    },
    ts_boar_brawler: {
      chair: U("The Chair-Breaker", 3, 4, 4, "Charge. Deploy: deal 1 damage to every enemy unit.", { lore: "I keep a stack of spare chairs. For him." }),
      last: U("The Last at the Bar", 3, 3, 5, "Charge. Guard. Deploy: deal 1 damage to every enemy unit.", { guard: true, lore: "When it's over, he's always the one still on his feet." }),
    },
    ts_boar_cobbler: {
      master: U("The Master Cobbler", 2, 1, 5, "Deploy: give all other allies 2 Armor.", { rw: { deploy: [["armorAllies", 2]] }, rwReplace: true, lore: "Good boots are armour too. Ask anyone who's had bad ones. Ask their feet." }),
      debt: U("The Debt Collector", 2, 2, 4, "Deploy: give all other allies 1 Armor and gain 10 gold.", { rw: { deploy: [["armorAllies", 1], ["custom", "tsGold", 10]] }, rwReplace: true, lore: "Forty pairs. He's written down every one." }),
    },
    // the patrons
    ts_pat_book: {
      second: S("The Second Ledger", 1, "Draw 2 cards. Gain 20 gold.", [["draw", 2], ["custom", "tsGold", 20]], { target: "none", lore: "There's always a second book. Stravos keeps the real numbers in it." }),
      called: S("Debts Called In", 1, "Draw 3 cards.", [["draw", 3]], { target: "none", lore: "Every name in the book, visited in one night." }),
    },
    ts_pat_deserters: {
      loyal: U("Brandt's Loyalists", 2, 3, 4, "Charge.", { tsDesert: false, lore: "The ones who stayed with Brandt to the end. They don't run any more." }),
      turncoats: U("The Turncoats", 2, 4, 3, "Charge. Sneak. Desertion.", { tsSneak: true, lore: "They know every gap in the line. They made most of them." }),
    },
    ts_pat_wagonguard: {
      strongbox: U("The Strongbox Guard", 3, 2, 8, "Guard. Toll (2). Death: gain 15 gold.", { tsToll: 2, lore: "Chained to the strongbox. Wren holds the only key." }),
      paymaster: U("Wren's Paymaster", 3, 3, 6, "Guard. Toll (1). Death: gain 30 gold.", { rw: { death: [["custom", "tsGold", 30]] }, rwReplace: true, lore: "He carries the wages. Everyone knows it. Nobody's tried twice." }),
    },
    ts_pat_seal: {
      great: S("The Factor's Great Seal", 1, "Give an allied unit 6 Armor and Guard.", [["armorTarget", 6], ["guardTarget"]], { target: "ally", lore: "The big seal. Wren only uses it for things he can't afford to lose." }),
      broken: S("The Broken Seal", 0, "Give an allied unit 3 Armor and Guard.", [["armorTarget", 3], ["guardTarget"]], { target: "ally", lore: "Cracked down the middle. It still keeps people out." }),
    },
    ts_pat_warrant: {
      dead: S("Dead or Alive", 1, "Deal 4 damage to an enemy unit. If it dies, gain 15 gold.", [["hitTarget", 4], ["custom", "tsIfKilledGold", 15]], { target: "foeUnit", damaging: true, lore: "Ilsa prefers alive. She doesn't insist." }),
      signed: S("Signed by Ilsa", 1, "Deal 3 damage to an enemy unit. If it dies, draw a card and gain 10 gold.", [["hitTarget", 3], ["custom", "ifKilledDraw", 1], ["custom", "tsIfKilledGold", 10]], { target: "foeUnit", damaging: true, lore: "Her own hand, her own seal. Every watchman on the road will help you serve it." }),
    },
    ts_pat_crossbow: {
      marksman: U("Watch Marksman", 3, 4, 3, "Deploy: deal 1 damage to an enemy unit of your choice.", { lore: "One bolt, one rooftop, one night's work." }),
      sergeant: U("Sergeant of the Watch", 3, 3, 5, "Guard. Deploy: deal 1 damage to an enemy unit of your choice.", { guard: true, lore: "Shield in one hand, crossbow in the other. The Watch doesn't retreat from its own walls." }),
    },
    ts_pat_knife: {
      twice: U("Paid Twice", 2, 4, 2, "Sneak. Charge.", { entry: "ready", lore: "Paid by both sides. Only one of them gets what they paid for." }),
      remembers: U("The Knife Who Remembers", 2, 3, 3, "Sneak. Death: draw a card.", { rw: { death: [["draw", 1]] }, lore: "He's done this before, in another loop. He remembers how it ends." }),
    },
    ts_pat_ledger: {
      name: S("A Name in the Ledger", 0, "Sacrifice an allied unit. Gain 2 energy and draw 2 cards.", [["sacTarget"], ["draw", 2]], { target: "ally", lore: "Write it in red, and it costs nothing at all. For now." }),
      settled: S("Settled Accounts", 1, "Sacrifice an allied unit. Gain 2 energy, draw 2 cards and gain 15 gold.", [["sacTarget"], ["draw", 2], ["custom", "tsGold", 15]], { target: "ally", lore: "The buyers always balance their books. Always." }),
    },
    ts_pat_toll: {
      true: S("The Toll Rings True", 3, "Deal 3 damage to every enemy unit. Your captain loses 2 health.", [["hitFoes", 3], ["loseHp", 2]], { target: "none", damaging: true, lore: "The bell remembers its name. So, for a moment, does everyone who hears it." }),
      muffled: S("The Muffled Toll", 2, "Deal 2 damage to every enemy unit.", [["hitFoes", 2]], { target: "none", damaging: true, lore: "Wrapped in sackcloth, so only the enemy hears it." }),
    },
    ts_pat_ringer: {
      orsound: U("Ringer of Orsound", 2, 1, 6, "Guard. Toll (3).", { tsToll: 3, lore: "His eyes have gone the colour of old bronze. He doesn't seem to mind." }),
      rests: U("The Ringer Who Rests", 2, 2, 5, "Guard. Toll (2). Death: heal your captain for 3.", { rw: { death: [["healCaptain", 3]] }, lore: "When he finally lets go of the rope, he sleeps for the first time in a hundred years." }),
    },
    // the company chest
    ts_kit_wings: {
      stand: S("Murrow's Last Stand", 1, "Deal 4 damage to an enemy. Your units gain 2 Armor.", [["hitTarget", 4], ["armorAllies", 2]], { target: "enemy", damaging: true, lore: "The banner doesn't fall while anyone can hold it." }),
      charge: S("Murrow's Charge", 1, "Deal 5 damage to an enemy. Your units gain +1 Attack this turn.", [["hitTarget", 5], ["tempAllies", 1]], { target: "enemy", damaging: true, lore: "Where the banner goes, the Wings go." }),
    },
    ts_kit_plague: {
      long: S("The Long Fever", 1, "Deal 5 damage to an enemy. Heal your captain for 3.", [["hitTarget", 5], ["healCaptain", 3]], { target: "enemy", damaging: true, lore: "Some fevers break. The faithful pray for the other kind." }),
      spreads: S("The Fever Spreads", 1, "Deal 4 damage to an enemy, then 1 damage to every enemy unit.", [["hitTarget", 4], ["hitFoes", 1]], { target: "enemy", damaging: true, lore: "One kiss. Then the whole camp is coughing. Romance." }),
    },
    ts_kit_forsaken: {
      thirty: S("Thirty Years", 1, "Deal 6 damage to an enemy. If it dies, draw a card.", [["hitTarget", 6], ["custom", "ifKilledDraw", 1]], { target: "enemy", damaging: true, lore: "Thirty years of practice goes into one swing." }),
      spare: S("Spare Nothing", 0, "Deal 4 damage to an enemy. If it dies, draw a card.", [["hitTarget", 4], ["custom", "ifKilledDraw", 1]], { target: "enemy", damaging: true, lore: "No wasted motion. No wasted breath." }),
    },
    ts_kit_beasts: {
      answers: S("The Pack Answers", 1, "Deal 4 damage to an enemy. Ready your beasts. They gain +1 Attack this turn.", [["hitTarget", 4], ["readyAllies", "beast"], ["tempAllies", 1, "beast"]], { target: "enemy", damaging: true, lore: "One howl, and every throat in the forest answers." }),
      first: S("First Blood", 0, "Deal 3 damage to an enemy. Ready your beasts.", [["hitTarget", 3], ["readyAllies", "beast"]], { target: "enemy", damaging: true, lore: "The pack only needs the first drop." }),
    },
  };
  const PATH_ART = {
    ts_boar_orders: ["9ff59c768df7", "ab00b2db6aa1"], ts_boar_tankard: ["d90a0bdb7edd", "8b1fa44724d8"], ts_boar_bard: ["e328c3cd2510", "e96000fb7fe3"],
    ts_boar_dog: ["f631e6b85d4a", "3fea66c0eab7"], ts_boar_brawler: ["24fdaa0c3455", "1edf58fb2a9c"], ts_boar_cobbler: ["5b60295770f0", "32331a5abbd4"],
    ts_pat_book: ["031d7747133d", "4bf0d668629c"], ts_pat_deserters: ["5daa58cecc1f", "9e0a4079105c"], ts_pat_wagonguard: ["aea66d69d253", "6f2cc14dd194"],
    ts_pat_seal: ["7647d839d33a", "101bb6982f9d"], ts_pat_warrant: ["93699d4d1828", "381812452613"], ts_pat_crossbow: ["a1af7b1dc0c0", "aa65c3920198"],
    ts_pat_knife: ["a3c029f9270d", "c3b92de594f3"], ts_pat_ledger: ["2b346b5819af", "aa95b3070d9c"], ts_pat_toll: ["c2f6fb14c708", "491230e7fdea"],
    ts_pat_ringer: ["290be55f325c", "7d358a25edcd"], ts_kit_wings: ["3d58e2e0fe48", "4e0416161ea6"], ts_kit_plague: ["78a9b7f773de", "c0637750e09b"],
    ts_kit_forsaken: ["f33f7054efd8", "ea4258d830f7"], ts_kit_beasts: ["a3bdfaa9e32c", "bf8a7cee5c8a"],
  };
  for (const [base, paths] of Object.entries(TAB_PATHS)) {
    const b = C[base];
    if (!b) continue;
    Object.entries(paths).forEach(([key, p], i) => {
      if (b.type === "unit") p.rw = p.rwReplace ? { ...(p.rw || {}) } : { ...(b.rw || {}), ...(p.rw || {}) };
      if (p.effect === "rwSpell") p.target = p.target || b.target || "none";
      p.art = PATH_ART[base]?.[i] ? `assets/${PATH_ART[base][i]}.webp` : CARD_ART[base];
      p.lore = p.lore || CARD_LORE[base] || "";
      (cardUpgradePaths[base] ??= {})[key] = p;
      registerTrainedCard(base, key);
    });
  }

  /* achievements */
  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) ACH.push(
    ["tab_first", "The Loop", "On the Slate", "Buy something on the Keeper's tab.", () => Object.keys(story().tab || {}).length > 0, "✎"],
    ["tab_guest", "The Loop", "Good Company", "Win a run with a guest from the Horned Boar riding with you.", () => (story().guestWins || 0) > 0, "⌂"],
    ["tab_patrons", "The Loop", "Friends in Every Ledger", "Put all five patrons' cards on your tab.", () => Object.keys(PATRON_SETS).every((pid) => owned("pat:" + pid)), "✒", () => [Object.keys(PATRON_SETS).filter((pid) => owned("pat:" + pid)).length, 5]],
    ["tab_kits", "The Loop", "Old Kit", "Put every company's old kit on your tab.", () => KITS.every((k, c) => owned("kit:" + c)), "⚑", () => [KITS.filter((k, c) => owned("kit:" + c)).length, 4]],
    ["tab_regulars", "The Loop", "Everybody Knows Your Name", "Put all six of the Regulars on your tab.", () => regs().length >= 6, "🍺", () => [regs().length, 6]],
  );
})();
/* ── end ts-keeper ── */
