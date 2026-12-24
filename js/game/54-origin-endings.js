/* Tales of Tsaragor — js/game/54-origin-endings.js: the roads out of the loop.
   Decided 2026-12-12: each origin has its own way out, and there is one more way out for
   anybody who works the loop out for themselves. Each is locked behind one company's story:
   the road opens once all three of that company's captains have finished their stories
   (19-captain-threads.js, story.cap["co:k"].step === 3). None of them fits in one run.

     Ca'lestra's follower → the Scarlet Plague → "The Voice Given": give the goddess your
       voice, freely. The loop can't call back someone who can't answer.
     Helion's mercenary   → Murrow's Wings     → "The Golden Captain": kill Helion and take
       his banner. You walk out free, into a different cage.
     Helion's prisoner    → the Forsaken       → "Unnamed": burn your page in the buyers'
       ledger and walk out of Faraday as no one, leaving Orsound trapped behind you.
     Anyone               → the Beastmasters   → "Off the Leash": Tigress knows the whistle
       that calls you back. Tell the Keeper to his face, and don't come back.

   The final screen (48-ending.js) shows your own origin's road and the Beastmasters' road:
   closed, with how far the company's stories have got, until they open. The Boar, the
   profile and the Messenger's last letter follow the same count. */
(function () {
  "use strict";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const say = (q, then) => (window.tsStorySay ? window.tsStorySay(q, then) : then && then());
  const story = () => TS_STORE.get("story");
  const setStory = (fn) => TS_STORE.update("story", fn);
  const dev = () => document.body.classList.contains("ts-dev-active");
  const abs = (p) => new URL(p, location.href).href;
  const idle = (fn) => (window.tsWhenDialogueIdle || ((f) => setTimeout(f, 1500)))(fn);

  const ROADS = {
    voice: {
      origin: "cult", co: 1, name: "The Voice Given", tag: "Give her your voice",
      title: "Give her your voice.", line: "It isn't the abbey's price, and it isn't Faraday's. You give it freely, and the night can't call back someone who can't answer.",
      hint: "Give your voice to her. Not to the abbey.",
      art: "assets/de7b2cecebd1.webp", pos: "38% center", tone: "#d0605a",
    },
    golden: {
      origin: "merc", co: 0, name: "The Golden Captain", tag: "Kill Helion",
      title: "Kill Helion.", line: "Take the golden banner from his hand before it touches the floor, and walk out of the loop wearing his colours.",
      hint: "Kill Helion. Take the golden banner from his hand.",
      art: "assets/d55edde98d25.webp", pos: "52% center", tone: "#e0b862",
    },
    unnamed: {
      origin: "prisoner", co: 2, name: "Unnamed", tag: "Burn your page",
      title: "Burn your page.", line: "Find the buyers' ledger under the abbey, burn your name out of it, and walk out of Faraday as no one at all.",
      hint: "Burn your page in the buyers' ledger. Walk out with no name.",
      art: "assets/665a7a4bf009.webp", pos: "48% center", tone: "#8fb0d0",
    },
    free: {
      origin: null, co: 3, name: "Off the Leash", tag: "Don't come back",
      title: "Don't come back.", line: "Tigress knows the whistle that calls you home every time. Tell the Keeper to his face, and walk into the trees.",
      hint: "Find the tiger. She knows the way out.",
      art: "assets/0787dcdb7d25.webp", pos: "52% center", tone: "#8fc07a",
    },
  };
  const KEYS = Object.keys(ROADS);
  window.tsOriginRoads = ROADS;
  window.tsEndingNames = Object.assign(window.tsEndingNames || {}, {
    expose: "The Truth Told", sell: "Silence Bought", helion: "Helion's Bargain", bells: "Ring the Bells", iron: "Draghul's Own",
    ...Object.fromEntries(KEYS.map((k) => [k, ROADS[k].name])),
  });

  /* ── how far a company's stories have got ── */
  const capName = (co, k) => window.tsCaptainName?.(co, k) || CO[co]?.caps?.[k]?.[0] || "a captain";
  function progress(co) {
    const done = [0, 1, 2].filter((k) => window.tsCaptainThreadDone?.(co, k));
    const left = [0, 1, 2].filter((k) => !done.includes(k)).map((k) => capName(co, k));
    return { n: done.length, open: done.length >= 3, left };
  }
  const coName = (co) => CO[co]?.name || "the company";
  const coPoss = (co) => { const n = coName(co) === "Beastmasters" ? "The Beastmasters" : coName(co); return n.endsWith("s") ? n + "'" : n + "'s"; };
  const storiesOf = (names) => (names.length === 1 ? `${names[0]}'s story` : `the stories of ${list(names)}`);
  // your roads: your origin's, and the Beastmasters' for everyone
  function mine() {
    const who = story().origin?.who;
    return [...KEYS.filter((k) => ROADS[k].origin && ROADS[k].origin === who), "free"];
  }
  window.tsRoadOut = (key) => (ROADS[key] ? { ...progress(ROADS[key].co), key, company: coName(ROADS[key].co) } : null);
  window.tsMyRoadsOut = () => mine().map((k) => window.tsRoadOut(k));

  const seenCount = (k) => Math.max(window.tsRecords?.()?.endings?.[k] || 0, (M?.history || []).filter((h) => h?.win && h.ending === k).length);
  const helionRides = () => (R?.deck || []).some((id) => baseCardId(id) === "ts_helion");

  /* ── the roads on the final screen ── */
  window.tsEndingRoads = window.tsEndingRoads || [];
  for (const key of KEYS) {
    window.tsEndingRoads.push(() => {
      if (!R || R.tsPrologue || !mine().includes(key)) return null;
      const D = ROADS[key], p = progress(D.co);
      const base = { key, art: D.art, pos: D.pos, tone: D.tone, tag: D.tag, name: D.name };
      if (!p.open)
        return Object.assign(base, {
          locked: true, title: D.title, line: `"${D.hint}"`,
          kicker: `Locked · ${coPoss(D.co)} captain stories · ${p.n} of 3`,
          note: `Finish ${storiesOf(p.left)} to open this road.`,
        });
      return Object.assign(base, {
        title: D.title, line: D.line, seen: seenCount(key),
        note: key === "golden" && helionRides() ? "Helion rides in your company. He won't see it coming." : "",
        choose: () => window.tsOriginEnding(key),
      });
    });
  }
  const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);

  /* ── the scenes ── */
  const SCENES = {
    voice: () => [
      ["narrator", "The Saint is quiet, and so is the black water. A monk without a tongue comes down the steps with a bowl of wax, just like the one who came for Brother Holloway."],
      ["narrator", "You know this rite. You knew it before the Horned Boar and before Helion's camp burned. Your hands still remember the words your mouth was taught to stop saying."],
      ["narrator", "Far away, in a tavern in Faraday, I put a glass down too hard and it cracks. I don't sweep it up."],
      ["keeper", "No. Not her. Captain, you don't have to…"],
      ["narrator", "You give her your voice. The abbey has brought her thousands, and every one of them was taken. This is the first one anybody ever gave her."],
    ],
    golden: () => [
      ["narrator", "Helion holds out his hand, the way he always does. You've watched him do it a hundred times. You stood behind him the night he did it to the buyers."],
      ["helion", "I know your face, captain. I know all three hundred of them."],
      ...((story().roadsOut?.golden || 0) > 0 ? [["helion", "And we've done this before, you and I. I remember the floor. I woke up in my tent with the banner back in my hand. It doesn't last, captain. Not for us two."]] : []),
      ...(helionRides() ? [["helion", "And you let me ride with you all this way. I thought you'd learned something."]] : []),
      ["narrator", "Sergeant Kael taught the Wings one command that doesn't end in a rout. You give it."],
      ["helion", "…Ah. So that's how it feels from this side."],
      ["narrator", "The golden banner falls from his hand, and you catch it before it touches the floor. It's heavier than it looks."],
    ],
    unnamed: () => [
      ["narrator", "Under the abbey there's a room the Saint kept for the buyers. There's one desk in it, and one ledger chained to the desk, with a page for every soul Faraday ever sold."],
      ["narrator", "Yours is near the front. \"One, from Helion's camp,\" it says. \"Held for the buyers. Not yet collected.\""],
      ["keeper", "Do you know what's worse than an empty chair, captain? A book with a hole in it. Think about it."],
      ["narrator", "You've thought about it. You hold the page to the candle and your name goes up, and it burns everywhere it was ever written, in Wren's books and the toll fort's and an old book behind a bar in Faraday. Mine."],
    ],
    free: () => {
      const met = (story().tigress?.beaten || 0) > 0;
      return [
        ["narrator", met ? "Tigress is waiting at the abbey gate, licking the last of the road off her claws." : "There's a woman waiting at the abbey gate. Mostly a woman. She has striped skin, amber eyes and claws as long as knives. Your handlers say her name before they can stop themselves. Tigress."],
        ["tigress", "You've noticed it too, haven't you? Every time you finish, you walk back in through that door."],
        ["tigress", "The man behind the bar whistles, and you come. I know that whistle. I used one just like it on my pack for twenty years."],
        ["tigress", "A leash only works on something that comes back. So don't come back."],
        ["narrator", "You do go back to the Horned Boar, one last time, only to say it out loud."],
        ["keeper", "Leaving? Nobody leaves the Boar. They walk out that door and then they walk back in. Ask anyone."],
        ["narrator", "You tell me you know who I am, and that you're not coming back. I've had a long time to practise not laughing at that. This time I don't need the practice. I pour you one."],
        ["keeper", "…Go on, then. Before I think of something to say."],
      ];
    },
  };
  const ENDS = {
    voice: {
      h: "The Voice Given.",
      p: "You kneel at the black water and give Ca'lestra your voice, the way you were taught before the camp burned. She has had thousands of voices, and nobody ever gave her one before. Then it's quiet. It isn't the abbey's silence, and it isn't Faraday's. It belongs to you and to her. Your company carries you home, and you sit by the window at the Horned Boar and don't speak. When the night tries to turn back it calls your name, and nobody answers. Mother Wax lights one more candle. It's the first one she has ever been handed.",
      ep: "\"They sit by the north window now and listen to everything, and they never say a word. Best customer I've ever had.\" — the keeper",
    },
    golden: {
      h: "The Golden Captain.",
      p: "Helion holds out his hand, and the Wings carry out Sergeant Kael's one command. The Golden Captain dies on the abbey floor looking mildly surprised, and you catch his banner before it touches the stone. The night of the camp was always his night, and now it's yours. It never turned back for the one holding the gold, only for the people he sold. You walk out of the loop at the head of a golden company. The buyers write to you within the month, and they already know your price. Somewhere far from the abbey a man wakes up in a gold tent with a banner in his hand, and remembers how cold the floor was.",
      ep: "\"There was a new captain in gold at the corner table last night. Ordered for three hundred and paid for one.\" — the keeper",
    },
    unnamed: {
      h: "Unnamed.",
      p: "You find the buyers' ledger under the abbey, chained to its desk, with a page in it for every soul Faraday ever sold. You hold yours to a candle, and your name burns out of every book it was ever written in. Then you leave Faraday by the north gate. The guard opens his mouth to stop you, and closes it again, because he can't think who it is he'd be stopping. Behind you, Orsound turns the night back for a company without a captain, and he can't find you to bring you home. You don't look back. If somebody called after you, you wouldn't know it was you they meant.",
      ep: "\"Someone left a coin on the bar, and the stool was still warm. I didn't catch the name. I don't think there was one.\" — the keeper",
    },
    free: {
      h: "Off the Leash.",
      p: "Tigress was waiting at the abbey gate, and she told you what she'd worked out about leashes. They only work on something that comes back. So you went back to the Horned Boar once, to tell the Keeper to his face that you knew who he was and that you were leaving. He poured you one, and then he told you to go. You walked past the last farm on the Riverside road and into the trees, where the Beastmasters' old hunting songs are still sung by things that never learned the words. Behind you the night turned back, and you weren't in it.",
      ep: "\"Poured myself one the night they left. First one since I took this place on.\" — the keeper",
    },
  };

  let going = null;
  window.tsOriginEnding = function (key) {
    const D = ROADS[key];
    if (!D || !R || R.over || going || screen !== "final" || !mine().includes(key) || !progress(D.co).open) return;
    going = key;
    document.querySelectorAll("#app .tsen-go").forEach((b) => (b.disabled = true));
    say(SCENES[key](), () => {
      going = null;
      if (!R || R.over) return;
      // the Golden Captain kills Helion: he can't sell you from the floor of the abbey
      if (key === "golden") R.deck = R.deck.filter((id) => baseCardId(id) !== "ts_helion");
      R.journal.push(`${D.name}: ${D.hint}`);
      finishRun(true, key);
    });
  };

  TS_EVENTS.on("run:end", ({ win, ending } = {}) => {
    if (!win || !ENDS[ending]) return;
    const E = ENDS[ending], D = ROADS[ending];
    const sec = document.querySelector("#app .journey-stop");
    const h = sec?.querySelector("h1"), p = sec?.querySelector("article > p"), ep = sec?.querySelector(".tsb-epitaph");
    if (h) h.textContent = E.h;
    if (p) p.textContent = E.p;
    if (ep) ep.textContent = E.ep;
    if (sec) { sec.classList.add("tse-ending-art", "tse-ending-" + ending); sec.style.setProperty("--tse-art", `url("${abs(D.art)}")`); }
    if (!dev()) setStory((s) => { s.roadsOut = { ...(s.roadsOut || {}), [ending]: ((s.roadsOut || {})[ending] || 0) + 1, last: ending }; });
  });

  /* ── the Boar notices as the stories fill ── */
  const BOAR = {
    voice: [
      null,
      [["reiner", "Plague priests in here again! They hum. Did you know they hum? Like a kettle that's found god. *burp*"], ["keeper", "One of the Plague's captains came back quieter than they left. You looked at them like you knew the feeling."]],
      [["reiner", "You know what's quieter than a well, boy? Nothing. Nothing in the world is quieter than a well. *burp* You remember that."], ["narrator", "He says it to his cup, and I say nothing at all. That's the good thing about my side of the bar."]],
      [["narrator", "I don't look at you tonight. When you sit down at the bar, I move a glass an inch further away."], ["keeper", "You've got her look again, the quiet one's. I've seen it on people who don't come back."], ["keeper", "Whatever you're thinking of doing at that abbey, captain, think about it twice. Then do what you like. You will anyway."]],
    ],
    golden: [
      null,
      [["reiner", "A Wing! *slaps the table* Look at the little badge! Murrow's lot always did dress for a funeral."]],
      [["reiner", "Murrow's boys keep asking me about the Golden Captain. I tell them he's taller in the stories. Everyone's taller in the stories."], ["keeper", "The Wings drink to absent friends in here every night. Lately they've been looking at you when they do it."]],
      [["narrator", "I watch you come in the way I watched Helion come in, a long time ago. He didn't notice either."], ["keeper", "Gold suits some people. It's mostly the ones who don't have to carry it."], ["keeper", "Sergeant Kael tells me you know his command now, the one that doesn't end in a rout. He says it's good for one use."]],
    ],
    unnamed: [
      null,
      [["reiner", "Forsaken. Lovely name for a company. *burp* Did they pick that themselves, or did somebody pick it for them?"]],
      [["reiner", "I keep a list, you know, of everyone in here who owes me a drink. *taps his head* It's all up here. Mostly."], ["narrator", "I keep mine in a book, under the bar. After you've gone up to bed, I look at your page for a long time."]],
      [["narrator", "I'm turning the pages of my book when you come in, the way other men count money. I close it when I see you."], ["keeper", "Names are funny things. Burn one, and it's gone from everywhere at once. Not that anybody would."], ["keeper", "Old Mercy told me something tonight. A man nobody owns can stand anywhere he likes, he said. I didn't ask him what he meant."]],
    ],
    free: [
      null,
      [["keeper", "The Beastmasters' handlers have started singing the old hunting songs again. I don't know who taught them. Nobody has sung those in this room for years."]],
      [["keeper", "It's a funny thing about dogs. You whistle and they come, even when they don't want to. Especially then."], ["narrator", "I whistle two notes to my old dog under the table, and he comes. He always does."]],
      () => (story().tigress?.beaten
        ? [["tigress", "You've heard the whistle, haven't you? Every time you finish, you walk back in through that door."], ["tigress", "Next time you get to the abbey, find me at the gate. I'll show you a door that isn't this one."]]
        : [["keeper", "There were claw marks on my door this morning, deep ones. Something big has been sniffing round the Boar, looking for you."], ["keeper", "She left a message too, if you can call it that. It's scratched into the step: the abbey gate. I'd go armed."]]),
    ],
  };
  const priorBoar = window.tsBoar;
  if (priorBoar) window.tsBoar = function () {
    const r = priorBoar.apply(this, arguments);
    try {
      if (!dev() && story().origin) {
        const told = story().roadsTold || {};
        const key = mine().find((k) => progress(ROADS[k].co).n > (told[k] || 0));
        if (key) {
          const n = progress(ROADS[key].co).n;
          setStory((s) => { s.roadsTold = { ...(s.roadsTold || {}), [key]: n }; });
          const lines = typeof BOAR[key][n] === "function" ? BOAR[key][n]() : BOAR[key][n];
          if (lines) idle(() => say(lines));
        }
      }
    } catch (e) { console.warn("roads out at the Boar", e); }
    return r;
  };

  /* ── the Messenger's last letter counts the stories too ── */
  window.tsRoadOutLetterLine = function (hintKey) {
    const key = { cult: "voice", merc: "golden", prisoner: "unnamed" }[hintKey] || "free";
    const D = ROADS[key], p = progress(D.co);
    if (p.open) return "Under it, in fresher ink: \"You know enough now. Next time you stand at the end of the road, you'll see it.\"";
    return `Under it, in fresher ink: "${coPoss(D.co)} captains know the way. ${list(p.left)} ${p.left.length === 1 ? "hasn't" : "haven't"} told you yet."`;
  };

  /* ── the keeper's tale of a company that took one of these roads ── */
  window.tsEndingTales = Object.assign(window.tsEndingTales || {}, {
    voice: (name, comp) => `${name} took ${comp} to the abbey and came home without a word. They sit by the north window now and listen to the whole room, and when Reiner calls their name across the bar, they don't even turn round.`,
    golden: (name, comp) => `${name} took ${comp} to the abbey, and Helion didn't come back from it. ${name} did, in gold, carrying his banner. The buyers have a new name to write to now. I won't say it in here.`,
    unnamed: (name, comp) => `${comp[0].toUpperCase() + comp.slice(1)} came back from the abbey without a captain. They swear they had one, but nobody can remember the name, and where it should be in my book there's only a scorch mark.`,
    free: (name, comp) => `${name} brought ${comp} back from the abbey, stood at my bar long enough to tell me to my face they weren't coming back, and walked out towards the trees. I poured myself one. First one since I took this place on.`,
    iron: (name, comp) => `${name} came back from the abbey with ${comp} and Helion behind them, on his knees for part of the road. They all smell of the forge now, even the ones who were never near one.`,
  });
  window.tsEndingSummary = Object.assign(window.tsEndingSummary || {}, {
    voice: "Gave Ca'lestra their voice, freely. The night can't call them back.",
    golden: "Killed Helion and took the golden banner.",
    unnamed: "Burned their page in the buyers' ledger and walked out with no name.",
    free: "Told the Keeper to his face, and walked off the leash into the trees.",
  });

  /* ── the profile: your roads out, beside the companies they run through ── */
  const priorProfile = window.tsProfile;
  if (priorProfile) window.tsProfile = function () {
    const r = priorProfile.apply(this, arguments);
    try { decorateProfile(); } catch (e) { console.warn("roads out in the profile", e); }
    return r;
  };
  function decorateProfile() {
    const rows = [...document.querySelectorAll("#app .tspf .tspf-corow")];
    if (rows.length !== 4) return;
    const roads = mine();
    rows.forEach((row, co) => {
      [...row.querySelectorAll(".tspf-cap")].forEach((el, k) => {
        if (window.tsCaptainThreadDone?.(co, k)) { el.classList.add("tsro-told"); el.title = `${capName(co, k)}'s story is finished.`; }
      });
      const key = roads.find((k) => ROADS[k].co === co);
      const h3 = row.querySelector("h3");
      if (!key || !h3 || h3.querySelector(".tsro-chip")) return;
      const p = progress(co), D = ROADS[key];
      h3.insertAdjacentHTML("beforeend", ` <span class="tsro-chip${p.open ? " open" : ""}" style="--tsro:${esc(D.tone)}" title="${esc(p.open ? `${D.name} is open: choose it at the end of a won run.` : `Finish ${storiesOf(p.left)} to open ${D.name}.`)}">${p.open ? "✦ Road out open" : `Road out · ${p.n} of 3`}</span>`);
    });
  }

  /* ── achievements ── */
  const ACH = window.tsAchievements;
  if (ACH) ACH.push(
    ["road_voice", "The Loop", "The Voice Given", "Leave the loop by the Scarlet Plague's road.", (s) => (s.endings?.voice || 0) > 0, "◌"],
    ["road_golden", "The Loop", "The Golden Captain", "Leave the loop by Murrow's Wings' road.", (s) => (s.endings?.golden || 0) > 0, "☀"],
    ["road_unnamed", "The Loop", "Unnamed", "Leave the loop by the Forsaken's road.", (s) => (s.endings?.unnamed || 0) > 0, "✕"],
    ["road_free", "The Loop", "Off the Leash", "Leave the loop by the Beastmasters' road.", (s) => (s.endings?.free || 0) > 0, "ᚦ"],
  );
})();
/* ── end ts-origin-endings ── */
