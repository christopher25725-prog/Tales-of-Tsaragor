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
      trigger: "Someone throws green wood on the campfire, and the smoke turns sweet and wrong. You've smelled that before.",
      text: () => [
        "The lanes are burning. The tents go up like paper and come down again as burning rags. Somewhere a horse is screaming, and somewhere a man is, and you can't tell any more which is which.",
        "Brakkus is at the water barrels, standing very still, with the little wooden horse in his fist. He's looking at you. He's waiting for someone to tell him what to do.",
      ],
      picks: {
        carry: ["Grab him and run for the river.", "You carry him down to the reeds and push him into the cold water. \"Stay down and count to a hundred,\" you tell him. \"I can only count to forty,\" he says. \"Then do it three times.\" He's still counting when you go back for the others."],
        shout: ["Shout at him to run.", "He runs, but it's the wrong way, towards the fire. You shout again and he turns round, and after that you lose him in the smoke. You'll see him again in fifteen years, grown up, by the side of a road."],
        leave: ["Leave him. You have your own skin to save.", "You leave him there. He doesn't call after you. You remember that now, and you'd rather you didn't."],
      },
      keeper: { carry: "You smell of river water tonight. That's odd. It hasn't rained.", shout: "Remembering things, are you? It comes back in the wrong order. It always does.", leave: "There are things you remember on purpose, and there are things that remember you. Drink something." },
    },
    {
      key: "gold", title: "Gold",
      trigger: "A coin rolls off a dead man's belt and spins on a stone. It takes far too long to fall, and you watch it all the way.",
      text: () => [
        "You're in Helion's tent, and you shouldn't be. There's more gold on the table than the company earned in four years, and a ledger lying open next to it. A man in a grey cloak is holding out a pen. \"You'll want to read it first,\" he says.",
        "\"I know what it says,\" says Helion, and he signs. It's one page with three hundred names on it. He knows every one of them.",
      ],
      picks: {
        read: ["Read the page.", "You find your own name, near the top. Somebody has already drawn a small mark beside it, like a coin bitten in half."],
        coin: ["Take a coin from the pile.", () => carried() === "coin" ? "It's still warm from somebody's hand. Fifteen years later it's still in yours. So that's where it came from." : "It's still warm from somebody's hand. You'll lose it in the fire before the night is over, but you'll never lose the feel of it."],
        out: ["Back out before anyone turns round.", "Nobody turns round. You could have said something. You stand outside in the dark for a while, and then you walk away."],
      },
      keeper: { read: "You've got something on your mind tonight. People who've read something bad always stare at the bar like it's a page.", coin: "Gold makes a sound when it remembers you. Have you ever noticed? No. Nobody does.", out: "People who back out of rooms always end up going back to them. Most of them stop here first." },
    },
    {
      key: "bell", title: "The Bell",
      trigger: "The wind gets into a broken chapel tower. There's no bell up there any more, but you hear one anyway.",
      text: () => [
        "The ground opens under the river gate. It's a crack, long and black, and cold air comes out of it like breath. Everyone around you is screaming.",
        "Then there's a sound from the crack, a bell, very far down, ringing for someone. It says your name. Not the one you use now. It's the one your mother gave you.",
      ],
      picks: {
        listen: ["Listen.", "So you listen. Everyone else is screaming, and you stand there and listen, and something down there notices."],
        cover: ["Cover your ears.", "You press your hands over your ears. It doesn't help. The sound was never coming in that way."],
        answer: ["Answer it.", "\"Here,\" you say. Your voice goes out of you and doesn't come back. Something down there has caught it, the way you'd catch a coin."],
      },
      keeper: { listen: "*stops polishing* You heard a bell? Out there? …Drink up. Bells are bad luck in a tavern.", cover: "*stops polishing* You put your hands over your ears, did you? That never works. Drink up.", answer: "*stops polishing for a long moment* You answered it. …This one's on the house. Don't ask me why." },
    },
    {
      key: "anders", title: "Anders",
      trigger: "A gatekeeper drops the bar too hard, and somebody flinches at the noise. It was you.",
      text: () => [
        "It's over. The ash is coming down like snow. Anders sits on the broken bar of the river gate with his face in his hands. When he looks up at you, he knows that you saw.",
        "\"Forget it,\" he says. \"Please. Forget all of it.\" You ask him what he's going to do. \"I'll carry it,\" he says. \"Somebody has to.\"",
      ],
      picks: {
        promise: ["Tell him you'll forget.", "\"All right,\" you say. And you do forget, for fifteen years. It may be the only promise you ever kept."],
        refuse: ["Tell him you won't.", "\"Then remember it for me too,\" he says. He gets up and walks into the smoke."],
        strike: ["Hit him.", "He doesn't raise his hands. He takes it like a man who's been waiting for it all night. \"Again,\" he says. You don't."],
      },
      keeper: { promise: "Promises. They're the cheapest thing in this inn, after the stew.", refuse: "Some men want to be remembered and some want to be forgiven. I've never met one who got both.", strike: "Look at your knuckles. You've been in a fight with somebody, and by the look of you it was fifteen years ago." },
    },
    {
      key: "did", title: "What You Did", act3: true,
      trigger: "Under the abbey a monk drops a ledger, and it falls open at your feet. You know the hand that wrote that page. It's yours.",
      text: () => ({
        merc: [
          "You had the second watch. Anders lifted the bar, and the men in grey cloaks came through without a lantern between them. They didn't need one. You were holding yours for them.",
          "You read them the roster, tent by tent and name by name, so they'd know where everyone slept. Helion had asked you to. \"It has to be you,\" he said. \"You know them all.\" And you did.",
        ],
        cult: [
          "You were the temple's eyes. Every night you wrote down what you'd seen for them: how many swords, how much gold, how hungry the captain was.",
          "Your last letter was only one line long. \"He's ready. Sell him the goddess.\" So they did, and three hundred people paid for it.",
        ],
        prisoner: [
          "The man in the grey cloak points at you through the bars. \"That one. Alive.\" Then he leans in close, so the others won't hear. \"Tell me where the captain keeps his gold,\" he says, \"and you walk out of here.\"",
          "You told him. The gold was buried under the tents where the company slept. You walked out, and they didn't.",
        ],
      })[who()] || [],
      picks: {
        own: ["Own it.", "It's yours, and it always was. You stop running from it. It doesn't get any lighter, but at least you know now what you've been carrying."],
        blame: ["Blame Helion.", "He gave the order, and he signed the page. You never signed anything. You say it out loud, to hear how it sounds."],
        bury: ["Bury it again.", "You push it back down, and it goes. It always goes. It always comes back up, too."],
      },
      keeper: { own: "Now you know why I caught you. It wasn't because you were innocent. You were listening.", blame: "Helion's name is on that page, captain, and so is yours. The ink's different, but it's the same page.", bury: "You'll dig it up again, everyone does. I keep a shovel behind the bar for it." },
    },
    {
      key: "there", title: "There You Are", act3: true,
      trigger: "The road goes quiet, so quiet that for a moment you can hear the whole night again.",
      text: () => [
        "Everyone is screaming. Helion opens his hand, the iron answers him, and the people beside you fall, all of them at once. You're still standing. You're listening.",
        "You were listening for your own name. You'd heard all the others that night, and yours was the only one nobody had read out.",
        "Then the bell rings, and there's a voice very close to you, old and kind and tired. \"There you are,\" it says.",
      ],
      picks: {
        finish: ["What you want now: to finish it.", "You want the bells rung and the night over, whatever it costs, and whoever has to keep ringing them."],
        free: ["What you want now: to be free of it.", "You want to walk out of this night and keep walking, with no company and no captain, and nobody calling you back."],
        paid: ["What you want now: to be paid for it.", "It's been fifteen years, and there were three hundred voices. Somebody owes you for that. You want it in gold, or you want it in iron. You'll know which when it's offered."],
      },
      keeper: { finish: "There you are. I've been waiting fifteen years to say that to your face.", free: "There you are. I've been waiting fifteen years to say that to your face. Don't run off just yet.", paid: "There you are. I've been waiting fifteen years to say that to your face. And you want paying! Of course you do, everyone in here does." },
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
