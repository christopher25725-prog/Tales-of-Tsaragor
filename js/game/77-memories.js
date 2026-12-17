/* ════════════════════════════════════════════════════════════════════
   ts-memories — the main story is yours: what happened to you that night
   You haven't aged in fifteen years and you don't remember the end of the fire. On the road
   something cracks a memory open (a smell, a coin, a bell…) and you live a few minutes of
   that night again, with a choice. Six memories, in order, kept per profile:
     1 Smoke · 2 Gold · 3 The Bell · 4 Anders   (any act)
     5 What You Did · 6 There You Are           (Act III only)
   At most one per act per run, after you win a battle in that act. The fifth is the turn:
   you weren't only a victim of the sale. What you did depends on who you were.
   The Keeper reacts at the next visit to the Boar. Choices are kept in story.memories
   ({ n: { pick, at } }) for later story payoffs; story.memWant holds what you want at the end.
   First draft (2026-12-17).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  if (typeof TS_STORE === "undefined") return;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const who = () => story().origin?.who || "merc";
  const carried = () => story().origin?.carried || null;
  const say = (lines, done) => window.tsStorySay?.(lines, done);
  const ART = {
    smoke: "assets/c921e878f207.webp", gold: "assets/344ee31e06e4.webp", bell: "assets/7124a112dfd6.webp",
    anders: "assets/7124a112dfd6.webp", did: "assets/177f7a6d8239.webp", there: "assets/76955abe97b2.webp",
  };

  /* ════════ the six memories ════════ */
  const MEM = [
    {
      key: "smoke", title: "Smoke",
      trigger: "Someone throws green wood on the fire. The smoke goes sweet and wrong. You've smelled this before.",
      text: () => [
        "The lanes are burning. Canvas goes up like paper and comes down like rain. Somewhere a horse is screaming. Somewhere a man is screaming like a horse.",
        "At the water barrels the boy is standing very still, the little wooden horse in his fist. Brakkus. Waiting for someone to tell him what to do.",
      ],
      picks: {
        carry: ["Grab him and run for the river.", "You carry him to the reeds and push him into the cold water. \"Stay under. Count to a hundred.\" He's still counting when you go back for the others."],
        shout: ["Shout at him to run.", "He runs. The wrong way. Then the right way. You don't see where he ends up. You'll see him again in fifteen years, grown, by a roadside fire."],
        leave: ["Leave him. You have your own skin to save.", "You leave him there. You remember that now. You'd rather you didn't."],
      },
      keeper: { carry: "You smell of river water tonight. Odd. It hasn't rained.", shout: "Remembering, are you? It comes back in the wrong order. It always does.", leave: "Some things you remember on purpose. Some remember you. Drink." },
    },
    {
      key: "gold", title: "Gold",
      trigger: "A coin rolls off a dead man's belt and spins on a stone. It takes too long to fall. You watch it all the way down.",
      text: () => [
        "Helion's tent. You shouldn't be in here. Nobody should. Gold on the table, more than the company earned in four years. A ledger, open. A man in a grey cloak holding the pen out to the captain.",
        "Helion signs. Three hundred names on one page. He doesn't read them. He knows them all.",
      ],
      picks: {
        read: ["Read the page.", "You find your own name. Near the top. Somebody has already drawn a small mark beside it. Like a coin bitten in half."],
        coin: ["Take a coin from the pile.", () => carried() === "coin" ? "It's still warm from somebody's hand. Fifteen years later it's still in yours. Now you know where it came from." : "It's still warm from somebody's hand. You lose it in the fire. You never lose the feel of it."],
        out: ["Back out before anyone turns round.", "Nobody turns round. That's the worst of it. Nobody needed to."],
      },
      keeper: { read: "You've got ink on your mind tonight. I can always tell. People stare at the bar like it's a page.", coin: "Gold makes a sound when it remembers you. Ever noticed? No. Nobody does.", out: "The ones who back out of rooms always come back to them. Usually here." },
    },
    {
      key: "bell", title: "The Bell",
      trigger: "Wind in a broken chapel tower. There's no bell up there. You hear one anyway.",
      text: () => [
        "The ground opens under the river gate. Not a hole. A crack, black, breathing out cold. Everyone else is screaming.",
        "Out of the crack comes a sound. A bell, very far down, ringing for someone. It says your name. Not the one you have now. The one your mother gave you.",
      ],
      picks: {
        listen: ["Listen.", "You listen. That's all. Everyone else is screaming, and you listen. Something down there notices."],
        cover: ["Cover your ears.", "You press your hands to your ears. It doesn't help. It was never in your ears."],
        answer: ["Answer it.", "You say: here. Your voice goes out of you and doesn't come back. Something down there catches it, like a hand catching a coin."],
      },
      keeper: { listen: "*stops polishing* You heard a bell. Out there. …Drink up. Bells are bad luck in a tavern.", cover: "*stops polishing* Hands over your ears, was it? Never works. Drink up.", answer: "*stops polishing for a long moment* You answered it. …Drink up. On the house. Don't ask why." },
    },
    {
      key: "anders", title: "Anders",
      trigger: "A gatekeeper drops a bar too loudly. Somebody flinches. It's you.",
      text: () => [
        "Afterwards. Ash coming down like snow. Anders sits on the river gate's broken bar with his face in his hands. He looks up at you. He knows you saw.",
        "\"Forget it,\" he says. \"Please. Forget all of it. I'll carry it. Somebody has to.\"",
      ],
      picks: {
        promise: ["Tell him you'll forget.", "You will. You do. For fifteen years. It was the one promise you kept."],
        refuse: ["Tell him you won't.", "\"Then remember it for me too,\" he says, and walks into the smoke."],
        strike: ["Hit him.", "He doesn't raise his hands. He takes it like a man who's been waiting for it all night."],
      },
      keeper: { promise: "Promises. Cheapest thing in this inn after the stew.", refuse: "Some men want to be remembered. Some want to be forgiven. Never both. Not in here.", strike: "Bruised knuckles. You got into a fight. With somebody fifteen years ago, by the look of you." },
    },
    {
      key: "did", title: "What You Did", act3: true,
      trigger: "Under the abbey a monk drops a ledger. It falls open. You know the hand that wrote the page. It's yours.",
      text: () => ({
        merc: [
          "The second watch. The grey cloaks at the gate. Anders lifted the bar. And you held the lantern.",
          "You read them the roster. Name by name, tent by tent, so they'd know where everyone slept. Helion asked you to. \"Only you,\" he said. \"You know them all.\" You did. You read them all.",
        ],
        cult: [
          "The temple's eyes. That's what you were. Every night you wrote to them. How many swords. How much gold. How hungry the captain was.",
          "Your last letter said: he's ready. Sell him the goddess. They did. Three hundred voices. Your handwriting.",
        ],
        prisoner: [
          "The man in the grey cloak at the cage. \"That one. Alive.\" Then he leaned in and said something only you could hear. Tell me where the captain keeps his gold, and you walk out of here.",
          "You told him. The gold was under the tents where the others slept. You walked out. The others didn't.",
        ],
      })[who()] || [],
      picks: {
        own: ["Own it.", "It's yours. It was always yours. You stop running from it. It doesn't get lighter. You just stop pretending it isn't there."],
        blame: ["Blame Helion.", "He gave the order. He signed the page. You only… you only did what you did."],
        bury: ["Bury it again.", "You push it back down. It goes. It always goes. It always comes back."],
      },
      keeper: { own: "Now you know why I caught you. Not because you were innocent. Because you were listening.", blame: "Helion's name is on the page. So is yours, captain. Different ink. Same page.", bury: "You'll dig it up again. Everyone does. I keep a shovel behind the bar for it." },
    },
    {
      key: "there", title: "There You Are", act3: true,
      trigger: "Silence on the road. Real silence. For a moment you can hear the whole night again.",
      text: () => [
        "Everyone screaming. Helion opening his hand. The iron answering. Everyone beside you falling at once. And you, standing still. Listening.",
        "For your own name. You'd heard all the others. Yours was the only one nobody had read out.",
        "Then the bell. And a voice, old and kind and tired, very close. \"There you are.\"",
      ],
      picks: {
        finish: ["What you want now: to finish it.", "You want the bells rung and the night over. Whatever it costs. Whoever has to keep ringing."],
        free: ["What you want now: to be free of it.", "You want to walk out of this night and keep walking. No company. No captain. No voice calling you back."],
        paid: ["What you want now: to be paid for it.", "Fifteen years. Three hundred voices. Somebody owes you. You want it in gold, or in iron. You'll know which when it's offered."],
      },
      keeper: { finish: "There you are. I've been waiting fifteen years to say that to your face.", free: "There you are. I've been waiting fifteen years to say that to your face. Don't run off just yet.", paid: "There you are. I've been waiting fifteen years to say that to your face. And you want paying. Of course you do. Everyone in here does." },
    },
  ];
  window.tsMemories = MEM;
  const seen = () => story().memories || {};
  const nextMem = () => MEM.findIndex((m, i) => !seen()[i + 1]);

  /* ════════ when one comes back ════════ */
  TS_EVENTS.on("battle:won", () => { if (R && !R.tsPrologue) (R.tsMemWins ||= {})[R.act] = ((R.tsMemWins || {})[R.act] || 0) + 1; });
  function due() {
    if (!R || R.over || R.tsPrologue || window.__autoKeep || window.__tsNoMemories || window.__tsNoPrologue) return -1;
    const act = R.act || 0;
    if (!(R.tsMemWins?.[act] > 0) || R.tsMemShown?.[act]) return -1;
    const i = nextMem();
    if (i < 0 || (MEM[i].act3 && act < 2)) return -1;
    return i;
  }
  const priorMap = window.map;
  window.map = map = function () {
    const r = priorMap.apply(this, arguments);
    try {
      const i = due();
      if (i >= 0) { (R.tsMemShown ||= {})[R.act || 0] = true; if (typeof save === "function") save(); setTimeout(() => show(i), 350); }
    } catch (e) { console.warn("ts-memories", e); }
    return r;
  };
  const head = (i, label) => `<div class="tsm-head" style="--tsm-art:url('${new URL(ART[MEM[i].key], location.href).href}')"><small>${esc(label)}</small><h2>${esc(MEM[i].title)}</h2></div>`;
  function show(i) {
    const m = MEM[i];
    modal(`<div class="tsm">${head(i, "A MEMORY · " + (i + 1) + " OF " + MEM.length)}` +
      `<p class="tsm-trigger">${esc(m.trigger)}</p>${m.text().map((p) => `<p>${esc(p)}</p>`).join("")}` +
      `<div class="tsm-picks">${Object.entries(m.picks).map(([k, [label]]) => `<button type="button" onclick="tsMemoryPick(${i},'${k}')">${esc(label)}</button>`).join("")}</div></div>`, true);
  }
  window.tsMemoryPick = function (i, k) {
    const m = MEM[i];
    const res = m.picks[k]?.[1];
    if (!res) return;
    setStory((s) => {
      (s.memories ||= {})[i + 1] = { pick: k, at: Date.now() };
      s.memKeeper = { n: i + 1, pick: k };
      if (m.key === "there") s.memWant = k;
    });
    R?.journal?.push(`Remembered: ${m.title}. ${typeof res === "function" ? res() : res}`);
    modal(`<div class="tsm">${head(i, "A MEMORY")}<p>${esc(typeof res === "function" ? res() : res)}</p>` +
      `<div class="tsm-picks"><button type="button" class="primary" onclick="closeModal(); tsCheckAchievements?.()">Back to the road</button></div></div>`, true);
  };

  /* ════════ the Keeper noticed ════════ */
  TS_EVENTS.on("boar:open", () => {
    const k = story().memKeeper;
    if (!k) return;
    setStory((s) => { delete s.memKeeper; });
    const line = MEM[k.n - 1]?.keeper?.[k.pick];
    if (line) (window.tsWhenDialogueIdle || ((f) => setTimeout(f, 1200)))(() => say([["keeper", line]]));
  });

  // Dev / testing: tsMemoryShow(n) shows memory n (1-6)
  window.tsMemoryShow = (n) => show(Math.max(0, Math.min(MEM.length - 1, (n || 1) - 1)));

  /* ════════ achievements ════════ */
  const ACH = window.tsAchievements;
  if (Array.isArray(ACH)) ACH.push(
    ["mem_first", "The Loop", "It Comes Back in Pieces", "Remember something of the night of the fire.", () => Object.keys(story().memories || {}).length >= 1, "❂"],
    ["mem_did", "The Loop", "Your Own Handwriting", "Remember what you did that night.", () => !!story().memories?.[5], "✒"],
    ["mem_all", "The Loop", "The Whole Night", "Remember all of the night of the fire.", () => Object.keys(story().memories || {}).length >= MEM.length, "☾", () => [Object.keys(story().memories || {}).length, MEM.length]],
  );
})();
