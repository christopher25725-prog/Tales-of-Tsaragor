/* Tales of Tsaragor — js/game/81-freedom.js
   Freeing the elites from the loop (2026-12-18). Part 81, loads after 80-fire-talk.js.

   When an elite's run story ends (79-run-arcs, part III), you may let them go. A freed elite
   finishes this run with you, then leaves the road for good: they're no longer met as an elite
   (if every elite of an act is free, one comes back as a stranger who doesn't know you).
   They leave a keepsake behind. Keepsakes are sidegrades, not upgrades: each one helps and costs.
   You carry them in keepsake slots, chosen when a company leaves the Boar:
     one slot after your first freed elite, the second once half of them are free.
   The Horned Boar is where the loop leaks: the Keeper keeps a cup for every freed elite, and
   Reiner, Wren and Stravos half-remember. Freed elites are kept in story.freed, for the true ending. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const nameOf = (card) => String(C[card]?.name || card).split(",")[0];
  const freed = () => story().freed || {};
  const isFree = (card) => !!freed()[card];
  const ARCS = () => Object.keys(window.tsRunArcs || {});
  const freedCount = () => Object.keys(freed()).filter((c) => ARCS().includes(c)).length;
  // after the Morning (92): a third slot, for the tales told after the loop broke
  const slots = () => { const n = freedCount(), all = ARCS().length || 29; return story().morning ? 3 : n >= Math.ceil(all / 2) ? 2 : n >= 1 ? 1 : 0; };
  window.tsFreed = freed;
  window.tsFreedCount = freedCount;

  /* ── keepsakes: [name, text, effects] ──
     win: gold per win (+/−), heal: health per win, hurt: health lost per win, max: max health at run start,
     e1: energy on turn 1, d1: cards drawn on turn 1, atk/hp/arm: every unit you deploy,
     first: the first unit you deploy each battle {atk, hp, arm, ready}, beast/other: units by kind,
     fallDraw: draw a card when one of your units falls (once per battle), trinket: a trinket at run start */
  const K = {
    garran_vale: ["Garran's Toll Chain", "Wins pay 12 more gold. Your max health is 6 lower.", { win: 12, max: -6 }],
    ts_elite_maela: ["Maela's Snare Wire", "Draw 2 more cards on turn 1. You have 1 less energy on turn 1.", { d1: 2, e1: -1 }],
    ts_elite_orric: ["Orric's Gate Knuckle", "Your units deploy with +2 Health. Your max health is 5 lower.", { hp: 2, max: -5 }],
    ts_elite_rusk: ["Rusk's Crossed-out Ledger", "Wins pay 20 more gold. You have 1 less energy on turn 1.", { win: 20, e1: -1 }],
    ts_elite_hessa: ["Grey's Feather", "Turn 1: draw a card and gain 1 energy. Your max health is 8 lower.", { d1: 1, e1: 1, max: -8 }],
    ts_elite_bram: ["Bram's Deserter Boots", "Your first unit each battle can act at once. Your units deploy with 1 less Health.", { first: { ready: true }, hp: -1 }],
    ts_elite_ysolda: ["Ysolda's Counted Spoon", "Heal 4 after each win. Wins pay 5 less gold.", { heal: 4, win: -5 }],
    ts_elite_corven: ["Corven's Hangman's Knot", "Your units deploy with +1 Attack and 1 less Health.", { atk: 1, hp: -1 }],
    sereth_cinder: ["Sereth's Cinder", "Gain 1 energy on turn 1. Lose 2 health after each win.", { e1: 1, hurt: 2 }],
    ts_elite_dorran: ["Dorran's Unsat Shield", "Your units deploy with 2 Armor. You have 1 less energy on turn 1.", { arm: 2, e1: -1 }],
    ts_elite_kestrel: ["Kestrel's Short Fuse", "Your units deploy with +2 Attack and 2 less Health.", { atk: 2, hp: -2 }],
    ts_elite_mirelle: ["Mirelle's Empty Pole", "Your first unit each battle gets +2 Attack and +2 Health. Your max health is 5 lower.", { first: { atk: 2, hp: 2 }, max: -5 }],
    ts_elite_varric: ["A Chewed Net", "Your Beasts deploy with +1 Attack and +1 Health. Your other units deploy with 1 less Health.", { beast: { atk: 1, hp: 1 }, other: { hp: -1 } }],
    ts_elite_tamsin: ["Tamsin's Balanced Book", "Wins pay 8 more gold and heal 2. Your max health is 4 lower.", { win: 8, heal: 2, max: -4 }],
    ts_elite_halvek: ["The Twelfth Spearhead", "Your units deploy with +3 Health and 1 less Attack (never below 1).", { hp: 3, atk: -1 }],
    ts_elite_edris: ["Edris's New Doctrine", "Draw 2 more cards on turn 1. Wins pay 8 less gold.", { d1: 2, win: -8 }],
    veska_thorn: ["Veska's Rung Bell", "Gain 2 energy on turn 1. Your max health is 10 lower.", { e1: 2, max: -10 }],
    ts_elite_motherwax: ["The Last Candle", "Heal 8 after each win. Wins pay 10 less gold.", { heal: 8, win: -10 }],
    ts_elite_othren: ["Othren's Plain Thread", "Heal 5 after each win and your units deploy with +1 Health. Your max health is 6 lower.", { heal: 5, hp: 1, max: -6 }],
    ts_elite_sistervale: ["Sister Vale's Spoken Word", "Your units deploy with +1 Health and 1 Armor. Wins pay 5 less gold.", { hp: 1, arm: 1, win: -5 }],
    ts_elite_pale: ["The Courteous Answer", "Turn 1: draw a card and gain 1 energy. Lose 3 health after each win.", { d1: 1, e1: 1, hurt: 3 }],
    ts_elite_rhett: ["Rhett's Orange Peel", "When one of your units falls, draw a card (once per battle); your units deploy with +1 Health. Your max health is 5 lower.", { fallDraw: 1, hp: 1, max: -5 }],
    ts_elite_alwen: ["Alwen's Genuine Relic", "Start each run with a random trinket. Your max health is 8 lower.", { trinket: 1, max: -8 }],
    ts_elite_penitent: ["The Ringer's Name", "Your first unit each battle gets +3 Health. Wins pay 6 less gold.", { first: { hp: 3 }, win: -6 }],
    mara_vesk: ["Mara's Bare Pole", "Your first unit each battle can act at once and gets +1 Health. You have 1 less energy on turn 1.", { first: { ready: true, hp: 1 }, e1: -1 }],
    isel_ash: ["Isel's Happy Verse", "When one of your units falls, draw a card (once per battle). Your max health is 6 lower.", { fallDraw: 1, max: -6 }],
    torren_grey: ["Torren's Wall", "Your first unit each battle gets 3 Armor. Your max health is 4 lower.", { first: { arm: 3 }, max: -4 }],
    nara_fen: ["Nara's Shared Meat", "Your Beasts deploy with +2 Attack. You have 1 less energy on turn 1.", { beast: { atk: 2 }, e1: -1 }],
    ts_brakkus: ["A Rune Shard", "Your units deploy with +1 Attack. Lose 2 health after each win.", { atk: 1, hurt: 2 }],
  };
  window.tsKeepsakes = K;
  const owned = () => Object.keys(K).filter(isFree);
  const carried = () => (R && Array.isArray(R.tsKeep) ? R.tsKeep.filter((k) => K[k]) : []);
  const fx = () => carried().map((k) => K[k][2]);
  const total = (key) => fx().reduce((n, f) => n + (+f[key] || 0), 0);

  /* ── freeing ── */
  window.tsArcEnded = function (card) {
    if (!K[card] || isFree(card) || window.__autoKeep) return;
    const name = nameOf(card);
    const k = K[card];
    const go = () => modal(`<div class="tsfr"><small>THE END OF ${esc(name.toUpperCase())}'S ROAD</small><h2>Let ${esc(name)} go?</h2>` +
      `<p>Their story is done. You could break them out of the loop. They'd ride out this run with you, then never come back to the road. Not as a friend, not as a foe.</p>` +
      `<div class="tsfr-keep"><b>They'd leave you: ${esc(k[0])}</b><span>${esc(k[1])}</span></div>` +
      `<div class="tsfr-btns"><button onclick="tsFreeElite('${card}')">Let them go</button><button class="ghost" onclick="closeModal()">Not yet. I'll ride with them again</button></div></div>`, false);
    window.tsWhenDialogueIdle ? window.tsWhenDialogueIdle(go) : go();
  };
  window.tsFreeElite = function (card) {
    if (!K[card]) return;
    closeModal();
    const before = slots();
    setStory((s) => { s.freed = { ...(s.freed || {}), [card]: Date.now() }; s.freedNew = [...(s.freedNew || []), card]; });
    R?.journal?.push(`${nameOf(card)} is free of the loop. They left ${K[card][0]}.`);
    try { save(); } catch (e) {}
    const after = slots();
    const lines = [["arc:" + card, rnd(["Huh. It's quiet. Is it always this quiet, outside?", "I can feel the road ending. Mine, anyway. Thank you.", "Keep this. You'll need it more than I will, where I'm going.", "Don't come looking for me. I mean that kindly."])],
      ["narrator", `${nameOf(card)} rides with you to the end of this road. After that, the chair stays empty.`]];
    if (after > before) lines.push(["narrator", after === 1 ? "Something of theirs stays with you. You can carry one keepsake when a company leaves the Boar." : "Half of them are free. The loop is thinner. You can carry two keepsakes now."]);
    say(lines);
    window.tsCheckAchievements?.();
  };

  /* ── freed elites don't come back (the elite encounter) ── */
  if (typeof window.chooseEncounter === "function") {
    const priorChoose = window.chooseEncounter;
    window.chooseEncounter = chooseEncounter = function () {
      let enc = priorChoose.apply(this, arguments);
      const a = R?.active;
      if (!a || a.type !== "elite" || !enc?.champion) return enc;
      // after the Morning, every run is a tale of the old road: the freed are on it again
      if (story().morning) return enc;
      const roster = window.tsEliteRoster || [];
      const e = roster.find((x) => x.id === enc.champion);
      if (!e || !isFree(e.card) || a.tsGold === "elite") return enc;
      // a freed elite was drawn for this road: someone else of the same act takes their place
      const taken = new Set([...(R.tsEliteSeen || []), ...R.route.flat().map((n) => n.tsEliteId).filter(Boolean)]);
      const alt = roster.filter((x) => x.act === e.act && !isFree(x.card) && !taken.has(x.id) && !R.deck.some((d) => baseCardId(d) === x.card));
      const pickE = alt[Math.floor(Math.random() * alt.length)];
      if (pickE) {
        const node = R.route.flat().find((n) => n.id === a.id) || a;
        node.tsEliteId = a.tsEliteId = pickE.id;
        delete a.encounter;
        enc = priorChoose.apply(this, arguments);
        if (enc?.champion === pickE.id) return enc;
      }
      // everyone of this act is free: one of them comes back, a stranger who doesn't know you
      const back = roster.find((x) => x.id === enc?.champion);
      if (enc && back && isFree(back.card)) enc.tsStranger = back.card;
      return enc;
    };
  }
  TS_EVENTS.on("battle:start", () => {
    const card = B?.encounter?.tsStranger;
    if (!card || window.__autoKeep) return;
    setTimeout(() => say([["narrator", `You know that face. ${nameOf(card)}. Their eyes slide right past you. They don't know the Boar. They don't know you.`], ["narrator", "Free, then. Just not of this road."]]), 400);
  });

  /* ── keepsakes in play ── */
  let fellDraw = 0, firstDone = false;
  TS_EVENTS.on("battle:start", () => { fellDraw = 0; firstDone = false; });
  TS_EVENTS.on("turn:start", ({ turn } = {}) => {
    if (turn !== 1 || !carried().length) return;
    const e = total("e1"), d = total("d1");
    if (e) B.energy = Math.max(0, B.energy + e);
    if (d > 0) try { draw(d); } catch (err) {}
    if (e || d) try { renderBattle(); } catch (err) {}
  });
  TS_EVENTS.on("unit:deployed", ({ unit } = {}) => {
    if (!unit || !carried().length || !B?.allies?.includes(unit)) return;
    const beast = (C[unit.cardId] || C[unit.id])?.role === "beast";
    let atk = total("atk"), hp = total("hp"), arm = total("arm"), ready = false;
    for (const f of fx()) {
      const g = beast ? f.beast : f.other;
      if (g) { atk += g.atk || 0; hp += g.hp || 0; }
      if (!firstDone && f.first) { atk += f.first.atk || 0; hp += f.first.hp || 0; arm += f.first.arm || 0; ready = ready || !!f.first.ready; }
    }
    firstDone = true;
    if (atk) unit.atk = Math.max(1, (unit.atk || 0) + atk);
    if (hp) { unit.max = Math.max(1, unit.max + hp); unit.hp = Math.max(1, Math.min(unit.max, unit.hp + hp)); }
    if (arm) unit.armor = (unit.armor || 0) + arm;
    if (ready) unit.ready = true;
  });
  TS_EVENTS.on("unit:died", ({ side } = {}) => {
    if (side !== "ally" || fellDraw || !total("fallDraw")) return;
    fellDraw = 1;
    try { draw(1); } catch (e) {}
  });
  TS_EVENTS.on("battle:won", () => {
    if (!carried().length) return;
    const g = total("win"), h = total("heal"), x = total("hurt");
    if (g) R.gold = Math.max(0, R.gold + g);
    if (h) R.hp = Math.min(R.max, R.hp + h);
    if (x) R.hp = Math.max(1, R.hp - x);
  });

  /* ── choosing keepsakes when a company leaves the Boar ── */
  function applyStart() {
    const m = total("max");
    if (m) { R.max = Math.max(10, R.max + m); R.hp = Math.min(R.hp, R.max); }
    if (fx().some((f) => f.trinket)) { const t = trinketChoices(1)[0]; if (t && !R.trinkets.includes(t)) R.trinkets.push(t); }
    try { save(); header(); } catch (e) {}
  }
  window.tsKeepPick = function (k) {
    const pick = (window.__tsKeepPick ||= []);
    const i = pick.indexOf(k);
    if (i >= 0) pick.splice(i, 1);
    else { pick.push(k); while (pick.length > slots()) pick.shift(); }
    document.querySelectorAll(".tsks-item").forEach((el) => el.classList.toggle("on", pick.includes(el.dataset.k)));
  };
  window.tsKeepGo = function () {
    const pick = (window.__tsKeepPick || []).filter((k) => K[k] && isFree(k)).slice(0, slots());
    R.tsKeep = pick;
    setStory((s) => { s.keepLoadout = pick; });
    closeModal();
    applyStart();
    if (pick.length) R.journal?.push("Carried out of the Boar: " + pick.map((k) => K[k][0]).join(", ") + ".");
  };
  TS_EVENTS.on("run:start", () => {
    if (window.__autoKeep || !slots() || !owned().length || R.tsKeep) return;
    R.tsKeep = [];
    window.__tsKeepPick = (story().keepLoadout || []).filter((k) => owned().includes(k)).slice(0, slots());
    const n = slots();
    const go = () => modal(`<div class="tsks"><small>KEEPSAKES OF THE FREED · ${n} SLOT${n > 1 ? "S" : ""}</small><h2>What do you carry out of the Boar?</h2>` +
      `<p>Each one helps, and each one costs. Choose up to ${n}.</p><div class="tsks-list">` +
      owned().map((k) => `<button class="tsks-item${window.__tsKeepPick.includes(k) ? " on" : ""}" data-k="${k}" onclick="tsKeepPick('${k}')">${CARD_ART[k] ? `<img src="${esc(CARD_ART[k])}" alt="">` : ""}<span><b>${esc(K[k][0])}</b><i>${esc(K[k][1])}</i><small>from ${esc(nameOf(k))}</small></span></button>`).join("") +
      `</div><button class="tsks-go" onclick="tsKeepGo()">Ride out</button></div>`, true);
    setTimeout(() => (window.tsWhenDialogueIdle ? window.tsWhenDialogueIdle(go) : go()), 300);
  });

  /* ── the Horned Boar remembers ── */
  const BOAR = {
    keeper: [
      "I keep a cup on the shelf for {n}. Clean. Nobody drinks from it. Nobody asks.",
      "{n}'s chair. Don't sit there. I know. I know it's just a chair.",
      "Funny. I poured for {n} this morning. Out of habit. Habit from where, I wonder.",
    ],
    reiner: [
      "*burp* Who used to sit there, boy? Somebody did. I'd swear on the well somebody did.",
      "I raised my glass to an empty stool last night. Felt right. Don't tell the Keeper.",
      "{n}? Never heard of 'em. *slaps the table* Then why'd I just say the name, eh?",
    ],
    wren: [
      "There's a contract in my drawer for {n}. Signed. In your hand. I never wrote it up.",
      "Strange. My ledger has one name fewer than it should. {n}. Paid in full, it says.",
    ],
    stravos: [
      "By Talora, you knew the price of that carpet before I said it. How? I dare say I don't like it.",
      "{n} owed me for a bolt of silk. Gone, now. Do the free pay their debts? Asking for a merchant.",
    ],
  };
  TS_EVENTS.on("boar:open", () => {
    if (window.__autoKeep) return;
    const s = story();
    const fresh = (s.freedNew || []).filter((c) => K[c]);
    const all = Object.keys(s.freed || {}).filter((c) => K[c]);
    if (!all.length) return;
    const n = nameOf(fresh[0] || rnd(all));
    const fill = (t) => t.replace(/\{n\}/g, n);
    const q = [];
    if (fresh.length) {
      setStory((x) => { x.freedNew = []; });
      q.push(["keeper", fill(rnd(BOAR.keeper))]);
      const w = rnd(["reiner", "wren", "stravos"]);
      q.push([w, fill(rnd(BOAR[w]))]);
      if (all.length === Math.ceil((ARCS().length || 29) / 2)) q.push(["keeper", "Half the chairs are empty now. The walls feel thinner. Can you hear the road, through them? I can."]);
      if (all.length === (ARCS().length || 29)) q.push(["keeper", "Every chair. Every cup. Just you and me and the drunks now. Whatever's holding this place together… it's holding by a thread."]);
    } else if (Math.random() < 0.3) {
      const w = rnd(["reiner", "wren", "stravos"]);
      q.push([w, fill(rnd(BOAR[w]))]);
    }
    if (q.length) setTimeout(() => (window.tsWhenDialogueIdle ? window.tsWhenDialogueIdle(() => say(q)) : say(q)), 900);
  });

  /* ── one thing a night at the inn: an elite's own business (Garran's wages, Tamsin's loan, buying Bram
     back…) ends the evening too. Only talking around the fire is free. ── */
  if (typeof window.tsInn === "function") {
    const priorInn = window.tsInn;
    window.tsInn = function () {
      const a = R?.active, gold = R?.gold, deck = R?.deck?.length;
      const r = priorInn.apply(this, arguments);
      if (a && a.type === "camp" && R.active === a && (R.gold !== gold || R.deck.length !== deck)) {
        try { save(); } catch (e) {}
        // a rite may have opened its offer: let that finish first
        const done = () => { if (R?.active === a && !a.done) camp("rest"); };
        if (document.querySelector("#modal:not(.hidden)")) { const iv = setInterval(() => { if (!document.querySelector("#modal:not(.hidden)")) { clearInterval(iv); done(); } }, 300); }
        else done();
      }
      return r;
    };
  }

  /* ── achievements ── */
  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    const all = () => ARCS().length || 29;
    ACH.push(
      ["free_first", "Story", "The First Empty Chair", "Free an elite from the loop.", () => freedCount() >= 1, "⛓", () => [Math.min(1, freedCount()), 1]],
      ["free_half", "Story", "The Walls Grow Thin", "Free half of the elites from the loop.", () => freedCount() >= Math.ceil(all() / 2), "⛓", () => [Math.min(Math.ceil(all() / 2), freedCount()), Math.ceil(all() / 2)]],
      ["free_all", "Story", "Every Chair Empty", "Free every elite from the loop.", () => freedCount() >= all(), "⛓", () => [Math.min(all(), freedCount()), all()]],
    );
  }
})();
/* ── end ts-freedom ── */
