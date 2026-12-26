/* Tales of Tsaragor — js/game/78-stop-voices.js
   Road stops that know who's with you (2026-12-17). Part 78, loads after 77-memories.js.

   Every ordinary road stop (the seven in 15-road-stops-shop.js and the six from the Keeper's tab
   in 33-roadstops.js) now reads your captain and the elites in your deck. Whoever has something
   to say about this place steps up with a line and a choice of their own: their spot, their
   reward. At most two voices per stop (your captain first), unseen ones before seen ones.
   Choosing a voice settles the stop, like any other choice there. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const A = () => R?.active;
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const shuffleA = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  /* effects: gold, pay (costs gold), heal, full, max, hurt, up (train this elite, or a card for a captain),
     rare / card (choose a card), cut (remove a card), trinket (choose 1 of 3), fog, cleanse, corrupt, tale */
  const V = {
    shrine: {
      "1.1": ["A saint with empty hands. I know the feeling. Kneel with me.", "Kneel with Holloway · lose 4 health: choose a rare card, +2 max health", { hurt: 4, max: 2, rare: true }, "He bleeds first. Then you. The saint doesn't say thank you. Saints never do."],
      "1.0": ["Old stains. Somebody prayed properly here once. Let's remind the stone.", "Sing the stone awake · lose 6 health: choose a rare card, +20 gold", { hurt: 6, gold: 20, rare: true }, "Vessa sings. The stone drinks. Coins roll out of a crack nobody saw before."],
      ts_elite_kestrel: ["That saint's hollow. Hear it? Knock. Knock. Powder in there. Old powder.", "Let Kestrel blow the saint · +45 gold, Corruption +1, train Kestrel", { gold: 45, corrupt: 1, up: true }, "A bang. A lot of saint, everywhere. A smuggler's stash of silver under him. Kestrel laughs the whole way down the road."],
      ts_elite_motherwax: ["Shh. Every candle here was somebody's last wish. I'll light the rest.", "Let Mother Wax light every candle · heal 20, Corruption −1, train Mother Wax", { heal: 20, cleanse: 1, up: true }, "She lights them one by one. Doesn't miss one. The ache goes out of you with the last flame."],
      ts_elite_penitent: ["One of my names is scratched on the plinth. The second one. I think.", "Let the Penitent kneel · lose 3 health: remove a card, train the Penitent", { hurt: 3, cut: true, up: true }, "He scrapes the name off with his thumbnail. Leaves something of yours in its place."],
    },
    gamble: {
      "0.1": ["Knucklebones? Lovely. Two silver a head says they'll sign on after I win.", "Let Hettie play · win 30 gold and choose a recruit", { gold: 30, card: true }, "She loses the first three throws on purpose. Then she owns the pot, the bones and one of the players."],
      "2.2": ["Bet my life on it. Go on. I can't lose that one. Tried.", "Old Mercy bets his life · +60 gold, lose 4 health", { gold: 60, hurt: 4 }, "They draw steel when he won't die. He wins anyway. Bleeds a bit. Drinks the pot."],
      ts_elite_bram: ["I know that knife on the log. I know the man who owns it. He owes me.", "Let Bram call in the debt · +40 gold, train Bram", { gold: 40, up: true }, "A quiet word by the fire. The knife goes away. A purse comes out. Bram sits nearest the road, of course."],
      ts_elite_rusk: ["Can't read the bones. Can read the men. That one's loaded. Watch.", "Let Rusk play the cheat · +35 gold, train Rusk", { gold: 35, up: true }, "Rusk calls the loaded bone out loud. Nobody argues with his knife. He keeps the bone, too."],
      ts_elite_halvek: ["Grond sniffs the pot. Then sits on it. — Abram Odell would say he's bored.", "Let Grond sit on the game · +25 gold, heal 8", { gold: 25, heal: 8 }, "Nobody asks for the pot back. Nobody asks for anything. Grond gets the meat off their spit, too."],
    },
    toll: {
      "2.0": ["Toll? My regiment paid this bridge in men once. It's in the paybook. Balance outstanding.", "Greta shows them the paybook · cross free, +20 gold", { gold: 20 }, "They read the page. They stop laughing. The sergeant pays her. In coin and in a long, ugly silence."],
      "0.0": ["A Murrow doesn't pay tolls on his own road. Lower the chain.", "Edric names his house · cross free, +1 max health", { max: 1 }, "The old guard remembers the name. The chain drops. Somebody even salutes. Badly."],
      garran_vale: ["Twenty years I held a toll like this one. I know where they hide the box.", "Let Garran find the box · +50 gold, train Garran", { gold: 50, up: true }, "He walks into the hut like he owns it. Used to own one just like it. Walks out with the box."],
      ts_elite_orric: ["A gate is a promise to Braz. This one breaks it. Let me open it properly.", "Let Orric tear the chain off · cross free, train Orric", { up: true }, "The iron hand closes. The chain doesn't. Not any more. The toll men find somewhere else to be."],
      ts_elite_maela: ["Wire under the bridge. My wire. They're using my snares. Rude.", "Let Maela take her wire back · +30 gold, choose a card", { gold: 30, card: true }, "She strips the bridge of every snare and sells half of them back to the men who stole them."],
    },
    wagon: {
      "3.0": ["Tracks. Big ones. Whatever pulled this wagon ate the horse after.", "Tova follows the tracks · a trinket from the beast's den, lose 5 health", { hurt: 5, trinket: true }, "A den in the reeds. Bones, rope and one shining thing the beast was sleeping on."],
      "0.1": ["Somebody's luggage, somebody's boots, somebody's son hiding under it. Recruit!", "Hettie finds the stowaway · choose a recruit, +10 gold", { gold: 10, card: true }, "A boy under the canvas. She signs him before he's finished crying. Two silver. She pays him three."],
      ts_elite_ysolda: ["Salt, rope, nails, nine spoons. Good spoons. Give me a minute with it.", "Let Ysolda count the cargo · +30 gold, heal 6, train Ysolda", { gold: 30, heal: 6, up: true }, "He counts everything twice. The spoons three times. The company eats properly tonight."],
      ts_elite_hessa: ["My crows saw it tip. Two riders. Coming back with friends. We've an hour.", "Let Hessa's crows keep watch · open the strongbox safely: a trinket", { trinket: true }, "The crows scream when the riders turn the bend. You're long gone, strongbox open, by then."],
      veska_thorn: ["That's a bounty wagon. The bell on the door matches mine. Doesn't ring either.", "Let Veska read the bounty papers · +40 gold, the fog lifts", { gold: 40, fog: true }, "Wanted posters. Every face on the road ahead. She knows where each of them sleeps."],
    },
    messenger: {
      "0.0": ["That's my family's livery. Torn. Who sends a Murrow rider out alone?", "Edric reads the letter · the fog lifts, +1 tale", { fog: true, tale: 1 }, "A letter to a brother who died. Signed by the brother. Edric folds it very small and doesn't talk until dark."],
      "1.2": ["Let me finish him. Not like that. Like a sermon. Endings deserve words.", "Ilse speaks over him · Corruption −1, +25 gold", { cleanse: 1, gold: 25 }, "She talks until he smiles. Then he doesn't. His purse goes to the next shrine. Most of it."],
      mara_vesk: ["The wounded first. Always. Hold him still. I've done this before.", "Let Mara tend him · the fog lifts, train Mara", { fog: true, up: true }, "She keeps faith with him to the last knot. He tells her every road ahead, out of gratitude."],
      sereth_cinder: ["He wants to confess. I can smell it. Smoke and guilt. Lean in.", "Let Sereth take his confession · +35 gold, Corruption +1, train Sereth", { gold: 35, corrupt: 1, up: true }, "He confesses where the satchel's twin is buried. Sereth burns the confession after. And the satchel."],
      ts_elite_sistervale: ["She sings. No sound. The arrow eases out on its own.", "Let Sister Vale sing him still · heal 10, train Sister Vale", { heal: 10, up: true }, "He sleeps. So do you, a little, standing up. Everyone wakes up feeling better than they should."],
    },
    drill: {
      "0.2": ["Straw men. Finally, a company that listens. Ranks! Again! Again!", "Kael drills the dummies · choose a recruit, heal 5", { card: true, heal: 5 }, "Two hours. The dummies form perfect squares. So does the company, eventually. One of the yard boys asks to come along."],
      "2.1": ["Alone in a yard full of straw. Home, almost. Watch the third one. It's mine.", "Tariq duels the yard · +2 max health, +15 gold", { max: 2, gold: 15 }, "He cuts every dummy in half and bows to each. The yard sergeant asks his name and writes it down."],
      ts_elite_edris: ["Pikes go here, not there. No, there. You're wrong. Let me show you.", "Let Edris argue the drill · train Edris, heal 6", { up: true, heal: 6 }, "He argues with the sergeant for an hour. Wins on points. Then drills everyone his way."],
      ts_elite_mirelle: ["A yard, a sergeant, an empty pole. I'll fly it here. Just for an afternoon.", "Let Mirelle raise the empty banner · train Mirelle, +2 max health", { up: true, max: 2 }, "Nothing on the pole. Everyone salutes it anyway. You feel taller than you did this morning."],
      ts_elite_dorran: ["I don't sit. So I'll stand here and take hits. Line up.", "Let Dorran take the whole yard's blows · train Dorran, choose a card", { up: true, card: true }, "Two hundred blows on his shield. Not one gets through. A recruit asks to follow him. You let him."],
    },
    market: {
      "2.0": ["My regiment's blades. Filed marks. I know these nicks. Every one of them.", "Greta takes them back · choose a rare card, free", { rare: true }, "She doesn't pay. The trader doesn't ask her to. She reads him a name from the paybook and he goes pale."],
      "3.2": ["The water under the tarp talks. Says this trader drowned a man for that bracelet.", "Sef listens to the water · a trinket, Corruption −1", { trinket: true, cleanse: 1 }, "Sef whispers back. The trader hands over the bracelet and leaves the market with the tarp still up."],
      ts_brakkus: ["Rune iron. Same as my arm. Same smith as Skrall's. I want that one.", "Let Brakkus claim the rune iron · train Brakkus, +1 max health", { up: true, max: 1 }, "He holds the blade to his arm. The runes match. He doesn't say anything for a while. Then: \"Mine now.\""],
      ts_elite_alwen: ["Fake. Fake. Real, and he doesn't know it. Smile and pay him for a fake.", "Let Alwen haggle · 20 gold: a trinket, train Alwen", { pay: 20, trinket: true, up: true }, "She pays for a tin saint. Walks off with a real one. The trader waves. Poor man."],
      ts_elite_tamsin: ["His ledger's wrong. I'll fix it for him. In our favour.", "Let Tamsin fix the trader's books · +45 gold, train Tamsin", { gold: 45, up: true }, "Ink on his fingers. Blood on nobody's, for once. The trader thanks him for the help."],
    },
    cards: {
      "2.2": ["I've played this deck before. Every loop. Fourth card's always the Hanged Man.", "Old Mercy plays · choose a rare card, +20 gold", { rare: true, gold: 20 }, "He calls the cards before they're turned. They let him win so he'll stop talking."],
      "0.1": ["Cards for recruits? Lovely. I'll play the big one with the bad tooth.", "Hettie plays for a man · choose a recruit, +15 gold", { card: true, gold: 15 }, "She wins a mercenary, his boots and his debt. Keeps two of the three."],
      ts_elite_rhett: ["Talora. Fair bargains. I'll deal. Straight. Nobody believes a dead man cheats.", "Let Rhett deal · +50 gold, train Rhett", { gold: 50, up: true }, "He deals straight. Wins straight. Smells of fish the whole time, so nobody stays at the table long."],
      ts_elite_pale: ["That one sweats when he bluffs. That one blinks. I've asked harder men harder questions.", "Let the Pale Confessor read the table · choose a rare card, train him", { rare: true, up: true }, "He wins three hands without speaking. The fourth man leaves his cards and his chair."],
      torren_grey: ["Back to the wall. I see every hand at this table from here. Every one.", "Let Torren watch your back · +35 gold, heal 5", { gold: 35, heal: 5 }, "He coughs once for a good hand, twice for a bad one. Nobody notices the grey man by the wall."],
    },
    hanged: {
      "1.2": ["Three endings. Nobody said the words. Let me. It won't be short.", "Ilse preaches over them · Corruption −2, lose 3 health", { cleanse: 2, hurt: 3 }, "An hour on rot and endings. The crows leave halfway. The hanged men, I like to think, listen."],
      "2.1": ["In Basharra we cut them down first. Then we ask what they did.", "Tariq cuts them down alone · +1 max health, Corruption −1", { max: 1, cleanse: 1 }, "He does it alone, as he does everything. Buries them facing east. Doesn't take the boots."],
      ts_elite_corven: ["Deserters. I'd know the knot anywhere. I tied it. — I sleep well.", "Let Corven claim the bounty · +45 gold, Corruption +1, train Corven", { gold: 45, corrupt: 1, up: true }, "He cuts their badges off and bags them. The garrison pays per badge. He sleeps well. He says."],
      isel_ash: ["I know their names. Every hanged name is in my song. Wait.", "Let Isel sing their names · Corruption −1, train Isel, +1 tale", { cleanse: 1, up: true, tale: 1 }, "Three names, sung slow. Nobody else is on the road, but somebody somewhere weeps. You hear it."],
      ts_elite_varric: ["Rimefang stands under the cart and stares the crows down. They leave. — Nara says he's fed.", "Let Rimefang drive the crows off · +30 gold, heal 6", { gold: 30, heal: 6 }, "The crows go. The purses stay, now unguarded. Rimefang eats what he wants of the cart. Don't ask."],
    },
    surgeon: {
      "3.1": ["Steady hands, terrible breath. I trained with worse. Let me borrow his saws.", "Abram borrows the cart · heal to full, free", { full: true }, "He mends you, the company and the surgeon's mule. The surgeon takes notes."],
      "1.0": ["He buys blood? I sell prayer. Same thing, if you sing it right.", "Vessa sells him consecrated blood · lose 5 health, +55 gold", { hurt: 5, gold: 55 }, "Three bowls, blessed. He pays double. Swears it glows. It might."],
      ts_elite_othren: ["Amateur. Look at those stitches. Hold still, I'll show him how.", "Let Othren operate · remove a card, +2 max health, train Othren", { cut: true, max: 2, up: true }, "Gentle hands. Terrible work. Something comes out of you that you won't miss. Probably."],
      ts_elite_rhett: ["Thread! Real gut thread! Do you know what I've been sewing myself with?", "Let Rhett buy thread · 10 gold: train Rhett, heal 8", { pay: 10, up: true, heal: 8 }, "He re-stitches his left arm at the roadside, humming. The surgeon watches with real interest."],
    },
    rivals: {
      "3.0": ["Their dogs are thin and scared. Give me one night with them.", "Tova takes their beasts in hand · choose a rare card, heal 6", { rare: true, heal: 6 }, "By morning their hounds follow her. One of them stays with you."],
      "0.0": ["A Murrow banner flew next to theirs once. Ask their captain if he remembers.", "Edric shares their fire · heal 10, +1 tale", { heal: 10, tale: 1 }, "Their captain remembers. Old debts, old wars. He pays one of them in stew and one in a story."],
      nara_fen: ["They've a wolf chained by the cook fire. She's mine now. Watch.", "Let Nara free the wolf · train Nara, choose a card", { up: true, card: true }, "She walks over and shares her meat with the wolf. Nobody stops her. Nobody would dare."],
      ts_tigress: ["Their beast-captain bowed to me once. Before. Let's see if he still does.", "Tigress walks into their camp · a trinket, +20 gold", { trinket: true, gold: 20 }, "He bows. Lower than before. They leave a gift by your fire before dawn."],
      ts_anders: ["I know that captain. He was at the river gate. He'll pay to keep it quiet.", "Let Anders talk to him · +45 gold, Corruption +1", { gold: 45, corrupt: 1 }, "Anders comes back with a purse and a face you don't like. \"Forget it. I'll carry it.\""],
    },
    fortune: {
      "3.2": ["She hears the water too. Ask her what it said about me.", "Sef asks the old woman · the fog lifts, a trinket", { fog: true, trinket: true }, "They talk in drips and gurgles for an hour. She gives him a stone from the river with a hole in it."],
      "1.1": ["Ask her when I die. Go on. I need to know if it means anything.", "Holloway asks his death · +2 max health, choose a rare card", { max: 2, rare: true }, "She tells him. He laughs, which surprises everyone. He walks lighter the rest of the act."],
      ts_elite_penitent: ["She'll know which of my three names is mine. Won't she?", "Let the Penitent ask his name · train the Penitent, Corruption −1", { up: true, cleanse: 1 }, "She tells him. He doesn't tell you. But he stands straighter, and stops flinching at the book."],
      veska_thorn: ["She's got a bell too. Silent. Ask her who rings them.", "Let Veska ask about the bells · the fog lifts, +1 tale, train Veska", { fog: true, tale: 1, up: true }, "The old woman goes white. Then she lays out the road ahead and won't say another word."],
      ts_anders: ["Don't let her read me. Please. Read anyone else.", "Shield Anders from her · +1 tale, Corruption −1", { tale: 1, cleanse: 1 }, "She looks at him a long time anyway. Then at you. \"He carried it for you,\" she says. Nothing else."],
    },
    sergeant: {
      "0.2": ["A drum and a list. That was me once. Give me the list. I'll pick.", "Kael picks a veteran · choose a recruit, +15 gold", { card: true, gold: 15 }, "He reads the list like scripture. Picks one name. Better than the ones he didn't. The sergeant pays him for the favour."],
      "3.1": ["Any of them hurt? I'll take the hurt ones. Nobody else will.", "Abram takes the wounded · choose a card, heal 10", { card: true, heal: 10 }, "Three wounded veterans. He patches all of them. One of them signs on out of plain gratitude."],
      ts_elite_mirelle: ["His drum's got our colours on it. Under the paint. That was my company.", "Let Mirelle claim the drum · train Mirelle, +25 gold", { up: true, gold: 25 }, "The sergeant gives it up without a word. He knew the banner. He thought she was dead."],
      torren_grey: ["The last man on his list. Same as me. I'll buy him a drink. Just one.", "Let Torren drink with him · train Torren, heal 8", { up: true, heal: 8 }, "Two grey men, backs to the wall, not talking. The best evening either of them has had in years."],
      ts_elite_rusk: ["He's got my name on there. Crossed out. I want to see it.", "Let Rusk read the list · +30 gold, train Rusk", { gold: 30, up: true }, "He can't read it. You read it to him. Back pay owed: thirty gold. The sergeant pays it, ashamed."],
    },
  };

  /* elites aren't trained on the road: their paths are earned through rites. Their voice reveals how
     one of their paths is earned instead (the rites are hidden until someone tells you). */
  for (const set of Object.values(V))
    for (const [k, e] of Object.entries(set)) {
      if (k.includes(".") || !e[2].up) continue;
      delete e[2].up;
      e[2].rite = true;
      e[1] = e[1].replace(/(,|·|:)\s*train (the )?([^,]+?)(?=,|$)/, (m, sep, the, who) => `${sep} learn how ${the ? "the " : ""}${who} earns a path`);
    }
  const E = () => window.tsEliteV2 || {};
  const riteKnown = (b, p) => !!story().riteKnown?.[b + ":" + p] || (M.seen || []).includes("trained:" + b + ":" + p);
  window.tsRiteKnown = riteKnown;
  function revealRite(b) {
    const e = E()[b];
    if (!e) return null;
    const hidden = Object.keys(e.paths || {}).filter((p) => !riteKnown(b, p));
    if (!hidden.length) return null;
    const p = hidden[Math.floor(Math.random() * hidden.length)];
    setStory((s) => { s.riteKnown = { ...(s.riteKnown || {}), [b + ":" + p]: true }; });
    return p;
  }
  /* and the road bends towards it, where it can */
  const RITE_BOSS = { ts_elite_corven: { breaker: "castellan" }, ts_elite_kestrel: { tunnel: "pitchmaster" }, ts_elite_sistervale: { unsung: "abbot" }, ts_elite_dorran: { unmoving: "warden" }, ts_elite_pale: { absolver: "saint" } };
  const RITE_GOLD = { "ts_elite_ysolda:hoard": 1, "ts_elite_ysolda:factor": 1, "torren_grey:sold": 1, "ts_elite_tamsin:ledger": 1, "ts_elite_tamsin:general": 1, "ts_elite_rusk:paid": 1, "ts_elite_bram:bitter": 1, "garran_vale:paid": 1 };
  function nudge(b, p) {
    const st = R.tsR?.[b];
    const boss = RITE_BOSS[b]?.[p];
    if (boss && st && st.forceBoss?.id !== boss) {
      for (let a = R.act; a <= 2; a++) {
        if (!TS_BOSSES.forAct(a).some((d) => d.id === boss)) continue;
        if (window.tsBossClaim?.(b, boss, a)) continue; // someone who joined earlier already chose this act's boss
        const bn = R.route[R.route.length - 1]?.[0];
        if (a === R.act && bn && !bn.done) { bn.tsBossId = boss; st.forceBoss = { id: boss, act: a, set: true }; return "The road bends: " + (TS_BOSSES.name?.(boss) || "that boss") + " waits at the end of this act."; }
        if (a > R.act) { st.forceBoss = { id: boss, act: a }; return "The road bends: " + (TS_BOSSES.name?.(boss) || "that boss") + " will wait at the end of Act " + (a + 1) + "."; }
      }
    }
    if (st?.wantStop && st.wantStop.placed === "none") { st.wantStop = { kind: st.wantStop.kind, act: R.act + 1 }; return "The road bends: the place you need is marked on the next act's map."; }
    if (st && Number.isInteger(st.wantLair) && st.wantLair < R.act && !st.lairPlaced) { st.wantLair = R.act + 1; return "The road bends: the lair is marked on the next act's map."; }
    if (RITE_GOLD[b + ":" + p]) { R.tsRiteGold = (R.tsRiteGold || 0) + 4; return "The road bends: your next four wins pay 15 gold more."; }
    return "";
  }
  TS_EVENTS.on("battle:won", () => {
    if (!R || !(R.tsRiteGold > 0)) return;
    R.tsRiteGold--;
    R.gold += 15;
    try { addLog("THE ROAD PAYS: +15 GOLD"); } catch (e) {}
  });

  const capKey = () => (R ? R.company + "." + R.captain : "");
  const capName = (key) => { const [co, k] = key.split(".").map(Number); return window.tsCaptainName?.(co, k) || CO[co]?.caps?.[k]?.[0] || "Your captain"; };
  const capImg = (key) => { const [co, k] = key.split(".").map(Number); try { return /src="([^"]+)"/.exec(captainPortrait(co, k) || "")?.[1] || ""; } catch (e) { return ""; } };
  const inDeck = (id) => R.deck.some((d) => baseCardId(d) === id);
  const nameOf = (id) => String(C[id]?.name || id).split(",")[0];

  function voicesFor(kind) {
    const a = A(), set = V[kind];
    if (!set || !a) return [];
    if (a.tsVoices) return a.tsVoices.filter((k) => set[k]);
    const heard = story().stopVoices || {};
    const fresh = (k) => (heard[kind + ":" + k] ? 1 : 0);
    const cap = set[capKey()] ? [capKey()] : [];
    const els = shuffleA(Object.keys(set).filter((k) => !k.includes(".") && inDeck(k))).sort((x, y) => fresh(x) - fresh(y));
    const pick = [...cap, ...els].slice(0, 2);
    a.tsVoices = pick;
    return pick;
  }
  function trainOne(base) {
    const i = R.deck.findIndex((d) => (base ? baseCardId(d) === base : true) && !String(d).startsWith("trained:") && (!base ? canTrainCard(d) && hasUpgradePaths(baseCardId(d)) && !E()[baseCardId(d)] && !C[baseCardId(d)]?.named : true));
    if (i < 0) return null;
    const b = baseCardId(R.deck[i]);
    const paths = Object.keys(cardUpgradePaths[b] || {});
    const k = registerTrainedCard(b, paths.length ? paths[Math.floor(Math.random() * paths.length)] : undefined);
    if (!k) return null;
    R.deck[i] = k;
    return k;
  }
  function done(text) {
    const a = A();
    a.dstopDone = text;
    setStory((s) => { s.stopsSeen = { ...(s.stopsSeen || {}), [a.dstop]: (s.stopsSeen?.[a.dstop] || 0) + 1 }; });
    save();
    showStop();
    window.tsCheckAchievements?.();
  }
  window.tsVoice = function (kind, who) {
    const a = A();
    if (!a || a.dstop !== kind || a.dstopDone || !(a.tsVoices || []).includes(who)) return;
    const [, , fx, after] = V[kind][who];
    if (fx.pay && R.gold < fx.pay) return toast("Not enough gold.");
    if (a.tsVoiceTaken) return;
    a.tsVoiceTaken = true; // one voice per stop, even if a picker is closed halfway
    const notes = [];
    if (fx.pay) { R.gold -= fx.pay; notes.push("−" + fx.pay + " gold"); }
    if (fx.gold) { R.gold += fx.gold; notes.push("+" + fx.gold + " gold"); }
    if (fx.hurt) { R.hp = Math.max(1, R.hp - fx.hurt); notes.push("−" + fx.hurt + " health"); }
    if (fx.max) { R.max += fx.max; R.hp += fx.max; notes.push("+" + fx.max + " max health"); }
    if (fx.heal) { R.hp = Math.min(R.max, R.hp + fx.heal); notes.push("+" + fx.heal + " health"); }
    if (fx.full) { R.hp = R.max; notes.push("full health"); }
    if (fx.cleanse) { window.tsCleanse?.(fx.cleanse, "On the road with " + (who.includes(".") ? capName(who) : nameOf(who))); notes.push("Corruption −" + fx.cleanse); }
    if (fx.corrupt) { window.tsCorrupt?.(fx.corrupt); notes.push("Corruption +" + fx.corrupt); }
    if (fx.fog) { R.route.flat().forEach((n) => (n.fog = false)); const boss = R.route[R.route.length - 1]?.[0]; if (boss && !boss.tsBossId) boss.tsBossId = TS_BOSSES.pick(R.act); notes.push("the fog lifts"); }
    if (fx.tale) { setStory((s) => { const t = s.tales || { have: 0, total: 0 }; s.tales = { ...t, have: (t.have || 0) + fx.tale, total: (t.total || 0) + fx.tale }; }); notes.push("+1 tale"); }
    // an elite's own training: you choose the path, like at the inn
    const choosePath = false;
    if (fx.rite) {
      const p = revealRite(who);
      if (p) { notes.push(`learned: ${E()[who].paths[p]} — ${E()[who].rite[p]}`); const n = nudge(who, p); if (n) notes.push(n); }
      else { R.gold += 20; notes.push("nothing left to learn, +20 gold"); }
    }
    if (fx.up) {
      for (let n = 0; n < (fx.up === true ? 1 : fx.up); n++) {
        const k = trainOne(null); // only captains train, and never an elite: elites earn their paths through rites
        if (k) notes.push(C[k].name + " trained");
      }
    }
    setStory((s) => { s.stopVoices = { ...(s.stopVoices || {}), [kind + ":" + who]: (s.stopVoices?.[kind + ":" + who] || 0) + 1 }; });
    R.journal?.push(`At ${String(window.tsDStopInfo?.[kind]?.[1] || window.tsNewStops?.[kind]?.title || kind).toLowerCase()}, ${who.includes(".") ? capName(who) : nameOf(who)} had a say.`);
    const end = (extra) => done(after + (extra ? " " + extra : "") + (notes.length ? " (" + notes.join(", ") + ")" : ""));
    save();
    const rest = () => {
      if (fx.rare || fx.card) {
        const ids = cardChoices(!!fx.rare);
        if (!ids.length) { R.gold += 20; notes.push("+20 gold"); return end(); }
        window.__tsRoadPick = (id) => { R.deck.push(id); window.discover?.(baseCardId(id)); end(C[id].name + " joins the company."); };
        return modal(`<h2>${esc(fx.rare ? "Choose a rare card" : "Choose a recruit")}</h2><div class="grid">${ids.map((id) => `<button type="button" class="unit-button" onclick="tsRoadPick('${id}')">${card(id)}</button>`).join("")}</div>`, true);
      }
      if (fx.cut && R.deck.length > 8) {
        window.__tsRoadRemove = (i) => { const id = R.deck.splice(i, 1)[0]; end(C[id].name + " is left behind."); };
        return modal(`<h2>Remove a card</h2><div class="grid">${R.deck.map((id, i) => `<button type="button" class="unit-button" onclick="tsRoadRemove(${i})">${card(id)}</button>`).join("")}</div>`, true);
      }
      if (fx.trinket) {
        const ids = trinketChoices(3);
        if (ids.length) {
          window.__tsVoiceTrinket = (id) => { if (!R.trinkets.includes(id)) R.trinkets.push(id); if (!M.seenTrinkets.includes(id)) M.seenTrinkets.push(id); end(); };
          return modal(`<h2>Choose a trinket</h2><div class="grid">${ids.map((id) => `<button type="button" class="unit-button" onclick="tsVoiceTrinket('${id}')">${trinketCard(id)}</button>`).join("")}</div>`, true);
        }
        R.gold += 25; notes.push("+25 gold");
      }
      end();
    };
    if (choosePath) {
      window.__tsVoicePath = (path) => {
        const k = registerTrainedCard(who, path);
        const i = R.deck.findIndex((d) => baseCardId(d) === who && !String(d).startsWith("trained:"));
        if (k && i >= 0) { R.deck[i] = k; notes.push(C[k].name + " trained"); }
        save();
        rest();
      };
      const paths = Object.keys(cardUpgradePaths[who]);
      return modal(`<h2>Train ${esc(nameOf(who))}</h2><p>Choose the path.</p><div class="grid">${paths.map((pp) => { const k = registerTrainedCard(who, pp); return k ? `<button type="button" class="unit-button" onclick="tsVoicePath('${pp}')">${card(k)}</button>` : ""; }).join("")}</div>`, true);
    }
    rest();
  };
  window.tsVoicePath = (pp) => { const f = window.__tsVoicePath; window.__tsVoicePath = null; closeModal(); if (f) f(pp); };
  window.tsVoiceTrinket = (id) => { const f = window.__tsVoiceTrinket; window.__tsVoiceTrinket = null; closeModal(); if (f) f(id); };

  function inject() {
    const a = A();
    if (!a || a.type !== "event" || !a.dstop || !V[a.dstop] || a.dstopDone || a.tsVoiceTaken || a.tsRite || a.monster) return;
    const box = document.querySelector("#app .journey-stop .actions");
    if (!box || box.querySelector(".tsv-voices")) return;
    const who = voicesFor(a.dstop);
    if (!who.length) return;
    const html = who.map((k) => {
      const [line, label, fx] = V[a.dstop][k];
      const cap = k.includes(".");
      const img = cap ? capImg(k) : CARD_ART[k] || "";
      const name = cap ? capName(k) : nameOf(k);
      const off = fx.pay && R.gold < fx.pay;
      return `<div class="tsv-voice ${cap ? "tsv-cap" : ""}">${img ? `<img src="${esc(img)}" alt="">` : ""}<div><small>${cap ? "YOUR CAPTAIN" : "IN YOUR COMPANY"} · ${esc(name)}</small><q>${esc(line)}</q><button onclick="tsVoice('${a.dstop}','${k}')" ${off ? "disabled" : ""}>${esc(label)}</button></div></div>`;
    }).join("");
    box.insertAdjacentHTML("afterbegin", `<div class="tsv-voices">${html}</div>`);
  }
  const prior = showStop;
  window.showStop = showStop = function () {
    const r = prior.apply(this, arguments);
    try { inject(); } catch (e) { console.warn("ts-stop-voices", e); }
    return r;
  };
  window.tsStopVoices = V;

  /* unknown rites stay hidden: the codex and the map's ELITE RITES panel */
  const HIDDEN = "Unknown. Someone on the road may know how this path is earned.";
  const priorPaths = window.openCardUpgradePaths;
  if (typeof priorPaths === "function") {
    window.openCardUpgradePaths = openCardUpgradePaths = function (id) {
      const r = priorPaths.apply(this, arguments);
      const e = E()[id];
      if (e) {
        const ps = Object.keys(e.paths || {});
        document.querySelectorAll("#modal .ts-codex-upgrade-paths > div > p").forEach((el, i) => {
          if (ps[i] && !riteKnown(id, ps[i])) { el.textContent = HIDDEN; el.classList.add("tsv-hidden-rite"); }
        });
      }
      return r;
    };
  }
  function hidePanel() {
    document.querySelectorAll(".tsr-panel .tsr-elite").forEach((box) => {
      const name = box.querySelector("b")?.textContent;
      const b = Object.keys(E()).find((k) => C[k]?.name === name);
      if (!b) return;
      const ps = Object.keys(E()[b].paths || {});
      box.querySelectorAll("p").forEach((p, i) => {
        const em = p.querySelector("em");
        if (em && ps[i] && !riteKnown(b, ps[i])) { em.textContent = "unknown"; p.classList.add("tsv-hidden-rite"); }
      });
    });
  }
  const priorMap = window.map;
  if (typeof priorMap === "function") window.map = map = function () { const r = priorMap.apply(this, arguments); try { hidePanel(); } catch (e) {} return r; };

  /* achievements */
  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) {
    const heard = () => Object.keys(story().stopVoices || {}).length;
    const total = Object.values(V).reduce((n, s) => n + Object.keys(s).length, 0);
    ACH.push(
      ["voice_first", "Story", "They Know This Place", "Let someone in your company take the lead at a road stop.", () => heard() >= 1, "⚑", () => [Math.min(1, heard()), 1]],
      ["voice_twenty", "Story", "Everyone Has a Road", "Hear twenty different voices at road stops.", () => heard() >= 20, "⚑", () => [Math.min(20, heard()), 20]],
      ["voice_all", "Story", "Every Stop, Every Voice", "Hear every voice at every road stop (" + total + ").", () => heard() >= total, "⚑", () => [Math.min(total, heard()), total]],
    );
  }
})();
/* ── end ts-stop-voices ── */
