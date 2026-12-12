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
    while (out.length < n && bag.length) {
      let r = Math.random() * bag.reduce((t, b) => t + b.w, 0);
      const i = Math.max(0, bag.findIndex((b) => (r -= b.w) < 0));
      out.push(bag.splice(i, 1)[0].id);
    }
    TS_STORE.update("story", (s) => { s.hapSeen = { ...(s.hapSeen || {}) }; out.forEach((id) => (s.hapSeen[id] = runs)); });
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
