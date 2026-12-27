/* Tales of Tsaragor — js/game/92-true-ending.js
   The true ending: the loop breaks (2026-12-18). Part 92, loads before 55-ui-scale.js.

   When Helion falls under the bells with every elite free (82-act-four sets R.tsLoopBroken),
   the run no longer goes to the usual choice of endings. Four scenes play instead, each over
   its own picture:
     1. Helion falls. He'll remember dying; the real man lives on, outside the split.
     2. The freed. Every elite you let go, their faces behind the scene; a few say goodbye.
     3. The Keeper becomes Orsound of the Tolling again, and lets go of you.
     4. Out into Tsáragor: the door of the Horned Boar stays open, and you walk through it.
   Then the run ends with its own ending, "The Morning". */
(function () {
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  const abs = (u) => new URL(u, location.href).href;
  const nameOf = (card) => String(C[card]?.name || card).split(",")[0];
  const freed = () => Object.keys(window.tsFreed?.() || {}).filter((c) => window.tsKeepsakes?.[c]);
  // ChatGPT, 2026-12-18
  const ART = { fall: "assets/07d092bf405a.webp", orsound: "assets/292d80dbf1e9.webp", dawn: "assets/7404264d07d5.webp" };
  window.tsTrueEndingArt = ART;

  SPK.orsound ||= { name: "Orsound of the Tolling", sub: "the god of the bells", img: "assets/6996cf1ca337.webp", zoom: true };

  /* a full-screen picture (or the faces of the freed) behind a scene, gone when it closes */
  function scene(key) {
    document.querySelector(".tsa4-scene")?.remove();
    const el = document.createElement("div");
    el.className = "tsa4-scene tste-scene";
    if (key === "freed") {
      el.classList.add("tste-mosaic");
      const faces = freed().map((c) => CARD_ART[c]).filter(Boolean);
      el.innerHTML = `<div>${faces.map((src, i) => `<img src="${abs(src)}" alt="" style="animation-delay:${(i * 0.06).toFixed(2)}s">`).join("")}</div>`;
    } else el.style.backgroundImage = `url("${abs(ART[key])}")`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("on"));
  }

  /* each freed elite's goodbye, in their own voice */
  const BYE = {
    garran_vale: "Going back to my toll. Lowering the price. Don't you dare pay it.",
    ts_elite_maela: "Tobin's waiting at the bottom of the mountain. I'm going to teach him a knot nobody else knows. Ha. Go on, before I cry and ruin it.",
    ts_elite_orric: "Some gates you walk through. This one's yours. I'll stand in it till you're past.",
    ts_elite_rusk: "Two hundred names. I read them slowly, but I read them myself. I'll find every one. Then I'll find you, and you'll buy the first round.",
    ts_elite_hessa: "Grey says you'll be fine. Grey's always right.",
    ts_elite_bram: "Door's open. Look at that. Wide open. And I'm walking, not running. Don't make it awkward.",
    ts_elite_ysolda: "Final count. Company: free. Spoons: still forty-four. Bram's coat: searched. Balanced.",
    ts_elite_corven: "Haven't tied a knot in weeks. My hands don't know what to do with themselves. I'll find them something honest.",
    sereth_cinder: "No more fires that need confessing. Just the kind you cook on. Come and eat sometime.",
    ts_elite_dorran: "I'm going to sit down somewhere quiet and not stand up for a whole afternoon. You hold the line for once.",
    ts_elite_kestrel: "Steady hands, captain. Both of us. Mind your eyebrows out there.",
    ts_elite_mirelle: "They're torn, but they fly. I'll fly them over the road until you're out of sight.",
    ts_elite_varric: "*he lays a whole net at your feet. Not chewed. Then he goes, and doesn't look back. That's how wolves say it.*",
    ts_elite_tamsin: "Balanced. Every line. Including yours. Especially yours.",
    ts_elite_halvek: "No more spearheads. Twelve out, none in. Grond and I are going somewhere with soft ground.",
    ts_elite_edris: "Chapter two of the new book: you. I'll send you a copy. Don't read the bit about your flank.",
    veska_thorn: "It rang when I found you. It hasn't stopped since. I think it's happy.",
    ts_elite_motherwax: "Shh. The candle's still burning. It'll burn a long time. Walk while it's light.",
    ts_elite_othren: "Plain thread. Honest stitches. If you ever split open out there, come and find me.",
    ts_elite_sistervale: "*she says one word, aloud, clear as a bell. Your name. Then she smiles, and goes.*",
    ts_elite_pale: "A last question, courteously. Did you enjoy it? …I thought so. So did I.",
    ts_elite_rhett: "Third time's a fair bargain, Talora said. She was right. Keep the orange bit. No. Fine. I'll keep it.",
    ts_elite_alwen: "This one's genuine. Truly. *she presses something into your hand. It's a pebble.* Ruins the smile if you check.",
    ts_elite_penitent: "You may use it now. My name. Hask. The other two can rest. Say it when you need someone at your back.",
    mara_vesk: "I'll fly whatever you give me. Even nothing. Even this. Go on.",
    isel_ash: "The happy verse has your name in it now. I'll sing it all the way down the mountain.",
    torren_grey: "Back to back, one more time. Then you go forward and I go home. Don't make me say it twice.",
    nara_fen: "The pack will howl for you tonight. Not a funeral, this time. The other kind.",
    ts_brakkus: "I looked for you in the reeds till morning. Here you are. Morning. Come on.",
  };

  function play(done) {
    const all = freed();
    const inDeck = all.filter((c) => (R?.deck || []).some((d) => baseCardId(d) === c));
    const four = [...new Set([...shuffle(inDeck), ...shuffle(all)])].slice(0, 5);
    for (const c of four) SPK["arc:" + c] ||= { name: nameOf(c), img: CARD_ART[c] || "" };
    const brakkus = all.includes("ts_brakkus") || (R?.deck || []).some((d) => baseCardId(d) === "ts_brakkus");

    // 1. Helion falls
    const one = () => { scene("fall"); say([
      ["narrator", "Helion goes down on one knee under the bells. The gold is flaking off his armour like old paint. There's only iron under it, and under the iron there's only a man."],
      ["helion", "I paid. I paid every single time. Why didn't anyone take it?"],
      ["narrator", "The bells are swinging above him, and nobody is pulling the ropes."],
      ["helion", "*he pulls off his glove, and a lock of hair falls out. He looks at it for a long time.* That's hers. My sister's. There were forty names in that ledger, and hers was the first. How could I forget that?"],
      ["helion", "I'll wake up somewhere outside all this, and I'll remember dying here every time I close my eyes. That's the price, then. It's fair. For once it's actually fair."],
      ["narrator", "He doesn't get up. For the first time in fifteen years, nobody comes to pay for him."],
    ], two); };
    // 2. the freed
    const two = () => { scene("freed"); say([
      ["narrator", `They're all here, every one you let go${all.length ? ", " + all.length + " of them" : ""}, standing in the door of the belltower with the morning behind them.`],
      ...four.map((c) => ["arc:" + c, BYE[c] || "Go on, captain. We'll be right behind you for a bit, and then we won't. That's how it should be."]),
      ["narrator", "One by one they turn and go down the mountain. They aren't going back to my bar. They all have somewhere else to be tomorrow."],
    ], three); };
    // 3. the Keeper becomes Orsound
    const three = () => { scene("orsound"); say([
      ["narrator", "Far below, at the Horned Boar, I put down the glass I've been polishing for fifteen years."],
      ["keeper", "*the bells reach me, all of them at once, and they're saying my name* …That's right. That's how it sounded. I'd almost forgotten."],
      ["narrator", "The apron goes first, then the bar and the bottles, and then the walls. What's left is bronze and sound, and it's very old."],
      ["orsound", "ORSOUND. OF THE TOLLING. *the whole valley rings with it, and every cup in Faraday hums on its shelf*"],
      ["orsound", "I held you in my hand for fifteen years, captain, because you were the only one listening. I'm sorry. I didn't know how long a person can be held."],
      ["orsound", "I'm opening my hand now."],
      ["reiner", "*somewhere in the ringing* Does this mean my tab's cleared? …It does, doesn't it? Oh, that's beautiful. That's the most beautiful thing I've ever heard. *burp*"],
    ], four4); };
    // 4. out into Tsáragor
    const four4 = () => { scene("dawn"); say([
      ["narrator", "The door of the Horned Boar is open. It was always open. You just never got further than the step."],
      ["narrator", "Outside there's mud and birdsong, and a cart going past with a squeaky wheel. It's the same road, but nobody has ever seen this day before."],
      ...(brakkus ? [["arc:ts_brakkus", "Are you coming, captain? It's only the world. It's not that big."]] : []),
      ["narrator", "Your company is waiting in the road. They don't know it's the first morning. They only know it's morning, and they're cold, and somebody forgot the bread."],
      ["orsound", "*very far away and very quiet, like a bell at the edge of hearing* Go on. Tsáragor is out there, and it doesn't know your name yet. Give it a good one."],
      ["narrator", "You walk out into Tsáragor. The door stays open behind you, and nobody turns the night back."],
    ], done); };
    if (brakkus) SPK["arc:ts_brakkus"] ||= { name: "Brakkus", img: CARD_ART.ts_brakkus || "" };
    one();
  }
  window.tsTrueEndingPlay = play;

  /* ── it replaces the choice of endings ── */
  const priorFinal = window.finalChoice;
  window.finalChoice = finalChoice = function () {
    if (R && !R.over && R.tsLoopBroken && !R.tsTrueTold) {
      R.tsTrueTold = true;
      R.tsLoopTold = true;
      try { save(); } catch (e) {}
      return play(() => finishRun(true, "morning"));
    }
    return priorFinal.apply(this, arguments);
  };

  /* ── the ending itself ── */
  window.tsEndingNames = Object.assign(window.tsEndingNames || {}, { morning: "The Morning" });
  window.tsEndingSummary = Object.assign(window.tsEndingSummary || {}, { morning: "Broke the loop under the bells, and walked out into Tsáragor." });
  window.tsEndingTales = Object.assign(window.tsEndingTales || {}, {
    morning: (name, comp) => `${name} took ${comp} up the Bell Road and didn't come back to my bar. It's morning out there somewhere, and they're in it. I'm not much of a keeper any more, but I'm keeping that story.`,
  });
  TS_EVENTS.on("run:end", ({ win, ending } = {}) => {
    if (!win || ending !== "morning") return;
    const sec = document.querySelector("#app .journey-stop");
    const h = sec?.querySelector("h1"), p = sec?.querySelector("article > p"), ep = sec?.querySelector(".tsb-epitaph");
    if (h) h.textContent = "The Morning.";
    if (p) p.textContent = "Helion fell under the bells, and nobody paid for him. Every elite you freed walked down the mountain into a life of their own. The Keeper became Orsound of the Tolling again, and he opened his hand. You walked out of the Horned Boar into Tsáragor. Behind you the night was over, and it stayed over.";
    if (ep) ep.textContent = "\"No more tales from me. Go and make some.\" — Orsound";
    if (sec) { sec.classList.add("tse-ending-art", "tse-ending-morning"); sec.style.setProperty("--tse-art", `url("${abs(ART.dawn)}")`); }
    TS_STORE.update("story", (s) => { s.morning = (s.morning || 0) + 1; });
  });
  const ACH = window.tsAchievements;
  if (ACH) ACH.push(["true_morning", "The Loop", "The Morning", "Walk out of the loop into Tsáragor.", () => !!story().morning, "☀"]);
})();
/* ── end ts-true-ending ── */
