/* Tales of Tsaragor — js/game/24-prologue.js
   The prologue: who you were, the night Helion sold his camp, and how you stumbled into the Horned Boar.
   Part 24 of 24. Loads AFTER the event emitters on purpose: its wrappers of victory, finishRun,
   newTurn and header must be outermost, so a prologue battle never reaches the records, the
   run history or the story hooks. */
/* ── ts-prologue ──
   Plays once per profile (story.seen.prologueDone), on the first boot of a new profile, or on
   the next boot of an older profile that hasn't seen it (unless a real run is in progress).
   Flow:
     In order, no jumping in time (2026-12-17):
     1. who you were: mercenary / Ca'lestra follower / prisoner, then a short backstory;
     2. the camp, and the last evening: the faces you'll meet again (Brakkus, Skrall, Tigress,
        Anders, Helion);
     3. the river gate, one choice (stop / look away / help);
     4. raiders over the palisade, a battle you win (the tutorial);
     5. the Golden Guard, a battle you can't win: Helion steps in at your third turn
        (or sooner, if you get them to half health, win, or fall);
     6. some time later, in Faraday: what your hand is still closed around (coin / bell / nail),
        then you stumble into the Horned Boar, not remembering.
   Saved in story.origin = { who, carried, gate, at }. The battles run on a throwaway R
   with R.tsPrologue = "raid" | "helion"; it is cleared before the Boar opens.
   Tests: window.__tsNoPrologue = true (in an init script) keeps it from starting.
   Dev: tsPrologue() replays from the camp scene, tsPrologue(true) from the questions. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const origin = () => story().origin || null;
  const SPK = (window.tsStorySpeakers = window.tsStorySpeakers || {});
  SPK.memory = { name: "A memory", mark: "❂", tone: "#3b3340" };

  /* ── art (made for the prologue with ChatGPT, 2026-12-11) ── */
  const ART = {
    camp: "assets/76955abe97b2.webp", // the camp in the river bend, the night before
    gate: "assets/7124a112dfd6.webp", // the river gate, grey cloaks coming in
    cage: "assets/177f7a6d8239.webp", // the cage wagon, being counted
    fire: "assets/c921e878f207.webp", // raiders over the burning palisade
    guard: "assets/344ee31e06e4.webp", // the Golden Guard in the burning lane
    faraday: "assets/76ab9ffb2050.webp", // rain, Faraday, the Horned Boar's sign
  };
  // the battlefield behind each prologue battle: body.tspro-field-<step> (css/15-story-codex.css)
  const setField = (step) => {
    document.body.classList.remove("tspro-field-raid", "tspro-field-helion");
    if (step) document.body.classList.add("tspro-field-" + step);
  };

  /* ── the questions ── */
  const ORIGINS = {
    merc: {
      label: "A sword in the Golden Captain's company.",
      mem: "Gold-trimmed mail. A captain who knew your name and said it like a promise. Four years of it.",
      co: 0,
    },
    cult: {
      label: "A follower of the quiet goddess.",
      mem: "Wax in your ears. A prayer you were never allowed to say out loud. A sign drawn under your collar.",
      co: 1,
    },
    prisoner: {
      label: "Somebody's property.",
      mem: "A cage on a wagon bed. A chain. Counted every morning by a man who never looked up from his ledger.",
      co: 2,
    },
  };
  const CARRIED = {
    coin: { label: "A gold coin, still warm from somebody's hand.", later: "a gold coin with the Golden Captain's face worn off it" },
    bell: { label: "A small bell with no tongue.", later: "a small bell with no tongue" },
    nail: { label: "An iron nail, hot enough to hurt.", later: "an iron nail that is still, somehow, warm" },
  };

  /* ── the night, by origin ── */
  const CAMP = {
    open: "The camp sat in a bend of the river. Three hundred souls under one banner. Soldiers, cooks, farriers, and children who hauled water up from the river for a copper a day. Helion's company. They called him the Golden Captain. Nobody in that camp could remember a contract he'd lost.",
    merc: "Four years under his banner. You knew the watchwords. The songs. Which of the cooks watered the ale. That night you had the second watch at the river gate.",
    cult: "You came to the camp the way the goddess's people go everywhere. Quietly. Under another name. You carried water. Mended harness. Listened. The quiet goddess wanted to know what the Golden Captain was about to buy.",
    prisoner: "You weren't one of his. You were something he carried. A cage on the back of a wagon, five others in it with you, the straw stinking of all six. Fed once a day. Counted every morning. Nobody told you who had paid for you. Or who was going to.",
    close: "A warm night. Flies over the water barrels. A boy singing beside them. You remember that. You remember almost nothing after.",
  };
  // who you were, a little more than one line (2026-12-17)
  const PAST = {
    merc: {
      title: "A sword under the gold",
      text: [
        "You took the Golden Captain's coin at nineteen. Everyone did, that year. Two silver a week, paid on the day. More than the farms paid in a season.",
        "Helion knew your name by the end of the first month. He knew everyone's. That was the trick of him. You'd die for a man who remembered your name. Most of you nearly did.",
        "Four years. Three contracts in the hill country. A siege you don't talk about. A scar across your knuckles from a farrier's tongs. The company was the only home you ever paid rent to.",
        "You thought you'd die in it. You were right. Just not how.",
      ],
    },
    cult: {
      title: "Wax in your ears",
      text: [
        "Your mother pressed the wax into your ears when you were six. Not hard. Kindly. \"So you'll hear her,\" she said. You didn't hear anything for a year. Then you did.",
        "The quiet goddess doesn't speak. She listens. Her people listen for her. In markets. In barracks. In the back rooms of inns. You learned to be furniture. Nobody remembers the face of somebody carrying a bucket.",
        "In spring the temple sent you to Helion's camp. \"He's buying something,\" they said. \"Find out what. And from whom.\"",
        "You found out. You just found out too late.",
      ],
    },
    prisoner: {
      title: "Twelve silver and a bad tooth",
      text: [
        "You don't remember being sold. You remember the first morning after. A wagon. A chain. A man with ink on his fingers saying a number that was you.",
        "Debt, they said. Your father's, or his father's. It didn't matter whose. Debts in Faraday outlive the people who make them.",
        "Bought. Sold. Bought again. A little cheaper every time. By the time you came to Helion's camp you were twelve silver and a bad tooth.",
        "Six of you in the cage wagon. You learned their names. Then you learned not to. Somebody had paid for all six of you. Nobody said who was coming to collect.",
      ],
    },
  };
  // the last evening: the faces you'll meet again, seen from where you stood (2026-12-17)
  const EVENING = {
    merc: {
      intro: "You walk the lanes before your watch. You always do. It's the only quiet hour a camp has.",
      a: [
        "The waterboy finds you before you find him. Brakkus. Ten years old, all elbows. He presses a cup into your hand. \"From the good barrel,\" he says. It isn't. You drink it anyway and flick him a copper. He bites it, the way he's seen you do.",
        "At the big fire Skrall is telling the bear story again, laughing with his whole chest. He's whittling a little horse for the boy. Big hands. Clever hands. He points the knife at you. \"Second watch? Bad luck. The river talks at night.\"",
        "Behind the horse lines Tigress and the captain are arguing. Low voices. Her hounds lie flat with their ears back. You catch one thing she says. \"Not the pack. You don't sell the pack.\" Helion puts a hand on her shoulder. She shakes it off.",
      ],
      b: [
        "Anders has the gate with you tonight. He keeps touching the bar. Like a man checking his pocket for something he's afraid he's lost. He doesn't meet your eye.",
        "Later Helion walks the lines alone. Gold on his shoulders, a word for every man by name. He stops by you. \"Four years,\" he says. \"I remember the day you signed.\" He does. He remembers everyone's.",
      ],
    },
    cult: {
      intro: "You carry water from lane to lane. A bucket makes you invisible. That's what the temple sent you for.",
      a: [
        "You share the barrels with the waterboy. Brakkus. Ten years old, all elbows, and he sings while he works. Loud. Badly. \"You never sing,\" he says. You smile at him. You never will.",
        "At the big fire Skrall is whittling a little horse for the boy. He holds his cup out without looking. You fill it. Nobody looks at the one filling the cup. That's how you hear him say the captain's been down to the river three nights running.",
        "Behind the horse lines the beast-captain feeds her pack. Tigress stops when you pass. Sniffs. \"You smell of wax,\" she says. Not a question. Her hounds watch you all the way back to the tents.",
      ],
      b: [
        "At the river gate Anders is oiling the bar. It doesn't need oiling. He looks at your buckets, then at the dark water, then at nothing at all.",
        "And Helion. You see him once, coming up from the river with a man in a grey cloak. They're laughing. The grey cloak's ears are full of wax. The same as yours. Now you know what he's buying. And who from.",
      ],
    },
    prisoner: {
      intro: "From the cage you see more than they think. Nobody guards what they're sure of.",
      a: [
        "Once a day the waterboy comes with a ladle. Brakkus. Ten years old, all elbows. He isn't supposed to talk to the cage. He does anyway. Tonight he slips an extra ladle through the bars. \"Don't tell,\" he says. Who would you tell?",
        "At the big fire a man with big hands laughs at his own story. Skrall. He carves a little wooden horse and gives it to the boy. Nobody has ever carved you anything. You watch that horse all evening.",
        "Behind the horse lines, close enough to the cage to hear, the beast-captain and the Golden Captain argue. \"Not the pack,\" Tigress says. Helion looks at the cage when he answers. You can't hear what he says. You can see what he means.",
      ],
      b: [
        "Past dusk Anders walks the wagon line with a lantern and counts the cage. Twice. He's never counted it twice before.",
        "Then Helion himself stops at the bars, gold on his shoulders. He looks at you the way a man looks at a horse he's already sold. \"Keep that one fed,\" he tells the boy. \"Someone's paying.\"",
      ],
    },
    close: "Everyone in that camp would die for him. Before morning, most of them will.",
  };
  const GATE = {
    merc: {
      art: "gate",
      text: "Past midnight, a knock at the river gate. Three short. One long. Anders has the gate with you. He doesn't ask for the watchword. He lifts the bar, and men in grey cloaks come through without a lantern between them. \"Captain's guests,\" Anders says. \"Don't look at them.\"",
      stop: "Draw your sword and call the watch.",
      away: "Look away. The captain's business is the captain's.",
      help: "Help Anders with the bar.",
    },
    cult: {
      art: "gate",
      text: "Past midnight. You're down at the river with the water skins when Anders lifts the bar of the river gate. Men in grey cloaks. No lantern. The last one passes close. Under his hood, one finger draws the quiet goddess's sign at you. He knows what you are.",
      stop: "Shout for the watch.",
      away: "Lower your eyes and keep filling the skins.",
      help: "Answer the sign.",
    },
    prisoner: {
      art: "cage",
      text: "Past midnight the cage wagon rocks. Someone on the step. Anders, with a lantern, and behind him men in grey cloaks. They don't look at the others. They look at you. One of them counts on his fingers. Nods. Writes something down. \"That one,\" he says. \"Alive.\"",
      stop: "Rattle the cage and scream for anyone.",
      away: "Stay silent. Make yourself small.",
      help: "Hold the stranger's eye.",
    },
  };
  const AFTER_GATE = {
    stop: "Nobody comes. Nobody was ever going to. Somewhere behind the tents, the first fire catches.",
    away: "Easiest thing you've ever done. A moment later, behind the tents, the first fire catches.",
    help: "Whatever it meant, it changed nothing. Or it changed everything. Behind the tents, the first fire catches.",
  };
  const RAID = {
    merc: "Raiders come over the palisade, torches in their teeth. Your squad is already running to you. Somebody shoves a shield into your hands. It smells of someone else's sweat.",
    cult: "Raiders come over the palisade with torches. The cooks and farriers look around for someone to tell them what to do. For some reason, they look at you.",
    prisoner: "Raiders come over the palisade with torches. A burning tent comes down on the cage wagon and the door springs open. Somebody throws you a sword. Hilt first. The others are already out.",
  };
  const GUARD = {
    open: "The raiders break and run. Only then do you see it. They were never the attack. They were the noise. Down the main lane, between the burning tents, the Golden Guard walks in step. Helion's own. They aren't fighting the fire. They're killing everyone who runs from it.",
    merc: "Your own banner. Your own brothers. One of them raises a hand to you, like a greeting. Then he levels his spear.",
    cult: "The man in the grey cloak walks behind them. Writing names.",
    prisoner: "The man in the grey cloak points at you.",
  };
  const HELION = {
    merc: "You were one of my best. I'm sorry it has to be you. No. I'm sorry it has to be tonight.",
    cult: "The goddess's little mouse. Squeak all the way home and tell her she was outbid.",
    prisoner: "Not that one. That one's already paid for. Leave it breathing.",
  };
  const TIPS = [
    ["memory", "Your hand is at the bottom. Play a unit onto the field: it costs energy, shown on the card."],
    ["memory", "A unit on the field can attack once a turn. Drag it onto an enemy, or onto the enemy commander."],
    ["memory", "Bring the commander's health to nothing and the raiders break. End your turn when you're out of moves."],
  ];

  /* ── the two battles' enemies ── */
  enemy("ts_pro_blade", "Golden Blade", 3, 4, "soldier");
  enemy("ts_pro_shield", "Golden Shield", 2, 6, "soldier", { guard: true });
  CARD_ART.ts_pro_blade = "assets/fe0bdfde5d57.webp";
  CARD_ART.ts_pro_shield = "assets/88f5da1da7f6.webp";
  CARD_LORE.ts_pro_blade = "Helion's own guard. Gold on their mail. They keep step even through fire.";
  CARD_LORE.ts_pro_shield = "The Golden Guard never break formation. That night they didn't need to.";
  ENEMY_PORTRAIT_CARDS.ts_golden = "ts_pro_shield";
  const BATTLES = {
    raid: { name: "Raiders over the Palisade", hp: 14, plan: [["cutpurse"], ["slinger"], ["cutpurse"]], rule: "Torches and knives. They want the camp burning.", kind: "raiders" },
    helion: {
      name: "The Golden Guard",
      hp: 40,
      plan: [["ts_pro_shield", "ts_pro_blade"], ["ts_pro_blade"], ["ts_pro_shield", "ts_pro_blade"]],
      rule: "Helion's own guard. They don't stop.",
      kind: "ts_golden",
    },
  };

  /* ── screens ── */
  const busy = () => !!R?.tsPrologue && !R.over;
  function scene(artKey, label, title, text, actions) {
    setField(null);
    try { hideArtPreview(); } catch (e) {} // a card hovered as the battle ended stays up otherwise
    screen = "prologue";
    B = null;
    closeModal();
    document.body.classList.remove("menu-open");
    $("#stats").innerHTML = "";
    $("#app").innerHTML =
      `<section class="journey-stop road-stop-scene road-stop-inn tspro-scene" style="--road-stop-art:url('${new URL(ART[artKey], location.href).href}')"><article>` +
      `<small>${esc(label)}</small><h1>${esc(title)}</h1>${(Array.isArray(text) ? text : [text]).map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="actions tspro-actions">${actions}</div></article></section>`;
    window.scrollTo?.(0, 0);
  }
  const ROMAN = ["I", "II", "III"];
  // a choice drawn the way the woodcut UI draws choices, with room for a second line
  const choice = (i, call, label, mem) =>
    `<button class="tsu-choice tspro-choice" data-tsu="1" aria-label="${esc(label)}" onclick="${call}"><span class="tsu-ring">${ROMAN[i]}</span><span class="tsu-ct">${esc(label)}${mem ? `<i class="tspro-mem">${esc(mem)}</i>` : ""}</span><span></span></button>`;
  const btn = (label, call, primary) => `<button class="${primary ? "primary" : ""}" onclick="${call}">${esc(label)}</button>`;

  let draft = {};
  function askOrigin() {
    draft = {};
    scene("camp", "SOME THINGS YOU REMEMBER. MOST YOU DON'T.", "Before the fire, who were you?",
      ["It comes back in pieces. The pieces don't always fit."],
      Object.entries(ORIGINS).map(([k, o], i) => choice(i, `tsPrologueAnswer('who','${k}')`, o.label, o.mem)).join(""));
  }
  window.tsPrologueAnswer = (q, v) => {
    draft[q] = v;
    if (q === "who") {
      setStory((s) => { s.origin = { who: draft.who, carried: null, gate: null, at: Date.now() }; });
      return past();
    }
    // what you carried is asked in Faraday, after the fire (6.)
    setStory((s) => { s.origin = Object.assign({}, s.origin, { carried: v }); });
    door();
  };
  function past() {
    const p = PAST[origin().who];
    scene("camp", "WHO YOU WERE", p.title, p.text, btn("The camp →", "tsPrologueCamp()", true));
  }
  function camp() {
    const o = origin();
    scene("camp", "BEFORE", "The Golden Captain's camp", [CAMP.open, CAMP[o.who]], btn("The last evening →", "tsPrologueEvening()", true));
  }
  window.tsPrologueCamp = () => camp();
  // split in two so each page fits the screen
  window.tsPrologueEvening = () => {
    const e = EVENING[origin().who];
    scene("camp", "THE LAST EVENING", "Faces by the fire", [e.intro, ...e.a], btn("Later that evening →", "tsPrologueEvening2()", true));
  };
  window.tsPrologueEvening2 = () =>
    scene("camp", "THE LAST EVENING", "The man in gold", [...EVENING[origin().who].b, EVENING.close, CAMP.close], btn("The second watch →", "tsPrologueGate()", true));
  window.tsPrologueGate = () => {
    const g = GATE[origin().who];
    scene(g.art, "THE SECOND WATCH", "The river gate", g.text, ["stop", "away", "help"].map((k) => btn(g[k], `tsPrologueGateChoice('${k}')`)).join(""));
  };
  window.tsPrologueGateChoice = (k) => {
    setStory((s) => { s.origin = Object.assign({}, s.origin, { gate: k }); });
    scene(GATE[origin().who].art, "THE SECOND WATCH", "The river gate", [AFTER_GATE[k], "Then they all catch at once."], btn("Run towards the shouting →", "tsPrologueRaid()", true));
  };
  window.tsPrologueRaid = () => scene("fire", "THE CAMP BURNS", "Over the palisade", RAID[origin().who], btn("Fight →", "tsPrologueFight('raid')", true));

  /* ── a battle on a throwaway run ── */
  window.tsPrologueFight = (step) => {
    const o = origin();
    const co = ORIGINS[o.who]?.co ?? 0;
    const deck = startingDeck(co, 0);
    R = {
      v: 2, company: co, captain: 0, hp: 30, max: 30, gold: 0, deck, act: 0, row: 0, lane: 1,
      route: [], reward: null, over: false, wins: 0, journal: [], started: Date.now(), trinkets: [],
      active: { id: "prologue-" + step, row: 0, lane: 1, type: "battle", done: false, from: [], encounter: JSON.parse(JSON.stringify(BATTLES[step])) },
      tsPrologue: step,
    };
    deck.forEach(discover);
    document.body.dataset.act = 0;
    setField(step);
    beginBattle();
    if (step === "raid") window.tsWhenDialogueIdle(() => B && R?.tsPrologue === "raid" && window.tsStorySay(TIPS));
  };

  // quiet the road's narrator and the elites: nothing on the road has happened yet
  const priorTurn = window.newTurn;
  window.newTurn = newTurn = function () {
    if (B && busy()) Object.assign(B, { tsNarrStart: true, tsNarrLow: true, tsNarrDeath: true, tsEliteSpoke: true, tsEliteFallLine: true, tsPactOffered: true });
    const r = priorTurn.apply(this, arguments);
    if (B && R?.tsPrologue === "helion" && B.turn >= 3) helionStepsIn();
    return r;
  };
  const priorHeader = window.header;
  window.header = header = function () {
    const r = priorHeader.apply(this, arguments);
    if (busy()) $("#stats").innerHTML = `The night of the fire<br>♥ ${B ? B.hp : R.hp}/${R.max}`;
    return r;
  };
  TS_EVENTS.on("battle:rendered", () => {
    if (B && R?.tsPrologue === "helion" && B.enemy <= B.enemyMax / 2) helionStepsIn();
  });

  // winning the raid moves on; nothing reaches the rewards or the records
  const priorVictory = window.victory;
  window.victory = victory = function () {
    if (!busy()) return priorVictory.apply(this, arguments);
    if (R.tsPrologue === "helion") return helionStepsIn();
    B = null;
    R = null;
    TS_STORE.set("run", null);
    const o = origin();
    scene("guard", "THE CAMP BURNS", "Gold in the smoke", [GUARD.open, GUARD[o.who]], btn("Stand →", "tsPrologueFight('helion')", true));
  };
  // falling in the raid: try again; falling to the Guard, or leaving: Helion has his night
  const priorFinish = window.finishRun;
  window.finishRun = finishRun = function (win) {
    if (!busy()) return priorFinish.apply(this, arguments);
    if (R.tsPrologue === "raid" && B && !win)
      return window.tsStorySay([["memory", "Not like this. Not yet. You remember getting back up. Somehow."]], () => window.tsPrologueFight("raid"));
    if (R.tsPrologue === "helion" && B) return helionStepsIn();
    return stumble();
  };

  /* ── Helion steps in ── */
  function helionStepsIn() {
    if (!B || B.tsHelion) return;
    B.tsHelion = true;
    const who = origin()?.who || "merc";
    document.body.insertAdjacentHTML("beforeend", '<div class="tspro-veil"></div>');
    setTimeout(() => window.tsStorySay(
      [
        ["memory", "The Golden Guard steps aside. All of them at once. Like they heard an order you didn't."],
        ["helion", HELION[who]],
        ["helion", "Draghul pays. He always pays."],
        ["memory", "He opens his hand. Something in the iron answers him. In the swords. In the nails. In the buckles of your coat."],
      ],
      () => {
        if (B) {
          B.allies = [];
          B.hand = [];
          B.hp = 1;
          try { renderBattle(); } catch (e) {}
        }
        window.tsStorySay(
          [
            ["memory", "Everyone beside you falls at once."],
            ["memory", "The last thing you see is the boy from the water barrels. Staring at the Golden Captain, mouth open."],
            ["memory", "Then nothing."],
          ],
          stumble,
        );
      },
    ), 500);
  }

  /* ── some time later ── */
  function stumble() {
    document.querySelectorAll(".tspro-veil").forEach((v) => v.remove());
    B = null;
    R = null;
    TS_STORE.set("run", null);
    scene("faraday", "LATER. YOU DON'T KNOW HOW MUCH LATER.", "What did you carry out of the camp?", [
      "Days. A season. Longer. You don't remember the road. Only that your feet are bleeding and the boots aren't yours.",
      "Your hand is closed around something. It has been the whole way. It won't open.",
    ], Object.entries(CARRIED).map(([k, c], i) => choice(i, `tsPrologueAnswer('carried','${k}')`, c.label)).join(""));
  }
  function door() {
    const o = origin() || {};
    const held = CARRIED[o.carried]?.later || "something you can't name";
    scene("faraday", "LATER. YOU DON'T KNOW HOW MUCH LATER.", "Faraday", [
      `${held[0].toUpperCase() + held.slice(1)}. You keep it. You couldn't let go if you tried.`,
      "Under a lamp you catch your face in a puddle. It's the face you had in the camp. Not a line more, not a day. You don't know yet why that should frighten you.",
      "A town at the head of a trade road. Lamps in the rain. Mud to the ankles. A sign creaking over a door. A boar, with a pair of horns nobody asked it to have. You stumble in. It smells of sour ale and wet dog. It smells warm.",
    ], btn("Push the door open →", "tsPrologueDone()", true));
  }
  window.tsPrologueDone = () => {
    setStory((s) => { s.seen.prologueDone = true; });
    window.tsBoar();
  };

  /* ── when it plays ── */
  window.tsPrologue = (fresh) => {
    if (R?.tsPrologue) { R = null; TS_STORE.set("run", null); }
    if (fresh || !origin()) return askOrigin();
    camp();
  };
  // the test tools set __tsNoPrologue so their screens stay the ones they always captured
  const wanted = () => !window.__tsNoPrologue && !story().seen?.prologueDone && (!R || R.over || R.tsPrologue);
  // the first menu is drawn before this file loads; replace it straight away
  if (wanted()) window.tsPrologue();
})();
/* ── end ts-prologue ── */
