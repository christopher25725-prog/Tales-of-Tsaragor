/* Tales of Tsaragor — js/game/16-story.js
   The Horned Boar, the story on the road, Draghul, Helion, Skrall and Brakkus, the inn's art.
   Part 16 of 23. The parts load in order (see index.html); later parts wrap earlier ones,
   so keep the order. Formerly lines 21948–22735 of js/game.js. */
/* ── ts-horned-boar: the hub between runs (story v1) ──
   Every new contract starts at the Horned Boar in Faraday and every run
   ends there. The keeper (the narrator) sells you the story of your last
   company; Reiner laughs; Stravos complains; Factor Wren offers the
   contract; elites you have recruited before drink at the tables. Story
   chapters unlock from lifetime records and are revealed in short scenes
   the first time you walk in after unlocking them. */
(function () {
  const load = () => TS_STORE.get("story");
  let ST = load();
  // ST is the Boar's working copy. Saving merges only the Boar's own fields (seen, visits,
  // talked) into the current save, so progress written meanwhile by the elite stories,
  // chapters or flags is never overwritten.
  const store = () =>
    TS_STORE.update("story", (s) => {
      s.seen = Object.assign(s.seen || {}, ST.seen);
      s.visits = Math.max(s.visits || 0, ST.visits || 0);
      for (const [k, n] of Object.entries(ST.talked || {})) s.talked[k] = Math.max(s.talked[k] || 0, n);
    });
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];

  /* ── captain names (story bible) ── */
  const CAPTAIN_NAMES = TS_DATA.captains.map((co) => co.map((c) => c.name));
  window.tsCaptainName = (co, cap) => CAPTAIN_NAMES[co]?.[cap] || CO[co]?.caps?.[cap]?.[0] || "a captain";

  /* ── what the company knows: chapters from lifetime records ── */
  const rec = () => (window.tsRecords ? window.tsRecords() : {});
  const hist = () => (M.history || []).filter((h) => h && typeof h.company === "number");
  const winsCount = () => hist().filter((h) => h.win).length;
  const lossesCount = () => hist().filter((h) => !h.win).length;
  const seen7 = () => !!ST?.seen?.[7];
  const beat = (ids) => ids.some((id) => (rec().bosses || {})[id]);
  // What the true ending needs (story bible): chapter 7 told, Isel and Sereth reconciled
  // (the hymn), Veska's Bell path (where the bells are), and Sef (who hears the order).
  // Chapter 8 opens on the first three; the final choice also needs Sef.
  const ever = (eid, path) => !!window.tsElitePathEver?.(eid, path);
  const bells = () => {
    const told7 = !!load()?.seen?.[7];
    const hymn = ever("isel", "reconciled") || ever("sereth", "reconciled");
    const bell = ever("veska", "bell");
    const sef = !!window.tsCaptainThreadDone?.(3, 2) || hist().some((h) => h.company === 3 && h.captain === 2);
    return { told7, hymn, bell, sef, ready: told7 && hymn && bell };
  };
  window.tsBells = bells;
  const CHAPTERS = [
    { n: 1, title: "The Road", test: () => true,
      text: "Silas Wren, caravan factor, pays good silver to reopen the road to Riverside. Nobody will take it. Stravos of Riverside has told every tavern in Faraday about a man with axes for hands. Twice. With wine." },
    { n: 2, title: "The Count", test: () => beat(["castellan", "matriarch", "abbess"]) || (rec().bestAct || 0) >= 2,
      text: "The toll fort's books don't count coin. They count people. So many from this caravan, so many from that. A small mark beside every name. An ear. And Wren's seal at the bottom of every page." },
    { n: 3, title: "The Escort", test: () => (rec().bestAct || 0) >= 2 || hist().some((h) => h.act >= 2),
      text: "Wren's missing escort didn't carry goods. It carried people. Debtors, orphans, deserters, wax in their ears. The sealed account book went with them. Past the trade road, towards an abbey nobody remembers. Or nobody wants to." },
    { n: 4, title: "Paid to Enter", test: () => beat(["collector", "marshal", "pitchmaster"]) || (rec().bestAct || 0) >= 3,
      text: "The Oath Collector buys a deserter's debts, then sells the deserter. His ledger matches the account book. Names. Prices. One destination. The Abbey." },
    { n: 5, title: "The Bells Came Down", test: () => (rec().bestAct || 0) >= 3 || hist().some((h) => h.act >= 3),
      text: "The abbey has no bells. Its monks have no tongues. The prayer cut into its walls isn't to any saint. It's to Ca'lestra, the exiled goddess of silence. Mother Wax keeps a candle for every voice she's taken. She has a lot of candles." },
    { n: 6, title: "The Missing Pages", test: () => winsCount() >= 1,
      text: "The missing pages name the sellers. Faraday's council, every one of them. Faraday stays clean of the plague because it pays the goddess in other people. Every company that walks out of the Horned Boar is part of the price." },
    { n: 7, title: "Your Own Name", test: () => winsCount() >= 2 || lossesCount() >= 10,
      text: "Read them closely and the pages list mercenary companies. Every company you led and lost is there. The contract was never about the road. Faraday hires the companies. The road wears them down. The abbey collects what's left. And the companies are chosen at the Horned Boar." },
    { n: 8, title: "Ring the Bells", test: () => bells().ready,
      text: "Veska Thorn found the abbey's bells, buried under the old ringing-house. Isel knows the hymn that names the dead. Sereth sings it with her. Ring the bells and every voice Ca'lestra took cries out at once. Her silence breaks. So does the bargain that keeps Faraday clean. The plague fears one thing more than silence. A bell that never stops. Somebody will have to keep ringing." },
  ];
  // Chapter 9 (2026-12-12, reworked 2026-12-17): time loops, and the Keeper is the one looping it.
  // Reiner is only the drunk at the bar.
  CHAPTERS.push({ n: 9, title: "The Voice Behind the Bar", test: () => !!load()?.found?.bells,
    text: "Before the abbey turned to Ca'lestra, it rang for Orsound of the Tolling. When the bells came down, his voice went into the ground with them. Then Helion sold his camp to the goddess. Three hundred voices in one night. The ground cracked, and a sliver of Orsound slipped out. It walked into Faraday, took the keys of an empty inn and never gave anyone its name. It had just enough power for one thing. Turning the night back to the one you stumbled in. Again. And again. His book is every company he sent down the road to ring the bells for him. Yours was the one that did." });
  const unlocked = () => CHAPTERS.filter((c) => c.test());
  window.tsStoryChapter = () => unlocked().length;
  // has a particular chapter been unlocked (and, with told, also told at the Boar)?
  window.tsChapterUnlocked = (n, told) => !!CHAPTERS.find((c) => c.n === n)?.test() && (!told || !!load().seen?.[n]);
  // the companies you led and lost, newest first: { captain, company, act, name, companyName }
  window.tsFallenCompanies = () =>
    hist().filter((h) => !h.win).map((h) => ({ ...h, name: window.tsCaptainName(h.company, h.captain), companyName: CO[h.company]?.name || "a company" }));

  /* ── people ── */
  const PEOPLE = {
    keeper: { name: "The Keeper", sub: "of the Horned Boar", mark: "⚱", tone: "#6b4a2a" },
    reiner: { name: "Reiner", sub: "at the bar, as always", mark: "⛁", tone: "#5a3d36" },
    stravos: { name: "Stravos of Riverside", sub: "carpet and tapestry merchant", mark: "❦", tone: "#4c3a5e" },
    wren: { name: "Factor Silas Wren", sub: "your employer", mark: "✒", tone: "#2f4a44" },
  };
  const EXTRA = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  function portrait(who) {
    if (EXTRA[who]) return EXTRA[who].img ? (EXTRA[who].zoom ? `<span class="tsb-face tsb-zoom" style="background-image:url('${EXTRA[who].img}')"></span>` : `<img class="tsb-face" src="${EXTRA[who].img}" alt="">`) : `<span class="tsb-face tsb-mono" style="--tone:${EXTRA[who].tone || "#3a2a2a"}">${EXTRA[who].mark || "✦"}</span>`;
    if (who && who.startsWith("elite:")) {
      const e = (window.tsEliteRoster || []).find((x) => x.id === who.slice(6));
      const src = e && (CARD_ART[e.card] || PORTRAIT_ART?.[e.portrait]);
      if (src) return `<img class="tsb-face" src="${src}" alt="">`;
    }
    const cc = R ? [R.company, R.captain] : (M.history || []).filter((h) => h && typeof h.company === "number").map((h) => [h.company, h.captain])[0];
    if (who === "captain" && cc) return `<span class="tsb-face tsb-capface">${captainPortrait(cc[0], cc[1])}</span>`;
    const p = PEOPLE[who] || { mark: "?", tone: "#333" };
    return `<span class="tsb-face tsb-mono" style="--tone:${p.tone}">${p.mark}</span>`;
  }
  const nameOf = (who) => {
    if (EXTRA[who]) return EXTRA[who].name;
    if (who === "captain") {
      const cc = R ? [R.company, R.captain] : (M.history || []).filter((h) => h && typeof h.company === "number").map((h) => [h.company, h.captain])[0];
      return cc ? window.tsCaptainName(cc[0], cc[1]) : "Your captain";
    }
    if (who.startsWith("elite:")) return (window.tsEliteRoster || []).find((x) => x.id === who.slice(6))?.name?.split(",")[0] || "An old hand";
    return PEOPLE[who]?.name || who;
  };

  /* ── the keeper's story of your last company ── */
  function lastStory() {
    const h = hist()[0];
    if (!h) return null;
    const name = window.tsCaptainName(h.company, h.captain);
    // "led the Forsaken", "the Beastmasters"; Comp starts a sentence
    const raw = CO[h.company]?.name || "a company";
    const comp = raw.startsWith("The ") ? "the " + raw.slice(4) : raw === "Beastmasters" ? "the Beastmasters" : raw;
    const Comp = comp[0].toUpperCase() + comp.slice(1);
    const r = h.rec || {};
    if (h.win && h.ending === "bells")
      return `${name} took ${comp} up to the abbey and never came down. On a still night you can hear them from the north window, if you know what you're listening for. Bells. They're still ringing.`;
    if (h.win && h.ending === "helion")
      return `${name} walked out of the abbey beside Helion, and ${comp} walked behind them, singing. Iron songs. The caravans pay a new toll on the Riverside road now. I don't sell that story twice.`;
    const tale = h.win && window.tsEndingTales?.[h.ending];
    if (tale) return tale(name, comp);
    if (h.win && h.ending === "sell")
      return `${name} brought ${comp} home richer. They drank here for a week and never once said what was in those pages. Wren paid for every round.`;
    if (h.win)
      return `${name} carried the pages into the council hall with ${comp} at their back. The council thanked them warmly, and hired the next company the same afternoon.`;
    // told the way the keeper would tell it: places and enemies, no acts, turns or card counts
    const w = r.where;
    const place = ["the Riverside road", "the Ashen March", "the road to the abbey"][(w?.act || h.act || 1) - 1] || "the road";
    if (w?.abandoned)
      return rnd([
        `${name} gave up the contract somewhere on ${place} and sent ${comp} home. No shame in it. Well. Some shame. Bad for business either way.`,
        `${name} turned ${comp} around on ${place}. Came back through that door without a word. Drank alone. I didn't charge for the ale. Don't tell anyone.`,
      ]);
    // "the False Tollhouse", "the Roadside Cutpurses"; named people stay as they are
    const en = w?.enemy || "";
    const foe = !en ? null : /^The /.test(en) ? "the " + en.slice(4) : /s$/.test(en) && !/,| the | of /.test(en) ? "the " + en : en;
    if (!foe)
      return `${name} took ${comp} out on ${place} and didn't come back. I wrote the name in my book. Somebody else wrote it in theirs.`;
    return rnd([
      `${name} led ${comp} out along ${place}. They met ${foe} there, and that was the end of it. I wrote the name in my book. Somebody else wrote it in theirs.`,
      `${Comp} made it as far as ${place} under ${name}. Then they ran into ${foe}. They fought well, people say. People always say that.`,
      `You want to hear about ${name}? Took ${comp} out on ${place} and met ${foe}. Not many walk away from that. They didn't either.`,
      `${name}'s last night under my roof, they were laughing about ${foe}. Said it'd be easy money. ${Comp} lie buried somewhere on ${place} now.`,
    ]);
  }

  // After chapter 7 the keeper points at whatever the bells still need, one thing at a time.
  function bellsHint() {
    const b = bells();
    if (!b.bell) return "If anybody knows where the abbey's bells went, it's Veska Thorn. Years she's been hunting the thing that swallowed the great one. Help her catch it.";
    if (!b.hymn) return "Isel sings the names of the dead. Sereth burned the choir that sang them. If those two ever share a fire, shut up and listen to what they sing.";
    if (!b.sef) return "There's a girl with antlers riding with the Beastmasters. Hears voices in running water. Sef. Let her finish listening.";
    return "You've got everything you need, captain. You just haven't heard it all at once. Come back after your next contract. I'll keep your stool warm.";
  }

  /* ── what each person says, by how far the story has come ── */
  function lines(who) {
    const ch = unlocked().length, runs = hist().length, h = hist()[0];
    const L = {
      keeper: [
        ...(runs === 0 ? [["keeper", "What can I do for you, weary traveller? Can't say I've seen you in my establishment before."], ["keeper", "A room, an ale, or some talk. Ale's two bronze. Talk's five silver. The room you don't want to see."]] : []),
        ...(runs > 0 && lastStory() ? [["keeper", lastStory()], ["keeper", rnd(["That's five silver. I'll put it on your tab. Everyone's on a tab here.", "I tell it better when I'm paid. Most of it's even true.", "Drink. The road will still be there tomorrow. So will Wren. Wren's always there."])]] : []),
        ...(ch >= 2 ? [["keeper", rnd(["Tollbooks that count heads. I've heard worse stories. Not many.", "You've seen the marks in those books. Small ones, like a coin bitten in half. Or an ear."])]] : []),
        ...(ch >= 5 ? [["keeper", "Say her name quietly in here. Ca'lestra. Some of my regulars don't come back after they hear it said out loud. Bad for business."]] : []),
        ...(ch >= 6 ? [["keeper", "You read the pages, then. Now you know why the Boar has so many empty chairs. And who fills them."]] : []),
        ...(seen7() ? [["keeper", rnd(["Thirty silver a company. Never said it was a good price.", "Still drinking here. Can't tell if that's forgiveness or habit. It's usually habit.", "I picked your company because you'd come back. I was right. I'm usually right. Worst thing about me."])]] : []),
        ...(seen7() && !ST?.seen?.[8] ? [["keeper", bellsHint()]] : []),
        ...(runs >= 1 && !load()?.found?.bells ? [["keeper", rnd(["Same stool. Same mud on your boots. I don't forget a face. I've tried.", "Back already? You only just left. Sit. I've kept it warm.", "Funny thing about this inn. Everyone who walks out that door comes back through it. Eventually. Usually tonight."])]] : []),
        ...(winsCount() >= 1 && !load()?.found?.bells ? [["keeper", "You won. Good. Now do it again. …Don't look at me like that. Drink your ale."]] : []),
        ...(ch >= 5 && !load()?.found?.bells ? [["keeper", "There used to be bells up at that abbey. On a still night you could hear them from this bar. …Before my time, of course. Everything's before my time."]] : []),
        ...(seen7() ? [["keeper", "My book doesn't start the day I opened this inn. I never said it did. You assumed. Everyone does."]] : []),
        ...(ST?.seen?.[8] && !load()?.found?.bells ? [["keeper", "Ring them. I'd tell you more, but my throat won't let me. It never has. That's why I tell other people's stories."]] : []),
        ...(load().found?.bells ? [["keeper", "Best story I ever sold. Shame none of them will hear me tell it."], ["keeper", "North window. Still night. Listen. There. That's them."]] : []),
        ...(ST?.seen?.[9] ? [["keeper", rnd(["Hear that? North window. That's me. Strange, listening to yourself from across town.", "Orsound. Say it once, so I know someone has. Then go back to calling me Keeper. I've grown fond of it.", "Two bronze for the ale. The voice is free now. Don't tell Wren."])]] : []),
      ],
      reiner: [
        ["reiner", rnd(runs === 0
          ? ["You wanna get killed, boy? Jump down the next well you find. No need to walk all that way to get sent to the great beyond.", "Another one for the Riverside road! Somebody pass a hat round for the widows."]
          : [`That's ${runs} compan${runs === 1 ? "y" : "ies"} I've watched walk out that door. ${runs === 1 ? "It" : "Not one of them"} came back the same.`, "Back again? The well's still there, you know. Cheaper. Quicker.", "I'd buy you a drink, but I stopped getting attached. Also, no coin."])],
        ...(runs >= 1 ? [["reiner", rnd(["Back again? You owe me a drink. Or I owe you one. One of us owes somebody. *burp*", "I had a dream you died on the Riverside road. Then I had another one. Then I stopped eating the keeper's stew.", "Don't sit there, boy. That's where the last captain sat. And the one before. Bad stool. Cursed stool."])]] : []),
        ...(winsCount() >= 1 ? [["reiner", "You won? *slaps the table* Drinks on the captain! …What do you mean, no coin? You just won!"]] : []),
        ...(ch >= 3 ? [["reiner", "Wax in their ears, they say. Like cattle that mustn't hear the slaughter."]] : []),
        ...(ch >= 5 ? [["reiner", "An abbey with no bells. What do they even do up there? Pray? *burp* I pray. Every night. For a full cup."]] : []),
        ...(runs >= 5 ? [["reiner", "I keep a list, you know. Everyone in here who owes me a drink. You're on it. Twice. Don't ask how."]] : []),
        ...(seen7() ? [["reiner", rnd(["I knew. Everyone at the bar knew. We drink to forget the part where we knew. Mostly we drink.", "Thirty silver a company? *slaps the table* I'd have sold you for twenty. Cheaper ale, that's my price."])]] : []),
        ...(ST?.seen?.[8] && !load()?.found?.bells ? [["reiner", "Bells! In shifts! Day and night! …Can I volunteer for the night? I'm up anyway."]] : []),
        ...(ST?.seen?.[9] ? [["reiner", rnd(["He's a god. A god! Pours a short measure, though. Gods should pour a full measure. I've said so.", "Fifteen years I've drunk at a god's bar and he never once let me off my tab. *burp* Typical.", "Orsound, Orsound. I'm still calling him Keeper. He still won't give me credit. Nothing's changed."])]] : []),
      ],
      stravos: [
        ["stravos", rnd(["You! Have you found my goods? A carpet. Thorian silk. Worth more than everything you own, and everything your mother owns. If you find it, it is mine. Mine, I say!", "I ride out with every company now. Someone has to sell you bandages at a fair price. Fair to me, at least.", "Do not look at me like that. I am a merchant, not a coward. The two are often confused. Usually by cowards."])],
        ...(ch >= 1 ? [["stravos", "Some old fool, I thought. A hermit lost in the woods. Then his hands were axes. Adam taught himself sums, you know. Wanted to be a merchant like me. Well. That won't happen now, will it?"]] : []),
        ...(ch >= 4 ? [["stravos", "The Collector buys people. People! No dignity in it. No craftsmanship. By Talora, a carpet at least has the decency to be beautiful."]] : []),
        ...(ch >= 6 ? [["stravos", "I found my carpet, you know. In the abbey. Someone had wrapped a body in it. Thorian silk! Around a body! I could not bring myself to sell it. Not for less than forty silver."]] : []),
      ],
      wren: [
        ["wren", rnd(runs === 0
          ? ["You'll be the new company. Silas Wren. I need the road to Riverside open and my escort's account book back. The pay is good, and it's paid on time. That's more than most in Faraday can say."]
          : ["Back at my table. Good. The road still needs opening, and I still pay on time.", "Another contract, captain. Same road. Same terms. My terms don't change. My companies do."])],
        ...(ch >= 2 ? [["wren", "Faraday is a careful town, captain. Careful towns keep counts. …Why are you looking at me like that?"]] : []),
        ...(ch >= 4 ? [["wren", "Debts are owed. Somebody collects them. You'd rather it was me than him, I promise you."]] : []),
        ...(ch >= 6 ? [["wren", "The plague takes someone, captain. Better strangers than Faraday's children. You'd make the same choice. You've made worse ones on my road."]] : []),
        ...(hist().some((x) => x?.win && x.ending === "expose") ? [["wren", "I had the strangest dream, captain. The council hall, full. My name read out loud. My gloves on the floor. Ridiculous. Sit. Wine?"]] : []),
        ...(seen7() ? [["wren", "You look at me like you've read something you shouldn't have, captain. Whatever it was, I'll pay extra for you to forget it. Knowing costs more."]] : []),
      ],
    };
    if (who.startsWith("elite:") && window.tsEliteTalk) {
      const t = window.tsEliteTalk(who.slice(6));
      if (t && t.length) return t;
    }
    if (who.startsWith("elite:")) {
      const id = who.slice(6);
      const SAY = {
        garran: ["Mara's still out there with my ear. I'd like it back. Attached or not."],
        maela: ["I sell to whoever pays. Today that's you. Tomorrow, who knows."],
        rusk: ["Still waiting on my wages, captain. I'm a patient man. My knife isn't."],
        hessa: ["My crows saw the abbey road last night. Quiet up there. Too quiet for birds."],
        bram: ["Deserter's an ugly word. I prefer 'early leaver'."],
        ysolda: ["Rations, rope and receipts. Keep all three and you'll outlive most heroes."],
        corven: ["A road is only as safe as the last man hanged on it."],
        orric: ["I held a gate once while men died outside it. I check every gate twice now."],
        sereth: ["Fire cleans. Ask Isel; she has opinions."],
        mirelle: ["The Marshal still carries my banner. I'll have it back."],
        veska: ["Bells, captain. Somebody buried bells near that abbey. I'm going to find out who, and why."],
        alwen: ["Every relic was somebody's bone once. I keep that in mind when I sell them."],
      };
      return [[who, rnd(SAY[id] || ["Back at the Boar. Better than the alternative.", "Buy me a drink and I'll tell you how I nearly died. Twice.", "The road remembers you, captain. So do I."])]];
    }
    return L[who] || [];
  }

  /* ── chapter reveal scenes (first visit after unlocking) ── */
  const REVEAL = {
    2: [["keeper", "Your company brought back something heavier than coin. A tollbook. From the Riverside fort."], ["stravos", "I read it! I can read, you know. I read contracts for breakfast. It does not count money. It counts heads. Mine would have been worth, what, four silver? Four! I am insulted."], ["keeper", "Every page sealed by the factor. Drink up. Wren will be in soon. He'll smile at you. Don't smile back."]],
    3: [["reiner", "Heard your lot got past the river. Further than most. Further than me, and I've been everywhere."], ["keeper", "They found the escort's tracks. Chains in the wagon beds. Wax in the dead men's ears."], ["wren", "A tragedy. Bandits, I expect. The account book is what matters, captain. Bring it back and we'll say no more about it. We'll say nothing at all, in fact."]],
    4: [["keeper", "The Oath Collector kept a ledger. Your company brought me a page of it. I've read worse. Not much worse."], ["keeper", "Debts bought, debtors sold, and one place at the bottom of every line: the Abbey."], ["stravos", "There is no dignity in it! A man should be robbed for his carpets, not for himself. Civilised people know that."]],
    5: [["keeper", "So you've seen the abbey. No bells. No tongues. No names."], ["keeper", "There's a name on those walls, though. I'll say it once, quietly. Ca'lestra."], ["reiner", "…don't. Bad luck. My mother said never say a god's name in a pub. Then she said it. Then she left. Bad luck."], ["keeper", "The goddess of silence. Torn out of the pantheon for wanting the world quiet. Somebody let her back in."], ["keeper", "Before her, that abbey rang for someone else. Nobody remembers who. Bells don't keep names."], ["narrator", "I put the glass down. Carefully. For the rest of the night I don't sell a single story. First time in years. Reiner notices. Reiner notices nothing, usually."]],
    6: [["keeper", "You've read the missing pages. Faraday's council. All of them. Signing for heads like they're buying grain."], ["keeper", "The plague never comes here. Now you know why. Every company that leaves my inn is part of the payment. So was yours."], ["wren", "Sit down, captain. You know what this town is now. The only question is what you'll do about it. And how much you'll want paying."]],
  };
  // Chapter 7 reads your own losses out of the account book, so it is built when it plays.
  REVEAL[7] = () => {
    const fallen = window.tsFallenCompanies();
    const named = fallen.slice(0, 5).map((f) => ["narrator", `"${f.name}, ${f.companyName}. Act ${["I", "II", "III"][Math.max(0, (f.act || 1) - 1)] || f.act}. Received."`]);
    const more = fallen.length > 5 ? [["narrator", `And on down the page in the same small, careful hand. ${fallen.length} companies in all. Every one of them yours.`]] : [];
    const none = [["narrator", "There is a blank line under the last entry. Your company's seal has already been pressed into the wax beside it."]];
    return [
      ["keeper", "Sit down. Not that chair. This one. Where I can see your hands."],
      ["keeper", "I read the missing pages again last night. Properly, this time. A candle, a bottle, nobody watching."],
      ["keeper", "They don't list caravans, captain. They list companies. Mercenary companies, hired in Faraday, walked down the Riverside road, and paid out at the abbey."],
      ...(fallen.length ? named : none),
      ...more,
      ...(fallen.length ? [["keeper", "Your companies. Every one you led and lost. Somebody wrote them down before they ever walked out of my inn."]] : [["keeper", "You haven't lost a company yet. The book is patient. It has the line ready."]]),
      ["reiner", "…I keep a list too. Who owes me drinks. Also longer. *burp*"],
      ["keeper", "The contract was never about the road. Faraday hires a company. The road wears it down. The abbey collects what's left. Wren signs for the delivery."],
      ["captain", "And who chooses the company?"],
      ["keeper", "I do."],
      ["keeper", "Wren's agents sit at my corner table. I tell them who's hungry enough. Who's desperate enough. Who won't ask questions. Five silver a story. Thirty a company."],
      ["captain", "You sold us."],
      ["keeper", "I sold your story. The company you sold yourself, the day you signed. I only wrote down the price."],
      ["keeper", "Hit me if you like. Most would. I'll still be here when you come back. Somebody has to tell it right."],
      ["narrator", "I turn back further in my book than I've ever let anyone see. The ink goes brown, then grey. Some of the companies in there are yours. Under captains you don't remember leading."],
      ["keeper", "Don't ask me how. I'd tell you if I could. Something took my voice a long time ago. Left me just enough to tell other people's stories."],
    ];
  };

  // Chapter 9: after the bells are rung, the Keeper can finally say who he is. (Reiner is only the drunk.)
  REVEAL[9] = () => [
    ["reiner", "Where's the keeper? Bar's open, nobody pouring. *slaps the table* That's a crime. That's the only crime I care about."],
    ["narrator", "I'm in the yard, looking north. I've told you a hundred stories in that voice. Never one of my own. Listen. Clear. Low. Very old."],
    ["keeper", "Hear that? That's them. That's me."],
    ["keeper", "My name is Orsound. Orsound of the Tolling. The abbey rang for me once. When they turned to her, they took my bells down and buried them. My voice went into the ground with them."],
    ["keeper", "Then your Golden Captain sold his camp to her. Three hundred voices in a single night. She'd never swallowed so much at once. The ground cracked. A sliver of me slipped out."],
    ["keeper", "That sliver walked into Faraday and found an empty inn. Put an apron on. Started pouring. It had strength for one thing. Turning the night back. Back to the night you stumbled through that door."],
    ["keeper", "So I did. Every time your company fell, I turned it back. Told your story for five silver. Sold you to Wren for thirty. Sent you down the road again. That's my book. Every page of it was you. Trying."],
    ["narrator", "You ask me the only thing that matters. Why you?"],
    ["keeper", "I caught you in Helion's camp, the night the gate opened. Everyone else was screaming. You were listening. I needed someone who'd listen."],
    ["keeper", "Sorry about the prices. Somebody had to make you walk out that door angry enough to come back."],
    ["keeper", "Ask Helion what he opened that night, if you ever see him again. I don't think he's ever asked himself."],
    ["reiner", "A god. *burp* I've been drinking at a god's bar for fifteen years and he never once let me off my tab."],
    ["keeper", "You're still not off it, Reiner. I'm keeping the name, captain. The inn needs a keeper more than the sky needs another god."],
  ];

  // Chapter 8 brings the three who know about the bells to one table.
  REVEAL[8] = () => {
    const b = bells();
    return [
      ["keeper", "Three of your old hands have sat at my tables all week. Not one of them drinking. That's how I know it's serious."],
      ["elite:veska", "I found them. Under the old ringing-house, a fathom down. Seven bells. And the great one the Bell-Eater swallowed. Spat it out when it died."],
      ["elite:isel", "And I know what to sing while they ring. The old hymn. The one that names the dead. Sereth knows the tune. He's sung it with me."],
      ...(b.sef
        ? [["sef", "The water's been asking for this since before I had antlers. Ring them, and everyone down there gets their voice back. They'll tell you the order."]]
        : [["keeper", "You'll need someone who hears the water, though. Bells rung in the wrong order are just noise. There's an antlered girl with the Beastmasters who hears it. Sef."]]),
      ["keeper", "Here's the verse they leave out of the hymn. Faraday is clean because the goddess is fed. Ring those bells and she starves. Then the plague comes looking for the cleanest town on the road."],
      ["reiner", "…so Faraday dies."],
      ["keeper", "Unless somebody keeps ringing. The plague fears one thing more than silence. A bell that never stops. Day and night. In shifts. For as long as the ringers live."],
      ["keeper", "Whoever rings them doesn't come back here, captain. Think about that before you sign Wren's next contract."],
      ["narrator", "In all the years I've kept this inn, I haven't once come round from behind this bar. I come round now."],
      ["keeper", "Ring them."],
    ];
  };

  /* ── dialogue overlay ── */
  let Q = [], after = null;
  // Dialogue is queued: a say() while another dialogue is showing waits its turn,
  // so scenes play in the order they were asked for and none cuts another off.
  let talking = false;
  const waiting = [];
  function say(queue, then) {
    // a redraw can remove the box mid-dialogue; don't let that block every later dialogue
    if (talking && !document.querySelector(".tsb-talk")) talking = false;
    if (talking) return void waiting.push([queue, then]);
    talking = true;
    Q = queue.slice();
    after = then || null;
    next();
  }
  function next() {
    let box = document.querySelector(".tsb-talk");
    if (!Q.length) {
      box?.remove();
      talking = false;
      const f = after;
      after = null;
      if (f) f();
      if (!talking && waiting.length) return say(...waiting.shift());
      if (!talking) TS_EVENTS.emit("dialogue:closed");
      return;
    }
    const [who, text] = Q.shift();
    if (!box) {
      box = document.createElement("div");
      box.className = "tsb-talk";
      box.onclick = (e) => { if (!e.target.closest(".tsb-skip")) next(); };
      // on the page itself, not inside #app: a screen redraw must not wipe a scene mid-way
      document.body.appendChild(box);
    }
    box.innerHTML = `${portrait(who)}<div class="tsb-say"><b>${esc(nameOf(who))}</b><p>${esc(text).replace(/\*([^*]+)\*/g, "<i>$1</i>")}</p><small>${Q.length ? "Click to continue" : "Click to close"}</small></div><button class="tsb-skip" onclick="tsBoarSkip()">Skip</button>`;
  }
  window.tsBoarSkip = () => { Q = []; next(); };
  window.tsStorySay = say;
  // run fn once no dialogue is showing (now, or when the current one closes)
  window.tsWhenDialogueIdle = (fn) => TS_EVENTS.waitFor(() => !document.querySelector(".tsb-talk"), ["dialogue:closed"], fn);
  window.tsBoarTalk = (who) => {
    // a scene is already being told: wait for it to end, don't queue a chat behind it
    // (it would look as if this person had started that scene)
    if (talking && document.querySelector(".tsb-talk")) return;
    ST.talked[who] = (ST.talked[who] || 0) + 1;
    store();
    const l = lines(who);
    say(l.length ? l : [[who, "…"]]);
  };

  /* ── the hub screen ── */
  window.tsBoar = function () {
    ST = load();
    screen = "boar";
    B = null;
    try { header(); } catch (e) {}
    const ch = unlocked();
    const runs = hist().length;
    const people = ["keeper", "reiner", ...(runs >= 1 ? ["stravos"] : [])];
    // the loop resets the world: Wren is always back at his table. Only you remember exposing him.
    const wrenKnown = hist().some((x) => x?.win && x.ending === "expose");
    const regulars = window.tsBoarRegulars ? window.tsBoarRegulars() : Object.keys(rec().elites?.recruit || {}).slice(-4).map((id) => "elite:" + id);
    const DOING_EL = window.tsEliteDoing || (() => "an old hand from your companies");
    const seat = (who, doing) => `<button class="tsb-seat" onclick="tsBoarTalk('${who}')">${portrait(who)}<span><b>${esc(nameOf(who))}</b><i>${esc(doing)}</i></span></button>`;
    const DOING = { keeper: "polishing a glass that won't get clean", reiner: "laughing at the newcomers", stravos: "guarding a wine bottle with his life", wren: "waiting at the corner table" };
    const story = lastStory();
    const last = ch[ch.length - 1];
    $("#app").innerHTML =
      `<section class="tsb-boar road-stop-scene road-stop-inn act-1"><div class="tsb-wrap">` +
      `<div class="tsb-head"><small>FARADAY · AT THE HEAD OF THE TRADE ROAD</small><h1>The Horned Boar</h1><p>Rundown enough that nobody asks questions. Not so rundown that somebody shanks you for your face.</p></div>` +
      `<div class="tsb-grid"><div class="tsb-col">` +
      `<article class="tsb-card tsb-story"><small>${story ? "THE KEEPER'S STORY · FIVE SILVER" : "THE KEEPER"}</small><p>${esc(story || "\"What can I do for you, weary traveller? A room, an ale, or some talk.\"")}</p></article>` +
      `<article class="tsb-card tsb-chapter"><small>WHAT THE COMPANY KNOWS · CHAPTER ${last.n} OF ${CHAPTERS.length}</small><h3>${esc(last.title)}</h3><p>${esc(last.text)}</p><button onclick="tsBoarKnows()">Everything so far →</button></article>` +
      `</div><div class="tsb-col"><h2>At the tables</h2><div class="tsb-seats">${people.map((p) => seat(p, DOING[p])).join("")}${regulars.map((p) => seat(p, DOING_EL(p.slice(6)))).join("")}</div>` +
      `<article class="tsb-card tsb-wren"><div class="tsb-wrenrow">${portrait("wren")}<div><small>THE CORNER TABLE</small><p>${wrenKnown ? "Factor Silas Wren is waiting, with a contract and a pen. You've heard the council read his name out. He doesn't remember it. He pours you wine anyway." : "Factor Silas Wren is waiting, with a contract and a pen."}</p></div></div>` +
      `<div class="actions"><button class="primary" onclick="tsBoarContract()">Take the contract →</button><button onclick="tsBoarTalk('wren')">Talk to Wren</button><button onclick="menu()">Leave</button></div></article>` +
      `</div></div></div></section>`;
    // first visit ever: the prologue; later visits: reveal any chapter not yet told
    ST.visits++;
    window.__tsBoarChapterTold = 0;
    const todo = ch.map((c) => c.n).filter((n) => REVEAL[n] && !ST.seen[n]);
    // after the prologue (24-prologue.js): you stumble in, not remembering how you got here
    if (ST.origin && ST.seen.prologueDone && !ST.seen.stumble) {
      ST.seen.prologue = true;
      ST.seen.stumble = true;
      store();
      const MARK = {
        merc: "Gold trim on that collar, under the mud. I'd cut it off. Some of my regulars hold a grudge against gold.",
        cult: "Wax in your ear. Whose prayer is that? No. Don't tell me. Some stories I don't buy.",
        prisoner: "Chain mark on your wrist. Nobody here will ask. Nobody here asks about anything. That's why they drink here.",
      };
      return say([
        ["keeper", "Sit down before you fall down. Not the floor. The stool. There."],
        ["reiner", "Look at this one. Went down the well already, by the smell of it. And the well spat it back up."],
        ["keeper", "Faraday. The Horned Boar. That's where you are. You walked in with mud to the knees, an empty purse, and something in your fist you won't let go of. Who you are, I'll find out. I always do."],
        ["keeper", MARK[ST.origin.who] || MARK.merc],
        ["keeper", "A man with nothing to remember has nothing to lose. Wren likes that kind. Corner table. He's hiring, and nobody else will take his contract. There's a man in the woods towards Riverside with axes where his hands should be."],
        ["keeper", "Talk to him when you can stand. The ale goes on your tab. Everyone's on a tab here."],
      ]);
    }
    if (!ST.seen.prologue) {
      ST.seen.prologue = true;
      store();
      return say([
        ["keeper", "What can I do for you, weary traveller? Can't say I've seen you in my establishment before."],
        ["reiner", "Another one for the Riverside road! You wanna get killed, boy? Jump down the next well you find. No need to walk all that way to get sent to the great beyond."],
        ["keeper", "Ignore him. Most do. You'll be the company Wren sent for. There's a man in the woods towards Riverside. Old. Ponytail. Axes where his hands should be. Stravos of Riverside saw him. He's told every table in Faraday. Twice."],
        ["keeper", "Nobody would touch Wren's contract after that story. So he pays double. Corner table. He's good at waiting."],
      ]);
    }
    // the loop, made visible: after Expose or Sell, you wake on the same stool (the Keeper turned the night back)
    const lastH = hist()[0];
    const wake = lastH?.win && ["expose", "sell"].includes(lastH.ending) && ST.seen.wakeAt !== hist().length
      ? (ST.seen.wakeAt = hist().length, ST.seen.woke = (ST.seen.woke || 0) + 1, ST.seen.woke === 1
          ? [
              ["narrator", "I've seen that look before. A man who finished something, and woke up before it started."],
              ["narrator", "Same stool. Same mud on your boots. I'm polishing the same glass. Still dirty."],
              ["reiner", "Back already, boy? You only just left. Ale's not even warm yet."],
              ["narrator", "Wren sits at the corner table with the same contract. Nobody else notices. Nobody here ever does."],
              ["keeper", "You look like you've seen a ghost. Sit. Drink. Whatever it was, the road will still be there tomorrow."],
            ]
          : [["narrator", rnd(["Same stool. Same mud. Same glass. You finished it, and the night turned back again. Reiner doesn't even look up.", "You blink, and the Horned Boar is all around you again. Your ale is already poured. I poured it before you came in."])]])
      : [];
    if (wake.length) store();
    if (todo.length) {
      const n = todo[0];
      window.__tsBoarChapterTold = n; // one big scene per visit: elite beats wait for the next one
      ST.seen[n] = true;
      store();
      const scene = typeof REVEAL[n] === "function" ? REVEAL[n]() : REVEAL[n];
      return say([...wake, ["keeper", `Chapter ${n}: ${CHAPTERS[n - 1].title}.`], ...scene, ...(window.tsEliteChapterLines?.(n) || [])]);
    }
    store();
    if (wake.length) return say(wake);
  };
  window.tsBoarKnows = function () {
    modal(
      '<small>WHAT THE COMPANY KNOWS</small><h2>The story so far</h2>' +
        unlocked().map((c) => `<h3>${c.n}. ${esc(c.title)}</h3><p>${esc(c.text)}</p>`).join("") +
        `<p class="muted">${CHAPTERS.length - unlocked().length} chapters remain. Some of them only open after more than one company has paid for them.</p>`,
    );
  };
  window.tsBoarContract = function () {
    const go = () => { window.__tsBoarPass = true; newGame(); };
    say([["wren", hist().length ? "Same road, same terms. Choose your company, captain." : "Reopen the road to Riverside. Recover my escort's account book. Choose your company, captain."]], go);
  };

  // New contract from the menu goes through the inn
  const priorNew = newGame;
  window.newGame = newGame = function () {
    if (window.__tsBoarPass || !document.getElementById("app")) {
      window.__tsBoarPass = false;
      return priorNew.apply(this, arguments);
    }
    return window.tsBoar();
  };
  // a finished run returns to the inn
  TS_EVENTS.on("run:end", ({ win, company, captain }) => {
    const box = document.querySelector("#app .journey-stop .actions");
    if (!box) return;
    const name = typeof company === "number" ? window.tsCaptainName(company, captain) : "";
    box.innerHTML = `<button class="primary" onclick="tsBoar()">Return to the Horned Boar →</button><button onclick="menu()">Main menu</button>`;
    const p = document.querySelector("#app .journey-stop article > p");
    if (p && name) p.insertAdjacentHTML("afterend", `<p class="tsb-epitaph">${esc(win ? `"${name} came back. Most don't. I'll tell it for half price." — the keeper` : `"Write it in the book. ${name}. Someone will be paid for this." — the keeper`)}</p>`);
  });
})();
/* ── end ts-horned-boar ── */

/* ── ts-story-road: the story on the road (story v1, part 2) ──
   The keeper narrates key moments in battle; bosses speak before and after
   their fights; chapters 2–6 are discovered on the road the first time a
   company reaches each milestone; Stravos runs the merchant's stall; the
   captains carry their names. */
(function () {
  const load = () => TS_STORE.get("story");
  const mark = (k) => TS_STORE.update("story", (s) => { s.found[k] = true; });
  const found = (k) => !!(load().found || {})[k];
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.narrator = { name: "The Keeper", mark: "⚱", tone: "#6b4a2a" };

  /* ── the keeper's narration: a caption that fades ── */
  function caption(text) {
    if (!text) return;
    document.querySelector(".tsn-caption")?.remove();
    const el = document.createElement("div");
    el.className = "tsn-caption";
    el.innerHTML = `<i>“${esc(text)}”</i><span>— the keeper</span>`;
    document.body.appendChild(el);
    fadeLater(el, text);
    try { addLog("“" + text + "”"); } catch (e) {}
  }
  window.tsNarrate = caption;
  // how long a line stays: long enough to read at an easy pace (about 3 words a second, at least
  // 7 seconds, up to 16)
  const readMs = (text) => Math.min(16000, Math.max(7000, 2500 + String(text || "").split(/\s+/).length * 330));
  // a subtitle along the bottom: just above the hand in a battle, near the bottom elsewhere
  function placeLine(el) {
    const hand = document.querySelector("section.battle .hand");
    const top = hand && hand.getBoundingClientRect().height ? hand.getBoundingClientRect().top : 0;
    const zz = window.tsZoomOf?.(el) || 1;
    el.style.bottom = (top ? Math.max(24, window.innerHeight - top + 14) : 34 * zz) / zz + "px";
  }
  window.tsPlaceLine = placeLine;
  function fadeLater(el, text) {
    placeLine(el);
    let t1 = 0, t2 = 0;
    const arm = (ms) => {
      clearTimeout(t1); clearTimeout(t2);
      el.classList.remove("tsn-out");
      t1 = setTimeout(() => el.classList.add("tsn-out"), ms);
      t2 = setTimeout(() => el.remove(), ms + 1000);
    };
    arm(readMs(text));
  }
  window.tsReadMs = readMs;
  window.tsFadeLater = fadeLater;
  const LINES = {
    start: [
      ["Another road, another ambush. The road doesn't care which company it eats.", "Steel out. Coin later, if there is a later.", "Somebody's paying for this fight. Make sure it isn't you."],
      ["The deserters fight like men with nothing left to sell.", "Ash in the air, ash in the mouth. The March was a farm once.", "Every man here owes somebody. Most of them owe the Collector."],
      ["Quiet now. In the abbey, even the screams are rationed.", "Wax and incense. Somebody is praying for you to lose.", "No bells. Remember that. Nothing here is allowed to make a sound."],
    ],
    elite: ["This one has a name. Names cost more to kill.", "A captain of their own. They'll want to know your price before they ask your name."],
    lair: ["Some things on this road were never men.", "Bring a story back from this one. I'll pay double."],
    low: ["Here is where the coin starts to feel light.", "Blood on the ledger. Yours.", "They'll want to know how it ended. Make it a good one."],
    death: ["One fewer to pay. Wren would approve.", "Write the name down. Someone should.", "The road takes its toll. It always rounds up."],
    win: ["Still breathing. That's the only wage that matters.", "The crows eat tonight, and your company doesn't have to be the meal.", "A good day. Don't get used to it."],
  };

  /* ── bosses speak ── */
  const BOSS = TS_DATA.bosses;
  function bossSpeaker() {
    const id = B?.tsBoss?.id;
    const img = document.querySelector(".enemy-leader-portrait img")?.getAttribute("src");
    SPK.boss = { name: B?.name || "The enemy", img, mark: "♜", tone: "#4a1f1f" };
    return id;
  }

  /* ── chapters discovered on the road ── */
  const FOUND = {
    2: [["narrator", "Among the fort's ledgers, your company finds a tollbook. Heavier than it should be."], ["captain", "These aren't tolls. They're heads. So many from this caravan, so many from that one."], ["narrator", "A small mark beside every name. Like a coin bitten in half. Or an ear. At the bottom of every page, a seal you've seen before. Factor Wren's."]],
    3: [["narrator", "Past the trade road, the escort's wagons lie in a ditch. Stripped to the boards."], ["captain", "Chains in the wagon beds. Not cargo chains."], ["narrator", "Wax in the dead men's ears. The way you'd calm cattle before the slaughter. The account book is gone. The tracks lead towards an abbey nobody remembers."]],
    4: [["narrator", "Your company takes a ledger from the Collector's clerks."], ["captain", "Debts bought. Debtors sold. There's a price here for a child."], ["narrator", "And one destination written at the end of every line. The Abbey."]],
    5: [["narrator", "The Bellless Abbey. Empty towers where the bells should hang. Not a sound."], ["captain", "The monks won't speak to us. They can't. Someone took their tongues."], ["narrator", "There's a prayer cut into the wall above the gate. It isn't to any saint. It's to Ca'lestra, the goddess of silence. Mother Wax lights a candle as you pass. One more for her collection."]],
    6: [["narrator", "The missing pages, at last."], ["captain", "Faraday's council. Every one of them, signing for people like they're buying grain."], ["narrator", "Faraday stays clean because it pays the goddess in other people. Every company that leaves my inn is part of the price. So was yours. Now decide what it's worth."]],
  };
  const OPEN = {
    2: { castellan: "Among the fort's ledgers, your company finds a tollbook. Heavier than it should be.", matriarch: "In the wolves' den, among the bones, lies a toll-rider's satchel. Inside it is a tollbook.", abbess: "On the Abbess's altar, under the ash, lies a tollbook from the Riverside fort." },
    4: { collector: "Your company takes a ledger from the Collector's clerks.", marshal: "In the Marshal's baggage, wrapped in a torn banner, is a ledger with the Collector's mark.", pitchmaster: "In the Pitchmaster's tent, under the chalk maps, is a ledger with the Collector's mark." },
  };
  function discover(n, then) {
    if (found("ch" + n)) return then && then();
    mark("ch" + n);
    const lines = FOUND[n].slice();
    const open = OPEN[n]?.[window.__tsLastBoss];
    if (open) lines[0] = ["narrator", open];
    say([["narrator", "Chapter " + n + "."], ...lines], then);
  }
  // act starts: wait until the contract board and act modal are gone, then tell the chapter
  function whenMapClear(fn) {
    const clear = () => {
      const modalOpen = !document.getElementById("modal")?.classList.contains("hidden");
      const board = !!document.querySelector("#app [onclick*='Accept'], #app .tsc-board, #app .contract-board");
      return R && screen === "map" && !modalOpen && !board && !document.querySelector(".tsb-talk");
    };
    // no short time limit: the contract board can take a while. Only for the run that asked.
    const run = R;
    TS_EVENTS.waitFor(() => R === run && clear(), ["map:shown", "modal:closed", "dialogue:closed"], fn, 6 * 60 * 60 * 1000);
  }
  TS_EVENTS.on("act:intro", ({ act }) => {
    if (act === 1 && !found("ch3")) whenMapClear(() => discover(3));
    else if (act === 2 && !found("ch5")) whenMapClear(() => discover(5));
    else whenMapClear(() => caption(rnd(LINES.start[act] || LINES.start[0])));
  });

  // After chapter 7 the abbey's bosses know your dead by name (from your Chronicles).
  function bossBefore(id) {
    const base = BOSS[id].before;
    if (id === "saint" && R?.tsBells && window.tsBellsBefore) return window.tsBellsBefore();
    if (!window.tsChapterUnlocked?.(7, true)) return base;
    const names = (window.tsFallenCompanies?.() || []).slice(0, 3).map((f) => f.name);
    if (!names.length) return base;
    if (id === "saint") return [...base, ["boss", `${names.join(". ")}. They sing for me now, down in the black water. They don't sing well.`]];
    if (id === "warden") return [["boss", `Everything here has a place. ${names[0]} is on the third shelf, between a bishop and a cook.`], ...(names[1] ? [["boss", `${names[1]} took longer to label. The handwriting was bad.`]] : []), ["boss", "Yours is ready."]];
    return base;
  }

  /* ── battle hooks (events) ── */
  TS_EVENTS.on("battle:start", ({ kind, monster, act }) => {
    if (!B || B.tsNarrStart) return;
    B.tsNarrStart = true;
    setTimeout(() => {
      if (!B) return;
      const id = bossSpeaker();
      if (kind === "boss" && BOSS[id]) say(bossBefore(id));
      else if (monster) caption(rnd(LINES.lair));
      else if (kind === "elite") caption(rnd(LINES.elite));
      else caption(rnd(LINES.start[act] || LINES.start[0]));
    }, 900);
  });
  TS_EVENTS.on("battle:rendered", () => {
    if (B && !B.tsNarrLow && B.hp > 0 && B.hp <= (R?.max || 0) / 2) {
      B.tsNarrLow = true;
      caption(rnd(LINES.low));
    }
  });
  TS_EVENTS.on("unit:died", ({ side, sacrificed }) => {
    if (side !== "ally" || sacrificed || !B || B.tsNarrDeath) return;
    B.tsNarrDeath = true;
    caption(rnd(LINES.death));
  });
  TS_EVENTS.on("battle:ending", ({ kind }) => {
    if (kind === "boss") window.__tsLastBoss = bossSpeaker();
  });
  TS_EVENTS.on("battle:won", ({ kind, act }) => {
    if (kind === "boss" && act < 2) {
      const after = BOSS[window.__tsLastBoss]?.after || [];
      const chain = () => discover(act === 0 ? 2 : 4);
      if (after.length) say(after, chain);
      else chain();
    } else if (kind !== "boss") setTimeout(() => caption(rnd(LINES.win)), 400);
  });
  TS_EVENTS.on("final:choice", () => {
    const after = BOSS[window.__tsLastBoss]?.after || [];
    setTimeout(() => (after.length ? say(after, () => discover(6)) : discover(6)), 300);
  });

  /* ── Stravos keeps the merchant's stall ── */
  const STRAVOS = [
    "Stravos of Riverside, at your service! The most well-regarded merchant on this godforsaken road. Fair prices. Mostly.",
    "Do not touch the silk unless you are buying the silk.",
    "I follow the companies now. Someone must sell you bandages before the axes come. At a fair price. Fair to me.",
    "If you find a Thorian carpet out there, it is mine. I will pay a finder's fee. A small one.",
    "Everything here is honestly taken from people who no longer need it. The dead do not haggle. A blessing.",
  ];
  const priorShop = window.shop;
  window.shop = shop = function () {
    const r = priorShop.apply(this, arguments);
    const small = document.querySelector("#app .road-stop-merchant .selection > small");
    if (small && !small.dataset.tsn) {
      small.dataset.tsn = "1";
      small.textContent = small.textContent.replace(/TRAVELL?ING MERCHANT/, "STRAVOS OF RIVERSIDE · TRAVELLING MERCHANT");
      const h1 = document.querySelector("#app .road-stop-merchant h1");
      if (h1) h1.insertAdjacentHTML("afterend", `<p class="tsn-stravos">“${esc(R.active.tsStravos || (R.active.tsStravos = rnd(STRAVOS)))}”</p>`);
    }
    return r;
  };

  /* ── captains carry their names ── */
  const nm = (co, cap) => (window.tsCaptainName ? window.tsCaptainName(co, cap) : "");
  const priorHeader = header;
  window.header = header = function () {
    const r = priorHeader.apply(this, arguments);
    if (R) {
      const title = CO[R.company]?.caps?.[R.captain]?.[0];
      const name = nm(R.company, R.captain);
      if (title && name) {
        const walk = document.createTreeWalker(document.querySelector("header") || document.body, NodeFilter.SHOW_TEXT);
        let t;
        while ((t = walk.nextNode())) if (t.nodeValue.includes(title) && !t.nodeValue.includes(name)) t.nodeValue = t.nodeValue.replace(title, name + ", " + title);
      }
    }
    return r;
  };
  const priorSel = selection;
  window.selection = selection = function () {
    const r = priorSel.apply(this, arguments);
    document.querySelectorAll(".captain-tile").forEach((el, k) => {
      const h3 = el.querySelector("h3");
      if (!h3 || el.querySelector(".tsn-name")) return;
      h3.insertAdjacentHTML("beforebegin", `<b class="tsn-name">${esc(nm(choice.company, k))}</b>`);
    });
    return r;
  };
})();
/* ── end ts-story-road ── */

/* ── ts-draghul-helion: the exiled god of iron, the Golden Captain, Skrall
   and Brakkus (story v1, part 3) ──
   Draghul offers pacts at the lowest moments of a battle; every pact adds
   Corruption. Helion waits at the finale with a fourth ending, Helion's
   Bargain. On the Act I road a rune-armed stranger, Brakkus, hunts Skrall
   the Ravager; Brakkus is an elite any company can recruit, with three
   upgrades: Skrall's Pupil (spare Skrall), the Waterboy Avenged (kill him)
   and Draghul's Own (take a pact while he marches with you). */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.draghul = { name: "A voice in the iron", mark: "✠", tone: "#5c1414" };
  SPK.helion = { name: "Helion, the Golden Captain", mark: "☀", tone: "#8a6a1e" };
  SPK.brakkus = { name: "Brakkus", mark: "ᛉ", tone: "#2a2f3a" };
  SPK.skrall = { name: "Skrall the Ravager", mark: "⚔", tone: "#4a2a1a" };
  SPK.narrator = SPK.narrator || { name: "The Keeper", mark: "⚱", tone: "#6b4a2a" };
  const story = () => TS_STORE.get("story");
  const storySet = (k, v) => TS_STORE.update("story", (s) => { s.found[k] = v; });
  const live = (arr) => (arr || []).filter((u) => u.hp > 0);

  /* ══ Brakkus, the Rune-Axe ══ */
  const ART_BRAKKUS = CARD_ART.veteran || CARD_ART.ts_cap_18 || CARD_ART.guard;
  troop("ts_brakkus", "Brakkus, the Rune-Axe", 3, 4, 6, "soldier", "veteran", {
    rarity: "legendary", hunt: true, eventOnly: true, tsElite: true,
    text: "Hunt. Whenever an enemy unit dies, he gains +1 Attack this battle (up to +3).",
  });
  CARD_ART.ts_brakkus = ART_BRAKKUS;
  CARD_LORE.ts_brakkus = "Once the waterboy of Helion's company. Now Draghul's runes bleed into a black axe on his right arm, and he is hunting the people who were his family.";
  cardUpgradePaths.ts_brakkus = {
    pupil: { name: "Brakkus, Skrall's Pupil", cost: 3, atk: 5, hp: 7, entry: "ready", hunt: true, text: "Hunt. Charge. Whenever an enemy unit dies, he gains +1 Attack this battle, with no limit.", art: ART_BRAKKUS, lore: "\"Not ready yet,\" the old man said. He is now." },
    avenged: { name: "Brakkus, the Waterboy Avenged", cost: 3, atk: 5, hp: 8, guard: true, hunt: true, text: "Hunt. Guard. Whenever an enemy unit dies, heal your captain for 2.", art: ART_BRAKKUS, lore: "One name crossed off. Three to go." },
    draghul: { name: "Brakkus, Draghul's Own", cost: 2, atk: 7, hp: 5, entry: "ready", hunt: true, text: "Hunt. Charge. At the start of your turn he loses 1 Health (not below 1) and gains +1 Attack.", art: ART_BRAKKUS, lore: "The runes reached his shoulder in the night. He has stopped scratching at them." },
  };
  for (const p of Object.keys(cardUpgradePaths.ts_brakkus)) registerTrainedCard("ts_brakkus", p);
  const priorCanTrain = canTrainCard;
  window.canTrainCard = canTrainCard = (id) => (baseCardId(id) === "ts_brakkus" || id === "ts_draghul_iron" ? false : priorCanTrain(id));
  const brakkusPath = (u) => (u?.cardId || "").split(":")[2] || "base";
  const isBrakkus = (u) => u && (u.id === "ts_brakkus" || baseCardId(u.cardId || u.id) === "ts_brakkus");
  function upgradeBrakkus(path, why) {
    const i = R?.deck?.indexOf("ts_brakkus");
    if (i == null || i < 0) return false;
    const k = registerTrainedCard("ts_brakkus", path);
    if (!k) return false;
    R.deck[i] = k;
    R.journal.push("Brakkus became " + C[k].name + ".");
    save();
    say([["narrator", why], ["narrator", "Brakkus becomes " + C[k].name + "."]]);
    return true;
  }
  // his runes feed on deaths
  TS_EVENTS.on("cleanup:done", ({ died }) => {
    const deaths = died.filter((d) => d.side === "foe").length;
    if (!B || !deaths) return;
    for (const u of live(B.allies)) {
      if (!isBrakkus(u)) continue;
      const p = brakkusPath(u);
      if (p === "base") { const g = Math.min(deaths, 3 - (u.tsRune || 0)); if (g > 0) { u.atk += g; u.tsRune = (u.tsRune || 0) + g; } }
      if (p === "pupil") u.atk += deaths;
      if (p === "avenged") B.hp = Math.min(R.max, B.hp + 2 * deaths);
    }
  });
  TS_EVENTS.on("turn:start", () => {
    if (B) for (const u of live(B.allies)) if (isBrakkus(u) && brakkusPath(u) === "draghul") { u.hp = Math.max(1, u.hp - 1); u.atk++; }
  });

  /* ══ Skrall the Ravager, a hunt on the Act I road ══ */
  enemy("ts_skrall", "Skrall the Ravager", 4, 30, "soldier", { text: "His axes strike twice each enemy turn. Every third enemy turn he ravages: 2 damage to all your units." });
  CARD_ART.ts_skrall = CARD_ART.cutthroat_captain || CARD_ART.marauder || CARD_ART.cutpurse;
  CARD_LORE.ts_skrall = "An old man with a ponytail, a grin too wide for his face, and two war-axes where his hands should be.";
  if (window.tsMonsters) window.tsMonsters.skrall = {
    name: "Skrall the Ravager", unit: "ts_skrall", lair: "The Riverside Woods",
    rule: "Slay Skrall to win. His axes strike twice each turn, and every third turn he ravages all your units for 2.",
    waves: [["cutpurse"], [], ["knife_runner"]],
    pre(m) {
      const t = typeof window.tsEnemyCombatTargetFor === "function" ? window.tsEnemyCombatTargetFor(m) : null;
      if (t) { const back = effectiveAttack(t); hitAllyFromEnemy(m, t, enemyAttack(m)); hitEnemyWithDevour(t, m, back); addLog("Skrall's second axe finds " + C[t.id].name + "."); }
      else B.hp -= enemyAttack(m);
      if (B.turn % 3 === 0) { live(B.allies).forEach((u) => tsDamageUnit(u, 2)); addLog("RAVAGE: Skrall's axes sing. 2 damage to all your units."); }
    },
    danger: () => (B.turn % 3 === 0 ? "Ravage this enemy turn (2 to all) · strikes twice" : "Strikes twice · Ravage every third turn"),
  };
  // the stranger waits on a wild road in Act I
  const priorRoute = makeRoute;
  window.makeRoute = makeRoute = function (act) {
    const rows = priorRoute.apply(this, arguments);
    if (act === 0 && (!window.tsHappening || window.tsHappening("brakkus")) && !(R?.deck || []).some((id) => baseCardId(id) === "ts_brakkus")) {
      const plain = rows.slice(2, 8).flat().filter((n) => n.type === "event" && !n.dstop && !n.mercenary);
      const pref = plain.filter((n) => n.road === "wild");
      const n = rnd(pref.length ? pref : plain);
      if (n) n.tsBrakkus = true;
    }
    return rows;
  };
  tsMapMark({ when: (n) => !!n.tsBrakkus, glyph: "ᛉ", name: "Rune-Armed Stranger", title: "A rune-armed stranger hunts Skrall the Ravager" });
  tsStopScene({ when: (a) => a.tsBrakkus && a.type === "event" && !a.tsRite, show: () => stranger() });
  function stranger() {
    const a = R.active;
    screen = "stop";
    header();
    if (a.tsBrakkusDone) {
      $("#app").innerHTML = stopHTML("ROADSIDE ENCOUNTER", "A rune-armed stranger", esc(a.tsBrakkusDone), `<button class="primary" onclick="completeStop()">Continue →</button>`, "road-stop-scene tsr-stranger");
      return;
    }
    $("#app").innerHTML = stopHTML(
      "ROADSIDE ENCOUNTER", "A rune-armed stranger",
      "A big, bearded man sits by the road with his right arm wrapped in rags. Black runes crawl beneath them, and the rags are wet. \"Skrall the Ravager hunts these woods,\" he says. \"I knew him before he became what he is. I'm going after him. Come with me, and we'll see which of us the road keeps.\"",
      `<button onclick="tsBrakkus('hunt')">Hunt Skrall with him · a hard fight, and Brakkus joins if you win</button>` +
        `<button onclick="tsBrakkus('hire')" ${R.gold < 60 ? "disabled" : ""}>Hire him for 60 gold · Skrall can wait</button>` +
        `<button onclick="tsBrakkus('leave')">Send him on alone</button>`,
      "road-stop-scene tsr-stranger",
    );
    // he carried water through the camp. He grew up; you didn't.
    const who = TS_STORE.get("story")?.origin?.who;
    if (who && !a.tsKnewYou) {
      a.tsKnewYou = true;
      const where = { merc: "You stood the watch by Helion's tent. I brought you water every night.", prisoner: "You were in the cages. I brought you water when nobody was looking.", cult: "You were with the ones who wore wax in their ears. I was afraid of you." }[who] || "You were in the camp. I carried water past you every day.";
      setTimeout(() => say([["brakkus", "Wait. I know you. " + where], ["brakkus", "That was fifteen years ago. I was a boy. Look at me now. And you haven't aged a day."]]), 300);
    }
  }
  window.tsBrakkus = function (opt) {
    const a = R?.active;
    if (!a?.tsBrakkus || a.tsBrakkusDone) return;
    if (opt === "hunt") {
      say([["brakkus", "He'll feel us coming. He always does. Stay behind me until the axes wake."]], () => {
        Object.assign(a, { type: "battle", monster: "skrall", encounter: null, mod: null, tsSkrallHunt: true });
        save();
        beginBattle();
      });
      return;
    }
    if (opt === "hire") {
      R.gold -= 60;
      R.deck.push("ts_brakkus");
      if (typeof discover === "function") discover("ts_brakkus");
      a.tsBrakkusDone = "Brakkus counts the coins twice and pockets them. \"Skrall can wait. He's waited fifteen years.\"";
    }
    if (opt === "leave") a.tsBrakkusDone = "Brakkus nods and walks into the fog alone. Somewhere in the woods, something starts to sing. Steel on steel.";
    save();
    stranger();
  };
  TS_EVENTS.on("battle:won", ({ node }) => {
    if (node?.tsSkrallHunt && R) {
      R.tsSkrallFate = "pending";
      save();
      setTimeout(skrallFate, 500);
    }
  });
  function skrallFate() {
    if (R?.tsSkrallFate !== "pending") return;
    modal(
      `<small>THE RIVERSIDE WOODS</small><h2>Skrall kneels in the mud.</h2>` +
        `<p>The axes melt back into hands, fingers curling out of the iron. "Not the waterboy from back then," the old man rasps through bloodied teeth. Brakkus raises the black axe.</p>` +
        `<div class="actions"><button onclick="tsSkrallFate('spare')">Stay Brakkus's hand. Let the old man go.</button><button onclick="tsSkrallFate('kill')">Let Brakkus finish it.</button></div>`,
    );
  }
  window.tsSkrallFate = function (f) {
    if (R?.tsSkrallFate !== "pending") return;
    R.tsSkrallFate = f;
    closeModal();
    R.deck.push("ts_brakkus");
    if (typeof discover === "function") discover("ts_brakkus");
    storySet("skrall", f === "spare" ? "spared" : "killed");
    if (f === "spare") {
      R.journal.push("Spared Skrall the Ravager. Brakkus joined the company.");
      say([["skrall", "Helion made the choice and I followed. I regret nothing."], ["skrall", "But I won't kill a pup that still has fire in him. You'll find the others. They won't be as kind."]], () => upgradeBrakkus("pupil", "Brakkus watches the old man vanish into the fog. The black axe sinks back into his arm."));
    } else {
      R.journal.push("Skrall the Ravager is dead. Brakkus joined the company.");
      say([["brakkus", "That's for the camp. For all of them."], ["narrator", "The axes stop singing. For a moment the woods are quiet. Only the drip of wet leaves."]], () => upgradeBrakkus("avenged", "One name crossed off. Three to go."));
    }
    save();
  };
  const priorRewards = rewards;
  window.rewards = rewards = function () {
    const r = priorRewards.apply(this, arguments);
    if (R?.tsSkrallFate === "pending" && document.getElementById("modal")?.classList.contains("hidden")) setTimeout(skrallFate, 300);
    return r;
  };

  /* ══ Draghul's pacts and Corruption ══ */
  spell("ts_draghul_iron", "Draghul's Iron", 0, "Give an ally +4 Attack this turn and ready it. Lose 2 health.", "rwSpell", "rites", {
    target: "ally", rarity: "rare", eventOnly: true, rw: { ops: [["tempTarget", 4], ["readyTarget"], ["loseHp", 2]] },
  });
  CARD_ART.ts_draghul_iron = CARD_ART.blight || CARD_ART.offering || CARD_ART.strike;
  CARD_LORE.ts_draghul_iron = "It doesn't hurt when the iron goes in. It hurts when you try to take it out.";
  const corr = () => R?.tsCorruption || 0;
  window.tsCorruption = corr;
  // every source of Corruption goes through here, so the thresholds (3: Iron-blooded, 5:
  // Draghul's own) fire whatever raised it; only Draghul's own pacts count towards his limit of 4
  function corrupt(n, pact = true) {
    R.tsCorruption = corr() + n;
    if (pact) R.tsPacts = (R.tsPacts || 0) + 1;
    if (corr() >= 3 && !R.tsIronBlooded) {
      R.tsIronBlooded = true;
      R.max = Math.max(10, R.max - 5);
      R.hp = Math.min(R.hp, R.max);
      if (B) B.hp = Math.min(B.hp, R.max);
      R.journal.push("Iron-blooded: Corruption 3. Your units hit harder; your captain's maximum health falls by 5.");
      setTimeout(() => window.tsNarrate && window.tsNarrate("Iron in the blood now. Your soldiers hit harder. Your captain sleeps worse. Most nights not at all."), 1200);
    }
    if (corr() >= 5 && !R.tsDraghulOwn) {
      R.tsDraghulOwn = true;
      R.journal.push("Draghul's own: Corruption 5.");
      setTimeout(() => window.tsNarrate && window.tsNarrate("Draghul's own. Whatever walks back into my inn, it won't be the company that left it."), 5600);
    }
    if (R.deck.includes("ts_brakkus")) setTimeout(() => upgradeBrakkus("draghul", "The iron in your company calls to the iron in Brakkus. The runes climb to his shoulder. He doesn't scratch at them anymore."), 700);
    save();
    try { header(); } catch (e) {}
  }
  window.tsCorrupt = (n) => { if (R && n > 0) corrupt(n, false); };
  const priorEff = effectiveAttack;
  window.effectiveAttack = effectiveAttack = function (u) {
    const a = priorEff.apply(this, arguments);
    return B && corr() >= 3 && B.allies.includes(u) && a > 0 ? a + 1 : a;
  };
  function voice() {
    if (B?.tsLostName) return B.tsLostName;
    const h = (M.history || []).find((x) => x && typeof x.company === "number" && !x.win);
    if (h && window.tsCaptainName) return window.tsCaptainName(h.company, h.captain);
    return "your mother";
  }
  TS_EVENTS.on("unit:died", ({ unit, side, sacrificed }) => {
    if (B && side === "ally" && !sacrificed) B.tsLostName = C[unit.cardId || unit.id]?.name?.split(",")[0];
  });
  function offerPact() {
    if (!B || B.hp <= 0 || !document.getElementById("modal")?.classList.contains("hidden")) return;
    const who = voice();
    const iron = corr() >= 3;
    modal(
      `<div class="tsd-pact">${SPK.draghul?.img ? `<span class="tsb-face tsb-zoom tsd-voice" style="background-image:url('${SPK.draghul.img}')"></span>` : `<span class="tsb-face tsb-mono" style="--tone:#5c1414">✠</span>`}<div><small>A VOICE IN THE IRON · CORRUPTION ${corr()}</small>` +
        `<h2>${iron ? "\"Back again, captain.\"" : "\"You're bleeding, captain.\""}</h2>` +
        `<p>It speaks in ${esc(who)}'s voice, close enough to touch. ${iron ? "\"You know my terms. You've read them in your own skin.\"" : "\"I can fix that. Faraday pays you in coin and sells you when you're spent. I pay in iron, and I always pay.\""}</p></div></div>` +
        `<div class="actions tsd-choices">` +
        `<button onclick="tsPact('mend')">Mend me. <i>Heal your captain to full · Corruption +1</i></button>` +
        `<button onclick="tsPact('weapons')">Make them weapons. <i>Every ally gains +3 Attack this battle · Corruption +1</i></button>` +
        `<button onclick="tsPact('iron')">Give me iron. <i>Add Draghul's Iron to your deck · Corruption +2</i></button>` +
        `<button class="tsd-refuse" onclick="tsPact('refuse')">Refuse him.</button></div>`,
    );
  }
  window.tsPact = function (k) {
    if (!B || !R) return closeModal();
    closeModal();
    if (k === "refuse") {
      R.journal.push("Refused Draghul's pact.");
      window.tsNarrate && window.tsNarrate(rnd(["Good. He'll ask again. He always asks again.", "Refused. The iron goes quiet. Sulking, I'd say."]));
      return;
    }
    if (k === "mend") { B.hp = R.max; R.journal.push("Took Draghul's pact: mended."); corrupt(1); }
    if (k === "weapons") { live(B.allies).forEach((u) => (u.atk += 3)); R.journal.push("Took Draghul's pact: their arms became weapons."); corrupt(1); }
    if (k === "iron") { R.deck.push("ts_draghul_iron"); B.hand.push("ts_draghul_iron"); R.journal.push("Took Draghul's pact: iron."); corrupt(2); }
    renderBattle();
  };
  TS_EVENTS.on("battle:rendered", () => {
    if (B && R && !B.tsPactOffered && B.turn >= 2 && B.hp > 0 && B.hp <= R.max * 0.3 && (R.tsPacts || 0) < 4 && !window.__autoKeep) {
      B.tsPactOffered = true;
      setTimeout(offerPact, 700);
    }
  });
  window.tsOfferPact = offerPact;
  const priorHeader = header;
  window.header = header = function () {
    const r = priorHeader.apply(this, arguments);
    const st = document.getElementById("stats");
    if (st && R && corr() > 0 && !st.querySelector(".tsd-corr")) st.insertAdjacentHTML("beforeend", ` · <span class="tsd-corr" title="Corruption: Draghul's pacts, and the deals you take on the road">✠ ${corr()}</span>`);
    return r;
  };

  /* ══ Helion at the finale ══ */
  TS_EVENTS.on("final:choice", () => {
    const box = document.querySelector("#app .journey-stop .actions");
    if (box && !box.querySelector(".tsd-helion")) box.insertAdjacentHTML("beforeend", `<button class="tsd-helion" onclick="finishRun(true,'helion')">Take Helion's bargain. Kill the Saint with him, and serve Draghul.</button>`);
    // Dialogue is queued, so Helion speaks after the boss's last words and Chapter 6
    // (which the story starts 300 ms after this event).
    setTimeout(() => {
      const iron = corr() >= 3;
      if ((R?.deck || []).some((id) => baseCardId(id) === "ts_brakkus")) {
        TS_STORE.update("story", (s) => { s.brakkusHelion = true; });
        say([["brakkus", "Helion. Do you remember the waterboy? You taught me to swim."]]);
      }
      say(iron
        ? [["helion", "There you are. I can smell the iron on you, captain."], ["helion", "You said yes to him a long time ago. You just haven't said it to me yet."], ["narrator", "Helion. The Golden Captain. He doesn't ask. He holds out his hand like you've already shaken it."]]
        : [["helion", "Captain. You've read the pages. So did I, once, at these same gates."], ["helion", "Faraday sold my company the way it sold yours. I found a better buyer."], ["helion", "Help me kill the thing under the bells, and your company walks out free and strong. Draghul pays. He always pays."], ["narrator", "Helion. The Golden Captain. He keeps a lock of hair in his glove. He can't remember whose."]]);
    }, 400);
  });
  TS_EVENTS.on("run:end", ({ win, ending }) => {
    if (!(win && ending === "helion")) return;
    const p = document.querySelector("#app .journey-stop article > p");
    if (p) p.textContent = "You stand beside Helion when the Saint falls. The silence breaks. Something else fills it. A song of iron. Your company walks out of the abbey stronger than any company in Tsáragor. Their weapons have started growing into their hands. Faraday's next caravans meet a new kind of toll on the road. Draghul pays. He always pays.";
    const h = document.querySelector("#app .journey-stop h1");
    if (h) h.textContent = "Helion's Bargain.";
    const ep = document.querySelector("#app .tsb-epitaph");
    if (ep) ep.textContent = "\"They came back. I wish they hadn't.\" — the keeper";
    storySet("helion", true);
  });
})();
/* ── end ts-draghul-helion ── */

/* ── ts-horned-boar-art: portraits for the inn's people and the interior ── */
(function () {
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const ART = { keeper: "assets/80cab172c184.webp", reiner: "assets/2ae7f71706d5.webp", stravos: "assets/66fe0a36b1f7.webp", wren: "assets/d45d58e63ab3.webp" };
  const NAMES = { keeper: "The Keeper", reiner: "Reiner", stravos: "Stravos of Riverside", wren: "Factor Silas Wren" };
  for (const k of Object.keys(ART)) SPK[k] = Object.assign({}, SPK[k] || {}, { name: NAMES[k], img: ART[k], zoom: true });
  SPK.narrator = Object.assign({}, SPK.narrator || {}, { name: "The Keeper", img: ART.keeper, zoom: true });
})();
/* ── end ts-horned-boar-art ── */
