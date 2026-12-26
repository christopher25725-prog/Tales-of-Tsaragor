/* Tales of Tsaragor — js/game/33-roadstops.js
   New road stops from the Keeper's tab (2026-12-12). Part 33, loads after 32-looks.js.

   Six decision stops, bought one at a time on the tab ("stop:<kind>"). Once bought, each
   ordinary road stop on a new map has a chance to become one of them instead (forced stops
   like the toll bridge on a toll road stay as they are). They work like the stops in
   15-road-stops-shop.js: a small trade-off, sometimes a fight. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const owned = (id) => !!window.tsTabOwned?.(id);
  const A = () => R?.active;
  const btn = (label, js, off) => `<button onclick="${js}" ${off ? "disabled" : ""}>${esc(label)}</button>`;
  const hurt = (n) => (R.hp = Math.max(1, R.hp - n));
  const heal = (n) => (R.hp = Math.min(R.max, R.hp + n));
  const can = (g) => R.gold >= g;
  const addCard = (id) => { R.deck.push(id); if (typeof discover === "function") discover(baseCardId(id)); };

  function view(kind, text, actions) {
    const S = STOPS[kind];
    screen = "stop";
    header();
    $("#app").innerHTML = stopHTML(esc(S.label.toUpperCase()), esc(S.title), esc(text), actions, "road-stop-scene tsr-dstop tsr-ds-" + kind + " act-" + (R.act + 1));
  }
  function done(text) {
    const a = A();
    a.dstopDone = text;
    setStory((s) => { s.stopsSeen = { ...(s.stopsSeen || {}), [a.dstop]: (s.stopsSeen?.[a.dstop] || 0) + 1 }; });
    save();
    render();
    window.tsCheckAchievements?.();
  }
  function fight(mod, extra = {}) {
    setStory((s) => { s.stopsSeen = { ...(s.stopsSeen || {}), [A().dstop]: (s.stopsSeen?.[A().dstop] || 0) + 1 }; });
    Object.assign(A(), { type: "battle", mod, fog: false, dstopFight: A().dstop }, extra);
    save();
    beginBattle();
  }
  function pick(title, ids, onpick, note = "") {
    window.__tsRoadPick = onpick;
    modal(`<h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ""}<div class="grid">${ids.map((id) => `<button type="button" class="unit-button" onclick="tsRoadPick('${id}')">${card(id)}</button>`).join("")}</div>`, true);
  }
  function pickDeck(title, onpick, note = "") {
    window.__tsRoadRemove = onpick;
    modal(`<h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ""}<div class="grid">${R.deck.map((id, i) => `<button type="button" class="unit-button" onclick="tsRoadRemove(${i})">${card(id)}</button>`).join("")}</div>`, true);
  }
  const seasoned = () => {
    for (const b of shuffle(REWARDS[R.company].filter((id) => C[id] && canTrainCard(id) && hasUpgradePaths(id) && !tsNamedOwned?.(id)))) {
      const k = registerTrainedCard(b, rnd(Object.keys(cardUpgradePaths[b])));
      if (k) return k;
    }
    return null;
  };
  function liftFog(withBoss) {
    R.route.flat().forEach((n) => (n.fog = false));
    if (withBoss) { const boss = R.route[R.route.length - 1]?.[0]; if (boss && !boss.tsBossId) boss.tsBossId = TS_BOSSES.pick(R.act); }
  }

  const STOPS = {
    cards: {
      icon: "♠", label: "A Card Game", title: "A card game in a back room", stakes: "Stake a card, or coin",
      art: "", text: "Back room of a roadside inn. Spilled ale, one candle, four mercenaries and a deck greasy enough to fry in. One of them deals like Reiner. All elbows and laughter. They play for coin. Or for each other's cards.",
      actions: () => A()?.tsStakeWon ? btn("Claim your prize", "tsStop('cards','prize')") :
        btn("Stake a card from your deck · 55%: choose a rare card. Lose, and the staked card is gone", "tsStop('cards','stake')", R.deck.length <= 8) +
        btn("Play for coin · 30 gold, 45% to win 75", "tsStop('cards','coin')", !can(30)) +
        btn("Walk on", "tsStop('cards','leave')"),
      act: {
        stake() {
          pickDeck("Put a card on the table", (i) => {
            const gone = R.deck[i];
            if (Math.random() >= 0.55) {
              R.deck.splice(i, 1);
              return done(`The dealer laughs and sweeps ${C[gone].name} off the table. "Better luck in the next loop."`);
            }
            const ids = cardChoices(true);
            if (!ids.length) { R.gold += 30; return done(`You win the hand. Nobody has anything rare left, so they pay in coin. (+30 gold)`); }
            A().tsStakeWon = ids;
            save();
            pick("You win the hand", ids, (id) => { addCard(id); done(`You win, keep ${C[gone].name}, and take ${C[id].name} off the table.`); }, "Choose your prize. You keep your stake.");
          }, "Choose the card you stake.");
        },
        prize() { const ids = A().tsStakeWon; pick("You win the hand", ids, (id) => { addCard(id); done(`You take ${C[id].name} off the table.`); }, "Choose your prize."); },
        coin() {
          R.gold -= 30;
          const w = Math.random() < 0.45;
          if (w) R.gold += 75;
          done(w ? "A good hand, played straight. (+75 gold, for 30)" : "They take your coin. Then they buy you a drink with it. Watered. (−30 gold)");
        },
        leave() { done("You leave them to their candle. Somebody's cheating. Wasn't you."); },
      },
    },
    hanged: {
      icon: "☠", label: "The Hanged Man's Cart", title: "The hanged man's cart", stakes: "Rob the dead, or bury them",
      art: "", text: "A gallows cart at the crossroads. Three bodies still on it. Boots on. Purses full. Flies. Crows on the rail. Nobody else in sight.",
      actions: () =>
        btn("Rob the dead · +30 gold, Corruption +1", "tsStop('hanged','rob')") +
        btn("Cut them down and bury them · lose 5 health, Corruption −1", "tsStop('hanged','bury')") +
        btn("Leave them to the crows", "tsStop('hanged','leave')"),
      act: {
        rob() { R.gold += 30; window.tsCorrupt?.(1); done("Their boots fit. Their purses are heavier than they should be. Something in the iron approves. (+30 gold, Corruption +1)"); },
        bury() { hurt(5); window.tsCleanse?.(1, "You buried the hanged men at the crossroads"); done("Takes the rest of the afternoon. Blistered hands. Dirt under every nail. Your head's clearer than it's been in days. (−5 health, Corruption −1)"); },
        leave() { done("The crows watch you go. Then they get back to lunch."); },
      },
    },
    surgeon: {
      icon: "✚", label: "A Travelling Surgeon", title: "A travelling surgeon", stakes: "Heal, or sell your blood",
      art: "", text: "A cart full of bottles and saws. A surgeon with steady hands and breath you can smell from the road. He'll mend anything for a price. He'll buy anything that bleeds.",
      actions: () =>
        btn("Pay to be mended · 40 gold: heal to full", "tsStop('surgeon','mend')", !can(40) || R.hp >= R.max) +
        btn("Sell him your blood · lose 8 health, +30 gold", "tsStop('surgeon','blood')") +
        btn("Have him cut out a card · 15 gold: remove a card from your deck", "tsStop('surgeon','cut')", !can(15) || R.deck.length <= 8) +
        btn("Move on", "tsStop('surgeon','leave')"),
      act: {
        mend() { R.gold -= 40; R.hp = R.max; done("He stitches. Sets. Splints. Charges for every one. (Full health, −40 gold)"); },
        blood() { hurt(8); R.gold += 30; done("Three bowls. He pays in silver. You feel light. Not the good kind. (−8 health, +30 gold)"); },
        cut() { pickDeck("What should he cut out?", (i) => { const id = R.deck.splice(i, 1)[0]; R.gold -= 15; done(`${C[id].name} goes into one of his jars. (−15 gold)`); }); },
        leave() { done("He tips his hat. Goes back to his saws."); },
      },
    },
    rivals: {
      icon: "⚑", label: "A Rival Company", title: "A rival company's camp", stakes: "Trade, duel or rest",
      art: "", text: "Another company camped by the road. A banner you don't know. Friendly enough. Mercenaries usually are. Until somebody pays them not to be.",
      actions: () =>
        btn("Trade cards · give one of yours, choose 1 of 3 from another company", "tsStop('rivals','trade')", R.deck.length <= 8) +
        btn("Challenge their champion · a fight, a rare card if you win", "tsStop('rivals','duel')") +
        btn("Share their fire · heal 8", "tsStop('rivals','fire')"),
      act: {
        trade() {
          const { other, ids } = tsStopOffer("trade", () => {
            const other = rnd([0, 1, 2, 3].filter((c) => c !== R.company));
            return { other, ids: shuffle(REWARDS[other].filter((id) => C[id] && !tsNamedOwned?.(id))).slice(0, 3) };
          });
          if (!ids.length) return toast("They've nothing to trade.");
          // 52-road-picks shows both sides at once; the old two-step pickers stay as the fallback
          if (window.tsTradeView?.(`${CO[other].name}`, ids, (i, id) => {
            const gone = R.deck.splice(i, 1)[0];
            addCard(id);
            done(`${C[gone].name} for ${C[id].name}. A fair trade, by mercenary standards.`);
          })) return;
          pickDeck("What do you give them?", (i) => {
            const gone = R.deck.splice(i, 1)[0];
            pick(`From ${CO[other].name}`, ids, (id) => { addCard(id); done(`${C[gone].name} for ${C[id].name}. A fair trade, by mercenary standards.`); }, "Choose what you take in return.");
          });
        },
        duel() { R.journal.push("Challenged a rival company's champion."); fight("ambush"); },
        fire() { heal(8); done("They share their stew and their stories. The stew's better. Nobody draws steel. (+8 health)"); },
      },
    },
    fortune: {
      icon: "☾", label: "The Fortune-Teller", title: "The fortune-teller's wagon", stakes: "A fortune, or the road ahead",
      art: "", text: "A painted wagon. Stars on the door. Incense thick enough to chew. An old woman inside with a deck of cards nobody else has ever seen. She says she's read your palm before. Several times.",
      actions: () =>
        btn("Cross her palm · 15 gold: a fortune, good or bad", "tsStop('fortune','palm')", !can(15)) +
        btn("Ask her to read the road · 25 gold: the fog lifts, and you learn the boss", "tsStop('fortune','road')", !can(25)) +
        btn("Keep walking", "tsStop('fortune','leave')"),
      act: {
        palm() {
          R.gold -= 15;
          const f = rnd(["gold", "gold", "card", "card", "heal", "omen"]);
          if (f === "gold") { R.gold += 45; return done("\"Coin, and soon.\" It falls out of her sleeve when she shakes your hand. (+45 gold)"); }
          if (f === "heal") { heal(12); return done("\"You'll live longer than you deserve.\" Feels true, too. (+12 health)"); }
          if (f === "omen") { hurt(6); return done("She turns over a card. Goes white. Won't take your money. You leave with a headache that lasts all day. (−6 health)"); }
          const ids = cardChoices(true);
          if (!ids.length) { R.gold += 45; return done("\"Coin, and soon.\" (+45 gold)"); }
          pick("She turns over three cards", ids, (id) => { addCard(id); done(`"This one's yours. It always was." ${C[id].name} joins the company.`); });
        },
        road() { R.gold -= 25; liftFog(true); done("She lays out the whole road in cards. Every turn. Every stop. Who waits at the end. The fog lifts from your map. (−25 gold)"); },
        leave() { done("She waves as you pass. Like she'll see you again. She will."); },
      },
    },
    sergeant: {
      icon: "⚔", label: "A Recruiting Sergeant", title: "A recruiting sergeant", stakes: "Hire a veteran",
      art: "", text: "A one-eyed sergeant with a drum and a list of names. Most of them crossed out. He's selling what's left of his company. Veterans. Already trained. Slightly used.",
      actions: () =>
        btn("Hire a veteran · 35 gold: choose 1 of 2 trained cards", "tsStop('sergeant','hire')", !can(35)) +
        btn("Swap war stories · +1 tale on the Keeper's tab", "tsStop('sergeant','stories')") +
        btn("Wish him luck", "tsStop('sergeant','leave')"),
      act: {
        hire() {
          const ids = tsStopOffer("veterans", () => [...new Set([seasoned(), seasoned(), seasoned()].filter(Boolean))].slice(0, 2));
          if (!ids.length) return toast("He's got nobody left.");
          pick("What's left of his company", ids, (id) => { R.gold -= 35; addCard(id); done(`${C[id].name} signs on. They already know the drill. (−35 gold)`); });
        },
        stories() {
          setStory((s) => { const t = s.tales || { have: 0, total: 0 }; s.tales = { ...t, have: (t.have || 0) + 1, total: (t.total || 0) + 1 }; });
          done("He's got one about a captain who woke up at the same inn every morning. You've got a better one. I'll want to hear both. (+1 tale)");
        },
        leave() { done("He beats his drum once. For you. Then back to his list."); },
      },
    },
  };
  // for the journal (47-journal.js): what a road stop is called
  window.tsStopInfo = (k) => (STOPS[k] ? { title: STOPS[k].title, icon: STOPS[k].icon, label: STOPS[k].label } : null);
  const ART = {
    cards: "assets/63cd65330861.webp", hanged: "assets/c3922f233b93.webp", surgeon: "assets/9511e8bb49b2.webp",
    rivals: "assets/46301849aa01.webp", fortune: "assets/f4a683f0fba6.webp", sergeant: "assets/a2616da23d3c.webp",
  };
  const KINDS = Object.keys(STOPS);
  const mine = (a) => a && a.type === "event" && STOPS[a.dstop] && !a.tsRite && !a.monster;
  window.tsNewStops = STOPS;

  function render() {
    const a = A(), S = STOPS[a.dstop];
    if (a.dstopDone) return view(a.dstop, a.dstopDone, `<button onclick="tsStopDone()">Continue →</button>`);
    view(a.dstop, S.text, S.actions());
  }
  window.tsStop = (kind, opt) => {
    const a = A();
    if (!mine(a) || a.dstop !== kind || a.dstopDone) return;
    STOPS[kind].act[opt]();
  };
  window.tsStopDone = () => { if (A()?.dstopDone) completeStop(); };
  const priorShow = showStop;
  window.showStop = showStop = function () {
    if (mine(A())) return render();
    return priorShow.apply(this, arguments);
  };

  /* the map: labels, and a chance for bought stops to replace ordinary ones */
  const INFO = window.tsDStopInfo || {};
  for (const k of KINDS) INFO[k] = [STOPS[k].icon, STOPS[k].label, STOPS[k].stakes];
  const FORCED = { pilgrim: "shrine", toll: "toll", burned: ["wagon", "market"] };
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function () {
    const rows = priorRoute.apply(this, arguments);
    try {
      const have = KINDS.filter((k) => owned("stop:" + k));
      if (!have.length || !Array.isArray(rows)) return rows;
      const used = new Set();
      for (const n of shuffle(rows.flat())) {
        if (n.type !== "event" || !n.dstop || STOPS[n.dstop] || n.tsRite || n.monster) continue;
        const f = FORCED[n.trait];
        if (f && (Array.isArray(f) ? f.includes(n.dstop) : f === n.dstop)) continue;
        if (Math.random() > (window.__tsStopForce ? 1 : 0.4) || used.size >= 3) continue;
        const k = rnd(have.filter((x) => !used.has(x)).length ? have.filter((x) => !used.has(x)) : have);
        n.dstop = k;
        used.add(k);
      }
    } catch (e) { console.error("New road stops:", e); }
    return rows;
  };

  /* the Keeper's tab */
  const ITEMS = (window.tsKeeperItems ??= []);
  for (const k of KINDS)
    ITEMS.push({
      id: "stop:" + k, shelf: "The road", cost: 4, name: STOPS[k].title.replace(/^./, (c) => c.toUpperCase()),
      text: STOPS[k].text.split(". ")[0] + ".",
      get art() { return ART[k] || ""; },
    });
  (window.tsKeeperShelfIntro ??= {})["The road"] =
    "Stories I've heard from other companies. Put one on your tab and you'll start meeting it: now and then an ordinary road stop becomes one of these instead.";

  /* achievement */
  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    const n = () => KINDS.filter((k) => story().stopsSeen?.[k]).length;
    ACH.push(["stops_all", "The Loop", "Off the Beaten Track", "Visit all six road stops from the Keeper's tab.", () => n() >= 6, "☾", () => [n(), 6]]);
  }
})();
/* ── end ts-roadstops ── */
