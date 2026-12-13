/* Tales of Tsaragor — js/game/25-happenings.js
   The happenings: rare characters with their own little story, one or two per run
   (design: the project doc tsaragor-happenings.md). This file holds the shared base
   (which happenings a run gets, the guest wall at the Horned Boar) and the happenings
   built so far: Anders. Brakkus lives in 16-story.js and asks tsHappening("brakkus").
   Loads after 24-prologue.js. */

/* ── ts-happenings-base ── */
(function () {
  const story = () => TS_STORE.get("story");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());

  /* which happenings a run gets: one or two, favouring ones not seen lately */
  const POOL = (window.TS_HAPPENINGS ??= {});
  POOL.brakkus ??= { name: "Brakkus and Draghul" };
  function pick() {
    const runs = (M.history || []).length;
    const seen = story().hapSeen || {};
    const bag = Object.keys(POOL)
      .filter((id) => !POOL[id].ok || POOL[id].ok())
      .map((id) => ({ id, w: seen[id] === undefined ? 6 : 1 + Math.min(5, runs - seen[id]) }));
    const n = Math.min(bag.length, Math.random() < 0.5 ? 1 : 2);
    const out = [];
    // a rumour followed at the Horned Boar's noticeboard (29-boar.js) comes true
    const rumour = story().rumour, ri = bag.findIndex((b) => b.id === rumour);
    if (ri >= 0) out.push(bag.splice(ri, 1)[0].id);
    while (out.length < n && bag.length) {
      let r = Math.random() * bag.reduce((t, b) => t + b.w, 0);
      const i = Math.max(0, bag.findIndex((b) => (r -= b.w) < 0));
      out.push(bag.splice(i, 1)[0].id);
    }
    TS_STORE.update("story", (s) => { s.hapSeen = { ...(s.hapSeen || {}) }; out.forEach((id) => (s.hapSeen[id] = runs)); s.rumour = null; });
    return out;
  }
  // The draw happens when a new run's first map is built (before the run itself exists),
  // and moves onto the run at run:start. window.__tsHapForce pins it for tests.
  let pending = null;
  const draw = () => (window.__tsHapForce ? [...window.__tsHapForce] : pick());
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    if (act === 0) pending = draw();
    return priorRoute.apply(this, arguments);
  };
  TS_EVENTS.on("run:start", () => {
    if (R && !R.tsPrologue) R.tsHap = pending || R.tsHap || draw();
    pending = null;
  });
  window.tsHappenings = () => {
    if (pending) return pending;
    if (!R || R.tsPrologue) return [];
    if (!R.tsHap) R.tsHap = draw();
    return R.tsHap;
  };
  window.tsHappening = (id) => window.tsHappenings().includes(id);

  /* the guest wall: people who settled at the Horned Boar across the loops (no gameplay effect).
     Each happening pushes a function that returns { key, name, img, line } or null. */
  const GUESTS = (window.tsBoarGuestList ??= []);
  const guests = () => GUESTS.map((f) => { try { return f(); } catch (e) { return null; } }).filter(Boolean);
  let shown = [];
  const priorBoar = window.tsBoar;
  window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    shown = guests();
    const at = document.querySelector("#app .tsb-wren");
    if (at && shown.length && !document.querySelector(".tsh-guests"))
      at.insertAdjacentHTML(
        "beforebegin",
        `<article class="tsb-card tsh-guests"><small>GUESTS OF THE HORNED BOAR</small><div class="tsh-guest-row">` +
          shown.map((g, i) => `<button class="tsh-guest" onclick="tsBoarGuest(${i})" title="${esc(g.name)}">${g.img ? `<img src="${esc(g.img)}" alt="">` : ""}<span>${esc(g.name)}</span></button>`).join("") +
          `</div></article>`,
      );
    return r;
  };
  window.tsBoarGuest = (i) => {
    const g = shown[i];
    if (!g) return;
    const key = "guest:" + g.key;
    (window.tsStorySpeakers ??= {})[key] = { name: g.name, img: g.img };
    say([[key, g.line]]);
  };
})();
/* ── end ts-happenings-base ── */

/* ── ts-happening-anders: the man who opened the gate ──
   Act I: a drunk at a ford who goes white when he sees you (lines by origin and by what
   you did at the river gate in the prologue). Take him along, leave him, or settle it.
   While he marches with you he opens a locked cellar in each act, and the next fight
   after a cellar brings grey cloaks behind you. Act II: the grey cloaks wait for him and
   offer gold for him. Sell him, or fight for him; then keep him (his path by your origin),
   let him go (he turns up at the Boar), or kill him. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const A = () => story().anders || {};
  const setA = (o) => TS_STORE.update("story", (s) => { s.anders = { ...(s.anders || {}), ...o }; });
  const origin = () => story().origin?.who || "merc";
  const live = (a) => (a || []).filter((u) => u.hp > 0);
  const abs = (p) => new URL(p, location.href).href;

  window.TS_HAPPENINGS.anders = { name: "Anders, who opened the gate" };

  /* ── art ── */
  const ART = {
    ford: "assets/de289c90cd65.webp",
    gate: "assets/7124a112dfd6.webp", // the prologue's river gate, grey cloaks coming in
    anders: "assets/1876f38155a1.webp",
    gatewarden: "assets/175917c125d2.webp",
    debt: "assets/3486c1c6ab9b.webp",
    turncoat: "assets/b62fcd74663a.webp",
    cloak: "assets/9c4b04e69a42.webp",
    factor: "assets/99af54067ad9.webp",
  };
  (window.tsStorySpeakers ??= {}).anders = { name: "Anders", img: ART.anders };
  window.tsStorySpeakers.greycloak = { name: "A grey cloak", mark: "☗", tone: "#4a4d52" };

  /* ── his card and his three paths, one for each origin ── */
  troop("ts_anders", "Anders, Who Opened the Gate", 2, 2, 4, "soldier", "veteran", {
    rarity: "legendary", eventOnly: true, tsElite: true,
    text: "While he marches with you, he opens one locked cellar on the road each act. Something always follows him through.",
  });
  CARD_ART.ts_anders = ART.anders;
  CARD_LORE.ts_anders = "He had the river gate the night Helion sold his camp. He lifted the bar for the grey cloaks. He still has the key.";
  cardUpgradePaths.ts_anders = {
    gatewarden: { name: "Anders, the Gatewarden", cost: 3, atk: 3, hp: 7, guard: true, tsToll: 2, text: "Guard. Toll (2).", art: ART.gatewarden,
      lore: "Your old comrade, sober, standing in a gate he will never open again." },
    debt: { name: "Anders, the Debt Paid", cost: 3, atk: 2, hp: 7, guard: true, text: "Guard. Once per battle, if your captain would fall, Anders falls in their place and your captain is left at 1 health.", art: ART.debt,
      lore: "He sold you once. He means to be standing between you and the blade when it matters." },
    turncoat: { name: "Anders, the Grey Turncoat", cost: 2, atk: 3, hp: 4, tsSneak: true, text: "Sneak. Enemies he strikes go quiet and skip their next attack.", art: ART.turncoat,
      lore: "He knows how the grey cloaks move, because he let them in. Now he moves like them." },
  };
  for (const p of Object.keys(cardUpgradePaths.ts_anders)) registerTrainedCard("ts_anders", p);
  const PATH_BY_ORIGIN = { merc: "gatewarden", prisoner: "debt", cult: "turncoat" };
  const priorCanTrain = canTrainCard;
  window.canTrainCard = canTrainCard = (id) => (baseCardId(id) === "ts_anders" ? false : priorCanTrain(id));
  const isAnders = (u, path) => {
    const id = u?.cardId || u?.id || "";
    return baseCardId(id) === "ts_anders" && (!path || id.split(":")[2] === path);
  };

  /* ── the grey cloaks, the buyers' men ── */
  enemy("ts_greycloak", "Grey Cloak", 3, 4, "soldier", { text: "The buyers' men. They don't speak, and they don't stop." });
  enemy("ts_greyknife", "Grey Cloak Knife", 4, 2, "soldier", { tsHunt: true, text: "Hunt." });
  enemy("ts_greyfactor", "The Grey Factor", 3, 6, "soldier", { guard: true, text: "Guard. He keeps the buyers' accounts." });
  CARD_ART.ts_greycloak = ART.cloak;
  CARD_ART.ts_greyknife = ART.cloak;
  CARD_ART.ts_greyfactor = ART.factor;
  CARD_LORE.ts_greycloak = "Grey cloaks, no lanterns, no names. They came through the river gate that night, and they're still collecting.";
  CARD_LORE.ts_greyknife = "They don't fight fair. They fight finished.";
  CARD_LORE.ts_greyfactor = "Somebody has to keep the accounts. The buyers never forget a debt.";
  ENEMY_PORTRAIT_CARDS.ts_greycloaks = "ts_greyfactor";
  const GREY_FIGHT = (act) => ({
    name: "The Grey Cloaks",
    hp: 34 + act * 8,
    plan: [["ts_greycloak", "ts_greyknife"], ["ts_greycloak"], ["ts_greyfactor", "ts_greyknife"], ["ts_greycloak", "ts_greycloak"], ["ts_greyknife"]],
    rule: "The buyers' men came for the last witness. They want Anders, and anyone standing next to him.",
    kind: "ts_greycloaks",
  });

  /* ── state ── */
  const withYou = () => !!R?.tsAnders?.with && (R.deck || []).some((id) => baseCardId(id) === "ts_anders");
  const plainEvents = (rows, from = 0) =>
    rows.slice(from).flat().filter((n) => n.type === "event" && !n.done && !n.dstop && !n.mercenary && !n.tsBrakkus && !n.tsAnders && !n.tsCellar);
  function placeCellar(rows, from) {
    const n = rnd(plainEvents(rows, Math.max(1, from)));
    if (n) n.tsCellar = true;
    return n;
  }

  /* ── the map ── */
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    if (act === 0 && window.tsHappening("anders")) {
      // a quiet event on the early road; if Brakkus took the last one, a plain battle turns into one
      const n = rnd(plainEvents(rows.slice(1, 6))) || rnd(rows.slice(1, 6).flat().filter((x) => x.type === "battle" && !x.dstop && !x.mercenary));
      if (n) { n.type = "event"; n.tsAnders = true; }
    }
    if (act > 0 && withYou()) {
      placeCellar(rows, 2);
      if (act === 1 && !R.tsAnders.cloaks) {
        const n = rnd(rows.slice(3, 7).flat().filter((x) => x.type === "battle" && !x.dstop));
        if (n) { n.tsGreyCloaks = true; R.tsAnders.cloaks = true; }
      }
    }
    return rows;
  };
  const LABEL = {
    tsAnders: ["✧", "A Drunk at the Ford", "A man at the ford with a bottle and an old iron key"],
    tsCellar: ["⌂", "A Locked Cellar", "Anders has a key for this"],
    tsGreyCloaks: ["☗", "The Grey Cloaks", "Men in grey cloaks wait on this road"],
  };
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog) continue;
      const k = Object.keys(LABEL).find((k) => n[k]);
      if (!k || (k === "tsCellar" && !withYou())) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      btn.classList.add("tsh-anders");
      const m = btn.querySelector(".campaign-marker"), nm = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = LABEL[k][0];
      if (nm) nm.textContent = LABEL[k][1];
      btn.title = LABEL[k][2];
    }
    return r;
  };

  /* ── stops ── */
  function scene(art, label, title, paras, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene tsh-scene" style="--road-stop-art:url('${abs(art)}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${paras.map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions">${actions}</div></article></section>`;
  }
  const done = (a, art, label, title) => scene(art, label, title, [a.tsDone], `<button class="primary" onclick="completeStop()">Continue →</button>`);
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.tsAnders && a.type === "event" && !a.tsRite) return meetStop();
    if (a?.tsCellar && a.type === "event" && !a.tsRite) return cellarStop();
    if (a?.tsGreyCloaks && a.type === "battle" && !a.tsGreyFight && (withYou() || a.tsDone)) return cloaksStop();
    return priorShow.apply(this, arguments);
  };

  /* the ford */
  const WHO = {
    merc: "It's Anders. He had the second watch at the river gate with you, the night he lifted the bar.",
    prisoner: "It's Anders. The guard who lifted the bar of the river gate, the night they came for the cages.",
    cult: "It's Anders. You were down at the river that night. You watched him lift the bar, and you didn't shout.",
  };
  const PLEA = {
    merc: [["anders", "No. No, you're dead. I saw the fire take the whole north line."], ["anders", "They said nobody would get hurt. Helion said. I'm sorry. Gods, I'm so sorry."]],
    prisoner: [["anders", "You. From the cages."], ["anders", "Please. I didn't know they'd take you too. I swear on my mother's grave I didn't know."]],
    cult: [["anders", "You saw me. You saw me lift the bar, and you didn't make a sound."], ["anders", "So we're the same, you and me. Sit down. Have a drink with a traitor."]],
  };
  const GATE = {
    help: [["anders", "Don't look at me like that. Your hands were on that bar too."]],
    stop: [["anders", "You tried to stop me. I put you in the mud for it. I've been sorry every night since."]],
  };
  function meetStop() {
    const a = R.active;
    if (a.tsDone) return done(a, ART.ford, "ROADSIDE ENCOUNTER", "A drunk at the ford");
    const again = !!A().met;
    scene(ART.ford, "ROADSIDE ENCOUNTER", "A drunk at the ford", [
      "A man sits at the ford with his boots in the water and a bottle in his lap, an old iron key on a chain around his neck. When he looks up and sees your face, the colour goes out of his.",
      WHO[origin()] || WHO.merc,
      ...(again ? ["He flinches before you've said a word, as if he has watched you walk up to this ford before."] : []),
    ],
      `<button onclick="tsAnders('take')">Take him with you. He still has the key.</button>` +
      `<button onclick="tsAnders('leave')">Leave him to his bottle.</button>` +
      `<button onclick="tsAnders('kill')">Settle it here, for the camp.</button>`);
    if (!a.tsTalked) {
      a.tsTalked = true;
      say([...(PLEA[origin()] || PLEA.merc), ...(GATE[story().origin?.gate] || [])]);
    }
  }
  window.tsAnders = function (opt) {
    const a = R?.active;
    if (!a?.tsAnders || a.tsDone) return;
    setA({ met: (A().met || 0) + 1 });
    if (opt === "take") {
      R.deck.push("ts_anders");
      if (typeof discover === "function") discover("ts_anders");
      R.tsAnders = { with: true };
      const n = placeCellar(R.route, (a.row || 0) + 1);
      R.journal.push("Anders, who opened the river gate, joined the company.");
      a.tsDone = "Anders pours the rest of the bottle into the river and gets up. He walks behind the company, not with it.";
      say([["anders", "I've still got it. The key. Every lock Helion ever owned, from here to the abbey."], ["anders", "I'll open what I can for you. But something always comes through behind me. Remember that."], ...(n ? [["narrator", "Somewhere ahead on the road, a cellar door waits for his key."]] : [])]);
    }
    if (opt === "leave") {
      a.tsDone = "You leave him at the ford. When you look back from the far bank, he's still watching you, and the bottle is still full.";
      R.journal.push("Left Anders at the ford.");
    }
    if (opt === "kill") {
      setA({ fate: "killed" });
      a.tsDone = "It's quick. He doesn't fight it. The key goes into the river with him.";
      R.journal.push("Killed Anders at the ford, for the camp.");
      say([["anders", "…That's fair. That's fair."]]);
    }
    save();
    meetStop();
  };

  /* a locked cellar */
  function cellarStop() {
    const a = R.active;
    if (a.tsDone) return done(a, ART.ford, "ON THE ROAD", "A locked cellar");
    if (!withYou()) {
      a.tsDone = "A cellar door half-sunk in the bank, locked fast. You don't have the key.";
      save();
      return done(a, ART.ford, "ON THE ROAD", "A locked cellar");
    }
    scene(ART.ford, "ON THE ROAD", "A locked cellar", [
      "A door half-sunk in the bank, iron-bound and padlocked. Anders sorts through the keys on his chain and finds one that fits.",
      "\"Helion stored things all along this road,\" he says. \"He never came back for most of it.\"",
    ], `<button class="primary" onclick="tsAndersCellar()">Open it · gold and a rare card, but something follows you</button><button onclick="tsAndersCellar(true)">Leave it shut</button>`);
  }
  window.tsAndersCellar = function (leave) {
    const a = R?.active;
    if (!a?.tsCellar || a.tsDone) return;
    if (leave) {
      a.tsDone = "Anders hangs the key back on its chain. \"Probably wise,\" he says, and doesn't sound sure.";
    } else {
      const card = (typeof cardChoices === "function" ? cardChoices(true) : [])[0];
      R.gold += 50;
      if (card) { R.deck.push(card); if (typeof discover === "function") discover(card); }
      R.tsAmbush = true;
      a.tsDone = `Inside: 50 gold${card ? ", and " + C[card].name + ", which joins your deck" : ""}. When you climb back out, the road behind you is very quiet. Too quiet.`;
      R.journal.push("Anders opened a locked cellar: 50 gold" + (card ? " and " + C[card].name : "") + ".");
      say([["anders", "There. Now listen. Hear that? Behind us."], ["anders", "Every gate I open lets something in. Next time we fight, they'll be there."]]);
    }
    save();
    cellarStop();
  };
  // whatever followed you through the cellar door joins the next fight
  TS_EVENTS.on("battle:start", ({ kind }) => {
    if (!B || !R?.tsAmbush || kind === "boss" || R.active?.tsGreyFight) return;
    R.tsAmbush = false;
    for (let k = 0; k < 2; k++) {
      const slot = [2, 3, 1, 4, 0, 5].find((i) => !B.foes.some((f) => f.hp > 0 && f.slot === i));
      if (slot === undefined) break;
      const u = unit(k ? "ts_greyknife" : "ts_greycloak");
      u.slot = slot;
      u.tsArrived = B.turn;
      B.foes.push(u);
    }
    addLog("AMBUSH: grey cloaks followed you through the cellar door.");
    renderBattle();
  });

  /* the grey cloaks */
  function cloaksStop() {
    const a = R.active;
    if (a.tsDone) return done(a, ART.gate, "ON THE ROAD", "The grey cloaks");
    scene(ART.gate, "ON THE ROAD", "The grey cloaks", [
      "They're waiting on the road as if they knew you'd come this way: grey cloaks, no lanterns, no faces you could describe afterwards.",
      "Their leader doesn't draw. He holds up a purse. \"One hundred and twenty silver for the gate guard. He's the last who saw our faces that night. You owe him nothing. He sold you first.\"",
      "Behind you, Anders has gone very still.",
    ],
      `<button onclick="tsAndersCloaks('sell')">Sell him · 120 gold</button><button class="primary" onclick="tsAndersCloaks('fight')">Fight for him</button>`);
  }
  window.tsAndersCloaks = function (opt) {
    const a = R?.active;
    if (!a?.tsGreyCloaks || a.tsDone || a.tsGreyFight) return;
    if (opt === "sell") {
      R.deck = R.deck.filter((id) => baseCardId(id) !== "ts_anders");
      R.gold += 120;
      R.tsAnders.with = false;
      setA({ fate: "sold" });
      a.tsDone = "They take him into the trees. He doesn't look back. You don't either.";
      R.journal.push("Sold Anders to the grey cloaks for 120 gold.");
      say([["anders", "…That's fair. That's fair. I'd have done the same."], ["greycloak", "The buyers thank you. They'll remember your name. They remember everyone's."]]);
      save();
      return cloaksStop();
    }
    say([["anders", "You'd fight them? For me?"], ["greycloak", "Then you can both go into the book."]], () => {
      a.tsGreyFight = true;
      a.encounter = GREY_FIGHT(R.act);
      save();
      beginBattle();
    });
  };
  TS_EVENTS.on("battle:won", ({ node }) => {
    if (!node?.tsGreyFight || !R) return;
    R.tsAndersFate = "pending";
    save();
    setTimeout(fate, 500);
  });
  function fate() {
    if (R?.tsAndersFate !== "pending") return;
    const path = PATH_BY_ORIGIN[origin()] || "gatewarden";
    modal(
      `<small>THE GREY CLOAKS</small><h2>Anders sits down in the road.</h2>` +
        `<p>The last grey cloak dies with a smile. "The buyers don't forget a debt," he says. "Not in this life. Not in the next one." Anders sits down in the mud and laughs until it turns into something else. "Why?" he says. "Why would you?"</p>` +
        `<div class="actions"><button class="primary" onclick="tsAndersFate('keep')">Keep him. He rides with you · becomes ${esc(cardUpgradePaths.ts_anders[path].name)}</button>` +
        `<button onclick="tsAndersFate('spare')">Let him go home.</button><button onclick="tsAndersFate('kill')">Finish what the grey cloaks started.</button></div>`,
    );
  }
  const LINES = {
    gatewarden: [["anders", "Then I'll hold the gate this time. Shut. For as long as you need it shut."]],
    debt: [["anders", "I owe you a life. I know which one. When it comes, I'll be standing in front of you."]],
    turncoat: [["anders", "I know how they move. I let them in once. Now I'll let them in to something worse: me."]],
  };
  window.tsAndersFate = function (f) {
    if (R?.tsAndersFate !== "pending") return;
    R.tsAndersFate = f;
    closeModal();
    if (f === "keep") {
      const path = PATH_BY_ORIGIN[origin()] || "gatewarden";
      const k = registerTrainedCard("ts_anders", path);
      const i = R.deck.findIndex((id) => baseCardId(id) === "ts_anders");
      if (i >= 0) R.deck[i] = k; else R.deck.push(k);
      if (typeof discover === "function") discover(k);
      setA({ fate: "recruited", path });
      R.journal.push("Anders stayed with the company and became " + C[k].name + ".");
      say([...LINES[path], ["narrator", "Anders becomes " + C[k].name + "."]]);
    } else {
      R.deck = R.deck.filter((id) => baseCardId(id) !== "ts_anders");
      R.tsAnders.with = false;
      if (f === "spare") {
        setA({ fate: "spared" });
        R.journal.push("Let Anders go home after the grey cloaks fell.");
        say([["anders", "Home. I don't think I have one. I'll find a bar. You'll know which one."]]);
      } else {
        setA({ fate: "killed" });
        R.journal.push("Killed Anders after the grey cloaks fell.");
        say([["anders", "…Of course. Of course you would. I'd have done the same."]]);
      }
    }
    save();
  };
  const priorRewards = rewards;
  window.rewards = rewards = function () {
    const r = priorRewards.apply(this, arguments);
    if (R?.tsAndersFate === "pending" && document.getElementById("modal")?.classList.contains("hidden")) setTimeout(fate, 300);
    return r;
  };

  /* ── his paths in battle ── */
  // The Debt Paid: once per battle he falls in your captain's place
  const priorEnd = checkEnd;
  window.checkEnd = checkEnd = function () {
    if (B && B.hp <= 0 && !B.tsDebtPaid) {
      const u = live(B.allies).find((x) => isAnders(x, "debt"));
      if (u) {
        B.tsDebtPaid = true;
        B.hp = 1;
        u.hp = 0;
        addLog("ANDERS STEPS IN FRONT OF THE BLOW. The debt is paid; your captain stands at 1 health.");
        cleanup();
      }
    }
    return priorEnd.apply(this, arguments);
  };
  // The Grey Turncoat: enemies he strikes skip their next attack. The blow lands after its
  // animation, so the strike is remembered and checked when the board is drawn again.
  const priorTarget = enemyTarget;
  window.enemyTarget = enemyTarget = function (i) {
    const by = B && !targeting && typeof attack === "number" ? B.allies[attack] : null;
    const foe = B?.foes?.[i];
    if (by && foe && isAnders(by, "turncoat")) B.tsTurncoatHit = { foe, hp: foe.hp, turn: B.turn };
    return priorTarget.apply(this, arguments);
  };
  TS_EVENTS.on("battle:rendered", () => {
    const h = B?.tsTurncoatHit;
    if (!h) return;
    if (h.turn !== B.turn) return void (B.tsTurncoatHit = null);
    if (!(h.foe.hp < h.hp)) return;
    B.tsTurncoatHit = null;
    if (h.foe.hp > 0) {
      h.foe.tsQuiet = B.turn;
      addLog((C[h.foe.id]?.name || "The enemy") + " goes quiet.");
    }
  });
  const priorAttack = enemyAttack;
  window.enemyAttack = enemyAttack = function (u) {
    if (B && u && u.tsQuiet === B.turn) return 0;
    return priorAttack.apply(this, arguments);
  };

  /* ── traces at the Horned Boar ── */
  window.tsBoarGuestList.push(() => {
    if (A().fate !== "spared") return null;
    const brakkus = !!story().found?.skrall;
    return {
      key: "anders", name: "Anders", img: ART.anders,
      line: rnd([
        "I'm on water now. Mostly. The keeper waters the wine anyway, so it's hard to tell.",
        "I still have the key. I don't open anything with it. I just like knowing where it is.",
        ...(brakkus ? ["The waterboy came in last week. Brakkus. He looked at me for a long time, then bought me a drink. I don't know which was worse."] : []),
      ]),
    };
  });
})();
/* ── end ts-happening-anders ── */

/* ── ts-happening-crimson: the Crimson One, the plague god ──
   Act I: a plague cart with a red-robed physician tending the sick. Help him, and red roads
   appear ahead; drive him off, and they appear anyway, harder. Red battles bring his fevered
   minions and pay a rare card and gold. Clear two red battles before Act III and the Crimson
   One waits in Act III himself. Beat him, and your captain comes out of it infected, with a
   crimson card of their own: one per captain. An infected captain stays infected in later
   loops (the card starts in their deck), coughs at the Horned Boar, and gets two extra
   choices at the end of their own story: give in to the fever, or burn it out. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const live = (a) => (a || []).filter((u) => u.hp > 0);
  const abs = (p) => new URL(p, location.href).href;
  const capKey = (co, k) => co + ":" + k;
  const infected = (co, k) => story().fever?.[capKey(co, k)] || null; // "infected" | "champion" | "cured"
  const setFever = (co, k, v) => TS_STORE.update("story", (s) => { s.fever = { ...(s.fever || {}), [capKey(co, k)]: v }; });
  const capName = (co, k) => (window.tsCaptainName ? window.tsCaptainName(co, k) : "your captain");
  const capImg = (co, k) => (typeof PORTRAIT_ART !== "undefined" && typeof CAPTAIN_KEYS !== "undefined" ? PORTRAIT_ART["cap_" + CAPTAIN_KEYS[co]?.[k]] : null);

  window.TS_HAPPENINGS.crimson = { name: "The Crimson One" };

  const ART = {
    cart: "assets/95dc289cd763.webp",
    one: "assets/d04872e16b5c.webp",
    afflicted: "assets/7a1d31bede9d.webp",
    fever: "assets/e3b905ac71bd.webp",
  };
  // the twelve crimson cards' pictures, by company and captain
  const CARD_IMG = [
    ["assets/4a6717b3f150.webp", "assets/adcee307d826.webp", "assets/f1012b1c47c4.webp"],
    ["assets/d007c5f8f6aa.webp", "assets/e207d6fde9a2.webp", "assets/e52c08f97353.webp"],
    ["assets/c84d4fbc54b5.webp", "assets/5433f0dbbff6.webp", "assets/5f9e6298b151.webp"],
    ["assets/57eb8cf07dfc.webp", "assets/42096794e840.webp", "assets/2a52a80150b8.webp"],
  ];
  const SPK = (window.tsStorySpeakers ??= {});
  SPK.crimson = { name: "The Red Physician", img: ART.one };

  /* ── his minions and himself ── */
  enemy("ts_crim_afflicted", "Crimson Afflicted", 2, 5, "soldier", { text: "Fevered. It doesn't feel the blows." });
  enemy("ts_crim_fever", "Fever-Bearer", 3, 4, "soldier", { tsHunt: true, text: "Hunt." });
  enemy("ts_crim_one", "The Crimson One", 4, 12, "soldier", { guard: true, text: "Guard. The plague that Faraday pays to keep away." });
  CARD_ART.ts_crim_afflicted = ART.afflicted;
  CARD_ART.ts_crim_fever = ART.fever;
  CARD_ART.ts_crim_one = ART.one;
  CARD_LORE.ts_crim_afflicted = "They were travellers once. Now they are a symptom.";
  CARD_LORE.ts_crim_fever = "It carries the fever ahead of the cart, so the road is ready when he comes.";
  CARD_LORE.ts_crim_one = "A gentle physician with red hands. Faraday pays the silent goddess so that he never reaches its gates.";
  ENEMY_PORTRAIT_CARDS.ts_crimson = "ts_crim_one";

  /* ── the twelve crimson cards, one per captain ── */
  const custom = (window.TS_RW_CUSTOM ??= {});
  const allies = () => live(B?.allies);
  custom.crimTempAll = (ctx, n) => allies().forEach((u) => { u.atk += n; (B.tsCrimTemp ||= []).push([u, n]); });
  custom.crimGrowAll = (ctx, n) => allies().forEach((u) => (u.atk += n));
  custom.crimHurtAllies = (ctx, n) => allies().forEach((u) => tsDamageUnit(u, n));
  custom.crimReadyAll = () => allies().forEach((u) => (u.ready = true));
  custom.crimHealAllies = (ctx, n) => allies().forEach((u) => (u.hp = Math.min(u.max || u.hp + n, u.hp + n)));
  custom.crimFoesWeaken = (ctx, d) => live(B?.foes).forEach((f) => { f.atk = Math.max(0, f.atk - d.atk); tsDamageUnit(f, d.dmg); });
  custom.crimFoesGrow = (ctx, n) => live(B?.foes).forEach((f) => (f.atk += n));
  custom.crimBlade = (ctx, d) => { const t = ctx.target; if (t && t !== "commander") { t.atk += d.atk; tsDamageUnit(t, d.dmg); } };
  custom.crimRedWater = (ctx, d) => {
    const before = live(B?.foes);
    before.forEach((f) => tsDamageUnit(f, d.dmg));
    const died = before.filter((f) => f.hp <= 0).length;
    if (died && B) B.hp = Math.min(R.max, B.hp + d.heal * died);
  };
  custom.crimSac = (ctx) => { if (ctx.target && ctx.target !== "commander") sacrifice(ctx.target); };
  // temporary attack from the Red Banner wears off at the end of the turn
  TS_EVENTS.on("turn:start", () => {
    if (!B?.tsCrimTemp) return;
    for (const [u, n] of B.tsCrimTemp) u.atk = Math.max(0, u.atk - n);
    B.tsCrimTemp = null;
  });
  const S = (name, cost, text, ops, more = {}) => ({ name, cost, text, ops, ...more });
  const CARDS = [
    [
      S("Murrow's Red Banner", 1, "Your units gain +2 Attack this turn. Your captain loses 2 health.", [["custom", "crimTempAll", 2], ["loseHp", 2]]),
      S("The Fever Levy", 1, "Summon two Recruits with +1/+1. Your captain loses 1 health.", [["summonBuffed", "recruit", { n: 2, atk: 1, hp: 1 }], ["loseHp", 1]]),
      S("Fever Drill", 0, "Ready all your units. Each of them takes 1 damage.", [["custom", "crimReadyAll"], ["custom", "crimHurtAllies", 1]]),
    ],
    [
      S("Crimson Psalm", 2, "Deal 3 damage to all enemies. Your units take 1 damage.", [["hitAll", 3], ["custom", "crimHurtAllies", 1]], { damaging: true }),
      S("The Red Last Rite", 1, "Sacrifice an ally. Heal your captain 8.", [["custom", "crimSac"], ["healCaptain", 8]], { target: "ally" }),
      S("Sermon of Rot", 2, "Enemy units lose 1 Attack and take 2 damage.", [["custom", "crimFoesWeaken", { atk: 1, dmg: 2 }]], { damaging: true }),
    ],
    [
      S("The Paybook in Red", 1, "Gain 2 energy. Your captain loses 3 health.", [["energy", 2], ["loseHp", 3]]),
      S("The Fevered Blade", 1, "Give an ally +4 Attack for this battle. It takes 2 damage.", [["custom", "crimBlade", { atk: 4, dmg: 2 }]], { target: "ally" }),
      S("The Fever That Won't Kill", 1, "Heal your captain 6. Your units take 1 damage.", [["healCaptain", 6], ["custom", "crimHurtAllies", 1]]),
    ],
    [
      S("Red-Maw Fever", 1, "Your units gain +1 Attack for this battle. Your captain loses 2 health.", [["custom", "crimGrowAll", 1], ["loseHp", 2]]),
      S("The Fever Poultice", 1, "Heal your units 3. Enemy units gain +1 Attack.", [["custom", "crimHealAllies", 3], ["custom", "crimFoesGrow", 1]]),
      S("Red Water", 2, "Deal 2 damage to all enemies. Heal your captain 2 for each enemy unit that dies.", [["custom", "crimRedWater", { dmg: 2, heal: 2 }]], { damaging: true }),
    ],
  ];
  const cardId = (co, k) => `ts_crim_${co}_${k}`;
  CARDS.forEach((row, co) =>
    row.forEach((d, k) => {
      const id = cardId(co, k);
      spell(id, d.name, d.cost, d.text, "rwSpell", "rites", {
        rarity: "legendary", eventOnly: true, tsCrimson: true, target: d.target, damaging: !!d.damaging, rw: { ops: d.ops },
      });
      CARD_ART[id] = CARD_IMG[co]?.[k] || capImg(co, k) || ART.one;
      CARD_LORE[id] = `${capName(co, k)} came out of the Crimson One's fever with this. It hasn't left since.`;
    }),
  );
  window.tsCrimsonCards = { cardId, ART };

  /* ── the map ── */
  const RED = () => R?.tsCrimson;
  // stops you can still walk to from `at` (row, lane), going forward along the roads
  function ahead(rows, at) {
    let lanes = new Set([at.lane]);
    const out = new Set();
    for (let r = at.row + 1; r < rows.length; r++) {
      const next = new Set();
      for (const x of rows[r]) if ([...lanes].some((l) => routeConnected(l, x))) { out.add(x); next.add(x.lane); }
      lanes = next;
    }
    return out;
  }
  function markRed(rows, from, n, at) {
    const pool = rows.slice(Math.max(1, from)).flat().filter((x) => x.type === "battle" && !x.dstop && !x.tsGreyCloaks && !x.tsRed && !x.done);
    // the first red roads are ones you can actually walk into
    if (at) {
      const near = ahead(rows, at), mine = pool.filter((x) => near.has(x));
      for (let i = 0; i < n && mine.length; i++) {
        const x = mine.splice(Math.floor(Math.random() * mine.length), 1)[0];
        x.tsRed = true;
        pool.splice(pool.indexOf(x), 1);
      }
      n -= rows.flat().filter((x) => x.tsRed && near.has(x)).length;
    }
    for (let i = 0; i < n && pool.length; i++) pool.splice(Math.floor(Math.random() * pool.length), 1)[0].tsRed = true;
  }
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    if (act === 0 && window.tsHappening("crimson")) {
      const n = rnd(rows.slice(1, 5).flat().filter((x) => x.type === "event" && !x.dstop && !x.mercenary && !x.tsBrakkus && !x.tsAnders && !x.tsCellar))
        || rnd(rows.slice(1, 5).flat().filter((x) => x.type === "battle" && !x.dstop && !x.mercenary));
      if (n) { n.type = "event"; n.tsCrimsonCart = true; }
    }
    if (act > 0 && RED()) {
      markRed(rows, 2, 2);
      if (act === 2 && RED().cleared >= 2 && !RED().lair) {
        const n = rnd(rows.slice(4, 8).flat().filter((x) => x.type === "battle" && !x.dstop && !x.tsRed));
        if (n) { n.tsCrimsonLair = true; n.tsRed = false; RED().lair = true; }
      }
    }
    return rows;
  };
  const LABEL = {
    tsCrimsonCart: ["✚", "A Plague Cart", "A red-robed physician tends the sick by the road"],
    tsCrimsonLair: ["✹", "The Crimson One", "The plague god waits here"],
    tsRed: ["✚", null, "A red road: the fever got here first. Harder, and it pays"],
  };
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog) continue;
      const k = Object.keys(LABEL).find((k) => n[k]);
      if (!k) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      btn.classList.add("tsh-red");
      const m = btn.querySelector(".campaign-marker"), nm = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = LABEL[k][0];
      if (nm && LABEL[k][1]) nm.textContent = LABEL[k][1];
      else if (nm && k === "tsRed" && !/^Red /.test(nm.textContent)) nm.textContent = "Red " + nm.textContent;
      btn.title = LABEL[k][2];
    }
    return r;
  };

  /* ── the plague cart ── */
  function scene(art, label, title, paras, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene tsh-scene" style="--road-stop-art:url('${abs(art)}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${paras.map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions">${actions}</div></article></section>`;
  }
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.tsCrimsonCart && a.type === "event" && !a.tsRite) return cartStop();
    return priorShow.apply(this, arguments);
  };
  function cartStop() {
    const a = R.active;
    if (a.tsDone)
      return scene(ART.cart, "ROADSIDE ENCOUNTER", "A plague cart", [a.tsDone], `<button class="primary" onclick="completeStop()">Continue →</button>`);
    const met = story().crimsonMet || 0;
    scene(ART.cart, "ROADSIDE ENCOUNTER", "A plague cart", [
      "A covered cart stands in the mud with its horses unhitched. Sick travellers lie on straw around it under grey blankets, and a tall physician in a deep red robe moves between them, kneeling, touching foreheads, murmuring. His hands are red to the wrist.",
      "\"Don't be afraid,\" he says, without looking up. \"Nothing here is catching. Not yet.\"",
      ...(met ? ["He looks up at you as if he's been expecting you for a long time. \"You again,\" he says, pleased."] : []),
    ],
      `<button onclick="tsCrimsonCart('help')">Help him tend the sick</button><button onclick="tsCrimsonCart('drive')">Drive him off the road</button>`);
  }
  window.tsCrimsonCart = function (opt) {
    const a = R?.active;
    if (!a?.tsCrimsonCart || a.tsDone) return;
    TS_STORE.update("story", (s) => { s.crimsonMet = (s.crimsonMet || 0) + 1; });
    const spite = opt === "drive";
    R.tsCrimson = { spite, cleared: 0 };
    markRed(R.route, (a.row || 0) + 1, 2, { row: a.row || 0, lane: a.lane });
    if (spite) {
      a.tsDone = "He goes without a word. Where his cart stood, the grass is already turning red. Further down the road, so is everything else.";
      R.journal.push("Drove the red physician off the road. The fever went ahead of you anyway.");
      say([["crimson", "Of course. Go on, then. I'll make the road ready for you."], ["narrator", "Ahead of you, some of the roads have gone red. They'll be harder now."]]);
    } else {
      a.tsDone = "You help him until dark. When you leave, the sick are sleeping, and the physician waves you off like an old friend. Some of the roads ahead have gone red.";
      R.journal.push("Helped the red physician tend the sick. Red roads appeared ahead.");
      say([["crimson", "Thank you. Most people run. I'll remember you. I remember everyone who stays."], ["crimson", `And ${capName(R.company, R.captain)}. Such a strong heart. It would carry a fever a long way.`], ["narrator", "Ahead of you, some of the roads have gone red."]]);
    }
    save();
    cartStop();
  };

  /* ── red battles and the lair ── */
  const LAIR = () => ({
    name: "The Crimson One",
    hp: 40,
    plan: [["ts_crim_afflicted", "ts_crim_fever"], ["ts_crim_afflicted"], ["ts_crim_one", "ts_crim_fever"], ["ts_crim_afflicted", "ts_crim_afflicted"], ["ts_crim_fever"]],
    rule: "Fever: at the start of your turn, each of your units loses 1 health (not below 1).",
    kind: "ts_crimson",
  });
  const priorChoose = chooseEncounter;
  window.chooseEncounter = chooseEncounter = function () {
    if (R?.active?.tsCrimsonLair && !R.active.encounter) R.active.encounter = LAIR();
    return priorChoose.apply(this, arguments);
  };
  const TAUNT = [
    (n) => `Can you hear it yet, ${n}? In your chest. Like a second heart.`,
    (n) => `He's coming for ${n}. He likes the strong ones. They last.`,
    (n) => `${n} is warm. So warm. The fever likes ${n}.`,
  ];
  TS_EVENTS.on("battle:start", ({ kind }) => {
    if (!B || !R || kind === "boss") return;
    const a = R.active;
    if (a?.tsCrimsonLair) {
      B.tsCrimsonLair = true;
      setTimeout(() => say([["crimson", "Here you are. I made the road ready, and you walked all of it."], ["crimson", `Let me see ${capName(R.company, R.captain)}. Hold still. This won't hurt for long.`]]), 400);
      return;
    }
    if (!a?.tsRed) return;
    B.tsRedFight = true;
    const boost = RED()?.spite ? 1 : 0;
    for (const id of ["ts_crim_afflicted", "ts_crim_fever"]) {
      const slot = [2, 3, 1, 4, 0, 5].find((i) => !B.foes.some((f) => f.hp > 0 && f.slot === i));
      if (slot === undefined) break;
      const u = unit(id);
      u.slot = slot;
      u.tsArrived = B.turn;
      if (boost) { u.atk += boost; u.hp += boost; u.max = (u.max || u.hp) + boost; }
      B.foes.push(u);
    }
    addLog("RED ROAD: the Crimson One's fevered join the fight.");
    renderBattle();
    setTimeout(() => say([["narrator", "One of the fevered lifts its head and speaks in a voice that isn't its own."], ["crimson", rnd(TAUNT)(capName(R.company, R.captain))]]), 400);
  });
  // the fever in his lair
  TS_EVENTS.on("turn:start", () => {
    if (!B?.tsCrimsonLair || B.turn < 2) return;
    allies().forEach((u) => { if (u.hp > 1) u.hp -= 1; });
    addLog("FEVER: your units lose 1 health.");
  });
  TS_EVENTS.on("battle:won", ({ node }) => {
    if (!R || !node) return;
    if (node.tsRed && RED()) {
      RED().cleared = (RED().cleared || 0) + 1;
      const card = (typeof cardChoices === "function" ? cardChoices(true) : [])[0];
      R.gold += 30;
      if (card) { R.deck.push(card); if (typeof discover === "function") discover(card); }
      R.journal.push("Cleared a red road: 30 gold" + (card ? " and " + C[card].name : "") + ".");
      setTimeout(() => window.toast?.(`Red road cleared · +30 gold${card ? " · " + C[card].name : ""}`), 300);
      save();
    }
    if (node.tsCrimsonLair) {
      R.tsCrimsonPending = true;
      save();
      setTimeout(infect, 600);
    }
  });
  function infect() {
    if (!R?.tsCrimsonPending) return;
    R.tsCrimsonPending = false;
    const co = R.company, k = R.captain, id = cardId(co, k);
    R.deck.push(id);
    if (typeof discover === "function") discover(id);
    setFever(co, k, "infected");
    R.journal.push(`${capName(co, k)} beat the Crimson One, and came out of it fevered. ${C[id].name} joins the deck.`);
    save();
    say([
      ["crimson", "Well done. Truly. Nobody has ever made me bleed before."],
      ["narrator", `He touches ${capName(co, k)}'s cheek as he falls, very gently, with a red hand.`],
      ["crimson", "There. Now I'm in you. I'll be in you next time, too. And the time after that."],
      ["narrator", `${capName(co, k)} is fevered. ${C[id].name} joins your deck.`],
    ]);
  }
  const priorRewards = rewards;
  window.rewards = rewards = function () {
    const r = priorRewards.apply(this, arguments);
    if (R?.tsCrimsonPending) setTimeout(infect, 300);
    return r;
  };

  /* ── an infected captain stays infected across the loops ── */
  const FEVER_LINE = [
    ["Edric hides the cough behind his hand and keeps giving orders.", "Hettie laughs about the fever. Then she coughs until she can't.", "Kael won't let the troops see him sweat. He sweats anyway."],
    ["Vessa calls the fever a hymn and hums along with it.", "Brother Holloway thanks the fever every morning, like a gift.", "Ilse preaches through the coughing fits. The words come out red."],
    ["Greta writes the fever into the paybook as a debt she'll collect.", "Tariq keeps his sword hand still. The other one shakes.", "Old Mercy laughs. \"It won't kill me either. Nothing does.\""],
    ["Tova's wolves won't sleep near her any more.", "Abram doses himself from his own satchel and pretends it works.", "Sef says the water tastes red now."],
  ];
  TS_EVENTS.on("run:start", () => {
    if (!R || R.tsPrologue || infected(R.company, R.captain) !== "infected" && infected(R.company, R.captain) !== "champion") return;
    const id = cardId(R.company, R.captain);
    if (!R.deck.includes(id)) R.deck.push(id);
    R.journal.push(`${capName(R.company, R.captain)} is still fevered. ${C[id].name} is in the deck.`);
    save();
    setTimeout(() => window.tsWhenDialogueIdle?.(() => say([["narrator", FEVER_LINE[R.company]?.[R.captain] || "Your captain coughs. The fever never left."]])), 1200);
  });

  /* ── at the end of their own story: give in, or burn it out ── */
  const THREADS = TS_DATA.captainThreads || [];
  TS_EVENTS.on("run:start", () => {
    // the extra choices exist only while this captain is fevered
    THREADS.forEach((row, co) => (row || []).forEach((t, k) => {
      if (!t?.end?.choices) return;
      t.end.choices = t.end.choices.filter((c) => !c.tsFever);
      if (infected(co, k) !== "infected") return;
      t.end.choices.push(
        { tsFever: "champion", label: "Give in to the fever", lines: [["captain", "It's warm. It's been warm for so long. Let it have me."], ["narrator", "The fever settles in for good. The Crimson One has a champion."]], summary: "gave in to the fever and became the Crimson One's champion." },
        { tsFever: "cured", label: "Burn the fever out, whatever it costs", lines: [["captain", "Hold me down. Use the iron. Don't stop when I scream."], ["narrator", "It takes all night. In the morning the fever is gone, and so is something else."]], summary: "burned the fever out, at a cost." },
      );
    }));
  });
  const priorChooseThread = window.tsCaptainThreadChoose;
  if (priorChooseThread)
    window.tsCaptainThreadChoose = function (i) {
      const co = R?.company, k = R?.captain;
      const c = THREADS[co]?.[k]?.end?.choices?.[i];
      const r = priorChooseThread.apply(this, arguments);
      if (c?.tsFever && R) {
        setFever(co, k, c.tsFever);
        if (c.tsFever === "cured") {
          R.deck = R.deck.filter((id) => id !== cardId(co, k));
          R.max = Math.max(10, R.max - 6);
          R.hp = Math.min(R.hp, R.max);
          R.journal.push(`${capName(co, k)} burned the fever out and lost 6 maximum health for it.`);
        }
        say(c.lines || []);
        try { save(); header(); } catch (e) {}
      }
      return r;
    };

  /* ── at the Horned Boar: fevered captains sit apart and cough ── */
  window.tsBoarGuestList.push(() => {
    const f = story().fever || {};
    const sick = Object.keys(f).filter((key) => f[key] === "infected" || f[key] === "champion");
    if (!sick.length) return null;
    const [co, k] = sick[sick.length - 1].split(":").map(Number);
    return {
      key: "fever-" + co + "-" + k,
      name: capName(co, k),
      img: capImg(co, k),
      line: f[sick[sick.length - 1]] === "champion"
        ? "It doesn't hurt any more. It sings. You'd like the song, I think. Sit closer."
        : rnd([FEVER_LINE[co]?.[k] || "A cough, and then another.", "Don't sit too close. I'm fine. I'm fine.", "The keeper gave me my own table. Nobody else will use the cup."]),
    };
  });
})();
/* ── end ts-happening-crimson ── */

/* ── ts-happening-tigress: the Beastmasters' lost captain ──
   Act I: a weretiger watching the road. After the meeting her claw marks lead to the first
   beast she made (Ashjaw, Act I), then the second (the Striped Matron, Act II). Leave a beast
   unhunted and she hunts you instead: at every inn she takes a card in the night. At the start
   of Act III you face her and her pack (her cubs guard her). Win, and she can ride with you
   for the last act: every enemy that dies around her feeds the beast, and at six she becomes
   it, stronger, and she stops taking orders. Afterwards she sits by the Boar's fire. The beast
   doesn't forget: in later loops she knows you by smell. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const T = () => story().tigress || {};
  const setT = (o) => TS_STORE.update("story", (s) => { s.tigress = { ...(s.tigress || {}), ...o }; });
  const live = (a) => (a || []).filter((u) => u.hp > 0);
  const abs = (p) => new URL(p, location.href).href;
  const nm = (u) => C[u?.cardId || u?.id]?.name || "a unit";

  window.TS_HAPPENINGS.tigress = { name: "Tigress, the lost captain" };

  const ART = {
    road: "assets/2f33e4b11ca3.webp",
    tigress: "assets/d30452fed3a6.webp",
    beast: "assets/ea2bf78330f2.webp",
    ashjaw: "assets/2734b1e5edc3.webp",
    matron: "assets/1bd858cd1b32.webp",
    cub: "assets/1bd858cd1b32.webp", // the Matron's den shows her cubs
  };
  (window.tsStorySpeakers ??= {}).tigress = { name: "Tigress", img: ART.tigress };

  /* ── her beasts and herself, as monsters (09-bosses-monsters.js runs node.monster fights) ── */
  function monster(id, name, atk, hp, extra, lore, art) {
    troop(id, name, 0, atk, hp, "soldier", "monster", { enemy: true, eventOnly: true, beast: true, ...extra });
    Object.assign(C[id], { rarity: "legendary", rare: true });
    CARD_ART[id] = art;
    CARD_LORE[id] = lore;
  }
  monster("ts_tig_ashjaw", "Ashjaw, Her First Hound", 5, 20, { text: "Every second enemy turn it bites twice." },
    "He led her pack for six years. She sold him with the rest, and what came back had her stripes.", ART.ashjaw);
  monster("ts_tig_matron", "The Striped Matron", 5, 26, { text: "Each enemy turn her cubs grow: enemy beasts gain +1 Attack." },
    "The pack's old she-wolf. The bargain made her a mother of things that should never have been born.", ART.matron);
  monster("ts_tig_foe", "Tigress, the Lost Captain", 6, 30, { text: "Her cubs guard her. Every second enemy turn she pounces on your weakest unit for 6." },
    "She sold her own pack alongside Helion. Her price was to become the beast, so that no one could ever cage her again.", ART.tigress);
  enemy("ts_tig_cub", "Striped Cub", 3, 4, "soldier", { guard: true, beast: true, text: "Guard." });
  CARD_ART.ts_tig_cub = ART.cub;
  CARD_LORE.ts_tig_cub = "Half wolf, half something worse. They keep close to her.";
  const bite = (m, times) => {
    for (let n = 0; n < times; n++) {
      const t = typeof window.tsEnemyCombatTargetFor === "function" ? window.tsEnemyCombatTargetFor(m) : null;
      if (t) { const back = effectiveAttack(t); hitAllyFromEnemy(m, t, enemyAttack(m)); hitEnemyWithDevour(t, m, back); }
      else B.hp -= enemyAttack(m);
    }
  };
  Object.assign(window.tsMonsters, {
    ts_ashjaw: {
      name: "Ashjaw, Her First Hound", unit: "ts_tig_ashjaw", lair: "Clawmark Hollow",
      rule: "Slay Ashjaw to win. Every second turn it bites twice.",
      waves: [["warhound"], [], ["warhound"]],
      pre(m) { if (B.turn % 2 === 0) { bite(m, 1); addLog("Ashjaw bites twice."); } },
      danger: () => (B.turn % 2 === 0 ? "Bites twice this enemy turn" : "Bites twice next enemy turn"),
    },
    ts_matron: {
      name: "The Striped Matron", unit: "ts_tig_matron", lair: "The Rendering Den",
      rule: "Slay the Matron to win. Each turn her cubs grow stronger.",
      waves: [["ts_tig_cub"], ["ts_tig_cub"], []],
      pre() { live(B.foes).filter((f) => C[f.id]?.beast && f.id !== "ts_tig_matron").forEach((f) => f.atk++); addLog("The Matron's cubs grow."); },
      danger: () => "Her cubs gain +1 Attack this enemy turn",
    },
    ts_tigress: {
      name: "Tigress, the Lost Captain", unit: "ts_tig_foe", lair: "The Tiger's Road",
      rule: "Slay Tigress to win. Her cubs guard her; every second turn she pounces on your weakest unit.",
      waves: [["ts_tig_cub", "warhound"], ["ts_tig_cub"], ["warhound", "ts_tig_cub"]],
      pre(m) {
        if (B.turn % 2 !== 0) return;
        const t = live(B.allies).sort((a, b) => a.hp - b.hp)[0];
        if (t) { tsDamageUnit(t, 6); addLog("Tigress pounces on " + nm(t) + "."); }
      },
      danger: () => (B.turn % 2 === 0 ? "Pounces this enemy turn (weakest unit, 6)" : "Pounces next enemy turn"),
    },
  });

  /* ── her card: the beast grows with every death around her ── */
  troop("ts_tigress", "Tigress, Half the Beast", 3, 3, 5, "hound", "monster", {
    rarity: "legendary", eventOnly: true, tsElite: true, hunt: true, beast: true,
    text: "Hunt. Every enemy unit that dies while she's on the field feeds the beast (+1 Attack, for the rest of the run). At six, she becomes it.",
  });
  CARD_ART.ts_tigress = ART.tigress;
  CARD_LORE.ts_tigress = "She rides with you because the beast is hungry and you go where the food is. Don't mistake it for anything else.";
  cardUpgradePaths.ts_tigress = {
    beast: { name: "Tigress, the Beast", cost: 3, atk: 9, hp: 9, entry: "ready", hunt: true, beast: true, art: ART.beast,
      text: "Charge. Hunt. She takes no orders: at the start of your turn she attacks a random enemy unit on her own.",
      lore: "There's nothing of the captain left. There's barely anything of the woman." },
  };
  registerTrainedCard("ts_tigress", "beast");
  const priorCanTrain = canTrainCard;
  window.canTrainCard = canTrainCard = (id) => (baseCardId(id) === "ts_tigress" ? false : priorCanTrain(id));
  const isTig = (u, beast) => { const id = u?.cardId || u?.id || ""; return baseCardId(id) === "ts_tigress" && (beast === undefined || (id.split(":")[2] === "beast") === beast); };
  TS_EVENTS.on("unit:deployed", ({ unit: u }) => {
    if (isTig(u, false)) u.atk += Math.min(5, R?.tsTigress?.feral || 0);
  });
  TS_EVENTS.on("cleanup:done", ({ died }) => {
    if (!B || !R?.tsTigress) return;
    const deaths = died.filter((d) => d.side === "foe").length;
    const her = live(B.allies).find((u) => isTig(u, false));
    if (!deaths || !her) return;
    const before = R.tsTigress.feral || 0;
    R.tsTigress.feral = before + deaths;
    her.atk += Math.max(0, Math.min(5, R.tsTigress.feral) - Math.min(5, before));
    if (R.tsTigress.feral >= 6 && !R.tsTigress.beast) {
      R.tsTigress.beast = true;
      const k = registerTrainedCard("ts_tigress", "beast");
      const i = R.deck.findIndex((id) => baseCardId(id) === "ts_tigress");
      if (i >= 0) R.deck[i] = k;
      // she changes on the field, too
      her.cardId = k;
      her.atk = Math.max(her.atk, C[k].atk);
      her.max = Math.max(her.max || her.hp, C[k].hp);
      her.hp = Math.max(her.hp, C[k].hp);
      R.journal.push("Tigress became the beast. She no longer takes orders.");
      setTimeout(() => say([["narrator", "Something tears in her, and the last of the woman goes with it."], ["narrator", "Tigress is the beast now. She fights for you. She doesn't listen to you."]]), 300);
    }
  });
  TS_EVENTS.on("turn:start", () => {
    if (!B) return;
    for (const u of live(B.allies)) {
      if (!isTig(u, true)) continue;
      const f = rnd(live(B.foes));
      if (f) { tsDamageUnit(f, u.atk); addLog("THE BEAST attacks " + nm(f) + " on her own."); }
      u.ready = false;
    }
  });

  /* ── the map ── */
  const TG = () => R?.tsTigress;
  function place(rows, from, to, flag, monsterId) {
    const n = rnd(rows.slice(from, to).flat().filter((x) => x.type === "battle" && !x.dstop && !x.tsRed && !x.tsGreyCloaks && !x.tsCrimsonLair));
    if (n) { n[flag] = monsterId; n.monster = monsterId; n.encounter = null; }
    return n;
  }
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    if (act === 0 && window.tsHappening("tigress")) {
      const n = rnd(rows.slice(1, 4).flat().filter((x) => x.type === "event" && !x.dstop && !x.mercenary && !x.tsBrakkus && !x.tsAnders && !x.tsCrimsonCart && !x.tsCellar))
        || rnd(rows.slice(1, 4).flat().filter((x) => x.type === "battle" && !x.dstop && !x.mercenary));
      if (n) { n.type = "event"; n.tsTigressMeet = true; }
    }
    if (act > 0 && TG()) {
      // a beast left unhunted in the last act: she hunts you instead
      if (!TG().hunted?.[act - 1]) TG().stalk = (TG().stalk || 0) + 1;
      if (act === 1) place(rows, 3, 8, "tsBeast", "ts_matron");
      if (act === 2) place(rows, 1, 3, "tsTigLair", "ts_tigress");
    }
    return rows;
  };
  const LABEL = {
    tsTigressMeet: ["ᚦ", "Claw Marks", "Deep claw marks on the trees. Something is watching the road"],
    tsBeast: ["ᚦ", null, "Her claw marks lead here: one of the beasts she made"],
    tsTigLair: ["ᚦ", "The Tiger's Road", "Tigress and her pack"],
  };
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog) continue;
      const k = Object.keys(LABEL).find((k) => n[k]);
      if (!k) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      btn.classList.add("tsh-claw");
      const m = btn.querySelector(".campaign-marker"), name = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = LABEL[k][0];
      if (name) name.textContent = LABEL[k][1] || window.tsMonsters[n.monster]?.name || name.textContent;
      btn.title = LABEL[k][2];
    }
    return r;
  };

  /* ── the meeting ── */
  function scene(art, label, title, paras, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene tsh-scene" style="--road-stop-art:url('${abs(art)}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${paras.map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions">${actions}</div></article></section>`;
  }
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.tsTigressMeet && a.type === "event" && !a.tsRite) return meetStop();
    // inns: if she is hunting you, she takes a card in the night
    if (a?.type === "camp" && TG()?.stalk && !a.tsStalked && !TG().joined) {
      a.tsStalked = true;
      const pool = R.deck.map((id, i) => [id, i]).filter(([id]) => C[id]?.type === "unit" && !/legendary/.test(C[id]?.rarity || "") && !C[id]?.tsElite);
      const pickd = rnd(pool);
      if (pickd) {
        R.deck.splice(pickd[1], 1);
        R.journal.push(`Tigress took ${C[pickd[0]].name} in the night.`);
        save();
        const r = priorShow.apply(this, arguments);
        setTimeout(() => say([["narrator", `In the night something big moves through the camp without a sound. In the morning ${C[pickd[0]].name} is gone, and there are claw marks on the door.`], ["tigress", "You didn't come hunting. So I did."]]), 300);
        return r;
      }
    }
    return priorShow.apply(this, arguments);
  };
  function meetStop() {
    const a = R.active;
    if (a.tsDone) return scene(ART.road, "ROADSIDE ENCOUNTER", "Claw marks", [a.tsDone], `<button class="primary" onclick="completeStop()">Continue →</button>`);
    const again = (T().met || 0) > 0;
    const beasts = R.company === 3;
    scene(ART.road, "ROADSIDE ENCOUNTER", "Claw marks", [
      "The trees on both sides of the road are scored with claw marks, deep and fresh, at the height of a tall man's head. The company slows without being told.",
      "She's on a low branch above the road: a woman, mostly, with striped skin and amber eyes and claws as long as knives. She doesn't move. She doesn't need to.",
      ...(again ? ["She breathes in slowly through her nose. \"You,\" she says. \"I know that smell. We've done this before, you and I.\""] : []),
      ...(beasts ? ["Your handlers have gone pale. One of them says her name before he can stop himself: Tigress."] : []),
    ],
      `<button class="primary" onclick="tsTigress('hunt')">Follow her tracks · two of her beasts, then her</button><button onclick="tsTigress('leave')">Keep to the road</button>`);
    if (!a.tsTalked) {
      a.tsTalked = true;
      say([
        ["tigress", beasts ? "Beastmasters. My old colours. Do they still sing the hunting songs? I sold the singers." : "Mercenaries. You smell like Helion's road."],
        ["tigress", "I made things, the night I sold my pack. They're out there. Follow my marks and kill them, if you can. Then come and find me."],
      ]);
    }
  }
  window.tsTigress = function (opt) {
    const a = R?.active;
    if (!a?.tsTigressMeet || a.tsDone) return;
    setT({ met: (T().met || 0) + 1 });
    R.tsTigress = { hunted: {}, feral: 0, stalk: 0 };
    // her first beast waits further along this act
    const n = place(R.route, (a.row || 0) + 1, 9, "tsBeast", "ts_ashjaw");
    if (opt === "hunt") {
      a.tsDone = "She's gone before you see her move. Further down the road, fresh claw marks point the way.";
      R.journal.push("Met Tigress on the road. Her claw marks lead to the beasts she made.");
    } else {
      a.tsDone = "You keep to the road. Behind you, something keeps pace with the company through the trees, all day.";
      R.journal.push("Met Tigress on the road and kept going. She followed.");
      say([["tigress", "Suit yourself. I'll follow you, then."]]);
    }
    if (!n) R.tsTigress.hunted[0] = true;
    save();
    meetStop();
  };

  /* ── after each beast, and after her ── */
  const AFTER = {
    ts_ashjaw: [["narrator", "When Ashjaw falls, a voice from the trees says his name, softly, the way you'd call a dog in for the night."], ["tigress", "He led my pack for six years. I sold him first. Helion said the beasts would fetch the best price."]],
    ts_matron: [["narrator", "The Matron dies with her cubs around her. Somewhere close, something big lets out a breath."], ["tigress", "She raised every pup I ever had. I sold her with the rest, and the buyers sent her back like this, to guard the road for them."], ["tigress", "Come to the abbey road. I'll be waiting. It's time."]],
  };
  TS_EVENTS.on("battle:won", ({ node }) => {
    if (!R?.tsTigress || !node) return;
    if (node.tsBeast) {
      R.tsTigress.hunted[R.act] = true;
      R.journal.push(`Killed ${window.tsMonsters[node.tsBeast]?.name}, one of the beasts Tigress made.`);
      save();
      setTimeout(() => window.tsWhenDialogueIdle?.(() => say(AFTER[node.tsBeast] || [])), 600);
    }
    if (node.tsTigLair) {
      R.tsTigressPending = true;
      setT({ beaten: (T().beaten || 0) + 1 });
      save();
      setTimeout(fate, 600);
    }
  });
  function fate() {
    if (!R?.tsTigressPending) return;
    modal(
      `<small>THE TIGER'S ROAD</small><h2>Tigress lies in the leaves.</h2>` +
        `<p>Her cubs are dead around her. She's breathing hard, and laughing. "Good," she says. "Good hunt. The beast likes you. I'm not sure I do."</p>` +
        `<div class="actions"><button class="primary" onclick="tsTigressFate('join')">Let her ride with you to the abbey</button><button onclick="tsTigressFate('go')">Let her go back into the trees</button></div>`,
    );
  }
  window.tsTigressFate = function (f) {
    if (!R?.tsTigressPending) return;
    R.tsTigressPending = false;
    closeModal();
    if (f === "join") {
      R.deck.push("ts_tigress");
      if (typeof discover === "function") discover("ts_tigress");
      R.tsTigress.joined = true;
      setT({ joined: (T().joined || 0) + 1 });
      R.journal.push("Tigress rides with the company for the last road.");
      say([["tigress", "To the abbey, then. Keep feeding the beast, captain. You won't like it when it's full."]]);
    } else {
      R.journal.push("Let Tigress go back into the trees.");
      say([["tigress", "Next time, then. There's always a next time. You've noticed that too, haven't you?"]]);
    }
    save();
  };
  const priorRewards = rewards;
  window.rewards = rewards = function () {
    const r = priorRewards.apply(this, arguments);
    if (R?.tsTigressPending && document.getElementById("modal")?.classList.contains("hidden")) setTimeout(fate, 300);
    return r;
  };

  /* ── by the Boar's fire ── */
  window.tsBoarGuestList.push(() => {
    if (!T().beaten) return null;
    return {
      key: "tigress", name: "Tigress", img: ART.tigress,
      line: rnd([
        "Don't touch the fire. It's mine. I like the warm side of the room.",
        "I can smell you've been here before. Many times. So have I. The beast remembers what the woman forgets.",
        "The keeper keeps a bowl of meat on the hearth for me. Nobody asks what's in it.",
      ]),
    };
  });
  window.tsTigressArt = ART;
})();
/* ── end ts-happening-tigress ── */

/* ── ts-happening-helion: Helion and the Golden Guard ──
   Helion remembers the loops too: every loop takes away the godhood he has bought, and he
   plays a step ahead of you. In Act I he has bought an elite you recruited last run: their
   fight is gold, in his colours, with Golden Guard beside them. Golden banners wait on the
   kinds of road you took last run, and the Golden Guard there is built against your company.
   Each gold fight pays 25 gold and a gold card. Win every gold fight and in Act III he offers
   you a place at his side: Helion himself joins (with 2 Corruption). His card is the best in
   the game and it is bait: finish a run with Helion in your deck and he sells you again, the
   camp all over, until Orsound tears the night back at a cost to himself. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const H = () => story().helionLoop || {};
  const setH = (o) => TS_STORE.update("story", (s) => { s.helionLoop = { ...(s.helionLoop || {}), ...o }; });
  const live = (a) => (a || []).filter((u) => u.hp > 0);
  const abs = (p) => new URL(p, location.href).href;
  const nm = (u) => C[u?.cardId || u?.id]?.name || "a unit";

  window.TS_HAPPENINGS.helion = { name: "Helion and the Golden Guard" };

  const ART = {
    offer: "assets/cfbe0861e655.webp",
    fire: "assets/c921e878f207.webp", // the prologue's burning camp
    helion: "assets/3b416325a061.webp",
    lancer: "assets/a44024706201.webp",
    keeper: "assets/3b1f98a995e9.webp",
    exec: "assets/40d61bc27e8b.webp",
  };

  /* ── the Golden Guard, and the counters he builds for your company ── */
  enemy("ts_gold_lancer", "Golden Lancer", 4, 3, "soldier", { tsHunt: true, text: "Hunt. Built for wide companies: it rides down the weakest." });
  enemy("ts_gold_keeper", "Golden Ledger-Keeper", 3, 5, "soldier", { text: "Each of your units that dies heals the enemy commander 2." });
  enemy("ts_gold_exec", "Golden Executioner", 5, 4, "soldier", { tsHunt: true, text: "Hunt. Built for companies that won't stay dead." });
  CARD_ART.ts_gold_lancer = ART.lancer;
  CARD_ART.ts_gold_keeper = ART.keeper;
  CARD_ART.ts_gold_exec = ART.exec;
  CARD_LORE.ts_gold_lancer = "Helion studies every company he means to buy.";
  CARD_LORE.ts_gold_keeper = "Every soldier you lose is entered in his book, at a profit.";
  CARD_LORE.ts_gold_exec = "For the ones who keep getting up.";
  const COUNTER = [["ts_gold_lancer"], ["ts_gold_keeper"], ["ts_gold_exec"], ["ts_pro_shield"]];
  TS_EVENTS.on("unit:died", ({ unit: u, side }) => {
    if (!B || side !== "ally") return;
    if (live(B.foes).some((f) => f.id === "ts_gold_keeper")) B.enemy = Math.min(B.enemyMax || B.enemy + 2, B.enemy + 2);
  });

  /* ── gold cards (your reward) and Helion himself ── */
  troop("ts_gold_card_blade", "Golden Blade", 2, 3, 4, "soldier", "infantry", { rarity: "rare", rare: true, eventOnly: true, text: "Helion's own steel, taken from his own guard." });
  troop("ts_gold_card_shield", "Golden Shield", 2, 2, 6, "soldier", "infantry", { rarity: "rare", rare: true, eventOnly: true, guard: true, text: "Guard." });
  CARD_ART.ts_gold_card_blade = CARD_ART.ts_pro_blade;
  CARD_ART.ts_gold_card_shield = CARD_ART.ts_pro_shield;
  CARD_LORE.ts_gold_card_blade = "The Golden Guard never break formation. This one did, once.";
  CARD_LORE.ts_gold_card_shield = "Gold on the rim, iron underneath. Like everything of his.";
  troop("ts_helion", "Helion, the Golden Captain", 5, 6, 8, "soldier", "commander", {
    rarity: "legendary", eventOnly: true, tsElite: true, guard: true,
    text: "Guard. Buy: at the start of your turn he buys the strongest enemy unit you can afford (8 gold per Attack) to your side. Unbeaten: while you have 20 gold, a killing blow costs you 20 gold instead. After each battle he sells one of your other units.",
  });
  CARD_ART.ts_helion = ART.helion;
  CARD_LORE.ts_helion = "He has never lost a fight. He has only ever lost the loop. Now he's in your deck, and he is patient.";
  const priorCanTrain = canTrainCard;
  window.canTrainCard = canTrainCard = (id) => (baseCardId(id) === "ts_helion" ? false : priorCanTrain(id));
  const helionHere = () => live(B?.allies).find((u) => (u.cardId || u.id) === "ts_helion");
  // Buy
  TS_EVENTS.on("turn:start", () => {
    const h = helionHere();
    if (!h || !R) return;
    const free = [0, 1, 2, 3, 4, 5].find((s) => !B.allies.some((u) => u.hp > 0 && u.slot === s));
    if (free === undefined) return;
    const f = live(B.foes).filter((x) => !C[x.id]?.boss && C[x.id]?.role !== "monster" && x.atk * 8 <= R.gold).sort((a, b) => b.atk - a.atk || b.hp - a.hp)[0];
    if (!f) return;
    R.gold -= f.atk * 8;
    B.foes.splice(B.foes.indexOf(f), 1);
    f.slot = free;
    f.ready = false;
    B.allies.push(f);
    addLog(`HELION BUYS ${nm(f).toUpperCase()} for ${f.atk * 8} gold. It fights for you now.`);
    try { header(); renderBattle(); } catch (e) {}
  });
  // Unbeaten
  const priorCleanup = cleanup;
  window.cleanup = cleanup = function () {
    const h = B && B.allies.find((u) => (u.cardId || u.id) === "ts_helion" && u.hp <= 0 && !u.__tsDead);
    if (h && R?.gold >= 20) {
      R.gold -= 20;
      h.hp = 1;
      addLog("UNBEATEN: Helion pays 20 gold and stays standing.");
    }
    return priorCleanup.apply(this, arguments);
  };
  // The price
  TS_EVENTS.on("battle:won", () => {
    if (!R || !R.deck.includes("ts_helion")) return;
    const pool = R.deck.map((id, i) => [id, i]).filter(([id]) => id !== "ts_helion" && C[id]?.type === "unit" && !/legendary/.test(C[id]?.rarity || ""));
    const p = rnd(pool);
    if (!p) return;
    R.deck.splice(p[1], 1);
    R.gold += 15;
    R.journal.push(`Helion sold ${C[p[0]].name} after the battle, for 15 gold.`);
    setTimeout(() => window.toast?.(`Helion sold ${C[p[0]].name} · +15 gold`), 400);
  });

  /* ── which roads you took (Helion remembers) ── */
  TS_EVENTS.on("stop:shown", ({ node }) => {
    if (!R || !node?.road) return;
    (R.tsRoadsTaken ||= {})[node.road] = (R.tsRoadsTaken[node.road] || 0) + 1;
  });
  TS_EVENTS.on("run:end", () => {
    const t = R?.tsRoadsTaken;
    if (t) setH({ roads: Object.keys(t).sort((a, b) => t[b] - t[a]) });
  });

  /* ── the map ── */
  const HL = () => R?.tsHelion;
  function goldBanner(rows, from, to, n) {
    const fav = H().roads || [];
    for (let i = 0; i < n; i++) {
      const pool = rows.slice(from, to).flat().filter((x) => x.type === "battle" && !x.dstop && !x.monster && !x.tsRed && !x.tsGreyCloaks && !x.tsCrimsonLair && !x.tsGold);
      const pref = pool.filter((x) => fav.slice(0, 2).includes(x.road));
      const x = rnd(pref.length ? pref : pool);
      if (!x) return;
      x.tsGold = "banner";
      HL().placed++;
    }
  }
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    if (act === 0 && window.tsHappening("helion")) {
      // R doesn't exist yet when the first map is built: run:start moves this onto the run
      pendingHelion = { placed: 0, won: 0 };
      const el = rnd(rows.slice(2, 7).flat().filter((x) => x.type === "elite"));
      const tmp = R; R = { tsHelion: pendingHelion }; // goldBanner counts on HL()
      try {
        if (el) { el.tsGold = "elite"; pendingHelion.placed++; }
        goldBanner(rows, 3, 9, 1);
      } finally { R = tmp; }
    }
    if (act > 0 && HL()) {
      goldBanner(rows, 2, 8, act === 1 ? 2 : 1);
      if (act === 2) {
        const x = rnd(rows.slice(6, 9).flat().filter((y) => y.type === "event" && !y.dstop)) || rnd(rows.slice(6, 9).flat().filter((y) => y.type === "battle" && !y.tsGold && !y.dstop));
        if (x) { x.type = "event"; x.tsGoldOffer = true; }
      }
    }
    return rows;
  };
  let pendingHelion = null;
  TS_EVENTS.on("run:start", () => {
    if (R && pendingHelion) R.tsHelion = pendingHelion;
    pendingHelion = null;
  });
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog || !(n.tsGold || n.tsGoldOffer)) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      btn.classList.add("tsh-gold");
      const m = btn.querySelector(".campaign-marker"), name = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = "☀";
      if (name) name.textContent = n.tsGoldOffer ? "Helion's Banner" : n.tsGold === "elite" ? "Bought by Helion" : "A Golden Banner";
      btn.title = n.tsGoldOffer ? "Helion waits under his own banner" : n.tsGold === "elite" ? "Helion has bought this elite. They fight in his colours" : "The Golden Guard waits on this road. They know you were coming";
    }
    return r;
  };

  /* ── gold fights ── */
  // the elite Helion bought: one you recruited last run, if one belongs to this act
  const priorChoose = chooseEncounter;
  window.chooseEncounter = chooseEncounter = function () {
    const a = R?.active;
    if (a?.tsGold === "elite" && a.type === "elite" && !a.encounter) {
      const pool = (window.tsEliteRoster || []).filter((e) => e.act === R.act);
      const mine = pool.filter((e) => M?.tsHeroes?.[e.id] === "recruited");
      const e = rnd(mine.length ? mine : pool);
      if (e) {
        (R.tsEliteSeen ||= []).push(e.id);
        a.encounter = { name: e.name, hp: e.hp, plan: e.plan, rule: e.rule, kind: e.kind, champion: e.id, tsEliteFate: true };
        a.tsGoldBought = mine.includes(e);
      }
    }
    return priorChoose.apply(this, arguments);
  };
  const LOOP_LINES = [
    "You again. How many times is this? I've stopped counting. You never start.",
    "I was nearly a god last time. Then the night came back and took it. Did you do that, or was it him?",
    "I know which road you'll take. You took it last time.",
    "Every loop I buy a little more of heaven, and every loop the bar-room drunk takes it back. We should talk about him, you and I.",
  ];
  TS_EVENTS.on("battle:start", () => {
    const a = R?.active;
    if (!B || !a?.tsGold) return;
    B.tsGoldFight = true;
    const ids = ["ts_pro_shield", "ts_pro_blade", ...(COUNTER[R.company] || [])];
    for (const id of ids) {
      const slot = [2, 3, 1, 4, 0, 5].find((i) => !B.foes.some((f) => f.hp > 0 && f.slot === i));
      if (slot === undefined) break;
      const u = unit(id);
      u.slot = slot;
      u.tsArrived = B.turn;
      B.foes.push(u);
    }
    addLog("THE GOLDEN GUARD: they knew you were coming.");
    renderBattle();
    setH({ seen: (H().seen || 0) + 1 });
    const lines = a.tsGold === "elite"
      ? [["helion", a.tsGoldBought ? "This one rode with you last time. I paid more for them than you ever did." : "I bought this one before you could. I always get there first."], ["helion", rnd(LOOP_LINES)]]
      : [["helion", rnd(LOOP_LINES)]];
    setTimeout(() => say(lines), 400);
  });
  TS_EVENTS.on("battle:won", ({ node }) => {
    if (!R || !node?.tsGold || !HL()) return;
    HL().won++;
    R.gold += 25;
    const card = rnd(["ts_gold_card_blade", "ts_gold_card_shield"]);
    R.deck.push(card);
    if (typeof discover === "function") discover(card);
    R.journal.push(`Beat the Golden Guard: 25 gold and ${C[card].name}.`);
    setTimeout(() => window.toast?.(`Golden Guard beaten · +25 gold · ${C[card].name}`), 300);
    save();
  });

  /* ── Helion's banner: the offer ── */
  function scene(art, label, title, paras, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene tsh-scene" style="--road-stop-art:url('${abs(art)}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${paras.map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions">${actions}</div></article></section>`;
  }
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.tsGoldOffer && a.type === "event" && !a.tsRite) return offerStop();
    return priorShow.apply(this, arguments);
  };
  // banners sit on different roads, so one missed banner is forgiven
  const allWon = () => HL() && HL().won >= 1 && HL().won >= HL().placed - 1;
  function offerStop() {
    const a = R.active;
    if (a.tsDone) return scene(ART.offer, "UNDER THE GOLDEN BANNER", "Helion's Banner", [a.tsDone], `<button class="primary" onclick="completeStop()">Continue →</button>`);
    if (!allWon()) {
      a.tsDone = "His banner stands alone on the hill. He isn't here. Pinned to the pole: a gold coin, and a note in a fine hand. \"Not this time. You didn't follow.\"";
      R.gold += 30;
      save();
      return offerStop();
    }
    scene(ART.offer, "UNDER THE GOLDEN BANNER", "Helion's Banner", [
      "He's waiting under his own banner at the top of the hill, alone, as if he has stood here many times before. Maybe he has.",
      "\"You followed every one of my banners,\" Helion says. \"Nobody does that. Nobody but you, and you've done it before. Do you remember? I do.\"",
      "\"We're the only two who remember, captain. Ride with me. Let's finish this together, and then let's never do it again.\"",
    ], `<button class="primary" onclick="tsHelionOffer('yes')">Take his hand · Helion joins your deck, +2 Corruption</button><button onclick="tsHelionOffer('no')">Refuse him</button>`);
  }
  window.tsHelionOffer = function (opt) {
    const a = R?.active;
    if (!a?.tsGoldOffer || a.tsDone) return;
    if (opt === "yes") {
      R.deck.push("ts_helion");
      if (typeof discover === "function") discover("ts_helion");
      if (window.tsCorrupt) window.tsCorrupt(2); else R.tsCorruption = (R.tsCorruption || 0) + 2;
      R.tsHelionJoined = true;
      setH({ joined: (H().joined || 0) + 1 });
      a.tsDone = "His hand is warm. His grip is perfect. Somewhere very far away, something in a bar-room puts its cup down.";
      R.journal.push("Took Helion's hand. The Golden Captain rides with the company.");
      say([["helion", "Good. There's a great deal I want to buy before the end."]]);
    } else {
      R.deck.push("ts_gold_card_blade", "ts_gold_card_shield");
      a.tsDone = "He shrugs, as if he expected it. He leaves two of his guard behind, in your colours now. \"A gift,\" he says. \"You'll be back. We always are.\"";
      R.journal.push("Refused Helion. Two of his guard stayed with you.");
      say([["helion", "Then next time. There's always a next time, until there isn't."]]);
    }
    save();
    offerStop();
  };

  /* ── the bait: finish a run with Helion in your deck ── */
  const priorFinish = finishRun;
  window.finishRun = finishRun = function (win, ending) {
    if (win && R && !R.tsPrologue && R.deck.includes("ts_helion") && !R.tsHelionSold) {
      R.tsHelionSold = true;
      save();
      closeModal?.();
      scene(ART.fire, "THE END OF THE ROAD", "Sold.", [
        "You've won. The company is cheering. Helion puts his hand on your shoulder, the way he did the night of the camp.",
        "And then the grey cloaks are there, the way they were that night: no lanterns, no faces. They're not looking at the company. They're looking at you.",
        "\"I'm sorry,\" Helion says, and he almost means it. \"You're the only other one who remembers. The buyers pay a god's ransom for that. Enough, this time, to break the loop.\"",
      ], `<button class="primary" onclick="tsHelionSold()">…</button>`);
      return;
    }
    return priorFinish.apply(this, arguments);
  };
  window.tsHelionSold = function () {
    if (!R?.tsHelionSold) return;
    say([
      ["narrator", "The cloaks close in. Someone puts the cage over you. It's the same cage."],
      ["narrator", "And then the whole night tears, top to bottom, like a curtain. Through the tear comes a sound you've never heard: a bell, enormous and furious and very old."],
      ["helion", "No. NO. Not again. Not you."],
      ["narrator", "Everything goes dark."],
    ], () => {
      setH({ sold: (H().sold || 0) + 1, reinerHurt: true });
      R.journal.push("Helion sold you again. Something tore the night back before the buyers could take you.");
      priorFinish.call(window, false, "sold");
    });
  };
  // the next visit to the Boar: Reiner, worse than you've ever seen him
  const priorBoar = window.tsBoar;
  window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    if (H().reinerHurt) {
      setH({ reinerHurt: false });
      window.tsWhenDialogueIdle?.(() => say([
        ["narrator", "Reiner is on his stool, but he's grey. His hands shake around the cup. He looks a hundred years older than he did last night."],
        ["keeper", "He came in like that. Fell through the door around midnight and hasn't said a word. Not one joke."],
        ["reiner", "…Don't take his hand again. Please. I can't do that twice."],
      ]));
    }
    return r;
  };
  window.tsHelionArt = ART;
})();
/* ── end ts-happening-helion ── */

/* ── ts-happening-shepherd: Ca'lestra's pilgrim train ──
   The kindest stop on the road. Once met, her cart follows the company and turns up once in
   each stretch of Acts I and II. Her blessings are free and gentle, and each leaves a wax seal
   on the card (a "trained:<id>:wax_<kind>" copy, so it can't be trained afterwards):
   Hush (costs 1 less), Calm (+2 Health), Stillness (Guard), or Rest (she takes the card away
   for good). In Act III, at the Abbey gate, everyone you gave her fights you, wax-eared, and
   your sealed cards go quiet at the worst moment. Beat her and the seals break. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const SL = () => story().shepherd || {};
  const setSL = (o) => TS_STORE.update("story", (s) => { s.shepherd = { ...(s.shepherd || {}), ...o }; });
  const live = (a) => (a || []).filter((u) => u.hp > 0);
  const abs = (p) => new URL(p, location.href).href;
  const nm = (u) => C[u?.cardId || u?.id]?.name || "a unit";

  window.TS_HAPPENINGS.shepherd = { name: "The Shepherd" };

  const ART = {
    cart: "assets/2ceab97e4674.webp",
    gate: "assets/ac278aa7896b.webp",
    shepherd: "assets/be980818a9d2.webp",
    pilgrim: "assets/bb66076e0ada.webp",
    crook: "assets/f8efaba9bde7.webp",
  };
  window.tsStorySpeakers = window.tsStorySpeakers || {};
  window.tsStorySpeakers.shepherd = { name: "The Shepherd", sub: "of the pilgrim train", img: ART.shepherd, zoom: true };

  /* ── wax-sealed cards ── */
  const KINDS = {
    hush: { name: "Hush", text: "costs 1 less", units: false },
    calm: { name: "Calm", text: "+2 Health", units: true },
    still: { name: "Stillness", text: "gains Guard", units: true },
  };
  const isWax = (id) => /^trained:[^:]+:wax_/.test(String(id));
  function registerWax(base, kind) {
    const key = "trained:" + base + ":wax_" + kind;
    if (C[key]) return key;
    const b = C[base];
    if (!b || !KINDS[kind]) return null;
    const w = { ...b, tsWax: kind };
    if (kind === "hush") w.cost = Math.max(0, (b.cost || 0) - 1);
    if (kind === "calm") w.hp = (b.hp || 0) + 2;
    if (kind === "still") w.guard = true;
    if (R?.tsShep?.broken && w.type === "unit") w.atk = (w.atk || 0) + 1;
    w.text = (b.text ? b.text + " " : "") + `Wax-sealed: ${KINDS[kind].name}.`;
    Object.defineProperty(C, key, { value: w, configurable: true });
    CARD_ART[key] = CARD_ART[base] || (typeof EMBEDDED_ASSETS !== "undefined" ? EMBEDDED_ASSETS[b.img] : "");
    CARD_LORE[key] = "A small, pretty wax seal sits on the corner of the card. It has been very quiet since.";
    return key;
  }
  const restoreWax = () => { for (const id of R?.deck || []) if (isWax(id) && !C[id]) { const [, base, k] = String(id).split(":"); registerWax(base, k.slice(4)); } };
  restoreWax();
  TS_EVENTS.on("run:start", restoreWax);
  // her blessings only take untrained cards; a sealed card can't be trained later
  const priorCanTrain = canTrainCard;
  window.canTrainCard = canTrainCard = (id) => (isWax(id) ? false : priorCanTrain(id));
  // the broken seals: the overlay cracks, the art comes back
  const markBroken = () => document.body.classList.toggle("tsh-wax-broken", !!R?.tsShep?.broken);
  TS_EVENTS.on("battle:rendered", () => {
    markBroken();
    // hand cards aren't tagged with their card id, so mark the sealed ones here
    for (const hc of document.querySelectorAll("#app .hand .hand-card")) {
      const m = /play\((\d+)\)/.exec(hc.querySelector(".unit-button")?.getAttribute("onclick") || "");
      const id = m && B?.hand?.[+m[1]];
      const el = hc.querySelector(".card");
      if (!el) continue;
      el.classList.toggle("tsh-wax-card", isWax(id));
      if (isWax(id) && !el.querySelector(".tsh-seal")) el.insertAdjacentHTML("beforeend", '<span class="tsh-seal" aria-hidden="true">✥</span>');
    }
  });
  TS_EVENTS.on("map:shown", markBroken);
  TS_EVENTS.on("stop:shown", markBroken);

  /* ── the Abbey gate's own: the pilgrims and the Shepherd ── */
  enemy("ts_wax_pilgrim", "Wax-Eared Pilgrim", 2, 4, "soldier", { text: "It doesn't flinch. It can't hear you." });
  enemy("ts_shepherd_foe", "The Shepherd", 3, 16, "soldier", { guard: true, text: "Guard. Every second turn she hushes your strongest unit: it can't attack." });
  CARD_ART.ts_wax_pilgrim = ART.pilgrim;
  CARD_ART.ts_shepherd_foe = ART.shepherd;
  CARD_LORE.ts_wax_pilgrim = "They come to her for peace. She gives them silence, which she thinks is the same thing.";
  CARD_LORE.ts_shepherd_foe = "\"Hush now. It's nearly over.\"";
  ENEMY_PORTRAIT_CARDS.ts_shepherd = "ts_shepherd_foe";

  /* ── her crook ── */
  T.ts_shep_crook = { name: "The Shepherd's Crook", rare: true, eventOnly: true, text: "Once per battle, the strongest enemy unit skips its first attack." };
  PORTRAIT_ART.t_ts_shep_crook = ART.crook;
  TS_EVENTS.on("turn:start", () => {
    if (!B || !R?.trinkets?.includes("ts_shep_crook") || B.tsCrookUsed) return;
    const f = live(B.foes).filter((x) => x.atk > 0).sort((a, b) => b.atk - a.atk)[0];
    if (!f) return;
    B.tsCrookUsed = true;
    f.tsQuiet = B.turn;
    addLog("THE SHEPHERD'S CROOK: " + nm(f) + " goes quiet this turn.");
  });

  /* ── the map: meeting in Act I, then her cart in every stretch ── */
  const SH = () => R?.tsShep;
  const plainStop = (x) => !x.dstop && !x.mercenary && !x.monster && !x.tsBrakkus && !x.tsAnders && !x.tsCrimsonCart && !x.tsCellar && !x.tsTigressMeet && !x.tsGold && !x.tsGoldOffer && !x.tsRed && !x.tsGreyCloaks && !x.tsShepCart && !x.tsShepMeet;
  function placeCarts(rows, stretches) {
    for (const [a, b] of stretches) {
      const pool = rows.slice(a, b).flat().filter((x) => !x.done && plainStop(x));
      const x = rnd(pool.filter((y) => y.type === "event")) || rnd(pool.filter((y) => y.type === "battle"));
      if (x) { x.type = "event"; x.tsShepCart = true; x.encounter = null; }
    }
  }
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    if (act === 0 && window.tsHappening("shepherd")) {
      const n = rnd(rows.slice(1, 3).flat().filter((x) => x.type === "event" && plainStop(x))) || rnd(rows.slice(1, 3).flat().filter((x) => x.type === "battle" && plainStop(x)));
      if (n) { n.type = "event"; n.tsShepMeet = true; }
    }
    if (act === 1 && SH()) placeCarts(rows, [[1, 3], [3, 6], [6, 9]]);
    if (act === 2 && SH()) {
      const x = rnd(rows.slice(4, 8).flat().filter((y) => y.type === "battle" && plainStop(y)));
      if (x) { x.tsShepGate = true; x.encounter = null; }
    }
    return rows;
  };
  const LABEL = {
    tsShepMeet: ["✥", "A Quiet Cart", "A woman with a cart and a candle. No price, she says"],
    tsShepCart: ["✥", "The Shepherd's Cart", "Her cart again. She has followed you. \"Let me ease your burden\""],
    tsShepGate: ["✥", "The Abbey Gate", "The Shepherd, and everyone you gave her"],
  };
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog) continue;
      const k = Object.keys(LABEL).find((k) => n[k]);
      if (!k) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      btn.classList.add("tsh-wax");
      const m = btn.querySelector(".campaign-marker"), name = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = LABEL[k][0];
      if (name) name.textContent = LABEL[k][1];
      btn.title = LABEL[k][2];
    }
    return r;
  };

  /* ── the stops ── */
  function scene(art, label, title, paras, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene tsh-scene" style="--road-stop-art:url('${abs(art)}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${paras.map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions">${actions}</div></article></section>`;
    // this stop replaces showStop, so it reports itself once, the way showStop would
    const a = R?.active;
    if (a && !a.tsShepShown) { a.tsShepShown = true; TS_EVENTS.emit("stop:shown", { type: a.type, node: a }); }
  }
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.type === "event" && (a.tsShepMeet || a.tsShepCart) && !a.tsRite) return cartStop();
    return priorShow.apply(this, arguments);
  };
  const uses = () => (SH() ? SH().blessed + SH().given.length : 0);
  const BLESS = (a) => {
    const unitsLeft = R.deck.some((id) => !isWax(id) && C[id]?.type === "unit" && id === baseCardId(id));
    const anyLeft = R.deck.some((id) => !isWax(id) && id === baseCardId(id));
    const b = (k, label, sub, ok) => `<button ${ok ? "" : "disabled"} onclick="tsShepBless('${k}')">${label} · ${sub}</button>`;
    return b("hush", "Hush", "a card costs 1 less", anyLeft) +
      b("calm", "Calm", "a unit gets +2 Health", unitsLeft) +
      b("still", "Stillness", "a unit gains Guard", unitsLeft) +
      b("rest", "Rest", "she takes a card away for good", R.deck.length > 8) +
      `<button onclick="tsShepBless('leave')">${a.tsShepMeet ? "Thank her and walk on" : "Walk past her cart"}</button>`;
  };
  function cartStop() {
    const a = R.active;
    if (a.tsShepMeet && !SH()) {
      R.tsShep = { blessed: 0, given: [], met: true };
      setSL({ met: (SL().met || 0) + 1 });
    }
    if (a.tsDone) return scene(ART.cart, "THE PILGRIM ROAD", a.tsShepMeet ? "A Quiet Cart" : "The Shepherd's Cart", [a.tsDone], `<button class="primary" onclick="completeStop()">Continue →</button>`);
    const who = story().origin?.who;
    const paras = a.tsShepMeet
      ? [
          "A small covered cart waits by the road, and beside it a woman in plain grey pilgrim robes holds out a lit candle, as if she has been expecting you.",
          "Behind her a line of pilgrims stands perfectly still. Every one of them has pale wax in their ears. None of them looks up.",
          who === "cult"
            ? "\"Oh,\" she says softly. \"You were one of ours once, weren't you? I can tell. You still listen for the bells.\""
            : SL().met > 1
              ? "\"You've walked with me before,\" she says. \"You were calmer, then. Let me ease your burden. There's no price. There never is.\""
              : "\"You look so tired,\" she says. \"Let me ease your burden. There's no price. I only want you to rest.\"",
        ]
      : [
          rnd([
            "Her cart is waiting at the side of the road again. You didn't see it overtake you. You never do.",
            "The candle first, then the cart, then her. The pilgrims behind her have grown in number.",
            "She is sitting on the step of her cart, humming something with no tune. She stops when she sees you, and smiles.",
          ]),
          `"Let me ease your burden," the Shepherd says. ${uses() ? `"You've let me help ${uses()} time${uses() > 1 ? "s" : ""} already. Doesn't it feel lighter?"` : "\"Still carrying everything yourself?\""}`,
        ];
    scene(ART.cart, "THE PILGRIM ROAD", a.tsShepMeet ? "A Quiet Cart" : "The Shepherd's Cart", paras, BLESS(a));
  }
  window.tsShepBless = function (k) {
    const a = R?.active;
    if (!a || a.tsDone || !SH()) return;
    if (k === "leave") {
      a.tsDone = a.tsShepMeet ? "She doesn't seem to mind. \"I'll be on the road,\" she says. \"I'm always on the road.\"" : "She watches you go. She doesn't call after you. She doesn't need to.";
      save();
      return cartStop();
    }
    const pool = R.deck.map((id, i) => [id, i]).filter(([id]) => k === "rest" || (!isWax(id) && id === baseCardId(id) && (!KINDS[k].units || C[id]?.type === "unit")));
    window.__tsShepPick = { k, idx: pool.map((p) => p[1]) };
    modal(
      `<h2>${k === "rest" ? "Rest · she takes one card away for good" : KINDS[k].name + " · " + KINDS[k].text}</h2>` +
        `<div class="grid">${pool.map(([id, i]) => `<button type="button" class="unit-button" onclick="tsShepPick(${i})">${card(id)}</button>`).join("")}</div>`,
      true,
    );
  };
  window.tsShepPick = function (i) {
    const p = window.__tsShepPick, a = R?.active;
    window.__tsShepPick = null;
    closeModal();
    if (!p || !a || a.tsDone || !p.idx.includes(i) || !R.deck[i]) return;
    const id = R.deck[i];
    if (p.k === "rest") {
      R.deck.splice(i, 1);
      SH().given.push(baseCardId(id));
      a.tsDone = `She takes ${C[id].name} by the hand and leads them to the back of the line. Someone presses wax into their ears. They look so peaceful.`;
      R.journal.push(`The Shepherd took ${C[id].name} into her pilgrim train.`);
    } else {
      const w = registerWax(id, p.k);
      if (!w) return;
      R.deck[i] = w;
      SH().blessed++;
      a.tsDone = `She warms a little wax in the candle and presses a seal onto ${C[id].name}. ${p.k === "hush" ? "It weighs less now." : p.k === "calm" ? "It breathes slower now." : "It stands very still now."} It's very pretty. It's very quiet.`;
      R.journal.push(`The Shepherd blessed ${C[id].name}: ${KINDS[p.k].name}.`);
    }
    if (a.tsShepMeet && R.act === 0) placeCarts(R.route, [[a.row + 2, a.row + 5], [a.row + 5, 9]]); // she follows you
    save();
    cartStop();
  };
  // even if you walk on at the meeting, her cart follows you
  TS_EVENTS.on("stop:shown", ({ node } = {}) => {
    if (!node?.tsShepMeet || node.tsShepPlaced || !SH()) return;
    node.tsShepPlaced = true;
    if (R.act === 0) placeCarts(R.route, [[node.row + 2, node.row + 5], [node.row + 5, 9]]);
  });

  /* ── Act III: the Abbey gate ── */
  const priorChoose = chooseEncounter;
  window.chooseEncounter = chooseEncounter = function () {
    const a = R?.active;
    if (a?.tsShepGate && !a.encounter && SH()) {
      const given = SH().given.slice(0, 6), n = uses();
      const waves = [];
      if (n <= 1) waves.push(["ts_wax_pilgrim"], ["ts_wax_pilgrim"], ["ts_shepherd_foe"]);
      else {
        for (let i = 0; i < given.length; i += 2) waves.push(given.slice(i, i + 2));
        while (waves.length < 2) waves.push(["ts_wax_pilgrim", "ts_wax_pilgrim"]);
        waves.splice(1, 0, ["ts_wax_pilgrim"]);
        waves.push(["ts_shepherd_foe", "ts_wax_pilgrim"]);
      }
      a.encounter = {
        name: "The Shepherd at the Abbey Gate",
        hp: n <= 1 ? 20 : Math.min(30 + 5 * n, 70),
        plan: waves,
        rule: "Everyone you gave her stands at the gate, wax in their ears. Every second turn your wax-sealed units go quiet and can't attack.",
        kind: "ts_shepherd",
        tsShepGate: true,
      };
    }
    return priorChoose.apply(this, arguments);
  };
  // the gate comes into view before the fight
  const priorBegin = beginBattle;
  window.beginBattle = beginBattle = function () {
    const a = R?.active;
    if (a?.tsShepGate && !a.tsGateSeen && SH()) {
      a.tsGateSeen = true;
      const n = uses();
      scene(ART.gate, "THE BELLLESS ABBEY", "The Abbey Gate", n <= 1
        ? ["The Abbey's bell tower stands empty against the sky. Candles burn on every step, and there's almost no one at the gate: two pilgrims and the Shepherd, waiting with her candle."]
        : [
            "The Abbey's bell tower stands empty against the sky. Candles burn on every step, wax running down the stone like something melting.",
            `The courtyard is full. Pilgrims, and soldiers in armour you know: ${[...new Set(SH().given)].map((id) => C[id]?.name).filter(Boolean).slice(0, 4).join(", ") || "faces you gave her"}. Wax in every ear. Not one of them looks at you.`,
          ], `<button class="primary" onclick="beginBattle()">Walk up to the gate</button>`);
      return;
    }
    return priorBegin.apply(this, arguments);
  };
  TS_EVENTS.on("battle:start", () => {
    if (!B || !R?.active?.tsShepGate) return;
    B.tsShepGate = true;
    const n = uses();
    setTimeout(() => say(n <= 1
      ? [["narrator", "The Abbey gate is open. There's almost no one here: two pilgrims, and the Shepherd, sitting on the steps with her candle."], ["shepherd", "You never really let me help you. That's all right. Not everyone is ready to be quiet."]]
      : [["narrator", "The gate is crowded. Every face you gave her is here, wax in their ears, eyes down. They don't know you any more."], ["shepherd", "Look how peaceful they are. You did this. You and I, together. Now let me finish."]]), 400);
  });
  TS_EVENTS.on("turn:start", () => {
    if (!B?.tsShepGate) return;
    if (B.turn % 2 === 0) {
      const sealed = live(B.allies).filter((u) => isWax(u.cardId || u.id));
      for (const u of sealed) u.ready = false;
      if (sealed.length) addLog(`THE WAX HOLDS: ${sealed.length} of your sealed unit${sealed.length > 1 ? "s go" : " goes"} quiet this turn.`);
    } else if (live(B.foes).some((f) => f.id === "ts_shepherd_foe")) {
      const s = live(B.allies).sort((a, b) => b.atk - a.atk)[0];
      if (s) { s.ready = false; addLog("THE SHEPHERD hushes " + nm(s) + ". It can't attack this turn."); }
    }
  });
  TS_EVENTS.on("battle:won", ({ node }) => {
    if (!node?.tsShepGate || !SH() || SH().beaten) return;
    SH().beaten = true;
    SH().broken = true;
    const sealed = [...new Set(R.deck.filter(isWax))];
    for (const id of sealed) if (C[id]?.type === "unit") C[id].atk++;
    if (!R.trinkets.includes("ts_shep_crook")) R.trinkets.push("ts_shep_crook");
    R.tsShepRegister = true;
    setSL({ beaten: (SL().beaten || 0) + 1, freed: [...new Set([...(SL().freed || []), ...SH().given])].slice(-12) });
    R.journal.push("Beat the Shepherd at the Abbey gate. The seals broke. You took her crook and her register.");
    save();
    setTimeout(() => {
      say([
        ["narrator", "She sits down on the Abbey steps as if she's very tired, and the candle goes out."],
        ["shepherd", "I only wanted it to be quiet. Is that so terrible? Everything is so loud…"],
        ["narrator", "One by one the seals on your cards crack, and the wax falls away. The pilgrims at the gate pick the wax out of their ears, slowly, wincing at the noise of the world."],
        ["narrator", "In her cart: her crook, and a thick book. Every pilgrim she ever led, by name, and who they were sold to."],
      ], () => (SH().given.length ? freedPick() : null));
    }, 500);
  });
  // the cards she took don't flood back: keep up to one, the rest go home to the Boar
  function freedPick() {
    const g = [...new Set(SH().given)];
    modal(
      `<h2>The freed pilgrims</h2><p>One of them can come back with you. The rest are going home, to the Horned Boar.</p>` +
        `<div class="grid">${g.map((id) => `<button type="button" class="unit-button" onclick="tsShepFreed('${id}')">${card(id)}</button>`).join("")}</div>` +
        `<div class="actions"><button onclick="tsShepFreed('')">Let them all go home</button></div>`,
      true,
    );
  }
  window.tsShepFreed = function (id) {
    closeModal();
    if (!SH() || SH().freedDone) return;
    SH().freedDone = true;
    if (id && SH().given.includes(id)) {
      R.deck.push(id);
      R.journal.push(`${C[id].name} came back from the pilgrim train.`);
    }
    save();
  };
  // the register is evidence: the Expose ending notes it
  const priorFinish = finishRun;
  window.finishRun = finishRun = function (win, ending) {
    if (win && ending === "expose" && R?.tsShepRegister) R.journal.push("You laid the Shepherd's register beside the contract: every pilgrim she led, and who bought them.");
    return priorFinish.apply(this, arguments);
  };

  /* ── traces at the Horned Boar ── */
  window.tsBoarGuestList.push(() => {
    const f = SL().freed || [];
    if (!f.length) return null;
    const id = f[f.length - 1];
    if (!C[id]) return null;
    return {
      key: "shep_pilgrims",
      name: f.length > 1 ? `${f.length} freed pilgrims` : C[id].name,
      img: CARD_ART[id],
      line: rnd([
        "They flinch at every loud noise. They laugh too loud, too. Nobody minds.",
        "One of them keeps asking the Keeper to ring the bell over the door. Just to hear it.",
        "\"She was so kind,\" one says, picking at old wax in her ear. \"That was the worst part.\"",
      ]),
    };
  });
  window.tsShepherdArt = ART;
  window.tsRegisterWax = registerWax;
})();
/* ── end ts-happening-shepherd ── */

/* ── ts-happening-messenger: the rider who carried Helion's letter ──
   He carried Helion's letter to the buyers that night without knowing what it said. In the
   loop he carries letters the other way: orders from your own lost runs. Each act he's with
   you, his order clears the fog, names the act's boss, and warns you off one elite (the one
   that killed you, if it's in this act). In Act II his horse gives out: take him in (the
   Courier joins your deck) or buy him a fresh horse and send him on (the Act III boss starts
   weaker: he warned the right people). In Act III he brings a letter in your own hand, from
   a run where you won, pointing at the ending your origin is closest to. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const ML = () => story().messenger || {};
  const setML = (o) => TS_STORE.update("story", (s) => { s.messenger = { ...(s.messenger || {}), ...o }; });
  const abs = (p) => new URL(p, location.href).href;

  window.TS_HAPPENINGS.messenger = { name: "The Messenger" };

  const ART = {
    meet: "assets/05bb8d3d29b4.webp",
    letter: "assets/05e1f1ecc1b4.webp",
    courier: "assets/b63068447471.webp",
    boar: "assets/5b016034ac4f.webp",
  };
  window.tsStorySpeakers = window.tsStorySpeakers || {};
  window.tsStorySpeakers.messenger = { name: "The Messenger", sub: "of Murrow's Wings", img: ART.courier, zoom: true };

  /* ── what killed you last time: remembered for his letters ── */
  TS_EVENTS.on("battle:start", () => {
    if (!B || !R?.active) return;
    R.tsLastFight = { name: B.name, act: R.act, type: R.active.type, boss: R.active.tsBossId || null, elite: B.encounter?.champion || null };
  });
  TS_EVENTS.on("run:ending", ({ win, dev } = {}) => {
    if (dev || win || !R?.tsLastFight) return;
    setML({ lastDeath: R.tsLastFight, deaths: (ML().deaths || 0) + 1 });
  });

  /* ── the Courier ── */
  troop("ts_courier", "The Courier", 2, 2, 3, "soldier", "cavalry", {
    rarity: "rare", rare: true, eventOnly: true,
    text: "Deploy: read the enemy's next two waves. You may swap them.",
  });
  CARD_ART.ts_courier = ART.courier;
  CARD_LORE.ts_courier = "He's carried this battle's orders before. In another loop, from the other side.";
  const waveNames = (w) => (w || []).map((id) => C[id]?.name || id).join(", ") || "nothing";
  TS_EVENTS.on("unit:deployed", ({ unit: u } = {}) => {
    if (!B || !u || baseCardId(u.cardId || u.id) !== "ts_courier") return;
    const plan = B.encounter?.plan;
    if (!Array.isArray(plan) || plan.length < 2 || R?.active?.monster) return;
    const a = (B.turn - 1 + plan.length) % plan.length, b = B.turn % plan.length;
    window.__tsCourier = { a, b, turn: B.turn };
    setTimeout(() => modal(
      `<h2>The Courier's report</h2><p>He's read these orders before.</p>` +
        `<p><b>Arriving this turn:</b> ${esc(waveNames(plan[a]))}</p><p><b>After that:</b> ${esc(waveNames(plan[b]))}</p>` +
        `<div class="actions"><button class="primary" onclick="tsCourierSwap(true)">Swap them</button><button onclick="tsCourierSwap(false)">Leave the orders as they are</button></div>`,
    ), 200);
  });
  window.tsCourierSwap = function (yes) {
    const c = window.__tsCourier;
    window.__tsCourier = null;
    closeModal();
    if (!yes || !c || !B || B.turn !== c.turn) return;
    const plan = B.encounter.plan.map((w) => (Array.isArray(w) ? w.slice() : w));
    [plan[c.a], plan[c.b]] = [plan[c.b], plan[c.a]];
    B.encounter = { ...B.encounter, plan };
    addLog("THE COURIER swaps the enemy's orders: " + waveNames(plan[c.a]) + " now arrives first.");
    try { renderBattle(); } catch (e) {}
  };

  /* ── orders: clear the fog, name the boss, warn you off one elite ── */
  const MS = () => R?.tsMsg;
  // Act I definitions carry no act number; Acts II and III are numbered 2 and 3
  const bossDefs = (act) => (window.tsBossActOneDefinitions || []).filter((d) => (d.act || 1) === act + 1);
  function giveOrder(rows, act) {
    const flat = rows.flat();
    flat.forEach((n) => (n.fog = false));
    const last = ML().lastDeath;
    // the boss: the same one that killed you, if it was this act's
    const boss = flat.find((n) => n.type === "boss");
    let bossName = null;
    const defs = bossDefs(act);
    if (boss && defs.length) {
      const same = last?.act === act && last.boss && defs.find((d) => d.id === last.boss);
      const d = same || defs.find((x) => x.id === boss.tsBossId) || rnd(defs);
      boss.tsBossId = d.id;
      bossName = d.name;
    }
    // one elite to avoid
    const roster = (window.tsEliteRoster || []).filter((e) => e.act === act);
    const elites = flat.filter((n) => n.type === "elite" && !n.done && !n.encounter && !n.tsGold);
    let warned = null;
    if (elites.length && roster.length) {
      const killer = last?.act === act && last.elite && roster.find((e) => e.id === last.elite);
      const e = killer || roster.slice().sort((x, y) => y.hp - x.hp)[0];
      const n = rnd(elites);
      n.encounter = { name: e.name, hp: e.hp, plan: e.plan, rule: e.rule, kind: e.kind, champion: e.id, tsEliteFate: true };
      n.tsWarned = e.short || e.name;
      warned = { name: e.name, short: e.short || e.name, road: n.roadName || n.road, killer: !!killer };
    }
    const order = { act, bossName, warned, lastName: last?.act === act ? last.name : null };
    (R.tsMsg.orders ||= [])[act] = order;
    R.journal.push(`A sealed order (Act ${act + 1}): ${orderText(order)}`);
    return order;
  }
  const along = (road) => (road ? " along " + String(road).replace(/^The /, "the ") : "");
  function orderText(o) {
    const bits = [];
    if (o.warned?.killer) bits.push(`${o.warned.name} finished you last time. ${o.warned.short} waits${along(o.warned.road)} again. Go around.`);
    else {
      if (o.lastName) bits.push(`Last time ${o.lastName} finished you on this road.`);
      if (o.warned) bits.push(`${o.warned.name} waits${along(o.warned.road)}. Go around.`);
    }
    if (o.bossName) bits.push(`At the end of the road: ${o.bossName}.`);
    bits.push("The fog is lifted. Ride on.");
    return bits.join(" ");
  }
  const plainStop = (x) => !x.dstop && !x.mercenary && !x.monster && !x.tsBrakkus && !x.tsAnders && !x.tsCrimsonCart && !x.tsCellar && !x.tsTigressMeet && !x.tsGold && !x.tsGoldOffer && !x.tsRed && !x.tsGreyCloaks && !x.tsShepCart && !x.tsShepMeet && !x.tsShepGate && !x.tsMsgMeet && !x.tsMsgHorse && !x.tsMsgLetter;
  const pickStop = (rows, a, b) => rnd(rows.slice(a, b).flat().filter((x) => x.type === "event" && plainStop(x))) || rnd(rows.slice(a, b).flat().filter((x) => x.type === "battle" && plainStop(x)));
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    if (act === 0 && window.tsHappening("messenger")) {
      const n = pickStop(rows, 1, 3);
      if (n) { n.type = "event"; n.tsMsgMeet = true; }
    }
    if (act > 0 && MS()) {
      const o = giveOrder(rows, act);
      setTimeout(() => say([["messenger", act === 1 ? "Another order. Same hand as the last one." : "The last order. Read it before the gate."], ["narrator", orderText(o)]]), 900);
      if (act === 1) { const n = pickStop(rows, 3, 6); if (n) { n.type = "event"; n.tsMsgHorse = true; } }
      if (act === 2) { const n = pickStop(rows, 2, 5); if (n) { n.type = "event"; n.tsMsgLetter = true; } }
    }
    return rows;
  };
  const LABEL = {
    tsMsgMeet: ["✉", "A Lame Horse", "A rider on a lame horse, waiting at the crossroads"],
    tsMsgHorse: ["✉", "The Messenger", "His horse won't go much further"],
    tsMsgLetter: ["✉", "The Last Letter", "He has one more letter. It's addressed to you, in your own hand"],
  };
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog) continue;
      const k = Object.keys(LABEL).find((k) => n[k]) || (n.tsWarned ? "warned" : null);
      if (!k) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      btn.classList.add("tsh-msg");
      const m = btn.querySelector(".campaign-marker"), name = btn.querySelector(".campaign-node-name");
      if (k === "warned") {
        if (name) name.textContent = "Warned: " + n.tsWarned;
        btn.title = "The Messenger's order warns you off this fight";
        continue;
      }
      if (m) m.textContent = LABEL[k][0];
      if (name) name.textContent = LABEL[k][1];
      btn.title = LABEL[k][2];
    }
    return r;
  };

  /* ── the stops ── */
  function scene(art, label, title, paras, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene tsh-scene" style="--road-stop-art:url('${abs(art)}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${paras.map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions">${actions}</div></article></section>`;
    const a = R?.active;
    if (a && !a.tsMsgShown) { a.tsMsgShown = true; TS_EVENTS.emit("stop:shown", { type: a.type, node: a }); }
  }
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.type === "event" && !a.tsRite) {
      if (a.tsMsgMeet) return meetStop();
      if (a.tsMsgHorse) return horseStop();
      if (a.tsMsgLetter) return letterStop();
    }
    return priorShow.apply(this, arguments);
  };
  const cont = `<button class="primary" onclick="completeStop()">Continue →</button>`;
  function meetStop() {
    const a = R.active;
    if (!MS()) {
      R.tsMsg = { met: true };
      setML({ met: (ML().met || 0) + 1 });
      // his first order covers the rest of this act
      a.tsOrder = giveOrder(R.route.slice(a.row + 1), 0);
    }
    const losses = (M?.history || []).filter((h) => !h.win).length;
    const who = story().origin?.who;
    scene(ART.meet, "THE CROSSROADS", "A Lame Horse", [
      "A rider waits at the crossroads on a grey horse that can barely stand. He wears the winged badge of Murrow's Wings, and his satchel is stuffed with letters, some of them burned at the edges.",
      who === "merc"
        ? "He knows you. \"You were at the camp,\" he says. \"I carried the letter that night. I didn't know what was in it. I swear I didn't know.\""
        : "\"You don't know me,\" he says. \"I carried a letter to the buyers once, the night of Helion's camp. I've been carrying letters back ever since.\"",
      losses > 0
        ? `He leans down and hands you a sealed order. The handwriting on it is yours. "From the last time," he says. "And the time before. ${losses > 5 ? "There have been a lot of times." : "Read it."}"`
        : "He leans down and hands you a sealed order. The handwriting on it is yours, though you've never written it. \"Read it,\" he says. \"You'll want to.\"",
      "\"" + orderText(a.tsOrder || MS().orders?.[0] || {}) + "\"",
      "Then he turns the horse and rides off, slowly, the way he came.",
    ], cont);
  }
  function horseStop() {
    const a = R.active;
    if (a.tsDone) return scene(ART.meet, "THE ROAD", "The Messenger", [a.tsDone], cont);
    scene(ART.meet, "THE ROAD", "The Messenger", [
      "You find him by the side of the road. The grey horse is down and won't get up again, and he is sitting beside it with his hand on its neck.",
      "\"I've ridden this road more times than I can count,\" he says. \"She always dies here. I keep hoping this'll be the time she doesn't.\"",
      "\"I can still carry your letters. I just can't carry them alone.\"",
    ], `<button class="primary" onclick="tsMsgHorse('join')">Take him in · the Courier joins your deck</button>` +
      `<button ${R.gold >= 25 ? "" : "disabled"} onclick="tsMsgHorse('send')">Buy him a fresh horse · 25 gold: he rides ahead and warns the right people (the Act III boss starts weaker)</button>`);
  }
  window.tsMsgHorse = function (k) {
    const a = R?.active;
    if (!a?.tsMsgHorse || a.tsDone || !MS()) return;
    if (k === "join") {
      R.deck.push("ts_courier");
      if (typeof discover === "function") discover("ts_courier");
      MS().joined = true;
      a.tsDone = "He takes his satchel off the dead horse, slings it over his shoulder and falls in with your company. He doesn't look back.";
      R.journal.push("The Messenger joined the company as its courier.");
    } else {
      if (R.gold < 25) return;
      R.gold -= 25;
      MS().ahead = true;
      a.tsDone = "You give him the coin. He buys a horse at the next farm and is gone before dark, riding ahead of you with a satchel full of your letters.";
      R.journal.push("Bought the Messenger a fresh horse. He rode ahead to warn the right people.");
    }
    save();
    horseStop();
  };
  // ridden ahead: the Act III boss starts weaker
  TS_EVENTS.on("battle:start", () => {
    if (!B || !MS()?.ahead || R.act !== 2 || R.active?.type !== "boss" || B.tsMsgAhead) return;
    B.tsMsgAhead = true;
    const cut = Math.round(B.enemyMax * 0.15);
    B.enemy -= cut;
    addLog(`THE MESSENGER rode ahead: ${B.name} starts with ${cut} less health.`);
  });
  const ENDING_HINT = {
    merc: ["Kill Helion. Take the golden banner from his hand.", "It's the Wings' road out. Murrow knew it."],
    cult: ["Give her your voice. Not to the Abbey. To her.", "It's the Plague's road out, and it doesn't come back."],
    prisoner: ["Burn your page in the buyers' ledger.", "It's the Forsaken road out. Walk out with no name."],
    free: ["Find the tiger. She knows the way out.", "It's the Beastmasters' road. Break free yourself."],
  };
  function letterStop() {
    const a = R.active;
    const who = story().origin?.who;
    const h = ENDING_HINT[who] || ENDING_HINT.free;
    if (!a.tsRead) {
      a.tsRead = true;
      setML({ done: true, hint: who || "free" });
      R.journal.push(`The last letter, in your own hand: "${h[0]}"`);
      save();
    }
    scene(ART.letter, "THE LAST LETTER", "The Last Letter", [
      MS().joined
        ? "He's been quiet all day. At the fire he finally takes one letter out of the bottom of his satchel, the one he's never opened, and hands it to you."
        : "He's waiting for you by the road on a horse that isn't grey. He's had this one letter the whole time, at the bottom of the satchel, and today he gives it to you.",
      "It's in your hand. It's from a run where you won. The ink is fresh.",
      `"${h[0]}"`,
      `"${h[1]} I've done it once. I don't remember how it felt, only that it was the end. Don't let him carry this for ever."`,
      ...(window.tsRoadOutLetterLine ? [window.tsRoadOutLetterLine(who || "free")] : []),
      "\"That's the last one,\" the Messenger says. \"I don't have any more. I think that means it's nearly over.\"",
    ], cont);
  }

  /* ── traces at the Horned Boar ── */
  window.tsBoarGuestList.push(() => {
    if (!ML().done) return null;
    return {
      key: "messenger",
      name: "The Messenger",
      img: ART.boar,
      line: rnd([
        "He sits by the window with an empty satchel. He keeps reaching for it out of habit.",
        "\"No letters today,\" he says, and smiles for the first time. \"No letters at all.\"",
        "He's writing one himself, slowly. He won't say who it's for.",
      ]),
    };
  });
  window.tsMessengerArt = ART;
})();
/* ── end ts-happening-messenger ── */

/* ── ts-happening-gravedigger: the Forsaken's keeper of the dead ──
   After Helion's camp burned he buried everyone who fought, alone, by the river. Then the night
   came back and the graves were empty, and he has dug them again every loop since. The graves
   keep the names even when the world forgets. One grave per act: Acts I and II each hold
   someone who rode with you in an earlier loop and mattered (an elite, Brakkus, Tigress,
   Anders, the Courier, even Helion). He digs only for something of equal weight: bury one of
   your strong cards and the dead come back, Forsaken, with Rise, and bitter. In Act III the
   name on the grave is yours. If you let him dig both graves, he asks you to bury him in it. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const GL = () => story().gravedigger || {};
  const setGL = (o) => TS_STORE.update("story", (s) => { s.gravedigger = { ...(s.gravedigger || {}), ...o }; });
  const abs = (p) => new URL(p, location.href).href;

  // once you've buried him, he's gone from every loop after
  window.TS_HAPPENINGS.gravedigger = { name: "The Gravedigger", ok: () => !GL().buried };

  const ART = {
    river: "assets/ef7dde3c36fe.webp",
    yours: "assets/044f0a9576d3.webp",
    digger: "assets/5f4e6bdca660.webp",
    rest: "assets/dd822d242ba6.webp",
    spade: "assets/89605ea6a4c2.webp",
  };
  window.tsStorySpeakers = window.tsStorySpeakers || {};
  window.tsStorySpeakers.gravedigger = { name: "The Gravedigger", sub: "by the river", img: ART.digger, zoom: true };

  /* ── who died with you: every loop ends, and he remembers who was in your company ── */
  const HAPPENING_CARDS = ["ts_brakkus", "ts_anders", "ts_tigress", "ts_helion", "ts_courier"];
  const notable = (id) => {
    const b = baseCardId(id);
    if (!C[b] || C[b].type !== "unit" || /^ts_crim_/.test(b)) return false;
    return HAPPENING_CARDS.includes(b) || (window.tsEliteRoster || []).some((e) => e.card === b) || C[b].rarity === "legendary";
  };
  TS_EVENTS.on("run:ending", ({ dev } = {}) => {
    if (dev || !R?.deck) return;
    const fallen = [...new Set(R.deck.filter(notable).map(baseCardId))];
    if (!fallen.length) return;
    setGL({ names: [...new Set([...fallen, ...(GL().names || [])])].slice(0, 16) });
  });
  function graveFor() {
    const taken = new Set([...(R.tsGrave?.dug || []), ...R.deck.map(baseCardId)]);
    const names = (GL().names || []).filter((id) => C[id] && !taken.has(id));
    if (names.length) return rnd(names.slice(0, 6));
    // nobody of yours yet: an elite you once rode with, or one of this act's
    const rec = (window.tsEliteRoster || []).filter((e) => C[e.card] && !taken.has(e.card));
    const mine = rec.filter((e) => M?.tsHeroes?.[e.id] === "recruited");
    return (rnd(mine) || rnd(rec.filter((e) => e.act <= R.act)) || rnd(rec))?.card || null;
  }

  /* ── the risen: a Forsaken copy with Rise ── */
  function registerRisen(base) {
    const key = "trained:" + base + ":risen";
    if (C[key]) return key;
    const b = C[base];
    if (!b) return null;
    const r = { ...b, tsRise: b.tsRise || "once", tsRisenGrave: true, name: b.name + ", Risen" };
    r.text = "Rise. " + (b.text || "") + " Dug up by the Gravedigger. They remember dying.";
    Object.defineProperty(C, key, { value: r, configurable: true });
    CARD_ART[key] = CARD_ART[base] || (typeof EMBEDDED_ASSETS !== "undefined" ? EMBEDDED_ASSETS[b.img] : "");
    CARD_LORE[key] = "\"You let me die once already. Try not to make a habit of it.\"";
    return key;
  }
  const restoreRisen = () => { for (const id of R?.deck || []) if (/^trained:[^:]+:risen$/.test(id) && !C[id]) registerRisen(id.split(":")[1]); };
  restoreRisen();
  TS_EVENTS.on("run:start", restoreRisen);
  const priorCanTrain = canTrainCard;
  window.canTrainCard = canTrainCard = (id) => (/:risen$/.test(String(id)) ? false : priorCanTrain(id));

  // what he'll take: something of equal weight
  const weighty = (id) => /^trained:/.test(id) || ["rare", "legendary"].includes(C[id]?.rarity) || C[id]?.rare;

  /* ── the map: one grave per act ── */
  const GR = () => R?.tsGrave;
  const plainStop = (x) => !x.dstop && !x.mercenary && !x.monster && !x.tsBrakkus && !x.tsAnders && !x.tsCrimsonCart && !x.tsCellar && !x.tsTigressMeet && !x.tsGold && !x.tsGoldOffer && !x.tsRed && !x.tsGreyCloaks && !x.tsShepCart && !x.tsShepMeet && !x.tsShepGate && !x.tsMsgMeet && !x.tsMsgHorse && !x.tsMsgLetter && !x.tsGraveNode;
  const pickStop = (rows, a, b) => rnd(rows.slice(a, b).flat().filter((x) => x.type === "event" && plainStop(x))) || rnd(rows.slice(a, b).flat().filter((x) => x.type === "battle" && plainStop(x)));
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    const on = act === 0 ? window.tsHappening("gravedigger") : !!GR();
    if (on) {
      // in Act I he waits further down the road, so there's a chance you carry something strong by then
      const n = pickStop(rows, act === 1 ? 2 : 4, act === 1 ? 6 : 8);
      if (n) { n.type = "event"; n.tsGraveNode = act + 1; }
    }
    return rows;
  };
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    for (const n of (R?.route || []).flat()) {
      if (n.done || n.fog || !n.tsGraveNode) continue;
      const btn = document.querySelector(`.campaign-node[onclick*="'${n.id}'"]`);
      if (!btn) continue;
      btn.classList.add("tsh-grave");
      const m = btn.querySelector(".campaign-marker"), name = btn.querySelector(".campaign-node-name");
      if (m) m.textContent = "✝";
      if (name) name.textContent = n.tsGraveNode === 3 ? "A Grave With Your Name" : "A Fresh Grave";
      btn.title = n.tsGraveNode === 3 ? "He's digging one more grave. He won't say whose" : "An old man digging by the road. He knows a name you've forgotten";
    }
    return r;
  };

  /* ── the graves ── */
  function scene(art, label, title, paras, actions) {
    screen = "stop";
    header();
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene tsh-scene" style="--road-stop-art:url('${abs(art)}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${paras.map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions">${actions}</div></article></section>`;
    const a = R?.active;
    if (a && !a.tsGraveShown) { a.tsGraveShown = true; TS_EVENTS.emit("stop:shown", { type: a.type, node: a }); }
  }
  const priorShow = showStop;
  window.showStop = showStop = function () {
    const a = R?.active;
    if (a?.type === "event" && a.tsGraveNode && !a.tsRite) return a.tsGraveNode === 3 ? yourGrave() : graveStop();
    return priorShow.apply(this, arguments);
  };
  const cont = `<button class="primary" onclick="completeStop()">Continue →</button>`;
  function graveStop() {
    const a = R.active;
    if (!GR()) { R.tsGrave = { dug: [], met: true }; setGL({ met: (GL().met || 0) + 1 }); }
    if (a.tsDone) return scene(ART.river, "THE RIVERBANK", "A Fresh Grave", [a.tsDone], cont);
    if (a.tsGraveFor === undefined) a.tsGraveFor = graveFor();
    const who = a.tsGraveFor;
    const first = a.tsGraveNode === 1;
    const twice = who && (GL().raised?.[who] || 0) > 0;
    const paras = [];
    if (first) {
      paras.push(
        "An old man is digging by the side of the road, waist-deep in the earth, with a lantern on the mound beside him. Behind him the grave markers run all the way down to the river.",
        GL().met > 1
          ? "\"You again,\" he says, without stopping. \"You never remember me. That's all right. I remember all of you.\""
          : story().origin?.who === "prisoner"
            ? "\"You were in the cages,\" he says. \"I buried the ones who fought that night. Nobody buried the ones in the cages. Nobody had to. They were sold.\""
            : "\"After the camp burned, someone had to bury them,\" he says. \"The ones who fought. I did. All of them. Then the night came back and the graves were empty, so I dug them again.\"",
      );
    } else paras.push("He's there again, by the road, further on than he could have walked. The same lantern. A new grave.");
    if (who) {
      paras.push(
        `The marker at the head of this one says: ${C[who].name.toUpperCase()}.`,
        twice
          ? "\"This one again,\" he says. \"They asked me last time why you keep letting them die.\""
          : "\"They rode with you once. In another loop. The world forgot them. The grave didn't.\"",
        "\"I can dig them up. But I only dig for something of equal weight. Something strong goes in the ground, and they come out.\"",
      );
    } else paras.push("The marker is blank. \"Nobody yet,\" he says. \"There will be.\"");
    const can = who && R.deck.some(weighty);
    scene(ART.river, "THE RIVERBANK", "A Fresh Grave", paras,
      (who ? `<button class="primary" ${can ? "" : "disabled"} onclick="tsGrave('dig')">Bury a strong card · ${esc(C[who].name)} rises, Forsaken, with Rise${can ? "" : " · you carry nothing strong enough (a rare or trained card)"}</button>` : "") +
      `<button onclick="tsGrave('leave')">Let them rest</button>`);
  }
  window.tsGrave = function (k) {
    const a = R?.active;
    if (!a?.tsGraveNode || a.tsDone || !GR()) return;
    if (k === "leave") {
      a.tsDone = a.tsGraveFor ? "He nods and fills the grave back in, slowly. \"Next loop, maybe,\" he says. \"They'll keep.\"" : "He goes back to digging. He doesn't say who it's for.";
      save();
      return graveStop();
    }
    const pool = R.deck.map((id, i) => [id, i]).filter(([id]) => weighty(id));
    window.__tsGravePick = pool.map((p) => p[1]);
    modal(
      `<h2>Something of equal weight</h2><p>Choose a card to bury. It won't come back.</p>` +
        `<div class="grid">${pool.map(([id, i]) => `<button type="button" class="unit-button" onclick="tsGravePick(${i})">${card(id)}</button>`).join("")}</div>`,
      true,
    );
  };
  window.tsGravePick = function (i) {
    const a = R?.active, ok = window.__tsGravePick;
    window.__tsGravePick = null;
    closeModal();
    if (!a?.tsGraveFor || a.tsDone || !ok?.includes(i) || !R.deck[i]) return;
    const gone = R.deck[i], who = a.tsGraveFor;
    R.deck.splice(i, 1);
    const k = registerRisen(who);
    R.deck.push(k);
    if (typeof discover === "function") discover(who);
    GR().dug.push(who);
    const n = (GL().raised?.[who] || 0) + 1;
    setGL({ raised: { ...(GL().raised || {}), [who]: n } });
    a.tsDone = `${C[gone].name} goes into the ground. He digs until the spade hits wood, and ${C[who].name} climbs out, grey with river clay, and stands beside you without a word.`;
    R.journal.push(`Buried ${C[gone].name} by the river. ${C[who].name} rose from the grave.`);
    save();
    graveStop();
    const lines = n > 1
      ? [[who, "Why do you keep letting me die?"]]
      : [[who, rnd(["I remember the cold. Don't tell me it was worth it.", "You left me in the ground. You don't even remember doing it.", "Fine. I'll fight. I've had a long rest."])]];
    window.tsStorySpeakers[who] ||= { name: C[who].name, img: CARD_ART[who] };
    setTimeout(() => say(lines), 300);
  };

  /* ── Act III: the grave with your name ── */
  function yourGrave() {
    const a = R.active;
    const dugAll = (GR()?.dug || []).length >= 2;
    if (a.tsDone) return scene(ART.yours, "THE LAST GRAVE", "A Grave With Your Name", [a.tsDone], cont);
    scene(ART.yours, "THE LAST GRAVE", "A Grave With Your Name", [
      "He is digging one more grave, by the road, with the lantern beside him. He doesn't look up when you come.",
      "The marker at the head of it has your name on it. Your real name. You'd forgotten it.",
      "\"Every loop,\" he says. \"Every loop it ends here. I dig it, and the night comes back, and it's empty again.\"",
      dugAll
        ? "He climbs out and leans on the spade, and for the first time he looks his age. \"You let me dig them all. That's more than anyone. So I'll ask you. It's a good grave. It's deep, and it's dry. Would you put me in it? I'd like to stop.\""
        : "\"Lie down in it a while, if you want. It's quiet. Most of them get up again, after.\"",
    ], dugAll
      ? `<button class="primary" onclick="tsYourGrave('bury')">Bury him · he's gone from every loop after this; you keep his spade</button><button onclick="tsYourGrave('refuse')">Refuse · \"Then I'll keep digging\"</button>`
      : `<button class="primary" onclick="tsYourGrave('lie')">Lie down in your grave · rise again at full health</button><button onclick="tsYourGrave('leave')">Walk past it</button>`);
  }
  T.ts_grave_spade = { name: "The Gravedigger's Spade", rare: true, eventOnly: true, text: "The first of your units to die in each battle rises again with 1 health." };
  PORTRAIT_ART.t_ts_grave_spade = ART.spade;
  TS_EVENTS.on("cleanup:done", ({ died } = {}) => {
    if (!B || !R?.trinkets?.includes("ts_grave_spade") || B.tsSpadeUsed) return;
    const d = (died || []).find((x) => x.side === "ally" && x.unit && !x.sacrificed);
    if (!d) return;
    const free = [0, 1, 2, 3, 4, 5].find((s) => !B.allies.some((u) => u.hp > 0 && u.slot === s));
    if (free === undefined) return;
    B.tsSpadeUsed = true;
    const u = unit(d.unit.cardId || d.unit.id);
    u.hp = 1;
    u.slot = free;
    B.allies.push(u);
    addLog("THE GRAVEDIGGER'S SPADE: " + (C[u.cardId]?.name || "the fallen") + " climbs back out with 1 health.");
    try { renderBattle(); } catch (e) {}
  });
  window.tsYourGrave = function (k) {
    const a = R?.active;
    if (!a || a.tsGraveNode !== 3 || a.tsDone) return;
    if (k === "bury") {
      if (!R.trinkets.includes("ts_grave_spade")) R.trinkets.push("ts_grave_spade");
      setGL({ buried: true });
      a.tsDone = "He lies down in the grave with your name on it and folds his hands, and you fill it in yourself. It takes a long time. When you're done the marker says nothing at all. His spade is still warm.";
      R.journal.push("Buried the Gravedigger in the grave with your name. He won't dig again.");
      setTimeout(() => say([["gravedigger", "Thank you. Don't come back for me. Promise."]]), 200);
    } else if (k === "refuse") {
      a.tsDone = "He nods as if he expected it, climbs back in, and keeps digging. \"Someone has to,\" he says. \"Next loop, then.\"";
      setGL({ refused: (GL().refused || 0) + 1 });
    } else if (k === "lie") {
      R.hp = R.max || R.hp;
      a.tsDone = "You lie down in your own grave and look up at the stars. It's very quiet. After a while you climb out again, and you feel better than you have in days. He doesn't seem surprised.";
      R.journal.push("Lay down in the grave with your name, and got up again.");
    } else a.tsDone = "You walk past your own grave. Behind you, the spade keeps going.";
    save();
    yourGrave();
  };

  /* ── traces at the Horned Boar ── */
  window.tsBoarGuestList.push(() => {
    if (!GL().met) return null;
    if (GL().buried) return { key: "gravedigger", name: "An empty chair", img: ART.rest, line: "Nobody sits in the chair by the door any more. The Keeper still sets a cup there, out of habit, and nobody drinks it." };
    return {
      key: "gravedigger",
      name: "The Gravedigger",
      img: ART.digger,
      line: rnd([
        "He comes in with clay on his boots, drinks one cup, and leaves. He never pays. The Keeper never asks.",
        "\"Busy night,\" he says, to no one. \"It's always a busy night.\"",
        "He knows everyone's name in here. All of them. He doesn't say how.",
      ]),
    };
  });
  window.tsGravediggerArt = ART;
  window.tsRegisterRisen = registerRisen;
})();
/* ── end ts-happening-gravedigger ── */

/* ── happenings are never hidden in fog ──
   A happening's stops are meant to be seen coming (a plague cart, a red road, a golden banner),
   so fog lifts from them, including red roads marked later. This wrapper is the outermost of
   the happenings' map() wrappers, so the fog is lifted before the map is drawn. */
(function () {
  const FLAGS = ["tsAnders", "tsCellar", "tsGreyCloaks", "tsCrimsonCart", "tsCrimsonLair", "tsRed", "tsTigressMeet", "tsBeast", "tsTigLair",
    "tsGold", "tsGoldOffer", "tsShepMeet", "tsShepCart", "tsShepGate", "tsMsgMeet", "tsMsgHorse", "tsMsgLetter", "tsGraveNode"];
  const prior = window.map;
  window.map = map = function () {
    try {
      for (const n of (R?.route || []).flat()) if (n.fog && !n.done && FLAGS.some((f) => n[f])) n.fog = false;
    } catch (e) {}
    return prior.apply(this, arguments);
  };
})();
